import { isSafePublicUrl } from "../security/ssrf";
import type { WorkFormat } from "@/types/database";

export type AtsProvider = "greenhouse" | "lever" | "ashby";

export interface AtsEmployerEntry {
  company: string;
  provider: AtsProvider;
  slug: string;
  region: string;
  careersUrl: string;
  eu?: boolean;
}

export interface AtsBoardJob {
  id: string;
  provider: AtsProvider;
  company: string;
  title: string;
  location: string;
  workFormat: WorkFormat;
  url: string;
  department: string | null;
  postedAt: string | null;
}

/**
 * Curated directory of public European & international remote-friendly ATS boards.
 * Attributed under CC BY 4.0 in THIRD_PARTY_NOTICES.md.
 */
export const CURATED_ATS_EMPLOYERS: AtsEmployerEntry[] = [
  { company: "Adyen", provider: "greenhouse", slug: "adyen", region: "Amsterdam / EU", careersUrl: "https://boards.greenhouse.io/adyen", eu: true },
  { company: "Stripe", provider: "greenhouse", slug: "stripe", region: "Dublin / Remote", careersUrl: "https://boards.greenhouse.io/stripe", eu: true },
  { company: "Cloudflare", provider: "greenhouse", slug: "cloudflare", region: "Lisbon / London / Remote", careersUrl: "https://boards.greenhouse.io/cloudflare", eu: true },
  { company: "Datadog", provider: "greenhouse", slug: "datadog", region: "Paris / Madrid / Remote", careersUrl: "https://boards.greenhouse.io/datadog", eu: true },
  { company: "GitLab", provider: "greenhouse", slug: "gitlab", region: "Remote-First (EU/Global)", careersUrl: "https://boards.greenhouse.io/gitlab", eu: true },
  { company: "Grafana Labs", provider: "greenhouse", slug: "grafanalabs", region: "Remote (EMEA)", careersUrl: "https://boards.greenhouse.io/grafanalabs", eu: true },
  { company: "Algolia", provider: "greenhouse", slug: "algolia", region: "Paris / London / Remote", careersUrl: "https://boards.greenhouse.io/algolia", eu: true },
  { company: "Monzo", provider: "greenhouse", slug: "monzo", region: "London / Remote UK", careersUrl: "https://boards.greenhouse.io/monzo", eu: true },
  { company: "N26", provider: "greenhouse", slug: "n26", region: "Berlin / Vienna / Barcelona", careersUrl: "https://boards.greenhouse.io/n26", eu: true },
  { company: "Figma", provider: "greenhouse", slug: "figma", region: "London / Berlin / Global", careersUrl: "https://boards.greenhouse.io/figma" },
  { company: "Vercel", provider: "greenhouse", slug: "vercel", region: "Remote (EMEA/Global)", careersUrl: "https://boards.greenhouse.io/vercel" },
  { company: "Linear", provider: "ashby", slug: "linear", region: "Remote (EU/US)", careersUrl: "https://jobs.ashbyhq.com/linear", eu: true },
  { company: "PostHog", provider: "ashby", slug: "posthog", region: "Remote (EU/Global)", careersUrl: "https://jobs.ashbyhq.com/posthog", eu: true },
  { company: "Notion", provider: "ashby", slug: "notion", region: "Dublin / Global", careersUrl: "https://jobs.ashbyhq.com/notion", eu: true },
  { company: "Supabase", provider: "ashby", slug: "supabase", region: "Remote-First (Global)", careersUrl: "https://jobs.ashbyhq.com/supabase", eu: true },
  { company: "Sentry", provider: "ashby", slug: "sentry", region: "Vienna / Toronto / SF", careersUrl: "https://jobs.ashbyhq.com/sentry", eu: true },
  { company: "Mistral AI", provider: "ashby", slug: "mistral", region: "Paris / London / EU", careersUrl: "https://jobs.ashbyhq.com/mistral", eu: true },
  { company: "Attio", provider: "ashby", slug: "attio", region: "London / EU Remote", careersUrl: "https://jobs.ashbyhq.com/attio", eu: true },
  { company: "Palantir", provider: "lever", slug: "palantir", region: "London / Warsaw / Global", careersUrl: "https://jobs.lever.co/palantir", eu: true },
  { company: "Spotify", provider: "lever", slug: "spotify", region: "Stockholm / London / EU", careersUrl: "https://jobs.lever.co/spotify", eu: true },
];

export const ALLOWED_ATS_API_HOSTS = new Set([
  "boards-api.greenhouse.io",
  "api.lever.co",
  "api.eu.lever.co",
  "api.ashbyhq.com",
]);

const SLUG_RE = /^[a-z0-9][a-z0-9_-]{0,80}$/i;

export function isValidAtsSlug(slug: string): boolean {
  return SLUG_RE.test(slug.trim());
}

/**
 * Detects ATS provider and board slug from a public Greenhouse, Lever, or Ashby URL.
 */
export function detectAtsBoardFromUrl(
  rawUrl: string
): { provider: AtsProvider; slug: string; regionHost?: "eu" | "global" } | null {
  if (!isSafePublicUrl(rawUrl)) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.toLowerCase();
    const parts = parsed.pathname.split("/").filter(Boolean);
    if (parts.length === 0) return null;

    if (host === "boards.greenhouse.io" || host === "job-boards.greenhouse.io" || host === "boards-api.greenhouse.io") {
      const slug = parts[0] === "v1" && parts[1] === "boards" ? parts[2] : parts[0];
      if (slug && isValidAtsSlug(slug)) return { provider: "greenhouse", slug };
    }

    if (host === "jobs.lever.co" || host === "api.lever.co") {
      const slug = parts[0] === "v0" && parts[1] === "postings" ? parts[2] : parts[0];
      if (slug && isValidAtsSlug(slug)) return { provider: "lever", slug, regionHost: "global" };
    }

    if (host === "jobs.eu.lever.co" || host === "api.eu.lever.co") {
      const slug = parts[0] === "v0" && parts[1] === "postings" ? parts[2] : parts[0];
      if (slug && isValidAtsSlug(slug)) return { provider: "lever", slug, regionHost: "eu" };
    }

    if (host === "jobs.ashbyhq.com" || host === "api.ashbyhq.com") {
      const slug =
        parts[0] === "posting-api" && parts[1] === "job-board" ? parts[2] : parts[0];
      if (slug && isValidAtsSlug(slug)) return { provider: "ashby", slug };
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Builds a strictly allowlisted public ATS JSON endpoint URL.
 */
export function buildAtsApiUrl(
  provider: AtsProvider,
  slug: string,
  regionHost: "eu" | "global" = "global"
): string {
  const cleanSlug = slug.trim();
  if (!isValidAtsSlug(cleanSlug)) {
    throw new Error(`Invalid ATS board slug: ${slug}`);
  }
  const encoded = encodeURIComponent(cleanSlug);

  let url = "";
  if (provider === "greenhouse") {
    url = `https://boards-api.greenhouse.io/v1/boards/${encoded}/jobs`;
  } else if (provider === "lever") {
    const host = regionHost === "eu" ? "api.eu.lever.co" : "api.lever.co";
    url = `https://${host}/v0/postings/${encoded}?mode=json`;
  } else if (provider === "ashby") {
    url = `https://api.ashbyhq.com/posting-api/job-board/${encoded}`;
  } else {
    throw new Error(`Unsupported ATS provider: ${provider}`);
  }

  const parsed = new URL(url);
  if (!ALLOWED_ATS_API_HOSTS.has(parsed.hostname) || parsed.protocol !== "https:") {
    throw new Error(`Disallowed ATS host: ${parsed.hostname}`);
  }
  return url;
}

function inferWorkFormat(text: string): WorkFormat {
  const lower = text.toLowerCase();
  if (lower.includes("hybrid")) return "hybrid";
  if (lower.includes("on-site") || lower.includes("onsite") || lower.includes("in-office")) {
    return "onsite";
  }
  if (lower.includes("remote") || lower.includes("distributed") || lower.includes("anywhere")) {
    return "remote";
  }
  return "hybrid";
}

function normalizeCompanyName(slug: string, explicit?: string): string {
  if (explicit?.trim()) return explicit.trim();
  const known = CURATED_ATS_EMPLOYERS.find((e) => e.slug.toLowerCase() === slug.toLowerCase());
  if (known) return known.company;
  return slug.charAt(0).toUpperCase() + slug.slice(1).replace(/[-_]+/g, " ");
}

export function parseGreenhouseJobs(payload: unknown, slug: string, company?: string): AtsBoardJob[] {
  const jobsRaw = (payload as { jobs?: unknown[] })?.jobs;
  if (!Array.isArray(jobsRaw)) return [];
  const companyName = normalizeCompanyName(slug, company);

  return jobsRaw
    .map((item): AtsBoardJob | null => {
      const j = item as {
        id?: number | string;
        title?: string;
        absolute_url?: string;
        location?: { name?: string };
        updated_at?: string;
        departments?: { name?: string }[];
      };
      if (!j.title || !j.absolute_url || !isSafePublicUrl(j.absolute_url)) return null;
      const location = j.location?.name || "Remote";
      return {
        id: `gh-${slug}-${String(j.id ?? j.title)}`,
        provider: "greenhouse",
        company: companyName,
        title: j.title.trim(),
        location,
        workFormat: inferWorkFormat(`${location} ${j.title}`),
        url: j.absolute_url,
        department: j.departments?.[0]?.name || null,
        postedAt: j.updated_at || null,
      };
    })
    .filter((j): j is AtsBoardJob => j !== null);
}

export function parseLeverJobs(payload: unknown, slug: string, company?: string): AtsBoardJob[] {
  if (!Array.isArray(payload)) return [];
  const companyName = normalizeCompanyName(slug, company);

  return payload
    .map((item): AtsBoardJob | null => {
      const j = item as {
        id?: string;
        text?: string;
        hostedUrl?: string;
        workplaceType?: string;
        createdAt?: number;
        categories?: {
          location?: string;
          team?: string;
          department?: string;
          allLocations?: string[];
        };
      };
      if (!j.text || !j.hostedUrl || !isSafePublicUrl(j.hostedUrl)) return null;
      const location =
        j.categories?.location ||
        j.categories?.allLocations?.slice(0, 2).join(", ") ||
        "Remote";
      const workFormat = inferWorkFormat(`${j.workplaceType || ""} ${location}`);
      return {
        id: `lv-${slug}-${j.id || j.text}`,
        provider: "lever",
        company: companyName,
        title: j.text.trim(),
        location,
        workFormat,
        url: j.hostedUrl,
        department: j.categories?.department || j.categories?.team || null,
        postedAt: typeof j.createdAt === "number" ? new Date(j.createdAt).toISOString() : null,
      };
    })
    .filter((j): j is AtsBoardJob => j !== null);
}

export function parseAshbyJobs(payload: unknown, slug: string, company?: string): AtsBoardJob[] {
  const jobsRaw = (payload as { jobs?: unknown[] })?.jobs;
  if (!Array.isArray(jobsRaw)) return [];
  const companyName = normalizeCompanyName(slug, company);

  return jobsRaw
    .map((item): AtsBoardJob | null => {
      const j = item as {
        id?: string;
        title?: string;
        jobUrl?: string;
        location?: string;
        isRemote?: boolean;
        workplaceType?: string;
        department?: string;
        team?: string;
        publishedAt?: string;
      };
      if (!j.title || !j.jobUrl || !isSafePublicUrl(j.jobUrl)) return null;
      const location = j.location || (j.isRemote ? "Remote" : "Europe");
      const workFormat: WorkFormat = j.isRemote
        ? "remote"
        : inferWorkFormat(`${j.workplaceType || ""} ${location}`);
      return {
        id: `ash-${slug}-${j.id || j.title}`,
        provider: "ashby",
        company: companyName,
        title: j.title.trim(),
        location,
        workFormat,
        url: j.jobUrl,
        department: j.department || j.team || null,
        postedAt: j.publishedAt || null,
      };
    })
    .filter((j): j is AtsBoardJob => j !== null);
}

export function parseAtsBoardResponse(
  provider: AtsProvider,
  payload: unknown,
  slug: string,
  company?: string
): AtsBoardJob[] {
  if (provider === "greenhouse") return parseGreenhouseJobs(payload, slug, company);
  if (provider === "lever") return parseLeverJobs(payload, slug, company);
  if (provider === "ashby") return parseAshbyJobs(payload, slug, company);
  return [];
}
