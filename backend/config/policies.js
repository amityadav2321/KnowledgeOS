export const POLICIES = {
  PURCHASE_REQUEST: {
    version: 1,

    approvalThresholds: [
      {
        condition: 'AMOUNT_LTE',
        value: 25000,
        additionalRole: null,
        description:
          'Purchases up to and including ₹25,000 require Reporting Manager approval before Finance and Procurement processing.'
      },
      {
        condition: 'AMOUNT_RANGE',
        minValue: 25000.01,
        maxValue: 100000,
        additionalRole: 'Department Processor',
        description:
          'Purchases from ₹25,001 to ₹1,00,000 require Reporting Manager approval followed by Finance and Procurement processing.'
      },
      {
        condition: 'AMOUNT_GT',
        value: 100000,
        additionalRole: 'Department Head',
        description:
          'Purchases above ₹1,00,000 require Reporting Manager approval, Finance and Procurement processing, and Department Head approval.'
      }
    ]
  },

  SECURITY_INCIDENT: {
    version: 1,

    escalation: {
      triggerValues: ['HIGH', 'CRITICAL'],
      role: 'Department Head',
      description:
        'High and Critical security incidents are escalated to the Information Security Department Head.'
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
