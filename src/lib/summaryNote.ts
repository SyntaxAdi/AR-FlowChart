import type { Scenario } from '../types/scenario';

export interface CallContext {
  payer: string;
  repName: string;
  patientName: string;
  dob: string;
  ssnLast4: string;
  policyId: string;
  dos: string;
  pos: string;
  totalCharge: string;
  billingProviderName: string;
  billingProviderNpi: string;
  renderingProviderName: string;
  renderingNpi: string;
  taxId: string;
  billingAddress: string;
}

export const EMPTY_CALL_CONTEXT: CallContext = {
  payer: '',
  repName: '',
  patientName: '',
  dob: '',
  ssnLast4: '',
  policyId: '',
  dos: '',
  pos: '',
  totalCharge: '',
  billingProviderName: '',
  billingProviderNpi: '',
  renderingProviderName: '',
  renderingNpi: '',
  taxId: '',
  billingAddress: '',
};

const SWITCH_CARRY_KEYS = [
  'denialDate',
  'remarkCode',
  'claimNumber',
  'callRef',
  'effectiveDate',
  'termedDate',
  'payerId',
  'faxNumber',
  'mailingAddress',
] as const;

export function pickCarryFields(fields: Record<string, string>): Record<string, string> {
  const next: Record<string, string> = {};
  for (const key of SWITCH_CARRY_KEYS) {
    if (fields[key]?.trim()) next[key] = fields[key];
  }
  return next;
}

const FIELD_LABELS: [string, string][] = [
  ['denialDate', 'Denial Date'],
  ['remarkCode', 'Remark Code (RARC)'],
  ['primaryPayer', 'Primary Payer'],
  ['policyId', 'Policy ID'],
  ['newPolicyId', 'New Policy ID'],
  ['effectiveDate', 'Effective Date'],
  ['termedDate', 'Termed Date'],
  ['tfl', 'TFL'],
  ['afl', 'AFL'],
  ['correctedLimit', 'Corrected Claim Limit'],
  ['docLimit', 'Doc Time Limit'],
  ['lcdNcdPolicy', 'LCD/NCD Policy'],
  ['inconsistentDx', 'Inconsistent DX'],
  ['primaryCpt', 'Primary Procedure Code'],
  ['deniedCpt', 'Denied Procedure Code'],
  ['diagnosisCode', 'Diagnosis Code'],
  ['surgeryDate', 'Surgery Date'],
  ['surgeryCode', 'Surgery Code'],
  ['globalPeriod', 'Global Period'],
  ['missingCode', 'Missing/Invalid Code'],
  ['ccAddress', 'CC Address'],
  ['medicalReason', 'Denial Reason'],
  ['cobUpdateDate', 'Last COB Update'],
  ['receivedDate', 'Received Date'],
  ['processedDate', 'Processed Date'],
  ['paidDate', 'Paid Date'],
  ['allowedAmount', 'Allowed Amount'],
  ['paidAmount', 'Paid Amount'],
  ['paidToPatientReason', 'Reason Paid to Patient'],
  ['checkNumber', 'Check #'],
  ['transactionId', 'Transaction ID'],
  ['singleOrBulk', 'Single / Bulk'],
  ['bulkAmount', 'Bulk Amount'],
  ['checkMailingAddress', 'Check Mailing Address'],
  ['encashmentDate', 'Encashment Date'],
  ['w9Contact', 'W-9 Fax / Address'],
  ['refusalReason', 'Reissue Refusal Reason'],
  ['deductibleAmount', 'Deductible Amount'],
  ['offsetAmount', 'Offset Amount'],
  ['capitationAmount', 'Capitation Amount'],
  ['patientResponsibility', 'Patient Responsibility'],
  ['capitatedCpts', 'Capitated CPT Codes'],
  ['capitationPaymentDetails', 'Capitation Payment Details'],
  ['offsetReason', 'Offset Reason'],
  ['overpaidPatient', 'Overpaid Patient'],
  ['overpaidDos', 'Overpaid DOS'],
  ['overpaidCpt', 'Overpaid CPT'],
  ['overpaidBilled', 'Overpaid Billed (BA)'],
  ['overpaidAmount', 'Overpaid Amount'],
  ['overpaidAccount', 'Overpaid Account #'],
  ['overpaidClaimNumber', 'Overpaid Claim #'],
  ['differenceDetails', 'Difference (Paid/Offset/PTR)'],
  ['planTotalDeductible', 'Plan Total Deductible'],
  ['planDeductibleMet', 'Deductible Met So Far'],
  ['deductibleNetworkType', 'DED Network (IN/OON)'],
  ['deductiblePeriodType', 'DED Period (Annual/Lifetime)'],
  ['secondaryAllowed', 'Secondary Allowed'],
  ['primaryPaid', 'Primary Paid'],
  ['dollarAllowed', 'Dollar Allowed'],
  ['dollarMet', 'Dollar Met'],
  ['visitsAllowed', 'Visits Allowed'],
  ['visitsMet', 'Visits Met'],
  ['referralNumber', 'Referral #'],
  ['authNumber', 'Auth #'],
  ['retroProcedure', 'Retro Auth Procedure'],
  ['pcpName', 'PCP Name'],
  ['pcpPhone', 'PCP Phone#'],
  ['paidProvider', 'Paid Provider'],
  ['followUpDate', 'Follow-Up Date'],
  ['tat', 'TAT'],
  ['requestedDocs', 'Requested Docs'],
  ['letterSentDate', 'Letter Sent Date'],
  ['payerId', 'Payer ID'],
  ['faxNumber', 'Fax#'],
  ['mailingAddress', 'Mailing Address'],
  ['claimNumber', 'Claim#'],
];

const SKIP_INLINE_KEYS = new Set([
  'denialDate',
  'effectiveDate',
  'termedDate',
  'tat',
  'claimNumber',
  'callRef',
]);

export function buildEndAction(
  scenario: Scenario,
  fields: Record<string, string>,
  missingFields: MissingField[],
  endActions?: string[],
): string {
  const missingLabels = missingFields.map((m) => m.label);
  if (missingLabels.length > 0) {
    return `Incomplete call info — obtain missing ${missingLabels.join(', ')} before finalizing ${scenario.title} (call back rep if disconnected).`;
  }

  const followUp = fields.followUpDate?.trim();
  const tat = fields.tat?.trim();
  const claimNo = fields.claimNumber?.trim();
  const overpaidNo = fields.overpaidClaimNumber?.trim();

  if (scenario.id === 'paid-to-patient-100') {
    return 'Bill the patient directly for the released payment — do NOT bill secondary insurance.';
  }
  if (scenario.id === 'oa-88-offset') {
    const target = overpaidNo ? ` overpaid Claim# ${overpaidNo}` : ' the overpaid claim';
    return `Send EOB to payment posting and reconcile the offset against${target}.`;
  }
  if (scenario.id === 'pr-1-deductible') {
    return 'Send EOB for posting; once posted, verify eligibility and bill secondary (or patient if none).';
  }
  if (followUp) {
    return `Allow time and follow up on ${followUp}${claimNo ? ` for Claim# ${claimNo}` : ''}.`;
  }
  if (tat) {
    return `Allow time (${tat}) and follow up${claimNo ? ` on Claim# ${claimNo}` : ''}.`;
  }

  const base = endActions?.[0]?.trim().replace(/\.$/, '');
  if (base) return `${base}.`;
  return `Document account and complete follow-up per ${scenario.title} SOP.`;
}

export function buildSummaryNote(
  scenario: Scenario,
  ctx: CallContext,
  _pathLabels: string[],
  fields: Record<string, string>,
  endActions?: string[],
  missingFields: MissingField[] = [],
): string {
  const sentences: string[] = [];

  const payer = ctx.payer.trim();
  const rep = ctx.repName.trim();
  const denialDate = fields.denialDate?.trim();
  const eff = fields.effectiveDate?.trim();
  const term = fields.termedDate?.trim();
  const tat = fields.tat?.trim();
  const claimNo = fields.claimNumber?.trim();
  const callRef = fields.callRef?.trim();

  if (payer && ctx.dos.trim()) {
    sentences.push(`As per review, claim billed to ${payer} for DOS ${ctx.dos.trim()}.`);
  } else if (payer) {
    sentences.push(`As per review, claim billed to ${payer}.`);
  } else if (ctx.dos.trim()) {
    sentences.push(`As per review, claim for DOS ${ctx.dos.trim()}.`);
  } else {
    sentences.push('As per review.');
  }

  const deniedSuffix = denialDate ? ` and the claim got denied on ${denialDate}` : '';
  if (payer && rep) {
    sentences.push(`Called ${payer}, spoke with ${rep}, said ${scenario.title}${deniedSuffix}.`);
  } else if (payer) {
    sentences.push(`Called ${payer}, regarding ${scenario.title}${deniedSuffix}.`);
  } else if (rep) {
    sentences.push(`Spoke with ${rep}, said ${scenario.title}${deniedSuffix}.`);
  } else {
    sentences.push(`Claim scenario: ${scenario.title}${deniedSuffix}.`);
  }

  const infoParts: string[] = [];
  if (ctx.patientName.trim()) infoParts.push(`Patient: ${ctx.patientName.trim()}`);
  if (ctx.dob.trim()) infoParts.push(`DOB: ${ctx.dob.trim()}`);
  if (ctx.ssnLast4.trim()) infoParts.push(`SSN (Last 4): ${ctx.ssnLast4.trim()}`);
  if (ctx.policyId.trim()) infoParts.push(`Policy ID: ${ctx.policyId.trim()}`);
  if (ctx.pos.trim()) infoParts.push(`POS: ${ctx.pos.trim()}`);
  if (ctx.totalCharge.trim()) infoParts.push(`Total Charge: ${ctx.totalCharge.trim()}`);
  if (ctx.billingProviderName.trim()) infoParts.push(`Billing Provider: ${ctx.billingProviderName.trim()}`);
  if (ctx.billingProviderNpi.trim()) infoParts.push(`Billing NPI: ${ctx.billingProviderNpi.trim()}`);
  if (ctx.renderingProviderName.trim()) infoParts.push(`Rendering Provider: ${ctx.renderingProviderName.trim()}`);
  if (ctx.renderingNpi.trim()) infoParts.push(`Rendering NPI: ${ctx.renderingNpi.trim()}`);
  if (ctx.taxId.trim()) infoParts.push(`Tax ID: ${ctx.taxId.trim()}`);
  if (ctx.billingAddress.trim()) infoParts.push(`Billing Address: ${ctx.billingAddress.trim()}`);
  if (infoParts.length > 0) sentences.push(`${infoParts.join(', ')}.`);

  if (eff && term) {
    sentences.push(`Rep stated that the policy is active from ${eff} - ${term}.`);
  } else if (eff) {
    sentences.push(`Rep stated that the policy effective date is ${eff}.`);
  } else if (term) {
    sentences.push(`Rep stated that the policy termed date is ${term}.`);
  }

  const detailParts: string[] = [];
  for (const [key, label] of FIELD_LABELS) {
    if (SKIP_INLINE_KEYS.has(key)) continue;
    const val = fields[key]?.trim();
    if (val) detailParts.push(`${label}: ${val}`);
  }
  if (detailParts.length > 0) sentences.push(`${detailParts.join(', ')}.`);

  if (tat) sentences.push(`TAT is ${tat}.`);
  if (claimNo) sentences.push(`Claim# ${claimNo}.`);
  if (callRef) sentences.push(`Call ref# ${callRef}.`);

  const endAction = buildEndAction(scenario, fields, missingFields, endActions);
  if (endAction) {
    const clean = endAction.replace(/\.$/, '');
    sentences.push(`Hence ${clean.charAt(0).toLowerCase()}${clean.slice(1)}.`);
  }

  return sentences.join(' ');
}

export interface MissingField {
  nodeId: string;
  key: string;
  label: string;
}

const OPTIONAL_FIELD_RE = /\b(optional|if bulk|if refused|rarc)\b/i;

export function getMissingFields(
  scenario: Scenario,
  visitedNodeIds: string[],
  fields: Record<string, string>,
): MissingField[] {
  const byId = new Map(scenario.nodes.map((n) => [n.id, n]));
  const seen = new Set<string>();
  const missing: MissingField[] = [];
  for (const id of visitedNodeIds) {
    const node = byId.get(id);
    if (!node?.fields) continue;
    for (const f of node.fields) {
      if (seen.has(f.key)) continue;
      seen.add(f.key);
      if (OPTIONAL_FIELD_RE.test(f.label)) continue;
      if (!fields[f.key]?.trim()) {
        missing.push({ nodeId: node.id, key: f.key, label: f.label });
      }
    }
  }
  return missing;
}
