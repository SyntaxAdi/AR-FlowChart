const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const SHORT_MONTHS = MONTHS.map((m) => m.slice(0, 3));

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function normalizeYear(raw: string | undefined, refYear: number): number {
  if (!raw) return refYear;
  const y = Number(raw);
  return raw.length === 2 ? 2000 + y : y;
}

function formatIfValid(month: number, day: number, year: number): string | null {
  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1900 || year > 2100) return null;
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (dt.getUTCFullYear() !== year || dt.getUTCMonth() !== month - 1 || dt.getUTCDate() !== day) {
    return null;
  }
  return `${pad2(month)}/${pad2(day)}/${year}`;
}

export function matchMonthPrefixes(raw: string): string[] {
  const token = raw.trim().toLowerCase();
  if (!token || !/^[a-z]+$/.test(token)) return [];
  const matches = SHORT_MONTHS.filter((short, i) =>
    short.toLowerCase().startsWith(token) || MONTHS[i].toLowerCase().startsWith(token),
  );
  // Hide chip list once exact short or full month name is completed with space
  return matches;
}

// shortcut: assumes US MM/DD/YYYY order, add locale switch only if non-US payers appear
export function parseQuickDate(raw: string, allowActive = false, refYear = new Date().getFullYear()): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (allowActive && /^(act|active|none|no term|open)$/i.test(trimmed)) {
    return 'Active';
  }

  // Month name + day (+ optional year): "jul 15 26", "July 15, 2026", "jul15"
  const named = trimmed.match(/^([a-z]+)\s*,?\s*(\d{1,2})(?:[\s,/-]+(\d{2}|\d{4}))?$/i);
  if (named) {
    const mToken = named[1].toLowerCase();
    const idx = MONTHS.findIndex((m, i) => m.toLowerCase().startsWith(mToken) || SHORT_MONTHS[i].toLowerCase() === mToken);
    if (idx >= 0) {
      return formatIfValid(idx + 1, Number(named[2]), normalizeYear(named[3], refYear));
    }
  }

  // Numeric with separators or spaces: "7/15/26", "07-15-2026", "05 15 1980", "7/15"
  const sep = trimmed.match(/^(\d{1,2})[\s/-]+(\d{1,2})(?:[\s/-]+(\d{2}|\d{4}))?$/);
  if (sep) {
    return formatIfValid(Number(sep[1]), Number(sep[2]), normalizeYear(sep[3], refYear));
  }

  // Compact digits: "071526" or "07152026"
  const compact = trimmed.match(/^(\d{2})(\d{2})(\d{2}|\d{4})$/);
  if (compact) {
    return formatIfValid(Number(compact[1]), Number(compact[2]), normalizeYear(compact[3], refYear));
  }

  return null;
}

export interface DosCheckResult {
  status: 'active' | 'inactive';
  message: string;
}

function toUtcMs(mmddyyyy: string): number | null {
  const m = mmddyyyy.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  return Date.UTC(Number(m[3]), Number(m[1]) - 1, Number(m[2]));
}

export function checkDosActive(dosRaw: string, effectiveRaw: string, termedRaw: string): DosCheckResult | null {
  const dos = parseQuickDate(dosRaw, false);
  const effective = parseQuickDate(effectiveRaw, false);
  const termed = parseQuickDate(termedRaw, true);
  if (!dos || !effective) return null;

  const dosMs = toUtcMs(dos);
  const effMs = toUtcMs(effective);
  if (dosMs === null || effMs === null) return null;

  if (dosMs < effMs) {
    return {
      status: 'inactive',
      message: `INACTIVE: DOS ${dos} is before effective date ${effective}.`,
    };
  }

  if (!termed || termed === 'Active') {
    return {
      status: 'active',
      message: `ACTIVE: DOS ${dos} is on or after ${effective} (Active policy).`,
    };
  }

  const termMs = toUtcMs(termed);
  if (termMs === null) return null;

  if (dosMs > termMs) {
    return {
      status: 'inactive',
      message: `INACTIVE: DOS ${dos} is after termed date ${termed}.`,
    };
  }

  return {
    status: 'active',
    message: `ACTIVE: DOS ${dos} is within ${effective} to ${termed}.`,
  };
}

export function formatSpokenDate(raw: string): string | null {
  const normalized = parseQuickDate(raw, false);
  if (!normalized) return null;
  const m = normalized.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  return `${MONTHS[Number(m[1]) - 1]} ${Number(m[2])}, ${m[3]}`;
}

// 10-digit NPI read aloud as 3-3-4 (e.g., 112 - 233 - 4455)
export function formatSpokenNpi(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.length !== 10) return null;
  return `${digits.slice(0, 3)} - ${digits.slice(3, 6)} - ${digits.slice(6)}`;
}

// 9-digit Tax ID read aloud as 3-2-4 (e.g., 987 - 65 - 4321)
export function formatSpokenTaxId(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.length !== 9) return null;
  return `${digits.slice(0, 3)} - ${digits.slice(3, 5)} - ${digits.slice(5)}`;
}

// Group alphanumeric Policy ID into chunks of 3 for phone readout
export function formatSpokenPolicyId(raw: string): string | null {
  const clean = raw.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  if (clean.length < 4) return null;
  return clean.match(/.{1,3}/g)?.join(' - ') ?? null;
}

// Format total billed amount clearly for live readout (e.g., "$1,250.50 (1,250 dollars and 50 cents)")
export function formatSpokenAmount(raw: string): string | null {
  const cleaned = raw.replace(/[$,\s]/g, '');
  if (!cleaned || isNaN(Number(cleaned))) return null;
  const num = Number(cleaned);
  if (num < 0) return null;
  const [dollarsStr, centsStr] = num.toFixed(2).split('.');
  const dollarsFormatted = Number(dollarsStr).toLocaleString('en-US');
  const cents = Number(centsStr);
  const spokenCents = cents === 0 ? 'even' : `and ${centsStr} cents`;
  return `$${dollarsFormatted}.${centsStr} (${dollarsFormatted} dollars ${spokenCents})`;
}

// Compare elapsed calendar days from claim received date against payer TAT
export function checkTatStatus(
  receivedRaw: string,
  tatRaw: string,
  today = new Date(),
): DosCheckResult | null {
  const received = parseQuickDate(receivedRaw, false);
  if (!received) return null;
  const recMs = toUtcMs(received);
  if (recMs === null) return null;

  const tatMatch = tatRaw.trim().match(/^(\d+)/);
  if (!tatMatch) return null;
  const tatDays = Number(tatMatch[1]);
  if (tatDays <= 0) return null;

  const todayMs = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const elapsed = Math.floor((todayMs - recMs) / 86_400_000);

  if (elapsed <= tatDays) {
    const remaining = Math.max(0, tatDays - Math.max(0, elapsed));
    return {
      status: 'active',
      message: `WITHIN TAT: ${Math.max(0, elapsed)} of ${tatDays} calendar days elapsed since ${received} (${remaining} days remaining).`,
    };
  }

  const overdue = elapsed - tatDays;
  return {
    status: 'inactive',
    message: `CROSSED TAT: ${elapsed} of ${tatDays} calendar days elapsed since ${received} (${overdue} days past TAT).`,
  };
}

function parseLimitDays(raw: string): number | null {
  const trimmed = raw.trim().toLowerCase();
  const match = trimmed.match(/^(\d+)/);
  if (!match) return null;
  const n = Number(match[1]);
  if (n <= 0) return null;
  return trimmed.includes('year') ? n * 365 : n;
}

// Compare claim received date minus DOS (calendar days) against TFL
export function checkTflReceived(dosRaw: string, receivedRaw: string, tflRaw: string): DosCheckResult | null {
  const dos = parseQuickDate(dosRaw, false);
  const received = parseQuickDate(receivedRaw, false);
  const tflDays = parseLimitDays(tflRaw);
  if (!dos || !received || !tflDays) return null;

  const dosMs = toUtcMs(dos);
  const recMs = toUtcMs(received);
  if (dosMs === null || recMs === null) return null;

  const diffDays = Math.floor((recMs - dosMs) / 86_400_000);
  if (diffDays <= tflDays) {
    const spare = Math.max(0, tflDays - Math.max(0, diffDays));
    return {
      status: 'active',
      message: `WITHIN TFL: Received ${Math.max(0, diffDays)} of ${tflDays} calendar days from DOS (${spare} days spare).`,
    };
  }

  return {
    status: 'inactive',
    message: `PAST TFL: Received ${diffDays} of ${tflDays} calendar days from DOS (${diffDays - tflDays} days late).`,
  };
}

// Compare elapsed calendar days from start date against a limit using the given label
export function checkDeadlineStatus(
  startRaw: string,
  limitRaw: string,
  label = 'AFL',
  today = new Date(),
): DosCheckResult | null {
  const start = parseQuickDate(startRaw, false);
  const limitDays = parseLimitDays(limitRaw);
  if (!start || !limitDays) return null;

  const startMs = toUtcMs(start);
  if (startMs === null) return null;

  const todayMs = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const elapsed = Math.floor((todayMs - startMs) / 86_400_000);

  if (elapsed <= limitDays) {
    const remaining = Math.max(0, limitDays - Math.max(0, elapsed));
    return {
      status: 'active',
      message: `WITHIN ${label}: ${Math.max(0, elapsed)} of ${limitDays} calendar days since ${start} (${remaining} days remaining).`,
    };
  }

  return {
    status: 'inactive',
    message: `CROSSED ${label}: ${elapsed} of ${limitDays} calendar days since ${start} (${elapsed - limitDays} days past ${label}).`,
  };
}

export function checkAflStatus(denialRaw: string, aflRaw: string, today = new Date()): DosCheckResult | null {
  return checkDeadlineStatus(denialRaw, aflRaw, 'AFL', today);
}

// Compare primary paid amount against secondary allowed amount for CO 23
export function checkPrimaryPaidVsAllowed(primaryPaidRaw: string, secondaryAllowedRaw: string): DosCheckResult | null {
  const paidClean = primaryPaidRaw.replace(/[$,\s]/g, '');
  const allowedClean = secondaryAllowedRaw.replace(/[$,\s]/g, '');
  if (!paidClean || !allowedClean) return null;
  const paid = Number(paidClean);
  const allowed = Number(allowedClean);
  if (isNaN(paid) || isNaN(allowed) || paid < 0 || allowed < 0) return null;

  const fmt = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (paid >= allowed) {
    return {
      status: 'active',
      message: `WRITE OFF: Primary paid ${fmt(paid)} ≥ Secondary allowed ${fmt(allowed)} (no secondary balance due).`,
    };
  }

  return {
    status: 'inactive',
    message: `REPROCESS: Primary paid ${fmt(paid)} < Secondary allowed ${fmt(allowed)} (${fmt(allowed - paid)} remaining payable).`,
  };
}

// Compare met vs allowed dollar amount or visit count for CO 119 / N587
export function checkBenefitMax(
  allowedRaw: string,
  metRaw: string,
  unit: 'dollar' | 'visit',
): DosCheckResult | null {
  const allowedClean = allowedRaw.replace(/[$,\s]/g, '');
  const metClean = metRaw.replace(/[$,\s]/g, '');
  if (!allowedClean || !metClean) return null;
  const allowed = Number(allowedClean);
  const met = Number(metClean);
  if (isNaN(allowed) || isNaN(met) || allowed < 0 || met < 0) return null;

  const fmt = (n: number) =>
    unit === 'dollar'
      ? `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : `${n} visit${n === 1 ? '' : 's'}`;

  if (met >= allowed) {
    return {
      status: 'active',
      message: `MAX MET: Patient met ${fmt(met)} of ${fmt(allowed)} allowed (bill secondary or patient).`,
    };
  }

  return {
    status: 'inactive',
    message: `NOT MET: ${fmt(met)} of ${fmt(allowed)} met (${fmt(allowed - met)} remaining — reprocess).`,
  };
}

const POS_LABELS: Record<string, string> = {
  '11': 'Office (Non-Emergency)',
  '12': 'Home Health (Non-Emergency)',
  '19': 'Off-Campus Outpatient Hospital (Non-Emergency)',
  '20': 'Urgent Care (Non-Emergency)',
  '21': 'Inpatient Hospital',
  '22': 'On-Campus Outpatient Hospital (Non-Emergency)',
  '23': 'Emergency Room (Emergency)',
  '24': 'Ambulatory Surgical Center (Non-Emergency)',
  '31': 'Skilled Nursing Facility (Non-Emergency)',
  '32': 'Nursing Facility (Non-Emergency)',
  '81': 'Independent Lab (Non-Emergency)',
};

export function describePosCode(raw: string): string | null {
  const code = raw.replace(/\D/g, '').trim();
  if (!code) return null;
  const label = POS_LABELS[code];
  return label ? `POS ${code} — ${label}` : null;
}

// Auto-check Emergency (POS 23) vs Non-Emergency for OON, Referral, and Prior Auth flows
export function checkEmergencyPos(raw: string): DosCheckResult | null {
  const code = raw.replace(/\D/g, '').trim();
  if (!code) return null;
  if (code === '23') {
    return {
      status: 'active',
      message: 'EMERGENCY: POS 23 is Emergency Room (no referral/prior auth usually required).',
    };
  }
  const desc = POS_LABELS[code];
  if (desc) {
    return {
      status: 'inactive',
      message: `NON-EMERGENCY: POS ${code} — ${desc}.`,
    };
  }
  return null;
}

function formatUtcMmDdYyyy(ms: number): string {
  const d = new Date(ms);
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  return `${mm}/${dd}/${d.getUTCFullYear()}`;
}

// Auto-check if DOS falls inside [Surgery Date, Surgery Date + Global Period days]
export function checkGlobalPeriod(
  dosRaw: string,
  surgeryDateRaw: string,
  globalDaysRaw: string,
): DosCheckResult | null {
  const dos = parseQuickDate(dosRaw, false);
  const surgeryDate = parseQuickDate(surgeryDateRaw, false);
  const daysMatch = globalDaysRaw.match(/\d+/);
  if (!dos || !surgeryDate || !daysMatch) return null;
  const dosMs = toUtcMs(dos);
  const surgeryMs = toUtcMs(surgeryDate);
  const days = Number(daysMatch[0]);
  if (dosMs === null || surgeryMs === null || !Number.isFinite(days) || days < 0) return null;
  const endMs = surgeryMs + days * 86_400_000;
  const endDate = formatUtcMmDdYyyy(endMs);
  if (dosMs >= surgeryMs && dosMs <= endMs) {
    return {
      status: 'active',
      message: `INSIDE GLOBAL PERIOD: DOS ${dos} is within ${surgeryDate} to ${endDate} (${days} days).`,
    };
  }
  return {
    status: 'inactive',
    message: `OUTSIDE GLOBAL PERIOD: DOS ${dos} is outside ${surgeryDate} to ${endDate} (${days} days).`,
  };
}

// Auto-compare an applied amount (Deductible / Offset) vs Allowed Amount
export function checkAmountVsAllowed(
  allowedRaw: string,
  amountRaw: string,
  label = 'DED',
  word = 'deductible',
  lessHint = 'ask Paid/Offset/PTR',
): DosCheckResult | null {
  const parse = (s: string) => {
    const clean = s.replace(/[$,\s]/g, '');
    if (!clean) return NaN;
    return Number(clean);
  };
  const allowed = parse(allowedRaw);
  const amount = parse(amountRaw);
  if (!Number.isFinite(allowed) || !Number.isFinite(amount) || allowed < 0 || amount < 0) return null;
  const fmt = (n: number) => `$${n.toFixed(2)}`;
  if (Math.abs(amount - allowed) < 0.005) {
    return {
      status: 'active',
      message: `${label} = ALLOWED: ${fmt(amount)} ${word} equals ${fmt(allowed)} allowed amount.`,
    };
  }
  if (amount < allowed) {
    return {
      status: 'inactive',
      message: `${label} < ALLOWED: ${fmt(amount)} ${word} is less than ${fmt(allowed)} allowed (${fmt(allowed - amount)} difference — ${lessHint}).`,
    };
  }
  return {
    status: 'inactive',
    message: `${label} > ALLOWED: ${fmt(amount)} exceeds ${fmt(allowed)} allowed — verify amounts with rep.`,
  };
}

export function checkDeductibleVsAllowed(
  allowedRaw: string,
  deductibleRaw: string,
): DosCheckResult | null {
  return checkAmountVsAllowed(allowedRaw, deductibleRaw, 'DED', 'deductible');
}

// Auto-verify AA = PA + PTR for Paid to Patient / Paid to Provider flows
export function checkPaymentBalance(
  allowedRaw: string,
  paidRaw: string,
  ptrRaw: string,
): DosCheckResult | null {
  const parse = (s: string) => {
    const clean = s.replace(/[$,\s]/g, '');
    if (!clean) return NaN;
    return Number(clean);
  };
  const allowed = parse(allowedRaw);
  const paid = parse(paidRaw);
  const ptr = ptrRaw.trim() === '' ? 0 : parse(ptrRaw);
  if (
    !Number.isFinite(allowed) ||
    !Number.isFinite(paid) ||
    !Number.isFinite(ptr) ||
    allowed < 0 ||
    paid < 0 ||
    ptr < 0
  ) {
    return null;
  }
  const fmt = (n: number) => `$${n.toFixed(2)}`;
  const sum = paid + ptr;
  if (Math.abs(sum - allowed) < 0.005) {
    return {
      status: 'active',
      message: `BALANCED: PA ${fmt(paid)} + PTR ${fmt(ptr)} = AA ${fmt(allowed)}.`,
    };
  }
  const gap = Math.abs(allowed - sum);
  return {
    status: 'inactive',
    message: `MISMATCH: PA ${fmt(paid)} + PTR ${fmt(ptr)} = ${fmt(sum)} vs AA ${fmt(allowed)} (${fmt(gap)} gap — probe rep).`,
  };
}
