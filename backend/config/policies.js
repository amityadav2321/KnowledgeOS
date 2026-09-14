export const POLICIES = {
  PURCHASE_REQUEST: {
    version: 1,

    approvalThresholds: [
      {
        condition: 'AMOUNT_LTE',
        value: 25000,
        additionalRole: null,
        description:
          'Purchases up to and including ₹25,000 require Reporting Manager approval before Procurement processing.'
      },
      {
        condition: 'AMOUNT_GT',
        value: 25000,
        additionalRole: 'Department Head',
        description:
          'Purchases above ₹25,000 require Reporting Manager and Department Head approval before Procurement processing.'
      }
    ]
  },

  SECURITY_INCIDENT: {
    version: 1,

    escalation: {
      triggerValues: ['HIGH', 'CRITICAL'],
      role: 'Department Head',
      description:
        'High and Critical security incidents are escalated to the Department Head.'
    }
  },

  IT_SERVICE_REQUEST: {
    version: 1,

    approval: {
      entityField: 'approvalRequired',
      trueValue: true,
      description:
        'IT service requests requiring approval are routed through the Reporting Manager before IT processing.'
    }
  }
};

export function getPolicy(policyId) {
  return POLICIES[policyId] || null;
}