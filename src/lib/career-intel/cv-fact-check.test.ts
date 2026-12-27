import { describe, it, expect } from "vitest";
import { verifyCvFactsAgainstBaseline } from "./cv-fact-check";
import type { CVData } from "@/types/cv";

const baseline: CVData = {
  personal: {
    fullName: "Marek Zielinski",
    email: "marek@example.com",
    title: "Backend Developer",
    summary: "Worked on distributed systems in Java and Kafka.",
  },
  skills: ["Java", "Kafka", "PostgreSQL"],
  experience: [
    {
      id: "e1",
      company: "Allegro",
      role: "Software Engineer",
      startDate: "2021-03",
      endDate: "2025-05",
      current: false,
      description: "Improved search latency by 35% and handled 10k req/s.",
      projects: [],
      technologies: ["Java", "Kafka"],
    },
  ],
  education: [],
  projects: [],
  languages: [],
};

describe("verifyCvFactsAgainstBaseline", () => {
  it("passes cleanly when tailored CV stays grounded in baseline facts", () => {
    const tailored: CVData = {
      ...baseline,
      personal: { ...baseline.personal, title: "Senior Backend Developer" },
    };
    const res = verifyCvFactsAgainstBaseline(tailored, baseline);
    expect(res.passed).toBe(true);
    expect(res.flaggedCount).toBe(0);
    expect(res.verifiedCount).toBeGreaterThan(0);
  });

  it("flags invented employer, changed dates, unsupported skill, and new metric", () => {
    const hallucinated: CVData = {
      ...baseline,
      skills: [...baseline.skills, "Rust"],
      experience: [
        {
          ...baseline.experience[0],
          startDate: "2020-01",
          description: "Improved search latency by 80% and handled 10k req/s.",
        },
        {
          id: "e2",
          company: "Invented Corp",
          role: "VP Engineering",
          startDate: "2025-06",
          current: true,
          description: "Saved 2M EUR.",
          projects: [],
          technologies: [],
        },
      ],
    };

    const res = verifyCvFactsAgainstBaseline(hallucinated, baseline);
    expect(res.passed).toBe(false);
    const kinds = res.warnings.map((w) => w.kind);
    expect(kinds).toContain("date");
    expect(kinds).toContain("company");
    expect(kinds).toContain("skill");
    expect(kinds).toContain("metric");
  });
});
