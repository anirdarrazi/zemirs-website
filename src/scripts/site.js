/* ==========================================================================
   Zemir Popovac — Progressive Enhancement Scripts
   ========================================================================== */

(function () {
  document.documentElement.classList.add('js-ready');

  // Mobile navigation drawer
  const navToggle = document.getElementById('nav-toggle');
  const siteNav = document.getElementById('site-nav');

  if (navToggle && siteNav) {
    const closeNav = () => {
      siteNav.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
    };

    navToggle.addEventListener('click', () => {
      const expanded = navToggle.getAttribute('aria-expanded') === 'true';
      navToggle.setAttribute('aria-expanded', String(!expanded));
      siteNav.classList.toggle('is-open', !expanded);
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

  // Gentle scroll reveal for editorial sections
  const revealNodes = document.querySelectorAll('[data-reveal]');
  if (revealNodes.length > 0 && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '200px 0px 200px 0px', threshold: 0.01 }
    );

    revealNodes.forEach((node) => observer.observe(node));
  } else {
    revealNodes.forEach((node) => node.classList.add('is-visible'));
  }

  // Design System token copy-to-clipboard buttons
  const copyButtons = document.querySelectorAll('[data-copy-token]');
  copyButtons.forEach((btn) => {
    btn.addEventListener('click', async () => {
      const token = btn.getAttribute('data-copy-token');
      if (!token) return;
      const original = btn.textContent;
      try {
        await navigator.clipboard.writeText(`var(${token})`);
        btn.textContent = btn.getAttribute('data-copied-label') || 'Copied';
        window.setTimeout(() => {
          btn.textContent = original;
        }, 1400);
      } catch {
        // Clipboard unavailable in restricted contexts; keep original label
      }
    });
  });
})();
