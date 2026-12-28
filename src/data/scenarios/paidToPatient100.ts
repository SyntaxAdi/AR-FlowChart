import type { Scenario } from '../../types/scenario';

export const paidToPatient100: Scenario = {
  id: 'paid-to-patient-100',
  title: '100: Claim Paid to Patient',
  category: 'Claim Status',
  summary:
    'Claim payment issued directly to the patient / insured (100). Verify AA = PA + PTR, ask why it was paid to the patient (e.g., unsigned AOB or OON benefits), and bill the patient directly — do NOT bill secondary.',
  tags: [
    '100',
    'paid to patient',
    'payment made to patient',
    'insured',
    'aob',
    'assignment of benefits',
    'patient check',
    'bill patient',
  ],
  sourceUrl: 'https://www.arlearningonline.com/2019/11/100-payment-made-to-patientinsuredrespo.html',
  updatedAt: '2026-12-28',
  preCallChecks: [
    'Confirm Processed Date, Paid Date, Allowed Amount, Paid Amount, and Patient Responsibility (Deductible / Coinsurance / Copay).',
    'Do NOT ask for check details — payment was issued to the patient and cannot be tracked by the provider.',
  ],
  definitions: [
    {
      term: 'Why Paid to Patient?',
      detail:
        'Commonly occurs when Assignment of Benefits (AOB) is not signed, or when the provider is out-of-network and the plan covers OON benefits.',
    },
    {
      term: 'Secondary Payer Rule',
      detail: 'DO NOT bill this claim to secondary/consecutive payer — it is patient responsibility.',
    },
  ],
  startNodeId: 'start',
  nodes: [
    {
      id: 'start',
      kind: 'start',
      title: 'Processed & Paid Date',
      script: 'What is the processed date and paid date for this claim?',
      fields: [
        { key: 'processedDate', label: 'Processed Date', placeholder: 'e.g., dec 10 26 or 12/10/2026', type: 'date' },
        { key: 'paidDate', label: 'Paid Date', placeholder: 'e.g., dec 12 26 or 12/12/2026', type: 'date' },
      ],
      options: [{ label: 'Next: Allowed, Paid & PTR', nextId: 'ask_amounts', tone: 'neutral' }],
      col: 0,
      row: 0,
    },
    {
      id: 'ask_amounts',
      kind: 'ask',
      title: 'Allowed, Paid & PTR',
      script: 'What are the allowed amount, paid amount, and patient responsibility (coinsurance, deductible, or copayment)?',
      fields: [
        { key: 'allowedAmount', label: 'Allowed Amount ($)', placeholder: 'e.g., 200.00' },
        { key: 'paidAmount', label: 'Paid Amount ($)', placeholder: 'e.g., 150.00' },
        { key: 'patientResponsibility', label: 'Patient Responsibility ($)', placeholder: 'e.g., 50.00' },
      ],
      options: [{ label: 'Next: Verify AA = PA + PTR', nextId: 'verify_balance', tone: 'neutral' }],
      col: 0,
      row: 1,
    },
    {
      id: 'verify_balance',
      kind: 'decision',
      title: 'Verify AA = PA + PTR',
      hint: 'Auto-checks Paid Amount + Patient Responsibility against Allowed Amount. If mismatched, probe the rep.',
      options: [
        { label: 'Balanced — Proceed', nextId: 'ask_reason', tone: 'yes', noteTag: 'Payment balanced' },
        { label: 'Mismatch — Corrected & Proceed', nextId: 'ask_reason', tone: 'no', noteTag: 'Probed rep on balance mismatch' },
      ],
      col: 0,
      row: 2,
    },
    {
      id: 'ask_reason',
      kind: 'ask',
      title: 'Reason Paid to Patient?',
      script: 'Why was the claim paid to the patient instead of the provider?',
      hint: 'Common reasons: AOB not signed, or out-of-network provider with OON benefits.',
      fields: [
        { key: 'paidToPatientReason', label: 'Reason Paid to Patient', placeholder: 'e.g., Unsigned AOB / OON benefits' },
      ],
      options: [{ label: 'Next: Claim# & Call Ref#', nextId: 'end_ptp', tone: 'neutral' }],
      col: 0,
      row: 3,
    },
    {
      id: 'end_ptp',
      kind: 'end',
      title: 'Claim# & Ref# (Paid to Patient)',
      script: 'May I have the claim number and call reference number?',
      fields: [
        { key: 'claimNumber', label: 'Claim #', placeholder: 'Enter claim #' },
        { key: 'callRef', label: 'Call Reference #', placeholder: 'Enter ref #' },
      ],
      options: [],
      actions: [
        'Bill the patient directly for the released payment amount.',
        'DO NOT bill secondary or consecutive payer — this is patient responsibility.',
        'No check details needed (not trackable by provider).',
      ],
      col: 0,
      row: 4,
    },
  ],
};
