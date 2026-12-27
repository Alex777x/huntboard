import { describe, it, expect } from "vitest";
import {
  buildAtsApiUrl,
  CURATED_ATS_EMPLOYERS,
  detectAtsBoardFromUrl,
  parseAshbyJobs,
  parseGreenhouseJobs,
  parseLeverJobs,
} from "./ats-boards";

describe("ats-boards connectors", () => {
  it("contains only valid European/international curated employer slugs", () => {
    expect(CURATED_ATS_EMPLOYERS.length).toBeGreaterThanOrEqual(15);
    for (const employer of CURATED_ATS_EMPLOYERS) {
      expect(() => buildAtsApiUrl(employer.provider, employer.slug)).not.toThrow();
    }
  });

  it("detects Greenhouse, Lever (global/EU), and Ashby board URLs and blocks unsafe hosts", () => {
    expect(detectAtsBoardFromUrl("https://boards.greenhouse.io/adyen")).toEqual({
      provider: "greenhouse",
      slug: "adyen",
    });
    expect(detectAtsBoardFromUrl("https://jobs.eu.lever.co/acme-eu")).toEqual({
      provider: "lever",
      slug: "acme-eu",
      regionHost: "eu",
    });
    expect(detectAtsBoardFromUrl("https://jobs.ashbyhq.com/linear")).toEqual({
      provider: "ashby",
      slug: "linear",
    });
    expect(detectAtsBoardFromUrl("http://127.0.0.1/boards/test")).toBeNull();
    expect(detectAtsBoardFromUrl("https://evil.example.com/adyen")).toBeNull();
  });

  it("normalizes Greenhouse, Lever, and Ashby JSON responses", () => {
    const gh = parseGreenhouseJobs(
      {
        jobs: [
          {
            id: 42,
            title: "Staff Engineer",
            absolute_url: "https://boards.greenhouse.io/adyen/jobs/42",
            location: { name: "Amsterdam, Netherlands (Hybrid)" },
            departments: [{ name: "Payments" }],
            updated_at: "2026-12-20T10:00:00Z",
          },
        ],
      },
      "adyen"
    );
    expect(gh).toHaveLength(1);
    expect(gh[0].company).toBe("Adyen");
    expect(gh[0].workFormat).toBe("hybrid");

    const lv = parseLeverJobs(
      [
        {
          id: "lv1",
          text: "Backend Engineer",
          hostedUrl: "https://jobs.lever.co/spotify/lv1",
          workplaceType: "remote",
          categories: { location: "Stockholm", team: "Platform" },
          createdAt: Date.UTC(2026, 11, 15),
        },
      ],
      "spotify"
    );
    expect(lv[0].company).toBe("Spotify");
    expect(lv[0].workFormat).toBe("remote");

    const ash = parseAshbyJobs(
      {
        jobs: [
          {
            id: "a1",
            title: "Design Engineer",
            jobUrl: "https://jobs.ashbyhq.com/linear/a1",
            isRemote: true,
            department: "Product",
          },
        ],
      },
      "linear"
    );
    expect(ash[0].company).toBe("Linear");
    expect(ash[0].workFormat).toBe("remote");
  });
});
