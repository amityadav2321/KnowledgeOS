import { getWorkflow } from '../config/workflows.js';
import { getPolicy } from '../config/policies.js';

const WORKFLOW_VERSION = 1;

/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
*/

function normalizeAmount(value) {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }

  const cleaned = String(value)
    .replace(/₹/g, '')
    .replace(/,/g, '')
    .replace(/[^\d.-]/g, '');

  const amount = Number(cleaned);

  return Number.isFinite(amount) ? amount : null;
}

function normalizePriority(priority) {
  if (!priority) {
    return 'NORMAL';
  }

  const value = String(priority).trim().toUpperCase();

  if (value === 'HIGH') {
    return 'HIGH';
  }

  if (value === 'CRITICAL') {
    return 'CRITICAL';
  }

  if (value === 'LOW') {
    return 'LOW';
  }

  return 'NORMAL';
}

function createStage(stage) {
  return {
    key: stage.key,
    role: stage.role,
    department: stage.department || null,
    type: stage.type,
    status: 'PENDING',
    assignedTo: null,
    decision: null,
    decisionNote: '',
    startedAt: null,
    completedAt: null
  };
}

function activateFirstStage(stages) {
  if (stages.length === 0) {
    return null;
  }

  stages[0].status = 'ACTIVE';
  stages[0].startedAt = new Date();

  return stages[0].key;
}

function skipStage(stage) {
  stage.status = 'SKIPPED';
  stage.completedAt = new Date();
}

/*
|--------------------------------------------------------------------------
| Purchase Routing
|--------------------------------------------------------------------------
|
| <= ₹25,000
| Employee → Reporting Manager → Procurement
|
| > ₹25,000
| Employee → Reporting Manager → Department Head → Procurement
|
*/

function buildPurchaseStages(baseStages, entities = {}) {
  const amount = normalizeAmount(
    entities.amount ??
      entities.purchaseAmount ??
      entities.price ??
      entities.cost
  );

  if (amount === null) {
    return {
      stages: baseStages.map(createStage),
      policyApplied: false,
      policyReason:
        'Purchase amount was not available, so the standard purchase workflow is retained.',
      amount: null
    };
  }

  const policy = getPolicy('PURCHASE_REQUEST');

  if (!policy) {
    return {
      stages: baseStages.map(createStage),
      policyApplied: false,
      policyReason: 'No purchase policy configuration was found.',
      amount
    };
  }

  const departmentHeadRequired = amount > 25000;

  const stages = [
    {
      key: 'MANAGER_APPROVAL',
      role: 'Reporting Manager',
      department: null,
      type: 'approval'
    }
  ];

  if (departmentHeadRequired) {
    stages.push({
      key: 'DEPARTMENT_HEAD_APPROVAL',
      role: 'Department Head',
      department: null,
      type: 'approval'
    });
  }

  stages.push({
    key: 'PROCUREMENT_PROCESSING',
    role: 'Department Processor',
    department: 'FINANCE_PROCUREMENT',
    type: 'processing'
  });

  return {
    stages: stages.map(createStage),
    policyApplied: true,
    policyReason: departmentHeadRequired
      ? `Purchase amount ₹${amount.toLocaleString(
          'en-IN'
        )} exceeds ₹25,000, so Department Head approval is required.`
      : `Purchase amount ₹${amount.toLocaleString(
          'en-IN'
        )} is within the ₹25,000 threshold, so only Reporting Manager approval is required.`,
    amount
  };
}

/*
|--------------------------------------------------------------------------
| IT Service Routing
|--------------------------------------------------------------------------
*/

function buildITServiceStages(baseStages, entities = {}) {
  const approvalRequired =
    entities.approvalRequired === true ||
    String(entities.approvalRequired).toLowerCase() === 'true';

  if (!approvalRequired) {
    return {
      stages: baseStages.map(createStage),
      policyApplied: false,
      policyReason:
        'No approval requirement was identified, so the request goes directly to IT processing.'
    };
  }

  return {
    stages: [
      {
        key: 'MANAGER_APPROVAL',
        role: 'Reporting Manager',
        department: null,
        type: 'approval'
      },
      {
        key: 'IT_PROCESSING',
        role: 'Department Processor',
        department: 'IT',
        type: 'processing'
      }
    ].map(createStage),
    policyApplied: true,
    policyReason:
      'The request requires approval, so Reporting Manager approval is added before IT processing.'
  };
}

/*
|--------------------------------------------------------------------------
| Security Incident Routing
|--------------------------------------------------------------------------
*/

function buildSecurityIncidentStages(baseStages, priority) {
  const normalizedPriority = normalizePriority(priority);

  const highSeverity =
    normalizedPriority === 'HIGH' ||
    normalizedPriority === 'CRITICAL';

  const stages = [
    {
      key: 'SECURITY_TRIAGE',
      role: 'Department Processor',
      department: 'INFORMATION_SECURITY',
      type: 'processing'
    }
  ];

  if (highSeverity) {
    stages.push({
      key: 'SECURITY_MANAGEMENT',
      role: 'Department Head',
      department: 'INFORMATION_SECURITY',
      type: 'escalation'
    });
  }

  const result = stages.map(createStage);

  if (!highSeverity) {
    /*
     * The configured escalation stage exists in the base workflow,
     * but it is not required for Normal/Low incidents.
     */
    const configuredEscalation = baseStages.find(
      (stage) => stage.key === 'SECURITY_MANAGEMENT'
    );

    if (configuredEscalation) {
      const skippedStage = createStage(configuredEscalation);
      skipStage(skippedStage);
      result.push(skippedStage);
    }
  }

  return {
    stages: result,
    policyApplied: true,
    policyReason: highSeverity
      ? `${normalizedPriority} severity requires escalation to the Information Security Department Head.`
      : `${normalizedPriority} severity does not require Department Head escalation.`
  };
}

/*
|--------------------------------------------------------------------------
| Generic Workflow Routing
|--------------------------------------------------------------------------
*/

function buildGenericStages(workflow) {
  return workflow.stages.map(createStage);
}

/*
|--------------------------------------------------------------------------
| Main Workflow Resolution
|--------------------------------------------------------------------------
*/

export function resolveWorkflow({
  intent,
  entities = {},
  priority = 'NORMAL'
}) {
  if (!intent) {
    throw new Error('Workflow resolution requires an intent');
  }

  const workflow = getWorkflow(intent);

  if (!workflow) {
    throw new Error(`No workflow configured for intent: ${intent}`);
  }

  let result;

  switch (intent) {
    case 'PURCHASE_REQUEST':
      result = buildPurchaseStages(workflow.stages, entities);
      break;

    case 'IT_SERVICE_REQUEST':
      result = buildITServiceStages(workflow.stages, entities);
      break;

    case 'SECURITY_INCIDENT':
      result = buildSecurityIncidentStages(
        workflow.stages,
        priority
      );
      break;

    default:
      result = {
        stages: buildGenericStages(workflow),
        policyApplied: false,
        policyReason: 'Standard workflow configuration applied.'
      };
  }

  const currentStage = activateFirstStage(result.stages);

  return {
    workflowId: intent,
    workflowName: workflow.name,
    department: workflow.department,
    workflowVersion: WORKFLOW_VERSION,
    currentStage,
    stages: result.stages,
    policyApplied: result.policyApplied,
    policyReason: result.policyReason,
    policyVersion: getPolicy(intent)?.version || null,
    routingMetadata: {
      intent,
      priority: normalizePriority(priority),
      entities
    }
  };
}

/*
|--------------------------------------------------------------------------
| Stage Authorization
|--------------------------------------------------------------------------
|
| Determines whether a user is allowed to act on the current stage.
|
*/

export function canActOnStage(stage, user) {
  if (!stage || !user) {
    return false;
  }

  if (stage.status !== 'ACTIVE') {
    return false;
  }

  /*
   * Reporting Manager stage
   */
  if (stage.role === 'Reporting Manager') {
    return user.role === 'Reporting Manager';
  }

  /*
   * Department Processor stage
   *
   * Department Processor must belong to the
   * department responsible for the stage.
   */
  if (stage.role === 'Department Processor') {
    return (
      user.role === 'Department Processor' &&
      user.department === stage.department
    );
  }

  /*
   * Department Head stage
   *
   * Some workflows, such as Purchase Request,
   * require a Department Head without binding
   * the stage to a specific department.
   *
   * If a department is explicitly configured,
   * enforce the department match.
   *
   * If department is null, role is sufficient.
   */
  if (stage.role === 'Department Head') {
    if (user.role !== 'Department Head') {
      return false;
    }

    if (!stage.department) {
      return true;
    }

    return user.department === stage.department;
  }

  /*
   * HR Administrator
   */
  if (stage.role === 'HR Administrator') {
    return (
      user.role === 'HR Administrator' &&
      user.department === 'HR'
    );
  }

  /*
   * Knowledge Administrator and System Administrator
   * are administrative roles and are not normal workflow actors.
   */
  return false;
}

/*
|--------------------------------------------------------------------------
| Advance Workflow
|--------------------------------------------------------------------------
*/

export function advanceWorkflow(stages, completedStageKey, action) {
  if (!Array.isArray(stages) || stages.length === 0) {
    throw new Error('Workflow contains no stages');
  }

  const currentIndex = stages.findIndex(
    (stage) => stage.key === completedStageKey
  );

  if (currentIndex === -1) {
    throw new Error(
      `Stage ${completedStageKey} does not exist in this workflow`
    );
  }

  const currentStage = stages[currentIndex];

  if (currentStage.status !== 'ACTIVE') {
    throw new Error(
      `Stage ${completedStageKey} is not active`
    );
  }

  const now = new Date();

  if (action === 'REJECT') {
    currentStage.status = 'REJECTED';
    currentStage.decision = 'REJECTED';
    currentStage.completedAt = now;

    return {
      stages,
      currentStage: null,
      status: 'REJECTED'
    };
  }

  if (action === 'APPROVE') {
    currentStage.status = 'COMPLETED';
    currentStage.decision = 'APPROVED';
    currentStage.completedAt = now;
  } else if (action === 'PROCESS') {
    currentStage.status = 'COMPLETED';
    currentStage.decision = 'PROCESSED';
    currentStage.completedAt = now;
  } else if (action === 'ESCALATE') {
    currentStage.status = 'COMPLETED';
    currentStage.decision = 'ESCALATED';
    currentStage.completedAt = now;
  } else {
    throw new Error(`Unsupported workflow action: ${action}`);
  }

  const nextStage = stages.find(
    (stage) => stage.status === 'PENDING'
  );

  if (!nextStage) {
    return {
      stages,
      currentStage: null,
      status: 'COMPLETED'
    };
  }

  nextStage.status = 'ACTIVE';
  nextStage.startedAt = now;

  return {
    stages,
    currentStage: nextStage.key,
    status: 'IN_PROGRESS'
  };
}