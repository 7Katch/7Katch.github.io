/**
 * 7Katch Homepage Controller v2.0
 * File: shared/home.js
 * Features:
 *  - Interactive Chromatic Slide Showcase (slide + fade-in/fade-out, Prev/Next, Pause/Play per WCAG 2.2.2)
 *  - Category Filter Pills with View Transition crossfade/morph
 *  - Instantaneous '/' Chapter & Course Search across all 37 modules
 *  - Dual Theme Toggle (<meta name="color-scheme"> + localStorage)
 */

(function () {
  'use strict';

  const SEARCH_INDEX = [
    // ADS
    { course: 'ADS', title: 'Advanced Database Systems (Indice)', href: 'ADS/index.html', keys: 'dbms sql er database ads' },
    { course: 'ADS · 06b', title: 'kd-tree da Zero (Simulazioni 2D & Nearest Neighbor)', href: 'ADS/argomenti/06-kdtree-intro.html', keys: 'kdtree spaziale bentley range query' },
    { course: 'ADS · 07', title: 'Parallel kd-tree (Pkd-tree, SIGMOD 2025)', href: 'ADS/argomenti/07-pkd-tree.html', keys: 'pkdtree work span cache weight balance' },
    { course: 'ADS · 08', title: 'Semantic Operators & LOTUS (PVLDB 2025)', href: 'ADS/argomenti/semantic-operators.html', keys: 'llm topk groupby lotus vllm faiss proxy' },

    // SO
    { course: 'SO', title: 'Sistemi Operativi (Indice)', href: 'SO/index.html', keys: 'os kernel sistemi operativi' },
    { course: 'SO · 01', title: 'Architettura dei Sistemi Operativi', href: 'SO/argomenti/01-sistemi-operativi.html', keys: 'syscall interrupt dual mode kernel' },
    { course: 'SO · 02', title: 'Processi e Context Switch', href: 'SO/argomenti/02-processi.html', keys: 'pcb fork exec stati processo' },
    { course: 'SO · 03', title: 'Thread e Concorrenza', href: 'SO/argomenti/03-thread.html', keys: 'multithreading amdahl pthread user kernel' },
    { course: 'SO · 04', title: 'CPU Scheduling', href: 'SO/argomenti/04-cpu-scheduling.html', keys: 'fcfs sjf round robin prelazione' },
    { course: 'SO · 05', title: 'Sincronizzazione dei Processi', href: 'SO/argomenti/05-sincronizzazione.html', keys: 'mutex semafori monitor sezione critica' },
    { course: 'SO · 06', title: 'Deadlocks', href: 'SO/argomenti/06-deadlocks.html', keys: 'stallo banchiere coffman grafo attese' },
    { course: 'SO · 07', title: 'Main Memory', href: 'SO/argomenti/07-main-memory.html', keys: 'paginazione segmentazione tlb frammentazione' },
    { course: 'SO · 08', title: 'Virtual Memory', href: 'SO/argomenti/08-virtual-memory.html', keys: 'page fault lru belady thrashing demand paging' },
    { course: 'SO · 09', title: 'I/O Systems', href: 'SO/argomenti/09-io-systems.html', keys: 'dma polling driver interrupt' },
    { course: 'SO · 10', title: 'Mass Storage', href: 'SO/argomenti/10-mass-storage.html', keys: 'disco ssd raid sstf scan' },
    { course: 'SO · 11', title: 'File System', href: 'SO/argomenti/11-file-system.html', keys: 'inode fat directory allocazione' },
    { course: 'SO · 12', title: 'Embedded Systems', href: 'SO/argomenti/12-embedded-systems.html', keys: 'rtos real time rate monotonic edf' },
    { course: 'SO · 13', title: 'Sicurezza', href: 'SO/argomenti/13-sicurezza.html', keys: 'crittografia acl autenticazione protezione' },
    { course: 'SO · 14', title: 'Laboratori e Teoria Pratica', href: 'SO/argomenti/14-laboratori-teoria.html', keys: 'bash c posix esercizi lab' },

    // TDC
    { course: 'TDC', title: 'Teoria dei Circuiti (Indice)', href: 'TDC/index.html', keys: 'elettrotecnica reti circuiti' },
    { course: 'TDC · 01', title: 'Grandezze Elettriche Fondamentali', href: 'TDC/argomenti/01-grandezze-elettriche.html', keys: 'corrente tensione carica flusso' },
    { course: 'TDC · 04', title: 'Topologia delle Reti e Leggi di Kirchhoff', href: 'TDC/argomenti/04-topologia-reti.html', keys: 'lkc lkt grafo maglie nodi' },
    { course: 'TDC · 06', title: 'Analisi e Teoremi delle Reti (Thévenin / Norton)', href: 'TDC/argomenti/06-analisi-teoremi.html', keys: 'sovrapposizione thevenin norton millman' },
    { course: 'TDC · 07', title: 'Doppi Bipoli', href: 'TDC/argomenti/07-doppi-bipoli.html', keys: 'matrici impedenza ammettenza ibrida trasformatore' },
    { course: 'TDC · 08', title: 'Condensatore e Induttore', href: 'TDC/argomenti/08-condensatore-induttore.html', keys: 'bipoli dinamici energia' },
    { course: 'TDC · 09', title: 'Regime Transitorio (Circuiti RC e RL)', href: 'TDC/argomenti/09-regime-transitorio.html', keys: 'equazioni differenziali costante tempo tau' },
    { course: 'TDC · 10', title: 'Regime Sinusoidale e Fasori', href: 'TDC/argomenti/10-regime-sinusoidale.html', keys: 'impedenza potenza attiva reattiva boucherot' },

    // EDIDS
    { course: 'EDIDS', title: 'Ingegneria del Software (Indice)', href: 'EDIDS/index.html', keys: 'software engineering oop' },
    { course: 'EDIDS · 02', title: 'Ciclo di Vita del Software', href: 'EDIDS/argomenti/02-ciclo-di-vita.html', keys: 'agile scrum waterfall iterativo' },
    { course: 'EDIDS · 03', title: 'Ingegneria dei Requisiti', href: 'EDIDS/argomenti/03-ingegneria-requisiti.html', keys: 'use case user stories elicitazione' },
    { course: 'EDIDS · 04', title: 'Architettura del Software', href: 'EDIDS/argomenti/04-architettura.html', keys: 'mvc layered microservizi stili' },
    { course: 'EDIDS · 05', title: 'Modellazione UML e Design Patterns (GRASP & GoF)', href: 'EDIDS/argomenti/05-modellazione-design.html', keys: 'singleton factory strategy observer uml grasp gof' },
    { course: 'EDIDS · 06', title: 'Strumenti e DevOps', href: 'EDIDS/argomenti/06-strumenti-devops.html', keys: 'git ci cd testing build' },
    { course: 'EDIDS · 07', title: 'Cloud Computing e AWS', href: 'EDIDS/argomenti/07-cloud-aws.html', keys: 'ec2 s3 cloud iaas paas' },

    // FCA
    { course: 'FCA', title: 'Fondamenti di Controlli Automatici (Indice)', href: 'FCA/fca.html', keys: 'controlli sistemi dinamici retroazione' },
    { course: 'FCA · 01', title: 'Modelli a Flusso Continuo', href: 'FCA/argomenti/01-flusso-continuo.html', keys: 'equazioni stato laplace trasferimento' },
    { course: 'FCA · 02', title: 'Sistemi a Decisione e Tempo Discreto', href: 'FCA/argomenti/02-decisione-td.html', keys: 'differenze z-trasformata campionamento' }
  ];

  /* ── 1. INTERACTIVE SHOWCASE SLIDER (Loaded from JSON, latest 4 events) ── */
  function buildShowcaseSlide(ev, isFirst) {
    const article = document.createElement('article');
    article.className = `showcase-slide ${ev.theme || 'theme-lotus'}${isFirst ? ' is-active' : ''}`;
    article.inert = !isFirst;

    const left = document.createElement('div');

    const badge = document.createElement('span');
    badge.className = 'showcase-badge';
    if (ev.badgeIcon) {
      const icon = document.createElement('i');
      icon.className = `bi ${ev.badgeIcon}`;
      icon.setAttribute('aria-hidden', 'true');
      badge.appendChild(icon);
    }
    const badgeLabel = ev.date ? `${ev.badge || 'Novità'} · ${ev.date}` : (ev.badge || 'Novità');
    badge.appendChild(document.createTextNode(` ${badgeLabel}`));

    const h2 = document.createElement('h2');
    h2.className = 'showcase-title';
    h2.textContent = ev.title || '';

    const p = document.createElement('p');
    p.className = 'showcase-desc';
    p.textContent = ev.desc || '';

    const cta = document.createElement('a');
    cta.href = ev.href || '#';
    cta.className = 'showcase-cta';
    const ctaText = document.createElement('span');
    ctaText.textContent = ev.ctaText || 'Apri modulo';
    const ctaIcon = document.createElement('i');
    ctaIcon.className = 'bi bi-arrow-right';
    ctaIcon.setAttribute('aria-hidden', 'true');
    cta.append(ctaText, ctaIcon);

    left.append(badge, h2, p, cta);

    const graphic = document.createElement('div');
    graphic.className = 'showcase-graphic';
    graphic.setAttribute('aria-hidden', 'true');

    (ev.metrics || []).forEach((m) => {
      const row = document.createElement('div');
      row.className = 'sg-row';
      const lbl = document.createElement('span');
      lbl.textContent = m.label || '';
      const tag = document.createElement('span');
      tag.className = `sg-tag ${m.color || 'cyan'}`;
      tag.textContent = m.tag || '';
      row.append(lbl, tag);
      graphic.appendChild(row);
    });

    article.append(left, graphic);
    return article;
  }

  function buildShowcaseTab(ev, idx) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'showcase-tab';
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', idx === 0 ? 'true' : 'false');

    const dot = document.createElement('span');
    dot.className = `tab-dot ${ev.dotColor || 'violet'}`;
    btn.append(dot, document.createTextNode(ev.tabLabel || `0${idx + 1}`));
    return btn;
  }

  async function initShowcaseCarousel() {
    const wrap = document.getElementById('showcase-wrap');
    const stage = document.getElementById('showcase-stage');
    const tabsWrap = document.getElementById('showcase-tabs');
    const prevBtn = document.getElementById('sc-prev');
    const nextBtn = document.getElementById('sc-next');
    const pauseBtn = document.getElementById('sc-pause');
    if (!wrap || !stage || !tabsWrap) return;

    const src = wrap.getAttribute('data-events-src') || 'shared/showcase-events.json';
    let events = [];
    try {
      const res = await fetch(src);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const raw = await res.json();
      if (Array.isArray(raw)) {
        events = raw.slice(0, 4);
      }
    } catch (err) {
      console.error('Unable to load showcase JSON:', err);
      return;
    }

    if (!events.length) return;

    stage.innerHTML = '';
    tabsWrap.innerHTML = '';

    const slides = events.map((ev, i) => {
      const el = buildShowcaseSlide(ev, i === 0);
      stage.appendChild(el);
      return el;
    });

    const tabs = events.map((ev, i) => {
      const tb = buildShowcaseTab(ev, i);
      tabsWrap.appendChild(tb);
      return tb;
    });

    let current = 0;
    let paused = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let timerId = null;

    const showSlide = (nextIdx) => {
      const total = slides.length;
      const target = ((nextIdx % total) + total) % total;
      if (target === current) return;

      slides.forEach((sl, i) => {
        sl.classList.remove('is-active', 'is-prev');
        if (i === target) {
          sl.classList.add('is-active');
          sl.inert = false;
        } else {
          if (i < target) sl.classList.add('is-prev');
          sl.inert = true;
        }
      });

      tabs.forEach((tb, i) => {
        tb.setAttribute('aria-selected', i === target ? 'true' : 'false');
      });

      current = target;
    };

    const syncPauseUI = () => {
      if (!pauseBtn) return;
      pauseBtn.setAttribute('aria-label', paused ? 'Avvia scorrimento slide' : 'Metti in pausa slide');
      pauseBtn.setAttribute('title', paused ? 'Avvia scorrimento slide' : 'Metti in pausa slide');
      pauseBtn.innerHTML = paused
        ? '<i class="bi bi-play-fill" aria-hidden="true"></i>'
        : '<i class="bi bi-pause-fill" aria-hidden="true"></i>';
    };

    const stopAuto = () => {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
    };

    const startAuto = () => {
      stopAuto();
      if (paused) return;
      timerId = setInterval(() => {
        showSlide(current + 1);
      }, 5200);
    };

    syncPauseUI();
    startAuto();

    tabs.forEach((tb, idx) => {
      tb.addEventListener('click', () => {
        showSlide(idx);
        startAuto();
      });
    });

    prevBtn?.addEventListener('click', () => {
      showSlide(current - 1);
      startAuto();
    });

    nextBtn?.addEventListener('click', () => {
      showSlide(current + 1);
      startAuto();
    });

    pauseBtn?.addEventListener('click', () => {
      paused = !paused;
      syncPauseUI();
      if (paused) stopAuto();
      else startAuto();
    });

    wrap.addEventListener('pointerenter', stopAuto);
    wrap.addEventListener('pointerleave', startAuto);
    wrap.addEventListener('focusin', stopAuto);
    wrap.addEventListener('focusout', startAuto);
  }

  /* ── 2. CATEGORY FILTER WITH VIEW TRANSITION CROSSFADE ────── */
  function initCourseFilters() {
    const pills = Array.from(document.querySelectorAll('.filter-pill'));
    const cards = Array.from(document.querySelectorAll('.course-card'));
    if (!pills.length || !cards.length) return;

    pills.forEach((pill) => {
      pill.addEventListener('click', () => {
        const cat = pill.getAttribute('data-filter') || 'all';
        if (pill.classList.contains('is-active')) return;

        const applyFilter = () => {
          pills.forEach((p) => p.classList.toggle('is-active', p === pill));
          cards.forEach((card) => {
            const tags = (card.getAttribute('data-category') || '').split(/\s+/);
            const match = cat === 'all' || tags.includes(cat);
            card.classList.toggle('is-filtered-out', !match);
          });
        };

        const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        if (!document.startViewTransition || reduced) {
          applyFilter();
          return;
        }
        document.startViewTransition(applyFilter);
      });
    });
  }

  /* ── 3. INSTANT KEYBOARD SEARCH ('/') ─────────────────────── */
  function initSearch() {
    const input = document.getElementById('home-search-input');
    const panel = document.getElementById('home-search-results');
    if (!input || !panel) return;

    let selectedIdx = 0;
    let currentMatches = [];

    const closePanel = () => {
      panel.classList.remove('is-open');
      input.setAttribute('aria-expanded', 'false');
    };

    const renderMatches = (query) => {
      const q = query.trim().toLowerCase();
      if (!q) {
        closePanel();
        return;
      }

      const tokens = q.split(/\s+/);
      currentMatches = SEARCH_INDEX.filter((item) => {
        const hay = `${item.course} ${item.title} ${item.keys}`.toLowerCase();
        return tokens.every((t) => hay.includes(t));
      }).slice(0, 8);

      selectedIdx = 0;
      panel.innerHTML = '';

      if (!currentMatches.length) {
        const empty = document.createElement('div');
        empty.className = 'search-empty';
        empty.textContent = 'Nessun capitolo trovato. Prova con "kdtree", "deadlock", "lotus" o "fasori".';
        panel.appendChild(empty);
      } else {
        currentMatches.forEach((hit, idx) => {
          const a = document.createElement('a');
          a.href = hit.href;
          a.className = 'search-hit' + (idx === 0 ? ' is-selected' : '');
          a.setAttribute('role', 'option');

          const titleSpan = document.createElement('span');
          titleSpan.textContent = hit.title;

          const codeSpan = document.createElement('span');
          codeSpan.className = 'search-hit-course';
          codeSpan.textContent = hit.course;

          a.append(titleSpan, codeSpan);
          panel.appendChild(a);
        });
      }

      panel.classList.add('is-open');
      input.setAttribute('aria-expanded', 'true');
    };

    input.addEventListener('input', () => renderMatches(input.value));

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
        items[selectedIdx].scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'ArrowUp' && items.length) {
        e.preventDefault();
        selectedIdx = (selectedIdx - 1 + items.length) % items.length;
        items.forEach((el, i) => el.classList.toggle('is-selected', i === selectedIdx));
        items[selectedIdx].scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter' && currentMatches[selectedIdx]) {
        e.preventDefault();
        window.location.href = currentMatches[selectedIdx].href;
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closePanel();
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
      if (!e.target.closest('.search-wrap')) {
        closePanel();
      }
    });
  }

  /* ── 4. DUAL THEME TOGGLE & SCROLL HEADER FALLBACK ────────── */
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
      const scheme = getScheme();
      btn.innerHTML =
        scheme === 'dark'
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
    initShowcaseCarousel();
    initCourseFilters();
    initSearch();
    initThemeToggle();
    initScrollBarFallback();
  });
})();
