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
  renderingNpi: '',
  taxId: '',
  billingAddress: '',
};

const FIELD_LABELS: [string, string][] = [
  ['denialDate', 'Denial Date'],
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
  ['missingCode', 'Missing/Invalid Code'],
  ['ccAddress', 'CC Address'],
  ['medicalReason', 'Denial Reason'],
  ['cobUpdateDate', 'Last COB Update'],
  ['receivedDate', 'Received Date'],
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

export function buildSummaryNote(
  scenario: Scenario,
  ctx: CallContext,
  pathLabels: string[],
  fields: Record<string, string>,
): string {
  const sentences: string[] = [];

  const payer = ctx.payer.trim();
  const rep = ctx.repName.trim();
  if (payer && rep) {
    sentences.push(`I called ${payer} and spoke with ${rep} regarding ${scenario.title}.`);
  } else if (payer) {
    sentences.push(`I called ${payer} regarding ${scenario.title}.`);
  } else if (rep) {
    sentences.push(`I spoke with ${rep} regarding ${scenario.title}.`);
  } else {
    sentences.push(`Call scenario: ${scenario.title}.`);
  }

  const infoParts: string[] = [];
  if (ctx.patientName.trim()) infoParts.push(`Patient: ${ctx.patientName.trim()}`);
  if (ctx.dob.trim()) infoParts.push(`DOB: ${ctx.dob.trim()}`);
  if (ctx.ssnLast4.trim()) infoParts.push(`SSN (Last 4): ${ctx.ssnLast4.trim()}`);
  if (ctx.policyId.trim()) infoParts.push(`Policy ID: ${ctx.policyId.trim()}`);
  if (ctx.dos.trim()) infoParts.push(`DOS: ${ctx.dos.trim()}`);
  if (ctx.pos.trim()) infoParts.push(`POS: ${ctx.pos.trim()}`);
  if (ctx.totalCharge.trim()) infoParts.push(`Total Charge: ${ctx.totalCharge.trim()}`);
  if (ctx.renderingNpi.trim()) infoParts.push(`Rendering NPI: ${ctx.renderingNpi.trim()}`);
  if (ctx.taxId.trim()) infoParts.push(`Tax ID: ${ctx.taxId.trim()}`);
  if (ctx.billingAddress.trim()) infoParts.push(`Billing Address: ${ctx.billingAddress.trim()}`);
  if (infoParts.length > 0) sentences.push(`${infoParts.join(', ')}.`);

  if (pathLabels.length > 0) {
    sentences.push(`Outcome path: ${pathLabels.join(' -> ')}.`);
  }

  const detailParts: string[] = [];
  for (const [key, label] of FIELD_LABELS) {
    const val = fields[key]?.trim();
    if (val) detailParts.push(`${label}: ${val}`);
  }
  if (detailParts.length > 0) sentences.push(`${detailParts.join(', ')}.`);

  if (fields.callRef?.trim()) {
    sentences.push(`Call Ref#: ${fields.callRef.trim()}.`);
  }

  return sentences.join(' ');
}
