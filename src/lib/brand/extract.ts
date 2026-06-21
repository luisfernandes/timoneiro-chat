import { randomUUID } from "node:crypto";
import { scrapeSite } from "./scrape";
import { analyzeBrand } from "./analyze";
import { saveBrandProfile } from "@/lib/store";
import type { BrandProfile } from "./types";

/**
 * End-to-end brand extraction: scrape the site, analyze it with Claude, persist
 * the resulting profile, and return it. This is the single entry point used by
 * the `/api/extract` route.
 */
export async function extractBrand(url: string): Promise<BrandProfile> {
  const raw = await scrapeSite(url);
  const analysis = await analyzeBrand(raw);

  const profile: BrandProfile = {
    ...analysis,
    id: randomUUID(),
    sourceUrl: raw.url,
    faviconUrl: raw.faviconUrl ?? null,
    createdAt: new Date().toISOString(),
  };

  await saveBrandProfile(profile);
  return profile;
}
