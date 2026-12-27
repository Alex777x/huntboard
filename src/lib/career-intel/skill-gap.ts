import type { CVData } from "@/types/cv";

export interface SkillDefinition {
  canonical: string;
  aliases: string[];
}

export const SKILL_DICTIONARY: SkillDefinition[] = [
  { canonical: "TypeScript", aliases: ["typescript", "ts"] },
  { canonical: "JavaScript", aliases: ["javascript", "js", "ecmascript"] },
  { canonical: "Python", aliases: ["python", "python3"] },
  { canonical: "Java", aliases: ["java", "java 17", "java 21", "jdk", "jvm"] },
  { canonical: "Kotlin", aliases: ["kotlin"] },
  { canonical: "Go", aliases: ["golang", "go"] },
  { canonical: "Rust", aliases: ["rust", "rustlang"] },
  { canonical: "C#", aliases: ["c#", "csharp", ".net", "dotnet"] },
  { canonical: "C++", aliases: ["c++", "cpp"] },
  { canonical: "PHP", aliases: ["php"] },
  { canonical: "Ruby", aliases: ["ruby", "rails", "ruby on rails"] },
  { canonical: "React", aliases: ["react", "reactjs", "react.js"] },
  { canonical: "Next.js", aliases: ["next.js", "nextjs"] },
  { canonical: "Vue.js", aliases: ["vue", "vuejs", "vue.js", "nuxt"] },
  { canonical: "Angular", aliases: ["angular", "angularjs"] },
  { canonical: "Node.js", aliases: ["node.js", "nodejs", "express", "nestjs"] },
  { canonical: "Spring Boot", aliases: ["spring boot", "springboot", "spring framework", "spring"] },
  { canonical: "Django", aliases: ["django"] },
  { canonical: "FastAPI", aliases: ["fastapi"] },
  { canonical: "Tailwind CSS", aliases: ["tailwind", "tailwindcss", "tailwind css"] },
  { canonical: "HTML", aliases: ["html", "html5"] },
  { canonical: "CSS", aliases: ["css", "css3", "scss", "sass"] },
  { canonical: "GraphQL", aliases: ["graphql", "apollo"] },
  { canonical: "REST API", aliases: ["rest api", "restful", "openapi", "swagger"] },
  { canonical: "gRPC", aliases: ["grpc", "protobuf"] },
  { canonical: "PostgreSQL", aliases: ["postgresql", "postgres", "psql", "pg"] },
  { canonical: "MySQL", aliases: ["mysql", "mariadb"] },
  { canonical: "MongoDB", aliases: ["mongodb", "mongo"] },
  { canonical: "Redis", aliases: ["redis"] },
  { canonical: "Elasticsearch", aliases: ["elasticsearch", "opensearch"] },
  { canonical: "Kafka", aliases: ["kafka", "apache kafka"] },
  { canonical: "RabbitMQ", aliases: ["rabbitmq"] },
  { canonical: "SQL", aliases: ["sql"] },
  { canonical: "Supabase", aliases: ["supabase"] },
  { canonical: "Prisma", aliases: ["prisma"] },
  { canonical: "Hibernate", aliases: ["hibernate", "jpa"] },
  { canonical: "Docker", aliases: ["docker", "containers", "containerization"] },
  { canonical: "Kubernetes", aliases: ["kubernetes", "k8s", "helm"] },
  { canonical: "Terraform", aliases: ["terraform", "iac"] },
  { canonical: "AWS", aliases: ["aws", "amazon web services", "ec2", "s3", "lambda", "eks"] },
  { canonical: "GCP", aliases: ["gcp", "google cloud", "bigquery", "cloud run"] },
  { canonical: "Azure", aliases: ["azure", "microsoft azure"] },
  { canonical: "CI/CD", aliases: ["ci/cd", "cicd", "github actions", "gitlab ci", "jenkins"] },
  { canonical: "Linux", aliases: ["linux", "ubuntu", "bash", "shell"] },
  { canonical: "Git", aliases: ["git", "github", "gitlab"] },
  { canonical: "Microservices", aliases: ["microservices", "distributed systems"] },
  { canonical: "Event-Driven", aliases: ["event-driven", "event driven", "cqrs", "eda"] },
  { canonical: "Observability", aliases: ["prometheus", "grafana", "opentelemetry", "datadog"] },
  { canonical: "Playwright", aliases: ["playwright"] },
  { canonical: "Vitest", aliases: ["vitest"] },
  { canonical: "Jest", aliases: ["jest"] },
  { canonical: "JUnit", aliases: ["junit", "mockito"] },
  { canonical: "Cypress", aliases: ["cypress"] },
  { canonical: "Zod", aliases: ["zod"] },
  { canonical: "Security", aliases: ["oauth", "oauth2", "jwt", "owasp", "rbac", "rls"] },
  { canonical: "Figma", aliases: ["figma"] },
  { canonical: "Agile", aliases: ["agile", "scrum", "kanban"] },
  { canonical: "LLM / AI", aliases: ["llm", "rag", "openai", "anthropic", "gemini"] },
];

const PREFERRED_HEADER_RE =
  /^\s*(?:#{1,4}\s*)?(?:nice[- ]to[- ]have|preferred|bonus|plus|optional|desirable|good to have|mile widziane|dodatkowe|будет плюсом|желательно)/i;
const PREFERRED_LINE_RE =
  /\b(?:nice[- ]to[- ]have|preferred|bonus|a plus|optional|desirable|exposure to|familiarity with|mile widziane|будет плюсом|желательно)\b/i;

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildAliasRegex(alias: string): RegExp {
  const escaped = escapeRegex(alias);
  // Prevent matching ".js" inside "Node.js"/"Next.js"/"Vue.js" as standalone JavaScript
  return new RegExp(`(?<![a-z0-9_.])${escaped}(?![a-z0-9_])`, "i");
}

const COMPILED_SKILLS = SKILL_DICTIONARY.map((def) => ({
  canonical: def.canonical,
  regexes: def.aliases.map(buildAliasRegex),
}));

const ALIAS_TO_CANONICAL = new Map<string, string>();
for (const def of SKILL_DICTIONARY) {
  ALIAS_TO_CANONICAL.set(def.canonical.toLowerCase(), def.canonical);
  for (const alias of def.aliases) {
    ALIAS_TO_CANONICAL.set(alias.toLowerCase(), def.canonical);
  }
}

export function canonicalizeSkill(raw: string): string {
  const key = raw.trim().toLowerCase();
  return ALIAS_TO_CANONICAL.get(key) || raw.trim();
}

function findMatchingSkills(text: string): string[] {
  const matched: string[] = [];
  for (const entry of COMPILED_SKILLS) {
    if (entry.regexes.some((re) => re.test(text))) {
      matched.push(entry.canonical);
    }
  }
  return matched;
}

export interface ExtractedJdSkills {
  required: string[];
  preferred: string[];
  all: string[];
}

/**
 * Zero-LLM skill extraction from a job description, separating required vs. preferred skills.
 */
export function extractJdSkills(jdText: string): ExtractedJdSkills {
  if (!jdText.trim()) {
    return { required: [], preferred: [], all: [] };
  }

  const lines = jdText.split(/\r?\n/);
  const requiredSet = new Set<string>();
  const preferredSet = new Set<string>();
  let inPreferredSection = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    if (/^(?:#{1,4}\s*)?(?:requirements|must[- ]have|qualifications|responsibilities|what you bring|wymagania|требования)/i.test(trimmed)) {
      inPreferredSection = false;
    } else if (PREFERRED_HEADER_RE.test(trimmed)) {
      inPreferredSection = true;
    }

    const found = findMatchingSkills(trimmed);
    const isPref = inPreferredSection || PREFERRED_LINE_RE.test(trimmed);

    for (const skill of found) {
      if (isPref) {
        if (!requiredSet.has(skill)) preferredSet.add(skill);
      } else {
        preferredSet.delete(skill);
        requiredSet.add(skill);
      }
    }
  }

  const required = [...requiredSet];
  const preferred = [...preferredSet];
  return {
    required,
    preferred,
    all: [...required, ...preferred],
  };
}

export interface SkillGapResult {
  existing: string[];
  supportedByResume: string[];
  gap: string[];
  preferredExisting: string[];
  preferredGap: string[];
  requiredCoveragePct: number;
  overallScore: number; // 0-100
  extractedCount: number;
}

/**
 * Classifies JD skills into 3 honest buckets against a CV:
 * - existing: explicitly listed in cv.skills
 * - supportedByResume: missing from cv.skills, but evidenced in summary/experience prose
 * - gap: not present anywhere in the CV
 */
export function analyzeSkillGap(jdText: string, cv: CVData): SkillGapResult {
  const extracted = extractJdSkills(jdText);
  if (extracted.all.length === 0) {
    return {
      existing: [],
      supportedByResume: [],
      gap: [],
      preferredExisting: [],
      preferredGap: [],
      requiredCoveragePct: 0,
      overallScore: 0,
      extractedCount: 0,
    };
  }

  const namedSkillSet = new Set(
    cv.skills.map((s) => canonicalizeSkill(s).toLowerCase())
  );

  const proseParts: string[] = [cv.personal.title, cv.personal.summary || ""];
  for (const exp of cv.experience) {
    proseParts.push(exp.role, exp.description || "");
    if (exp.technologies?.length) proseParts.push(exp.technologies.join(" "));
    for (const p of exp.projects || []) {
      proseParts.push(p.name, p.description || "", ...(p.highlights || []));
    }
  }
  for (const proj of cv.projects || []) {
    proseParts.push(proj.title, proj.description || "", ...(proj.technologies || []));
  }
  const proseText = proseParts.join("\n");

  const supportedMatches = new Set(
    findMatchingSkills(proseText).map((s) => s.toLowerCase())
  );

  const existing: string[] = [];
  const supportedByResume: string[] = [];
  const gap: string[] = [];

  for (const skill of extracted.required) {
    const key = skill.toLowerCase();
    if (namedSkillSet.has(key)) {
      existing.push(skill);
    } else if (supportedMatches.has(key)) {
      supportedByResume.push(skill);
    } else {
      gap.push(skill);
    }
  }

  const preferredExisting: string[] = [];
  const preferredGap: string[] = [];

  for (const skill of extracted.preferred) {
    const key = skill.toLowerCase();
    if (namedSkillSet.has(key) || supportedMatches.has(key)) {
      preferredExisting.push(skill);
    } else {
      preferredGap.push(skill);
    }
  }

  const reqTotal = extracted.required.length;
  const reqCovered = existing.length + supportedByResume.length;
  const requiredCoveragePct = reqTotal > 0 ? Math.round((reqCovered / reqTotal) * 100) : 100;

  const prefTotal = extracted.preferred.length;
  const prefScore = prefTotal > 0 ? (preferredExisting.length / prefTotal) * 100 : requiredCoveragePct;
  const overallScore = Math.round(requiredCoveragePct * 0.8 + prefScore * 0.2);

  return {
    existing,
    supportedByResume,
    gap,
    preferredExisting,
    preferredGap,
    requiredCoveragePct,
    overallScore: Math.max(0, Math.min(100, overallScore)),
    extractedCount: extracted.all.length,
  };
}
