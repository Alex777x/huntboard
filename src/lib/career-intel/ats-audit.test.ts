import { describe, it, expect } from "vitest";
import { auditCvAts } from "./ats-audit";
import type { CVData } from "@/types/cv";

const strongCv: CVData = {
  personal: {
    fullName: "Jan Kowalski",
    email: "jan.kowalski@example.com",
    phone: "+48 500 100 200",
    location: "Warsaw, Poland",
    title: "Senior Backend Engineer",
    summary:
      "Senior backend engineer with 7 years building low-latency payment and marketplace systems in Europe across Java, TypeScript, PostgreSQL, and Kubernetes with measurable uptime and throughput results.",
    linkedinUrl: "https://linkedin.com/in/jankowalski",
  },
  skills: ["Java", "Spring Boot", "TypeScript", "PostgreSQL", "Kafka", "Docker", "Kubernetes", "AWS"],
  experience: [
    {
      id: "exp-1",
      company: "Adyen",
      role: "Senior Software Engineer",
      startDate: "2022-01",
      current: true,
      description: [
        "Reduced payment webhook p99 latency by 42% using PostgreSQL partial indexing.",
        "Scaled event pipeline to 18k events/s on Apache Kafka across 3 EU regions.",
        "Mentored 5 engineers and lowered deployment lead time by 30%.",
      ].join("\n"),
      projects: [],
      technologies: ["Java", "Kafka", "PostgreSQL"],
    },
    {
      id: "exp-2",
      company: "Allegro",
      role: "Backend Engineer",
      startDate: "2019-06",
      endDate: "2021-12",
      current: false,
      description: [
        "Built checkout validation APIs handling 2.5M daily requests with 99.98% uptime.",
        "Migrated legacy monolith services into Docker containers on Kubernetes.",
        "Cut cloud database spend by 120k EUR per year through query tuning.",
      ].join("\n"),
      projects: [],
      technologies: ["Java", "Spring Boot", "Kubernetes"],
    },
  ],
  education: [
    {
      id: "edu-1",
      institution: "Warsaw University of Technology",
      degree: "MSc Computer Science",
      startDate: "2014",
      endDate: "2019",
    },
  ],
  projects: [],
  languages: [
    { language: "Polish", proficiency: "Native" },
    { language: "English", proficiency: "Advanced (C1)" },
  ],
  gdprConsent: {
    enabled: true,
    text: "I hereby consent to my personal data being processed for the purpose of the recruitment process in accordance with GDPR.",
  },
};

describe("auditCvAts", () => {
  it("scores a complete quantified EU CV with grade A and passed=true", () => {
    const result = auditCvAts(strongCv);
    expect(result.score).toBeGreaterThanOrEqual(90);
    expect(result.grade).toBe("A");
    expect(result.passed).toBe(true);
    expect(result.issues.filter((i) => i.severity === "critical")).toHaveLength(0);
  });

  it("flags critical issues for missing name, email, and experience", () => {
    const emptyCv: CVData = {
      personal: {
        fullName: "",
        email: "not-an-email",
        title: "",
        summary: "",
      },
      skills: [],
      experience: [],
      education: [],
      projects: [],
      languages: [],
    };
    const result = auditCvAts(emptyCv);
    expect(result.passed).toBe(false);
    expect(result.grade).toBe("F");
    expect(result.issues.some((i) => i.id === "missing-name")).toBe(true);
    expect(result.issues.some((i) => i.id === "invalid-email")).toBe(true);
    expect(result.issues.some((i) => i.id === "missing-experience")).toBe(true);
  });

  it("detects duplicate skills and missing GDPR flag", () => {
    const dupCv: CVData = {
      ...strongCv,
      skills: ["Java", "java", "Docker", "Kubernetes", "SQL", "AWS"],
      gdprConsent: { enabled: false, text: "" },
    };
    const result = auditCvAts(dupCv);
    expect(result.issues.some((i) => i.id === "duplicate-skills")).toBe(true);
    expect(result.issues.some((i) => i.id === "gdpr-disabled")).toBe(true);
  });
});
