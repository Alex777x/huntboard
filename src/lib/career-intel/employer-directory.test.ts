import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  findEmployerInDirectory,
  getEmployerCatalogStats,
  searchEmployerDirectory,
} from "./employer-directory";

describe("employer-directory", () => {
  it("loads a large catalog across Greenhouse, Lever, and Ashby", () => {
    const stats = getEmployerCatalogStats();
    expect(stats.total).toBeGreaterThan(1000);
    expect(stats.byProvider.greenhouse).toBeGreaterThan(500);
    expect(stats.byProvider.lever).toBeGreaterThan(100);
    expect(stats.byProvider.ashby).toBeGreaterThan(500);
    expect(stats.euCount).toBeGreaterThan(50);
  });

  it("ranks exact and prefix matches first", () => {
    const adyen = searchEmployerDirectory({ query: "adyen", limit: 10 });
    expect(adyen.items[0]?.company.toLowerCase()).toBe("adyen");
    expect(adyen.items[0]?.provider).toBe("greenhouse");

    const stripe = searchEmployerDirectory({ query: "stripe", limit: 10 });
    expect(stripe.items[0]?.company.toLowerCase()).toBe("stripe");

    const linear = searchEmployerDirectory({ query: "linear", provider: "ashby", limit: 10 });
    expect(linear.items[0]?.slug.toLowerCase()).toBe("linear");
  });

  it("filters by provider and EU region and supports direct lookup", () => {
    const euOnly = searchEmployerDirectory({ region: "eu", limit: 25 });
    expect(euOnly.items.length).toBeGreaterThan(0);
    expect(euOnly.items.every((item) => item.region === "eu")).toBe(true);

    const found = findEmployerInDirectory("greenhouse", "adyen");
    expect(found?.company).toBe("Adyen");
  });

  it("contains zero Russia/USSR/Belarus domains or banned entities", () => {
    const raw = readFileSync(
      path.join(process.cwd(), "src", "data", "ats-employers.json"),
      "utf8"
    );
    const banned = /(?:\.ru\b|\.su\b|\.by\b|\brussia\b|\bmoscow\b|\byandex\b|\bsberbank\b|\btinkoff\b|\bkaspersky\b|\bwildberries\b|\bozon\b|\bgazprom\b)/i;
    expect(banned.test(raw)).toBe(false);
  });
});
