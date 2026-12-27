import { describe, it, expect } from "vitest";
import {
  checkJobUrlLiveness,
  classifyHttpLiveness,
  detectExpiredBanner,
  resolveDirectAtsJobApiUrl,
} from "./link-liveness";

describe("link-liveness", () => {
  it("resolves Greenhouse and Lever global/EU single-job URLs to API endpoints", () => {
    expect(resolveDirectAtsJobApiUrl("https://boards.greenhouse.io/adyen/jobs/654321")).toBe(
      "https://boards-api.greenhouse.io/v1/boards/adyen/jobs/654321"
    );
    expect(
      resolveDirectAtsJobApiUrl(
        "https://jobs.eu.lever.co/aavelabs/11111111-2222-3333-4444-555555555555"
      )
    ).toBe(
      "https://api.eu.lever.co/v0/postings/aavelabs/11111111-2222-3333-4444-555555555555"
    );
    expect(resolveDirectAtsJobApiUrl("http://127.0.0.1/boards/adyen/jobs/123456")).toBeNull();
    expect(resolveDirectAtsJobApiUrl("https://example.com/careers/role")).toBeNull();
  });

  it("classifies HTTP statuses conservatively", () => {
    expect(classifyHttpLiveness({ status: 404, bodyText: "", isAtsJsonApi: false }).verdict).toBe(
      "expired"
    );
    expect(classifyHttpLiveness({ status: 410, bodyText: "", isAtsJsonApi: true }).verdict).toBe(
      "expired"
    );
    expect(classifyHttpLiveness({ status: 403, bodyText: "", isAtsJsonApi: false }).verdict).toBe(
      "uncertain"
    );
    expect(classifyHttpLiveness({ status: 429, bodyText: "", isAtsJsonApi: false }).verdict).toBe(
      "uncertain"
    );
    expect(classifyHttpLiveness({ status: 503, bodyText: "", isAtsJsonApi: true }).verdict).toBe(
      "uncertain"
    );
    expect(classifyHttpLiveness({ status: 200, bodyText: "{}", isAtsJsonApi: true }).verdict).toBe(
      "active"
    );
    expect(
      classifyHttpLiveness({ status: 200, bodyText: "<div>Loading...</div>", isAtsJsonApi: false })
        .verdict
    ).toBe("uncertain");
  });

  it("detects EN, PL, DE, and FR closure banners and avoids future deadline false positives", () => {
    expect(detectExpiredBanner("<p>Sorry, this job is no longer available.</p>")).not.toBeNull();
    expect(detectExpiredBanner("<p>Ta oferta pracy wygasła.</p>")).not.toBeNull();
    expect(detectExpiredBanner("<p>Diese Stelle ist leider nicht mehr verfügbar.</p>")).not.toBeNull();
    expect(detectExpiredBanner("<p>Cette offre n’est plus disponible.</p>")).not.toBeNull();
    expect(detectExpiredBanner("<p>This position has been filled.</p>")).not.toBeNull();
    expect(
      detectExpiredBanner("<p>Apply now. Applications close on January 31, 2027.</p>")
    ).toBeNull();
  });

  it("rejects private/loopback URLs without making outbound requests", async () => {
    const loopback = await checkJobUrlLiveness("http://127.0.0.1:8080/internal");
    expect(loopback.verdict).toBe("uncertain");
    const metadata = await checkJobUrlLiveness("http://169.254.169.254/latest/meta-data");
    expect(metadata.verdict).toBe("uncertain");
  });
});
