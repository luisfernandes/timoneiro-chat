/**
 * Domain types for the brand-extraction pipeline.
 *
 * The pipeline has two stages:
 *   1. scrape  -> RawSiteData   (deterministic DOM/CSS/meta extraction)
 *   2. analyze -> BrandProfile  (Claude interprets the raw signals)
 */

/** A coherent, accessible color palette for the chat UI. */
export interface BrandColors {
  /** Primary brand color — buttons, links, key accents. */
  primary: string;
  /** Secondary/supporting color. */
  secondary: string;
  /** Page background. */
  background: string;
  /** Card / surface background (slightly offset from `background`). */
  surface: string;
  /** Primary text color (must contrast with `background`). */
  text: string;
  /** Muted/secondary text color. */
  muted: string;
}

export interface BrandFonts {
  /** Font family stack for headings. */
  heading: string;
  /** Font family stack for body copy. */
  body: string;
}

/** The structured fields Claude produces from the scraped signals. */
export interface BrandAnalysis {
  brandName: string;
  /** Short slogan / motto, if the brand has one. */
  tagline: string;
  /** One- or two-sentence description of what the brand does. */
  description: string;
  colors: BrandColors;
  fonts: BrandFonts;
  /** Friendly first message the chat shows the visitor. */
  welcomeMessage: string;
  /** Short prompt placeholder for the chat textbox. */
  inputPlaceholder: string;
  /** A few words describing the look & feel / tone (e.g. "playful, minimal"). */
  lookAndFeel: string;
  /** Which scraped image (if any) to use as the logo. */
  logoUrl: string | null;
}

/** A persisted brand profile — analysis plus provenance and assets. */
export interface BrandProfile extends BrandAnalysis {
  id: string;
  sourceUrl: string;
  faviconUrl: string | null;
  createdAt: string;
}

/** Deterministic signals scraped from a customer site. */
export interface RawSiteData {
  url: string;
  title: string;
  metaDescription?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogSiteName?: string;
  ogImage?: string;
  faviconUrl?: string;
  themeColor?: string;
  /** Visible headings (h1/h2), de-duplicated and trimmed. */
  headings: string[];
  /** Candidate colors sampled from inline styles, <style> blocks, and meta. */
  cssColors: string[];
  /** Font families referenced in CSS or Google Fonts links. */
  fontFamilies: string[];
  /** A sample of visible body text, used to infer tone and purpose. */
  textSample: string;
}
