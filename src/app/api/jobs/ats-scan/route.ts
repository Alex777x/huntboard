import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/security/rate-limit";
import {
  AtsProvider,
  buildAtsApiUrl,
  detectAtsBoardFromUrl,
  isValidAtsSlug,
  parseAtsBoardResponse,
} from "@/lib/career-intel/ats-boards";

const UPSTREAM_TIMEOUT_MS = 15_000;
const MAX_RESPONSE_BYTES = 10 * 1024 * 1024; // 10 MB safety cap

const AtsScanRequestSchema = z.object({
  provider: z.enum(["greenhouse", "lever", "ashby"]).optional(),
  slug: z.string().trim().min(1).max(80).optional(),
  regionHost: z.enum(["eu", "global"]).optional().default("global"),
  boardUrl: z.string().trim().url().max(2048).optional().or(z.literal("")),
  company: z.string().trim().max(120).optional(),
  query: z.string().trim().max(120).optional().default(""),
  limit: z.number().int().min(1).max(80).optional().default(40),
});

export async function POST(req: NextRequest) {
  try {
    let userId: string | null = null;
    if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        return NextResponse.json({ error: "Unauthorized. Please sign in." }, { status: 401 });
      }
      userId = user.id;
    }

    const clientIp =
      req.headers.get("x-real-ip") ||
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "local";
    const rl = checkRateLimit(userId ? `ats-scan:${userId}` : `ats-scan:${clientIp}`, {
      max: 20,
      windowMs: 60 * 1000,
    });
    if (!rl.success) {
      return NextResponse.json(
        { error: "Too many board scan requests. Please wait a moment." },
        { status: 429, headers: { "Retry-After": "60" } }
      );
    }

    const rawBody = await req.json().catch(() => null);
    const parsed = AtsScanRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request payload." },
        { status: 400 }
      );
    }

    const {
      provider: rawProvider,
      slug: rawSlug,
      regionHost: requestedRegionHost,
      boardUrl,
      company,
      query,
      limit,
    } = parsed.data;

    let provider: AtsProvider;
    let slug: string;
    let regionHost: "eu" | "global" = requestedRegionHost;

    if (boardUrl && boardUrl.trim()) {
      const detected = detectAtsBoardFromUrl(boardUrl.trim());
      if (!detected) {
        return NextResponse.json(
          {
            error:
              "Unsupported board URL. Use a public Greenhouse, Lever, or Ashby board link.",
          },
          { status: 400 }
        );
      }
      provider = detected.provider;
      slug = detected.slug;
      regionHost = detected.regionHost || "global";
    } else if (rawProvider && rawSlug && isValidAtsSlug(rawSlug)) {
      provider = rawProvider;
      slug = rawSlug.trim();
    } else {
      return NextResponse.json(
        { error: "Provide either a valid boardUrl or provider + slug." },
        { status: 400 }
      );
    }

    const apiUrl = buildAtsApiUrl(provider, slug, regionHost);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

    let upstreamRes: Response;
    try {
      upstreamRes = await fetch(apiUrl, {
        method: "GET",
        redirect: "error",
        headers: {
          Accept: "application/json",
          "User-Agent": "HuntBoard/1.0 (+https://github.com/Alex777x/huntboard)",
        },
        signal: controller.signal,
        cache: "no-store",
      });
    } finally {
      clearTimeout(timer);
    }

    if (!upstreamRes.ok) {
      return NextResponse.json(
        { error: `ATS board returned HTTP ${upstreamRes.status}` },
        { status: 502 }
      );
    }

    const contentLength = Number(upstreamRes.headers.get("content-length") || "0");
    if (contentLength > MAX_RESPONSE_BYTES) {
      return NextResponse.json(
        { error: "ATS board response exceeded the 10 MB safety limit." },
        { status: 502 }
      );
    }

    const rawText = await upstreamRes.text();
    if (Buffer.byteLength(rawText, "utf8") > MAX_RESPONSE_BYTES) {
      return NextResponse.json(
        { error: "ATS board response exceeded the 10 MB safety limit." },
        { status: 502 }
      );
    }

    const payload = JSON.parse(rawText);
    const allJobs = parseAtsBoardResponse(provider, payload, slug, company);

    const needle = query.toLowerCase();
    const filtered = needle
      ? allJobs.filter(
          (j) =>
            j.title.toLowerCase().includes(needle) ||
            j.location.toLowerCase().includes(needle) ||
            (j.department && j.department.toLowerCase().includes(needle))
        )
      : allJobs;

    return NextResponse.json({
      ok: true,
      provider,
      slug,
      totalFound: filtered.length,
      jobs: filtered.slice(0, limit),
    });
  } catch (err: unknown) {
    const isAbort = err instanceof Error && err.name === "AbortError";
    return NextResponse.json(
      {
        error: isAbort
          ? "Upstream ATS board timed out. Try again shortly."
          : "Failed to scan ATS board",
      },
      { status: isAbort ? 504 : 500 }
    );
  }
}
