/**
 * 7Katch Reusable Course Index Renderer
 * File: shared/course-index.js
 * Reads window.PAGE_DATA (e.g. ADS_DATA) and renders:
 *  - Chromatic filterable module cards (with View Transition crossfade)
 *  - Inline <details> subtopic expansion (eliminates duplicate overview + accordion)
 *  - Instant '/' search across modules and subtopics
 *  - Dual Theme Toggle & Scroll-hide Topbar fallback
 */

(function () {
  'use strict';

  const THEME_MAP = {
    teal: { cls: 'accent-cyan', icon: 'bi-bounding-box-circles' },
    cyan: { cls: 'accent-cyan', icon: 'bi-bounding-box-circles' },
    amber: { cls: 'accent-amber', icon: 'bi-layers-fill' },
    coral: { cls: 'accent-coral', icon: 'bi-diagram-3-fill' },
    green: { cls: 'accent-cyan', icon: 'bi-table' },
    emerald: { cls: 'accent-cyan', icon: 'bi-table' },
    purple: { cls: 'accent-violet', icon: 'bi-stars' },
    blue: { cls: 'accent-blue', icon: 'bi-file-earmark-text-fill' }
  };

  function resolveHref(ch) {
    if (!ch.href || ch.href === '#') return null;
    if (/^https?:\/\//i.test(ch.href)) return ch.href;
    return 'argomenti/' + ch.href;
  }

  function isPdfLink(href) {
    return Boolean(href && /\.pdf($|\?)/i.test(href));
  }

  function renderCourseModules() {
    const data = window.PAGE_DATA;
    const grid = document.getElementById('course-modules-grid');
    const summaryEl = document.getElementById('course-stat-summary');
    if (!Array.isArray(data) || !grid) return;

    let totalSubs = 0;
    let interactiveCount = 0;
    data.forEach((ch) => {
      if (Array.isArray(ch.subs)) totalSubs += ch.subs.length;
      if (resolveHref(ch)) interactiveCount++;
    });

    if (summaryEl) {
      summaryEl.textContent = `${data.length} moduli · ${totalSubs} sotto-argomenti`;
    }

    const allBtn = document.querySelector('.filter-pill[data-filter="all"]');
    const readyBtn = document.querySelector('.filter-pill[data-filter="ready"]');
    const baseBtn = document.querySelector('.filter-pill[data-filter="syllabus"]');
    if (allBtn) allBtn.textContent = `Tutti (${data.length})`;
    if (readyBtn) readyBtn.textContent = `Capitoli & PDF (${interactiveCount})`;
    if (baseBtn) baseBtn.textContent = `Programma base (${data.length - interactiveCount})`;

    grid.innerHTML = '';

    data.forEach((ch, idx) => {
      const href = resolveHref(ch);
      const isPdf = isPdfLink(href);
      const map = THEME_MAP[ch.theme] || THEME_MAP.purple;
      const cat = href ? 'ready' : 'syllabus';

      const card = document.createElement('article');
      card.className = `course-card ${map.cls}${href ? '' : ' is-syllabus-only'}`;
      card.setAttribute('data-category', cat);
      card.style.viewTransitionName = `mod-${String(ch.id || idx).replace(/[^a-z0-9_-]/gi, '')}`;

      const top = document.createElement('div');

      // Card Header
      const head = document.createElement('div');
      head.className = 'course-head';

      const badgeGroup = document.createElement('span');
      badgeGroup.className = 'course-badge-group';

      const iconBox = document.createElement('span');
      iconBox.className = 'course-icon';
      const iconEl = document.createElement('i');
      iconEl.className = `bi ${isPdf ? 'bi-file-earmark-pdf-fill' : map.icon}`;
      iconEl.setAttribute('aria-hidden', 'true');
      iconBox.appendChild(iconEl);

      const codeSpan = document.createElement('span');
      codeSpan.className = 'course-code';
      codeSpan.textContent = `${ch.id} · ${ch.badge || 'Modulo'}`;

      badgeGroup.append(iconBox, codeSpan);

      const countSpan = document.createElement('span');
      countSpan.className = 'course-count';
      const subLen = Array.isArray(ch.subs) ? ch.subs.length : 0;
      countSpan.textContent = href
        ? (isPdf ? 'Documento PDF' : 'Pagina attiva')
        : `${subLen} ${subLen === 1 ? 'argomento' : 'argomenti'}`;

      head.append(badgeGroup, countSpan);

      // Card Title (linked when real page/PDF exists)
      if (href) {
        const titleLink = document.createElement('a');
        titleLink.href = href;
        if (isPdf) {
          titleLink.target = '_blank';
          titleLink.rel = 'noopener noreferrer';
        }
        titleLink.className = 'course-title-link';
        const tSpan = document.createElement('span');
        tSpan.textContent = ch.title;
        const arr = document.createElement('i');
        arr.className = `bi ${isPdf ? 'bi-box-arrow-up-right' : 'bi-arrow-right'}`;
        arr.setAttribute('aria-hidden', 'true');
        titleLink.append(tSpan, arr);
        top.append(head, titleLink);
      } else {
        const titleDiv = document.createElement('div');
        titleDiv.className = 'course-title-link';
        titleDiv.textContent = ch.title;
        top.append(head, titleDiv);
      }

      // Description
      const desc = document.createElement('p');
      desc.className = 'course-desc';
      desc.textContent = ch.ovSub || '';
      top.appendChild(desc);

      card.appendChild(top);

      // Footer Actions + Inline Subtopics <details>
      const bottom = document.createElement('div');

      if (Array.isArray(ch.subs) && ch.subs.length > 0) {
        const details = document.createElement('details');
        details.className = 'module-sub-details';

        const summary = document.createElement('summary');
        const sumLabel = document.createElement('span');
        sumLabel.textContent = `Dettaglio sotto-argomenti (${ch.subs.length})`;
        const chev = document.createElement('i');
        chev.className = 'bi bi-chevron-down';
        chev.setAttribute('aria-hidden', 'true');
        summary.append(sumLabel, chev);

        const list = document.createElement('div');
        list.className = 'module-sub-list';

        ch.subs.forEach((sub) => {
          const item = document.createElement('div');
          item.className = 'module-sub-item';

          const subHead = document.createElement('div');
          subHead.className = 'module-sub-head';
          const st = document.createElement('span');
          st.textContent = sub.title;
          subHead.appendChild(st);

          if (sub.tag) {
            const tagEl = document.createElement('span');
            tagEl.className = 'module-sub-tag';
            tagEl.textContent = sub.tag;
            subHead.appendChild(tagEl);
          }

          const sd = document.createElement('p');
          sd.className = 'module-sub-desc';
          sd.textContent = sub.desc || '';

          item.append(subHead, sd);
          list.appendChild(item);
        });

        details.append(summary, list);
        bottom.appendChild(details);
      }

      if (href) {
        const jumps = document.createElement('div');
        jumps.className = 'course-jumps';

        const openChip = document.createElement('a');
        openChip.href = href;
        if (isPdf) {
          openChip.target = '_blank';
          openChip.rel = 'noopener noreferrer';
        }
        openChip.className = 'chapter-chip chip-all';
        openChip.textContent = isPdf ? 'Apri PDF originale' : 'Apri capitolo e simulazioni';
        jumps.appendChild(openChip);
        bottom.appendChild(jumps);
      }

      card.appendChild(bottom);
      grid.appendChild(card);
    });
  }

  function initFilters() {
    const pills = Array.from(document.querySelectorAll('.filter-pill'));
    if (!pills.length) return;

    pills.forEach((pill) => {
      pill.addEventListener('click', () => {
        const filter = pill.getAttribute('data-filter') || 'all';
        if (pill.classList.contains('is-active')) return;

        const apply = () => {
          pills.forEach((p) => p.classList.toggle('is-active', p === pill));
          document.querySelectorAll('#course-modules-grid .course-card').forEach((card) => {
            const cat = card.getAttribute('data-category');
            card.classList.toggle('is-filtered-out', filter !== 'all' && cat !== filter);
          });
        };

        const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        if (!document.startViewTransition || reduced) {
          apply();
          return;
        }
        document.startViewTransition(apply);
      });
    });
  }

  function initCourseSearch() {
    const data = window.PAGE_DATA;
    const input = document.getElementById('course-search-input');
    const panel = document.getElementById('course-search-results');
    if (!Array.isArray(data) || !input || !panel) return;

    // Flatten modules + subtopics for instant search
    const entries = [];
    data.forEach((ch) => {
      const href = resolveHref(ch);
      const subText = (ch.subs || []).map((s) => `${s.title} ${s.desc}`).join(' ');
      entries.push({
        id: ch.id,
        badge: `${ch.id} · ${ch.badge || ''}`.trim(),
        title: ch.title,
        href,
        hay: `${ch.id} ${ch.title} ${ch.ovSub || ''} ${subText}`.toLowerCase()
      });
    });

    let selectedIdx = 0;
    let matches = [];

    const close = () => {
      panel.classList.remove('is-open');
      input.setAttribute('aria-expanded', 'false');
    };

    const render = (qRaw) => {
      const q = qRaw.trim().toLowerCase();
      if (!q) {
        close();
        return;
      }
      const tokens = q.split(/\s+/);
      matches = entries.filter((e) => tokens.every((t) => e.hay.includes(t))).slice(0, 8);
      selectedIdx = 0;
      panel.innerHTML = '';

      if (!matches.length) {
        const empty = document.createElement('div');
        empty.className = 'search-empty';
        empty.textContent = 'Nessun modulo trovato. Prova con "kdtree", "lotus", "sql" o "acid".';
        panel.appendChild(empty);
      } else {
        matches.forEach((hit, i) => {
          const el = document.createElement(hit.href ? 'a' : 'div');
          if (hit.href) {
            el.href = hit.href;
            if (isPdfLink(hit.href)) {
              el.target = '_blank';
              el.rel = 'noopener noreferrer';
            }
          }
          el.className = 'search-hit' + (i === 0 ? ' is-selected' : '');
          el.setAttribute('role', 'option');

          const t = document.createElement('span');
          t.textContent = hit.title;
          const c = document.createElement('span');
          c.className = 'search-hit-course';
          c.textContent = hit.badge;
          el.append(t, c);
          panel.appendChild(el);
        });
      }

      panel.classList.add('is-open');
      input.setAttribute('aria-expanded', 'true');
    };

    input.addEventListener('input', () => render(input.value));
    input.addEventListener('keydown', (e) => {
      if (!panel.classList.contains('is-open')) {
        if (e.key === 'Escape') input.blur();
        return;
      }
      const items = panel.querySelectorAll('.search-hit');
      if (e.key === 'ArrowDown' && items.length) {
        e.preventDefault();
        selectedIdx = (selectedIdx + 1) % items.length;
        items.forEach((el, i) => el.classList.toggle('is-selected', i === selectedIdx));
      } else if (e.key === 'ArrowUp' && items.length) {
        e.preventDefault();
        selectedIdx = (selectedIdx - 1 + items.length) % items.length;
        items.forEach((el, i) => el.classList.toggle('is-selected', i === selectedIdx));
      } else if (e.key === 'Enter' && matches[selectedIdx]?.href) {
        e.preventDefault();
        window.location.href = matches[selectedIdx].href;
      } else if (e.key === 'Escape') {
        e.preventDefault();
        close();
        input.blur();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && !e.target.matches('input, textarea, select')) {
        e.preventDefault();
        input.focus();
        input.select();
      }
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.search-wrap')) close();
    });
  }

  function initThemeToggle() {
    const meta = document.querySelector('meta[name="color-scheme"]');
    const btn = document.getElementById('home-theme-toggle');
    if (!meta || !btn) return;

    const getScheme = () => {
      const c = meta.getAttribute('content');
      if (c === 'dark' || c === 'light') return c;
      return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    };

    const syncBtn = () => {
      const s = getScheme();
      btn.innerHTML =
        s === 'dark'
          ? '<i class="bi bi-sun-fill" aria-hidden="true"></i> <span>Chiaro</span>'
          : '<i class="bi bi-moon-stars-fill" aria-hidden="true"></i> <span>Scuro</span>';
    };
    syncBtn();

    btn.addEventListener('click', () => {
      const next = getScheme() === 'dark' ? 'light' : 'dark';
      meta.setAttribute('content', next);
      try {
        localStorage.setItem('home-color-scheme', next);
      } catch (_) {}
      syncBtn();
    });
  }

  function initScrollBarFallback() {
    if (window.CSS?.supports?.('container-type', 'scroll-state')) return;
    const bar = document.querySelector('.home-topbar');
    if (!bar) return;
    let lastY = window.scrollY;
    window.addEventListener(
      'scroll',
      () => {
        const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        const y = Math.max(0, Math.min(window.scrollY, maxScroll));
        if (y === lastY) return;
        bar.classList.toggle('is-hidden', y > lastY && y > bar.offsetHeight);
        lastY = y;
      },
      { passive: true }
    );
  }

  document.addEventListener('DOMContentLoaded', () => {
    renderCourseModules();
    initFilters();
    initCourseSearch();
    initThemeToggle();
    initScrollBarFallback();
  });
})();
