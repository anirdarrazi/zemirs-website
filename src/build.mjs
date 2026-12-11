import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const SITE_ORIGIN = 'https://zemirpopovac.com';

const site = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/site.json'), 'utf8'));
const books = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/books.json'), 'utf8'));
const events = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/events.json'), 'utf8'));

function assetHash(relativeSrcPath) {
  const buf = fs.readFileSync(path.join(__dirname, relativeSrcPath));
  return crypto.createHash('sha256').update(buf).digest('hex').slice(0, 8);
}

const cssVer = {
  tokens: assetHash('styles/tokens.css'),
  base: assetHash('styles/base.css'),
  layout: assetHash('styles/layout.css'),
  components: assetHash('styles/components.css'),
};
const jsVer = assetHash('scripts/site.js');

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function copyRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

function writeHtml(relativePath, content) {
  const fullPath = path.join(distDir, relativePath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, 'utf8');
}

function externalArrowSvg() {
  return `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4.5 11.5L11.5 4.5M11.5 4.5H6M11.5 4.5V10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

function renderHeader(lang) {
  const t = site[lang];
  const homeHref = lang === 'nb' ? '/' : '/en/';
  const booksHref = `${homeHref}#${lang === 'nb' ? 'boker' : 'books'}`;
  const eventsHref = `${homeHref}#${lang === 'nb' ? 'arrangementer' : 'events'}`;
  const aboutHref = `${homeHref}#${lang === 'nb' ? 'om' : 'about'}`;
  const speakingHref = `${homeHref}#${lang === 'nb' ? 'foredrag' : 'speaking'}`;

  return `
  <header class="site-header" id="top">
    <div class="container site-header__inner">
      <a class="brand-mark" href="${homeHref}" id="brand-home-link">
        <span class="brand-mark__name">Zemir Popovac</span>
      </a>

      <button
        type="button"
        class="nav-toggle"
        id="nav-toggle"
        aria-expanded="false"
        aria-controls="site-nav"
        aria-label="${escapeHtml(t.nav.menuLabel)}"
      >
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M3 5.5H17M3 10H17M3 14.5H17" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
        </svg>
      </button>

      <nav class="site-nav" id="site-nav" aria-label="${lang === 'nb' ? 'Hovednavigasjon' : 'Primary navigation'}">
        <ul class="site-nav__links">
          <li><a class="site-nav__link" href="${booksHref}">${escapeHtml(t.nav.books)}</a></li>
          <li><a class="site-nav__link" href="${eventsHref}">${escapeHtml(t.nav.events)}</a></li>
          <li><a class="site-nav__link" href="${aboutHref}">${escapeHtml(t.nav.about)}</a></li>
          <li><a class="site-nav__link" href="${speakingHref}">${escapeHtml(t.nav.speaking)}</a></li>
        </ul>

        <div class="lang-switch" role="group" aria-label="${lang === 'nb' ? 'Velg språk' : 'Choose language'}">
          <a class="lang-switch__option" id="lang-switch-nb" href="/" hreflang="nb" ${lang === 'nb' ? 'aria-current="true"' : ''}>NO</a>
          <a class="lang-switch__option" id="lang-switch-en" href="/en/" hreflang="en" ${lang === 'en' ? 'aria-current="true"' : ''}>EN</a>
        </div>
      </nav>
    </div>
  </header>`;
}

function renderFooter(lang) {
  const t = site[lang];
  const homeHref = lang === 'nb' ? '/' : '/en/';
  const booksHref = `${homeHref}#${lang === 'nb' ? 'boker' : 'books'}`;
  const eventsHref = `${homeHref}#${lang === 'nb' ? 'arrangementer' : 'events'}`;
  const aboutHref = `${homeHref}#${lang === 'nb' ? 'om' : 'about'}`;
  const speakingHref = `${homeHref}#${lang === 'nb' ? 'foredrag' : 'speaking'}`;

  return `
  <footer class="site-footer">
    <div class="container footer-minimal">
      <div class="footer-minimal__left">
        <span class="brand-mark__name" style="color: var(--color-ink-on-dark); font-size: 1.15rem;">Zemir Popovac</span>
        <span class="footer-minimal__copy">${escapeHtml(t.footer.copyright)}</span>
      </div>

      <ul class="footer-minimal__links">
        <li><a href="${booksHref}">${escapeHtml(t.nav.books)}</a></li>
        <li><a href="${eventsHref}">${escapeHtml(t.nav.events)}</a></li>
        <li><a href="${aboutHref}">${escapeHtml(t.nav.about)}</a></li>
        <li><a href="${speakingHref}">${escapeHtml(t.nav.speaking)}</a></li>
      </ul>

      <div class="footer-bottom__right">
        <a class="back-to-top" href="#top">${escapeHtml(t.footer.backToTop)}</a>
        <div class="lang-switch" style="background: rgba(255,255,255,0.06); border-color: var(--color-border-on-dark);">
          <a class="lang-switch__option" href="/" style="${lang === 'nb' ? '' : 'color: var(--color-ink-on-dark-muted);'}" ${lang === 'nb' ? 'aria-current="true"' : ''}>NO</a>
          <a class="lang-switch__option" href="/en/" style="${lang === 'en' ? '' : 'color: var(--color-ink-on-dark-muted);'}" ${lang === 'en' ? 'aria-current="true"' : ''}>EN</a>
        </div>
      </div>
    </div>
  </footer>`;
}

function renderDocument({ lang, title, description, canonicalPath, nbPath, enPath, jsonLd, bodyHtml }) {
  const t = site[lang];
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
  <link rel="canonical" href="${SITE_ORIGIN}${canonicalPath}" />
  <link rel="alternate" hreflang="nb" href="${SITE_ORIGIN}${nbPath}" />
  <link rel="alternate" hreflang="en" href="${SITE_ORIGIN}${enPath}" />
  <link rel="alternate" hreflang="x-default" href="${SITE_ORIGIN}${nbPath}" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${SITE_ORIGIN}${canonicalPath}" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:image" content="${SITE_ORIGIN}/images/zemir-popovac.png" />
  <meta property="og:locale" content="${lang === 'nb' ? 'nb_NO' : 'en_US'}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link
    href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
    rel="stylesheet"
  />
  <link rel="stylesheet" href="/styles/tokens.css?v=${cssVer.tokens}" />
  <link rel="stylesheet" href="/styles/base.css?v=${cssVer.base}" />
  <link rel="stylesheet" href="/styles/layout.css?v=${cssVer.layout}" />
  <link rel="stylesheet" href="/styles/components.css?v=${cssVer.components}" />
  ${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>` : ''}
</head>
<body>
  <a class="skip-link" href="#main-content">${escapeHtml(t.skipToContent)}</a>
  ${renderHeader(lang)}
  <main id="main-content">
    ${bodyHtml}
  </main>
  ${renderFooter(lang)}
  <script src="/scripts/site.js?v=${jsVer}" defer></script>
</body>
</html>
`;
}

function renderHomePage(lang) {
  const t = site[lang];
  const booksAnchor = lang === 'nb' ? 'boker' : 'books';
  const eventsAnchor = lang === 'nb' ? 'arrangementer' : 'events';
  const aboutAnchor = lang === 'nb' ? 'om' : 'about';
  const speakingAnchor = lang === 'nb' ? 'foredrag' : 'speaking';

  const upcomingCount = events.filter((e) => e.status === 'upcoming').length;
  const pastCount = events.filter((e) => e.status === 'past').length;

  const booksHtml = books
    .map((book) => {
      const b = book[lang];
      const badgeClass = book.featured ? 'badge--terracotta' : 'badge--fjord';
      const titleLine = b.translatedTitle
        ? `<h3>${escapeHtml(b.translatedTitle)}</h3><p class="mono" style="margin: 0; color: var(--color-ink-muted);">${escapeHtml(b.title)} — ${escapeHtml(b.subtitle)}</p>`
        : `<h3>${escapeHtml(b.title)}: ${escapeHtml(b.subtitle)}</h3>`;

      const retailersHtml = book.retailers
        .map(
          (r, idx) => `
          <a
            class="retailer-link ${r.primary ? 'retailer-link--primary' : ''}"
            id="buy-${book.id}-${idx}"
            href="${r.url}"
            target="_blank"
            rel="noopener noreferrer"
          >
            <span>${escapeHtml(r.name)}</span>
            ${externalArrowSvg()}
          </a>`
        )
        .join('');

      return `
      <article class="book-card" id="book-${book.id}" data-reveal>
        <div class="book-stage">
          <figure class="book-jacket">
            <img
              class="book-jacket__art"
              src="${book.artwork}"
              alt="${escapeHtml(b.artworkAlt)}"
              width="${book.artworkWidth || 491}"
              height="${book.artworkHeight || 700}"
              loading="lazy"
            />
          </figure>
        </div>

        <div class="book-content">
          <div class="book-meta-row">
            <span class="badge ${badgeClass}">${escapeHtml(b.badge)}</span>
            <span class="mono" style="color: var(--color-ink-muted);">${escapeHtml(book.publisher)} · ${book.pages} ${escapeHtml(t.booksSection.pagesSuffix)} · ${escapeHtml(book.isbn)}</span>
          </div>

          <div style="display: grid; gap: var(--space-2);">
            ${titleLine}
          </div>

          <p class="lead" style="margin: 0; font-size: 1.03125rem;">${escapeHtml(b.summary)}</p>

          <div class="book-retailers">
            <span class="book-retailers__label">${escapeHtml(t.booksSection.buyLabel)}</span>
            <div class="book-retailers__links">
              ${retailersHtml}
            </div>
          </div>
        </div>
      </article>`;
    })
    .join('');

  const eventsHtml = events
    .map((ev) => {
      const e = ev[lang];
      const isUpcoming = ev.status === 'upcoming';

      return `
      <article class="event-row ${isUpcoming ? 'event-row--upcoming' : ''}" data-event-status="${ev.status}" data-reveal>
        <div class="event-date">
          <time datetime="${ev.isoDate}" style="display: grid; gap: 0.15rem;">
            <span class="event-date__num">${escapeHtml(e.dayNum)}</span>
            <span class="event-date__month">${escapeHtml(e.monthYear)}</span>
          </time>
          <span class="event-date__city">${escapeHtml(e.city)}</span>
        </div>

        <div class="event-body">
          ${isUpcoming ? `<div class="event-body__meta"><span class="badge badge--sage">${escapeHtml(t.eventsSection.upcomingBadge)}</span></div>` : ''}
          <h3>${escapeHtml(e.title)}</h3>
          <div class="event-body__venue">${escapeHtml(e.venue)}</div>
        </div>

        <div>
          <a
            class="btn ${isUpcoming ? 'btn--primary' : 'btn--secondary'} btn--sm"
            id="event-link-${ev.id}"
            href="${ev.url}"
            target="_blank"
            rel="noopener noreferrer"
          >
            <span>${escapeHtml(e.cta)}</span>
            ${externalArrowSvg()}
          </a>
        </div>
      </article>`;
    })
    .join('');

  const aboutParagraphsHtml = t.aboutSection.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('');

  const credentialsHtml = t.aboutSection.credentials
    .map(
      (c) => `
      <li class="credentials-list__item">
        <span class="credentials-list__label">${escapeHtml(c.label)}</span>
        <span class="credentials-list__value">${escapeHtml(c.value)}</span>
      </li>`
    )
    .join('');

  const topicsHtml = t.speakingSection.topics
    .map(
      (topic) => `
      <article class="topic-card" data-reveal>
        <span class="topic-card__num">${escapeHtml(topic.num)}</span>
        <h3 class="topic-card__title">${escapeHtml(topic.title)}</h3>
        <p class="topic-card__desc">${escapeHtml(topic.desc)}</p>
      </article>`
    )
    .join('');

  const contactLinksHtml = t.speakingSection.contactLinks
    .map(
      (link, idx) => `
      <a class="contact-link" id="contact-channel-${idx}" href="${link.url}" target="_blank" rel="noopener noreferrer">
        <strong>${escapeHtml(link.title)}</strong>
        ${externalArrowSvg()}
      </a>`
    )
    .join('');

  const bodyHtml = `
    <section class="hero">
      <div class="container hero__grid">
        <div class="hero__copy">
          <div class="hero__award">${escapeHtml(t.hero.award)}</div>
          <div style="display: grid; gap: var(--space-3);">
            <h1>Zemir Popovac</h1>
            <p class="hero__subtitle">${escapeHtml(t.hero.subtitle)}</p>
          </div>
          <p class="lead">${escapeHtml(t.hero.lead)}</p>
          <div class="hero__actions">
            <a class="btn btn--primary" id="hero-cta-books" href="#${booksAnchor}">${escapeHtml(t.hero.primaryCta)}</a>
            <a class="btn btn--secondary" id="hero-cta-events" href="#${eventsAnchor}">${escapeHtml(t.hero.secondaryCta)}</a>
          </div>
        </div>

        <div class="hero__visual">
          <figure class="hero__frame" style="margin: 0;">
            <img src="/images/zemir-popovac.png" alt="${escapeHtml(t.hero.imageAlt)}" width="960" height="637" />
          </figure>
          <blockquote class="quote-card" style="margin: 0;">
            <p class="quote-card__text">${escapeHtml(t.hero.quote)}</p>
            <footer class="quote-card__source">
              <a href="${site.author.awardArticleUrl}" target="_blank" rel="noopener noreferrer">${escapeHtml(t.hero.quoteLinkLabel)}</a>
            </footer>
          </blockquote>
        </div>
      </div>
    </section>

    <section class="section" id="${booksAnchor}" aria-labelledby="heading-books">
      <div class="container">
        <div class="section-header section-header--split">
          <div style="display: grid; gap: var(--space-2);">
            <span class="eyebrow">${escapeHtml(t.booksSection.eyebrow)}</span>
            <h2 id="heading-books">${escapeHtml(t.booksSection.title)}</h2>
          </div>
          <a class="btn btn--ghost" href="${site.author.fagbokforlagetUrl}" target="_blank" rel="noopener noreferrer">
            <span>${escapeHtml(t.booksSection.allAuthorBooksLabel)}</span>
            ${externalArrowSvg()}
          </a>
        </div>

        <div class="books-stack">
          ${booksHtml}
        </div>
      </div>
    </section>

    <section class="section section--warm" id="${eventsAnchor}" aria-labelledby="heading-events">
      <div class="container">
        <div class="section-header section-header--split">
          <div style="display: grid; gap: var(--space-2);">
            <span class="eyebrow">${escapeHtml(t.eventsSection.eyebrow)}</span>
            <h2 id="heading-events">${escapeHtml(t.eventsSection.title)}</h2>
          </div>

          <div class="filter-bar" role="group" aria-label="${lang === 'nb' ? 'Filtrer arrangementer' : 'Filter events'}">
            <button type="button" class="filter-btn" id="filter-events-all" data-event-filter="all" aria-pressed="true">
              <span>${escapeHtml(t.eventsSection.filters.all)}</span>
              <span class="filter-btn__count">${events.length}</span>
            </button>
            <button type="button" class="filter-btn" id="filter-events-upcoming" data-event-filter="upcoming" aria-pressed="false">
              <span>${escapeHtml(t.eventsSection.filters.upcoming)}</span>
              <span class="filter-btn__count">${upcomingCount}</span>
            </button>
            <button type="button" class="filter-btn" id="filter-events-past" data-event-filter="past" aria-pressed="false">
              <span>${escapeHtml(t.eventsSection.filters.past)}</span>
              <span class="filter-btn__count">${pastCount}</span>
            </button>
          </div>
        </div>

        <div class="events-list" id="events-list">
          ${eventsHtml}
        </div>
        <p id="events-empty-state" hidden style="padding: var(--space-6); background: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--radius-md); margin-top: var(--space-4);">
          ${escapeHtml(t.eventsSection.emptyUpcoming)}
        </p>
      </div>
    </section>

    <section class="section" id="${aboutAnchor}" aria-labelledby="heading-about">
      <div class="container about-grid">
        <div style="display: grid; gap: var(--space-5);" data-reveal>
          <span class="eyebrow">${escapeHtml(t.aboutSection.eyebrow)}</span>
          <h2 id="heading-about">${escapeHtml(t.aboutSection.title)}</h2>
          <div class="about-prose">
            ${aboutParagraphsHtml}
          </div>
        </div>

        <aside class="credentials-card" aria-label="${lang === 'nb' ? 'Bakgrunn' : 'Background'}" data-reveal>
          <div class="award-callout">
            <span class="award-callout__eyebrow">${escapeHtml(t.aboutSection.award.label)}</span>
            <span class="award-callout__title">${escapeHtml(t.aboutSection.award.title)}</span>
            <p class="award-callout__desc">${escapeHtml(t.aboutSection.award.detail)}</p>
          </div>
          <ul class="credentials-list">
            ${credentialsHtml}
          </ul>
        </aside>
      </div>
    </section>

    <section class="section section--warm" id="${speakingAnchor}" aria-labelledby="heading-speaking">
      <div class="container">
        <div class="section-header">
          <span class="eyebrow">${escapeHtml(t.speakingSection.eyebrow)}</span>
          <h2 id="heading-speaking">${escapeHtml(t.speakingSection.title)}</h2>
        </div>

        <div class="speaking-grid">
          <div class="topics-list">
            ${topicsHtml}
          </div>

          <aside class="contact-panel" data-reveal>
            <div style="display: grid; gap: var(--space-2);">
              <h3>${escapeHtml(t.speakingSection.contactHeading)}</h3>
              <p>${escapeHtml(t.speakingSection.contactBody)}</p>
            </div>
            <div class="contact-links">
              ${contactLinksHtml}
            </div>
          </aside>
        </div>
      </div>
    </section>
  `;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        name: 'Zemir Popovac',
        jobTitle: lang === 'nb' ? 'Psykologspesialist og forfatter' : 'Clinical Psychologist and Author',
        alumniOf: { '@type': 'CollegeOrUniversity', name: 'University of Oslo' },
        award: 'Åse Gruda Skard-prisen 2026',
        sameAs: [site.author.fagbokforlagetUrl, site.author.norliAuthorUrl, site.author.arkAuthorUrl]
      },
      ...books.map((book) => ({
        '@type': 'Book',
        name: `${book.nb.title}: ${book.nb.subtitle}`,
        isbn: book.isbn,
        datePublished: book.releaseDate,
        numberOfPages: book.pages,
        inLanguage: 'nb',
        author: { '@type': 'Person', name: 'Zemir Popovac' },
        publisher: { '@type': 'Organization', name: book.publisher },
        url: book.retailers[0].url
      }))
    ]
  };

  return renderDocument({
    lang,
    title: t.siteTitle,
    description: t.siteDescription,
    canonicalPath: lang === 'nb' ? '/' : '/en/',
    nbPath: '/',
    enPath: '/en/',
    jsonLd,
    bodyHtml
  });
}

function renderNotFoundPage() {
  return renderDocument({
    lang: 'nb',
    title: '404 — Siden ble ikke funnet | Page Not Found — Zemir Popovac',
    description: 'Siden du leter etter finnes ikke. / The page you are looking for could not be found.',
    canonicalPath: '/404.html',
    nbPath: '/',
    enPath: '/en/',
    bodyHtml: `
      <section class="section">
        <div class="container container--narrow" style="text-align: center; display: grid; gap: var(--space-5); justify-items: center;">
          <span class="eyebrow">404</span>
          <h1>Siden ble ikke funnet</h1>
          <p class="lead">Siden finnes ikke. / Page not found.</p>
          <div class="hero__actions" style="justify-content: center;">
            <a class="btn btn--primary" href="/">Norsk</a>
            <a class="btn btn--secondary" href="/en/">English</a>
          </div>
        </div>
      </section>
    `
  });
}

function buildSitemap() {
  const routes = ['/', '/en/'];
  const urls = routes
    .map(
      (route) => `  <url>
    <loc>${SITE_ORIGIN}${route}</loc>
    <lastmod>2026-12-11</lastmod>
  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}

// Clean & rebuild dist/
fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

copyRecursive(path.join(rootDir, 'public'), distDir);
copyRecursive(path.join(__dirname, 'styles'), path.join(distDir, 'styles'));
copyRecursive(path.join(__dirname, 'scripts'), path.join(distDir, 'scripts'));

writeHtml('index.html', renderHomePage('nb'));
writeHtml('en/index.html', renderHomePage('en'));
writeHtml('404.html', renderNotFoundPage());
writeHtml('sitemap.xml', buildSitemap());

console.log('Built static site to dist/: /, /en/, /404.html, /sitemap.xml');
