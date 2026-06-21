import { promises as fs } from "node:fs";
import path from "node:path";
import type { BrandProfile } from "./brand/types";

/**
 * Minimal file-based persistence for brand profiles.
 *
 * Profiles are written as JSON under `.data/brands/`. This keeps the MVP free of
 * an external database while still surviving server restarts. Swap this module
 * for a real datastore (Postgres, KV, etc.) without touching the route handlers.
 */
const DATA_DIR = path.join(process.cwd(), ".data", "brands");

async function ensureDir(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

function fileFor(id: string): string {
  // Guard against path traversal — ids are generated server-side but be safe.
  const safe = id.replace(/[^a-zA-Z0-9_-]/g, "");
  return path.join(DATA_DIR, `${safe}.json`);
}

export async function saveBrandProfile(profile: BrandProfile): Promise<void> {
  await ensureDir();
  await fs.writeFile(fileFor(profile.id), JSON.stringify(profile, null, 2), "utf8");
}

export async function getBrandProfile(id: string): Promise<BrandProfile | null> {
  try {
    const raw = await fs.readFile(fileFor(id), "utf8");
    return JSON.parse(raw) as BrandProfile;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw err;
  }
}

export async function listBrandProfiles(): Promise<BrandProfile[]> {
  try {
    await ensureDir();
    const files = await fs.readdir(DATA_DIR);
    const profiles = await Promise.all(
      files
        .filter((f) => f.endsWith(".json"))
        .map(
          async (f) =>
            JSON.parse(await fs.readFile(path.join(DATA_DIR, f), "utf8")) as BrandProfile,
        ),
    );
    return profiles.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}
