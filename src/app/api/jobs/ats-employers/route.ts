import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { searchEmployerDirectory } from "@/lib/career-intel/employer-directory";

const QuerySchema = z.object({
  q: z.string().trim().max(120).optional().default(""),
  provider: z.enum(["all", "greenhouse", "lever", "ashby"]).optional().default("all"),
  region: z.enum(["all", "eu"]).optional().default("all"),
  limit: z.coerce.number().int().min(1).max(60).optional().default(30),
});

export async function GET(req: NextRequest) {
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
      userId ? `ats-employers:${userId}` : `ats-employers:${clientIp}`,
      { max: 60, windowMs: 60 * 1000 }
    );
    if (!rl.success) {
      return NextResponse.json(
        { error: "Too many search requests. Please wait a moment." },
        { status: 429, headers: { "Retry-After": "60" } }
      );
    }

    const { searchParams } = new URL(req.url);
    const parsed = QuerySchema.safeParse({
      q: searchParams.get("q") ?? "",
      provider: searchParams.get("provider") ?? "all",
      region: searchParams.get("region") ?? "all",
      limit: searchParams.get("limit") ?? 30,
    });

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid query parameters." }, { status: 400 });
    }

    const result = searchEmployerDirectory({
      query: parsed.data.q,
      provider: parsed.data.provider,
      region: parsed.data.region,
      limit: parsed.data.limit,
    });

    return NextResponse.json({
      ok: true,
      ...result,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to search employer directory" },
      { status: 500 }
    );
  }
}
