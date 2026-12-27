import { readFileSync } from "node:fs";
import path from "node:path";
import type { AtsProvider } from "./ats-boards";

export interface CompactEmployerRecord {
  /** Company display name */
  c: string;
  /** ATS provider */
  p: AtsProvider;
  /** Board slug */
  s: string;
  /** Optional region tag ("eu" | "us") */
  r?: "eu" | "us";
}

export interface EmployerDirectoryItem {
  company: string;
  provider: AtsProvider;
  slug: string;
  region: "eu" | "us" | "global";
  regionHost: "eu" | "global";
}

export interface EmployerCatalogStats {
  total: number;
  byProvider: Record<AtsProvider, number>;
  euCount: number;
}

export interface EmployerSearchParams {
  query?: string;
  provider?: AtsProvider | "all";
  region?: "eu" | "all";
  limit?: number;
}

export interface EmployerSearchResult {
  totalCatalogSize: number;
  totalMatches: number;
  items: EmployerDirectoryItem[];
}

let cachedRecords: CompactEmployerRecord[] | null = null;
let cachedIndex: Map<string, EmployerDirectoryItem> | null = null;

function loadRecords(): CompactEmployerRecord[] {
  if (cachedRecords) return cachedRecords;
  const filePath = path.join(process.cwd(), "src", "data", "ats-employers.json");
  const raw = readFileSync(filePath, "utf8");
  const parsed = JSON.parse(raw) as CompactEmployerRecord[];
  cachedRecords = Array.isArray(parsed) ? parsed : [];
  return cachedRecords;
}

function toDirectoryItem(rec: CompactEmployerRecord): EmployerDirectoryItem {
  const region: "eu" | "us" | "global" =
    rec.r === "eu" ? "eu" : rec.r === "us" ? "us" : "global";
  const regionHost: "eu" | "global" =
    rec.p === "lever" && rec.r === "eu" ? "eu" : "global";
  return {
    company: rec.c,
    provider: rec.p,
    slug: rec.s,
    region,
    regionHost,
  };
}

function getLookupIndex(): Map<string, EmployerDirectoryItem> {
  if (cachedIndex) return cachedIndex;
  const map = new Map<string, EmployerDirectoryItem>();
  for (const rec of loadRecords()) {
    map.set(`${rec.p}:${rec.s.toLowerCase()}`, toDirectoryItem(rec));
  }
  cachedIndex = map;
  return map;
}

export function getEmployerCatalogStats(): EmployerCatalogStats {
  const records = loadRecords();
  const byProvider: Record<AtsProvider, number> = {
    greenhouse: 0,
    lever: 0,
    ashby: 0,
  };
  let euCount = 0;

  for (const rec of records) {
    if (rec.p in byProvider) byProvider[rec.p] += 1;
    if (rec.r === "eu") euCount += 1;
  }

  return {
    total: records.length,
    byProvider,
    euCount,
  };
}

export function findEmployerInDirectory(
  provider: AtsProvider,
  slug: string
): EmployerDirectoryItem | null {
  return getLookupIndex().get(`${provider}:${slug.trim().toLowerCase()}`) || null;
}

export function searchEmployerDirectory(
  params: EmployerSearchParams = {}
): EmployerSearchResult {
  const records = loadRecords();
  const query = (params.query || "").trim().toLowerCase();
  const provider = params.provider && params.provider !== "all" ? params.provider : null;
  const euOnly = params.region === "eu";
  const limit = Math.max(1, Math.min(60, Number(params.limit) || 30));

  const exactMatches: CompactEmployerRecord[] = [];
  const prefixMatches: CompactEmployerRecord[] = [];
  const substringMatches: CompactEmployerRecord[] = [];

  for (const rec of records) {
    if (provider && rec.p !== provider) continue;
    if (euOnly && rec.r !== "eu") continue;

    if (!query) {
      substringMatches.push(rec);
      continue;
    }

    const nameLower = rec.c.toLowerCase();
    const slugLower = rec.s.toLowerCase();

    if (nameLower === query || slugLower === query) {
      exactMatches.push(rec);
    } else if (nameLower.startsWith(query) || slugLower.startsWith(query)) {
      prefixMatches.push(rec);
    } else if (nameLower.includes(query) || slugLower.includes(query)) {
      substringMatches.push(rec);
    }
  }

  const ordered = [...exactMatches, ...prefixMatches, ...substringMatches];
  return {
    totalCatalogSize: records.length,
    totalMatches: ordered.length,
    items: ordered.slice(0, limit).map(toDirectoryItem),
  };
}
