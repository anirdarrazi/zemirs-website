import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

const site = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/site.json'), 'utf8'));
const books = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/books.json'), 'utf8'));
const events = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/events.json'), 'utf8'));
const tokens = JSON.parse(fs.readFileSync(path.join(rootDir, 'design-system/tokens.json'), 'utf8'));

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

function renderHeader(lang, activePage) {
  const t = site[lang];
  const homeHref = lang === 'nb' ? '/' : '/en/';
  const dsHref = lang === 'nb' ? '/design-system/' : '/en/design-system/';
  const booksHref = `${homeHref}#${lang === 'nb' ? 'boker' : 'books'}`;
  const eventsHref = `${homeHref}#${lang === 'nb' ? 'arrangementer' : 'events'}`;
  const aboutHref = `${homeHref}#${lang === 'nb' ? 'om' : 'about'}`;
  const speakingHref = `${homeHref}#${lang === 'nb' ? 'foredrag' : 'speaking'}`;

  const switchToNb = activePage === 'design-system' ? '/design-system/' : '/';
  const switchToEn = activePage === 'design-system' ? '/en/design-system/' : '/en/';

  return `
  <header class="site-header">
    <div class="container site-header__inner">
      <a class="brand-mark" href="${homeHref}" id="brand-home-link">
        <span class="brand-mark__name">Zemir Popovac</span>
        <span class="brand-mark__role">${escapeHtml(t.brandRole)}</span>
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
          <li><a class="site-nav__link" href="${dsHref}" ${activePage === 'design-system' ? 'aria-current="page"' : ''}>${escapeHtml(t.nav.designSystem)}</a></li>
        </ul>

        <div class="lang-switch" role="group" aria-label="${lang === 'nb' ? 'Velg språk' : 'Choose language'}">
          <a class="lang-switch__option" id="lang-switch-nb" href="${switchToNb}" hreflang="nb" ${lang === 'nb' ? 'aria-current="true"' : ''}>NO</a>
          <a class="lang-switch__option" id="lang-switch-en" href="${switchToEn}" hreflang="en" ${lang === 'en' ? 'aria-current="true"' : ''}>EN</a>
        </div>
      </nav>
    </div>
  </header>`;
}

function renderFooter(lang) {
  const t = site[lang];
  const homeHref = lang === 'nb' ? '/' : '/en/';
  const dsHref = lang === 'nb' ? '/design-system/' : '/en/design-system/';
  const booksHref = `${homeHref}#${lang === 'nb' ? 'boker' : 'books'}`;
  const eventsHref = `${homeHref}#${lang === 'nb' ? 'arrangementer' : 'events'}`;
  const aboutHref = `${homeHref}#${lang === 'nb' ? 'om' : 'about'}`;
  const speakingHref = `${homeHref}#${lang === 'nb' ? 'foredrag' : 'speaking'}`;

  return `
  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div>
          <p class="brand-mark__name" style="color: var(--color-ink-on-dark); margin-bottom: var(--space-3);">Zemir Popovac</p>
          <p style="color: var(--color-ink-on-dark-muted); max-width: 34ch; font-size: 0.9375rem;">${escapeHtml(t.footer.tagline)}</p>
        </div>

        <div>
          <h2 class="footer-heading">${escapeHtml(t.footer.navHeading)}</h2>
          <ul class="footer-links">
            <li><a href="${booksHref}">${escapeHtml(t.nav.books)}</a></li>
            <li><a href="${eventsHref}">${escapeHtml(t.nav.events)}</a></li>
            <li><a href="${aboutHref}">${escapeHtml(t.nav.about)}</a></li>
            <li><a href="${speakingHref}">${escapeHtml(t.nav.speaking)}</a></li>
          </ul>
        </div>

        <div>
          <h2 class="footer-heading">${escapeHtml(t.footer.resourcesHeading)}</h2>
          <ul class="footer-links">
            <li><a href="${dsHref}">${escapeHtml(t.footer.designSystemLink)}</a></li>
            <li><a href="${site.author.fagbokforlagetUrl}" target="_blank" rel="noopener noreferrer">Fagbokforlaget</a></li>
            <li><a href="${site.author.norliAuthorUrl}" target="_blank" rel="noopener noreferrer">Norli</a></li>
            <li><a href="${site.author.arkAuthorUrl}" target="_blank" rel="noopener noreferrer">ARK Bokhandel</a></li>
          </ul>
        </div>
      </div>

      <div class="footer-bottom">
        <span>${escapeHtml(t.footer.copyright)}</span>
        <div class="lang-switch" style="background: rgba(255,255,255,0.06); border-color: var(--color-border-on-dark);">
          <a class="lang-switch__option" href="/" style="${lang === 'nb' ? '' : 'color: var(--color-ink-on-dark-muted);'}" ${lang === 'nb' ? 'aria-current="true"' : ''}>Norsk</a>
          <a class="lang-switch__option" href="/en/" style="${lang === 'en' ? '' : 'color: var(--color-ink-on-dark-muted);'}" ${lang === 'en' ? 'aria-current="true"' : ''}>English</a>
        </div>
      </div>
    </div>
  </footer>`;
}

function renderDocument({ lang, title, description, canonicalPath, nbPath, enPath, activePage, extraCss = '', jsonLd, bodyHtml }) {
  const t = site[lang];
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
  <link rel="canonical" href="${canonicalPath}" />
  <link rel="alternate" hreflang="nb" href="${nbPath}" />
  <link rel="alternate" hreflang="en" href="${enPath}" />
  <link rel="alternate" hreflang="x-default" href="${nbPath}" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:image" content="/images/hero-study.jpg" />
  <meta property="og:locale" content="${lang === 'nb' ? 'nb_NO' : 'en_US'}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link
    href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
    rel="stylesheet"
  />
  <link rel="stylesheet" href="/styles/tokens.css" />
  <link rel="stylesheet" href="/styles/base.css" />
  <link rel="stylesheet" href="/styles/layout.css" />
  <link rel="stylesheet" href="/styles/components.css" />
  ${extraCss ? `<link rel="stylesheet" href="${extraCss}" />` : ''}
  ${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>` : ''}
</head>
<body>
  <a class="skip-link" href="#main-content">${escapeHtml(t.skipToContent)}</a>
  ${renderHeader(lang, activePage)}
  <main id="main-content">
    ${bodyHtml}
  </main>
  ${renderFooter(lang)}
  <script src="/scripts/site.js" defer></script>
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

      const themesHtml = b.themes.map((theme) => `<li>${escapeHtml(theme)}</li>`).join('');

      return `
      <article class="book-card" id="book-${book.id}" data-reveal>
        <div class="book-jacket" role="img" aria-label="${escapeHtml(b.artworkAlt)}">
          <img class="book-jacket__art" src="${book.artwork}" alt="" loading="lazy" />
          <div class="book-jacket__plate">
            <span class="book-jacket__author">Zemir Popovac</span>
            <span class="book-jacket__title">${escapeHtml(b.title)}</span>
            <span class="book-jacket__subtitle">${escapeHtml(b.subtitle)}</span>
          </div>
          <span class="book-jacket__publisher">${escapeHtml(book.publisher)}</span>
        </div>

        <div class="book-content">
          <div class="book-meta-row">
            <span class="badge ${badgeClass}">${escapeHtml(b.badge)}</span>
            <span class="mono" style="color: var(--color-ink-muted);">${escapeHtml(t.booksSection.isbnLabel)} ${escapeHtml(book.isbn)}</span>
          </div>

          <div style="display: grid; gap: var(--space-2);">
            ${titleLine}
          </div>

          <p class="lead" style="margin: 0; font-size: 1.03125rem;">${escapeHtml(b.summary)}</p>

          <div class="book-specs">
            <span><strong>${escapeHtml(t.booksSection.publisherLabel)}:</strong> ${escapeHtml(book.publisher)}</span>
            <span><strong>${escapeHtml(t.booksSection.yearLabel)}:</strong> ${book.year}</span>
            <span><strong>${escapeHtml(t.booksSection.pagesLabel)}:</strong> ${book.pages}</span>
            <span><strong>${escapeHtml(t.booksSection.formatLabel)}:</strong> ${escapeHtml(b.format)}</span>
          </div>

          <ul class="book-themes" aria-label="${lang === 'nb' ? 'Temaer' : 'Key themes'}">
            ${themesHtml}
          </ul>

          <div class="book-retailers">
            <span class="book-retailers__label">${escapeHtml(t.booksSection.buyLabel)}</span>
            <div class="book-retailers__links">
              ${retailersHtml}
            </div>
          </div>

          <details class="book-disclosure">
            <summary>${escapeHtml(t.booksSection.detailsToggle)}</summary>
            <div class="book-disclosure__body">
              <p>${escapeHtml(b.details)}</p>
              <p><strong>${escapeHtml(t.booksSection.audienceHeading)}</strong> ${escapeHtml(b.audience)}</p>
            </div>
          </details>
        </div>
      </article>`;
    })
    .join('');

  const eventsHtml = events
    .map((ev) => {
      const e = ev[lang];
      const isUpcoming = ev.status === 'upcoming';
      const statusBadge = isUpcoming
        ? `<span class="badge badge--sage">${escapeHtml(t.eventsSection.upcomingBadge)}</span>`
        : `<span class="badge badge--neutral">${escapeHtml(t.eventsSection.pastBadge)}</span>`;

      return `
      <article class="event-row ${isUpcoming ? 'event-row--upcoming' : ''}" data-event-status="${ev.status}" data-reveal>
        <div class="event-date">
          <time class="event-date__day" datetime="${ev.isoDate}">${escapeHtml(e.dateDisplay)}</time>
          <span class="event-date__city">${escapeHtml(e.city)}</span>
        </div>

        <div class="event-body">
          <div class="event-body__meta">
            ${statusBadge}
            <span class="badge badge--fjord">${escapeHtml(e.type)}</span>
          </div>
          <h3>${escapeHtml(e.title)}</h3>
          <div class="event-body__venue">${escapeHtml(e.venue)}</div>
          <p class="event-body__desc">${escapeHtml(e.description)}</p>
        </div>

        <div>
          <a
            class="btn ${isUpcoming ? 'btn--primary' : 'btn--secondary'} btn--sm"
            id="event-link-${ev.id}"
            href="${ev.url}"
            target="_blank"
            rel="noopener noreferrer"
          >
            <span>${escapeHtml(e.cta || t.eventsSection.viewEvent)}</span>
            ${externalArrowSvg()}
          </a>
        </div>
      </article>`;
    })
    .join('');

  const factsHtml = t.hero.facts
    .map(
      (f) => `
      <div>
        <span class="hero__fact-label">${escapeHtml(f.label)}</span>
        <span class="hero__fact-value">${escapeHtml(f.value)}</span>
      </div>`
    )
    .join('');

  const aboutParagraphsHtml = t.aboutSection.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('');

  const credentialsHtml = t.aboutSection.credentials
    .map(
      (c) => `
      <li class="credentials-list__item">
        <span class="credentials-list__label">${escapeHtml(c.label)}</span>
        <span class="credentials-list__value">${escapeHtml(c.value)}</span>
        <span class="credentials-list__detail">${escapeHtml(c.detail)}</span>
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
        <span>
          <strong>${escapeHtml(link.title)}</strong>
          <span class="contact-link__meta">${escapeHtml(link.meta)}</span>
        </span>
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
          <div class="hero__facts">
            ${factsHtml}
          </div>
        </div>

        <div class="hero__visual">
          <figure class="hero__frame" style="margin: 0;">
            <img src="/images/hero-study.jpg" alt="${escapeHtml(t.hero.imageAlt)}" width="1200" height="900" />
          </figure>
          <blockquote class="quote-card" style="margin: 0;">
            <p class="quote-card__text">${escapeHtml(t.hero.quote)}</p>
            <footer class="quote-card__source">
              <span>${escapeHtml(t.hero.quoteAttribution)}</span>
              <a href="${site.author.awardArticleUrl}" target="_blank" rel="noopener noreferrer">${escapeHtml(t.hero.quoteLinkLabel)}</a>
            </footer>
          </blockquote>
        </div>
      </div>
    </section>

    <section class="section" id="${booksAnchor}" aria-labelledby="heading-books">
      <div class="container">
        <div class="section-header section-header--split">
          <div style="display: grid; gap: var(--space-3); max-width: 44rem;">
            <span class="eyebrow">${escapeHtml(t.booksSection.eyebrow)}</span>
            <h2 id="heading-books">${escapeHtml(t.booksSection.title)}</h2>
            <p class="lead">${escapeHtml(t.booksSection.intro)}</p>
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
          <div style="display: grid; gap: var(--space-3); max-width: 42rem;">
            <span class="eyebrow">${escapeHtml(t.eventsSection.eyebrow)}</span>
            <h2 id="heading-events">${escapeHtml(t.eventsSection.title)}</h2>
            <p class="lead">${escapeHtml(t.eventsSection.intro)}</p>
          </div>

          <div class="filter-bar" role="group" aria-label="${lang === 'nb' ? 'Filtrer arrangementer' : 'Filter events'}">
            <button type="button" class="filter-btn" id="filter-events-all" data-event-filter="all" aria-pressed="true">${escapeHtml(t.eventsSection.filters.all)}</button>
            <button type="button" class="filter-btn" id="filter-events-upcoming" data-event-filter="upcoming" aria-pressed="false">${escapeHtml(t.eventsSection.filters.upcoming)}</button>
            <button type="button" class="filter-btn" id="filter-events-past" data-event-filter="past" aria-pressed="false">${escapeHtml(t.eventsSection.filters.past)}</button>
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

        <aside class="credentials-card" aria-labelledby="heading-credentials" data-reveal>
          <h3 id="heading-credentials">${escapeHtml(t.aboutSection.credentialsTitle)}</h3>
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
          <p class="lead">${escapeHtml(t.speakingSection.intro)}</p>
        </div>

        <div class="speaking-grid">
          <div class="topics-list">
            ${topicsHtml}
          </div>

          <aside class="contact-panel" data-reveal>
            <div style="display: grid; gap: var(--space-3);">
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
        jobTitle: lang === 'nb' ? 'Psykologspesialist, forfatter og foredragsholder' : 'Specialist Clinical Psychologist, Author and Lecturer',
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
    activePage: 'home',
    jsonLd,
    bodyHtml
  });
}

function renderDesignSystemPage(lang) {
  const isNb = lang === 'nb';
  const title = isNb
    ? 'Designsystem — Nordlys & Papir | Zemir Popovac'
    : 'Design System — Nordlys & Papir | Zemir Popovac';
  const description = isNb
    ? 'Komplett designsystem med fargetokens, typografi, mellomrom, bokomslag og redaksjonelle komponenter for Zemir Popovacs nettsted.'
    : 'Complete editorial design system with color tokens, typography, spacing, tactile book jackets, and components for Zemir Popovac’s author website.';

  const swatches = [
    { name: 'Paper Canvas', token: '--color-paper', hex: tokens.color.surface.paper.value, role: isNb ? 'Hovedbakgrunn (ubleket nordisk papir)' : tokens.color.surface.paper.role },
    { name: 'Surface Elevated', token: '--color-surface', hex: tokens.color.surface.elevated.value, role: isNb ? 'Kortflater, header og kontroller' : tokens.color.surface.elevated.role },
    { name: 'Surface Warm', token: '--color-surface-warm', hex: tokens.color.surface.warm.value, role: isNb ? 'Veksling mellom redaksjonelle seksjoner' : tokens.color.surface.warm.role },
    { name: 'Fjord Deep', token: '--color-fjord-deep', hex: tokens.color.surface.fjordDeep.value, role: isNb ? 'Sitatkort, kontaktpanel og bunntekst' : tokens.color.surface.fjordDeep.role },
    { name: 'Ink Primary', token: '--color-ink', hex: tokens.color.ink.primary.value, role: isNb ? 'Hovedoverskrifter og brødtekst (AAA 15.3:1)' : tokens.color.ink.primary.role },
    { name: 'Ink Secondary', token: '--color-ink-secondary', hex: tokens.color.ink.secondary.value, role: isNb ? 'Ingress og løpende tekst (AAA 7.9:1)' : tokens.color.ink.secondary.role },
    { name: 'Brand Fjord', token: '--color-fjord', hex: tokens.color.brand.fjord.value, role: isNb ? 'Primærknapper, lenker og faglig tyngde' : tokens.color.brand.fjord.role },
    { name: 'Accent Terracotta', token: '--color-terracotta', hex: tokens.color.brand.terracotta.value, role: isNb ? 'Utmerkelser, stikkord og fokusmarkering' : tokens.color.brand.terracotta.role },
    { name: 'Semantic Sage', token: '--color-sage', hex: tokens.color.brand.sage.value, role: isNb ? 'Kommende arrangementer og tilgjengelighet' : tokens.color.brand.sage.role }
  ];

  const copiedLabel = isNb ? 'Kopiert!' : 'Copied!';
  const swatchesHtml = swatches
    .map(
      (s) => `
      <div class="swatch-card">
        <div class="swatch-card__color" style="background-color: var(${s.token});"></div>
        <div class="swatch-card__body">
          <span class="swatch-card__name">${escapeHtml(s.name)}</span>
          <button type="button" class="swatch-card__token" data-copy-token="${s.token}" data-copied-label="${copiedLabel}" title="${isNb ? 'Kopier CSS-variabel' : 'Copy CSS variable'}">${s.token}</button>
          <span class="swatch-card__hex">${escapeHtml(s.hex)}</span>
          <span class="swatch-card__role">${escapeHtml(s.role)}</span>
        </div>
      </div>`
    )
    .join('');

  const spacingEntries = Object.entries(tokens.spacing).map(
    ([key, rem]) => `
    <div class="spacing-row">
      <span class="mono">--space-${key}</span>
      <span class="mono" style="color: var(--color-ink-muted);">${rem}</span>
      <div class="spacing-bar" style="width: min(100%, calc(${rem} * 3.5));"></div>
    </div>`
  ).join('');

  const principles = isNb
    ? [
        { title: 'Skandinavisk redaksjonell ro', desc: 'Rikelig luft, varme papirflater og tydelig hierarki som lar faglig tyngde og relasjonelt innhold stå i sentrum.' },
        { title: 'Klinisk klarhet & tilgjengelighet', desc: 'WCAG AAA-kontrast på hovedtekst, full støtte for tastaturnavigasjon, skjermlesere og redusert bevegelse.' },
        { title: 'Tospråklig presisjon (NO / EN)', desc: 'Full glyfdekning for Æ Ø Å i både antikva og grotesk skrift, samt identisk struktur på norsk og engelsk.' },
        { title: 'Null rammeverksballast', desc: 'Ren CSS med design-tokens og statisk HTML levert fra Cloudflare Workers Static Assets med minimal lastetid.' }
      ]
    : [
        { title: 'Scandinavian Editorial Calm', desc: 'Generous whitespace, warm rag-paper surfaces, and disciplined hierarchy that let scholarship and human nuance lead.' },
        { title: 'Clinical Clarity & Accessibility', desc: 'WCAG AAA contrast on primary prose, full keyboard operability, semantic landmarks, and reduced-motion support.' },
        { title: 'Bilingual Precision (NO / EN)', desc: 'Crisp Norwegian Æ Ø Å glyph support across serif and sans faces, with symmetric bilingual architecture.' },
        { title: 'Zero Framework Bloat', desc: 'Token-driven vanilla CSS and static HTML delivered globally via Cloudflare Workers Static Assets.' }
      ];

  const principlesHtml = principles
    .map(
      (p, idx) => `
      <article class="principle-card">
        <span class="topic-card__num">0${idx + 1}</span>
        <h3>${escapeHtml(p.title)}</h3>
        <p style="font-size: 0.9125rem;">${escapeHtml(p.desc)}</p>
      </article>`
    )
    .join('');

  const bodyHtml = `
    <section class="ds-hero">
      <div class="container">
        <span class="eyebrow">${isNb ? 'Designsystem · Versjon 1.0' : 'Design System · Version 1.0'}</span>
        <h1 style="margin-top: var(--space-3);">Nordlys &amp; Papir</h1>
        <p class="lead" style="max-width: 48rem; margin-top: var(--space-4);">
          ${
            isNb
              ? 'Et redaksjonelt designsystem utviklet for forfatter og psykologspesialist Zemir Popovac. Inspirert av nordisk bokkunst, Litteraturhuset og varm faglig troverdighet.'
              : 'An editorial design system crafted for Norwegian psychologist and author Zemir Popovac. Inspired by Nordic bookmaking, literary houses, and warm clinical authority.'
          }
        </p>
        <div class="ds-hero__meta">
          <a class="btn btn--primary btn--sm" href="/design-system/tokens.json" target="_blank" rel="noopener noreferrer">
            <span>${isNb ? 'Last ned tokens.json' : 'View tokens.json'}</span>
            ${externalArrowSvg()}
          </a>
          <a class="btn btn--secondary btn--sm" href="${isNb ? '/' : '/en/'}">${isNb ? 'Tilbake til forsiden' : 'Back to Homepage'}</a>
        </div>
      </div>
    </section>

    <section class="ds-section">
      <div class="container">
        <div class="section-header">
          <span class="eyebrow">${isNb ? '01 · Prinsipper' : '01 · Principles'}</span>
          <h2>${isNb ? 'Designprinsipper' : 'Design Principles'}</h2>
        </div>
        <div class="principles-grid">
          ${principlesHtml}
        </div>
      </div>
    </section>

    <section class="ds-section section--warm">
      <div class="container">
        <div class="section-header">
          <span class="eyebrow">${isNb ? '02 · Farger' : '02 · Color Palette'}</span>
          <h2>${isNb ? 'Fargepalett og semantiske tokens' : 'Color Palette & Semantic Tokens'}</h2>
          <p class="lead">${isNb ? 'Klikk på en token for å kopiere CSS-variabelen til utklippstavlen.' : 'Click any token chip below to copy its CSS custom property.'}</p>
        </div>
        <div class="ds-grid-swatches">
          ${swatchesHtml}
        </div>
      </div>
    </section>

    <section class="ds-section">
      <div class="container">
        <div class="section-header">
          <span class="eyebrow">${isNb ? '03 · Typografi' : '03 · Typography'}</span>
          <h2>${isNb ? 'Skriftfamilie og skala' : 'Typefaces & Scale'}</h2>
          <p class="lead">${isNb ? 'Newsreader for redaksjonell varme og autoritet, Plus Jakarta Sans for klar lesbarhet, og IBM Plex Mono for ISBN, datoer og tekniske data.' : 'Newsreader brings literary warmth and authority, Plus Jakarta Sans delivers clean legibility, and IBM Plex Mono anchors ISBNs, dates, and catalog metadata.'}</p>
        </div>
        <div class="type-stack">
          <div class="type-row">
            <div class="type-row__meta">
              <strong>Display / H1</strong>
              <span class="mono">Newsreader · --text-display</span>
            </div>
            <div style="font-family: var(--font-serif); font-size: var(--text-display); line-height: 1.06; letter-spacing: -0.025em;">
              Zemir Popovac — Æ Ø Å
            </div>
          </div>
          <div class="type-row">
            <div class="type-row__meta">
              <strong>Section Heading / H2</strong>
              <span class="mono">Newsreader · --text-h2</span>
            </div>
            <div style="font-family: var(--font-serif); font-size: var(--text-h2); line-height: 1.18; letter-spacing: -0.018em;">
              Ungdomskriminalitet – veier inn og veier ut
            </div>
          </div>
          <div class="type-row">
            <div class="type-row__meta">
              <strong>Card Title / H3</strong>
              <span class="mono">Newsreader · --text-h3</span>
            </div>
            <div style="font-family: var(--font-serif); font-size: var(--text-h3); line-height: 1.28;">
              Barn som utøver vold: Fra normalpsykologi til patologi
            </div>
          </div>
          <div class="type-row">
            <div class="type-row__meta">
              <strong>Body / UI</strong>
              <span class="mono">Plus Jakarta Sans · --text-body</span>
            </div>
            <p style="margin: 0; max-width: 60ch;">
              ${
                isNb
                  ? '«Den minste bestanddelen i et samfunn er ikke et individ, det er en relasjon.» Lesbar brødtekst med romslig linjehøyde (1.68) og høy kontrast.'
                  : '“The smallest unit of a society is not an individual — it is a relationship.” Comfortable body copy with generous 1.68 line-height and AAA contrast.'
              }
            </p>
          </div>
          <div class="type-row">
            <div class="type-row__meta">
              <strong>Catalog Metadata</strong>
              <span class="mono">IBM Plex Mono · 0.8125rem</span>
            </div>
            <div class="mono">ISBN 978-82-450-6430-8 · 22.09.2026 · FAGBOKFORLAGET</div>
          </div>
        </div>
      </div>
    </section>

    <section class="ds-section section--warm">
      <div class="container">
        <div class="section-header">
          <span class="eyebrow">${isNb ? '04 · Komponenter' : '04 · Components'}</span>
          <h2>${isNb ? 'Interaktive komponenter' : 'Interactive Component Specimens'}</h2>
        </div>

        <div class="specimen-box">
          <div>
            <p class="eyebrow" style="margin-bottom: var(--space-3);">${isNb ? 'Knapper og bokhandlerlenker' : 'Buttons & Retailer Actions'}</p>
            <div class="specimen-row">
              <a class="btn btn--primary" href="#components-demo">${isNb ? 'Primærhandling' : 'Primary Action'}</a>
              <a class="btn btn--accent" href="#components-demo">${isNb ? 'Fremhevet' : 'Accent Action'}</a>
              <a class="btn btn--secondary" href="#components-demo">${isNb ? 'Sekundær' : 'Secondary'}</a>
              <a class="btn btn--ghost" href="#components-demo">${isNb ? 'Tekstknapp' : 'Ghost Action'}</a>
              <a class="retailer-link retailer-link--primary" href="#components-demo"><span>Fagbokforlaget</span>${externalArrowSvg()}</a>
              <a class="retailer-link" href="#components-demo"><span>Norli</span>${externalArrowSvg()}</a>
            </div>
          </div>

          <div id="components-demo">
            <p class="eyebrow" style="margin-bottom: var(--space-3);">${isNb ? 'Merker og status' : 'Badges & Status'}</p>
            <div class="specimen-row">
              <span class="badge badge--terracotta">${isNb ? 'Ny utgivelse · 2026' : 'New Release · 2026'}</span>
              <span class="badge badge--sage">${isNb ? 'Kommende' : 'Upcoming'}</span>
              <span class="badge badge--fjord">${isNb ? 'Bokbad' : 'Author Talk'}</span>
              <span class="badge badge--neutral">${isNb ? 'Tidligere' : 'Past'}</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="ds-section">
      <div class="container">
        <div class="section-header">
          <span class="eyebrow">${isNb ? '05 · Mellomrom' : '05 · Spacing Scale'}</span>
          <h2>${isNb ? '4px rytmeskala' : '4px Spatial Rhythm Scale'}</h2>
        </div>
        <div class="spacing-list">
          ${spacingEntries}
        </div>
      </div>
    </section>
  `;

  return renderDocument({
    lang,
    title,
    description,
    canonicalPath: isNb ? '/design-system/' : '/en/design-system/',
    nbPath: '/design-system/',
    enPath: '/en/design-system/',
    activePage: 'design-system',
    extraCss: '/styles/design-system.css',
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
    activePage: 'not-found',
    bodyHtml: `
      <section class="section">
        <div class="container container--narrow" style="text-align: center; display: grid; gap: var(--space-5); justify-items: center;">
          <span class="eyebrow">404</span>
          <h1>Siden ble ikke funnet</h1>
          <p class="lead">Beklager, vi fant ikke siden du spurte etter. / Sorry, we could not find the page you requested.</p>
          <div class="hero__actions" style="justify-content: center;">
            <a class="btn btn--primary" href="/">Til norsk forside</a>
            <a class="btn btn--secondary" href="/en/">Go to English homepage</a>
          </div>
        </div>
      </section>
    `
  });
}

function buildSitemap() {
  const routes = ['/', '/en/', '/design-system/', '/en/design-system/'];
  const urls = routes
    .map(
      (route) => `  <url>
    <loc>${route}</loc>
    <lastmod>2026-12-10</lastmod>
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

// Copy static assets, CSS, JS, and design tokens
copyRecursive(path.join(rootDir, 'public'), distDir);
copyRecursive(path.join(__dirname, 'styles'), path.join(distDir, 'styles'));
copyRecursive(path.join(__dirname, 'scripts'), path.join(distDir, 'scripts'));
copyRecursive(
  path.join(rootDir, 'design-system/tokens.json'),
  path.join(distDir, 'design-system/tokens.json')
);

// Render bilingual HTML pages
writeHtml('index.html', renderHomePage('nb'));
writeHtml('en/index.html', renderHomePage('en'));
writeHtml('design-system/index.html', renderDesignSystemPage('nb'));
writeHtml('en/design-system/index.html', renderDesignSystemPage('en'));
writeHtml('404.html', renderNotFoundPage());
writeHtml('sitemap.xml', buildSitemap());

console.log('Built static site to dist/: /, /en/, /design-system/, /en/design-system/, /404.html, /sitemap.xml');
