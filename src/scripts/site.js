/* ==========================================================================
   Zemir Popovac — Progressive Enhancement Scripts
   ========================================================================== */

(function () {
  document.documentElement.classList.add('js-ready');

  const siteHeader = document.querySelector('.site-header');

  // Back-to-top links scroll all the way to y = 0 (even when #top is already active)
  document.querySelectorAll('a[href="#top"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
      const firstControl = navToggle?.offsetWidth ? navToggle : siteHeader?.querySelector('.site-nav__link');
      firstControl?.focus({ preventScroll: true });
      if (window.location.hash) {
        history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    });
  });

  // Mobile navigation drawer with translucent backdrop
  const navToggle = document.getElementById('nav-toggle');
  const siteNav = document.getElementById('site-nav');
  const navBackdrop = document.getElementById('nav-backdrop');

  if (navToggle && siteNav) {
    const closeNav = () => {
      siteNav.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
      if (navBackdrop) navBackdrop.hidden = true;
    };

    const openNav = () => {
      siteNav.classList.add('is-open');
      navToggle.setAttribute('aria-expanded', 'true');
      if (navBackdrop) navBackdrop.hidden = false;
    };

    navToggle.addEventListener('click', () => {
      const expanded = navToggle.getAttribute('aria-expanded') === 'true';
      if (expanded) closeNav();
      else openNav();
    });

    if (navBackdrop) {
      navBackdrop.addEventListener('click', closeNav);
    }

    window.matchMedia('(max-width: 760px)').addEventListener('change', closeNav);
    document.addEventListener('focusin', (event) => {
      if (!siteNav.contains(event.target) && event.target !== navToggle) closeNav();
    });

    siteNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeNav);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && siteNav.classList.contains('is-open')) {
        closeNav();
        navToggle.focus();
      }
    });
  }

  // Deterministic single-active section highlight in primary navigation
  const navLinks = Array.from(document.querySelectorAll('.site-nav__link[href*="#"]'));
  if (navLinks.length > 0) {
    const sections = navLinks
      .map((link) => {
        const hash = link.getAttribute('href')?.split('#')[1];
        const el = hash ? document.getElementById(hash) : null;
        return el ? { el, link } : null;
      })
      .filter(Boolean)
      // Track sections in page order, even if the menu order ever differs from it.
      .sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));

    if (sections.length > 0) {
      const languageLinks = document.querySelectorAll('.lang-toggle a');
      let previousActive;
      let ticking = false;
      const syncActiveNav = () => {
        ticking = false;
        const headerOffset = (siteHeader?.offsetHeight || 72) + 120;
        const scrollBottom = window.scrollY + window.innerHeight;
        const docHeight = document.documentElement.scrollHeight;

        let activeLink = null;
        if (window.scrollY > 120) {
          if (scrollBottom >= docHeight - 32) {
            activeLink = sections[sections.length - 1].link;
          } else {
            for (const item of sections) {
              if (item.el.getBoundingClientRect().top <= headerOffset) {
                activeLink = item.link;
              }
            }
          }
        }

        if (previousActive === activeLink) return;
        previousActive = activeLink;
        // The translated homepage uses different fragment IDs.
        languageLinks.forEach((link) => {
          link.hash = activeLink?.dataset[link.hreflang] || '';
        });
        navLinks.forEach((link) => {
          link.classList.toggle('is-active', link === activeLink);
          if (link === activeLink) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      };

      const onScrollSpy = () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(syncActiveNav);
        }
      };

      syncActiveNav();
      window.addEventListener('scroll', onScrollSpy, { passive: true });
      window.addEventListener('resize', onScrollSpy, { passive: true });
    }
  }

  /* Pagination: lists marked data-paginate="N" show N items per page. Without JavaScript
     every item stays visible. Filters pass the matching items in with pager.update(). */
  const paginationCopy = (() => {
    try {
      return JSON.parse(document.body.getAttribute('data-pagination') || '{}');
    } catch {
      return {};
    }
  })();

  const pageWindow = (current, total) => {
    // Up to 7 pages: all of them. More: 1 … 4 5 6 … 12, keeping 5 in a row near either end,
    // so a gap never hides just one page.
    const shown = (page) =>
      total <= 7 ||
      page === 1 ||
      page === total ||
      Math.abs(page - current) <= 1 ||
      (current <= 4 && page <= 5) ||
      (current >= total - 3 && page >= total - 4);
    const pages = [];
    for (let page = 1; page <= total; page += 1) {
      if (shown(page)) pages.push(page);
      else if (pages[pages.length - 1] !== '…') pages.push('…');
    }
    return pages;
  };

  const createPager = (list, { onRender, scrollTarget } = {}) => {
    const perPage = Number(list.getAttribute('data-paginate')) || 10;
    const allItems = [];
    let items = [];
    let page = 1;

    const nav = document.createElement('nav');
    nav.className = 'pagination';
    nav.hidden = true;
    const section = list.closest('section');
    const sectionName =
      section?.getAttribute('aria-label') ||
      document.getElementById(section?.getAttribute('aria-labelledby') || '')?.textContent.trim();
    nav.setAttribute('aria-label', [paginationCopy.label, sectionName].filter(Boolean).join(' – '));
    list.after(nav);

    const target = scrollTarget || list;
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.classList.add('pagination-target');

    const pageCount = () => Math.max(1, Math.ceil(items.length / perPage));

    const button = (label, toPage, { className = '', current = false, ariaLabel = '' } = {}) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = className;
      btn.textContent = label;
      if (ariaLabel) btn.setAttribute('aria-label', ariaLabel);
      if (current) btn.setAttribute('aria-current', 'page');
      if (toPage === null) btn.disabled = true;
      else btn.dataset.page = String(toPage);
      return btn;
    };

    const renderNav = () => {
      const total = pageCount();
      nav.replaceChildren();
      nav.hidden = total <= 1;
      if (total <= 1) return;

      nav.append(button(`← ${paginationCopy.previous || ''}`.trim(), page > 1 ? page - 1 : null, { className: 'pagination__step' }));
      const pages = document.createElement('ol');
      pages.className = 'pagination__pages';
      pageWindow(page, total).forEach((entry) => {
        const li = document.createElement('li');
        if (entry === '…') {
          li.className = 'pagination__gap';
          li.setAttribute('aria-hidden', 'true');
          li.textContent = '…';
        } else {
          li.append(button(String(entry), entry, {
            className: 'pagination__page',
            current: entry === page,
            ariaLabel: `${paginationCopy.page || ''} ${entry}`.trim(),
          }));
        }
        pages.append(li);
      });
      nav.append(pages);
      nav.append(button(`${paginationCopy.next || ''} →`.trim(), page < total ? page + 1 : null, { className: 'pagination__step' }));

      const status = document.createElement('p');
      status.className = 'pagination__status';
      status.textContent = (paginationCopy.status || '{current} / {total}')
        .replace('{current}', String(page))
        .replace('{total}', String(total));
      nav.append(status);
    };

    const render = () => {
      const start = (page - 1) * perPage;
      const visible = new Set(items.slice(start, start + perPage));
      allItems.forEach((item) => {
        item.hidden = !visible.has(item);
      });
      renderNav();
      onRender?.({ start: items.length ? start + 1 : 0, end: Math.min(start + perPage, items.length), total: items.length });
    };

    nav.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-page]');
      if (!btn) return;
      page = Number(btn.dataset.page);
      render();
      // Bring the start of the new page into view and move focus there, so keyboard
      // and screen reader users continue from the first item of the page.
      const headerHeight = siteHeader?.offsetHeight || 0;
      if (target.getBoundingClientRect().top < headerHeight) {
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        target.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
      }
      target.focus({ preventScroll: true });
    });

    return {
      /** Set every item the list holds (matching or not) and which of them match. */
      update(all, matching, { resetPage = true } = {}) {
        allItems.splice(0, allItems.length, ...all);
        items = matching;
        if (resetPage) page = 1;
        page = Math.min(page, pageCount());
        render();
      },
    };
  };

  // Podcast episodes on the homepage (no filters, only pages)
  const podcastList = document.getElementById('podcast-list');
  if (podcastList?.hasAttribute('data-paginate')) {
    const rows = Array.from(podcastList.querySelectorAll('.article-row'));
    createPager(podcastList).update(rows, rows);
  }

  // Event status filtering (All / Upcoming / Past)
  const filterButtons = document.querySelectorAll('[data-event-filter]');
  const eventRows = document.querySelectorAll('[data-event-status]');
  const emptyState = document.getElementById('events-empty-state');

  if (filterButtons.length > 0 && eventRows.length > 0) {
    const eventsList = document.getElementById('events-list');
    const eventsPager = eventsList?.hasAttribute('data-paginate') ? createPager(eventsList) : null;
    const allEventRows = Array.from(eventRows);

    const selectEvents = (button) => {
      const filter = button.getAttribute('data-event-filter');

      filterButtons.forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn === button));
      });

      const matching = allEventRows.filter((row) => filter === 'all' || row.getAttribute('data-event-status') === filter);
      if (eventsPager) {
        eventsPager.update(allEventRows, matching);
      } else {
        allEventRows.forEach((row) => {
          row.hidden = !matching.includes(row);
        });
      }

      if (emptyState) {
        emptyState.hidden = matching.length > 0;
      }
    };

    filterButtons.forEach((button) => {
      button.addEventListener('click', () => selectEvents(button));
    });
    selectEvents(document.querySelector('[data-event-filter][aria-pressed="true"]'));
  }

  // Article archive filtering (category tabs + keyword search + year group visibility)
  const articleFilterButtons = document.querySelectorAll('[data-article-filter]');
  const articleRows = document.querySelectorAll('[data-article-category]');
  const yearGroups = document.querySelectorAll('.archive-year-group');
  const articleSearchInput = document.getElementById('articles-search');
  const articleClearBtn = document.getElementById('articles-clear');
  const articleCountEl = document.getElementById('articles-count');
  const articleEmptyState = document.getElementById('articles-empty-state');

  if (articleRows.length > 0) {
    let activeCategory = 'all';
    const allArticleRows = Array.from(articleRows);
    const articlesList = document.getElementById('articles-list');

    // Year headings follow the rows: a year shows only when one of its rows is on the current page.
    const syncYearGroups = () => {
      yearGroups.forEach((group) => {
        group.hidden = !Array.from(group.querySelectorAll('[data-article-category]')).some((row) => !row.hidden);
      });
    };

    const updateCount = ({ start, end, total }) => {
      if (!articleCountEl) return;
      const prefix = articleCountEl.getAttribute('data-prefix') || '';
      const ofLabel = articleCountEl.getAttribute('data-of') || '/';
      // One page: "Showing 5 of 33" (matches of all). Several pages: "Showing 11–20 of 27" (page of matches).
      const text = total === 0 || (start === 1 && end === total)
        ? `${prefix} ${total} ${ofLabel} ${allArticleRows.length}`
        : `${prefix} ${start}–${end} ${ofLabel} ${total}`;
      articleCountEl.textContent = text.trim();
    };

    const articlesPager = articlesList?.hasAttribute('data-paginate')
      ? createPager(articlesList, {
          scrollTarget: articleCountEl || articlesList,
          onRender: (info) => {
            syncYearGroups();
            updateCount(info);
          },
        })
      : null;

    const syncArticles = () => {
      const query = (articleSearchInput?.value || '').trim().toLowerCase();

      const matching = allArticleRows.filter((row) => {
        const category = row.getAttribute('data-article-category') || '';
        const haystack = (row.getAttribute('data-article-search') || '').toLowerCase();
        const matchesCategory = activeCategory === 'all' || category === activeCategory;
        return matchesCategory && (!query || haystack.includes(query));
      });

      if (articlesPager) {
        articlesPager.update(allArticleRows, matching);
      } else {
        allArticleRows.forEach((row) => {
          row.hidden = !matching.includes(row);
        });
        syncYearGroups();
        updateCount({ start: 1, end: matching.length, total: matching.length });
      }

      if (articleClearBtn) {
        articleClearBtn.hidden = activeCategory === 'all' && !query;
      }

      if (articleEmptyState) {
        articleEmptyState.hidden = matching.length > 0;
      }
    };

    syncArticles();
    articleFilterButtons.forEach((button) => {
      button.addEventListener('click', () => {
        activeCategory = button.getAttribute('data-article-filter') || 'all';
        articleFilterButtons.forEach((btn) => {
          btn.setAttribute('aria-pressed', String(btn === button));
        });
        syncArticles();
      });
    });

    if (articleSearchInput) {
      articleSearchInput.addEventListener('input', syncArticles);
    }

    if (articleClearBtn) {
      articleClearBtn.addEventListener('click', () => {
        activeCategory = 'all';
        if (articleSearchInput) articleSearchInput.value = '';
        articleFilterButtons.forEach((btn) => {
          btn.setAttribute('aria-pressed', String(btn.getAttribute('data-article-filter') === 'all'));
        });
        syncArticles();
        articleSearchInput?.focus();
      });
    }
  }

  /* Site search: the page carries a small JSON index of books, articles, podcasts, events
     and topics. Every word of the query must match; title matches rank first, then newest. */
  const searchForm = document.querySelector('[data-site-search]');
  const searchIndexEl = document.getElementById('search-index');
  if (searchForm && searchIndexEl) {
    const input = searchForm.querySelector('input[name="q"]');
    const results = document.getElementById('search-results');
    const statusEl = document.getElementById('search-status');
    const archiveLink = document.getElementById('search-archive-link');
    const iconTemplate = document.getElementById('search-icons');
    const [externalIcon, arrowIcon] = iconTemplate ? Array.from(iconTemplate.content.children) : [];
    const msg = (key) => searchForm.getAttribute(`data-msg-${key}`) || '';
    const normalize = (value) =>
      String(value || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');

    let index = [];
    try {
      index = JSON.parse(searchIndexEl.textContent || '[]').map((entry) => ({
        entry,
        title: normalize(entry.title),
        body: normalize([entry.type, entry.meta, entry.summary, entry.keywords].join(' ')),
      }));
    } catch {
      index = [];
    }

    const pager = results?.hasAttribute('data-paginate') ? createPager(results, { scrollTarget: statusEl || results }) : null;

    // Wraps each query word found in the title in <mark>, using text nodes only.
    const highlight = (text, terms) => {
      const fragment = document.createDocumentFragment();
      // Fold one character at a time so positions line up with the original text ("å" → "a").
      const lowered = text
        .split('')
        .map((ch) => {
          const folded = normalize(ch);
          return folded.length === 1 ? folded : ch;
        })
        .join('');
      const ranges = [];
      terms.forEach((term) => {
        let from = lowered.indexOf(term);
        while (term && from !== -1) {
          ranges.push([from, from + term.length]);
          from = lowered.indexOf(term, from + term.length);
        }
      });
      ranges.sort((a, b) => a[0] - b[0]);
      let cursor = 0;
      ranges.forEach(([start, end]) => {
        if (start < cursor) return;
        fragment.append(text.slice(cursor, start));
        const mark = document.createElement('mark');
        mark.textContent = text.slice(start, end);
        fragment.append(mark);
        cursor = end;
      });
      fragment.append(text.slice(cursor));
      return fragment;
    };

    const renderResult = (entry, terms) => {
      const row = document.createElement('article');
      row.className = 'article-row search-result';

      const source = document.createElement('div');
      source.className = 'article-source';
      const type = document.createElement('span');
      type.textContent = entry.type;
      source.append(type);

      const main = document.createElement('div');
      main.className = 'article-main';
      const meta = document.createElement('span');
      meta.className = 'article-publication';
      meta.textContent = entry.meta;
      const h3 = document.createElement('h3');
      const link = document.createElement('a');
      link.className = 'article-title-link';
      link.href = entry.url;
      if (entry.external) {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      }
      link.append(highlight(entry.title, terms));
      h3.append(link);
      main.append(meta, h3);
      if (entry.summary) {
        const summary = document.createElement('p');
        summary.className = 'article-summary';
        summary.textContent = entry.summary;
        main.append(summary);
      }

      const action = document.createElement('span');
      action.className = 'article-action';
      action.setAttribute('aria-hidden', 'true');
      const actionIcon = entry.external ? externalIcon : arrowIcon;
      if (actionIcon) action.append(actionIcon.cloneNode(true));

      row.append(source, main, action);
      return row;
    };

    const runSearch = () => {
      const raw = input.value.trim();
      const terms = normalize(raw).split(/\s+/).filter(Boolean);

      const url = new URL(window.location.href);
      if (raw) url.searchParams.set('q', raw);
      else url.searchParams.delete('q');
      history.replaceState(null, '', url.pathname + url.search);
      // Keep the query when switching language.
      document.querySelectorAll('.lang-toggle a[hreflang]').forEach((link) => {
        const target = new URL(link.href);
        target.search = url.search;
        link.href = target.pathname + target.search;
      });

      if (!terms.length) {
        results.replaceChildren();
        results.hidden = true;
        pager?.update([], []);
        if (archiveLink) archiveLink.hidden = true;
        statusEl.textContent = msg('prompt');
        return;
      }

      const matches = index
        .map((item) => {
          let score = 0;
          for (const term of terms) {
            if (item.title.includes(term)) score += item.title.split(/\s+/).some((word) => word.startsWith(term)) ? 4 : 3;
            else if (item.body.includes(term)) score += 1;
            else return null;
          }
          return { item, score: score + (item.entry.boost || 0) };
        })
        .filter(Boolean)
        .sort((a, b) => b.score - a.score || String(b.item.entry.date || '').localeCompare(String(a.item.entry.date || '')));

      const rows = matches.map(({ item }) => renderResult(item.entry, terms));
      results.replaceChildren(...rows);
      results.hidden = rows.length === 0;
      pager?.update(rows, rows);
      if (archiveLink) archiveLink.hidden = rows.length > 0;

      const template = rows.length === 0 ? msg('empty') : rows.length === 1 ? msg('one') : msg('many');
      statusEl.textContent = template.replace('{count}', String(rows.length)).replace('{query}', raw);
    };

    let debounce;
    input.addEventListener('input', () => {
      clearTimeout(debounce);
      debounce = setTimeout(runSearch, 120);
    });
    searchForm.addEventListener('submit', (event) => {
      event.preventDefault();
      clearTimeout(debounce);
      runSearch();
    });

    input.value = new URLSearchParams(window.location.search).get('q') || '';
    runSearch();
    if (!input.value) input.focus();
  }

  /* Contact form: Turnstile is loaded only when the form comes near the viewport,
     rendered explicitly, and reset after every attempt (tokens are single-use). */
  const contactForm = document.querySelector('[data-contact-form]');
  if (contactForm) {
    const statusEl = contactForm.querySelector('.contact-form__status');
    const submitBtn = contactForm.querySelector('button[type="submit"]');
    const turnstileEl = contactForm.querySelector('[data-turnstile]');
    const submitLabel = submitBtn ? submitBtn.textContent : '';
    const msg = (key) => contactForm.getAttribute(`data-msg-${key}`) || '';
    let widgetId;
    let turnstileRequested = false;

    const setStatus = (text, state) => {
      if (!statusEl) return;
      statusEl.textContent = text;
      statusEl.hidden = !text;
      if (state) statusEl.setAttribute('data-state', state);
      else statusEl.removeAttribute('data-state');
    };

    window.onContactTurnstileLoad = () => {
      if (!window.turnstile || !turnstileEl || widgetId !== undefined) return;
      widgetId = window.turnstile.render(turnstileEl, {
        sitekey: contactForm.getAttribute('data-sitekey'),
        action: 'contact',
        language: document.documentElement.lang === 'en' ? 'en' : 'nb',
        theme: 'light',
      });
    };

    const loadTurnstile = () => {
      if (turnstileRequested) return;
      turnstileRequested = true;
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onContactTurnstileLoad&render=explicit';
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    };

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          loadTurnstile();
        }
      }, { rootMargin: '600px 0px' });
      observer.observe(contactForm);
    } else {
      loadTurnstile();
    }
    contactForm.addEventListener('focusin', loadTurnstile, { once: true });

    contactForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!contactForm.reportValidity()) return;

      const data = new FormData(contactForm);
      if (!data.get('cf-turnstile-response')) {
        loadTurnstile();
        setStatus(msg('verify'), 'error');
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = msg('sending');
      }
      setStatus('', null);

      try {
        const res = await fetch(contactForm.action, {
          method: 'POST',
          body: data,
          headers: { Accept: 'application/json' },
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || json.ok !== true) throw new Error(json.error || `HTTP ${res.status}`);
        contactForm.reset();
        setStatus(msg('success'), 'success');
      } catch {
        setStatus(msg('error'), 'error');
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = submitLabel;
        }
        if (widgetId !== undefined && window.turnstile) window.turnstile.reset(widgetId);
      }
    });
  }
})();
