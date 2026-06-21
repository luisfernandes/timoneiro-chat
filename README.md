# Timoneiro Chat

Generate personalized, **white-label chat interfaces from any customer's website URL**.

Paste a URL → Timoneiro scrapes the site for branding (name, logo, motto, colors, fonts,
voice), uses Claude to turn those signals into a structured **brand profile**, and instantly
renders a themed chat page that feels native to that brand — centered welcome message,
on-brand textbox, and an assistant that talks in the brand's voice.

## How it works

```
URL ──► scrape (Cheerio) ──► analyze (Claude, structured output) ──► brand profile ──► themed chat
        DOM / CSS / meta       colors · fonts · logo · tone           (persisted JSON)   /chat/[id]
```

1. **Scrape** — `src/lib/brand/scrape.ts` parses HTML, inline/`<style>` CSS, meta tags, favicons,
   and Google Fonts links into deterministic `RawSiteData`. No JavaScript execution, no headless browser.
2. **Analyze** — `src/lib/brand/analyze.ts` sends those signals to Claude (`claude-opus-4-8`) and
   gets back a validated `BrandProfile` via structured outputs (a Zod schema): an accessible color
   palette, font stacks, a welcome message, an input placeholder, look & feel, and the best logo.
3. **Chat** — `/chat/[id]` applies the profile as scoped CSS variables and runs a streaming chat
   whose system prompt puts the assistant in the brand's voice.

## Tech stack

- **Next.js 15** (App Router), **React 19**, **TypeScript** (strict)
- **Anthropic SDK** — structured-output analysis + streaming chat
- **Cheerio** — lightweight scraping
- **Zod** — LLM output schema/validation
- Build & dev run on **Turbopack**

## Quick start

Prerequisites: **Node 20+** and an **Anthropic API key** (https://console.anthropic.com/).

```bash
make install        # install dependencies
make env            # create .env from .env.example
# edit .env and set ANTHROPIC_API_KEY=sk-ant-...
make dev            # http://localhost:3000
```

Then open http://localhost:3000, paste a site URL (try `stripe.com` or `notion.so`), and you'll be
redirected to a branded chat at `/chat/<id>`.

> Without `make`: `npm install`, copy `.env.example` to `.env`, then `npm run dev`.

## Commands

Run `make help` for the full list.

| Command          | Description                                    |
| ---------------- | ---------------------------------------------- |
| `make dev`       | Start the dev server                           |
| `make build`     | Production build                               |
| `make start`     | Run the production server (after `make build`) |
| `make check`     | Lint + type-check + format check               |
| `make lint`      | ESLint                                         |
| `make typecheck` | TypeScript (`tsc --noEmit`)                    |
| `make format`    | Format with Prettier                           |
| `make clean`     | Remove build artifacts and caches              |

## Configuration

Set in `.env` (see `.env.example`):

| Variable            | Required | Default           | Description                         |
| ------------------- | -------- | ----------------- | ----------------------------------- |
| `ANTHROPIC_API_KEY` | yes      | —                 | Anthropic API key                   |
| `ANTHROPIC_MODEL`   | no       | `claude-opus-4-8` | Model for analysis and chat         |
| `SCRAPE_MAX_BYTES`  | no       | `2000000`         | Max bytes read from a customer site |

## API

| Endpoint       | Method | Body                               | Result                          |
| -------------- | ------ | ---------------------------------- | ------------------------------- |
| `/api/extract` | POST   | `{ "url": "example.com" }`         | `BrandProfile` JSON (201)       |
| `/api/chat`    | POST   | `{ "brandId", "messages": [...] }` | Streamed assistant reply (text) |

```bash
curl -s localhost:3000/api/extract -H 'content-type: application/json' \
  -d '{"url":"stripe.com"}'
```

## Project layout

See [`CLAUDE.md`](CLAUDE.md) for a full architecture map and contributor conventions.

```
src/
  app/            landing page, API routes, themed chat page
  lib/
    brand/        scrape → analyze → extract pipeline + types + theme
    anthropic.ts  Anthropic client
    store.ts      brand-profile persistence (.data/brands/*.json)
```

## Notes & limitations (MVP)

- Brand profiles persist as JSON under `.data/` (gitignored). Swap `src/lib/store.ts` for a real
  database to scale; the route handlers won't change.
- Scraping is static HTML only — fully client-rendered sites yield thinner signals (the analyzer
  degrades gracefully).
- `next dev`/`next build` use Turbopack to avoid a webpack minifier bug on Node 23.
