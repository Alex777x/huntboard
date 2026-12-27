import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/security/rate-limit";
import {
  checkJobUrlLiveness,
  type LivenessCheckResult,
} from "@/lib/career-intel/link-liveness";

const CONCURRENCY_LIMIT = 4;

const RequestSchema = z.object({
  urls: z.array(z.string().trim().url().max(2048)).min(1).max(15),
});

async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let nextIdx = 0;

  async function next() {
    while (nextIdx < items.length) {
      const idx = nextIdx;
      nextIdx += 1;
      results[idx] = await worker(items[idx]);
    }
  }

  const runners = Array.from({ length: Math.min(limit, items.length) }, () => next());
  await Promise.all(runners);
  return results;
}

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
    const rl = checkRateLimit(
      userId ? `liveness:${userId}` : `liveness:${clientIp}`,
      { max: 10, windowMs: 60 * 1000 }
    );
    if (!rl.success) {
      return NextResponse.json(
        { error: "Too many link check requests. Please wait a moment." },
        { status: 429, headers: { "Retry-After": "60" } }
      );
    }

    const rawBody = await req.json().catch(() => null);
    const parsed = RequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Provide between 1 and 15 valid URLs." },
        { status: 400 }
      );
    }

    const uniqueUrls = [...new Set(parsed.data.urls)];
    const checked = await runWithConcurrency(uniqueUrls, CONCURRENCY_LIMIT, checkJobUrlLiveness);

    const results: Record<string, LivenessCheckResult> = {};
    for (const item of checked) {
      results[item.url] = item;
    }

    return NextResponse.json({
      ok: true,
      results,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to check link liveness" },
      { status: 500 }
    );
  }
}
