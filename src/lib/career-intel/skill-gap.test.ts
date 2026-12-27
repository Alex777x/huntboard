import { describe, it, expect } from "vitest";
import { analyzeSkillGap, canonicalizeSkill, extractJdSkills } from "./skill-gap";
import type { CVData } from "@/types/cv";

const sampleCv: CVData = {
  personal: {
    fullName: "Anna Nowak",
    email: "anna.nowak@example.com",
    title: "Fullstack Engineer",
    summary: "Built distributed APIs using Redis caching and GraphQL schemas.",
  },
  skills: ["TypeScript", "React", "PostgreSQL", "Docker"],
  experience: [
    {
      id: "e1",
      company: "Klarna",
      role: "Software Engineer",
      startDate: "2022-01",
      current: true,
      description: "Deployed Node.js microservices on AWS EKS using GitHub Actions.",
      projects: [],
      technologies: ["Next.js", "PostgreSQL"],
    },
  ],
  education: [],
  projects: [],
  languages: [],
};

describe("skill-gap analyzer", () => {
  it("canonicalizes common engineering aliases", () => {
    expect(canonicalizeSkill("k8s")).toBe("Kubernetes");
    expect(canonicalizeSkill("postgres")).toBe("PostgreSQL");
    expect(canonicalizeSkill("ts")).toBe("TypeScript");
    expect(canonicalizeSkill("nextjs")).toBe("Next.js");
  });

  it("separates required and preferred skills in a JD", () => {
    const jd = `
      Requirements:
      - TypeScript, React, Postgres, and Node.js
      Nice to have:
      - Terraform and Rust
    `;
    const extracted = extractJdSkills(jd);
    expect(extracted.required).toEqual(
      expect.arrayContaining(["TypeScript", "React", "PostgreSQL", "Node.js"])
    );
    expect(extracted.preferred).toEqual(expect.arrayContaining(["Terraform", "Rust"]));
  });

  it("classifies JD skills into existing, supportedByResume, and gap buckets", () => {
    const jd = `
      Must have:
      - TypeScript, React, PostgreSQL
      - Node.js, Redis, GraphQL, Kubernetes
      Preferred:
      - Docker, Rust
    `;
    const result = analyzeSkillGap(jd, sampleCv);
    expect(result.existing).toEqual(expect.arrayContaining(["TypeScript", "React", "PostgreSQL"]));
    expect(result.supportedByResume).toEqual(expect.arrayContaining(["Node.js", "Redis", "GraphQL"]));
    expect(result.gap).toEqual(["Kubernetes"]);
    expect(result.preferredExisting).toContain("Docker");
    expect(result.preferredGap).toContain("Rust");
    expect(result.requiredCoveragePct).toBe(Math.round((6 / 7) * 100));
  });
});
