# Nordlys & Papir

The website pairs Zemir Popovac’s black-and-white portrait and book covers with the cobalt blue (`#2856a3`) of *Barn som utøver vold*. Keep the text, portrait and section surfaces separate so each can adapt to narrow screens and assistive technology.

## Foundations

The values in [tokens.json](design-system/tokens.json) correspond to the [CSS custom properties](src/styles/tokens.css). Update both when changing a shared value.

| Role | CSS token | Use |
| --- | --- | --- |
| Paper | `--color-paper` | Masthead, alternating sections, primary hero CTA |
| White | `--color-surface` | Books, calendar, speaking and archive |
| Mist and sand | `--color-mist`, `--color-sand` | Alternating book backgrounds |
| Ink | `--color-ink` | Headings, primary controls, quote and inquiry backgrounds |
| Secondary and muted ink | `--color-ink-secondary`, `--color-ink-muted` | Body text and metadata |
| Blue | `--color-blue` | Subtitles, links, year headings and button hover; same cobalt as cover blue (`#2856a3`) |
| Cover blue | `--color-cover-blue` | Opening spread, archive header and 404 hero background (`#2856a3`) |
| Copper | `--color-copper` | Section indicators, event status and keyboard focus on light backgrounds |

[Local fonts](public/fonts) include Latin characters for both Norwegian Bokmål and English. Newsreader provides display and italic faces. Plus Jakarta Sans handles prose, navigation and controls. The WOFF2 files come from Fontsource variable packages version 5.3.1 and include both SIL Open Font Licenses.

## Layout

- The main container is at most 76rem wide. The spacing scale uses 4px increments at the default font size.
- Above 1100px, books sit side by side. Each uses a native disclosure for all retailers, page count and ISBN. Below 601px, the cover moves above the description.
- At 760px and below, the portrait sits below the introduction, navigation collapses and article and event metadata move above the title. Keep language controls visible.
- Article titles are the single link for their entire row. Keep interactive elements outside that link’s expanded hit area.
- On the homepage, language links follow the active section. Archive links switch between the two archives.

## Interaction and accessibility

- Preserve the skip link, focus indicators, semantic headings, visible labels and reduced-motion behavior.
- When upcoming events exist, the enhanced calendar lists the next event first. Older appearances remain in the past and all views. Keep the source JSON newest first.
- Archive search combines with category selection. Reset restores all years and returns focus to search.
- Long lists (article archive, podcast, events, search results) are paginated. Pagination applies after filters and search, resets to page 1 when they change, and moves focus to the top of the list on page change. Year headings show only for years on the current page.
- Site search lives at `/sok/` and `/en/search/`, reached from the search icon in the masthead. Every query word must match; title matches rank first, then newest. The query is kept in the URL and when switching language.
- Without JavaScript, the links, navigation and book disclosures still work. Show all articles and events (no pagination) and hide filtering controls. Search requires JavaScript and says so.
