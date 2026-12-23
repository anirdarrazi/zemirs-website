import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const dataDir = path.join(rootDir, 'src/data');
const publicDir = path.join(rootDir, 'public');
const contentDir = path.join(rootDir, 'src/content/articles');

const errors = [];

function assert(condition, message) {
  if (!condition) errors.push(message);
}

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isIsoDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}

function readJson(filename) {
  const fullPath = path.join(dataDir, filename);
  return JSON.parse(fs.readFileSync(fullPath, 'utf8'));
}

// 1. Validate books.json
const books = readJson('books.json');
assert(Array.isArray(books) && books.length > 0, 'books.json must be a non-empty array');
const bookIds = new Set();
for (const [index, book] of books.entries()) {
  const prefix = `books.json[${index}] (${book.id ?? 'missing-id'})`;
  assert(typeof book.id === 'string' && book.id.length > 0, `${prefix}: missing id`);
  assert(!bookIds.has(book.id), `${prefix}: duplicate book id "${book.id}"`);
  bookIds.add(book.id);

  assert(Number.isInteger(book.year), `${prefix}: year must be an integer`);
  assert(isIsoDate(book.releaseDate), `${prefix}: releaseDate must be YYYY-MM-DD`);
  assert(typeof book.isbn === 'string' && book.isbn.length >= 10, `${prefix}: invalid isbn`);
  assert(typeof book.publisher === 'string' && book.publisher.length > 0, `${prefix}: missing publisher`);
  assert(typeof book.artwork === 'string' && book.artwork.startsWith('/'), `${prefix}: artwork must be a root-relative path`);
  if (typeof book.artwork === 'string' && book.artwork.startsWith('/')) {
    const artworkFile = path.join(publicDir, book.artwork.slice(1));
    assert(fs.existsSync(artworkFile), `${prefix}: artwork file does not exist at public${book.artwork}`);
  }

  for (const lang of ['nb', 'en']) {
    const loc = book[lang];
    assert(loc && typeof loc === 'object', `${prefix}: missing "${lang}" object`);
    if (loc) {
      assert(typeof loc.title === 'string' && loc.title.trim().length > 0, `${prefix}.${lang}: missing title`);
      assert(typeof loc.summary === 'string' && loc.summary.trim().length > 0, `${prefix}.${lang}: missing summary`);
      assert(typeof loc.artworkAlt === 'string' && loc.artworkAlt.trim().length > 0, `${prefix}.${lang}: missing artworkAlt`);
    }
  }

  assert(Array.isArray(book.retailers) && book.retailers.length > 0, `${prefix}: must have at least one retailer`);
  const retailerUrls = new Set();
  for (const [rIdx, retailer] of (book.retailers ?? []).entries()) {
    assert(typeof retailer.name === 'string' && retailer.name.trim().length > 0, `${prefix}.retailers[${rIdx}]: missing name`);
    assert(isValidHttpUrl(retailer.url), `${prefix}.retailers[${rIdx}]: invalid url "${retailer.url}"`);
    assert(!retailerUrls.has(retailer.url), `${prefix}.retailers[${rIdx}]: duplicate retailer url "${retailer.url}"`);
    retailerUrls.add(retailer.url);
  }
}

// 2. Validate articles.json
const articles = readJson('articles.json');
assert(Array.isArray(articles) && articles.length > 0, 'articles.json must be a non-empty array');
const articleIds = new Set();
const articleUrls = new Set();
let prevArticleDate = null;
for (const [index, article] of articles.entries()) {
  const prefix = `articles.json[${index}] (${article.id ?? 'missing-id'})`;
  assert(typeof article.id === 'string' && article.id.length > 0, `${prefix}: missing id`);
  assert(!articleIds.has(article.id), `${prefix}: duplicate article id "${article.id}"`);
  articleIds.add(article.id);

  assert(isIsoDate(article.isoDate), `${prefix}: isoDate must be YYYY-MM-DD`);
  if (prevArticleDate && isIsoDate(article.isoDate)) {
    assert(article.isoDate <= prevArticleDate, `${prefix}: articles.json must be sorted newest-first (${article.isoDate} > ${prevArticleDate})`);
  }
  prevArticleDate = article.isoDate;

  assert(Number.isInteger(article.year), `${prefix}: year must be an integer`);
  assert(article.category === 'authored' || article.category === 'interview', `${prefix}: category must be "authored" or "interview"`);
  assert(typeof article.publication === 'string' && article.publication.trim().length > 0, `${prefix}: missing publication`);
  assert(isValidHttpUrl(article.url), `${prefix}: invalid url "${article.url}"`);
  assert(!articleUrls.has(article.url), `${prefix}: duplicate article url "${article.url}"`);
  articleUrls.add(article.url);
  if (article.urlEn !== undefined) {
    assert(isValidHttpUrl(article.urlEn), `${prefix}: invalid urlEn "${article.urlEn}"`);
  }

  // Mirrored articles: credit and an original-language text are mandatory.
  if (article.mirror !== undefined) {
    const { authors, originalLang, permission, via } = article.mirror ?? {};
    assert(/^[a-z0-9-]+$/.test(article.id), `${prefix}: id is used in the page address, so only a-z, 0-9 and "-" are allowed`);
    assert(
      Array.isArray(authors) && authors.length > 0 && authors.every((name) => typeof name === 'string' && name.trim().length > 0),
      `${prefix}.mirror: authors must name at least one author`
    );
    assert(permission === 'author' || permission === 'publisher', `${prefix}.mirror: permission must be "author" or "publisher"`);
    assert(['nb', 'en', 'bs'].includes(originalLang), `${prefix}.mirror: originalLang must be "nb", "en" or "bs"`);
    assert(
      originalLang === 'nb' || originalLang === 'en' || article.mirror.originalTitle,
      `${prefix}.mirror: originalTitle is required when the original is neither Norwegian nor English`
    );
    if (via !== undefined) assert(via.name && isValidHttpUrl(via.url), `${prefix}.mirror: via needs a name and a valid url`);
    const textFile = path.join(contentDir, `${article.id}.${originalLang}.md`);
    assert(fs.existsSync(textFile) && fs.readFileSync(textFile, 'utf8').trim().length > 0, `${prefix}.mirror: missing text src/content/articles/${article.id}.${originalLang}.md`);
  }

  for (const lang of ['nb', 'en']) {
    const loc = article[lang];
    assert(loc && typeof loc === 'object', `${prefix}: missing "${lang}" object`);
    if (loc) {
      assert(typeof loc.dateDisplay === 'string' && loc.dateDisplay.trim().length > 0, `${prefix}.${lang}: missing dateDisplay`);
      assert(typeof loc.typeLabel === 'string' && loc.typeLabel.trim().length > 0, `${prefix}.${lang}: missing typeLabel`);
      assert(typeof loc.title === 'string' && loc.title.trim().length > 0, `${prefix}.${lang}: missing title`);
      assert(typeof loc.summary === 'string' && loc.summary.trim().length > 0, `${prefix}.${lang}: missing summary`);
      assert(typeof loc.cta === 'string' && loc.cta.trim().length > 0, `${prefix}.${lang}: missing cta`);
    }
  }
}

const mirroredIds = new Set(articles.filter((article) => article.mirror).map((article) => article.id));
for (const file of fs.existsSync(contentDir) ? fs.readdirSync(contentDir) : []) {
  const match = /^([a-z0-9-]+)\.(nb|en|bs)\.md$/.exec(file);
  assert(match && mirroredIds.has(match[1]), `src/content/articles/${file}: no article with "mirror" matches this file`);
}

// 3. Validate events.json
const events = readJson('events.json');
assert(Array.isArray(events) && events.length > 0, 'events.json must be a non-empty array');
const eventIds = new Set();
let prevEventDate = null;
for (const [index, ev] of events.entries()) {
  const prefix = `events.json[${index}] (${ev.id ?? 'missing-id'})`;
  assert(typeof ev.id === 'string' && ev.id.length > 0, `${prefix}: missing id`);
  assert(!eventIds.has(ev.id), `${prefix}: duplicate event id "${ev.id}"`);
  eventIds.add(ev.id);

  assert(ev.status === 'upcoming' || ev.status === 'past', `${prefix}: status must be "upcoming" or "past"`);
  assert(isIsoDate(ev.isoDate), `${prefix}: isoDate must be YYYY-MM-DD`);
  if (prevEventDate && isIsoDate(ev.isoDate)) {
    assert(ev.isoDate <= prevEventDate, `${prefix}: events.json must be sorted newest-first (${ev.isoDate} > ${prevEventDate})`);
  }
  prevEventDate = ev.isoDate;

  assert(isValidHttpUrl(ev.url), `${prefix}: invalid url "${ev.url}"`);
  for (const lang of ['nb', 'en']) {
    const loc = ev[lang];
    assert(loc && typeof loc === 'object', `${prefix}: missing "${lang}" object`);
    if (loc) {
      assert(typeof loc.dayNum === 'string' && loc.dayNum.trim().length > 0, `${prefix}.${lang}: missing dayNum`);
      assert(typeof loc.monthYear === 'string' && loc.monthYear.trim().length > 0, `${prefix}.${lang}: missing monthYear`);
      assert(typeof loc.city === 'string' && loc.city.trim().length > 0, `${prefix}.${lang}: missing city`);
      assert(typeof loc.title === 'string' && loc.title.trim().length > 0, `${prefix}.${lang}: missing title`);
      assert(typeof loc.venue === 'string' && loc.venue.trim().length > 0, `${prefix}.${lang}: missing venue`);
      assert(typeof loc.cta === 'string' && loc.cta.trim().length > 0, `${prefix}.${lang}: missing cta`);
    }
  }
}

// 4. Validate site.json basics
const site = readJson('site.json');
assert(site.author && isValidHttpUrl(site.author.fagbokforlagetUrl), 'site.json: invalid author.fagbokforlagetUrl');
assert(isValidHttpUrl(site.author.linkedinUrl), 'site.json: invalid author.linkedinUrl');
assert(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(site.author.email ?? ''), 'site.json: invalid author.email');
assert(/^\+\d{8,15}$/.test(site.author.phone ?? ''), 'site.json: author.phone must be E.164, e.g. +4795126304');
assert(typeof site.contactForm?.turnstileSiteKey === 'string' && site.contactForm.turnstileSiteKey.length > 0, 'site.json: missing contactForm.turnstileSiteKey');
for (const lang of ['nb', 'en']) {
  assert(site[lang]?.speakingSection?.form?.submit, `site.json: missing ${lang}.speakingSection.form copy`);
}
assert(site.nb && site.en, 'site.json: must include both "nb" and "en" locales');

if (errors.length > 0) {
  console.error(`Data validation failed with ${errors.length} error(s):`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(
  `Validated site data: ${books.length} books, ${articles.length} articles, ${events.length} events (0 errors).`
);
