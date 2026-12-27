import { describe, it, expect } from "vitest";
import { detectApplicationReposts, titleIdentityKey, sourceHost } from "./repost-detector";
import type { Application } from "@/types/database";

function makeApp(overrides: Partial<Application>): Application {
  return {
    id: "app-1",
    profile_id: "u1",
    company_id: "c1",
    company_name: "Adyen",
    cv_id: null,
    recruiter_job_id: null,
    job_title: "Senior Backend Engineer",
    job_url: "https://boards.greenhouse.io/adyen/jobs/101",
    job_description: null,
    status: "applied",
    custom_status_id: null,
    source: "company_site",
    work_format: "hybrid",
    job_location: "Amsterdam",
    salary_min: null,
    salary_max: null,
    salary_currency: "EUR",
    priority: 3,
    notes: null,
    cover_letter: null,
    applied_at: "2026-10-01",
    next_interview_at: null,
    deadline_at: null,
    ats_score: null,
    created_at: "2026-10-01T10:00:00Z",
    updated_at: "2026-10-01T10:00:00Z",
    ...overrides,
  };
}

describe("repost-detector", () => {
  it("normalizes word order without collapsing distinct city titles", () => {
    expect(titleIdentityKey("Senior Backend Engineer")).toBe(
      titleIdentityKey("Backend Senior Engineer")
    );
    expect(titleIdentityKey("Backend Engineer - Warsaw")).not.toBe(
      titleIdentityKey("Backend Engineer - Berlin")
    );
  });

  it("extracts normalized source host", () => {
    expect(sourceHost("https://www.linkedin.com/jobs/view/123")).toBe("linkedin.com");
    expect(sourceHost(null)).toBe("manual");
  });

  it("flags reposts spanning 7..90 days on the same host", () => {
    const apps = [
      makeApp({ id: "a1", job_url: "https://boards.greenhouse.io/adyen/jobs/1", applied_at: "2026-10-01" }),
      makeApp({ id: "a2", job_url: "https://boards.greenhouse.io/adyen/jobs/2", applied_at: "2026-10-25" }),
    ];
    const alerts = detectApplicationReposts(apps);
    expect(alerts["a1"]?.clusterSize).toBe(2);
    expect(alerts["a1"]?.spanDays).toBe(24);
    expect(alerts["a2"]?.relatedIds).toEqual(["a1"]);
  });

  it("ignores concurrent sibling postings, cross-board duplicates, and distinct cities", () => {
    const concurrent = [
      makeApp({ id: "c1", job_url: "https://boards.greenhouse.io/adyen/jobs/1", applied_at: "2026-10-01" }),
      makeApp({ id: "c2", job_url: "https://boards.greenhouse.io/adyen/jobs/2", applied_at: "2026-10-03" }),
    ];
    expect(Object.keys(detectApplicationReposts(concurrent))).toHaveLength(0);

    const crossHost = [
      makeApp({ id: "h1", job_url: "https://boards.greenhouse.io/adyen/jobs/1", applied_at: "2026-10-01" }),
      makeApp({ id: "h2", job_url: "https://linkedin.com/jobs/view/999", applied_at: "2026-10-20" }),
    ];
    expect(Object.keys(detectApplicationReposts(crossHost))).toHaveLength(0);

    const siblingCities = [
      makeApp({ id: "s1", job_title: "Solutions Engineer - Warsaw", job_url: "https://boards.greenhouse.io/adyen/jobs/1", applied_at: "2026-10-01" }),
      makeApp({ id: "s2", job_title: "Solutions Engineer - Berlin", job_url: "https://boards.greenhouse.io/adyen/jobs/2", applied_at: "2026-10-20" }),
    ];
    expect(Object.keys(detectApplicationReposts(siblingCities))).toHaveLength(0);
  });
});
