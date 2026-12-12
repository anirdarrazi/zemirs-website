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
const articles = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/articles.json'), 'utf8'));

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
const portraitVer = crypto
  .createHash('sha256')
  .update(fs.readFileSync(path.join(rootDir, 'public/images/zemir-popovac.png')))
  .digest('hex')
  .slice(0, 8);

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
  return `<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4.5 11.5L11.5 4.5M11.5 4.5H6M11.5 4.5V10" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

function renderHeader(lang, { nbPath = '/', enPath = '/en/', activeNav = '' } = {}) {
  const t = site[lang];
  const homeHref = lang === 'nb' ? '/' : '/en/';
  const booksHref = `${homeHref}#${lang === 'nb' ? 'boker' : 'books'}`;
  const articlesActive = activeNav === 'articles';
  const articlesHref = articlesActive
    ? (lang === 'nb' ? '/artikler/' : '/en/articles/')
    : `${homeHref}#${lang === 'nb' ? 'artikler' : 'articles'}`;
  const eventsHref = `${homeHref}#${lang === 'nb' ? 'arrangementer' : 'events'}`;
  const aboutHref = `${homeHref}#${lang === 'nb' ? 'om' : 'about'}`;
  const speakingHref = `${homeHref}#${lang === 'nb' ? 'foredrag' : 'speaking'}`;

  return `
  <header class="site-header">
    <div class="container site-header__inner">
      <a class="brand-mark" href="${homeHref}" id="brand-home-link">Zemir Popovac</a>

      <button
        type="button"
        class="nav-toggle"
        id="nav-toggle"
        aria-expanded="false"
        aria-controls="site-nav"
        aria-label="${escapeHtml(t.nav.menuLabel)}"
      >
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M3 5.5H17M3 10H17M3 14.5H17" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
      </button>

      <nav class="site-nav" id="site-nav" aria-label="${lang === 'nb' ? 'Hovednavigasjon' : 'Primary navigation'}">
        <ul class="site-nav__links">
          <li><a class="site-nav__link" href="${booksHref}">${escapeHtml(t.nav.books)}</a></li>
          <li><a class="site-nav__link${articlesActive ? ' is-active' : ''}" id="nav-link-articles" href="${articlesHref}"${articlesActive ? ' aria-current="page"' : ''}>${escapeHtml(t.nav.articles)}</a></li>
          <li><a class="site-nav__link" href="${eventsHref}">${escapeHtml(t.nav.events)}</a></li>
          <li><a class="site-nav__link" href="${aboutHref}">${escapeHtml(t.nav.about)}</a></li>
          <li><a class="site-nav__link" href="${speakingHref}">${escapeHtml(t.nav.speaking)}</a></li>
        </ul>

        <div class="lang-toggle" role="group" aria-label="${lang === 'nb' ? 'Velg språk' : 'Choose language'}">
          <a id="lang-switch-nb" href="${nbPath}" hreflang="nb" ${lang === 'nb' ? 'aria-current="true"' : ''}>NO</a>
          <span class="lang-toggle__sep" aria-hidden="true">/</span>
          <a id="lang-switch-en" href="${enPath}" hreflang="en" ${lang === 'en' ? 'aria-current="true"' : ''}>EN</a>
        </div>
      </nav>
    </div>
  </header>`;
}

function renderFooter(lang, { nbPath = '/', enPath = '/en/' } = {}) {
  const t = site[lang];
  const homeHref = lang === 'nb' ? '/' : '/en/';
  const booksHref = `${homeHref}#${lang === 'nb' ? 'boker' : 'books'}`;
  const articlesHref = lang === 'nb' ? '/artikler/' : '/en/articles/';
  const eventsHref = `${homeHref}#${lang === 'nb' ? 'arrangementer' : 'events'}`;
  const aboutHref = `${homeHref}#${lang === 'nb' ? 'om' : 'about'}`;
  const speakingHref = `${homeHref}#${lang === 'nb' ? 'foredrag' : 'speaking'}`;

  return `
  <footer class="site-footer">
    <div class="container footer-inner">
      <span>${escapeHtml(t.footer.copyright)}</span>

      <ul class="footer-links">
        <li><a href="${booksHref}">${escapeHtml(t.nav.books)}</a></li>
        <li><a href="${articlesHref}">${escapeHtml(t.nav.articles)}</a></li>
        <li><a href="${eventsHref}">${escapeHtml(t.nav.events)}</a></li>
        <li><a href="${aboutHref}">${escapeHtml(t.nav.about)}</a></li>
        <li><a href="${speakingHref}">${escapeHtml(t.nav.speaking)}</a></li>
      </ul>

      <div class="footer-right">
        <a href="#top">${escapeHtml(t.footer.backToTop)}</a>
        <div class="lang-toggle" style="border-left: 0; padding-left: 0;">
          <a href="${nbPath}" hreflang="nb" ${lang === 'nb' ? 'aria-current="true"' : ''}>NO</a>
          <span class="lang-toggle__sep" aria-hidden="true">/</span>
          <a href="${enPath}" hreflang="en" ${lang === 'en' ? 'aria-current="true"' : ''}>EN</a>
        </div>
      </div>
    </div>
  </footer>`;
}

function renderDocument({ lang, title, description, canonicalPath, nbPath, enPath, activeNav = '', jsonLd, bodyHtml }) {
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
  <meta property="og:image" content="${SITE_ORIGIN}/images/zemir-popovac.png?v=${portraitVer}" />
  <meta property="og:locale" content="${lang === 'nb' ? 'nb_NO' : 'en_US'}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link
    href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;1,6..72,400&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap"
    rel="stylesheet"
  />
  <link rel="stylesheet" href="/styles/tokens.css?v=${cssVer.tokens}" />
  <link rel="stylesheet" href="/styles/base.css?v=${cssVer.base}" />
  <link rel="stylesheet" href="/styles/layout.css?v=${cssVer.layout}" />
  <link rel="stylesheet" href="/styles/components.css?v=${cssVer.components}" />
  ${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>` : ''}
</head>
<body id="top">
  <a class="skip-link" href="#main-content">${escapeHtml(t.skipToContent)}</a>
  ${renderHeader(lang, { nbPath, enPath, activeNav })}
  <div class="nav-backdrop" id="nav-backdrop" hidden></div>
  <main id="main-content">
    ${bodyHtml}
  </main>
  ${renderFooter(lang, { nbPath, enPath })}
  <script src="/scripts/site.js?v=${jsVer}" defer></script>
</body>
</html>
`;
}

function renderArticleRow(article, lang, { showSummary = true, filterable = false } = {}) {
  const a = article[lang];
  const isAuthored = article.category === 'authored';
  const href = lang === 'en' && article.urlEn ? article.urlEn : article.url;
  const searchTokens = [
    a.title,
    a.summary,
    a.typeLabel,
    article.publication,
    String(article.year),
    article.nb.title,
    article.en.title,
  ]
    .filter(Boolean)
    .join(' ');
  const filterAttrs = filterable
    ? ` data-article-category="${escapeHtml(article.category)}" data-article-search="${escapeHtml(searchTokens)}"`
    : '';

  return `
      <article class="article-row${isAuthored ? ' article-row--authored' : ''}"${filterAttrs} data-reveal>
        <time class="article-date" datetime="${escapeHtml(article.isoDate)}">
          ${isAuthored ? `<span class="event-dot" aria-hidden="true"></span>` : ''}
          <span>${escapeHtml(a.dateDisplay)}</span>
        </time>

        <div class="article-source">
          <span class="article-publication">${escapeHtml(article.publication)}</span>
          <span class="article-type">${escapeHtml(a.typeLabel)}</span>
        </div>

        <div class="article-main">
          <h3>
            <a class="article-title-link" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(a.title)}</a>
          </h3>
          ${showSummary && a.summary ? `<p class="article-summary">${escapeHtml(a.summary)}</p>` : ''}
        </div>

        <a
          class="article-action"
          id="article-link-${escapeHtml(article.id)}"
          href="${escapeHtml(href)}"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="${escapeHtml(a.cta)}: ${escapeHtml(a.title)}"
        >
          <span>${escapeHtml(a.cta)}</span>
          ${externalArrowSvg()}
        </a>
      </article>`;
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
      const titleLine = b.translatedTitle
        ? `<h3>${escapeHtml(b.translatedTitle)}</h3><p class="book-subtitle-orig">${escapeHtml(b.title)} — ${escapeHtml(b.subtitle)}</p>`
        : `<h3>${escapeHtml(b.title)}: ${escapeHtml(b.subtitle)}</h3>`;

      const retailersHtml = book.retailers
        .map(
          (r, idx) => `
          <a
            class="retailer-inline ${r.primary ? 'retailer-inline--primary' : ''}"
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
      <article class="book-item" id="book-${book.id}" data-reveal>
        <div class="book-cover-wrap">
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

        <div class="book-details">
          <div class="book-meta">
            ${book.featured ? `<span class="book-meta__new">${escapeHtml(b.badge)}</span><span>·</span>` : `<span>${book.year}</span><span>·</span>`}
            <span>${escapeHtml(book.publisher)}</span>
            <span>·</span>
            <span>${book.pages} ${escapeHtml(t.booksSection.pagesSuffix)}</span>
            <span>·</span>
            <span>${escapeHtml(book.isbn)}</span>
          </div>

          <div class="book-title-group">
            ${titleLine}
          </div>

          <p class="book-summary">${escapeHtml(b.summary)}</p>

          <div class="book-buy">
            <span class="book-buy__label">${escapeHtml(t.booksSection.buyLabel)}</span>
            <div class="book-buy__links">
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
      const dateStr = e.dayNum === 'MAI' || e.dayNum === 'MAY' ? `${e.dayNum} ${e.monthYear}` : `${e.dayNum} ${e.monthYear}`;

      return `
      <article class="event-row ${isUpcoming ? 'event-row--upcoming' : ''}" data-event-status="${ev.status}" data-reveal>
        <time class="event-date" datetime="${ev.isoDate}">
          ${isUpcoming ? `<span class="event-dot" aria-label="${escapeHtml(t.eventsSection.upcomingBadge)}"></span>` : ''}
          <span>${escapeHtml(dateStr)}</span>
        </time>

        <span class="event-city">${escapeHtml(e.city)}</span>

        <div class="event-main">
          <h3>${escapeHtml(e.title)}</h3>
          <span class="event-venue">${escapeHtml(e.venue)}</span>
        </div>

        <a
          class="event-action"
          id="event-link-${ev.id}"
          href="${ev.url}"
          target="_blank"
          rel="noopener noreferrer"
        >
          <span>${escapeHtml(e.cta)}</span>
          ${externalArrowSvg()}
        </a>
      </article>`;
    })
    .join('');

  const aboutParagraphsHtml = t.aboutSection.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('');

  const credentialsHtml = [
    `<li class="credentials-index__row credentials-index__row--award">
      <span class="credentials-index__label">${escapeHtml(t.aboutSection.award.label)}</span>
      <span class="credentials-index__value">${escapeHtml(t.aboutSection.award.title)}, ${escapeHtml(t.aboutSection.award.detail)}</span>
    </li>`,
    ...t.aboutSection.credentials.map(
      (c) => `
      <li class="credentials-index__row">
        <span class="credentials-index__label">${escapeHtml(c.label)}</span>
        <span class="credentials-index__value">${escapeHtml(c.value)}</span>
      </li>`
    ),
  ].join('');

  const topicsHtml = t.speakingSection.topics
    .map(
      (topic) => `
      <article class="topic-item" data-reveal>
        <span class="topic-item__num">${escapeHtml(topic.num)}</span>
        <h3 class="topic-item__title">${escapeHtml(topic.title)}</h3>
        <p class="topic-item__desc">${escapeHtml(topic.desc)}</p>
      </article>`
    )
    .join('');

  const contactLinksHtml = t.speakingSection.contactLinks
    .map(
      (link, idx) => `
      <a class="channel-row" id="contact-channel-${idx}" href="${link.url}" target="_blank" rel="noopener noreferrer">
        <span>${escapeHtml(link.title)}</span>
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
          <p class="lead hero__lead">${escapeHtml(t.hero.lead)}</p>
          <div class="hero__actions">
            <a class="btn-editorial" id="hero-cta-books" href="#${booksAnchor}">${escapeHtml(t.hero.primaryCta)}</a>
            <a class="link-editorial" id="hero-cta-events" href="#${eventsAnchor}">${escapeHtml(t.hero.secondaryCta)} ↓</a>
          </div>
        </div>

        <figure class="hero__portrait">
          <img src="/images/zemir-popovac.png?v=${portraitVer}" alt="${escapeHtml(t.hero.imageAlt)}" width="960" height="637" />
        </figure>
      </div>
    </section>

    <div class="quote-band">
      <div class="container">
        <blockquote class="quote-band__inner" style="margin: 0;" data-reveal>
          <p class="quote-band__text">${escapeHtml(t.hero.quote)}</p>
          <footer class="quote-band__source">
            <a href="${site.author.awardArticleUrl}" target="_blank" rel="noopener noreferrer">${escapeHtml(t.hero.quoteLinkLabel)} ↗</a>
          </footer>
        </blockquote>
      </div>
    </div>

    <section class="section" id="${booksAnchor}" aria-labelledby="heading-books">
      <div class="container">
        <div class="section-header section-header--split">
          <div style="display: grid; gap: var(--space-2);">
            <span class="eyebrow">${escapeHtml(t.booksSection.eyebrow)}</span>
            <h2 id="heading-books">${escapeHtml(t.booksSection.title)}</h2>
          </div>
          <a class="link-editorial" href="${site.author.fagbokforlagetUrl}" target="_blank" rel="noopener noreferrer">
            <span>${escapeHtml(t.booksSection.allAuthorBooksLabel)}</span>
            ${externalArrowSvg()}
          </a>
        </div>

        <div class="books-gallery">
          ${booksHtml}
        </div>
      </div>
    </section>

    <section class="section section--tint" id="${lang === 'nb' ? 'artikler' : 'articles'}" aria-labelledby="heading-articles">
      <div class="container">
        <div class="section-header section-header--split">
          <div style="display: grid; gap: var(--space-2);">
            <span class="eyebrow">${escapeHtml(t.articlesSection.eyebrow)}</span>
            <h2 id="heading-articles">${escapeHtml(t.articlesSection.title)}</h2>
          </div>
          <a class="link-editorial" id="home-articles-archive-link" href="${lang === 'nb' ? '/artikler/' : '/en/articles/'}">
            <span>${escapeHtml(t.articlesSection.viewAllLabel)} (${articles.length}) →</span>
          </a>
        </div>

        <div class="articles-table">
          ${articles
            .filter((item) => item.featured)
            .map((item) => renderArticleRow(item, lang, { showSummary: false, filterable: false }))
            .join('')}
        </div>
      </div>
    </section>

    <section class="section" id="${eventsAnchor}" aria-labelledby="heading-events">
      <div class="container">
        <div class="section-header section-header--split">
          <div style="display: grid; gap: var(--space-2);">
            <span class="eyebrow">${escapeHtml(t.eventsSection.eyebrow)}</span>
            <h2 id="heading-events">${escapeHtml(t.eventsSection.title)}</h2>
          </div>

          <div class="filter-tabs" role="group" aria-label="${lang === 'nb' ? 'Filtrer arrangementer' : 'Filter events'}">
            <button type="button" class="filter-tab" id="filter-events-all" data-event-filter="all" aria-pressed="true">
              <span>${escapeHtml(t.eventsSection.filters.all)}</span>
              <span class="filter-tab__count">${events.length}</span>
            </button>
            <button type="button" class="filter-tab" id="filter-events-upcoming" data-event-filter="upcoming" aria-pressed="false">
              <span>${escapeHtml(t.eventsSection.filters.upcoming)}</span>
              <span class="filter-tab__count">${upcomingCount}</span>
            </button>
            <button type="button" class="filter-tab" id="filter-events-past" data-event-filter="past" aria-pressed="false">
              <span>${escapeHtml(t.eventsSection.filters.past)}</span>
              <span class="filter-tab__count">${pastCount}</span>
            </button>
          </div>
        </div>

        <div class="events-table" id="events-list">
          ${eventsHtml}
        </div>
        <p id="events-empty-state" hidden style="padding-block: var(--space-6); color: var(--color-ink-muted);">
          ${escapeHtml(t.eventsSection.emptyUpcoming)}
        </p>
      </div>
    </section>

    <section class="section section--tint" id="${aboutAnchor}" aria-labelledby="heading-about">
      <div class="container about-grid">
        <div style="display: grid; gap: var(--space-5);" data-reveal>
          <span class="eyebrow">${escapeHtml(t.aboutSection.eyebrow)}</span>
          <h2 id="heading-about">${escapeHtml(t.aboutSection.title)}</h2>
          <div class="about-prose">
            ${aboutParagraphsHtml}
          </div>
        </div>

        <aside class="about-aside" aria-label="${escapeHtml(t.aboutSection.credentialsEyebrow)}" data-reveal>
          <span class="eyebrow">${escapeHtml(t.aboutSection.credentialsEyebrow)}</span>
          <ul class="credentials-index">
            ${credentialsHtml}
          </ul>
        </aside>
      </div>
    </section>

    <section class="section" id="${speakingAnchor}" aria-labelledby="heading-speaking">
      <div class="container">
        <div class="section-header">
          <span class="eyebrow">${escapeHtml(t.speakingSection.eyebrow)}</span>
          <h2 id="heading-speaking">${escapeHtml(t.speakingSection.title)}</h2>
        </div>

        <div class="speaking-grid">
          <div class="topics-grid">
            ${topicsHtml}
          </div>

          <aside class="channels-block" data-reveal>
            <div style="display: grid; gap: var(--space-2);">
              <h3>${escapeHtml(t.speakingSection.contactHeading)}</h3>
              <p class="channels-block__intro">${escapeHtml(t.speakingSection.contactBody)}</p>
            </div>
            <div class="channels-list">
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

function renderArticlesPage(lang) {
  const t = site[lang];
  const a = t.articlesSection;
  const homeHref = lang === 'nb' ? '/' : '/en/';
  const authoredCount = articles.filter((item) => item.category === 'authored').length;
  const interviewCount = articles.filter((item) => item.category === 'interview').length;
  const years = articles.map((item) => item.year).filter((y) => Number.isInteger(y));
  const yearRange = years.length > 0 ? `${Math.min(...years)}–${Math.max(...years)}` : '2019–2026';
  const archiveEyebrow = `${lang === 'nb' ? 'Arkiv' : 'Archive'} · ${yearRange}`;

  // Group articles chronologically by year (preserving newest-first order)
  const groupedByYear = [];
  for (const item of articles) {
    let bucket = groupedByYear.find((g) => g.year === item.year);
    if (!bucket) {
      bucket = { year: item.year, items: [] };
      groupedByYear.push(bucket);
    }
    bucket.items.push(item);
  }

  const articlesGroupsHtml = groupedByYear
    .map(
      (group) => `
        <div class="archive-year-group" data-year="${group.year}">
          <h2 class="archive-year-heading">${group.year}</h2>
          <div class="articles-table">
            ${group.items
              .map((item) => renderArticleRow(item, lang, { showSummary: true, filterable: true }))
              .join('')}
          </div>
        </div>`
    )
    .join('');

  const bodyHtml = `
    <section class="archive-hero">
      <div class="container archive-hero__inner">
        <a class="archive-back" href="${homeHref}">${escapeHtml(a.backHomeLabel)}</a>
        <span class="eyebrow">${escapeHtml(archiveEyebrow)}</span>
        <h1>${escapeHtml(a.archiveTitle)}</h1>
        <p class="lead archive-hero__lead">${escapeHtml(a.archiveLead)}</p>
      </div>
    </section>

    <section class="section section--tint archive-body" aria-label="${escapeHtml(a.archiveTitle)}">
      <div class="container">
        <div class="archive-toolbar">
          <div class="filter-tabs" role="group" aria-label="${lang === 'nb' ? 'Filtrer artikler' : 'Filter articles'}">
            <button type="button" class="filter-tab" id="filter-articles-all" data-article-filter="all" aria-pressed="true">
              <span>${escapeHtml(a.filters.all)}</span>
              <span class="filter-tab__count">${articles.length}</span>
            </button>
            <button type="button" class="filter-tab" id="filter-articles-authored" data-article-filter="authored" aria-pressed="false">
              <span>${escapeHtml(a.filters.authored)}</span>
              <span class="filter-tab__count">${authoredCount}</span>
            </button>
            <button type="button" class="filter-tab" id="filter-articles-interview" data-article-filter="interview" aria-pressed="false">
              <span>${escapeHtml(a.filters.interview)}</span>
              <span class="filter-tab__count">${interviewCount}</span>
            </button>
          </div>

          <div class="archive-search-wrap">
            <svg class="archive-search-icon" width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <circle cx="7" cy="7" r="4.75" stroke="currentColor" stroke-width="1.4"/>
              <path d="M10.75 10.75L14 14" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
            </svg>
            <label class="sr-only" for="articles-search">${escapeHtml(a.searchLabel)}</label>
            <input
              type="search"
              id="articles-search"
              class="archive-search"
              placeholder="${escapeHtml(a.searchPlaceholder)}"
              autocomplete="off"
            />
            <button type="button" id="articles-clear" class="archive-clear-btn" hidden>${escapeHtml(a.clearFilter)}</button>
          </div>
        </div>

        <p
          class="archive-count-line"
          id="articles-count"
          data-prefix="${escapeHtml(a.showingPrefix)}"
          data-of="${escapeHtml(a.showingOf)}"
          aria-live="polite"
        >
          ${escapeHtml(a.showingPrefix)} ${articles.length} ${escapeHtml(a.showingOf)} ${articles.length}
        </p>

        <div class="archive-groups" id="articles-list">
          ${articlesGroupsHtml}
        </div>

        <p id="articles-empty-state" hidden style="padding-block: var(--space-6); color: var(--color-ink-muted);">
          ${escapeHtml(a.emptyFiltered)}
        </p>
      </div>
    </section>
  `;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: a.archivePageTitle,
    description: a.archivePageDescription,
    url: `${SITE_ORIGIN}${lang === 'nb' ? '/artikler/' : '/en/articles/'}`,
    inLanguage: lang,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: articles.length,
      itemListElement: articles.map((item, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        item: {
          '@type': 'Article',
          headline: item[lang].title,
          datePublished: item.isoDate,
          publisher: { '@type': 'Organization', name: item.publication },
          url: lang === 'en' && item.urlEn ? item.urlEn : item.url,
          author: { '@type': 'Person', name: 'Zemir Popovac' }
        }
      }))
    }
  };

  return renderDocument({
    lang,
    title: a.archivePageTitle,
    description: a.archivePageDescription,
    canonicalPath: lang === 'nb' ? '/artikler/' : '/en/articles/',
    nbPath: '/artikler/',
    enPath: '/en/articles/',
    activeNav: 'articles',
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
      <section class="section" style="border-top: 0;">
        <div class="container container--narrow" style="display: grid; gap: var(--space-5);">
          <span class="eyebrow">404</span>
          <h1>Siden ble ikke funnet</h1>
          <p class="lead">Siden finnes ikke. / Page not found.</p>
          <div class="hero__actions">
            <a class="btn-editorial" href="/">Norsk</a>
            <a class="link-editorial" href="/en/">English</a>
          </div>
        </div>
      </section>
    `
  });
}

function buildSitemap() {
  const routes = ['/', '/artikler/', '/en/', '/en/articles/'];
  const lastmod = new Date().toISOString().slice(0, 10);
  const urls = routes
    .map(
      (route) => `  <url>
    <loc>${SITE_ORIGIN}${route}</loc>
    <lastmod>${lastmod}</lastmod>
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
writeHtml('artikler/index.html', renderArticlesPage('nb'));
writeHtml('en/index.html', renderHomePage('en'));
writeHtml('en/articles/index.html', renderArticlesPage('en'));
writeHtml('404.html', renderNotFoundPage());
writeHtml('sitemap.xml', buildSitemap());

console.log('Built static site to dist/: /, /artikler/, /en/, /en/articles/, /404.html, /sitemap.xml');
