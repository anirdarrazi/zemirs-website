# Zemir Popovac — Official Author Website

Bilingual (**Norwegian Bokmål** & **English**) static website and **Nordlys & Papir** design system for Norwegian specialist clinical psychologist, author, and lecturer **Zemir Popovac**, deployed on **Cloudflare Workers Static Assets**.

## Pages & Routes

| Route | Language | Description |
| --- | --- | --- |
| `/` | Norwegian (`nb`) | Main author site: Hero, Books & Buy Links, Selected Articles, Podcast, Events, Speaking, Biography |
| `/artikler/` | Norwegian (`nb`) | Full filterable Article Archive (essays, op-eds, journal articles, and press interviews) |
| `/en/` | English (`en`) | Full English edition |
| `/en/articles/` | English (`en`) | Full English Article Archive |
| `/artikler/<id>/`, `/en/articles/<id>/` | `nb` / `en` | Mirrored articles, with credit and a link to the original |
| `/sok/` | Norwegian (`nb`) | Site search across books, articles, podcasts, events and speaking topics |
| `/en/search/` | English (`en`) | English site search |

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
│   ├── content/articles/       # Full text of mirrored articles (<id>.<lang>.md)
│   ├── markdown.mjs            # Small Markdown renderer for those texts
│   ├── styles/                 # Vanilla CSS design system (tokens, base, layout, components)
│   └── scripts/site.js         # Progressive enhancement JS
└── wrangler.jsonc              # Cloudflare Workers Static Assets + Observability config
```

## Updating Content

- **Add a new article (e.g. shared on LinkedIn)**: Prepend an entry to `src/data/articles.json` with `category: "authored"` (for Zemir's own essays/op-eds/articles) or `"interview"`, `publication`, `url`, and `nb` / `en` metadata. Set `"featured": true` to also surface it in the homepage preview. Podcast episodes go in the same file with `typeLabel: "Podkast"` / `"Podcast"`; they appear automatically in the homepage Podcast section (and in the archive).
- **Republish (mirror) an article on this site**: see [Mirrored articles](#mirrored-articles). Only with the rights holder's permission.
- **Add or update a book**: Edit `src/data/books.json` (both `nb` and `en` fields plus `retailers` URLs).
- **Add or update an event**: Edit `src/data/events.json` (`status: "upcoming"` or `"past"`).
- **Update bio or copy**: Edit `src/data/site.json`.

New content shows up in the site search automatically: the build inlines a search index in `/sok/` and `/en/search/`. Long lists are paginated in the browser (article archive 10 per page, podcast and events 6, search results 10); change `PAGE_SIZE` in `src/build.mjs` to adjust.

Push to `main` on GitHub and GitHub Actions will automatically build (`npm run build`), type-check, and deploy (`npx wrangler deploy`) the updated site to `https://zemirpopovac.com/`.

## Mirrored Articles

Articles can be republished in full on this site, always with author, publication and a link to the original. An article is mirrored when its entry in `articles.json` has a `mirror` object:

```json
"mirror": {
  "authors": ["Name of the actual author"],
  "originalLang": "nb",
  "permission": "publisher"
}
```

- `permission`: `"author"` for Zemir's own texts, `"publisher"` when the publisher has agreed. **Never add `mirror` without a confirmed permission for that article.** The scheduled content sync must not add it; new articles link out until the owner confirms.
- The text goes in `src/content/articles/<id>.<originalLang>.md`, word for word as published. Leave out photos: they usually have separate rights. A first paragraph in bold is shown as the standfirst.
- Optional: `originalTitle` (required if the original is neither Norwegian nor English), `authorType: "Organization"`, and `via` (`name`, `url`) if the text was taken from somewhere other than `url`.
- **Translations**: add `<id>.en.md` (or `.nb.md`). Without one, the page shows the original text and says so. Every translation automatically gets an AI translation disclaimer above and below the text (`aiTranslation` in `site.json`); English editions released by the publisher (`urlEn`) do not. Translations must be approved by the owner before they are merged.
- **Search engines**: original-language copies set their canonical link to the publisher's page. Translations are canonical here and listed in the sitemap. If the entry has `urlEn`, the English text counts as the publisher's own edition.
- **Remove a mirror**: delete the `mirror` object and the text files. The article then links straight to the publisher again.

## Contact Form

The "Send en melding" form in the Speaking section posts to `/api/contact` in `src/worker.ts`, which:

1. Checks the Turnstile token with Cloudflare Siteverify (action `contact`, hostname in `TURNSTILE_HOSTNAMES`), failing closed.
2. Validates the fields and emails the message to `CONTACT_TO` through the `EMAIL` (`send_email`) binding, with the visitor as Reply-To. The binding is locked to that single destination address.

Configuration:

- **Turnstile site key** (public): `contactForm.turnstileSiteKey` in `src/data/site.json`.
- **Turnstile secret**: Worker secret `TURNSTILE_SECRET` (`npx wrangler secret put TURNSTILE_SECRET`). Never commit it.
- **Addresses and hostnames**: `vars` and `send_email` in `wrangler.jsonc`. Email Sending is enabled for `zemirpopovac.com` on the Cloudflare account.
- **Local development**: create a git-ignored `.dev.vars` with Cloudflare's test secret so the form works on `localhost` (`wrangler dev` only simulates sending and logs the email):

  ```text
  TURNSTILE_SECRET=1x0000000000000000000000000000000AA
  TURNSTILE_HOSTNAMES=example.com,localhost
  TURNSTILE_ALLOW_TEST_KEYS=true
  ```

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
