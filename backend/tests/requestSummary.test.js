import assert from 'node:assert/strict';
import test from 'node:test';

import { REQUEST_STATUS, WORKFLOW_STAGE_STATUS } from '../constants/requestStates.js';
import { resolveWorkflow, advanceWorkflow } from '../services/policyWorkflowEngine.js';
import { summarizeRequests } from '../services/requestSummary.js';

const akshay = { id: 'employee-1', role: 'Employee' };
const meera = { id: 'manager-1', role: 'Reporting Manager' };
const procurement = { id: 'processor-1', role: 'Department Processor', department: 'FINANCE_PROCUREMENT' };

function purchaseRequest() {
  const workflow = resolveWorkflow({ intent: 'PURCHASE_REQUEST' });
  workflow.stages[0].assignedTo = meera.id;
  return {
    createdBy: akshay.id,
    status: REQUEST_STATUS.IN_PROGRESS,
    currentStage: workflow.currentStage,
    stages: workflow.stages
  };
}

test('manager queue moves an approved stage to completed manager work without double-counting', () => {
  const request = purchaseRequest();
  const before = summarizeRequests([request], meera);
  assert.deepEqual(before, { total: 1, active: 1, actionable: 1, completed: 0, rejected: 0 });

  const transition = advanceWorkflow(request.stages, request.currentStage, 'APPROVE');
  request.stages = transition.stages;
  request.currentStage = transition.currentStage;
  request.status = transition.status;
  request.stages[1].assignedTo = procurement.id;

  const after = summarizeRequests([request], meera);
  assert.equal(request.status, REQUEST_STATUS.IN_PROGRESS);
  assert.equal(request.currentStage, 'PROCUREMENT_PROCESSING');
  assert.deepEqual(after, { total: 1, active: 0, actionable: 0, completed: 1, rejected: 0 });
  assert.equal(after.active + after.completed + after.rejected, after.total);
});

test('requester sees persisted in-progress state until the downstream purchase stage completes', () => {
  const request = purchaseRequest();
  const approval = advanceWorkflow(request.stages, request.currentStage, 'APPROVE');
  request.stages = approval.stages;
  request.currentStage = approval.currentStage;
  request.status = approval.status;
  request.stages[1].assignedTo = procurement.id;

  assert.equal(summarizeRequests([request], akshay).active, 1);
  const processing = advanceWorkflow(request.stages, request.currentStage, 'PROCESS');
  request.stages = processing.stages;
  request.currentStage = processing.currentStage;
  request.status = processing.status;
  request.stages[1].assignedTo = procurement.id;
  assert.equal(request.status, REQUEST_STATUS.COMPLETED);
  assert.deepEqual(summarizeRequests([request], akshay), { total: 1, active: 0, actionable: 0, completed: 1, rejected: 0 });
});

test('manager rejection becomes a single persisted rejected outcome and leaves the action queue', () => {
  const request = purchaseRequest();
  const transition = advanceWorkflow(request.stages, request.currentStage, 'REJECT');
  request.stages = transition.stages;
  request.currentStage = transition.currentStage;
  request.status = transition.status;

  assert.equal(request.stages[0].status, WORKFLOW_STAGE_STATUS.REJECTED);
  assert.deepEqual(summarizeRequests([request], meera), { total: 1, active: 0, actionable: 0, completed: 0, rejected: 1 });
  assert.deepEqual(summarizeRequests([request], akshay), { total: 1, active: 0, actionable: 0, completed: 0, rejected: 1 });
});
