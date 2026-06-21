import * as cheerio from "cheerio";
import type { RawSiteData } from "./types";

const DEFAULT_MAX_BYTES = 2_000_000;
const USER_AGENT =
  "Mozilla/5.0 (compatible; TimoneiroChatBot/0.1; +https://github.com/timoneiro/chat)";

/** Resolve a possibly-relative URL against the page base. Returns undefined on failure. */
function absolute(base: string, href?: string | null): string | undefined {
  if (!href) return undefined;
  try {
    return new URL(href, base).toString();
  } catch {
    return undefined;
  }
}

/** Normalize a user-supplied URL, defaulting to https:// when no scheme is given. */
export function normalizeUrl(input: string): string {
  const trimmed = input.trim();
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  // Throws if still invalid — callers surface this as a 400.
  return new URL(withScheme).toString();
}

/** Pull hex and rgb/rgba color tokens out of a blob of CSS text. */
function extractColors(css: string): string[] {
  const colors = new Set<string>();
  const hex = css.match(/#(?:[0-9a-fA-F]{3,4}){1,2}\b/g) ?? [];
  const rgb = css.match(/rgba?\([^)]*\)/g) ?? [];
  for (const c of [...hex, ...rgb]) colors.add(c.trim());
  return [...colors];
}

/** Pull `font-family` declarations out of CSS text. */
function extractFonts(css: string): string[] {
  const fonts = new Set<string>();
  const matches = css.match(/font-family\s*:\s*([^;}{]+)/gi) ?? [];
  for (const m of matches) {
    const value = m.split(":")[1]?.trim();
    if (value) fonts.add(value.replace(/['"]/g, "").trim());
  }
  return [...fonts];
}

/**
 * Fetch a customer site and extract deterministic branding signals.
 *
 * This intentionally only parses the returned HTML (plus inline/`<style>` CSS and
 * meta tags). It does not execute JavaScript, so it is fast and has no browser
 * dependency — good enough to feed the LLM analysis stage. Sites that render
 * entirely client-side will yield thinner signals, which the analyzer tolerates.
 */
export async function scrapeSite(rawUrl: string): Promise<RawSiteData> {
  const url = normalizeUrl(rawUrl);
  const maxBytes = Number(process.env.SCRAPE_MAX_BYTES) || DEFAULT_MAX_BYTES;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);

  let html: string;
  try {
    const res = await fetch(url, {
      headers: { "user-agent": USER_AGENT, accept: "text/html,*/*" },
      signal: controller.signal,
      redirect: "follow",
    });
    if (!res.ok) {
      throw new Error(`Site responded with HTTP ${res.status}`);
    }
    const buf = await res.arrayBuffer();
    html = new TextDecoder().decode(buf.slice(0, maxBytes));
  } finally {
    clearTimeout(timeout);
  }

  const $ = cheerio.load(html);

  const meta = (name: string) =>
    $(`meta[property="${name}"]`).attr("content") ??
    $(`meta[name="${name}"]`).attr("content") ??
    undefined;

  const title = ($("title").first().text() || meta("og:title") || "").trim();

  // Favicon: prefer an explicit <link>, fall back to /favicon.ico.
  const faviconHref =
    $('link[rel~="icon"]').attr("href") ??
    $('link[rel="shortcut icon"]').attr("href") ??
    "/favicon.ico";

  // Collect CSS from inline style attributes and <style> blocks.
  let cssText = "";
  $("style").each((_, el) => {
    cssText += "\n" + $(el).text();
  });
  $("[style]").each((_, el) => {
    cssText += "\n" + ($(el).attr("style") ?? "");
  });

  // Google Fonts references are a strong signal for the brand typeface.
  const googleFonts: string[] = [];
  $('link[href*="fonts.googleapis.com"]').each((_, el) => {
    const href = $(el).attr("href") ?? "";
    const families = href.match(/family=([^&]+)/g) ?? [];
    for (const f of families) {
      const name = decodeURIComponent(f.replace("family=", "")).split(":")[0].replace(/\+/g, " ");
      if (name) googleFonts.push(name);
    }
  });

  const headings = new Set<string>();
  $("h1, h2").each((_, el) => {
    const t = $(el).text().trim().replace(/\s+/g, " ");
    if (t) headings.add(t);
  });

  // A bounded sample of visible text for tone/purpose inference.
  $("script, style, noscript").remove();
  const textSample = $("body").text().replace(/\s+/g, " ").trim().slice(0, 4000);

  const themeColor = meta("theme-color");
  const cssColors = extractColors(cssText);
  if (themeColor) cssColors.unshift(themeColor);

  return {
    url,
    title,
    metaDescription: meta("description"),
    ogTitle: meta("og:title"),
    ogDescription: meta("og:description"),
    ogSiteName: meta("og:site_name"),
    ogImage: absolute(url, meta("og:image")),
    faviconUrl: absolute(url, faviconHref),
    themeColor,
    headings: [...headings].slice(0, 12),
    cssColors: cssColors.slice(0, 40),
    fontFamilies: [...new Set([...googleFonts, ...extractFonts(cssText)])].slice(0, 12),
    textSample,
  };
}
