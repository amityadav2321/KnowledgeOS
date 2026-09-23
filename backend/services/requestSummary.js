import { REQUEST_STATUS, WORKFLOW_STAGE_STATUS } from '../constants/requestStates.js';
import { canActOnStage } from './policyWorkflowEngine.js';

function idOf(value) {
  return String(value?._id || value || '');
}

function isRelevant(request, user) {
  if (user.role === 'System Administrator' || user.role === 'Administrator') return true;
  if (user.role === 'Employee') return idOf(request.createdBy) === idOf(user.id || user._id);

  const userId = idOf(user.id || user._id);
  return (request.stages || []).some((stage) => (
    idOf(stage.assignedTo) === userId
    || (stage.status === WORKFLOW_STAGE_STATUS.ACTIVE && canActOnStage(stage, user))
  ));
}

export function summarizeRequests(requests, user) {
  const summary = { total: 0, active: 0, actionable: 0, completed: 0, rejected: 0 };

  for (const request of requests.filter((item) => isRelevant(item, user))) {
    summary.total += 1;
    const activeStage = (request.stages || []).find((stage) => stage.status === WORKFLOW_STAGE_STATUS.ACTIVE);
    const canAct = activeStage && canActOnStage(activeStage, user);
    if (canAct || ((user.role === 'Employee' || user.role === 'System Administrator' || user.role === 'Administrator') && activeStage)) {
      summary.active += 1;
      if (canAct || user.role === 'Employee') summary.actionable += 1;
      continue;
    }

    if (request.status === REQUEST_STATUS.REJECTED) {
      summary.rejected += 1;
      continue;
    }
    if ([REQUEST_STATUS.COMPLETED, REQUEST_STATUS.APPROVED].includes(request.status)) {
      summary.completed += 1;
      continue;
    }

    // A completed stage represents work completed by this user's role even
    // when a later workflow stage keeps the overall request in progress.
    const ownsCompletedStage = (request.stages || []).some((stage) => (
      idOf(stage.assignedTo) === idOf(user.id || user._id)
      && stage.status === WORKFLOW_STAGE_STATUS.COMPLETED
    ));
    if (ownsCompletedStage) summary.completed += 1;
  }

  return summary;
}
