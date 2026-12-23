import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderMarkdown } from './markdown.mjs';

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
const faviconVer = crypto
  .createHash('sha256')
  .update(fs.readFileSync(path.join(rootDir, 'public/favicon.svg')))
  .digest('hex')
  .slice(0, 8);
const heroPortrait = Buffer.from(fs.readFileSync(path.join(__dirname, 'data/hero-portrait.webp.base64'), 'utf8'), 'base64');
const portraitVer = crypto
  .createHash('sha256')
  .update(heroPortrait)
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

const icons = {
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  external: 'M5 19 19 5M6 5h13v13',
  down: 'm6 9 6 6 6-6',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2c-5.3 5.3-5.3 14.7 0 20 5.3-5.3 5.3-14.7 0-20Z',
  book: 'M12 6Q7 3 2 4.5v14Q7 17 12 20q5-3 10-1.5v-14Q17 3 12 6v14',
  calendar: 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7 3v4m10-4v4M3 10h18',
  pin: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  headphones: 'M3 18v-6a9 9 0 0 1 18 0v6M3 18a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3v5Zm18 0a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3v5Z',
  search: 'M17 11a6 6 0 1 1-12 0 6 6 0 1 1 12 0ZM15.5 15.5 20 20',
};

function icon(name, size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
}

function laurel() {
  return `<svg width="20" height="30" viewBox="0 0 20 30" aria-hidden="true" fill="currentColor">
    <path d="M17 29Q-3 19 10 5" stroke="currentColor" stroke-width="1" fill="none"/>
    <path d="M8 8Q9 2 15 1 13 6 8 8M6 12Q2 8 5 4 8 8 6 12M6 14Q7 9 13 8 11 13 6 14M5 18Q0 16 1 10 5 13 5 18M6 20Q5 15 11 13 10 18 6 20M9 24Q3 24 1 18 7 19 9 24M11 25Q8 21 12 18 14 21 11 25M15 28Q10 31 6 26 11 25 15 28M16 28Q12 25 15 21 18 23 16 28"/>
  </svg>`;
}

// Key order is the navigation order (header and footer). "about" stays last, furthest right.
const sectionIds = {
  nb: { books: 'boker', articles: 'artikler', podcast: 'podkast', events: 'arrangementer', speaking: 'foredrag', about: 'om' },
  en: { books: 'books', articles: 'articles', podcast: 'podcast', events: 'events', speaking: 'speaking', about: 'about' },
};

const paths = {
  nb: { home: '/', articles: '/artikler/', search: '/sok/' },
  en: { home: '/en/', articles: '/en/articles/', search: '/en/search/' },
};

// Items per page in paginated lists (archive, podcast, events, search results).
const PAGE_SIZE = { articles: 10, podcast: 6, events: 6, search: 10 };

// Podcast episodes live in articles.json alongside other media; they are identified by type label.
const isPodcast = (item) => item.en.typeLabel === 'Podcast';
const podcasts = articles.filter(isPodcast);

// Articles with a "mirror" object are republished on this site; the rest link out to the publisher.
const mirrored = articles.filter((item) => item.mirror);
const articlePath = (article, lang) => `${paths[lang].articles}${article.id}/`;
const sourceUrl = (article, lang) => (lang === 'en' && article.urlEn ? article.urlEn : article.url);
const articleHref = (article, lang) => (article.mirror ? articlePath(article, lang) : sourceUrl(article, lang));

// The text to show in one language: its own version if there is one, otherwise the original.
function articleText(article, lang) {
  const { originalLang } = article.mirror;
  const file = (l) => path.join(__dirname, 'content/articles', `${article.id}.${l}.md`);
  const textLang = fs.existsSync(file(lang)) ? lang : originalLang;
  // An English edition the publisher released itself (urlEn) is a source text, not our translation.
  const isTranslation = textLang !== originalLang && !(textLang === 'en' && article.urlEn);
  return { textLang, isTranslation, source: fs.readFileSync(file(textLang), 'utf8') };
}

function renderHeader(lang, { nbPath, enPath, activeNav }) {
  const t = site[lang];
  const onSearchPage = activeNav === 'search';
  const homeHref = lang === 'nb' ? '/' : '/en/';
  const links = Object.entries(sectionIds[lang]).map(([key, id]) => {
    const current = key === activeNav;
    // Inside an article the menu item leads back to the archive.
    const inArticle = current && key === 'articles';
    const href = inArticle ? paths[lang].articles : current ? (lang === 'nb' ? nbPath : enPath) : `${homeHref}#${id}`;
    const ariaCurrent = inArticle && (lang === 'nb' ? nbPath : enPath) !== href ? 'true' : 'page';
    return `<li><a id="nav-link-${key}" class="site-nav__link${current ? ' is-active' : ''}" href="${href}"
      data-nb="${sectionIds.nb[key]}" data-en="${sectionIds.en[key]}"${current ? ` aria-current="${ariaCurrent}"` : ''}>${escapeHtml(t.nav[key])}</a></li>`;
  });

  return `
  <header class="site-header">
    <div class="container site-header__inner">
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
          ${links.join('\n          ')}
        </ul>
      </nav>

      <div class="site-header__tools">
        <a id="header-search-link" class="header-search${onSearchPage ? ' is-active' : ''}" href="${paths[lang].search}"
          aria-label="${escapeHtml(t.searchPage.inputLabel)}" title="${escapeHtml(t.searchPage.navLabel)}"${onSearchPage ? ' aria-current="page"' : ''}>
          ${icon('search', 20)}
        </a>
        <div class="lang-toggle" role="group" aria-label="${lang === 'nb' ? 'Velg språk' : 'Choose language'}">
          ${icon('globe')}
          <a id="lang-switch-nb" href="${nbPath}" hreflang="nb" lang="nb" aria-label="NO — Norsk" ${lang === 'nb' ? 'aria-current="true"' : ''}>NO</a>
          <span class="lang-toggle__sep" aria-hidden="true">/</span>
          <a id="lang-switch-en" href="${enPath}" hreflang="en" lang="en" aria-label="EN — English" ${lang === 'en' ? 'aria-current="true"' : ''}>EN</a>
        </div>
      </div>
    </div>
  </header>`;
}

function renderFooter(lang, { nbPath = '/', enPath = '/en/' } = {}) {
  const t = site[lang];
  const homeHref = lang === 'nb' ? '/' : '/en/';
  const articlesHref = lang === 'nb' ? '/artikler/' : '/en/articles/';
  const footerLinks = Object.entries(sectionIds[lang]).map(([key, id]) => {
    const href = key === 'articles' ? articlesHref : `${homeHref}#${id}`;
    return `<li><a href="${href}">${escapeHtml(t.nav[key])}</a></li>`;
  });
  footerLinks.push(`<li><a href="${paths[lang].search}">${escapeHtml(t.searchPage.navLabel)}</a></li>`);

  return `
  <footer class="site-footer">
    <div class="container footer-inner">
      <span><a href="${escapeHtml(t.footer.copyrightUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t.footer.copyright)}</a></span>

      <ul class="footer-links">
        ${footerLinks.join('\n        ')}
      </ul>

      <div class="footer-right">
        <a class="footer-social" href="${site.author.linkedinUrl}" target="_blank" rel="noopener noreferrer">LinkedIn ${icon('external', 14)}</a>
        <a href="#top">${escapeHtml(t.footer.backToTop)}</a>
        <div class="lang-toggle">
          <a href="${nbPath}" hreflang="nb" ${lang === 'nb' ? 'aria-current="true"' : ''}>NO</a>
          <span class="lang-toggle__sep" aria-hidden="true">/</span>
          <a href="${enPath}" hreflang="en" ${lang === 'en' ? 'aria-current="true"' : ''}>EN</a>
        </div>
      </div>
    </div>
  </footer>`;
}

function renderDocument({ lang, title, description, canonicalPath, nbPath, enPath, activeNav = '', jsonLd, bodyHtml, noindex = false, canonicalUrl = '', ogType = 'website' }) {
  const t = site[lang];
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-PR4NXM7Z"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
  </script>
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  ${noindex ? '<meta name="robots" content="noindex, follow" />' : ''}
  <link rel="icon" href="/favicon.svg?v=${faviconVer}" type="image/svg+xml" />
  <link rel="canonical" href="${escapeHtml(canonicalUrl || `${SITE_ORIGIN}${canonicalPath}`)}" />
  ${canonicalUrl ? '' : `<link rel="alternate" hreflang="nb" href="${SITE_ORIGIN}${nbPath}" />
  <link rel="alternate" hreflang="en" href="${SITE_ORIGIN}${enPath}" />
  <link rel="alternate" hreflang="x-default" href="${SITE_ORIGIN}${nbPath}" />`}
  <meta property="og:type" content="${ogType}" />
  <meta property="og:url" content="${SITE_ORIGIN}${canonicalPath}" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:image" content="${SITE_ORIGIN}/images/zemir-popovac.webp?v=${portraitVer}" />
  <meta property="og:locale" content="${lang === 'nb' ? 'nb_NO' : 'en_US'}" />
  <link rel="preload" href="/fonts/newsreader-latin-standard-normal.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="preload" href="/fonts/plus-jakarta-sans-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="stylesheet" href="/styles/tokens.css?v=${cssVer.tokens}" />
  <link rel="stylesheet" href="/styles/base.css?v=${cssVer.base}" />
  <link rel="stylesheet" href="/styles/layout.css?v=${cssVer.layout}" />
  <link rel="stylesheet" href="/styles/components.css?v=${cssVer.components}" />
  ${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>` : ''}
</head>
<body id="top" data-pagination="${escapeHtml(JSON.stringify(t.pagination))}">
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
  const href = articleHref(article, lang);
  const linkTarget = article.mirror ? '' : ' target="_blank" rel="noopener noreferrer"';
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
      <article class="article-row"${filterAttrs}>
        <div class="article-source">
          <time datetime="${escapeHtml(article.isoDate)}">${escapeHtml(a.dateDisplay)}</time>
          <span>${escapeHtml(a.typeLabel)}</span>
        </div>
        <div class="article-main">
          <span class="article-publication">${escapeHtml(article.publication)}</span>
          <h3>
            <a class="article-title-link" id="article-link-${escapeHtml(article.id)}" href="${escapeHtml(href)}"${linkTarget}>${escapeHtml(a.title)}<span class="sr-only"> — ${escapeHtml(a.cta)}</span></a>
          </h3>
          ${showSummary && a.summary ? `<p class="article-summary">${escapeHtml(a.summary)}</p>` : ''}
        </div>
        <span class="article-action" aria-hidden="true">${escapeHtml(a.cta)} ${icon(article.mirror ? 'arrow' : 'external')}</span>
      </article>`;
}

function renderHomePage(lang) {
  const t = site[lang];
  const anchors = sectionIds[lang];

  // Source data is newest first. Show the next date first for upcoming talks.
  const upcoming = events.filter((e) => e.status === 'upcoming').reverse();
  const past = events.filter((e) => e.status === 'past');

  const booksHtml = books
    .map((book) => {
      const b = book[lang];
      const titleLine = b.translatedTitle
        ? `<h3>${escapeHtml(b.translatedTitle)}</h3><p class="book-subtitle" lang="nb">${escapeHtml(b.title)} — ${escapeHtml(b.subtitle)}</p>`
        : `<h3>${escapeHtml(b.title)}</h3><p class="book-subtitle">${escapeHtml(b.subtitle)}</p>`;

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
            ${icon('external', 16)}
          </a>`
        )
        .join('');

      return `
      <article class="book-item" id="book-${book.id}">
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
            <span class="${book.featured ? 'book-meta__new' : ''}">${escapeHtml(book.featured ? b.badge : book.year)}</span>
            <span>${escapeHtml(book.publisher)}</span>
          </div>
          <div class="book-title-group">${titleLine}</div>
          <p class="book-summary">${escapeHtml(b.summary)}</p>
          <details class="book-buy">
            <summary>${escapeHtml(t.booksSection.buyLabel)} ${icon('down', 16)}</summary>
            <div class="book-buy__links">${retailersHtml}</div>
            <p class="book-specs">${book.pages} ${escapeHtml(t.booksSection.pagesSuffix)} · ISBN ${escapeHtml(book.isbn)}</p>
          </details>
        </div>
      </article>`;
    })
    .join('');

  const eventsHtml = [...upcoming, ...past]
    .map((ev) => {
      const e = ev[lang];
      const isUpcoming = ev.status === 'upcoming';

      return `
      <article class="event-row" data-event-status="${ev.status}">
        <time class="event-date" datetime="${ev.isoDate}">
          <span>${escapeHtml(e.dayNum)}</span> ${escapeHtml(e.monthYear)}
        </time>

        <div class="event-main">
          <h3>${escapeHtml(e.title)}</h3>
          ${isUpcoming ? `<span class="event-badge">${escapeHtml(t.eventsSection.upcomingBadge)}</span>` : ''}
          <span class="event-venue">${escapeHtml(e.venue)}</span>
        </div>

        <span class="event-city">${icon('pin', 16)} ${escapeHtml(e.city)}</span>
        <a
          aria-label="${escapeHtml(e.cta)} — ${escapeHtml(e.title)}"
          class="event-action"
          id="event-link-${ev.id}"
          href="${ev.url}"
          target="_blank"
          rel="noopener noreferrer"
        >
          <span>${escapeHtml(e.cta)}</span>
          ${icon('external', 16)}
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
      <article class="topic-item">
        <span class="topic-item__num">${escapeHtml(topic.num)}</span>
        <h3 class="topic-item__title">${escapeHtml(topic.title)}</h3>
        <p class="topic-item__desc">${escapeHtml(topic.desc)}</p>
      </article>`
    )
    .join('');

  const f = t.speakingSection.form;
  const contactId = lang === 'nb' ? 'kontakt' : 'contact';
  const contactHtml = `
        <div class="contact-block" id="${contactId}">
          <div class="contact-block__intro">
            <h3 id="heading-contact">${escapeHtml(f.heading)}</h3>
            <p>${escapeHtml(f.intro)}</p>
            <dl class="contact-direct">
              <div>
                <dt>${escapeHtml(f.emailLabel)}</dt>
                <dd><a href="mailto:${site.author.email}">${escapeHtml(site.author.email)}</a></dd>
              </div>
              <div>
                <dt>${escapeHtml(f.phoneLabel)}</dt>
                <dd><a href="tel:${site.author.phone}">${escapeHtml(site.author.phoneDisplay)}</a></dd>
              </div>
            </dl>
          </div>

          <form class="contact-form" action="${site.contactForm.endpoint}" method="post" aria-labelledby="heading-contact"
            data-contact-form
            data-sitekey="${escapeHtml(site.contactForm.turnstileSiteKey)}"
            data-msg-sending="${escapeHtml(f.sending)}"
            data-msg-success="${escapeHtml(f.success)}"
            data-msg-error="${escapeHtml(f.error)}"
            data-msg-verify="${escapeHtml(f.verify)}">
            <input type="hidden" name="lang" value="${lang}" />
            <div class="contact-form__hp" aria-hidden="true">
              <label for="contact-website">Website</label>
              <input id="contact-website" name="website" type="text" tabindex="-1" autocomplete="off" />
            </div>
            <div class="field field--full">
              <label for="contact-name">${escapeHtml(f.nameField)}</label>
              <input id="contact-name" name="name" type="text" autocomplete="name" required maxlength="100" />
            </div>
            <div class="field">
              <label for="contact-email">${escapeHtml(f.emailField)}</label>
              <input id="contact-email" name="email" type="email" autocomplete="email" required maxlength="200" />
            </div>
            <div class="field">
              <label for="contact-phone">${escapeHtml(f.phoneField)} <span class="field__optional">(${escapeHtml(f.optional)})</span></label>
              <input id="contact-phone" name="phone" type="tel" autocomplete="tel" maxlength="40" />
            </div>
            <div class="field field--full">
              <label for="contact-message">${escapeHtml(f.messageField)}</label>
              <textarea id="contact-message" name="message" rows="6" required maxlength="5000"></textarea>
            </div>
            <div class="contact-form__turnstile field--full" data-turnstile></div>
            <div class="contact-form__footer field--full">
              <button type="submit" class="btn-editorial contact-form__submit">${escapeHtml(f.submit)}</button>
              <p class="contact-form__privacy">${escapeHtml(f.privacy)}</p>
            </div>
            <p class="contact-form__status field--full" role="status" aria-live="polite" hidden></p>
          </form>
        </div>`;

  const bodyHtml = `
    <section class="hero">
      <div class="container hero__grid">
        <div class="hero__copy">
          <a class="hero__award" href="${site.author.awardArticleUrl}" target="_blank" rel="noopener noreferrer">
            ${laurel()} ${escapeHtml(t.hero.award)} ${laurel()}
          </a>
          <h1>${escapeHtml(site.author.name)}</h1>
          <p class="hero__subtitle">${escapeHtml(t.hero.subtitle)}</p>
          <p class="lead hero__lead">${escapeHtml(t.hero.lead)}</p>
          <div class="hero__actions">
            <a class="btn-editorial" id="hero-cta-books" href="#${anchors.books}">${icon('book', 20)} ${escapeHtml(t.hero.primaryCta)}</a>
            <a class="btn-editorial btn-editorial--outline" id="hero-cta-events" href="#${anchors.events}">${icon('calendar', 20)} ${escapeHtml(t.hero.secondaryCta)}</a>
          </div>
        </div>

        <figure class="hero__portrait">
          <img fetchpriority="high" src="/images/zemir-popovac.webp?v=${portraitVer}" alt="${escapeHtml(t.hero.imageAlt)}" width="720" height="1080" />
        </figure>
      </div>
    </section>

    <section class="section" id="${anchors.books}" aria-labelledby="heading-books">
      <div class="container">
        <div class="section-header section-header--split">
          <h2 id="heading-books">${escapeHtml(t.booksSection.title)}</h2>
          <a class="link-editorial" href="${site.author.fagbokforlagetUrl}" target="_blank" rel="noopener noreferrer">
            <span>${escapeHtml(t.booksSection.allAuthorBooksLabel)}</span>
            ${icon('external', 16)}
          </a>
        </div>

        <div class="books-gallery">
          ${booksHtml}
        </div>
      </div>
    </section>

    <section class="section section--tint" id="${anchors.articles}" aria-labelledby="heading-articles">
      <div class="container">
        <div class="section-header section-header--split">
          <h2 id="heading-articles">${escapeHtml(t.articlesSection.title)}</h2>
          <a class="link-editorial" id="home-articles-archive-link" href="${lang === 'nb' ? '/artikler/' : '/en/articles/'}">
            <span>${escapeHtml(t.articlesSection.viewAllLabel)} (${articles.length})</span> ${icon('arrow')}
          </a>
        </div>

        <div class="articles-table">
          ${articles
            .filter((item) => item.featured && !isPodcast(item))
            .map((item) => renderArticleRow(item, lang, { showSummary: false, filterable: false }))
            .join('')}
        </div>
      </div>
    </section>

    <section class="section" id="${anchors.podcast}" aria-labelledby="heading-podcast">
      <div class="container">
        <div class="section-header section-header--split">
          <div class="section-header__stack">
            <h2 id="heading-podcast">${escapeHtml(t.podcastSection.title)}</h2>
            <p class="section-header__lead">${escapeHtml(t.podcastSection.lead)}</p>
          </div>
          <span class="section-header__meta">${icon('headphones', 16)} ${podcasts.length} ${escapeHtml(t.podcastSection.countSuffix)}</span>
        </div>

        <div class="articles-table podcast-list" id="podcast-list" data-paginate="${PAGE_SIZE.podcast}">
          ${podcasts.map((item) => renderArticleRow(item, lang, { showSummary: true, filterable: false })).join('')}
        </div>
      </div>
    </section>

    <section class="section section--tint" id="${anchors.events}" aria-labelledby="heading-events">
      <div class="container">
        <div class="section-header section-header--split">
          <h2 id="heading-events">${escapeHtml(t.eventsSection.title)}</h2>

          <div class="filter-tabs" role="group" aria-label="${lang === 'nb' ? 'Filtrer arrangementer' : 'Filter events'}">
            <button type="button" class="filter-tab" id="filter-events-all" data-event-filter="all" aria-pressed="${!upcoming.length}">
              <span>${escapeHtml(t.eventsSection.filters.all)}</span>
              <span class="filter-tab__count">${events.length}</span>
            </button>
            <button type="button" class="filter-tab" id="filter-events-upcoming" data-event-filter="upcoming" aria-pressed="${upcoming.length > 0}">
              <span>${escapeHtml(t.eventsSection.filters.upcoming)}</span>
              <span class="filter-tab__count">${upcoming.length}</span>
            </button>
            <button type="button" class="filter-tab" id="filter-events-past" data-event-filter="past" aria-pressed="false">
              <span>${escapeHtml(t.eventsSection.filters.past)}</span>
              <span class="filter-tab__count">${past.length}</span>
            </button>
          </div>
        </div>

        <div class="events-table" id="events-list" data-paginate="${PAGE_SIZE.events}">
          ${eventsHtml}
        </div>
        <p id="events-empty-state" class="empty-state" role="status" hidden>
          ${escapeHtml(t.eventsSection.emptyUpcoming)}
        </p>
      </div>
    </section>

    <div class="quote-band">
      <div class="container">
        <blockquote class="quote-band__inner">
          <p class="quote-band__text">${escapeHtml(t.hero.quote)}</p>
          <footer class="quote-band__source">
            <a href="${site.author.awardArticleUrl}" target="_blank" rel="noopener noreferrer">${escapeHtml(t.hero.quoteLinkLabel)} ${icon('external', 16)}</a>
          </footer>
        </blockquote>
      </div>
    </div>

    <section class="section" id="${anchors.speaking}" aria-labelledby="heading-speaking">
      <div class="container">
        <div class="section-header">
          <h2 id="heading-speaking">${escapeHtml(t.speakingSection.title)}</h2>
        </div>

        <div class="speaking-grid">
          <div class="topics-grid">
            ${topicsHtml}
          </div>

          <figure class="speaking-portrait">
            <img src="/images/zemir-speaking-portrait.webp?v=1c51034e" width="720" height="1080" loading="lazy" decoding="async" alt="${escapeHtml(t.hero.imageAlt)}">
            <figcaption>${lang === 'nb' ? 'Foto' : 'Photo'}: Jan Inge Haga</figcaption>
          </figure>
        </div>
        ${contactHtml}
      </div>
    </section>

    <section class="section section--tint" id="${anchors.about}" aria-labelledby="heading-about">
      <div class="container about-grid">
        <div style="display: grid; gap: var(--space-5);">
          <span class="eyebrow">${escapeHtml(t.aboutSection.eyebrow)}</span>
          <h2 id="heading-about">${escapeHtml(t.aboutSection.title)}</h2>
          <div class="about-prose">
            ${aboutParagraphsHtml}
          </div>
        </div>

        <aside class="about-aside" aria-label="${escapeHtml(t.aboutSection.credentialsEyebrow)}">
          <span class="eyebrow">${escapeHtml(t.aboutSection.credentialsEyebrow)}</span>
          <ul class="credentials-index">
            ${credentialsHtml}
          </ul>
        </aside>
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
        email: `mailto:${site.author.email}`,
        telephone: site.author.phone,
        sameAs: [site.author.linkedinUrl, site.author.fagbokforlagetUrl, site.author.norliAuthorUrl, site.author.arkAuthorUrl]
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

    <section class="section archive-body" aria-label="${escapeHtml(a.archiveTitle)}">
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

        <div class="archive-groups" id="articles-list" data-paginate="${PAGE_SIZE.articles}">
          ${articlesGroupsHtml}
        </div>

        <p id="articles-empty-state" class="empty-state" role="status" hidden>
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
          url: item.mirror ? `${SITE_ORIGIN}${articlePath(item, lang)}` : sourceUrl(item, lang),
          ...articleCredits(item)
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

// schema.org credits: the real authors where known, and Zemir as the subject of interviews and press.
function articleCredits(item) {
  const zemir = { '@type': 'Person', name: 'Zemir Popovac' };
  const authors = item.mirror?.authors ?? (item.category === 'authored' ? [zemir.name] : []);
  return {
    ...(authors.length > 0 && {
      author: authors.map((name) => ({ '@type': item.mirror?.authorType ?? 'Person', name }))
    }),
    ...(item.category === 'interview' && { about: zemir })
  };
}

const monthYear = (article, lang) =>
  new Intl.DateTimeFormat(lang === 'nb' ? 'nb-NO' : 'en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(article.isoDate));

function renderArticlePage(article, lang) {
  const t = site[lang].articlePage;
  const a = article[lang];
  const { authors, originalLang, permission, via } = article.mirror;
  const { textLang, isTranslation, source } = articleText(article, lang);
  const original = sourceUrl(article, lang);
  const language = t.languages[originalLang];
  const originalTitle = article.mirror.originalTitle ?? article[originalLang]?.title;
  const byline = authors.length > 1 ? `${authors.slice(0, -1).join(', ')} ${t.and} ${authors.at(-1)}` : authors[0];
  const published = `${escapeHtml(article.publication)}, ${escapeHtml(monthYear(article, lang))}`;

  const notes = [
    isTranslation || (textLang !== lang && originalTitle !== a.title)
      ? `${escapeHtml(t.originalTitle)} <cite lang="${originalLang}">${escapeHtml(originalTitle)}</cite>.`
      : '',
    via ? `${escapeHtml(t.via)} <a href="${escapeHtml(via.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(via.name)}</a>.` : '',
    permission === 'publisher' ? escapeHtml(t.withPermission) : '',
    textLang !== lang ? escapeHtml(t.notTranslated.replace('{language}', language)) : '',
  ].filter(Boolean);

  // Our own translations are made with AI, so every one of them carries this disclaimer above and below the text.
  const aiDisclaimer = isTranslation
    ? `<p class="ai-disclaimer"><strong>${escapeHtml(t.aiTranslationLabel)}</strong> ${escapeHtml(t.aiTranslation.replace('{language}', language))}${
        originalLang === 'nb' ? ` <a href="${articlePath(article, 'nb')}" hreflang="nb">${escapeHtml(t.readInOriginalLanguage)}</a>.` : ''
      }</p>`
    : '';

  const bodyHtml = `
    <article>
      <header class="archive-hero">
        <div class="container archive-hero__inner article-header">
          <a class="archive-back" href="${paths[lang].articles}">${escapeHtml(t.backLabel)}</a>
          <span class="eyebrow">${escapeHtml(a.typeLabel)}</span>
          <h1>${escapeHtml(a.title)}</h1>
          <p class="article-byline">${escapeHtml(t.byline)} ${escapeHtml(byline)} · ${published}</p>
        </div>
      </header>

      <div class="section article-body">
        <div class="container container--narrow">
          <aside class="source-box" aria-label="${escapeHtml(t.sourceLabel)}">
            <div>
              <p><strong>${escapeHtml(t.publishedIn)}</strong> ${published}.</p>
              ${notes.length > 0 ? `<p>${notes.join(' ')}</p>` : ''}
              ${aiDisclaimer}
            </div>
            <a class="btn-editorial" id="article-source-link" href="${escapeHtml(original)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t.readOriginal)} ${icon('external', 16)}</a>
          </aside>

          <div class="article-prose" lang="${textLang}">
            ${renderMarkdown(source)}
          </div>

          <footer class="article-footer">
            ${aiDisclaimer}
            <p>${escapeHtml(t.sourceLabel)}: ${escapeHtml(byline)}, <cite lang="${originalLang}">${escapeHtml(originalTitle)}</cite>, ${published}. <a href="${escapeHtml(original)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t.readOriginal)}</a></p>
            <a class="link-editorial" href="${paths[lang].articles}">${escapeHtml(t.backLabel)}</a>
          </footer>
        </div>
      </div>
    </article>
  `;

  return renderDocument({
    lang,
    title: `${a.title} — ${article.publication}`,
    description: a.summary,
    canonicalPath: articlePath(article, lang),
    // Copies of a published text point search engines to the publisher; only our own translations rank here.
    canonicalUrl: isTranslation ? '' : original,
    nbPath: articlePath(article, 'nb'),
    enPath: articlePath(article, 'en'),
    activeNav: 'articles',
    ogType: 'article',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: a.title,
      description: a.summary,
      datePublished: article.isoDate,
      inLanguage: textLang,
      url: `${SITE_ORIGIN}${articlePath(article, lang)}`,
      publisher: { '@type': 'Organization', name: article.publication },
      isBasedOn: original,
      ...articleCredits(article)
    },
    bodyHtml
  });
}

// Everything the site search can find, in one language. Kept small: it is inlined in the search page.
function buildSearchIndex(lang) {
  const t = site[lang];
  const s = t.searchPage;
  const anchors = sectionIds[lang];
  const home = paths[lang].home;
  const other = lang === 'nb' ? 'en' : 'nb';
  const entries = [];

  for (const book of books) {
    const b = book[lang];
    entries.push({
      type: s.types.book,
      title: b.translatedTitle || b.title,
      meta: `${book.publisher} · ${book.year}`,
      summary: b.summary,
      url: `${home}#book-${book.id}`,
      date: book.releaseDate,
      boost: 2, // books are the main work: list them first among equally good matches
      keywords: [book.nb.title, book.nb.subtitle, book.en.translatedTitle, book.isbn].filter(Boolean).join(' '),
    });
  }

  for (const item of articles) {
    const a = item[lang];
    entries.push({
      type: a.typeLabel,
      title: a.title,
      meta: `${item.publication} · ${a.dateDisplay}`,
      summary: a.summary || '',
      url: articleHref(item, lang),
      external: !item.mirror,
      date: item.isoDate,
      keywords: [item[other].title, item[other].typeLabel, String(item.year), t.articlesSection.filters[item.category]]
        .filter(Boolean)
        .join(' '),
    });
  }

  for (const ev of events) {
    const e = ev[lang];
    entries.push({
      type: ev.status === 'upcoming' ? s.types.upcomingEvent : s.types.event,
      title: e.title,
      meta: `${e.dayNum} ${e.monthYear} · ${e.city}`,
      summary: e.venue,
      url: ev.url,
      external: true,
      date: ev.isoDate,
      keywords: [ev[other].title, ev[other].venue, ev.isoDate.slice(0, 4)].join(' '),
    });
  }

  for (const topic of t.speakingSection.topics) {
    entries.push({
      type: s.types.topic,
      title: topic.title,
      meta: t.speakingSection.title,
      summary: topic.desc,
      url: `${home}#${anchors.speaking}`,
      keywords: t.nav.speaking,
    });
  }

  entries.push({
    type: t.nav.about,
    title: t.aboutSection.title,
    meta: t.aboutSection.eyebrow,
    summary: t.aboutSection.paragraphs[0],
    url: `${home}#${anchors.about}`,
    keywords: [
      ...t.aboutSection.paragraphs.slice(1),
      t.aboutSection.award.title,
      ...t.aboutSection.credentials.map((c) => c.value),
    ].join(' '),
  });

  return entries;
}

function renderSearchPage(lang) {
  const t = site[lang];
  const s = t.searchPage;
  const searchPath = paths[lang].search;
  // "<" is escaped so no index text can close the script element early.
  const indexJson = JSON.stringify(buildSearchIndex(lang)).replace(/</g, '\\u003c');

  const bodyHtml = `
    <section class="archive-hero">
      <div class="container archive-hero__inner">
        <a class="archive-back" href="${paths[lang].home}">${escapeHtml(t.articlesSection.backHomeLabel)}</a>
        <span class="eyebrow">${escapeHtml(s.eyebrow)}</span>
        <h1>${escapeHtml(s.title)}</h1>
        <p class="lead archive-hero__lead">${escapeHtml(s.lead)}</p>
      </div>
    </section>

    <section class="section archive-body" aria-label="${escapeHtml(s.title)}">
      <div class="container">
        <form class="site-search" role="search" action="${searchPath}" method="get" data-site-search
          data-msg-prompt="${escapeHtml(s.prompt)}"
          data-msg-one="${escapeHtml(s.resultsOne)}"
          data-msg-many="${escapeHtml(s.resultsMany)}"
          data-msg-empty="${escapeHtml(s.empty)}">
          <div class="archive-search-wrap site-search__field">
            ${icon('search', 16)}
            <label class="sr-only" for="site-search-input">${escapeHtml(s.inputLabel)}</label>
            <input
              type="search"
              id="site-search-input"
              name="q"
              class="archive-search"
              placeholder="${escapeHtml(s.placeholder)}"
              autocomplete="off"
              enterkeyhint="search"
            />
          </div>
          <button type="submit" class="btn-editorial site-search__submit">${escapeHtml(s.submit)}</button>
        </form>

        <noscript>
          <p class="empty-state">${escapeHtml(s.noscript)}
            <a href="${paths[lang].articles}">${escapeHtml(t.articlesSection.archiveTitle)}</a></p>
        </noscript>

        <p class="archive-count-line" id="search-status" aria-live="polite"></p>

        <div class="articles-table search-results" id="search-results" data-paginate="${PAGE_SIZE.search}" hidden></div>

        <p class="site-search__archive-link" id="search-archive-link" hidden>
          <a class="link-editorial" href="${paths[lang].articles}">
            <span>${escapeHtml(t.articlesSection.viewAllLabel)} (${articles.length})</span> ${icon('arrow')}
          </a>
        </p>
      </div>
    </section>
    <script type="application/json" id="search-index">${indexJson}</script>
    <template id="search-icons">${icon('external', 16)}${icon('arrow', 16)}</template>
  `;

  return renderDocument({
    lang,
    title: s.pageTitle,
    description: s.pageDescription,
    canonicalPath: searchPath,
    nbPath: paths.nb.search,
    enPath: paths.en.search,
    activeNav: 'search',
    noindex: true,
    bodyHtml,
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
      <section class="section not-found">
        <div class="container container--narrow" style="display: grid; gap: var(--space-5);">
          <span class="eyebrow">404</span>
          <h1>Siden ble ikke funnet</h1>
          <p class="lead"><span lang="en">Page not found.</span></p>
          <div class="hero__actions">
            <a class="btn-editorial" href="/">Norsk</a>
            <a class="btn-editorial btn-editorial--outline" href="/en/" lang="en">English</a>
          </div>
        </div>
      </section>
    `
  });
}

function buildSitemap() {
  const translations = ['nb', 'en'].flatMap((lang) =>
    mirrored.filter((item) => articleText(item, lang).isTranslation).map((item) => articlePath(item, lang))
  );
  const routes = ['/', '/artikler/', '/en/', '/en/articles/', ...translations];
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
const speakingPortrait = fs.readFileSync(path.join(__dirname, 'data/speaking-portrait.webp.base64'), 'utf8').trim();
fs.mkdirSync(path.join(distDir, 'images'), { recursive: true });
fs.writeFileSync(path.join(distDir, 'images/zemir-popovac.webp'), heroPortrait);
fs.writeFileSync(path.join(distDir, 'images/zemir-speaking-portrait.webp'), Buffer.from(speakingPortrait, 'base64'));
copyRecursive(path.join(__dirname, 'styles'), path.join(distDir, 'styles'));
copyRecursive(path.join(__dirname, 'scripts'), path.join(distDir, 'scripts'));

writeHtml('index.html', renderHomePage('nb'));
writeHtml('artikler/index.html', renderArticlesPage('nb'));
writeHtml('en/index.html', renderHomePage('en'));
writeHtml('en/articles/index.html', renderArticlesPage('en'));
for (const article of mirrored) {
  for (const lang of ['nb', 'en']) {
    writeHtml(`${articlePath(article, lang).slice(1)}index.html`, renderArticlePage(article, lang));
  }
}
writeHtml('sok/index.html', renderSearchPage('nb'));
writeHtml('en/search/index.html', renderSearchPage('en'));
writeHtml('404.html', renderNotFoundPage());
writeHtml('sitemap.xml', buildSitemap());

console.log('Built static site to dist/: /, /artikler/, /sok/, /en/, /en/articles/, /en/search/, /404.html, /sitemap.xml');
console.log(`Mirrored articles: ${mirrored.length} (each in nb and en).`);
