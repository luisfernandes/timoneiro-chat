import { NextResponse } from "next/server";
import { extractBrand } from "@/lib/brand/extract";

export const runtime = "nodejs";
// Scraping + LLM analysis can take a while; allow up to 60s.
export const maxDuration = 60;

/**
 * POST /api/extract
 * Body: { url: string }
 * Returns: { id, ...BrandProfile }
 */
export async function POST(request: Request) {
  let url: unknown;
  try {
    ({ url } = await request.json());
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (typeof url !== "string" || !url.trim()) {
    return NextResponse.json({ error: "A 'url' string is required." }, { status: 400 });
  }

  try {
    const profile = await extractBrand(url);
    return NextResponse.json(profile, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Brand extraction failed.";
    console.error("extract failed:", message);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
