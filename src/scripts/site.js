/* ==========================================================================
   Zemir Popovac — Progressive Enhancement Scripts
   ========================================================================== */

(function () {
  document.documentElement.classList.add('js-ready');

  // Scroll-aware header elevation
  const siteHeader = document.querySelector('.site-header');
  if (siteHeader) {
    const syncHeader = () => {
      siteHeader.classList.toggle('is-scrolled', window.scrollY > 12);
    };
    syncHeader();
    window.addEventListener('scroll', syncHeader, { passive: true });
  }

  // Back-to-top links scroll all the way to y = 0 (even when #top is already active)
  document.querySelectorAll('a[href="#top"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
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
      .filter(Boolean);

    if (sections.length > 0) {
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

        navLinks.forEach((link) => {
          link.classList.toggle('is-active', link === activeLink);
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
    filterButtons.forEach((button) => {
      button.addEventListener('click', () => {
        const filter = button.getAttribute('data-event-filter');

        filterButtons.forEach((btn) => {
          btn.setAttribute('aria-pressed', String(btn === button));
        });

        let visibleCount = 0;
        eventRows.forEach((row) => {
          const status = row.getAttribute('data-event-status');
          const matches = filter === 'all' || status === filter;
          row.hidden = !matches;
          if (matches) {
            row.classList.add('is-visible');
            visibleCount += 1;
          }
        });

        if (emptyState) {
          emptyState.hidden = visibleCount > 0;
        }
      });
    });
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
        if (matches) {
          row.classList.add('is-visible');
          visibleCount += 1;
        }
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

  // Gentle scroll reveal for editorial sections (never hides anchor jump targets)
  const revealNodes = Array.from(document.querySelectorAll('[data-reveal]'));
  const revealInViewport = () => {
    const thresholdY = window.innerHeight + 280;
    revealNodes.forEach((node) => {
      if (!node.classList.contains('is-visible')) {
        const rect = node.getBoundingClientRect();
        if (rect.top <= thresholdY) {
          node.classList.add('is-visible');
        }
      }
    });
  };

  const revealTargetSection = (hash) => {
    if (!hash || hash === '#top') return;
    const target = document.getElementById(hash.replace(/^#/, ''));
    if (!target) return;
    target.querySelectorAll('[data-reveal]').forEach((n) => n.classList.add('is-visible'));
    if (target.hasAttribute('data-reveal')) target.classList.add('is-visible');
  };

  if (revealNodes.length > 0 && 'IntersectionObserver' in window) {
    revealInViewport();
    if (window.location.hash) revealTargetSection(window.location.hash);

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '280px 0px 280px 0px', threshold: 0.01 }
    );

    revealNodes.forEach((node) => {
      if (!node.classList.contains('is-visible')) observer.observe(node);
    });

    window.addEventListener('hashchange', () => {
      revealTargetSection(window.location.hash);
      requestAnimationFrame(revealInViewport);
    });

    document.querySelectorAll('a[href*="#"]').forEach((link) => {
      link.addEventListener('click', () => {
        const href = link.getAttribute('href') || '';
        const hashIdx = href.indexOf('#');
        if (hashIdx >= 0) {
          revealTargetSection(href.slice(hashIdx));
          setTimeout(revealInViewport, 80);
        }
      });
    });

    window.addEventListener('scroll', revealInViewport, { passive: true });
  } else {
    revealNodes.forEach((node) => node.classList.add('is-visible'));
  }
})();
