# Zemir Popovac — Official Author Website

Bilingual (**Norwegian Bokmål** & **English**) static website and **Nordlys & Papir** design system for Norwegian specialist clinical psychologist, author, and lecturer **Zemir Popovac**, deployed on **Cloudflare Workers Static Assets**.

## Pages & Routes

| Route | Language | Description |
| --- | --- | --- |
| `/` | Norwegian (`nb`) | Main author site: Hero, Books & Buy Links, Selected Articles, Podcast, Events, Speaking, Biography |
| `/artikler/` | Norwegian (`nb`) | Full filterable Article Archive (essays, op-eds, journal articles, and press interviews) |
| `/en/` | English (`en`) | Full English edition |
| `/en/articles/` | English (`en`) | Full English Article Archive |

Design system tokens and guidelines are kept internally in [`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md) and [`design-system/tokens.json`](./design-system/tokens.json) and are not published as public routes.

## Project Structure

```text
├── design-system/tokens.json   # Design token source of truth
├── DESIGN_SYSTEM.md            # Design system specification
├── public/                     # Static favicon, robots.txt, _headers, images
├── src/
│   ├── build.mjs               # Zero-dependency static site generator -> dist/
│   ├── worker.ts               # Cloudflare Worker (redirects, security headers, logs)
│   ├── data/
│   │   ├── site.json           # Bilingual UI copy, bio, credentials, speaking topics
│   │   ├── books.json          # Published books & bookstore purchase links
│   │   ├── articles.json       # Collected essays, op-eds, journal articles & interviews
│   │   └── events.json         # Upcoming & past events / talks
│   ├── styles/                 # Vanilla CSS design system (tokens, base, layout, components)
│   └── scripts/site.js         # Progressive enhancement JS
└── wrangler.jsonc              # Cloudflare Workers Static Assets + Observability config
```

## Updating Content

- **Add a new article (e.g. shared on LinkedIn)**: Prepend an entry to `src/data/articles.json` with `category: "authored"` (for Zemir's own essays/op-eds/articles) or `"interview"`, `publication`, `url`, and `nb` / `en` metadata. Set `"featured": true` to also surface it in the homepage preview. Podcast episodes go in the same file with `typeLabel: "Podkast"` / `"Podcast"`; they appear automatically in the homepage Podcast section (and in the archive).
- **Add or update a book**: Edit `src/data/books.json` (both `nb` and `en` fields plus `retailers` URLs).
- **Add or update an event**: Edit `src/data/events.json` (`status: "upcoming"` or `"past"`).
- **Update bio or copy**: Edit `src/data/site.json`.

Push to `main` on GitHub and GitHub Actions will automatically build (`npm run build`), type-check, and deploy (`npx wrangler deploy`) the updated site to `https://zemirpopovac.com/`.

## Local Development

```bash
npm install
npm run build
npm run dev
```

## Verification & Deployment

```bash
npm run rollover-events # Automatically transition past events from upcoming -> past
npm run validate        # Schema, duplicate, date-order, and asset validation
npm run cf-typegen      # Generate worker-configuration.d.ts from wrangler.jsonc
npm run typecheck       # Type-check src/worker.ts
npm run deploy:dry-run  # Validate, build, and verify production bundle
```

## Automated Cloud Content Sync

A scheduled cloud automation runs every second day (`08:00 Europe/Stockholm`) to search for newly published public information about Zemir Popovac — new books, bookstore links, articles/essays/interviews, and public events — rolls over expired upcoming events, validates all data (`npm run validate`), and pushes verified bilingual (`nb`/`en`) updates to `main`, which GitHub Actions automatically deploys to Cloudflare Workers (`https://zemirpopovac.com/`).
