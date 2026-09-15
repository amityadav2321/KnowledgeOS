import assert from 'node:assert/strict';
import test from 'node:test';

import {
  resolveWorkflow,
  canActOnStage,
  advanceWorkflow
} from '../services/policyWorkflowEngine.js';

const employeeManager = { id: 'manager-1', role: 'Reporting Manager' };
const financeProcessor = { id: 'finance-1', role: 'Department Processor', department: 'FINANCE_PROCUREMENT' };
const financeHead = { id: 'head-1', role: 'Department Head', department: 'FINANCE_PROCUREMENT' };
const securityProcessor = { id: 'security-1', role: 'Department Processor', department: 'INFORMATION_SECURITY' };
const securityHead = { id: 'security-head-1', role: 'Department Head', department: 'INFORMATION_SECURITY' };
const hrAdmin = { id: 'hr-1', role: 'HR Administrator', department: 'HR' };
const facilitiesProcessor = { id: 'facilities-1', role: 'Department Processor', department: 'ADMINISTRATION_FACILITIES' };

function stageKeys(workflow) {
  return workflow.stages.map((stage) => stage.key);
}

test('resolves all eight planned workflows with an active first stage', () => {
  const cases = [
    ['LEAVE_REQUEST', {}, 'HR'],
    ['WFH_REQUEST', {}, 'HR'],
    ['IT_SERVICE_REQUEST', {}, 'IT'],
    ['ACCESS_REQUEST', { resource: 'standard Git repository' }, 'IT'],
    ['REIMBURSEMENT_REQUEST', {}, 'FINANCE_PROCUREMENT'],
    ['PURCHASE_REQUEST', { amount: 80000 }, 'FINANCE_PROCUREMENT'],
    ['SECURITY_INCIDENT', {}, 'INFORMATION_SECURITY'],
    ['FACILITIES_REQUEST', {}, 'ADMINISTRATION_FACILITIES']
  ];

  for (const [intent, entities, department] of cases) {
    const workflow = resolveWorkflow({ intent, entities });
    assert.equal(workflow.workflowId, intent);
    assert.equal(workflow.department, department);
    assert.equal(workflow.currentStage, workflow.stages[0].key);
    assert.equal(workflow.stages[0].status, 'ACTIVE');
  }
});

test('purchase routing remains policy-driven by amount', () => {
  const low = resolveWorkflow({ intent: 'PURCHASE_REQUEST', entities: { amount: 5000 } });
  const medium = resolveWorkflow({ intent: 'PURCHASE_REQUEST', entities: { amount: 50000 } });
  const high = resolveWorkflow({ intent: 'PURCHASE_REQUEST', entities: { amount: 150000 } });

  assert.equal(low.policyApplied, true);
  assert.equal(low.routingMetadata.policyTier, 'TIER_1');
  assert.deepEqual(stageKeys(low), ['MANAGER_APPROVAL', 'PROCUREMENT_PROCESSING']);

  assert.equal(medium.routingMetadata.policyTier, 'TIER_2');
  assert.deepEqual(stageKeys(medium), ['MANAGER_APPROVAL', 'FINANCE_PROCESSING', 'PROCUREMENT_PROCESSING']);

  assert.equal(high.routingMetadata.policyTier, 'TIER_3');
  assert.deepEqual(stageKeys(high), ['MANAGER_APPROVAL', 'FINANCE_PROCESSING', 'DEPARTMENT_HEAD_APPROVAL', 'PROCUREMENT_PROCESSING']);
});

test('access routing distinguishes standard IT resources from security-sensitive resources', () => {
  const standard = resolveWorkflow({ intent: 'ACCESS_REQUEST', entities: { resource: 'internal Git repository' } });
  const sensitive = resolveWorkflow({ intent: 'ACCESS_REQUEST', entities: { resource: 'production administrator credentials' } });

  assert.equal(standard.department, 'IT');
  assert.equal(standard.stages[1].department, 'IT');
  assert.equal(sensitive.department, 'INFORMATION_SECURITY');
  assert.equal(sensitive.stages[1].department, 'INFORMATION_SECURITY');
});

test('security incidents escalate only for HIGH or CRITICAL priority', () => {
  const normal = resolveWorkflow({ intent: 'SECURITY_INCIDENT', priority: 'NORMAL' });
  const high = resolveWorkflow({ intent: 'SECURITY_INCIDENT', priority: 'HIGH' });
  const critical = resolveWorkflow({ intent: 'SECURITY_INCIDENT', priority: 'CRITICAL' });

  assert.equal(normal.stages[0].key, 'SECURITY_TRIAGE');
  assert.equal(normal.stages[1].status, 'SKIPPED');
  assert.equal(high.stages[1].status, 'PENDING');
  assert.equal(critical.stages[1].status, 'PENDING');
});

test('stage authorization enforces role and department boundaries', () => {
  const leave = resolveWorkflow({ intent: 'LEAVE_REQUEST' });
  assert.equal(canActOnStage(leave.stages[0], employeeManager), true);
  assert.equal(canActOnStage(leave.stages[1], hrAdmin), false); // not active yet

  const purchase = resolveWorkflow({ intent: 'PURCHASE_REQUEST', entities: { amount: 150000 } });
  assert.equal(canActOnStage(purchase.stages[0], employeeManager), true);
  assert.equal(canActOnStage(purchase.stages[0], financeProcessor), false);
  assert.equal(canActOnStage(purchase.stages[2], financeHead), false); // pending stage
  assert.equal(canActOnStage(purchase.stages[3], financeProcessor), false); // pending stage

  const facilities = resolveWorkflow({ intent: 'FACILITIES_REQUEST' });
  assert.equal(canActOnStage(facilities.stages[0], facilitiesProcessor), true);
  assert.equal(canActOnStage(facilities.stages[0], securityProcessor), false);
  assert.equal(canActOnStage(facilities.stages[0], securityHead), false);
});

test('workflow advancement completes, activates the next stage, and records terminal completion', () => {
  const workflow = resolveWorkflow({ intent: 'REIMBURSEMENT_REQUEST' });

  const first = advanceWorkflow(workflow.stages, 'MANAGER_APPROVAL', 'APPROVE');
  assert.equal(first.status, 'IN_PROGRESS');
  assert.equal(first.currentStage, 'FINANCE_PROCESSING');
  assert.equal(first.stages[0].status, 'COMPLETED');
  assert.equal(first.stages[1].status, 'ACTIVE');

  const second = advanceWorkflow(first.stages, 'FINANCE_PROCESSING', 'PROCESS');
  assert.equal(second.status, 'COMPLETED');
  assert.equal(second.currentStage, null);
  assert.equal(second.stages[1].status, 'COMPLETED');
});

test('workflow rejection is terminal and does not activate another stage', () => {
  const workflow = resolveWorkflow({ intent: 'LEAVE_REQUEST' });
  const result = advanceWorkflow(workflow.stages, 'MANAGER_APPROVAL', 'REJECT');

  assert.equal(result.status, 'REJECTED');
  assert.equal(result.currentStage, null);
  assert.equal(result.stages[0].status, 'REJECTED');
  assert.equal(result.stages[1].status, 'PENDING');
});
