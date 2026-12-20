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

  // Event status filtering (All / Upcoming / Past)
  const filterButtons = document.querySelectorAll('[data-event-filter]');
  const eventRows = document.querySelectorAll('[data-event-status]');
  const emptyState = document.getElementById('events-empty-state');

  if (filterButtons.length > 0 && eventRows.length > 0) {
    const selectEvents = (button) => {
      const filter = button.getAttribute('data-event-filter');

      filterButtons.forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn === button));
      });

      let visibleCount = 0;
      eventRows.forEach((row) => {
        const status = row.getAttribute('data-event-status');
        const matches = filter === 'all' || status === filter;
        row.hidden = !matches;
        if (matches) visibleCount += 1;
      });

      if (emptyState) {
        emptyState.hidden = visibleCount > 0;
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

    const syncArticles = () => {
      const query = (articleSearchInput?.value || '').trim().toLowerCase();
      let visibleCount = 0;

      articleRows.forEach((row) => {
        const category = row.getAttribute('data-article-category') || '';
        const haystack = (row.getAttribute('data-article-search') || '').toLowerCase();
        const matchesCategory = activeCategory === 'all' || category === activeCategory;
        const matchesQuery = !query || haystack.includes(query);
        const matches = matchesCategory && matchesQuery;

        row.hidden = !matches;
        if (matches) visibleCount += 1;
      });

      yearGroups.forEach((group) => {
        const hasVisible = Array.from(group.querySelectorAll('[data-article-category]')).some(
          (row) => !row.hidden
        );
        group.hidden = !hasVisible;
      });

      if (articleCountEl) {
        const prefix = articleCountEl.getAttribute('data-prefix') || '';
        const ofLabel = articleCountEl.getAttribute('data-of') || '/';
        articleCountEl.textContent = `${prefix} ${visibleCount} ${ofLabel} ${articleRows.length}`.trim();
      }

      if (articleClearBtn) {
        articleClearBtn.hidden = activeCategory === 'all' && !query;
      }

      if (articleEmptyState) {
        articleEmptyState.hidden = visibleCount > 0;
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
