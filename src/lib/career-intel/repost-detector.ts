import type { Application } from "@/types/database";

export interface RepostAlert {
  clusterSize: number;
  spanDays: number;
  sourceHost: string;
  relatedIds: string[];
  firstSeen: string;
  lastSeen: string;
}

export interface RepostDetectionOptions {
  windowDays?: number;
  minSpanDays?: number;
}

const DEFAULT_WINDOW_DAYS = 90;
const DEFAULT_MIN_SPAN_DAYS = 7;

const STRIP_PUNCT_RE = /[^a-z0-9\p{L}\s]/giu;
const MULTI_SPACE_RE = /\s+/g;

/**
 * Produces a normalized, order-independent word-set identity key for a role title.
 * Preserves location, language, segment, and seniority tokens so parallel regional
 * requisitions ("Backend Engineer - Warsaw" vs "Backend Engineer - Berlin") are
 * NOT mistakenly merged into a repost cluster.
 */
export function titleIdentityKey(title: string): string {
  const cleaned = (title || "")
    .toLowerCase()
    .replace(STRIP_PUNCT_RE, " ")
    .replace(MULTI_SPACE_RE, " ")
    .trim();
  if (!cleaned) return "";
  const uniqueWords = [...new Set(cleaned.split(" ").filter(Boolean))].sort();
  return uniqueWords.join(" ");
}

export function sourceHost(url?: string | null): string {
  if (!url || !url.trim()) return "manual";
  try {
    const parsed = new URL(url.trim());
    return parsed.hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "manual";
  }
}

function getObservationDate(app: Application): Date | null {
  const raw = app.applied_at || app.created_at;
  if (!raw) return null;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function daysBetween(a: Date, b: Date): number {
  return Math.round(Math.abs(b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

/**
 * Detects likely reposted / recycled listings inside a user's application history.
 * Applies three anti-false-positive constraints:
 * 1. Exact title word-set identity (guards against sibling city/level requisitions).
 * 2. Same source host (guards against cross-board syndication duplicates).
 * 3. Minimum span >= minSpanDays (default 7) and <= windowDays (default 90).
 */
export function detectApplicationReposts(
  applications: Application[],
  options: RepostDetectionOptions = {}
): Record<string, RepostAlert> {
  const windowDays = options.windowDays ?? DEFAULT_WINDOW_DAYS;
  const minSpanDays = options.minSpanDays ?? DEFAULT_MIN_SPAN_DAYS;

  const groups = new Map<string, { app: Application; date: Date; host: string }[]>();

  for (const app of applications) {
    const company = (app.company_name || app.company_id || "").trim().toLowerCase();
    const titleKey = titleIdentityKey(app.job_title);
    const date = getObservationDate(app);
    if (!company || !titleKey || !date) continue;

    const host = sourceHost(app.job_url);
    const clusterKey = `${company}::${titleKey}::${host}`;

    const list = groups.get(clusterKey) || [];
    list.push({ app, date, host });
    groups.set(clusterKey, list);
  }

  const alerts: Record<string, RepostAlert> = {};

  for (const entries of groups.values()) {
    if (entries.length < 2) continue;

    // Require distinct URLs when URLs are present
    const distinctUrls = new Set(
      entries.map((e) => (e.app.job_url || e.app.id).trim().toLowerCase())
    );
    if (distinctUrls.size < 2) continue;

    const sorted = [...entries].sort((a, b) => a.date.getTime() - b.date.getTime());
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const spanDays = daysBetween(first.date, last.date);

    if (spanDays < minSpanDays || spanDays > windowDays) continue;

    for (const entry of sorted) {
      alerts[entry.app.id] = {
        clusterSize: sorted.length,
        spanDays,
        sourceHost: entry.host,
        relatedIds: sorted.map((e) => e.app.id).filter((id) => id !== entry.app.id),
        firstSeen: first.date.toISOString(),
        lastSeen: last.date.toISOString(),
      };
    }
  }

  return alerts;
}
