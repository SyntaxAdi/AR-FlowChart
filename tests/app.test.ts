import { describe, expect, it } from 'vitest';
import { SEED_SCENARIOS } from '../src/data/seedScenarios';
import { fuzzySearchScenarios } from '../src/lib/fuzzySearch';
import {
  checkAflStatus,
  checkAmountVsAllowed,
  checkBenefitMax,
  checkDeadlineStatus,
  checkDeductibleVsAllowed,
  checkDosActive,
  checkEmergencyPos,
  checkGlobalPeriod,
  checkPaymentBalance,
  checkPrimaryPaidVsAllowed,
  checkTatStatus,
  checkTflReceived,
  describePosCode,
  formatSpokenAmount,
  formatSpokenDate,
  formatSpokenNpi,
  formatSpokenPolicyId,
  formatSpokenTaxId,
  matchMonthPrefixes,
  parseQuickDate,
} from '../src/lib/quickDate';
import { wrapNodeTitle } from '../src/components/FlowMap';
import { NATO_CODES, spellWithNato } from '../src/components/NatoPanel';
import { getDoNotAsk } from '../src/data/doNotAsk';
import { getJrArGuide } from '../src/data/jrArGuide';
import { buildEndAction, buildSummaryNote, EMPTY_CALL_CONTEXT, getMissingFields, pickCarryFields } from '../src/lib/summaryNote';

describe('seed scenario graph integrity', () => {
  it('validates all seed scenarios, reachable branches, and cross-scenario links', () => {
    const scenarioIds = new Set(SEED_SCENARIOS.map((s) => s.id));
    for (const s of SEED_SCENARIOS) {
      const ids = new Set(s.nodes.map((n) => n.id));
      expect(ids.has(s.startNodeId)).toBe(true);

      const visited = new Set<string>();
      const queue = [s.startNodeId];
      const byId = new Map(s.nodes.map((n) => [n.id, n]));
      while (queue.length) {
        const id = queue.shift()!;
        if (visited.has(id)) continue;
        visited.add(id);
        const node = byId.get(id)!;
        for (const opt of node.options) {
          expect(ids.has(opt.nextId)).toBe(true);
          if (opt.switchScenarioId) {
            expect(scenarioIds.has(opt.switchScenarioId)).toBe(true);
          }
          queue.push(opt.nextId);
        }
      }
      expect(visited.size).toBe(s.nodes.length);
    }
  });

  it('separates CO 96 (no patient bill) and PR 96 (secondary/patient) terminal outcomes', () => {
    const co96 = SEED_SCENARIOS.find((s) => s.id === 'co-96-pr-96-non-covered')!;
    const byId = new Map(co96.nodes.map((n) => [n.id, n]));
    expect(byId.get('end_reprocess')?.actions?.join(' ')).toContain('DO NOT bill the patient');
    expect(byId.get('end_appeal')?.actions?.join(' ')).toContain('DO NOT bill the patient');
    expect(byId.get('end_patient_other')?.actions?.join(' ')).toContain('PR 96 (Patient Responsibility)');
    expect(byId.get('end_dx_coding')?.actions?.join(' ')).toContain('PR 96 (Patient Responsibility)');
    expect(co96.definitions?.some((d) => d.detail.includes('TrueCare'))).toBe(true);
  });

  it('prevents patient billing on every CO 97 terminal outcome', () => {
    const co97 = SEED_SCENARIOS.find((s) => s.id === 'co-97-bundled-inclusive')!;
    const ends = co97.nodes.filter((n) => n.kind === 'end');
    expect(ends.length).toBe(2);
    for (const end of ends) {
      expect(end.actions?.join(' ')).toContain('DO NOT bill the patient');
    }
  });
});

describe('fuzzySearchScenarios', () => {
  it('matches exact, typo, abbreviation, and tag queries', () => {
    for (const q of ['claim not on file', 'no cliam on fle', 'cnof']) {
      const res = fuzzySearchScenarios(SEED_SCENARIOS, q);
      expect(res.length).toBeGreaterThan(0);
      expect(res[0].scenario.id).toBe('claim-not-on-file');
    }
    for (const q of ['tfl', 'potf', 'bcbs']) {
      const res = fuzzySearchScenarios(SEED_SCENARIOS, q);
      expect(res.some((r) => r.scenario.id === 'claim-not-on-file')).toBe(true);
    }
  });

  it('returns empty for unrelated query', () => {
    expect(fuzzySearchScenarios(SEED_SCENARIOS, 'zzzzquantum999')).toEqual([]);
  });

  it('requires every token in multi-word query to match (non c narrows results)', () => {
    const nonRes = fuzzySearchScenarios(SEED_SCENARIOS, 'non');
    const nonCRes = fuzzySearchScenarios(SEED_SCENARIOS, 'non c');
    expect(nonCRes.length).toBeLessThanOrEqual(nonRes.length);
    expect(nonCRes.length).toBeLessThan(SEED_SCENARIOS.length);
    expect(nonCRes.every((r) => r.scenario.title.toLowerCase().includes('non') || r.scenario.tags.some((t) => t.includes('non')) || r.scenario.summary.toLowerCase().includes('non'))).toBe(true);
  });

  it('finds PR 31 patient not identified scenario', () => {
    for (const q of ['pr 31', 'pr31', 'patient not on file', 'patient cannot be identified', 'mbi']) {
      const res = fuzzySearchScenarios(SEED_SCENARIOS, q);
      expect(res.length).toBeGreaterThan(0);
      expect(res[0].scenario.id).toBe('pr-31-patient-not-identified');
    }
  });

  it('finds OA 133 claim in process scenario', () => {
    for (const q of ['oa 133', 'oa133', 'claim in progress', 'claim in process', 'tat', 'backlog']) {
      const res = fuzzySearchScenarios(SEED_SCENARIOS, q);
      expect(res.length).toBeGreaterThan(0);
      expect(res[0].scenario.id).toBe('oa-133-claim-in-process');
    }
  });

  it('finds PR 26 / 27 coverage termed/prior scenario', () => {
    for (const q of ['pr 26', 'pr 27', 'pr 2627', 'pr26', 'pr27', 'prior to coverage', 'coverage terminated']) {
      const res = fuzzySearchScenarios(SEED_SCENARIOS, q);
      expect(res.length).toBeGreaterThan(0);
      expect(res[0].scenario.id).toBe('pr-26-27-coverage-dates');
    }
  });

  it('finds CO 29 timely filing expired scenario', () => {
    for (const q of ['co 29', 'co29', 'timely filing expired', 'time limit for filing', 'past timely']) {
      const res = fuzzySearchScenarios(SEED_SCENARIOS, q);
      expect(res.length).toBeGreaterThan(0);
      expect(res[0].scenario.id).toBe('co-29-timely-filing-expired');
    }
  });

  it('finds 242 provider out of network scenario', () => {
    for (const q of ['242', 'out of network', 'oon', 'hmo', 'ppo', 'epo', 'pos']) {
      const res = fuzzySearchScenarios(SEED_SCENARIOS, q);
      expect(res.length).toBeGreaterThan(0);
      expect(res[0].scenario.id).toBe('242-provider-out-of-network');
    }
  });

  it('finds merged Additional Info (CO 16 / PR 16 / 227) scenario', () => {
    for (const q of ['co 16', 'pr 16', 'co16', 'pr16', 'lacks information', '227', 'pr 227', 'additional info']) {
      const res = fuzzySearchScenarios(SEED_SCENARIOS, q);
      expect(res.length).toBeGreaterThan(0);
      expect(res[0].scenario.id).toBe('additional-info-required');
    }
  });

  it('finds CO 22 other payer primary scenario', () => {
    for (const q of ['co 22', 'co22', 'other payer is primary', 'covered by another payer', 'primary insurance']) {
      const res = fuzzySearchScenarios(SEED_SCENARIOS, q);
      expect(res.length).toBeGreaterThan(0);
      expect(res[0].scenario.id).toBe('co-22-other-payer-primary');
    }
  });

  it('finds CO 23 primary paid maximum scenario', () => {
    for (const q of ['co 23', 'co23', 'primary paid maximum', 'primary paid more', 'secondary allowed']) {
      const res = fuzzySearchScenarios(SEED_SCENARIOS, q);
      expect(res.length).toBeGreaterThan(0);
      expect(res[0].scenario.id).toBe('co-23-primary-paid-max');
    }
  });

  it('finds CO 50 medically not necessary scenario', () => {
    for (const q of ['co 50', 'co50', 'medically not necessary', 'medical necessity']) {
      const res = fuzzySearchScenarios(SEED_SCENARIOS, q);
      expect(res.length).toBeGreaterThan(0);
      expect(res[0].scenario.id).toBe('co-50-medically-not-necessary');
    }
  });

  it('finds CO 11 DX inconsistent with PX scenario', () => {
    for (const q of ['co 11', 'co11', 'dx inconsistent', 'px inconsistent', 'inconsistent with procedure']) {
      const res = fuzzySearchScenarios(SEED_SCENARIOS, q);
      expect(res.length).toBeGreaterThan(0);
      expect(res[0].scenario.id).toBe('co-11-dx-inconsistent-with-px');
    }
  });

  it('finds Missing / Invalid Codes unified scenario', () => {
    for (const q of ['co 146', 'co 181', 'm50', 'm49', 'm45', 'n434', 'missing code', 'invalid code']) {
      const res = fuzzySearchScenarios(SEED_SCENARIOS, q);
      expect(res.length).toBeGreaterThan(0);
      expect(res[0].scenario.id).toBe('missing-invalid-codes');
    }
  });

  it('finds CO 119 / N587 maximum benefits met scenario', () => {
    for (const q of ['co 119', 'co119', 'n587', 'maximum benefits met', 'benefit maximum']) {
      const res = fuzzySearchScenarios(SEED_SCENARIOS, q);
      expect(res.length).toBeGreaterThan(0);
      expect(res[0].scenario.id).toBe('co-119-max-benefit-exhausted');
    }
  });

  it('finds CO 288 missing referral scenario', () => {
    for (const q of ['co 288', 'm737', 'co 183', 'co 187', 'missing referral', 'pcp', 'scp']) {
      const res = fuzzySearchScenarios(SEED_SCENARIOS, q);
      expect(res.length).toBeGreaterThan(0);
      expect(res[0].scenario.id).toBe('co-288-missing-referral');
    }
  });

  it('finds CO 197 prior authorization scenario', () => {
    for (const q of ['co 197', 'co 198', 'co 15', 'co 62', 'prior auth', 'precertification', 'retro auth']) {
      const res = fuzzySearchScenarios(SEED_SCENARIOS, q);
      expect(res.length).toBeGreaterThan(0);
      expect(res[0].scenario.id).toBe('co-197-prior-auth');
    }
  });

  it('finds CO 18 / B20 duplicate claim scenario', () => {
    for (const q of ['co 18', 'co18', 'm20', 'n347', 'm86', 'b20', 'duplicate claim', 'another provider']) {
      const res = fuzzySearchScenarios(SEED_SCENARIOS, q);
      expect(res.length).toBeGreaterThan(0);
      expect(res[0].scenario.id).toBe('co-18-b20-duplicate-claim');
    }
  });

  it('finds CO 96 / PR 96 non-covered charges scenario', () => {
    for (const q of ['co 96', 'pr 96', 'co96', 'pr96', 'non covered charges', 'truecare', 'mississippi medicaid']) {
      const res = fuzzySearchScenarios(SEED_SCENARIOS, q);
      expect(res.length).toBeGreaterThan(0);
      expect(res[0].scenario.id).toBe('co-96-pr-96-non-covered');
    }
  });
  it('finds CO 97 mutually inclusive / bundled scenario', () => {
    for (const q of ['co 97', 'co97', 'mutually inclusive', 'incidental', 'bundled', 'ncci']) {
      const res = fuzzySearchScenarios(SEED_SCENARIOS, q);
      expect(res.length).toBeGreaterThan(0);
      expect(res[0].scenario.id).toBe('co-97-bundled-inclusive');
    }
  });

  it('finds Global to Surgery N525 / M144 scenario', () => {
    for (const q of ['n525', 'm144', 'global to surgery', 'globally inclusive', 'global period']) {
      const res = fuzzySearchScenarios(SEED_SCENARIOS, q);
      expect(res.length).toBeGreaterThan(0);
      expect(res[0].scenario.id).toBe('global-to-surgery-n525-m144');
    }
  });

  it('finds PR 1 processed towards deductible scenario', () => {
    for (const q of ['pr 1', 'pr1', 'deductible', 'processed towards deductible', 'allowed amount']) {
      const res = fuzzySearchScenarios(SEED_SCENARIOS, q);
      expect(res.length).toBeGreaterThan(0);
      expect(res[0].scenario.id).toBe('pr-1-deductible');
    }
  });

  it('finds OA 88 claim applied towards offset scenario', () => {
    for (const q of ['oa 88', 'oa88', 'offset', 'overpayment', 'applied towards offset']) {
      const res = fuzzySearchScenarios(SEED_SCENARIOS, q);
      expect(res.length).toBeGreaterThan(0);
      expect(res[0].scenario.id).toBe('oa-88-offset');
    }
  });

  it('finds CO 24 capitation scenario', () => {
    for (const q of ['co 24', 'co24', 'capitation', 'managed care', 'capitated']) {
      const res = fuzzySearchScenarios(SEED_SCENARIOS, q);
      expect(res.length).toBeGreaterThan(0);
      expect(res[0].scenario.id).toBe('co-24-capitation');
    }
  });

  it('finds Paid to Patient (100) and Paid to Provider scenarios', () => {
    for (const q of ['100', 'paid to patient', 'aob', 'assignment of benefits']) {
      const res = fuzzySearchScenarios(SEED_SCENARIOS, q);
      expect(res.length).toBeGreaterThan(0);
      expect(res[0].scenario.id).toBe('paid-to-patient-100');
    }
    for (const q of ['paid to provider', 'check tracker', 'bulk check', 'transaction id']) {
      const res = fuzzySearchScenarios(SEED_SCENARIOS, q);
      expect(res.length).toBeGreaterThan(0);
      expect(res[0].scenario.id).toBe('paid-to-provider');
    }
  });
});

describe('quickDate', () => {
  it('suggests matching months from typed prefixes', () => {
    expect(matchMonthPrefixes('j')).toEqual(['Jan', 'Jun', 'Jul']);
    expect(matchMonthPrefixes('ju')).toEqual(['Jun', 'Jul']);
    expect(matchMonthPrefixes('jul')).toEqual(['Jul']);
    expect(matchMonthPrefixes('12')).toEqual([]);
  });

  it('parses fast date shorthands into MM/DD/YYYY or Active', () => {
    expect(parseQuickDate('jul 15 26', false, 2026)).toBe('07/15/2026');
    expect(parseQuickDate('July 15, 2026', false, 2026)).toBe('07/15/2026');
    expect(parseQuickDate('jul 15', false, 2026)).toBe('07/15/2026');
    expect(parseQuickDate('7/15/26', false, 2026)).toBe('07/15/2026');
    expect(parseQuickDate('05 15 1980', false, 2026)).toBe('05/15/1980');
    expect(parseQuickDate('071526', false, 2026)).toBe('07/15/2026');
    expect(parseQuickDate('active', true, 2026)).toBe('Active');
    expect(parseQuickDate('active', false, 2026)).toBeNull();
  });

  it('rejects impossible calendar dates', () => {
    expect(parseQuickDate('02/30/2026', false, 2026)).toBeNull();
    expect(parseQuickDate('13/01/2026', false, 2026)).toBeNull();
    expect(parseQuickDate('02/29/2024', false, 2026)).toBe('02/29/2024');
  });
});

describe('buildSummaryNote', () => {
  it('generates natural AR summary note in notebook format without outcome path arrows', () => {
    const note = buildSummaryNote(
      SEED_SCENARIOS[0],
      {
        payer: 'BCBS',
        repName: 'Sarah',
        patientName: 'John Doe',
        dob: '05/14/1988',
        ssnLast4: '',
        policyId: 'XYZ123456789',
        dos: '07/15/2026',
        pos: '',
        totalCharge: '$1,250.50',
        billingProviderName: 'Austin Spine Group',
        billingProviderNpi: '1445566778',
        renderingProviderName: 'Dr. Marcus Vance',
        renderingNpi: '1234567890',
        taxId: '12-3456789',
        billingAddress: '120 Main St, Austin, TX 78701',
      },
      ['Yes — Active on DOS', 'Yes — Within TFL'],
      { effectiveDate: '01/01/2026', termedDate: 'Active', tfl: '90 days', payerId: '00001', claimNumber: '83142', tat: '30 days', callRef: 'REF-44821' },
      ['Need to allow time.'],
    );
    expect(note).toContain('As per review, claim billed to BCBS for DOS 07/15/2026.');
    expect(note).toContain('Called BCBS, spoke with Sarah, said Claim Not On File.');
    expect(note).toContain('Rep stated that the policy is active from 01/01/2026 - Active.');
    expect(note).toContain('TAT is 30 days.');
    expect(note).toContain('Claim# 83142.');
    expect(note).toContain('Call ref# REF-44821.');
    expect(note).toContain('Hence allow time (30 days) and follow up on Claim# 83142.');
    expect(note).not.toContain('Outcome path:');
  });

  it('omits blank fields cleanly without undefined or stray punctuation', () => {
    const note = buildSummaryNote(SEED_SCENARIOS[0], EMPTY_CALL_CONTEXT, [], {});
    expect(note).toBe(
      'As per review. Claim scenario: Claim Not On File. Hence document account and complete follow-up per Claim Not On File SOP.',
    );
  });

  it('includes SSN last 4 in summary when populated', () => {
    const note = buildSummaryNote(
      SEED_SCENARIOS[1],
      { ...EMPTY_CALL_CONTEXT, ssnLast4: '4829' },
      [],
      {},
    );
    expect(note).toContain('SSN (Last 4): 4829');
  });

  it('includes Denial Date once in summary when entered in step field', () => {
    const note = buildSummaryNote(
      SEED_SCENARIOS[3],
      EMPTY_CALL_CONTEXT,
      [],
      { denialDate: '12/10/2026', remarkCode: 'N115' },
    );
    expect(note.match(/12\/10\/2026/g)?.length).toBe(1);
    expect(note).toContain('Remark Code (RARC): N115');
  });

  it('includes CO 97 procedure codes in summary when populated', () => {
    const co97 = SEED_SCENARIOS.find((s) => s.id === 'co-97-bundled-inclusive')!;
    const note = buildSummaryNote(
      co97,
      EMPTY_CALL_CONTEXT,
      ['Not Paid — Check NCCI edits'],
      { primaryCpt: '99214', deniedCpt: '93000', denialDate: '12/10/2026' },
    );
    expect(note).toContain('Primary Procedure Code: 99214');
    expect(note).toContain('Denied Procedure Code: 93000');
  });

  it('includes Global to Surgery fields in summary when populated', () => {
    const gs = SEED_SCENARIOS.find((s) => s.id === 'global-to-surgery-n525-m144')!;
    const note = buildSummaryNote(
      gs,
      EMPTY_CALL_CONTEXT,
      ['Billed', 'Yes — Inside global period'],
      {
        deniedCpt: '99214',
        diagnosisCode: 'M17.11',
        surgeryDate: '07/01/2026',
        surgeryCode: '27447',
        globalPeriod: '90 days',
      },
    );
    expect(note).toContain('Denied Procedure Code: 99214');
    expect(note).toContain('Diagnosis Code: M17.11');
    expect(note).toContain('Surgery Date: 07/01/2026');
    expect(note).toContain('Surgery Code: 27447');
    expect(note).toContain('Global Period: 90 days');
  });

  it('includes PR 1 deductible fields in summary when populated', () => {
    const pr1 = SEED_SCENARIOS.find((s) => s.id === 'pr-1-deductible')!;
    const note = buildSummaryNote(
      pr1,
      EMPTY_CALL_CONTEXT,
      ['Less — DED < Allowed'],
      {
        processedDate: '12/10/2026',
        allowedAmount: '200.00',
        deductibleAmount: '120.00',
        differenceDetails: '$80.00 Paid',
        planTotalDeductible: '$2,000.00',
        planDeductibleMet: '$650.00',
        deductibleNetworkType: 'In-Network',
        deductiblePeriodType: 'Annual',
      },
    );
    expect(note).toContain('Processed Date: 12/10/2026');
    expect(note).toContain('Allowed Amount: 200.00');
    expect(note).toContain('Deductible Amount: 120.00');
    expect(note).toContain('Difference (Paid/Offset/PTR): $80.00 Paid');
    expect(note).toContain('Plan Total Deductible: $2,000.00');
    expect(note).toContain('Deductible Met So Far: $650.00');
    expect(note).toContain('DED Network (IN/OON): In-Network');
    expect(note).toContain('DED Period (Annual/Lifetime): Annual');
  });

  it('includes OA 88 offset and overpaid claim fields in summary when populated', () => {
    const oa88 = SEED_SCENARIOS.find((s) => s.id === 'oa-88-offset')!;
    const note = buildSummaryNote(
      oa88,
      EMPTY_CALL_CONTEXT,
      ['Less — Offset < Allowed'],
      {
        processedDate: '12/10/2026',
        allowedAmount: '200.00',
        offsetAmount: '120.00',
        differenceDetails: '$80.00 Paid',
        overpaidPatient: 'Jane Doe',
        overpaidDos: '07/15/2026',
        overpaidCpt: '99214',
        overpaidBilled: '$350.00',
        overpaidAmount: '$120.00',
        overpaidAccount: 'ACC-778',
        overpaidClaimNumber: 'CLM-0099',
        offsetReason: 'Duplicate prior payment',
      },
    );
    expect(note).toContain('Offset Amount: 120.00');
    expect(note).toContain('Overpaid Patient: Jane Doe');
    expect(note).toContain('Overpaid DOS: 07/15/2026');
    expect(note).toContain('Overpaid CPT: 99214');
    expect(note).toContain('Overpaid Billed (BA): $350.00');
    expect(note).toContain('Overpaid Amount: $120.00');
    expect(note).toContain('Overpaid Account #: ACC-778');
    expect(note).toContain('Overpaid Claim #: CLM-0099');
    expect(note).toContain('Offset Reason: Duplicate prior payment');
  });

  it('includes CO 24 capitation fields in summary when populated', () => {
    const co24 = SEED_SCENARIOS.find((s) => s.id === 'co-24-capitation')!;
    const note = buildSummaryNote(
      co24,
      EMPTY_CALL_CONTEXT,
      ['PCP — Primary Care', 'HMO / POS', 'Yes — Inside contract'],
      {
        processedDate: '12/10/2026',
        allowedAmount: '150.00',
        capitationAmount: '150.00',
        patientResponsibility: '0.00',
        capitatedCpts: '99213, 99214',
        capitationPaymentDetails: 'EFT# 9901, $150.00',
      },
    );
    expect(note).toContain('Capitation Amount: 150.00');
    expect(note).toContain('Patient Responsibility: 0.00');
    expect(note).toContain('Capitated CPT Codes: 99213, 99214');
    expect(note).toContain('Capitation Payment Details: EFT# 9901, $150.00');
  });

  it('includes Paid to Patient and Paid to Provider fields in summary', () => {
    const ptp = SEED_SCENARIOS.find((s) => s.id === 'paid-to-patient-100')!;
    const ptpNote = buildSummaryNote(ptp, EMPTY_CALL_CONTEXT, ['Balanced — Proceed'], {
      processedDate: '12/10/2026',
      paidDate: '12/12/2026',
      allowedAmount: '200.00',
      paidAmount: '150.00',
      patientResponsibility: '50.00',
      paidToPatientReason: 'Unsigned AOB',
    });
    expect(ptpNote).toContain('Paid Date: 12/12/2026');
    expect(ptpNote).toContain('Paid Amount: 150.00');
    expect(ptpNote).toContain('Reason Paid to Patient: Unsigned AOB');

    const prov = SEED_SCENARIOS.find((s) => s.id === 'paid-to-provider')!;
    const provNote = buildSummaryNote(prov, EMPTY_CALL_CONTEXT, ['Paper Check'], {
      checkNumber: 'CHK-5511',
      singleOrBulk: 'Bulk',
      bulkAmount: '$4,500.00',
      encashmentDate: '12/18/2026',
    });
    expect(provNote).toContain('Check #: CHK-5511');
    expect(provNote).toContain('Single / Bulk: Bulk');
    expect(provNote).toContain('Bulk Amount: $4,500.00');
    expect(provNote).toContain('Encashment Date: 12/18/2026');
  });

  it('preserves shared fields across scenario switches via pickCarryFields', () => {
    const carried = pickCarryFields({
      denialDate: '12/10/2026',
      remarkCode: 'N115',
      claimNumber: 'CLM-100',
      callRef: 'REF-200',
      visitsMet: '12',
      lcdNcdPolicy: 'L33950',
    });
    expect(carried).toEqual({
      denialDate: '12/10/2026',
      remarkCode: 'N115',
      claimNumber: 'CLM-100',
      callRef: 'REF-200',
    });
  });

  it('flags only unfilled non-optional fields on visited nodes', () => {
    const co97 = SEED_SCENARIOS.find((s) => s.id === 'co-97-bundled-inclusive')!;
    const missing = getMissingFields(
      co97,
      ['start', 'ask_cpts', 'end_reprocess'],
      { denialDate: '12/10/2026', primaryCpt: '99214', claimNumber: 'CLM-1' },
    );
    expect(missing.map((m) => m.key)).toEqual(['deniedCpt', 'callRef']);
    expect(missing.find((m) => m.key === 'remarkCode')).toBeUndefined();
  });

  it('adapts end action based on missing fields and captured info', () => {
    const co97 = SEED_SCENARIOS.find((s) => s.id === 'co-97-bundled-inclusive')!;
    const incomplete = buildEndAction(
      co97,
      { claimNumber: 'CLM-1' },
      [{ nodeId: 'ask_cpts', key: 'deniedCpt', label: 'Denied Procedure Code (CPT)' }],
    );
    expect(incomplete).toContain('Incomplete call info');
    expect(incomplete).toContain('Denied Procedure Code (CPT)');

    const complete = buildEndAction(co97, { claimNumber: 'CLM-1', tat: '30 days' }, []);
    expect(complete).toContain('Allow time (30 days)');
    expect(complete).toContain('Claim# CLM-1');

    const ptp = SEED_SCENARIOS.find((s) => s.id === 'paid-to-patient-100')!;
    expect(buildEndAction(ptp, {}, [])).toContain('do NOT bill secondary');
  });
});

describe('checkDosActive', () => {
  it('detects active DOS within range, on boundaries, and with Active policy', () => {
    expect(checkDosActive('07/15/2026', '01/01/2026', '12/31/2026')?.status).toBe('active');
    expect(checkDosActive('01/01/2026', '01/01/2026', '12/31/2026')?.status).toBe('active');
    expect(checkDosActive('12/31/2026', '01/01/2026', '12/31/2026')?.status).toBe('active');
    expect(checkDosActive('jul 15 26', '01/01/2026', 'Active')?.status).toBe('active');
  });

  it('detects inactive DOS before effective or after termed date', () => {
    expect(checkDosActive('12/31/2025', '01/01/2026', 'Active')?.status).toBe('inactive');
    expect(checkDosActive('01/01/2027', '01/01/2026', '12/31/2026')?.status).toBe('inactive');
  });

  it('returns null when DOS or effective date is missing/invalid', () => {
    expect(checkDosActive('', '01/01/2026', 'Active')).toBeNull();
    expect(checkDosActive('07/15/2026', '', 'Active')).toBeNull();
  });
});

describe('spoken readouts', () => {
  it('formats DOS, NPI (3-3-4), and Tax ID (3-2-4) for live calls', () => {
    expect(formatSpokenDate('12/10/2026')).toBe('December 10, 2026');
    expect(formatSpokenDate('jul 15 26')).toBe('July 15, 2026');
    expect(formatSpokenDate('invalid')).toBeNull();

    expect(formatSpokenNpi('1122334455')).toBe('112 - 233 - 4455');
    expect(formatSpokenNpi('123')).toBeNull();

    expect(formatSpokenTaxId('987654321')).toBe('987 - 65 - 4321');
    expect(formatSpokenTaxId('98-7654321')).toBe('987 - 65 - 4321');
    expect(formatSpokenTaxId('1234')).toBeNull();

    expect(formatSpokenPolicyId('xyz123456789')).toBe('XYZ - 123 - 456 - 789');
    expect(formatSpokenPolicyId('ab')).toBeNull();

    expect(formatSpokenAmount('1250.5')).toBe('$1,250.50 (1,250 dollars and 50 cents)');
    expect(formatSpokenAmount('$400')).toBe('$400.00 (400 dollars even)');
    expect(formatSpokenAmount('abc')).toBeNull();
  });
});

describe('checkTatStatus', () => {
  const today = new Date(2026, 11, 26); // Dec 26, 2026

  it('flags within TAT and exact boundary in calendar days', () => {
    const within = checkTatStatus('12/16/2026', '30 days', today);
    expect(within?.status).toBe('active');
    expect(within?.message).toContain('10 of 30 calendar days');
    expect(within?.message).toContain('20 days remaining');

    const exact = checkTatStatus('11/26/2026', '30', today);
    expect(exact?.status).toBe('active');
    expect(exact?.message).toContain('0 days remaining');
  });

  it('flags crossed TAT with overdue calendar days', () => {
    const crossed = checkTatStatus('07/20/2026', '30 days', today);
    expect(crossed?.status).toBe('inactive');
    expect(crossed?.message).toContain('159 of 30 calendar days');
    expect(crossed?.message).toContain('129 days past TAT');
  });

  it('returns null on missing or invalid inputs', () => {
    expect(checkTatStatus('', '30 days', today)).toBeNull();
    expect(checkTatStatus('07/20/2026', 'pending', today)).toBeNull();
  });
});

describe('checkTflReceived and checkAflStatus', () => {
  const today = new Date(2026, 11, 26); // Dec 26, 2026

  it('checks whether claim received date falls within TFL from DOS', () => {
    expect(checkTflReceived('07/15/2026', '09/15/2026', '90 days')?.status).toBe('active');
    expect(checkTflReceived('07/15/2026', '10/13/2026', '90')?.status).toBe('active');
    expect(checkTflReceived('07/15/2026', '10/14/2026', '90 days')?.status).toBe('inactive');
    expect(checkTflReceived('01/01/2025', '12/01/2025', '1 year')?.status).toBe('active');
  });

  it('checks whether today falls within AFL from denial date', () => {
    expect(checkAflStatus('12/01/2026', '60 days', today)?.status).toBe('active');
    expect(checkAflStatus('10/01/2026', '60 days', today)?.status).toBe('inactive');
    expect(checkAflStatus('', '60 days', today)).toBeNull();
  });

  it('formats deadline checker with exact custom labels and boundaries', () => {
    const exact = checkDeadlineStatus('09/27/2026', '90 days', 'CC TFL', today);
    expect(exact?.status).toBe('active');
    expect(exact?.message).toContain('WITHIN CC TFL: 90 of 90 calendar days');
    const past = checkDeadlineStatus('09/26/2026', '90 days', 'CC TFL', today);
    expect(past?.status).toBe('inactive');
    expect(past?.message).toContain('CROSSED CC TFL: 91 of 90 calendar days');
    const doc = checkDeadlineStatus('12/01/2026', '30 days', 'DOC LIMIT', today);
    expect(doc?.message).toContain('WITHIN DOC LIMIT');
  });
});

describe('checkPrimaryPaidVsAllowed', () => {
  it('recommends write off when primary paid >= secondary allowed', () => {
    expect(checkPrimaryPaidVsAllowed('24', '20')?.status).toBe('active');
    expect(checkPrimaryPaidVsAllowed('$20.00', '$20.00')?.status).toBe('active');
  });

  it('recommends reprocess with gap amount when primary paid < secondary allowed', () => {
    const res = checkPrimaryPaidVsAllowed('$20', '$28.00');
    expect(res?.status).toBe('inactive');
    expect(res?.message).toContain('$8.00 remaining payable');
  });

  it('returns null when either value is missing or invalid', () => {
    expect(checkPrimaryPaidVsAllowed('', '28')).toBeNull();
    expect(checkPrimaryPaidVsAllowed('abc', '28')).toBeNull();
  });
});

describe('checkBenefitMax', () => {
  it('detects dollar and visit maximum met vs remaining', () => {
    expect(checkBenefitMax('1000', '1000', 'dollar')?.status).toBe('active');
    const remDollar = checkBenefitMax('$1,000', '$800', 'dollar');
    expect(remDollar?.status).toBe('inactive');
    expect(remDollar?.message).toContain('$200.00 remaining');

    expect(checkBenefitMax('20', '21', 'visit')?.status).toBe('active');
    const remVisit = checkBenefitMax('20', '16', 'visit');
    expect(remVisit?.status).toBe('inactive');
    expect(remVisit?.message).toContain('4 visits remaining');
  });
});

describe('POS code helpers', () => {
  it('describes common POS codes and flags Emergency (23)', () => {
    expect(describePosCode('23')).toContain('Emergency Room');
    expect(describePosCode('11')).toContain('Office');
    expect(describePosCode('12')).toContain('Home Health');
    expect(checkEmergencyPos('23')?.status).toBe('active');
    expect(checkEmergencyPos('11')?.status).toBe('inactive');
    expect(checkEmergencyPos('')).toBeNull();
  });
});

describe('checkGlobalPeriod', () => {
  it('flags DOS inside global period including exact start/end boundaries', () => {
    expect(checkGlobalPeriod('07/01/2026', '07/01/2026', '90 days')?.status).toBe('active');
    expect(checkGlobalPeriod('08/01/2026', '07/01/2026', '90 days')?.message).toContain('09/29/2026');
    expect(checkGlobalPeriod('09/29/2026', '07/01/2026', '90')?.status).toBe('active');
    expect(checkGlobalPeriod('07/01/2026', '07/01/2026', '0')?.status).toBe('active');
  });

  it('flags DOS outside global period and returns null on missing/invalid inputs', () => {
    expect(checkGlobalPeriod('09/30/2026', '07/01/2026', '90 days')?.status).toBe('inactive');
    expect(checkGlobalPeriod('06/30/2026', '07/01/2026', '90 days')?.status).toBe('inactive');
    expect(checkGlobalPeriod('', '07/01/2026', '90')).toBeNull();
    expect(checkGlobalPeriod('08/01/2026', '', '90')).toBeNull();
    expect(checkGlobalPeriod('08/01/2026', '07/01/2026', '')).toBeNull();
  });
});

describe('checkDeductibleVsAllowed', () => {
  it('distinguishes equal, less with difference, greater warning, and invalid inputs', () => {
    expect(checkDeductibleVsAllowed('$200', '200.00')?.status).toBe('active');
    const less = checkDeductibleVsAllowed('$200.00', '$120');
    expect(less?.status).toBe('inactive');
    expect(less?.message).toContain('$80.00 difference');
    expect(checkDeductibleVsAllowed('200', '250')?.message).toContain('DED > ALLOWED');
    expect(checkDeductibleVsAllowed('', '120')).toBeNull();
    expect(checkDeductibleVsAllowed('abc', '120')).toBeNull();
  });

  it('supports custom OFFSET label via checkAmountVsAllowed', () => {
    expect(checkAmountVsAllowed('$200', '200', 'OFFSET', 'offset')?.message).toContain('OFFSET = ALLOWED');
    expect(checkAmountVsAllowed('$200', '120', 'OFFSET', 'offset')?.message).toContain('OFFSET < ALLOWED');
  });
});

describe('checkPaymentBalance', () => {
  it('validates AA = PA + PTR balanced, mismatch gap, and invalid inputs', () => {
    expect(checkPaymentBalance('$200', '$150', '$50')?.status).toBe('active');
    expect(checkPaymentBalance('200', '200', '')?.status).toBe('active');
    const mismatch = checkPaymentBalance('200', '130', '50');
    expect(mismatch?.status).toBe('inactive');
    expect(mismatch?.message).toContain('$20.00 gap');
    expect(checkPaymentBalance('', '150', '50')).toBeNull();
  });
});

describe('wrapNodeTitle', () => {
  it('keeps short titles on one line and wraps CO 96 title without ellipsis', () => {
    expect(wrapNodeTitle('Get Denial Date')).toEqual(['Get Denial Date']);
    const lines = wrapNodeTitle('CO 96 Appeal / Write-Off — Claim# & Ref#');
    expect(lines.length).toBe(2);
    expect(lines.join(' ')).toBe('CO 96 Appeal / Write-Off — Claim# & Ref#');
    expect(lines.join(' ')).not.toContain('…');
  });

  it('preserves every scenario node title with zero truncation in at most 2 lines', () => {
    for (const s of SEED_SCENARIOS) {
      for (const node of s.nodes) {
        const lines = wrapNodeTitle(node.title);
        expect(lines.length).toBeLessThanOrEqual(2);
        expect(lines.join(' ').replace(/\s+/g, ' ')).toBe(node.title.trim().replace(/\s+/g, ' '));
        expect(lines.join(' ')).not.toContain('…');
      }
    }
  });
});

describe('NatoPanel helpers', () => {
  it('contains all 26 official NATO letters A-Z and spells names/IDs cleanly', () => {
    expect(NATO_CODES.length).toBe(26);
    expect(NATO_CODES[0]).toEqual(['A', 'Alpha']);
    expect(NATO_CODES[1]).toEqual(['B', 'Bravo']);
    expect(NATO_CODES[25]).toEqual(['Z', 'Zulu']);
    expect(spellWithNato('Ab1c')).toBe('Alpha · Bravo · 1 · Charlie');
    expect(spellWithNato('xyz')).toBe('X-ray · Yankee · Zulu');
  });

  it('provides Do Not Ask guardrails for every registered scenario', () => {
    for (const s of SEED_SCENARIOS) {
      const items = getDoNotAsk(s.id);
      expect(items.length).toBeGreaterThanOrEqual(3);
      for (const item of items) {
        expect(item.trim().length).toBeGreaterThan(5);
      }
    }
    expect(getDoNotAsk('unknown-id')).toEqual([]);
  });

  it('provides detailed Jr. AR pre-call checks, rules, and watch-out tip for every scenario', () => {
    for (const s of SEED_SCENARIOS) {
      const guide = getJrArGuide(s.id);
      expect(guide).not.toBeNull();
      expect(guide!.checks.length).toBeGreaterThanOrEqual(3);
      expect(guide!.rules.length).toBeGreaterThanOrEqual(2);
      expect(guide!.watchOut.trim().length).toBeGreaterThan(20);
    }
    expect(getJrArGuide('unknown-id')).toBeNull();
  });
});
