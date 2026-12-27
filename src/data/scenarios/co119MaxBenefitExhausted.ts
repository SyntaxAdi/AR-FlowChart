import type { Scenario } from '../../types/scenario';

export const co119MaxBenefitExhausted: Scenario = {
  id: 'co-119-max-benefit-exhausted',
  title: 'CO 119 / N587: Maximum Benefits Met',
  category: 'Denial',
  summary:
    'Benefit maximum reached in terms of dollar amount or visits. Auto-compare met vs allowed (excluding this claim) to reprocess or bill secondary/patient.',
  tags: [
    'co 119',
    'co-119',
    'co119',
    '119',
    'pr 119',
    'n587',
    'n 587',
    'maximum benefits met',
    'maximum benefit exhausted',
    'benefit maximum',
    'visits exhausted',
    'dollar limit',
  ],
  sourceUrl: 'https://www.arlearningonline.com/2019/11/119-benefit-maximum-for-this-time_28.html',
  updatedAt: '2026-12-26',
  preCallChecks: [
    'Verify whether the patient met the allowed dollar or visit limit EXCLUDING this claim.',
    'When billing secondary insurance, DO NOT change the payer sequence (keep secondary as secondary) so the primary denial passes through.',
  ],
  definitions: [
    {
      term: 'Secondary billing warning',
      detail:
        'Never promote secondary to primary when submitting after CO 119 — otherwise secondary denies for needing the primary EOB.',
    },
    {
      term: 'Check eligibility first',
      detail:
        'Verify secondary/consecutive payer eligibility on the portal or by call before billing; if none is active on DOS, release to patient.',
    },
  ],
  startNodeId: 'start',
  nodes: [
    {
      id: 'start',
      kind: 'start',
      title: 'Get Denial Date',
      script: 'May I get the denial date?',
      hint: 'Type shorthand like "dec 10 26" or "12 10 2026".',
      fields: [
        { key: 'denialDate', label: 'Denial Date', placeholder: 'e.g., dec 10 26 or 12/10/2026', type: 'date' },
      ],
      options: [{ label: 'Next: Dollar or Visit?', nextId: 'dollar_or_visit', tone: 'neutral' }],
      col: 1,
      row: 0,
    },
    {
      id: 'dollar_or_visit',
      kind: 'decision',
      title: 'Maximum Reached: Dollar or Visit?',
      script: 'May I know if the maximum benefit was reached in terms of dollar amount or visits?',
      options: [
        { label: 'In terms of Dollar', nextId: 'dollar_allowed', tone: 'yes' },
        { label: 'In terms of Visit', nextId: 'visit_allowed', tone: 'neutral' },
      ],
      col: 1,
      row: 1,
    },

    // === Dollar branch ===
    {
      id: 'dollar_allowed',
      kind: 'ask',
      title: 'Allowed Dollar Amount',
      script: 'How much dollar amount is allowed?',
      fields: [{ key: 'dollarAllowed', label: 'Dollar Amount Allowed', placeholder: 'e.g., 1000.00' }],
      options: [{ label: 'Next: Dollar Met', nextId: 'dollar_met', tone: 'neutral' }],
      col: 0,
      row: 2,
    },
    {
      id: 'dollar_met',
      kind: 'ask',
      title: 'Dollar Met (Excl. This Claim)',
      script: 'How much dollar amount has the patient met excluding this claim?',
      fields: [{ key: 'dollarMet', label: 'Dollar Amount Met', placeholder: 'e.g., 800.00' }],
      options: [{ label: 'Next: Check Dollar Limit', nextId: 'check_dollar_met', tone: 'neutral' }],
      col: 0,
      row: 3,
    },
    {
      id: 'check_dollar_met',
      kind: 'decision',
      title: 'Allowed Dollar Met?',
      hint: 'Auto-compared from Dollar Allowed vs Dollar Met excluding this claim.',
      options: [
        { label: 'Yes — Dollar max met', nextId: 'end_max_met', tone: 'yes' },
        { label: 'No — Not met yet', nextId: 'reprocess_dollar', tone: 'no' },
      ],
      col: 0,
      row: 4,
    },
    {
      id: 'reprocess_dollar',
      kind: 'ask',
      title: 'Request Reprocessing (Dollar)',
      script: 'Could you please send the claim back for reprocessing since the patient has not met the allowed dollar amount excluding this claim?',
      options: [{ label: 'Next: Reprocessing TAT', nextId: 'reprocess_tat', tone: 'neutral' }],
      col: 0,
      row: 5,
    },

    // === Visit branch ===
    {
      id: 'visit_allowed',
      kind: 'ask',
      title: 'Allowed Visits',
      script: 'How many visits are allowed?',
      fields: [{ key: 'visitsAllowed', label: 'Visits Allowed', placeholder: 'e.g., 20' }],
      options: [{ label: 'Next: Visits Met', nextId: 'visit_met', tone: 'neutral' }],
      col: 2,
      row: 2,
    },
    {
      id: 'visit_met',
      kind: 'ask',
      title: 'Visits Met (Excl. This Claim)',
      script: 'How many visits has the patient met excluding this claim?',
      fields: [{ key: 'visitsMet', label: 'Visits Met', placeholder: 'e.g., 16' }],
      options: [{ label: 'Next: Check Visit Limit', nextId: 'check_visit_met', tone: 'neutral' }],
      col: 2,
      row: 3,
    },
    {
      id: 'check_visit_met',
      kind: 'decision',
      title: 'Allowed Visits Met?',
      hint: 'Auto-compared from Visits Allowed vs Visits Met excluding this claim.',
      options: [
        { label: 'Yes — Visit max met', nextId: 'end_max_met', tone: 'yes' },
        { label: 'No — Not met yet', nextId: 'reprocess_visit', tone: 'no' },
      ],
      col: 2,
      row: 4,
    },
    {
      id: 'reprocess_visit',
      kind: 'ask',
      title: 'Request Reprocessing (Visit)',
      script: 'Could you please send the claim back for reprocessing since the patient has not met the allowed visits excluding this claim?',
      options: [{ label: 'Next: Reprocessing TAT', nextId: 'reprocess_tat', tone: 'neutral' }],
      col: 2,
      row: 5,
    },

    // === Shared endings ===
    {
      id: 'reprocess_tat',
      kind: 'ask',
      title: 'Reprocessing TAT',
      script: 'What is the TAT for reprocessing?',
      fields: [{ key: 'tat', label: 'Reprocessing TAT', placeholder: 'e.g., 30 days' }],
      options: [{ label: 'Next: Claim# & Ref#', nextId: 'end_reprocess', tone: 'neutral' }],
      col: 1,
      row: 6,
    },
    {
      id: 'end_reprocess',
      kind: 'end',
      title: 'Claim# & Ref# (Reprocess)',
      script: 'May I have the claim number and call reference number?',
      fields: [
        { key: 'claimNumber', label: 'Claim #', placeholder: 'Enter claim #' },
        { key: 'callRef', label: 'Call Reference #', placeholder: 'Enter ref #' },
      ],
      options: [],
      actions: ['Set follow-up for the reprocessing TAT provided by the rep.'],
      col: 1,
      row: 7,
    },
    {
      id: 'end_max_met',
      kind: 'end',
      title: 'Claim# & Ref# (Max Met)',
      script: 'May I have the claim number and call reference number?',
      fields: [
        { key: 'claimNumber', label: 'Claim #', placeholder: 'Enter claim #' },
        { key: 'callRef', label: 'Call Reference #', placeholder: 'Enter ref #' },
      ],
      options: [],
      actions: [
        'Verify eligibility for secondary/consecutive payer on portal or call; if active on DOS, bill secondary.',
        'Do NOT change payer sequence when billing secondary (keep primary denial intact).',
        'If no other payer is active on DOS: release claim to patient.',
      ],
      col: 1,
      row: 5,
    },
  ],
};
