export const WORKFLOWS = {
  LEAVE_REQUEST: {
    name: 'Leave Request', department: 'HR',
    stages: [
      { key: 'MANAGER_APPROVAL', role: 'Reporting Manager', type: 'approval' },
      { key: 'HR_PROCESSING', role: 'HR Administrator', department: 'HR', type: 'processing' }
    ]
  },
  WFH_REQUEST: {
    name: 'Work From Home Request', department: 'HR',
    stages: [
      { key: 'MANAGER_APPROVAL', role: 'Reporting Manager', type: 'approval' },
      { key: 'HR_PROCESSING', role: 'HR Administrator', department: 'HR', type: 'processing' }
    ]
  },
  IT_SERVICE_REQUEST: {
    name: 'IT Service Request', department: 'IT',
    stages: [
      { key: 'IT_PROCESSING', role: 'Department Processor', department: 'IT', type: 'processing' }
    ]
  },
  ACCESS_REQUEST: {
    name: 'Access Request', department: 'INFORMATION_SECURITY',
    stages: [
      { key: 'MANAGER_APPROVAL', role: 'Reporting Manager', type: 'approval' },
      { key: 'SECURITY_PROCESSING', role: 'Department Processor', department: 'INFORMATION_SECURITY', type: 'processing' }
    ]
  },
  REIMBURSEMENT_REQUEST: {
    name: 'Reimbursement', department: 'FINANCE_PROCUREMENT',
    stages: [
      { key: 'MANAGER_APPROVAL', role: 'Reporting Manager', type: 'approval' },
      { key: 'FINANCE_PROCESSING', role: 'Department Processor', department: 'FINANCE_PROCUREMENT', type: 'processing' }
    ]
  },
  PURCHASE_REQUEST: {
    name: 'Purchase Request', department: 'FINANCE_PROCUREMENT', policyDriven: true,
    stages: [
      { key: 'MANAGER_APPROVAL', role: 'Reporting Manager', type: 'approval' },
      { key: 'PROCUREMENT_PROCESSING', role: 'Department Processor', department: 'FINANCE_PROCUREMENT', type: 'processing' }
    ]
  },
  SECURITY_INCIDENT: {
    name: 'Security Incident', department: 'INFORMATION_SECURITY',
    stages: [
      { key: 'SECURITY_TRIAGE', role: 'Department Processor', department: 'INFORMATION_SECURITY', type: 'processing' },
      { key: 'SECURITY_MANAGEMENT', role: 'Department Head', department: 'INFORMATION_SECURITY', type: 'escalation', condition: 'HIGH_OR_CRITICAL' }
    ]
  },
  FACILITIES_REQUEST: {
    name: 'Facilities / Safety Request', department: 'ADMINISTRATION_FACILITIES',
    stages: [
      { key: 'FACILITIES_PROCESSING', role: 'Department Processor', department: 'ADMINISTRATION_FACILITIES', type: 'processing' },
      { key: 'FACILITIES_RESOLUTION', role: 'Department Processor', department: 'ADMINISTRATION_FACILITIES', type: 'resolution' }
    ]
  }
};

export function getWorkflow(workflowId) {
  return WORKFLOWS[workflowId] || null;
}
