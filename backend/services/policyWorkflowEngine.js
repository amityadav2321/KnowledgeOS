import { getWorkflow } from '../config/workflows.js';
import { getPolicy } from '../config/policies.js';

const WORKFLOW_VERSION = 1;

function normalizeAmount(value) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  const cleaned = String(value).replace(/₹/g, '').replace(/,/g, '').replace(/[^\d.-]/g, '');
  const amount = Number(cleaned);
  return Number.isFinite(amount) ? amount : null;
}

function normalizePriority(priority) {
  const value = String(priority || 'NORMAL').trim().toUpperCase();
  return ['LOW', 'NORMAL', 'HIGH', 'CRITICAL'].includes(value) ? value : 'NORMAL';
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
  if (!stages.length) return null;
  stages[0].status = 'ACTIVE';
  stages[0].startedAt = new Date();
  return stages[0].key;
}

function skipStage(stage) {
  stage.status = 'SKIPPED';
  stage.completedAt = new Date();
}

function buildPurchaseStages(baseStages, entities = {}) {
  const amount = normalizeAmount(entities.amount ?? entities.purchaseAmount ?? entities.price ?? entities.cost);
  if (amount === null) {
    return {
      stages: baseStages.map(createStage),
      policyApplied: false,
      policyReason: 'Purchase amount was not available, so the standard purchase workflow is retained.',
      amount: null
    };
  }

  const policy = getPolicy('PURCHASE_REQUEST');
  if (!policy) {
    return { stages: baseStages.map(createStage), policyApplied: false, policyReason: 'No purchase policy configuration was found.', amount };
  }

  const tier = amount <= 25000 ? 1 : amount <= 100000 ? 2 : 3;
  const stages = [
    { key: 'MANAGER_APPROVAL', role: 'Reporting Manager', department: null, type: 'approval' }
  ];

  if (tier === 2) {
    stages.push({ key: 'FINANCE_PROCESSING', role: 'Department Processor', department: 'FINANCE_PROCUREMENT', type: 'processing' });
  }

  if (tier === 3) {
    stages.push({ key: 'FINANCE_PROCESSING', role: 'Department Processor', department: 'FINANCE_PROCUREMENT', type: 'processing' });
    stages.push({ key: 'DEPARTMENT_HEAD_APPROVAL', role: 'Department Head', department: 'FINANCE_PROCUREMENT', type: 'approval' });
  }

  stages.push({ key: 'PROCUREMENT_PROCESSING', role: 'Department Processor', department: 'FINANCE_PROCUREMENT', type: 'processing' });

  const descriptions = {
    1: `Purchase amount ₹${amount.toLocaleString('en-IN')} is within Tier 1 (up to ₹25,000): Reporting Manager approval before Procurement processing.`,
    2: `Purchase amount ₹${amount.toLocaleString('en-IN')} is Tier 2 (₹25,001–₹1,00,000): Reporting Manager approval followed by Finance/Procurement processing.`,
    3: `Purchase amount ₹${amount.toLocaleString('en-IN')} is Tier 3 (above ₹1,00,000): Reporting Manager, Finance/Procurement, then Department Head approval before Procurement processing.`
  };

  return { stages: stages.map(createStage), policyApplied: true, policyReason: descriptions[tier], amount, policyTier: tier };
}

function buildITServiceStages(baseStages, entities = {}) {
  const approvalRequired = entities.approvalRequired === true || String(entities.approvalRequired).toLowerCase() === 'true';
  if (!approvalRequired) {
    return { stages: baseStages.map(createStage), policyApplied: false, policyReason: 'No approval requirement was identified, so the request goes directly to IT processing.' };
  }
  return {
    stages: [
      { key: 'MANAGER_APPROVAL', role: 'Reporting Manager', department: null, type: 'approval' },
      { key: 'IT_PROCESSING', role: 'Department Processor', department: 'IT', type: 'processing' }
    ].map(createStage),
    policyApplied: true,
    policyReason: 'The request requires approval, so Reporting Manager approval is added before IT processing.'
  };
}

function buildSecurityIncidentStages(baseStages, priority) {
  const severity = normalizePriority(priority);
  const highSeverity = severity === 'HIGH' || severity === 'CRITICAL';
  const stages = [{ key: 'SECURITY_TRIAGE', role: 'Department Processor', department: 'INFORMATION_SECURITY', type: 'processing' }];
  if (highSeverity) {
    stages.push({ key: 'SECURITY_MANAGEMENT', role: 'Department Head', department: 'INFORMATION_SECURITY', type: 'escalation' });
  } else {
    const configured = baseStages.find(stage => stage.key === 'SECURITY_MANAGEMENT');
    if (configured) { const skipped = createStage(configured); skipStage(skipped); stages.push(skipped); }
  }
  return {
    stages: stages.map(stage => stage.status ? stage : createStage(stage)),
    policyApplied: true,
    policyReason: highSeverity ? `${severity} severity requires escalation to the Information Security Department Head.` : `${severity} severity does not require Department Head escalation.`
  };
}

export function resolveWorkflow({ intent, entities = {}, priority = 'NORMAL' }) {
  if (!intent) throw new Error('Workflow resolution requires an intent');
  const workflow = getWorkflow(intent);
  if (!workflow) throw new Error(`No workflow configured for intent: ${intent}`);

  let result;
  switch (intent) {
    case 'PURCHASE_REQUEST': result = buildPurchaseStages(workflow.stages, entities); break;
    case 'IT_SERVICE_REQUEST': result = buildITServiceStages(workflow.stages, entities); break;
    case 'SECURITY_INCIDENT': result = buildSecurityIncidentStages(workflow.stages, priority); break;
    default: result = { stages: workflow.stages.map(createStage), policyApplied: false, policyReason: 'Standard workflow configuration applied.' };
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
    routingMetadata: { intent, priority: normalizePriority(priority), entities, policyTier: result.policyTier || null }
  };
}

export function canActOnStage(stage, user) {
  if (!stage || !user || stage.status !== 'ACTIVE') return false;
  if (stage.role === 'Reporting Manager') return user.role === 'Reporting Manager';
  if (stage.role === 'Department Processor') return user.role === 'Department Processor' && user.department === stage.department;
  if (stage.role === 'Department Head') return user.role === 'Department Head' && (!stage.department || user.department === stage.department);
  if (stage.role === 'HR Administrator') return user.role === 'HR Administrator' && user.department === 'HR';
  return false;
}

export function advanceWorkflow(stages, completedStageKey, action) {
  if (!Array.isArray(stages) || !stages.length) throw new Error('Workflow contains no stages');
  const index = stages.findIndex(stage => stage.key === completedStageKey);
  if (index < 0) throw new Error(`Stage ${completedStageKey} does not exist in this workflow`);
  const current = stages[index];
  if (current.status !== 'ACTIVE') throw new Error(`Stage ${completedStageKey} is not active`);
  const now = new Date();

  if (action === 'REJECT') {
    current.status = 'REJECTED'; current.decision = 'REJECTED'; current.completedAt = now;
    return { stages, currentStage: null, status: 'REJECTED' };
  }

  const decisions = { APPROVE: 'APPROVED', PROCESS: 'PROCESSED', ESCALATE: 'ESCALATED' };
  if (!decisions[action]) throw new Error(`Unsupported workflow action: ${action}`);
  current.status = 'COMPLETED'; current.decision = decisions[action]; current.completedAt = now;

  const next = stages.find(stage => stage.status === 'PENDING');
  if (!next) return { stages, currentStage: null, status: 'COMPLETED' };
  next.status = 'ACTIVE'; next.startedAt = now;
  return { stages, currentStage: next.key, status: 'IN_PROGRESS' };
}
