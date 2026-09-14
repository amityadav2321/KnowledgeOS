import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';

const requestSchema = new mongoose.Schema(
  {
    requestId: {
      type: String,
      default: () => `KOS-${randomUUID()}`,
      unique: true,
      immutable: true
    },
    /*
    |--------------------------------------------------------------------------
    | Original User Request
    |--------------------------------------------------------------------------
    */

    rawRequest: {
      type: String,
      required: true,
      trim: true
    },

    /*
    |--------------------------------------------------------------------------
    | AI Understanding
    |--------------------------------------------------------------------------
    */

    intent: {
      type: String,
      default: 'UNKNOWN'
    },

    department: {
      type: String,
      enum: [
        'HR',
        'IT',
        'INFORMATION_SECURITY',
        'FINANCE_PROCUREMENT',
        'ADMINISTRATION_FACILITIES'
      ],
      required: true
    },

    entities: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },

    confidence: {
      type: Number,
      min: 0,
      max: 1,
      default: 0
    },

    actionRequired: {
      type: Boolean,
      default: true
    },

    priority: {
      type: String,
      enum: ['LOW', 'NORMAL', 'HIGH', 'CRITICAL'],
      default: 'NORMAL'
    },

    routingMetadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },

    /*
    |--------------------------------------------------------------------------
    | Knowledge Grounding
    |--------------------------------------------------------------------------
    */

    knowledgeEvidence: {
      type: [
        {
          source: {
            type: String
          },

          title: {
            type: String
          },

          excerpt: {
            type: String
          },

          relevance: {
            type: Number
          },

          documentVersion: {
            type: String
          },

          documentId: {
            type: String
          },

          status: {
            type: String
          },

          effectiveDate: {
            type: String
          }
        }
      ],
      default: []
    },

    /*
    |--------------------------------------------------------------------------
    | Workflow
    |--------------------------------------------------------------------------
    */

    workflowId: {
      type: String,
      default: null
    },

    workflowVersion: {
      type: Number,
      default: 1
    },

    currentStage: {
      type: String,
      default: null
    },

    stages: {
      type: [
        {
          key: {
            type: String,
            required: true
          },

          role: {
            type: String,
            required: true
          },

          department: {
            type: String
          },

          type: {
            type: String,
            enum: [
              'approval',
              'processing',
              'escalation',
              'resolution'
            ],
            required: true
          },

          status: {
            type: String,
            enum: [
              'PENDING',
              'ACTIVE',
              'COMPLETED',
              'SKIPPED',
              'REJECTED'
            ],
            default: 'PENDING'
          },

          assignedTo: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            default: null
          },

          decision: {
            type: String,
            enum: [
              'APPROVED',
              'REJECTED',
              'PROCESSED',
              'ESCALATED',
              null
            ],
            default: null
          },

          decisionNote: {
            type: String,
            default: ''
          },

          startedAt: {
            type: Date,
            default: null
          },

          completedAt: {
            type: Date,
            default: null
          }
        }
      ],
      default: []
    },

    /*
    |--------------------------------------------------------------------------
    | Overall Request Status
    |--------------------------------------------------------------------------
    */

    status: {
      type: String,
      enum: [
        'PENDING',
        'IN_PROGRESS',
        'APPROVED',
        'REJECTED',
        'COMPLETED',
        'CANCELLED'
      ],
      default: 'PENDING'
    },

    /*
    |--------------------------------------------------------------------------
    | Request Creator
    |--------------------------------------------------------------------------
    */

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    /*
    |--------------------------------------------------------------------------
    | Decision History
    |--------------------------------------------------------------------------
    */

    decisionHistory: {
      type: [
        {
          stage: {
            type: String,
            required: true
          },

          action: {
            type: String,
            enum: [
              'APPROVED',
              'REJECTED',
              'PROCESSED',
              'ESCALATED',
              'COMMENTED'
            ],
            required: true
          },

          performedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
          },

          note: {
            type: String,
            default: ''
          },

          timestamp: {
            type: Date,
            default: Date.now
          }
        }
      ],
      default: []
    },

    /*
    |--------------------------------------------------------------------------
    | Audit Trail
    |--------------------------------------------------------------------------
    */

    auditTrail: {
      type: [
        {
          action: {
            type: String,
            required: true
          },

          actor: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            default: null
          },

          details: {
            type: mongoose.Schema.Types.Mixed,
            default: {}
          },

          timestamp: {
            type: Date,
            default: Date.now
          }
        }
      ],
      default: []
    },

    /*
    |--------------------------------------------------------------------------
    | Legacy Compatibility Fields
    |--------------------------------------------------------------------------
    |
    | These fields temporarily keep the existing frontend/database
    | compatible while we migrate to the new KnowledgeOS workflow.
    |
    */

    type: {
      type: String,
      enum: ['leave', 'device'],
      default: undefined
    },

    requestType: {
      type: String,
      default: ''
    },

    reason: {
      type: String,
      default: ''
    },

    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },

    decisionBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },

    decisionNote: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

/*
|--------------------------------------------------------------------------
| Indexes
|--------------------------------------------------------------------------
|
| These will become important when employees and departments have
| many requests.
|
*/

requestSchema.index({
  createdBy: 1,
  createdAt: -1
});

requestSchema.index({
  department: 1,
  status: 1,
  createdAt: -1
});

requestSchema.index({
  workflowId: 1,
  currentStage: 1,
  status: 1
});

export default mongoose.model(
  'Request',
  requestSchema
);
