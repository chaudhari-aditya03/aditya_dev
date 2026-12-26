import { NextResponse } from "next/server";
import { searchQuerySchema } from "@/features/search/search.schema";
import { searchPublicContent } from "@/features/search/search.service";
import { buildRateLimitKey, assertRateLimit, RateLimitExceededError } from "@/lib/rate-limit";
import { getRequestMetadata } from "@/lib/security/request";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
} as const;

/** Public content search endpoint used by the command palette. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsed = searchQuerySchema.safeParse({ q: url.searchParams.get("q") ?? "" });

  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Enter a search term between 1 and 80 characters." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const { ipHash } = getRequestMetadata(request);

  try {
    await assertRateLimit("searchIp", buildRateLimitKey("search", "ip", ipHash));
  } catch (error) {
    if (error instanceof RateLimitExceededError) {
      return NextResponse.json(
        { ok: false, error: "Too many searches — please wait a moment and try again." },
        {
          status: 429,
          headers: {
            ...NO_STORE_HEADERS,
            "Retry-After": String(error.retryAfterSeconds),
          },
        },
      );
    }
    return NextResponse.json(
      { ok: false, error: "Search is unavailable right now." },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }

  try {
    const results = await searchPublicContent(parsed.data.q);
    return NextResponse.json(
      { ok: true, query: parsed.data.q, results },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Search is unavailable right now." },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }
}
