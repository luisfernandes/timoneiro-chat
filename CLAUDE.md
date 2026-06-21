# CLAUDE.md

Guidance for Claude Code (and humans) working in this repository.

## What this project is

**Timoneiro Chat** generates personalized, white-label chat interfaces from a customer's
website URL. Given a URL, it:

1. **Scrapes** the site for branding signals (brand name, logo, motto, colors, fonts, copy).
2. **Analyzes** those signals with Claude to produce a structured **brand profile**.
3. **Renders** a themed chat page — centered welcome + textbox — styled to match the brand,
   with an assistant that speaks in the brand's voice.

## Tech stack

- **Next.js 15** (App Router) + **React 19** + **TypeScript** (strict).
- **Anthropic SDK** (`@anthropic-ai/sdk`) — brand analysis via structured outputs, chat via streaming.
- **Cheerio** — HTML/CSS/meta scraping (no headless browser; no JS execution).
- **Zod** (`zod/v4`) — schema for structured LLM output.
- **Build/dev use Turbopack** (`next build --turbopack`) — the webpack path hits a minifier bug
  on Node 23, so do not remove the `--turbopack` flags from `package.json`.

## Commands

Use the Makefile (`make help` lists everything). Common ones:

| Command          | What it does                                            |
| ---------------- | ------------------------------------------------------- |
| `make install`   | Install dependencies                                    |
| `make env`       | Create `.env` from `.env.example`                       |
| `make dev`       | Dev server at http://localhost:3000                     |
| `make build`     | Production build                                        |
| `make check`     | Lint + typecheck + format check (run before committing) |
| `make lint`      | ESLint                                                  |
| `make typecheck` | `tsc --noEmit`                                          |
| `make format`    | Prettier write                                          |

## Environment

Requires `ANTHROPIC_API_KEY` (see `.env.example`). Optional: `ANTHROPIC_MODEL`
(default `claude-opus-4-8`), `SCRAPE_MAX_BYTES`.

## Architecture & where things live

```
src/
  app/
    page.tsx                 Landing page — URL input -> POST /api/extract -> /chat/[id]
    api/
      extract/route.ts       POST { url } -> scrape + analyze + persist -> BrandProfile
      chat/route.ts          POST { brandId, messages } -> streamed assistant reply
    chat/[id]/
      page.tsx               Server component — loads profile, renders themed chat
      ChatClient.tsx         Client component — conversation UI + streaming reader
  lib/
    anthropic.ts             Singleton Anthropic client + MODEL constant
    store.ts                 File-based brand-profile persistence (.data/brands/*.json)
    brand/
      types.ts               RawSiteData, BrandAnalysis, BrandProfile
      scrape.ts              Stage 1: deterministic DOM/CSS/meta extraction (Cheerio)
      analyze.ts             Stage 2: Claude structured-output analysis (zod schema)
      extract.ts             Orchestrates scrape -> analyze -> persist
      theme.ts               Maps a BrandProfile to CSS custom properties
```

The pipeline is intentionally two-stage: **deterministic scrape** then **LLM interpretation**.
Keep them separate — `scrape.ts` must not call the LLM, and `analyze.ts` must not fetch the web.

## Conventions

- **Server-only code** (`lib/store.ts`, `lib/brand/*`, route handlers) uses Node APIs and must not
  be imported into `"use client"` components — only `types.ts` and `theme.ts` are client-safe.
- Routes that touch the filesystem or the SDK set `export const runtime = "nodejs"`.
- Theming is done with **CSS custom properties** set on a wrapper element (`brandToCssVars`), not
  global CSS rewrites — this keeps each brand's theme scoped.
- Import the LLM output schema from **`zod/v4`** (not `zod`) so its types match the SDK's zod helper.

## Working with the Anthropic API

- Default model is `claude-opus-4-8`; override with `ANTHROPIC_MODEL`.
- Brand analysis uses `client.messages.parse(...)` with `output_config.format = zodOutputFormat(schema)`
  and adaptive thinking.
- Chat uses `client.messages.stream(...)` and forwards `text` deltas to the client as a plain text stream.

## Persistence

Brand profiles are JSON files under `.data/brands/` (gitignored). `lib/store.ts` is the only module
that touches storage — swap it for a real database without changing the routes.

## Definition of done for a change

Run `make check` and `make build` before committing. Both must pass.
