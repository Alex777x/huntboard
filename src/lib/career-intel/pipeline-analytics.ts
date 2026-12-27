import type { Application } from "@/types/database";

export type FollowupLevel = "ok" | "due" | "overdue" | "stale";

export interface FollowupItem {
  applicationId: string;
  jobTitle: string;
  companyName: string;
  status: Application["status"];
  daysElapsed: number;
  level: FollowupLevel;
  referenceDate: string;
}

export interface FollowupSummary {
  byApplicationId: Record<string, FollowupItem>;
  overdueList: FollowupItem[];
  dueCount: number;
  overdueCount: number;
  staleCount: number;
}

const MS_PER_DAY = 1000 * 60 * 60 * 24;

function parseDate(value?: string | null): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function diffDays(earlier: Date, later: Date): number {
  return Math.max(0, Math.floor((later.getTime() - earlier.getTime()) / MS_PER_DAY));
}

/**
 * Evaluates active applications for follow-up cadence.
 * Thresholds:
 * - applied: due >= 7d, overdue >= 14d, stale >= 21d
 * - phone_screen / interview: due >= 5d, overdue >= 10d, stale >= 18d
 */
export function computeFollowupCadence(
  applications: Application[],
  now: Date = new Date()
): FollowupSummary {
  const byApplicationId: Record<string, FollowupItem> = {};
  const overdueList: FollowupItem[] = [];
  let dueCount = 0;
  let overdueCount = 0;
  let staleCount = 0;

  for (const app of applications) {
    if (!["applied", "phone_screen", "interview"].includes(app.status)) {
      continue;
    }

    const ref =
      app.status === "applied"
        ? parseDate(app.applied_at) || parseDate(app.updated_at) || parseDate(app.created_at)
        : parseDate(app.updated_at) || parseDate(app.applied_at) || parseDate(app.created_at);

    if (!ref) continue;

    const daysElapsed = diffDays(ref, now);
    const thresholds =
      app.status === "applied"
        ? { due: 7, overdue: 14, stale: 21 }
        : { due: 5, overdue: 10, stale: 18 };

    let level: FollowupLevel = "ok";
    if (daysElapsed >= thresholds.stale) {
      level = "stale";
      staleCount += 1;
    } else if (daysElapsed >= thresholds.overdue) {
      level = "overdue";
      overdueCount += 1;
    } else if (daysElapsed >= thresholds.due) {
      level = "due";
      dueCount += 1;
    }

    const item: FollowupItem = {
      applicationId: app.id,
      jobTitle: app.job_title,
      companyName: app.company_name || app.company_id || "Company",
      status: app.status,
      daysElapsed,
      level,
      referenceDate: ref.toISOString(),
    };

    byApplicationId[app.id] = item;
    if (level !== "ok") {
      overdueList.push(item);
    }
  }

  overdueList.sort((a, b) => b.daysElapsed - a.daysElapsed);

  return {
    byApplicationId,
    overdueList,
    dueCount,
    overdueCount,
    staleCount,
  };
}

export type BenchmarkPosition = "below" | "in_range" | "above";

export interface PipelineVelocityReport {
  appliedTotal: number;
  respondedCount: number;
  interviewCount: number;
  offerCount: number;
  responseRatePct: number;
  interviewRatePct: number;
  waitingCount: number;
  medianWaitingDays: number | null;
  p75WaitingDays: number | null;
  isSmallSample: boolean;
  responseBenchmark: BenchmarkPosition;
  benchmarkNote: string;
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? Math.round(((sorted[mid - 1] + sorted[mid]) / 2) * 10) / 10
    : sorted[mid];
}

function p75(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.75) - 1);
  return sorted[idx];
}

/**
 * Computes funnel response rates and right-censored waiting days for in-flight roles.
 * Avoids comparative multiplier claims below n=20 applied.
 */
export function computePipelineVelocity(
  applications: Application[],
  now: Date = new Date()
): PipelineVelocityReport {
  const submitted = applications.filter((a) => a.status !== "wishlist");
  const appliedTotal = submitted.length;

  const responded = submitted.filter((a) =>
    ["phone_screen", "interview", "offer", "rejected"].includes(a.status)
  );
  const interviews = submitted.filter((a) =>
    ["interview", "offer"].includes(a.status)
  );
  const offers = submitted.filter((a) => a.status === "offer");

  const waitingAges: number[] = [];
  for (const app of submitted) {
    if (app.status !== "applied") continue;
    const ref = parseDate(app.applied_at) || parseDate(app.created_at);
    if (!ref) continue;
    const days = diffDays(ref, now);
    if (days > 0) waitingAges.push(days);
  }

  const responseRatePct =
    appliedTotal > 0 ? Math.round((responded.length / appliedTotal) * 1000) / 10 : 0;
  const interviewRatePct =
    appliedTotal > 0 ? Math.round((interviews.length / appliedTotal) * 1000) / 10 : 0;

  let responseBenchmark: BenchmarkPosition = "in_range";
  if (responseRatePct < 15) responseBenchmark = "below";
  else if (responseRatePct > 35) responseBenchmark = "above";

  const isSmallSample = appliedTotal < 20;

  return {
    appliedTotal,
    respondedCount: responded.length,
    interviewCount: interviews.length,
    offerCount: offers.length,
    responseRatePct,
    interviewRatePct,
    waitingCount: waitingAges.length,
    medianWaitingDays: median(waitingAges),
    p75WaitingDays: p75(waitingAges),
    isSmallSample,
    responseBenchmark,
    benchmarkNote:
      "Directional 2026 tech benchmark range (15–35% first response); small sample under 20 applications.",
  };
}

export type CompCurrency = "EUR" | "PLN" | "USD" | "GBP";

export interface CompPackageInput {
  currency: CompCurrency;
  baseAnnual: number;
  bonusPct?: number;
  pensionMatchPct?: number;
  benefitsAnnual?: number;
  equityAnnual?: number;
  ptoDays?: number;
  commuteMonthly?: number;
}

export interface CompCalculationResult {
  currency: CompCurrency;
  baseAnnual: number;
  bonusAnnual: number;
  cashTotal: number;
  pensionMatchAnnual: number;
  benefitsAnnual: number;
  equityAnnual: number;
  ptoValueAnnual: number;
  commuteAnnual: number;
  allInTotal: number;
  missingComponents: string[];
  deltaAmount?: number;
  deltaPct?: number;
}

/**
 * Transparent all-in annual compensation calculator.
 * Unspecified optional fields are omitted rather than guessed.
 */
export function computeAllInComp(
  input: CompPackageInput,
  baseline?: CompPackageInput
): CompCalculationResult {
  const baseAnnual = Math.max(0, Number(input.baseAnnual) || 0);
  const missingComponents: string[] = [];

  const bonusPct = input.bonusPct;
  const bonusAnnual =
    typeof bonusPct === "number" && bonusPct >= 0
      ? Math.round(baseAnnual * (bonusPct / 100))
      : 0;
  if (bonusPct === undefined) missingComponents.push("bonus");

  const cashTotal = baseAnnual + bonusAnnual;

  const pensionMatchPct = input.pensionMatchPct;
  const pensionMatchAnnual =
    typeof pensionMatchPct === "number" && pensionMatchPct >= 0
      ? Math.round(baseAnnual * (pensionMatchPct / 100))
      : 0;
  if (pensionMatchPct === undefined) missingComponents.push("pensionMatch");

  const benefitsAnnual =
    typeof input.benefitsAnnual === "number" && input.benefitsAnnual >= 0
      ? Math.round(input.benefitsAnnual)
      : 0;
  if (input.benefitsAnnual === undefined) missingComponents.push("benefits");

  const equityAnnual =
    typeof input.equityAnnual === "number" && input.equityAnnual >= 0
      ? Math.round(input.equityAnnual)
      : 0;
  if (input.equityAnnual === undefined) missingComponents.push("equity");

  const ptoValueAnnual =
    typeof input.ptoDays === "number" && input.ptoDays >= 0
      ? Math.round((input.ptoDays / 260) * cashTotal)
      : 0;
  if (input.ptoDays === undefined) missingComponents.push("pto");

  const commuteAnnual =
    typeof input.commuteMonthly === "number" && input.commuteMonthly >= 0
      ? Math.round(input.commuteMonthly * 12)
      : 0;
  if (input.commuteMonthly === undefined) missingComponents.push("commute");

  const allInTotal =
    cashTotal +
    pensionMatchAnnual +
    benefitsAnnual +
    equityAnnual +
    ptoValueAnnual -
    commuteAnnual;

  let deltaAmount: number | undefined;
  let deltaPct: number | undefined;

  if (baseline && baseline.baseAnnual > 0) {
    const baseResult = computeAllInComp(baseline);
    deltaAmount = allInTotal - baseResult.allInTotal;
    deltaPct =
      baseResult.allInTotal > 0
        ? Math.round((deltaAmount / baseResult.allInTotal) * 1000) / 10
        : 0;
  }

  return {
    currency: input.currency,
    baseAnnual,
    bonusAnnual,
    cashTotal,
    pensionMatchAnnual,
    benefitsAnnual,
    equityAnnual,
    ptoValueAnnual,
    commuteAnnual,
    allInTotal,
    missingComponents,
    deltaAmount,
    deltaPct,
  };
}

export interface StageTransitionRecord {
  applicationId: string;
  from: string | null;
  to: string;
  timestamp: string;
}

export interface StageHopMetric {
  hop: string;
  from: string;
  to: string;
  count: number;
  medianDays: number | null;
  p75Days: number | null;
  sameDayExcluded: number;
}

export interface StageHopVelocityReport {
  hops: StageHopMetric[];
  totalTransitions: number;
  medianRejectionDays: number | null;
}

const STANDARD_HOPS: Array<{ from: string; to: string }> = [
  { from: "applied", to: "phone_screen" },
  { from: "phone_screen", to: "interview" },
  { from: "interview", to: "offer" },
  { from: "applied", to: "rejected" },
];

/**
 * Computes hop-by-hop median and p75 transition days from an append-only
 * stage transition ledger (e.g., public.application_timeline).
 * Same-day (0-day) catch-up hops are excluded from medians and counted separately.
 */
export function computeStageHopVelocity(
  records: StageTransitionRecord[]
): StageHopVelocityReport {
  const byApp = new Map<string, StageTransitionRecord[]>();

  for (const rec of records) {
    if (!rec.applicationId || !rec.to || !parseDate(rec.timestamp)) continue;
    const list = byApp.get(rec.applicationId) || [];
    list.push(rec);
    byApp.set(rec.applicationId, list);
  }

  const hopDurations = new Map<string, { days: number[]; sameDayExcluded: number }>();
  for (const h of STANDARD_HOPS) {
    hopDurations.set(`${h.from}->${h.to}`, { days: [], sameDayExcluded: 0 });
  }

  for (const appRecords of byApp.values()) {
    const sorted = [...appRecords].sort(
      (a, b) => (parseDate(a.timestamp)?.getTime() || 0) - (parseDate(b.timestamp)?.getTime() || 0)
    );

    const firstSeen = new Map<string, Date>();
    for (const r of sorted) {
      const ts = parseDate(r.timestamp);
      if (!ts) continue;
      if (r.from && !firstSeen.has(r.from)) {
        firstSeen.set(r.from, ts);
      }
      if (!firstSeen.has(r.to)) {
        firstSeen.set(r.to, ts);
      }
    }

    for (const h of STANDARD_HOPS) {
      const start = firstSeen.get(h.from);
      const end = firstSeen.get(h.to);
      if (!start || !end || end.getTime() < start.getTime()) continue;
      const bucket = hopDurations.get(`${h.from}->${h.to}`)!;
      const days = diffDays(start, end);
      if (days === 0) {
        bucket.sameDayExcluded += 1;
      } else {
        bucket.days.push(days);
      }
    }
  }

  const hops: StageHopMetric[] = STANDARD_HOPS.map((h) => {
    const key = `${h.from}->${h.to}`;
    const bucket = hopDurations.get(key)!;
    return {
      hop: key,
      from: h.from,
      to: h.to,
      count: bucket.days.length,
      medianDays: median(bucket.days),
      p75Days: p75(bucket.days),
      sameDayExcluded: bucket.sameDayExcluded,
    };
  });

  const rej = hops.find((h) => h.hop === "applied->rejected");

  return {
    hops,
    totalTransitions: records.length,
    medianRejectionDays: rej?.medianDays ?? null,
  };
}
