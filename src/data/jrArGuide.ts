export interface JrArRule {
  term: string;
  detail: string;
}

export interface JrArGuide {
  checks: readonly string[];
  rules: readonly JrArRule[];
  watchOut: string;
}

export const JR_AR_GUIDES: Record<string, JrArGuide> = {
  'claim-not-on-file': {
    checks: [
      'Confirm claim submission date and clearinghouse acceptance status (277CA report) — check if it actually left your system with no front-end rejection.',
      'Verify Payer ID, Policy / Member ID (Box 1a), Patient Name (Box 2), DOB (Box 3), DOS (Box 24A), Total Charge (Box 28), Tax ID (Box 25), and Billing Address (Box 33).',
      'Check if claim was mailed vs sent electronically (EDI) and note how many calendar days have passed since submission.',
      'Keep your internal claim tracking / clearinghouse batch number ready in case the rep asks for proof of submission.',
    ],
    rules: [
      { term: 'TFL (Timely Filing Limit)', detail: 'Maximum days from Date of Service (DOS) allowed to submit a first-time claim (commonly 90, 180, or 365 days).' },
      { term: 'POTF (Proof of Timely Filing)', detail: 'Accepted clearinghouse 277CA / carrier receipt showing the original claim was sent on time before TFL expired.' },
      { term: 'Active Policy Check', detail: 'Always ask Effective & Termed dates first — if the patient had no coverage on DOS, TFL does not matter yet.' },
    ],
    watchOut: 'Never hang up without either the exact Payer ID + Electronic/Mailing address (if within TFL) or checking whether the patient had another active policy on DOS (if termed).',
  },
  'pr-31-patient-not-identified': {
    checks: [
      'Have Patient Name (Box 2), DOB (Box 3), Policy / Member ID (Box 1a), AND the last 4 digits of SSN ready (shown in Call Info when PR 31 is selected).',
      'Check for typos, hyphenated last names, maiden vs married names, or swapped first/last names in your PM/EHR system.',
      'Verify whether the patient is the subscriber (self) or a dependent (spouse/child) — payers often search under the subscriber name and DOB.',
      'Check if the patient has an updated insurance card, new MBI (Medicare Beneficiary Identifier), or a newer group number on file.',
    ],
    rules: [
      { term: 'PR 31', detail: 'Patient cannot be identified as our insured — the payer could not match demographics/member ID to an active subscriber record.' },
      { term: 'Subscriber vs Dependent', detail: 'Many commercial plans index policies under the primary policyholder; always verify both names and DOBs.' },
      { term: 'MBI (Medicare)', detail: 'Medicare uses an 11-character alphanumeric MBI instead of SSN; double-check letters like O vs 0 and I vs 1.' },
    ],
    watchOut: 'Do not assume coverage is inactive just because the rep cannot find the claim — confirm exact spelling, DOB, and last 4 of SSN using NATO phonetic spelling.',
  },
  'oa-133-claim-in-process': {
    checks: [
      'Confirm the exact date the claim was received / accepted by the clearinghouse or payer portal.',
      'Have Patient Name, DOB, Policy ID, DOS, Total Charge, Tax ID, and Rendering NPI ready for verification.',
      'Check whether this claim is a first submission, corrected claim, or appeal — processing times differ (often 30 days electronic, 45–60 days paper/appeal).',
      'Check prior call notes to see if a rep already gave a pending reason (medical records review, COB, or payer backlog).',
    ],
    rules: [
      { term: 'TAT (Turnaround Time)', detail: 'Standard calendar days the payer needs to finish processing a received claim (commonly 30 calendar days).' },
      { term: 'Within vs Crossed TAT', detail: 'If calendar days since Received Date <= TAT, simply allow time and follow up. If > TAT, ask the reason and push for escalation.' },
      { term: 'OA 133', detail: 'The disposition of this claim/service is pending further review (in process — NOT a denial).' },
    ],
    watchOut: 'Do NOT waste call time asking for DX/CPT codes, EOB, or appeal limits — the claim is still processing, so none of those exist yet.',
  },
  'pr-26-27-coverage-dates': {
    checks: [
      'Verify DOS (Box 24A) against the insurance card effective date in your system before dialing.',
      'Check eligibility history (270/271) for any prior or newer policy covering the exact DOS.',
      'Check if the patient changed employers, switched from commercial to Medicare, or has spouse/parent coverage.',
      'Remember PR 26/27 assigns responsibility to the patient ONLY after confirming no other active policy existed on DOS.',
    ],
    rules: [
      { term: 'PR 26', detail: 'Expenses incurred prior to coverage — DOS is BEFORE the policy effective date.' },
      { term: 'PR 27', detail: 'Expenses incurred after coverage terminated — DOS is AFTER the policy termed date.' },
      { term: 'Next Active Policy', detail: 'Always ask the rep if the patient has any other active policy on DOS before billing the patient.' },
    ],
    watchOut: 'Confirm exact Policy Effective Date and Termed Date (month, day, year) — a 1-day gap between coverage and DOS triggers PR 26/27.',
  },
  'co-29-timely-filing-expired': {
    checks: [
      'Find your earliest proof of submission: clearinghouse 277CA acceptance report, courier receipt, fax confirmation, or prior claim number.',
      'Calculate calendar days between DOS (Box 24A) and the payer Received Date — compare against the payer TFL.',
      'Check if the claim was originally billed to the WRONG payer or a primary payer first (secondary TFL usually runs from primary EOB date, not DOS).',
      'Verify whether the Denial Date is still within the Appeal Filing Limit (AFL) so you know if an appeal with POTF is still possible.',
    ],
    rules: [
      { term: 'CO 29', detail: 'The time limit for filing has expired — contractual write-off (DO NOT bill the patient unless patient failed to provide insurance on time).' },
      { term: 'POTF (Proof of Timely Filing)', detail: 'Official evidence that the claim was submitted within TFL (277CA acceptance, certified mail, or prior EOB). Screenshots of internal PM logs are usually rejected.' },
      { term: 'AFL (Appeal Limit)', detail: 'Calendar days from the Denial Date allowed to submit an appeal (commonly 60, 90, or 180 days).' },
    ],
    watchOut: 'Always ask for BOTH the payer Received Date AND TFL first — if Received Date <= TFL, ask the rep to reprocess immediately instead of writing it off.',
  },
  '242-provider-out-of-network': {
    checks: [
      'Verify in provider enrollment/credentialing system whether the Rendering NPI (Box 24J) and Tax ID (Box 25) are Par (in-network) or Non-Par (out-of-network) on DOS.',
      'Check Place of Service (Box 24B) — POS 23 = Emergency Room (No Surprises Act / emergency protections often apply).',
      'Confirm the patient plan type (HMO/EPO vs PPO/POS) — PPO/POS plans typically carry OON benefits while HMO/EPO usually do not.',
      'Check if a single-case agreement, gap exception, or prior auth was approved for this OON provider.',
    ],
    rules: [
      { term: 'Par vs Non-Par', detail: 'Par (Participating) = contracted in-network provider. Non-Par (Non-Participating) = out-of-network provider.' },
      { term: 'EM vs Non-EM', detail: 'POS 23 (Emergency) services are usually covered at in-network levels even if the provider is Non-Par.' },
      { term: 'HMO/EPO vs PPO/POS', detail: 'HMO/EPO rarely cover non-emergency OON care without auth. PPO/POS generally allow OON benefits with higher patient cost share.' },
    ],
    watchOut: 'Always verify using PIN/TIN/NPI with the rep — sometimes a provider IS contracted, just missing a group link or expired credentialing update in payer records.',
  },
  'additional-info-required': {
    checks: [
      'Read the exact remittance remark code (RARC) and ERA message to see whether info is requested from the PROVIDER (CO 16 / 227) or the PATIENT (PR 16 / COB letter).',
      'Check your PM/EHR for prior letters mailed to the patient or medical-record requests sent to your office (note the exact Letter Sent Date!).',
      'Keep chart notes, operative reports, itemized bills, or invoice receipts ready if provider records are needed.',
      'Confirm if 30 calendar days have passed since the payer sent the letter to the patient (for PR 16 / patient info requests).',
    ],
    rules: [
      { term: 'CO 16 (Provider)', detail: 'Claim lacks information needed from the provider (medical records, itemization, invoice, etc.). Provider must send docs before DOC LIMIT expires.' },
      { term: 'PR 16 / 227 (Patient)', detail: 'Information requested from the patient (COB update, accident/injury form, student status). Usually wait 30 days after letter date before following up.' },
      { term: '30-Day Letter Rule', detail: 'If patient has not replied within 30 calendar days of the letter sent date, ask payer for status or follow client SOP for patient outreach.' },
    ],
    watchOut: 'Always capture the Denial Date AND exact list of requested documents — sending the wrong attachment wastes another 30–45 days.',
  },
  'co-22-other-payer-primary': {
    checks: [
      'Check eligibility (270/271) and patient registration to see if another insurance plan (spouse, parent, employer, auto/WC, Medicare) is listed as primary.',
      'Verify Coordination of Benefits (COB) last updated date in your software — payers auto-deny CO 22 when the patient has not renewed COB yearly.',
      'Confirm whether Medicare Secondary Payer (MSP) rules apply (age 65+, employer size > 20 employees, ESRD, disability).',
      'Remember you cannot collect from secondary until the primary payer processes the claim and issues an EOB.',
    ],
    rules: [
      { term: 'CO 22 (COB)', detail: 'This care may be covered by another payer per Coordination of Benefits. Do NOT bill the patient until primary pays/denies.' },
      { term: 'Primary Payer Details', detail: 'Always ask the rep for Primary Payer Name, Policy ID, Payer ID, and Mailing Address so billing can submit to primary immediately.' },
      { term: 'Last COB Update', detail: 'Many payers require patients to confirm COB every 12 months even if they have NO other insurance.' },
    ],
    watchOut: 'If the rep says the patient has NO other insurance and just needs to update COB, note the last COB update date and whether the payer can update it by phone or needs a patient call.',
  },
  'co-23-primary-paid-max': {
    checks: [
      'Locate the PRIMARY EOB first — know the exact Primary Paid Amount, contractual adjustment, and patient responsibility (deductible/coinsurance/copay).',
      'Check if this secondary claim is Medicaid or Medicare (often caps total reimbursement at the secondary allowed amount).',
      'Confirm the secondary payer Allowed Amount for the exact CPT code before deciding write-off vs reprocess.',
      'Remember: if Primary Paid >= Secondary Allowed, secondary owes $0.00.',
    ],
    rules: [
      { term: 'CO 23', detail: 'Payment adjusted because charges have been paid by another payer (primary already paid at or above secondary allowed amount).' },
      { term: 'Paid vs Allowed Math', detail: 'If Primary Paid >= Secondary Allowed → write off remaining balance. If Primary Paid < Secondary Allowed → request reprocess for the exact dollar gap.' },
    ],
    watchOut: 'Never blindly write off CO 23 without comparing Primary Paid vs Secondary Allowed — even a small gap can be recoverable.',
  },
  'co-50-medically-not-necessary': {
    checks: [
      'Check patient payment history to confirm whether the exact same DX + CPT combination was previously paid by the same payer.',
      'Ask the rep which specific LCD (Local Coverage Determination) or NCD (National Coverage Determination) policy deemed it not medically necessary.',
      'Check your coding/policy tool to verify if the DX + CPT pairing is covered under that LCD/NCD.',
      'Gather all 5 attributes if escalating to coding/appeal: CC TFL, CC Address, Appeal Limit (AFL), Appeal Address, and Fax# with Attention line.',
    ],
    rules: [
      { term: 'CO 50', detail: 'These are non-covered services because this is not deemed a medical necessity by the payer (contractual — do NOT bill patient unless valid signed ABN exists).' },
      { term: 'LCD / NCD Policy', detail: 'Medicare/payer coverage rules listing which ICD-10 diagnosis codes justify a given CPT procedure code.' },
      { term: 'ABN (Advance Beneficiary Notice)', detail: 'Written notice signed by a Medicare patient BEFORE service stating Medicare may deny — only then can you bill the patient.' },
    ],
    watchOut: 'Always write down the exact LCD/NCD policy ID (e.g., L33950) — coding review cannot fight a CO 50 denial without it.',
  },
  'co-11-dx-inconsistent-with-px': {
    checks: [
      'Check patient payment history to see if the exact same DX + CPT combination was previously paid by this payer.',
      'Open your coding tool / encoder to verify whether the billed ICD-10 diagnosis code clinically supports the procedure code (CPT/HCPCS).',
      'Ask the rep specifically WHICH diagnosis code on the claim is flagged as inconsistent if multiple DX codes were billed.',
      'Calculate both CC TFL (corrected claim limit) and AFL (appeal limit) from the Denial Date.',
    ],
    rules: [
      { term: 'CO 11', detail: 'The diagnosis is inconsistent with the procedure (coding mismatch — do NOT bill the patient).' },
      { term: '5 Attributes for Coding', detail: 'CC TFL, CC Mailing Address, Appeal Limit (AFL), Appeal Mailing Address, and Fax# with Attention line.' },
      { term: 'Coding Pushback', detail: 'If your coding tool confirms the DX + CPT pairing IS valid, tell the rep and ask for immediate reprocessing before escalating.' },
    ],
    watchOut: 'Do not guess or change a diagnosis code yourself — only the Coding Team or provider can update clinical codes on a corrected claim.',
  },
  'missing-invalid-codes': {
    checks: [
      'Identify the exact remark/reason code: CO 146 (DX invalid on DOS), CO 181 (CPT invalid on DOS), M50 (revenue code), M49 (value code), M45 (occurrence code), or N434 (POA indicator).',
      'Check in your PM/EHR whether the same code was previously paid by the same insurance.',
      'Verify whether the code was active on the exact Date of Service (ICD-10 updates Oct 1; CPT updates Jan 1).',
      'Collect all 5 attributes if the missing/correct code is not available in software.',
    ],
    rules: [
      { term: 'POA (N434)', detail: 'Present on Admission indicator — required on inpatient UB-04 claims to show if a condition existed before admission.' },
      { term: 'UB-04 Codes (M50/M49/M45)', detail: 'Facility claim fields: Revenue Code (FL 42), Value Code/Amount (FL 39–41), Occurrence Code/Date (FL 31–34).' },
      { term: 'Reprocess vs Corrected', detail: 'If previously paid → reprocess. If fixed code is in software → update rep or send corrected claim. Otherwise → send to Coding Review.' },
    ],
    watchOut: 'Always verify which EXACT code is missing/invalid — saying "coding issue" without the specific code forces another call later.',
  },
  'co-119-max-benefit-exhausted': {
    checks: [
      'Check eligibility benefits for the maximum allowed dollar amount or visit count for this service category (e.g., PT/OT/chiro/preventive).',
      'Ask how many visits or dollars the patient has actually MET so far, and whether the limit is Annual or Lifetime.',
      'Confirm the exact Date of Service on which the benefit maximum was last met — if this claim DOS is earlier, ask to reprocess.',
      'Check if the patient has active secondary coverage before transferring balance to patient responsibility.',
    ],
    rules: [
      { term: 'CO 119 / N587', detail: 'Benefit maximum for this time period or occurrence has been reached (dollars or visits exhausted).' },
      { term: 'Met vs Allowed Math', detail: 'If Met < Allowed (remaining > 0), request reprocessing immediately. If Met >= Allowed, verify date met and check secondary/patient.' },
    ],
    watchOut: 'Always ask whether the maximum is per calendar year, plan year, or lifetime — plan years often reset on July 1 or October 1 instead of January 1.',
  },
  'co-288-missing-referral': {
    checks: [
      'Check whether the Rendering Provider (Box 24J) is a PCP (Primary Care Provider) or SCP (Specialist Care Provider).',
      'Check Place of Service (Box 24B) — POS 23 = Emergency Room (referrals are usually NOT required for emergencies).',
      'Check patient plan type (PPO/EPO usually do NOT require referrals; HMO/POS usually DO).',
      'Search Provider Software for any active referral number matching this specialist and DOS (check effective/term dates and visit limits).',
    ],
    rules: [
      { term: 'PCP vs SCP', detail: 'PCP = Primary Care Provider (no referral needed). SCP = Specialist Care Provider (may need PCP referral on HMO/POS plans).' },
      { term: 'CO 288 / M737 / CO 183 / PR 242', detail: 'Missing/invalid referral number, ineligible referring provider (wrong NPI/non-par), or non-network care without proper authorization.' },
      { term: 'If Referral Not Found', detail: 'Always collect the PCP Name and Phone# so the office can request a backdated/retro referral, plus request the Denial EOB.' },
    ],
    watchOut: 'Do not confuse a Referral (PCP permission to see a specialist) with Prior Authorization (payer approval for a specific procedure/service).',
  },
  'co-197-prior-auth': {
    checks: [
      'Search Provider Software for any approved Auth# matching the exact CPT code and DOS (also check hospital/facility claims for the same date).',
      'Check Place of Service (Box 24B) — POS 23 (Emergency) typically waives prior authorization requirements.',
      'Check whether this service allows Retro Authorization (asking the payer for auth AFTER the service was performed).',
      'Confirm whether the payer uses a third-party auth vendor (e.g., eviCore, AIM/Carelon, NIA/Magellan).',
    ],
    rules: [
      { term: 'CO 15 / 62 / 197 / 198', detail: 'Missing, invalid, or exceeded precertification/prior authorization number.' },
      { term: 'Retro Auth', detail: 'Some payers allow retrospective authorization within a short window (often 14–90 days) when clinical urgency or late insurance discovery occurred.' },
      { term: 'Third-Party Vendor', detail: 'When payers outsource auth to eviCore/Carelon/etc., you must call that vendor directly with clinical notes — the main payer rep cannot approve it.' },
    ],
    watchOut: 'Always verify that the Auth# matches the exact CPT code, provider NPI, AND date range — an auth for the wrong CPT still denies CO 197.',
  },
  'co-18-b20-duplicate-claim': {
    checks: [
      'Find the ORIGINAL claim in Provider Software — note its claim#, DOS, submission date, CPT, modifier, rendering provider, and exam time.',
      'Check whether the same CPT was legitimately performed more than once on the same DOS (distinct session, separate site, or repeat test).',
      'Verify modifiers: Modifier 76 = repeat procedure by SAME physician; Modifier 77 = repeat procedure by DIFFERENT physician; Modifier 59/XE/XP/XS/XU = distinct service.',
      'Always check the ORIGINAL claim status first — use the dynamic picker inside CO 18 to jump straight into OA 133 or the original denial flow.',
    ],
    rules: [
      { term: 'CO 18 (Exact Duplicate)', detail: 'Same patient, DOS, CPT, provider, and charges submitted more than once. Never bill the patient.' },
      { term: 'CO B20 (Another Provider)', detail: 'Service already paid to a DIFFERENT provider in the payer system. Check if our group shares Tax ID or if another facility billed the same test.' },
      { term: 'Modifier 76 vs 77', detail: '76 = same provider repeated service on same DOS. 77 = different provider repeated service on same DOS.' },
    ],
    watchOut: 'Never appeal a CO 18 duplicate without checking the status of the ORIGINAL claim first — if the original was denied, fixing the original is the real fix.',
  },
  'co-96-pr-96-non-covered': {
    checks: [
      'Capture BOTH the Group Code (CO 96 vs PR 96) AND the Remark Code (RARC) — X12 requires a RARC explaining why the service is non-covered.',
      'Check if the same CPT + DX combination was previously paid by the same payer on an earlier DOS.',
      'Check whether the denial says "Non-covered per PATIENT PLAN" (PR 96) or "Non-covered per PROVIDER CONTRACT" (CO 96).',
      'Check Mississippi Medicaid note: UnitedHealthcare was replaced by TrueCare on July 1, 2025.',
    ],
    rules: [
      { term: 'CO 96 vs PR 96', detail: 'CO 96 = Contractual Obligation (DO NOT bill the patient). PR 96 = Patient Responsibility (check secondary coverage or patient billing per policy).' },
      { term: 'Provider OON Jump', detail: 'If the reason is "Provider is Out of Network", use the link inside CO 96 to jump straight into the 242 flowchart without losing your collected fields.' },
      { term: 'Cross-Scenario Carry-Over', detail: 'Switching from CO 96 into another denial preserves Denial Date, Remark Code (RARC), Claim#, Call Ref#, dates, and payer contacts.' },
    ],
    watchOut: 'NEVER treat CO 96 and PR 96 the same way — recommending patient billing on a CO 96 contractual denial is a major compliance error.',
  },
  'co-97-bundled-inclusive': {
    checks: [
      'Check Provider Software to see if the exact Primary CPT + Denied CPT combination was previously paid by this payer.',
      'Check your encoder / Find-A-Code / NCCI PTP edits to confirm whether the denied CPT is bundled/inclusive to the primary CPT.',
      'Verify whether the claim was billed with an override modifier (25, 59, XE, XP, XS, XU) indicating a separately billable service.',
      'Keep in mind Medicare does NOT accept corrected claims — use a fresh claim for Medicare modifier updates.',
    ],
    rules: [
      { term: 'CO 97', detail: 'The benefit for this service is included in the payment/allowance for another procedure already adjudicated. Contractual — DO NOT bill the patient.' },
      { term: 'NCCI PTP Edit', detail: 'Procedure-to-Procedure bundling edit showing whether two CPTs can be paid together and whether a modifier can override the bundle.' },
      { term: 'Denial EOB', detail: 'When no modifier was billed and codes are inclusive, always request the Denial EOB and appeal details (address, limit, fax# w/ Attn).' },
    ],
    watchOut: 'Always ask for BOTH the Primary Procedure Code AND the Denied Procedure Code — you cannot run an NCCI edit check with only one code.',
  },
  'global-to-surgery-n525-m144': {
    checks: [
      'Enter DOS (Box 24A) in Call Info so the app can auto-calculate whether DOS lies inside the Global Period range.',
      'Check Provider Software using the Surgery Date and Surgery CPT to verify whether YOUR practice even billed the surgery claim.',
      'Compare the Surgery Diagnosis Code (DX) against the follow-up visit Diagnosis Code (DX) — different/unrelated DX may be separately payable.',
      'Know the 3 standard global periods: 0 days (minor/endoscopic), 10 days (minor surgery), 90 days (major surgery).',
    ],
    rules: [
      { term: 'N525', detail: 'These services are not covered when performed within the global period of another service.' },
      { term: 'M144', detail: 'Pre-operative and/or post-operative care payment is included in the allowance for the surgery/procedure.' },
      { term: 'Modifier 24 & 79', detail: '24 = unrelated E/M visit during post-op period. 79 = unrelated procedure during post-op period by the same physician.' },
    ],
    watchOut: 'If your practice did NOT bill the surgery claim at all, request immediate reprocessing — global bundling only applies when the same surgeon/group performed the surgery.',
  },
  'pr-1-deductible': {
    checks: [
      'Confirm Processed Date, Allowed Amount, and Deductible Amount from the ERA or rep.',
      'Verify whether Deductible equals Allowed Amount or is less (app auto-calculates the exact difference to ask Paid / Offset / PTR).',
      'Ask how much deductible the patient has met SO FAR and whether that total INCLUDES this claim.',
      'Check if the patient has active secondary/consecutive coverage to bill after posting the EOB.',
    ],
    rules: [
      { term: 'PR 1 (Deductible)', detail: 'Patient responsibility applied toward their deductible before the payer begins paying — this is NOT a denial.' },
      { term: 'Already Met Excluding Claim', detail: 'If the patient already met their full deductible BEFORE this claim, ask the rep to reprocess instead of posting PR 1.' },
      { term: 'IN/OON & Annual/Lifetime', detail: 'Always confirm whether the deductible is In-Network or Out-of-Network, and Annual vs Lifetime.' },
    ],
    watchOut: 'Do NOT ask for denial date or appeal limits on PR 1 — the claim processed normally toward the patient deductible.',
  },
  'oa-88-offset': {
    checks: [
      'Confirm Processed Date, Allowed Amount, and Offset Amount from the ERA or rep.',
      'Verify whether Offset equals Allowed Amount or is less (app auto-calculates the exact difference to ask Paid / Offset / PTR).',
      'Prepare to write down ALL overpaid claim details so payment posting can reconcile both accounts.',
      'Check whether this offset applies to the SAME patient or a DIFFERENT patient (cross-patient recoupment).',
    ],
    rules: [
      { term: 'OA 88 (Offset)', detail: 'Adjustment amount represents collection against a receivable created in a prior overpayment — payer kept this payment to recover an older overpayment.' },
      { term: 'Overpaid Claim Details', detail: 'Must collect: Patient Name, DOS, CPT, Billed Amount (BA), Overpaid Amount, Account#, Overpaid Claim#, and Reason for Offset.' },
    ],
    watchOut: 'Do NOT ask for a check# or encashment date when Offset = Allowed Amount — no new check was released.',
  },
  'co-24-capitation': {
    checks: [
      'Enter DOS (Box 24A) in Call Info so the app can auto-check whether DOS falls inside the capitation contract period.',
      'Verify whether the Rendering Provider is a PCP (Primary Care Provider) or SCP (Specialist Care Provider).',
      'Confirm the patient plan type (PPO/EPO vs HMO/POS) — PPO/EPO plans are normally Fee-for-Service, not capitated.',
      'Check if the payer is Medicare or Medicaid — CO 24 usually signals a Managed Care Plan instead of a capitation contract.',
    ],
    rules: [
      { term: 'CO 24', detail: 'Charges are covered under a capitation agreement / managed care plan.' },
      { term: 'Capitation', detail: 'Fixed periodic payment per patient regardless of how many services are rendered during the contract window.' },
      { term: 'Medicare / Medicaid Rule', detail: 'CO 24 from Medicare/Medicaid means bill the active Managed Care Plan (obtain plan name, Policy ID, and mailing address).' },
    ],
    watchOut: 'If the service was rendered by a Specialist (SCP) or under a PPO/EPO plan, challenge it immediately and request reprocessing.',
  },
  'paid-to-patient-100': {
    checks: [
      'Check Box 13 / patient intake records to see whether Assignment of Benefits (AOB) was signed.',
      'Verify whether the provider is out-of-network (OON) — many payers send OON payments directly to the subscriber.',
      'Confirm Processed Date, Paid Date, Allowed Amount, Paid Amount, and Patient Responsibility.',
    ],
    rules: [
      { term: 'AA = PA + PTR Formula', detail: 'Allowed Amount must equal Paid Amount + Patient Responsibility (Deductible + Coinsurance + Copay). Probe the rep if mismatched.' },
      { term: 'Bill Patient Directly', detail: 'Since the check went to the patient, transfer the balance directly to the patient. Do NOT bill secondary insurance.' },
    ],
    watchOut: 'Do NOT ask for check#, mailing address, encashment date, or a check tracker — providers cannot track checks issued to the patient.',
  },
  'paid-to-provider': {
    checks: [
      'Keep CMS-1500 Box 32 (service facility) and Box 33 (billing provider address) visible to verify against the check mailing address.',
      'Confirm Processed Date, Paid Date, Allowed Amount, Paid Amount, and Patient Responsibility.',
      'Check your bank/posting system first to ensure the payment did not arrive in a bulk check/EFT batch under another patient.',
    ],
    rules: [
      { term: 'AA = PA + PTR Formula', detail: 'Allowed Amount must equal Paid Amount + Patient Responsibility. The app flags any dollar mismatch so you can probe the rep.' },
      { term: '45-Day Check Rule', detail: 'If a paper check is uncashed and Paid Date crossed 45 days, request a check tracker.' },
      { term: '7-Day EFT Rule', detail: 'EFT/Credit Card payments normally clear in 2–3 days (max 7 days). If uncleared after 7 days, ask the rep to verify cancellation and reissue.' },
      { term: 'W-9 for Address Update', detail: 'If the rep refuses to reissue a check to a corrected address, ask for the fax# or address to send an updated W-9.' },
    ],
    watchOut: 'Always ask whether a payment was SINGLE or BULK — if bulk, write down the total Bulk Amount or payment posting will not be able to locate it.',
  },
};

export function getJrArGuide(scenarioId?: string): JrArGuide | null {
  if (!scenarioId) return null;
  return JR_AR_GUIDES[scenarioId] ?? null;
}
