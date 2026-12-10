# Zemir Popovac — Official Author Website

Bilingual (**Norwegian Bokmål** & **English**) static website and **Nordlys & Papir** design system for Norwegian specialist clinical psychologist, author, and lecturer **Zemir Popovac**, deployed on **Cloudflare Workers Static Assets**.

## Pages & Routes

| Route | Language | Description |
| --- | --- | --- |
| `/` | Norwegian (`nb`) | Main author site: Hero, Books & Buy Links, Events, Biography, Speaking |
| `/en/` | English (`en`) | Full English edition |
| `/design-system/` | Norwegian (`nb`) | Interactive Design System documentation & live component specimens |
| `/en/design-system/` | English (`en`) | English Design System documentation & live component specimens |
| `/design-system/tokens.json` | JSON | Machine-readable W3C Design Tokens |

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
│   │   └── events.json         # Upcoming & past events / talks
│   ├── styles/                 # Vanilla CSS design system (tokens, base, layout, components)
│   └── scripts/site.js         # Progressive enhancement JS
└── wrangler.jsonc              # Cloudflare Workers Static Assets + Observability config
```

## Updating Content

- **Add or update a book**: Edit `src/data/books.json` (both `nb` and `en` fields plus `retailers` URLs).
- **Add or update an event**: Edit `src/data/events.json` (`status: "upcoming"` or `"past"`).
- **Update bio or copy**: Edit `src/data/site.json`.

Push to `main` on GitHub and Cloudflare Workers Builds will automatically build (`npm run build`) and deploy (`npx wrangler deploy`) the updated site.

## Local Development

```bash
npm install
npm run build
npm run dev
```

## Verification & Deployment

```bash
npm run cf-typegen     # Generate worker-configuration.d.ts from wrangler.jsonc
npm run typecheck      # Type-check src/worker.ts
npm run deploy:dry-run # Verify production bundle & static assets
```
