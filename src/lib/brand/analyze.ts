// Import from zod/v4 so the schema's types match the SDK's zod helper.
import { z } from "zod/v4";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { getAnthropic, MODEL } from "@/lib/anthropic";
import type { BrandAnalysis, RawSiteData } from "./types";

/**
 * Zod schema mirroring `BrandAnalysis`. Used both to constrain Claude's output
 * (via structured outputs) and to validate the parsed result.
 */
const BrandAnalysisSchema = z.object({
  brandName: z.string().describe("The brand or company name."),
  tagline: z.string().describe("A short slogan or motto. Empty string if none is evident."),
  description: z.string().describe("One or two sentences describing what the brand does."),
  colors: z
    .object({
      primary: z.string().describe("Primary brand color as a hex value, e.g. #1A73E8."),
      secondary: z.string().describe("Secondary color as a hex value."),
      background: z.string().describe("Page background as a hex value."),
      surface: z.string().describe("Card/surface background, slightly offset from background."),
      text: z.string().describe("Primary text color; must contrast with background."),
      muted: z.string().describe("Muted/secondary text color."),
    })
    .describe("A coherent, accessible palette. Prefer scraped colors; refine for contrast."),
  fonts: z.object({
    heading: z.string().describe("CSS font-family stack for headings, with safe fallbacks."),
    body: z.string().describe("CSS font-family stack for body text, with safe fallbacks."),
  }),
  welcomeMessage: z
    .string()
    .describe("A warm 1-2 sentence greeting the chat shows visitors, in the brand's voice."),
  inputPlaceholder: z
    .string()
    .describe("Short placeholder for the chat input, e.g. 'Ask us anything…'"),
  lookAndFeel: z.string().describe("A few words capturing the tone, e.g. 'sleek, professional'."),
  logoUrl: z
    .string()
    .nullable()
    .describe("The best logo image URL from the candidates, or null if none fits."),
});

const SYSTEM_PROMPT = `You are a brand designer. Given raw signals scraped from a company's website,
produce a structured brand profile for a white-label chat interface that should feel native to that brand.

Guidelines:
- Choose a palette that is coherent and accessible (WCAG AA text contrast). Start from the scraped colors,
  but discard junk values (pure #000/#fff only when appropriate) and ensure text contrasts with background.
- Pick font stacks that match the brand's typography. Always append safe fallbacks
  (e.g. "Poppins, system-ui, sans-serif").
- Write the welcome message and placeholder in the brand's voice — match the tone you infer from the copy.
- For logoUrl, choose from the provided candidate image URLs only; use null if none is a real logo.
- Keep tagline empty ("") if the site has no clear motto. Never invent facts about the company.`;

/** Run the LLM analysis stage over scraped signals to produce a brand profile. */
export async function analyzeBrand(raw: RawSiteData): Promise<BrandAnalysis> {
  const client = getAnthropic();

  const userContent = [
    `Source URL: ${raw.url}`,
    `Title: ${raw.title}`,
    raw.ogSiteName && `Site name: ${raw.ogSiteName}`,
    raw.metaDescription && `Meta description: ${raw.metaDescription}`,
    raw.ogDescription && `OG description: ${raw.ogDescription}`,
    `Theme color: ${raw.themeColor ?? "(none)"}`,
    `Candidate colors: ${raw.cssColors.join(", ") || "(none)"}`,
    `Font families: ${raw.fontFamilies.join(", ") || "(none)"}`,
    `Headings: ${raw.headings.join(" | ") || "(none)"}`,
    `Candidate logo/image URLs: ${[raw.ogImage, raw.faviconUrl].filter(Boolean).join(", ") || "(none)"}`,
    "",
    `Visible text sample:\n${raw.textSample || "(none)"}`,
  ]
    .filter(Boolean)
    .join("\n");

  const response = await client.messages.parse({
    model: MODEL,
    max_tokens: 4000,
    thinking: { type: "adaptive" },
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: userContent }],
    output_config: { format: zodOutputFormat(BrandAnalysisSchema) },
  });

  if (!response.parsed_output) {
    throw new Error("Brand analysis did not return structured output.");
  }
  return response.parsed_output;
}
