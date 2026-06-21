import Anthropic from "@anthropic-ai/sdk";

/** Default model for both brand analysis and the chat assistant. */
export const MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-4-8";

let client: Anthropic | null = null;

/**
 * Lazily construct a singleton Anthropic client.
 *
 * Throws a clear error if the API key is missing so route handlers can return a
 * helpful 500 rather than a cryptic SDK failure.
 */
export function getAnthropic(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("ANTHROPIC_API_KEY is not set. Copy .env.example to .env and add your key.");
  }
  if (!client) {
    client = new Anthropic();
  }
  return client;
}
