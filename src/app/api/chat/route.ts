import { getAnthropic, MODEL } from "@/lib/anthropic";
import { getBrandProfile } from "@/lib/store";
import type { BrandProfile } from "@/lib/brand/types";

export const runtime = "nodejs";
export const maxDuration = 60;

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

/** Build a system prompt that puts the assistant in the customer's brand voice. */
function systemPromptFor(brand: BrandProfile): string {
  return [
    `You are the AI assistant for ${brand.brandName}, embedded in their website chat.`,
    brand.description && `About ${brand.brandName}: ${brand.description}`,
    brand.tagline && `Brand motto: "${brand.tagline}".`,
    `Tone and personality: ${brand.lookAndFeel}. Stay on-brand, helpful, and concise.`,
    `You represent ${brand.brandName}. Do not claim to be a generic AI or mention other companies.`,
    `If you don't know something specific about ${brand.brandName}, say so honestly and offer to help another way.`,
  ]
    .filter(Boolean)
    .join("\n");
}

/**
 * POST /api/chat
 * Body: { brandId: string, messages: ChatMessage[] }
 * Streams the assistant reply back as a plain UTF-8 text stream.
 */
export async function POST(request: Request) {
  let body: { brandId?: string; messages?: ChatMessage[] };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { brandId, messages } = body;
  if (!brandId || !Array.isArray(messages) || messages.length === 0) {
    return Response.json(
      { error: "'brandId' and a non-empty 'messages' array are required." },
      {
        status: 400,
      },
    );
  }

  const brand = await getBrandProfile(brandId);
  if (!brand) {
    return Response.json({ error: "Unknown brand." }, { status: 404 });
  }

  let client;
  try {
    client = getAnthropic();
  } catch (err) {
    return Response.json({ error: (err as Error).message }, { status: 500 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        const llmStream = client.messages.stream({
          model: MODEL,
          max_tokens: 1024,
          system: systemPromptFor(brand),
          messages: messages.map((m) => ({ role: m.role, content: m.content })),
        });

        llmStream.on("text", (delta) => controller.enqueue(encoder.encode(delta)));
        await llmStream.finalMessage();
        controller.close();
      } catch (err) {
        console.error("chat stream failed:", err);
        controller.error(err);
      }
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}
