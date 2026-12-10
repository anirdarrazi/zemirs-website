# Nordlys & Papir — Design System

The internal visual and component design system for **Zemir Popovac** (`zemirs-website`).

Machine-readable tokens live in [`design-system/tokens.json`](./design-system/tokens.json) and CSS custom properties in [`src/styles/tokens.css`](./src/styles/tokens.css). The design system is maintained in the repository for design/development consistency and is not exposed publicly on the website.

## 1. Brand & Editorial Direction

Zemir Popovac is a Norwegian specialist clinical psychologist, author, and lecturer recognized with the 2026 Åse Gruda Skard Prize for public communication of psychological knowledge. The design system balances two qualities:

- **Nordic literary warmth** — inspired by Norwegian literary houses (*Litteraturhuset*) and academic/editorial publishing (*Fagbokforlaget*).
- **Clinical clarity & restraint** — calm visual hierarchy, WCAG AAA text contrast, generous whitespace, and zero visual gimmicks.

## 2. Color Tokens

Defined in [`design-system/tokens.json`](./design-system/tokens.json) and exposed via CSS custom properties in [`src/styles/tokens.css`](./src/styles/tokens.css).

| Role | CSS Variable | Hex | Usage |
| --- | --- | --- | --- |
| Paper Canvas | `--color-paper` | `#F8F6F1` | Primary page canvas (warm unbleached Nordic rag paper) |
| Surface Elevated | `--color-surface` | `#FFFFFF` | Cards, sticky navigation bar, interactive controls |
| Surface Warm | `--color-surface-warm` | `#EFECE4` | Alternating editorial section bands |
| Fjord Deep | `--color-fjord-deep` | `#13232A` | Pull quotes, contact panel, footer |
| Ink Primary | `--color-ink` | `#182024` | Headings and primary copy (15.3:1 on Paper) |
| Ink Secondary | `--color-ink-secondary` | `#434E54` | Body prose and leads (7.9:1 on Paper) |
| Ink Muted | `--color-ink-muted` | `#636E74` | ISBNs, dates, metadata (4.8:1 on Paper) |
| Brand Fjord | `--color-fjord` | `#1F4351` | Primary CTAs, links, authoritative anchors |
| Accent Terracotta | `--color-terracotta` | `#A64A2B` | Award notes, eyebrows, featured badges, focus rings |
| Semantic Sage | `--color-sage` | `#3F5E52` | Upcoming event status indicators |

## 3. Typography

All font families include full Norwegian glyph coverage (`Æ`, `Ø`, `Å`, `æ`, `ø`, `å`):

- **Editorial Serif (`--font-serif`)**: `Newsreader` — Display, H1–H3, pull quotes, and tactile book jackets.
- **UI & Prose Sans (`--font-sans`)**: `Plus Jakarta Sans` — Body copy (`1rem`, `1.68` line-height), navigation, controls, and retailer links.
- **Catalog Monospace (`--font-mono`)**: `IBM Plex Mono` — ISBNs, publication metadata, and token labels.

## 4. Spatial Rhythm & Radii

- **Spacing scale**: 4px base grid (`--space-1` = `0.25rem` up to `--space-24` = `6rem`).
- **Containers**: `--container-max: 74rem` (editorial grid) and `--container-narrow: 52rem` (focused reading).
- **Radii**: `--radius-sm: 4px`, `--radius-md: 8px`, `--radius-lg: 14px`, `--radius-pill: 999px`.

## 5. Core Components

All component primitives live in [`src/styles/components.css`](./src/styles/components.css):

- **Header & Bilingual Switcher (`.site-header`, `.lang-switch`)**: Sticky translucent paper bar with `NO` / `EN` route switcher preserving context across home and design system pages.
- **Tactile Book Jacket & Book Card (`.book-jacket`, `.book-card`)**: Physical book presentation with subtle spine crease, fine-art plate, ISBN metadata bar, theme chips, verified bookstore action buttons (`.retailer-link`), and accessible `<details>` disclosure.
- **Event Row & Filter Bar (`.event-row`, `.filter-bar`)**: Scannable chronology with `All` / `Upcoming` / `Past` filtering, sage accent indicator for upcoming appearances, and external registration links.
- **Editorial Pull Quote (`.quote-card`)**: Deep fjord slate block with Newsreader italic typography and source attribution.
- **Credentials Index (`.credentials-card`)**: Clean horizontal hairline rows for clinical, academic, and advisory roles.

## 6. Accessibility & Motion

- Skip link (`.skip-link`) and semantic HTML5 landmarks (`<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<aside>`, `<footer>`).
- High-visibility `:focus-visible` outlines using `--color-terracotta`.
- Full `@media (prefers-reduced-motion: reduce)` support disabling animations and transitions.
