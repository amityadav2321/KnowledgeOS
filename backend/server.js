import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

import User from './models/User.js';
import Request from './models/Request.js';

import {
  authenticate,
  authorize,
  authorizeAny
} from './middleware/auth.js';

import {
  resolveWorkflow,
  canActOnStage,
  advanceWorkflow
} from './services/workflowEngine.js';

const app = express();

app.use(
  cors({
    origin: /^http:\/\/(localhost|127\.0\.0\.1):\d+$/,
    credentials: false
  })
);

app.use(express.json());

/*
|--------------------------------------------------------------------------
| Configuration
|--------------------------------------------------------------------------
*/

const AI_SERVICE_URL =
  process.env.AI_SERVICE_URL ||
  'http://127.0.0.1:8000';

/*
|--------------------------------------------------------------------------
| JWT
|--------------------------------------------------------------------------
*/

const tokenFor = (user) =>
  jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
      department: user.department,
      name: user.name
    },
    process.env.JWT_SECRET,
    {
      expiresIn: '8h'
    }
  );

/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
*/

/**
 * Convert AI department output into the exact department
 * values used by the KnowledgeOS database.
 */
function normalizeDepartment(department) {
  const value = String(
    department || ''
  )
    .trim()
    .toUpperCase();

  const departments = [
    'HR',
    'IT',
    'INFORMATION_SECURITY',
    'FINANCE_PROCUREMENT',
    'ADMINISTRATION_FACILITIES'
  ];

  if (departments.includes(value)) {
    return value;
  }

  return null;
}

/**
 * Normalize AI priority.
 */
function normalizePriority(priority) {
  const value = String(
    priority || 'NORMAL'
  )
    .trim()
    .toUpperCase();

  if (
    ['LOW', 'NORMAL', 'HIGH', 'CRITICAL']
      .includes(value)
  ) {
    return value;
  }

  return 'NORMAL';
}

/**
 * Safely convert the AI action_required value.
 *
 * This also protects us from the common LLM case where
 * "false" is returned as a string.
 */
function normalizeBoolean(value) {
  if (typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'string') {
    return value.trim().toLowerCase() === 'true';
  }

  return Boolean(value);
}

/**
 * Call the local KnowledgeOS AI service.
 */
async function analyzeWithAI(
  request,
  topK = 5
) {
  const controller =
    new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    60000
  );

  try {
    const response = await fetch(
      `${AI_SERVICE_URL}/intelligence/analyze-request`,
      {
        method: 'POST',

        headers: {
          'Content-Type': 'application/json'
        },

        body: JSON.stringify({
          request,
          top_k: topK
        }),

        signal: controller.signal
      }
    );

    const text =
      await response.text();

    let data;

    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(
        'AI service returned an invalid JSON response'
      );
    }

    if (!response.ok) {
      throw new Error(
        data.detail ||
        data.message ||
        `AI service returned HTTP ${response.status}`
      );
    }

    if (!data.analysis) {
      throw new Error(
        'AI service response does not contain analysis'
      );
    }

    return data;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error(
        'AI service request timed out'
      );
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Convert AI source metadata into the MongoDB
 * knowledgeEvidence structure.
 */
function buildKnowledgeEvidence(
  sources = []
) {
  if (!Array.isArray(sources)) {
    return [];
  }

  return sources.map(
    (source) => ({
      source:
        source.document_id ||
        source.source ||
        'Unknown',

      title:
        source.title ||
        'Unknown Document',

      excerpt:
        source.excerpt ||
        '',

      relevance:
        Number(source.score) || 0,

      documentVersion:
        source.version ||
        'Unknown'
    })
  );
}

/**
 * Convert workflow engine stages into the schema-safe
 * MongoDB representation.
 */
function normalizeStages(stages = []) {
  return stages.map(
    (stage) => ({
      key: stage.key,
      role: stage.role,
      department:
        stage.department || null,
      type: stage.type,
      status: stage.status,
      assignedTo:
        stage.assignedTo || null,
      decision:
        stage.decision || null,
      decisionNote:
        stage.decisionNote || '',
      startedAt:
        stage.startedAt || null,
      completedAt:
        stage.completedAt || null
    })
  );
}

/*
|--------------------------------------------------------------------------
| Health Check
|--------------------------------------------------------------------------
*/

app.get(
  '/api/health',
  (_, res) => {
    res.json({
      status: 'ok'
    });
  }
);

/*
|--------------------------------------------------------------------------
| Login
|--------------------------------------------------------------------------
*/

app.post(
  '/api/auth/login',
  async (req, res, next) => {
    try {
      const user =
        await User.findOne({
          email:
            req.body.email?.toLowerCase()
        });

      if (
        !user ||
        !(await bcrypt.compare(
          req.body.password || '',
          user.passwordHash
        ))
      ) {
        return res.status(401).json({
          message:
            'Invalid email or password'
        });
      }

      if (!user.active) {
        return res.status(403).json({
          message:
            'This account is inactive'
        });
      }

      res.json({
        token: tokenFor(user),

        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          department:
            user.department
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

/*
|--------------------------------------------------------------------------
| Current User
|--------------------------------------------------------------------------
*/

app.get(
  '/api/auth/me',
  authenticate,
  async (req, res, next) => {
    try {
      const user =
        await User.findById(req.user.id)
          .select('-passwordHash');

      if (!user) {
        return res.status(404).json({
          message: 'User not found'
        });
      }

      res.json(user);
    } catch (error) {
      next(error);
    }
  }
);

/*
|--------------------------------------------------------------------------
| ANALYZE REQUEST
|--------------------------------------------------------------------------
|
| This is a PREVIEW endpoint.
|
| It does not create a MongoDB request.
|
| Flow:
|
| Natural Language
|       ↓
| AI Service
|       ↓
| RAG + Ollama
|       ↓
| AI Understanding
|       ↓
| Deterministic Workflow Engine
|       ↓
| Preview Result
|
*/

app.post(
  '/api/requests/analyze',
  authenticate,
  authorize('Employee'),
  async (req, res, next) => {
    try {
      const rawRequest =
        String(
          req.body.request ||
          req.body.rawRequest ||
          ''
        ).trim();

      if (!rawRequest) {
        return res.status(400).json({
          message:
            'Request text is required'
        });
      }

      const topK =
        Number(req.body.top_k) || 5;

      /*
       * AI + RAG
       */
      const aiResult =
        await analyzeWithAI(
          rawRequest,
          topK
        );

      const analysis =
        aiResult.analysis;

      /*
       * Normalize AI output before passing it
       * into the deterministic workflow engine.
       */
      const intent =
        String(
          analysis.intent ||
          'OTHER_REQUEST'
        )
          .trim()
          .toUpperCase();

      const department =
        normalizeDepartment(
          analysis.department
        );

      const priority =
        normalizePriority(
          analysis.priority
        );

      const actionRequired =
        normalizeBoolean(
          analysis.action_required
        );

      const entities =
        analysis.entities || {};

      /*
       * Knowledge-only questions do not enter
       * an organizational workflow.
       */
      if (
        !actionRequired ||
        intent === 'KNOWLEDGE_QUERY'
      ) {
        return res.json({
          request: rawRequest,

          analysis: {
            ...analysis,
            intent,
            department:
              department ||
              'UNKNOWN',
            priority,
            action_required:
              false
          },

          workflow: null,

          policy: null,

          sources:
            aiResult.sources || [],

          retrieval_available:
            Boolean(
              aiResult.retrieval_available
            )
        });
      }

      /*
       * Department must be known before a real
       * organizational request is created.
       */
      if (!department) {
        return res.status(422).json({
          message:
            'The AI could not determine a valid department.',
          analysis
        });
      }

      /*
       * Deterministic workflow resolution.
       *
       * IMPORTANT:
       * The LLM does NOT choose these stages.
       */
      const workflow =
        resolveWorkflow({
          intent,
          entities,
          priority
        });

      res.json({
        request: rawRequest,

        analysis: {
          ...analysis,
          intent,
          department,
          priority,
          action_required:
            true
        },

        workflow: {
          workflowId:
            workflow.workflowId,

          workflowName:
            workflow.workflowName,

          workflowVersion:
            workflow.workflowVersion,

          department:
            workflow.department,

          currentStage:
            workflow.currentStage,

          stages:
            workflow.stages,

          routingMetadata:
            workflow.routingMetadata
        },

        policy: {
          applied:
            workflow.policyApplied,

          reason:
            workflow.policyReason,

          version:
            workflow.policyVersion
        },

        sources:
          aiResult.sources || [],

        retrieval_available:
          Boolean(
            aiResult.retrieval_available
          )
      });
    } catch (error) {
      next(error);
    }
  }
);

/*
|--------------------------------------------------------------------------
| CREATE INTELLIGENT REQUEST
|--------------------------------------------------------------------------
|
| This is the real submission endpoint.
|
| The request is:
|
| 1. Understood by AI
| 2. Grounded using RAG
| 3. Routed by deterministic workflow engine
| 4. Stored in MongoDB
| 5. Added to audit trail
|
*/

app.post(
  '/api/requests',
  authenticate,
  authorize('Employee'),
  async (req, res, next) => {
    try {
      const rawRequest =
        String(
          req.body.request ||
          req.body.rawRequest ||
          ''
        ).trim();

      if (!rawRequest) {
        return res.status(400).json({
          message:
            'Request text is required'
        });
      }

      const topK =
        Number(req.body.top_k) || 5;

      /*
       * Step 1:
       * AI + RAG analysis
       */
      const aiResult =
        await analyzeWithAI(
          rawRequest,
          topK
        );

      const analysis =
        aiResult.analysis;

      const intent =
        String(
          analysis.intent ||
          'OTHER_REQUEST'
        )
          .trim()
          .toUpperCase();

      const department =
        normalizeDepartment(
          analysis.department
        );

      const priority =
        normalizePriority(
          analysis.priority
        );

      const actionRequired =
        normalizeBoolean(
          analysis.action_required
        );

      const entities =
        analysis.entities || {};

      /*
       * Knowledge questions are not organizational
       * requests.
       */
      if (
        !actionRequired ||
        intent === 'KNOWLEDGE_QUERY'
      ) {
        return res.status(400).json({
          message:
            'This request is a knowledge question and does not require an organizational workflow.',
          analysis,
          sources:
            aiResult.sources || []
        });
      }

      if (!department) {
        return res.status(422).json({
          message:
            'The AI could not determine a valid department.',
          analysis
        });
      }

      /*
       * Step 2:
       * Deterministic workflow routing
       */
      const workflow =
        resolveWorkflow({
          intent,
          entities,
          priority
        });

      /*
       * Step 3:
       * Create MongoDB request
       */
      const request =
        await Request.create({
          rawRequest,

          intent,

          department,

          entities,

          confidence:
            Number(
              analysis.confidence
            ) || 0,

          actionRequired: true,

          knowledgeEvidence:
            buildKnowledgeEvidence(
              aiResult.sources
            ),

          workflowId:
            workflow.workflowId,

          workflowVersion:
            workflow.workflowVersion,

          currentStage:
            workflow.currentStage,

          stages:
            normalizeStages(
              workflow.stages
            ),

          status:
            'IN_PROGRESS',

          createdBy:
            req.user.id,

          /*
           * Legacy compatibility
           */
          employee:
            req.user.id,

          reason:
            rawRequest,

          requestType:
            intent,

          auditTrail: [
            {
              action:
                'REQUEST_CREATED',

              actor:
                req.user.id,

              details: {
                intent,
                department,
                priority,

                workflowId:
                  workflow.workflowId,

                workflowVersion:
                  workflow.workflowVersion,

                policyApplied:
                  workflow.policyApplied,

                policyVersion:
                  workflow.policyVersion,

                policyReason:
                  workflow.policyReason
              },

              timestamp:
                new Date()
            }
          ]
        });

      await request.populate(
        'createdBy',
        'name email role department'
      );

      await request.populate(
        'employee',
        'name email role department'
      );

      res.status(201).json({
        request,

        routing: {
          workflowId:
            workflow.workflowId,

          workflowName:
            workflow.workflowName,

          workflowVersion:
            workflow.workflowVersion,

          department:
            workflow.department,

          currentStage:
            workflow.currentStage,

          stages:
            workflow.stages
        },

        policy: {
          applied:
            workflow.policyApplied,

          reason:
            workflow.policyReason,

          version:
            workflow.policyVersion
        },

        analysis: {
          intent,
          department,
          priority,
          actionRequired,
          confidence:
            Number(
              analysis.confidence
            ) || 0
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

/*
|--------------------------------------------------------------------------
| GET ALL REQUESTS
|--------------------------------------------------------------------------
|
| Employee:
|   Own requests
|
| Department Processor:
|   Own department
|
| Department Head:
|   Own department
|
| HR Administrator:
|   HR requests
|
| Knowledge/System Administrator:
|   All requests
|
| Reporting Manager:
|   Temporarily all requests.
|   Direct-report restriction comes in the next
|   authorization refinement.
|
*/

app.get(
  '/api/requests',
  authenticate,
  async (req, res, next) => {
    try {
      let filter = {};

      if (
        req.user.role ===
        'Employee'
      ) {
        filter = {
          createdBy:
            req.user.id
        };
      } else if (
        [
          'Department Processor',
          'Department Head',
          'HR Administrator'
        ].includes(
          req.user.role
        )
      ) {
        filter = {
          department:
            req.user.department
        };
      }

      const requests =
        await Request.find(filter)
          .populate(
            'createdBy',
            'name email role department'
          )
          .populate(
            'employee',
            'name email role department'
          )
          .populate(
            'decisionBy',
            'name role department'
          )
          .populate(
            'stages.assignedTo',
            'name email role department'
          )
          .sort({
            createdAt: -1
          });

      res.json(requests);
    } catch (error) {
      next(error);
    }
  }
);

/*
|--------------------------------------------------------------------------
| GET SINGLE REQUEST
|--------------------------------------------------------------------------
*/

app.get(
  '/api/requests/:id',
  authenticate,
  async (req, res, next) => {
    try {
      const request =
        await Request.findById(
          req.params.id
        )
          .populate(
            'createdBy',
            'name email role department'
          )
          .populate(
            'employee',
            'name email role department'
          )
          .populate(
            'decisionBy',
            'name role department'
          )
          .populate(
            'stages.assignedTo',
            'name email role department'
          )
          .populate(
            'decisionHistory.performedBy',
            'name email role department'
          )
          .populate(
            'auditTrail.actor',
            'name email role department'
          );

      if (!request) {
        return res.status(404).json({
          message:
            'Request not found'
        });
      }

      /*
       * Employee can only see their own request.
       */
      if (
        req.user.role ===
          'Employee' &&
        String(
          request.createdBy?._id ||
          request.createdBy
        ) !==
          String(req.user.id)
      ) {
        return res.status(403).json({
          message:
            'You cannot view this request'
        });
      }

      /*
       * Department users can only see
       * requests belonging to their department.
       */
      if (
        [
          'Department Processor',
          'Department Head',
          'HR Administrator'
        ].includes(
          req.user.role
        ) &&
        request.department !==
          req.user.department
      ) {
        return res.status(403).json({
          message:
            'You cannot view a request outside your department'
        });
      }

      res.json(request);
    } catch (error) {
      next(error);
    }
  }
);

/*
|--------------------------------------------------------------------------
| WORKFLOW ACTION
|--------------------------------------------------------------------------
|
| Supported actions:
|
| APPROVE
| REJECT
| PROCESS
| ESCALATE
|
| The current workflow stage determines which
| action and which role are allowed.
|
*/

app.post(
  '/api/requests/:id/action',
  authenticate,
  authorizeAny({
    roles: [
      'Reporting Manager',
      'Department Processor',
      'Department Head',
      'HR Administrator',
      'System Administrator'
    ]
  }),
  async (req, res, next) => {
    try {
      const action =
        String(
          req.body.action || ''
        )
          .trim()
          .toUpperCase();

      const note =
        String(
          req.body.note ||
          req.body.decisionNote ||
          ''
        ).trim();

      const allowedActions = [
        'APPROVE',
        'REJECT',
        'PROCESS',
        'ESCALATE'
      ];

      if (
        !allowedActions.includes(
          action
        )
      ) {
        return res.status(400).json({
          message:
            'Action must be APPROVE, REJECT, PROCESS, or ESCALATE'
        });
      }

      const request =
        await Request.findById(
          req.params.id
        );

      if (!request) {
        return res.status(404).json({
          message:
            'Request not found'
        });
      }

      if (
        !request.currentStage
      ) {
        return res.status(400).json({
          message:
            'This request has no active workflow stage'
        });
      }

      const currentStage =
        request.stages.find(
          (stage) =>
            stage.key ===
            request.currentStage
        );

      if (!currentStage) {
        return res.status(400).json({
          message:
            'Current workflow stage could not be found'
        });
      }

      /*
       * System Administrator is an emergency/
       * administrative override.
       *
       * Normal workflow users must pass
       * stage authorization.
       */
      const authorized =
        req.user.role ===
          'System Administrator' ||
        canActOnStage(
          currentStage,
          req.user
        );

      if (!authorized) {
        return res.status(403).json({
          message:
            'You are not authorized to act on the current workflow stage'
        });
      }

      /*
       * Make sure action matches stage type.
       */
      if (
        action === 'APPROVE' &&
        currentStage.type !==
          'approval'
      ) {
        return res.status(400).json({
          message:
            'APPROVE can only be used on approval stages'
        });
      }

      if (
        action === 'PROCESS' &&
        ![
          'processing',
          'resolution'
        ].includes(
          currentStage.type
        )
      ) {
        return res.status(400).json({
          message:
            'PROCESS can only be used on processing or resolution stages'
        });
      }

      if (
        action === 'ESCALATE' &&
        currentStage.type !==
          'escalation'
      ) {
        return res.status(400).json({
          message:
            'ESCALATE can only be used on escalation stages'
        });
      }

      /*
       * REJECT is allowed on approval stages.
       */
      if (
        action === 'REJECT' &&
        currentStage.type !==
          'approval'
      ) {
        return res.status(400).json({
          message:
            'REJECT can only be used on approval stages'
        });
      }

      /*
       * Advance deterministic workflow.
       */
      const workflowResult =
        advanceWorkflow(
          request.stages,
          request.currentStage,
          action
        );

      /*
       * Add decision history.
       */
      const historyAction =
        action === 'APPROVE'
          ? 'APPROVED'
          : action === 'REJECT'
            ? 'REJECTED'
            : action === 'PROCESS'
              ? 'PROCESSED'
              : 'ESCALATED';

      request.decisionHistory.push({
        stage:
          currentStage.key,

        action:
          historyAction,

        performedBy:
          req.user.id,

        note,

        timestamp:
          new Date()
      });

      /*
       * Add audit event.
       */
      request.auditTrail.push({
        action:
          `WORKFLOW_${historyAction}`,

        actor:
          req.user.id,

        details: {
          stage:
            currentStage.key,

          role:
            currentStage.role,

          department:
            currentStage.department,

          workflowId:
            request.workflowId,

          workflowVersion:
            request.workflowVersion,

          previousStatus:
            request.status,

          nextStage:
            workflowResult.currentStage
        },

        timestamp:
          new Date()
      });

      /*
       * Update request workflow state.
       */
      request.stages =
        workflowResult.stages;

      request.currentStage =
        workflowResult.currentStage;

      request.status =
        workflowResult.status;

      /*
       * Keep legacy decision fields synchronized.
       */
      request.decisionBy =
        req.user.id;

      request.decisionNote =
        note;

      /*
       * Preserve old frontend compatibility.
       */
      if (
        action === 'APPROVE'
      ) {
        request.status =
          workflowResult.status ===
          'COMPLETED'
            ? 'COMPLETED'
            : 'IN_PROGRESS';
      }

      if (
        action === 'REJECT'
      ) {
        request.status =
          'REJECTED';
      }

      await request.save();

      await request.populate(
        'createdBy',
        'name email role department'
      );

      await request.populate(
        'employee',
        'name email role department'
      );

      await request.populate(
        'decisionBy',
        'name email role department'
      );

      await request.populate(
        'decisionHistory.performedBy',
        'name email role department'
      );

      res.json({
        message:
          'Workflow action completed successfully',

        request,

        workflow: {
          currentStage:
            request.currentStage,

          status:
            request.status,

          stages:
            request.stages
        },

        action: {
          stage:
            currentStage.key,

          action:
            historyAction,

          performedBy:
            req.user.id,

          note
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

/*
|--------------------------------------------------------------------------
| Legacy Decision Endpoint
|--------------------------------------------------------------------------
|
| Kept temporarily so the existing frontend does not
| immediately break.
|
| New frontend code should use:
|
| POST /api/requests/:id/action
|
*/

app.patch(
  '/api/requests/:id/decision',
  authenticate,
  authorizeAny({
    roles: [
      'Reporting Manager',
      'Department Processor',
      'Department Head',
      'HR Administrator',
      'System Administrator'
    ]
  }),
  async (req, res, next) => {
    try {
      const {
        status,
        decisionNote = ''
      } = req.body;

      if (
        ![
          'Approved',
          'Rejected'
        ].includes(status)
      ) {
        return res.status(400).json({
          message:
            'Status must be Approved or Rejected'
        });
      }

      const action =
        status === 'Approved'
          ? 'APPROVE'
          : 'REJECT';

      /*
       * Redirect the old endpoint into
       * the new workflow engine logic.
       */
      const request =
        await Request.findById(
          req.params.id
        );

      if (!request) {
        return res.status(404).json({
          message:
            'Request not found'
        });
      }

      if (
        !request.currentStage
      ) {
        return res.status(400).json({
          message:
            'This request has no active workflow stage'
        });
      }

      const currentStage =
        request.stages.find(
          (stage) =>
            stage.key ===
            request.currentStage
        );

      if (!currentStage) {
        return res.status(400).json({
          message:
            'Current workflow stage could not be found'
        });
      }

      const authorized =
        req.user.role ===
          'System Administrator' ||
        canActOnStage(
          currentStage,
          req.user
        );

      if (!authorized) {
        return res.status(403).json({
          message:
            'You are not authorized to act on the current workflow stage'
        });
      }

      if (
        currentStage.type !==
        'approval'
      ) {
        return res.status(400).json({
          message:
            'The current stage is not an approval stage'
        });
      }

      const workflowResult =
        advanceWorkflow(
          request.stages,
          request.currentStage,
          action
        );

      request.decisionHistory.push({
        stage:
          currentStage.key,

        action:
          action === 'APPROVE'
            ? 'APPROVED'
            : 'REJECTED',

        performedBy:
          req.user.id,

        note:
          decisionNote,

        timestamp:
          new Date()
      });

      request.auditTrail.push({
        action:
          `WORKFLOW_${
            action === 'APPROVE'
              ? 'APPROVED'
              : 'REJECTED'
          }`,

        actor:
          req.user.id,

        details: {
          stage:
            currentStage.key,

          source:
            'legacy_decision_endpoint'
        },

        timestamp:
          new Date()
      });

      request.stages =
        workflowResult.stages;

      request.currentStage =
        workflowResult.currentStage;

      request.status =
        workflowResult.status;

      request.decisionBy =
        req.user.id;

      request.decisionNote =
        decisionNote;

      await request.save();

      await request.populate(
        'employee',
        'name email role department'
      );

      await request.populate(
        'decisionBy',
        'name email role department'
      );

      res.json(request);
    } catch (error) {
      next(error);
    }
  }
);

/*
|--------------------------------------------------------------------------
| Error Handler
|--------------------------------------------------------------------------
*/

app.use(
  (err, req, res, next) => {
    console.error(
      '\nKnowledgeOS API Error:',
      err
    );

    /*
     * Mongoose validation errors
     */
    if (
      err.name ===
      'ValidationError'
    ) {
      return res.status(400).json({
        message:
          'Request validation failed',
        errors:
          Object.fromEntries(
            Object.entries(
              err.errors
            ).map(
              ([field, value]) => [
                field,
                value.message
              ]
            )
          )
      });
    }

    /*
     * Invalid ObjectId
     */
    if (
      err.name ===
      'CastError'
    ) {
      return res.status(400).json({
        message:
          'Invalid request ID'
      });
    }

    res.status(500).json({
      message:
        err.message ||
        'Server error'
    });
  }
);

/*
|--------------------------------------------------------------------------
| Environment Variables Check
|--------------------------------------------------------------------------
*/

if (
  !process.env.MONGODB_URI ||
  !process.env.JWT_SECRET
) {
  throw new Error(
    'Create backend/.env with MONGODB_URI and JWT_SECRET'
  );
}

/*
|--------------------------------------------------------------------------
| Database Connection
|--------------------------------------------------------------------------
*/

mongoose
  .connect(
    process.env.MONGODB_URI
  )
  .then(() => {
    app.listen(
      process.env.PORT || 5000,
      () => {
        console.log(
          'KnowledgeOS API running on port 5000'
        );

        console.log(
          `AI Service configured at ${AI_SERVICE_URL}`
        );
      }
    );
  })
  .catch((error) => {
    console.error(
      'MongoDB connection failed:',
      error.message
    );

    process.exit(1);
  });