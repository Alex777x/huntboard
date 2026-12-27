import { describe, it, expect } from "vitest";
import {
  computeAllInComp,
  computeFollowupCadence,
  computePipelineVelocity,
} from "./pipeline-analytics";
import type { Application } from "@/types/database";

function makeApp(overrides: Partial<Application>): Application {
  return {
    id: crypto.randomUUID(),
    profile_id: "u1",
    company_id: "c1",
    company_name: "Linear",
    cv_id: null,
    recruiter_job_id: null,
    job_title: "Product Engineer",
    job_url: null,
    job_description: null,
    status: "applied",
    custom_status_id: null,
    source: "company_site",
    work_format: "remote",
    job_location: "Remote EU",
    salary_min: 90000,
    salary_max: 110000,
    salary_currency: "EUR",
    priority: 4,
    notes: null,
    cover_letter: null,
    applied_at: "2026-12-01",
    next_interview_at: null,
    deadline_at: null,
    ats_score: null,
    created_at: "2026-12-01T10:00:00Z",
    updated_at: "2026-12-01T10:00:00Z",
    ...overrides,
  };
}

describe("pipeline-analytics", () => {
  const now = new Date("2026-12-27T12:00:00Z");

  it("classifies follow-up cadence thresholds accurately", () => {
    const apps = [
      makeApp({ id: "ok", status: "applied", applied_at: "2026-12-24" }),
      makeApp({ id: "due", status: "applied", applied_at: "2026-12-18" }),
      makeApp({ id: "overdue", status: "applied", applied_at: "2026-12-10" }),
      makeApp({ id: "stale", status: "applied", applied_at: "2026-11-30" }),
      makeApp({ id: "wish", status: "wishlist", applied_at: "2026-11-01" }),
    ];

    const summary = computeFollowupCadence(apps, now);
    expect(summary.byApplicationId["ok"]?.level).toBe("ok");
    expect(summary.byApplicationId["due"]?.level).toBe("due");
    expect(summary.byApplicationId["overdue"]?.level).toBe("overdue");
    expect(summary.byApplicationId["stale"]?.level).toBe("stale");
    expect(summary.byApplicationId["wish"]).toBeUndefined();
    expect(summary.overdueList[0].applicationId).toBe("stale");
  });

  it("computes right-censored velocity and flags small samples", () => {
    const apps = [
      makeApp({ status: "applied", applied_at: "2026-12-17" }), // 10d
      makeApp({ status: "applied", applied_at: "2026-12-07" }), // 20d
      makeApp({ status: "interview", applied_at: "2026-12-01" }),
      makeApp({ status: "rejected", applied_at: "2026-12-01" }),
      makeApp({ status: "wishlist" }),
    ];

    const velocity = computePipelineVelocity(apps, now);
    expect(velocity.appliedTotal).toBe(4);
    expect(velocity.respondedCount).toBe(2);
    expect(velocity.responseRatePct).toBe(50);
    expect(velocity.interviewRatePct).toBe(25);
    expect(velocity.waitingCount).toBe(2);
    expect(velocity.medianWaitingDays).toBe(15);
    expect(velocity.isSmallSample).toBe(true);
  });

  it("calculates all-in annual compensation and baseline delta", () => {
    const result = computeAllInComp(
      {
        currency: "EUR",
        baseAnnual: 100000,
        bonusPct: 10,
        pensionMatchPct: 5,
        benefitsAnnual: 3000,
        equityAnnual: 15000,
        ptoDays: 26,
        commuteMonthly: 100,
      },
      {
        currency: "EUR",
        baseAnnual: 90000,
        bonusPct: 0,
      }
    );

    expect(result.bonusAnnual).toBe(10000);
    expect(result.cashTotal).toBe(110000);
    expect(result.pensionMatchAnnual).toBe(5000);
    expect(result.ptoValueAnnual).toBe(11000);
    expect(result.commuteAnnual).toBe(1200);
    expect(result.allInTotal).toBe(142800);
    expect(result.deltaAmount).toBe(52800);
    expect(result.missingComponents).toEqual([]);
  });
});
