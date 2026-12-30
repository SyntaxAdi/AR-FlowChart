export const DO_NOT_ASK: Record<string, readonly string[]> = {
  'claim-not-on-file': [
    'EOB or payment / check details (claim does not exist)',
    'Denial date or denial reason',
    'Diagnosis (DX) or procedure (CPT) codes',
    'Appeal address, fax#, or appeal limit',
  ],
  'pr-31-patient-not-identified': [
    'EOB or payment / check details',
    'Diagnosis (DX) or procedure (CPT) codes',
    'Prior authorization or referral numbers',
    'Turnaround time (TAT) for processing',
  ],
  'oa-133-claim-in-process': [
    'Diagnosis (DX) or procedure (CPT) codes',
    'EOB or payment / check / EFT details',
    'Appeal address, fax#, or appeal limit',
    'Denial date or denial reason',
  ],
  'pr-26-27-coverage-dates': [
    'Diagnosis (DX) or procedure (CPT) codes',
    'Payment / check / EFT details',
    'Prior authorization or referral numbers',
    'Appeal details (unless appealing in error)',
  ],
  'co-29-timely-filing-expired': [
    'Check / EFT / payment details',
    'Diagnosis (DX) or procedure (CPT) codes',
    'Prior authorization or referral numbers',
    'Patient deductible, copay, or coinsurance',
  ],
  '242-provider-out-of-network': [
    'Payment / check / EFT details',
    'Check mailing address or encashment date',
    'Timely filing limit (unless corrected claim)',
    'Prior authorization (unless payer asks)',
  ],
  'additional-info-required': [
    'Check / EFT / payment details',
    'Encashment date or check tracker',
    'Diagnosis/CPT codes (unless rep says coding missing)',
    'Benefit maximum or deductible met',
  ],
  'co-22-other-payer-primary': [
    'Payment / check / EFT details on this claim',
    'Diagnosis (DX) or procedure (CPT) codes',
    'Appeal address, fax#, or appeal limit',
    'Prior authorization or referral numbers',
  ],
  'co-23-primary-paid-max': [
    'Check / EFT details on secondary claim',
    'Diagnosis (DX) or procedure (CPT) codes',
    'Prior authorization or referral numbers',
    'Original timely filing limit (TFL)',
  ],
  'co-50-medically-not-necessary': [
    'Check / EFT / payment details',
    'Patient deductible, copay, or coinsurance',
    'Policy effective / termed dates',
    'Referral number',
  ],
  'co-11-dx-inconsistent-with-px': [
    'Check / EFT / payment details',
    'Patient deductible, copay, or coinsurance',
    'Policy effective / termed dates',
    'Prior authorization or referral numbers',
  ],
  'missing-invalid-codes': [
    'Check / EFT / payment details',
    'Patient deductible, copay, or coinsurance',
    'Policy effective / termed dates',
    'Prior authorization or referral numbers',
  ],
  'co-119-max-benefit-exhausted': [
    'Check / EFT / payment details',
    'Prior authorization or referral numbers',
    'Modifier details or NCCI edits',
    'Original timely filing limit (TFL)',
  ],
  'co-288-missing-referral': [
    'Check / EFT / payment details',
    'Patient deductible, copay, or coinsurance',
    'LCD / NCD policy details',
    'Original timely filing limit (TFL)',
  ],
  'co-197-prior-auth': [
    'Check / EFT / payment details',
    'Patient deductible, copay, or coinsurance',
    'LCD / NCD policy details',
    'Original timely filing limit (TFL)',
  ],
  'co-18-b20-duplicate-claim': [
    'Separate EOB if original is still in process',
    'Appeal details before checking original status',
    'Patient deductible or coinsurance',
    'Prior authorization or referral numbers',
  ],
  'co-96-pr-96-non-covered': [
    'Check / EFT / payment details',
    'Encashment date or check tracker',
    'Global period / surgery date',
    'Referral or prior auth (unless plan requires)',
  ],
  'co-97-bundled-inclusive': [
    'Check / EFT / payment details',
    'Patient deductible, copay, or coinsurance',
    'Policy effective / termed dates',
    'Billing patient (CO 97 is contractual)',
  ],
  'global-to-surgery-n525-m144': [
    'Check / EFT / payment details',
    'Patient deductible, copay, or coinsurance',
    'Policy effective / termed dates',
    'Prior authorization or referral numbers',
  ],
  'pr-1-deductible': [
    'Denial date or denial reason (not denied)',
    'Appeal address, fax#, or appeal limit',
    'Check / EFT details (unless paid > $0)',
    'Prior authorization or referral numbers',
  ],
  'oa-88-offset': [
    'Denial date or denial reason (not denied)',
    'Appeal address, fax#, or appeal limit',
    'Check# or encashment date (no check released)',
    'Prior authorization or referral numbers',
  ],
  'co-24-capitation': [
    'Appeal address, fax#, or appeal limit (unless disputing)',
    'Check# for fee-for-service payment',
    'LCD / NCD policy details',
    'Prior authorization or referral numbers',
  ],
  'paid-to-patient-100': [
    'Check#, mailing address, or encashment date',
    'Check tracker or reissue request',
    'Secondary billing (do NOT bill secondary)',
    'Appeal address, fax#, or appeal limit',
  ],
  'paid-to-provider': [
    'Denial date or denial reason (claim is paid)',
    'Appeal address, fax#, or appeal limit',
    'Diagnosis (DX) or procedure (CPT) codes',
    'Prior authorization or referral numbers',
  ],
};

export function getDoNotAsk(scenarioId?: string): readonly string[] {
  if (!scenarioId) return [];
  return DO_NOT_ASK[scenarioId] ?? [];
}
