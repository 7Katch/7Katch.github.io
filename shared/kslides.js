/**
 * KatchSlides Engine v2.0
 * Workspace: 7Katch.github.io/shared/kslides.js
 * Motion engineered following Emil Kowalski's animation, choreography & performance skills:
 *  - Instantaneous keyboard response (skips View Transition on rapid/keyboard navigation)
 *  - Pointer/button directional View Transitions (240ms --ease-out + 2px blur seam)
 *  - Top-layer animated exit helper (closeTopLayer) for Firefox/Safari
 *  - Direct clip-path & transform writes (zero inherited CSS var recalc) on Photo Edit Slider
 *  - Dual Exponential Stress Simulation (P5.js passive loop + GSAP timeline) on #bcn-stress-sim
 *  - Composited WAAPI celebration burst on Approval
 */

(function () {
  'use strict';

  if (typeof HTMLElement !== 'undefined' && !Object.hasOwn(HTMLElement.prototype, 'popover')) {
    import('https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js').catch(() => {});
  }

  const prefersReducedMotion = () =>
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  // ── 1. TOP-LAYER EXIT FALLBACK HELPER (modern-web-guidance) ──
  let supportsDisplayTransition;
  function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
      return false;
    }
    const probe = document.createElement('div');
    probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = 'none';
    supportsDisplayTransition = getComputedStyle(probe).display === 'block';
    probe.remove();
    return supportsDisplayTransition;
  }

  function supportsTopLayerExit() {
    return Boolean(window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay());
  }

  async function closeTopLayerDialog(dialog) {
    if (!dialog || !dialog.open) return;
    if (!supportsTopLayerExit() && !prefersReducedMotion()) {
      dialog.setAttribute('data-closing', '');
      const animations = dialog.getAnimations({ subtree: true });
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((a) => a.finished)),
          new Promise((r) => setTimeout(r, 350))
        ]);
      }
      dialog.removeAttribute('data-closing');
    }
    dialog.close();
  }

  // ── 2. DUAL EXPONENTIAL STRESS GRAPH (GSAP + P5 Passive Pattern) ──
  let stressSimInstance = null;
  let stressSimAutoPlayed = false;

  function initPostWorkStressSim() {
    const container = document.getElementById('bcn-stress-sim');
    if (!container || typeof KatchSimulation === 'undefined') return;

    const steps = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    // Exponential divergence without boyfriend: S(t) = 24 * exp(0.178 * t), capped cleanly at 100
    const withoutMePts = steps.map((t) => ({
      x: t,
      y: Math.min(100, Math.round(24 * Math.exp(0.178 * t)))
    }));
    // Exponential decay -> 0 with boyfriend: S(t) = 78 * exp(-0.52 * t) -> approaches 0 as t -> inf
    const withMePts = steps.map((t) => ({
      x: t,
      y: Math.max(1, Math.round(78 * Math.exp(-0.52 * t)))
    }));

    const coralRGB = [248, 113, 113];
    const tealRGB = KatchColors.teal;

    stressSimInstance = KatchSimulation.create(
      'bcn-stress-sim',
      540,
      310,
      (p, factory) => {
        // Base axes via KatchGraph
        p.stressGraph = factory.createGraph(
          'bcn-stress-curves',
          74,
          216,
          424,
          176,
          'Ore dopo il rientro da lavoro (t -> inf)',
          'Stress %',
          { min: 0, max: 8, step: 1 },
          { min: 0, max: 100, step: 20 }
        );

        const buildSeries = (arr, col) =>
          arr.map((pt, idx) => {
            const prev = arr[Math.max(0, idx - 1)];
            const prevCoords = p.stressGraph.getCoords(prev.x, prev.y);
            const currCoords = p.stressGraph.getCoords(pt.x, pt.y);
            return {
              xVal: pt.x,
              yVal: pt.y,
              alpha: idx === 0 ? 255 : 0,
              r: col[0],
              g: col[1],
              b: col[2],
              lineAlpha: 0,
              drawX: idx === 0 ? currCoords.x : prevCoords.x,
              drawY: idx === 0 ? currCoords.y : prevCoords.y
            };
          });

        // Primary points rendered by factory.drawGraph = "Con me" (Teal exponential decay -> 0)
        p.stressGraph.points = buildSeries(withMePts, tealRGB);
        // Secondary curve = "Senza di me" (Coral exponential growth)
        p.withoutSeries = buildSeries(withoutMePts, coralRGB);
        p.asymptoteAlpha = { val: 0 };
      },
      (p, factory) => {
        // Draw base axes + "Con me" decaying curve
        factory.drawGraph(p.stressGraph);

        // Draw "Senza di me" exponential growth curve passively
        const g = p.stressGraph;
        const pts = p.withoutSeries;
        for (let i = 1; i < pts.length; i++) {
          const prev = pts[i - 1];
          const curr = pts[i];
          if (curr.lineAlpha > 0) {
            const cPrev = g.getCoords(prev.xVal, prev.yVal);
            p.stroke(coralRGB[0], coralRGB[1], coralRGB[2], curr.lineAlpha);
            p.strokeWeight(3);
            p.line(cPrev.x, cPrev.y, curr.drawX, curr.drawY);
          }
        }
        p.noStroke();
        for (let i = 0; i < pts.length; i++) {
          const pt = pts[i];
          if (pt.alpha > 0) {
            const c = g.getCoords(pt.xVal, pt.yVal);
            p.fill(coralRGB[0], coralRGB[1], coralRGB[2], pt.alpha);
            p.drawingContext.shadowBlur = 10;
            p.drawingContext.shadowColor = `rgba(${coralRGB[0]}, ${coralRGB[1]}, ${coralRGB[2]}, ${pt.alpha / 255})`;
            p.circle(c.x, c.y, 9);
            p.drawingContext.shadowBlur = 0;
          }
        }

        // Asymptote y -> 0 highlight label
        if (p.asymptoteAlpha.val > 0) {
          const endWith = g.getCoords(8, 1);
          const endWithout = g.getCoords(8, 100);
          factory.drawLabel('Senza di me: e^(kt)', endWithout.x - 135, endWithout.y + 14, {
            col: coralRGB,
            size: 11,
            alpha: p.asymptoteAlpha.val
          });
          factory.drawLabel('Con me: lim -> 0%', endWith.x - 128, endWith.y - 14, {
            col: tealRGB,
            size: 11,
            alpha: p.asymptoteAlpha.val
          });
        }
      },
      (p, factory, tl) => {
        factory.animCaption(
          tl,
          p.cap,
          'Ore 19:00 Fine lavoro: senza di me lo stress cresce esponenzialmente...',
          0,
          0.3
        );

        for (let i = 1; i < p.withoutSeries.length; i++) {
          const ptBad = p.withoutSeries[i];
          const ptGood = p.stressGraph.points[i];
          const cBad = p.stressGraph.getCoords(ptBad.xVal, ptBad.yVal);
          const cGood = p.stressGraph.getCoords(ptGood.xVal, ptGood.yVal);

          tl.set([ptBad, ptGood], { lineAlpha: 255 })
            .to(
              ptBad,
              { drawX: cBad.x, drawY: cBad.y, duration: 0.28, ease: 'power2.out' },
              '>'
            )
            .to(
              ptGood,
              { drawX: cGood.x, drawY: cGood.y, duration: 0.28, ease: 'power2.out' },
              '<'
            )
            .to([ptBad, ptGood], { alpha: 255, duration: 0.14 }, '<0.14');
        }

        tl.to(p.asymptoteAlpha, { val: 255, duration: 0.35, ease: 'power2.out' });

        factory.animCaption(
          tl,
          p.cap,
          'Con me a casa (cena cinese + coccole): lo stress decade esponenzialmente a 0%!',
          '<',
          1.4
        );
      }
    );

    window.bcnStressStart = function () {
      stressSimInstance?.animStart();
    };
    window.bcnStressReset = function () {
      stressSimInstance?.animReset();
    };
  }

  // ── 3. INTERACTIVE PHOTO EDIT SLIDER (Emil clip-path: inset recipe) ──
  function initPhotoCompareSlider() {
    const frame = document.getElementById('ks-photo-compare');
    const gradedWrap = document.getElementById('ks-photo-graded');
    const divider = document.getElementById('ks-photo-divider');
    if (!frame || !gradedWrap || !divider) return;

    let activePointerId = null;

    const setRatio = (pct) => {
      const clamped = Math.min(94, Math.max(6, pct));
      // Write directly to target elements — never an inherited CSS variable on parent
      gradedWrap.style.clipPath = `inset(0 ${(100 - clamped).toFixed(1)}% 0 0)`;
      divider.style.left = `${clamped.toFixed(1)}%`;
      frame.setAttribute('aria-valuenow', String(Math.round(clamped)));
    };

    const updateFromClientX = (clientX) => {
      const rect = frame.getBoundingClientRect();
      if (!rect.width) return;
      const pct = ((clientX - rect.left) / rect.width) * 100;
      setRatio(pct);
    };

    frame.addEventListener('pointerdown', (e) => {
      // Multi-touch protection (Emil gesture rule)
      if (activePointerId !== null) return;
      activePointerId = e.pointerId;
      frame.setPointerCapture?.(e.pointerId);
      updateFromClientX(e.clientX);
    });

    frame.addEventListener('pointermove', (e) => {
      if (e.pointerId !== activePointerId) return;
      updateFromClientX(e.clientX);
    });

    const endDrag = (e) => {
      if (e.pointerId !== activePointerId) return;
      activePointerId = null;
    };
    frame.addEventListener('pointerup', endDrag);
    frame.addEventListener('pointercancel', endDrag);

    // Keyboard support when slider is focused
    frame.addEventListener('keydown', (e) => {
      const current = Number(frame.getAttribute('aria-valuenow') || 55);
      if (e.key === 'ArrowLeft') {
        e.stopPropagation();
        e.preventDefault();
        setRatio(current - 6);
      } else if (e.key === 'ArrowRight') {
        e.stopPropagation();
        e.preventDefault();
        setRatio(current + 6);
      }
    });
  }

  // ── 4. COMPOSITED WAAPI CELEBRATION BURST (Rare Delight Tier) ──
  function spawnApprovalCelebration(originBtn) {
    if (prefersReducedMotion() || !originBtn?.animate) return;
    const rect = originBtn.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const palette = ['#ff6b57', '#fbbf24', '#22d3ee', '#34d399', '#f472b6'];

    for (let i = 0; i < 22; i++) {
      const dot = document.createElement('span');
      dot.className = 'ks-confetti-dot';
      dot.style.left = `${cx}px`;
      dot.style.top = `${cy}px`;
      dot.style.backgroundColor = palette[i % palette.length];
      document.body.appendChild(dot);

      const angle = (Math.PI * 2 * i) / 22 + (Math.random() - 0.5) * 0.25;
      const dist = 65 + Math.random() * 115;
      const tx = Math.cos(angle) * dist;
      const ty = Math.sin(angle) * dist - 28;

      const anim = dot.animate(
        [
          { transform: 'translate(-50%, -50%) scale(0.95)', opacity: 1 },
          { transform: `translate(calc(-50% + ${tx.toFixed(0)}px), calc(-50% + ${ty.toFixed(0)}px)) scale(0.4)`, opacity: 0 }
        ],
        {
          duration: 560 + Math.random() * 180,
          easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
          fill: 'forwards'
        }
      );
      anim.finished.finally(() => dot.remove());
    }
  }

  // ── 5. MAIN DECK CONTROLLER ───────────────────────────────────
  const KatchSlides = {
    currentIndex: 0,
    slides: [],
    sorterDialog: null,
    notesDialog: null,
    activeTransition: null,

    init() {
      this.slides = Array.from(document.querySelectorAll('.kslide'));
      if (!this.slides.length) return;

      this.sorterDialog = document.getElementById('kslides-overview');
      this.notesDialog = document.getElementById('kslides-notes');

      this.slides.forEach((slide, idx) => {
        slide.dataset.slideIndex = String(idx);
        const heading = slide.querySelector('h1, h2');
        if (heading && !heading.hasAttribute('tabindex')) {
          heading.setAttribute('tabindex', '-1');
        }
      });

      const hashMatch = window.location.hash.match(/^#slide-(\d+)$/);
      const startIdx = hashMatch
        ? Math.min(Math.max(parseInt(hashMatch[1], 10) - 1, 0), this.slides.length - 1)
        : 0;

      initPostWorkStressSim();
      initPhotoCompareSlider();
      this.buildSorterThumbnails();
      this.setupDialogFallbacks();
      this.bindControls();
      this.bindThemeToggle();
      this.bindInteractiveExtras();

      this.applySlideState(startIdx);
    },

    applySlideState(index) {
      this.currentIndex = index;
      this.slides.forEach((slide, i) => {
        const active = i === index;
        slide.classList.toggle('is-active', active);
        slide.inert = !active;
      });

      const total = this.slides.length;
      const counterEl = document.getElementById('kslides-counter');
      if (counterEl) {
        counterEl.textContent = `${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
      }

      // Composited scaleX() update instead of layout width
      const progressEl = document.getElementById('kslides-progress-bar');
      if (progressEl) {
        const ratio = total > 1 ? index / (total - 1) : 1;
        progressEl.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }

      const prevBtn = document.getElementById('ks-prev-btn');
      const nextBtn = document.getElementById('ks-next-btn');
      if (prevBtn) prevBtn.disabled = index === 0;
      if (nextBtn) nextBtn.disabled = index === total - 1;

      const noteTextEl = document.getElementById('kslides-notes-body');
      const activeSlide = this.slides[index];
      if (noteTextEl && activeSlide) {
        noteTextEl.textContent =
          activeSlide.dataset.note ||
          'Sorridi e lasciale il tempo di leggere: l argomentazione e inattaccabile.';
      }

      document.querySelectorAll('.ks-thumb-btn').forEach((btn, i) => {
        if (i === index) {
          btn.setAttribute('aria-current', 'step');
        } else {
          btn.removeAttribute('aria-current');
        }
      });

      history.replaceState(null, '', `#slide-${index + 1}`);

      // Auto-play dual exponential stress simulation first time user reaches Slide 8 (Motivo 06)
      if (activeSlide && activeSlide.querySelector('#bcn-stress-sim') && !stressSimAutoPlayed) {
        stressSimAutoPlayed = true;
        setTimeout(() => stressSimInstance?.animStart(), 220);
      }

      document.dispatchEvent(
        new CustomEvent('kslidechange', { detail: { index, slide: activeSlide } })
      );
    },

    /**
     * @param {number} targetIndex
     * @param {'forward'|'backward'} [explicitDirection]
     * @param {{ viaKeyboard?: boolean }} [opts]
     */
    goTo(targetIndex, explicitDirection, opts = {}) {
      if (targetIndex < 0 || targetIndex >= this.slides.length) return;
      if (targetIndex === this.currentIndex) return;

      const direction =
        explicitDirection || (targetIndex > this.currentIndex ? 'forward' : 'backward');

      const routeFocus = () => {
        const activeHeading = this.slides[this.currentIndex]?.querySelector('h1, h2');
        activeHeading?.focus({ preventScroll: true });
      };

      const updateDOM = () => {
        this.applySlideState(targetIndex);
      };

      // Emil Kowalski Hard Rule: Never animate keyboard-initiated navigation (instant response!)
      if (opts.viaKeyboard || !document.startViewTransition) {
        this.activeTransition?.skipTransition?.();
        updateDOM();
        routeFocus();
        return;
      }

      // Survive rapid clicks cleanly: skip any in-flight ViewTransition before starting next
      this.activeTransition?.skipTransition?.();

      try {
        const transition = document.startViewTransition({
          update: updateDOM,
          types: [direction]
        });
        this.activeTransition = transition;
        transition.finished.finally(() => {
          if (this.activeTransition === transition) this.activeTransition = null;
          routeFocus();
        });
      } catch (_) {
        const transition = document.startViewTransition(updateDOM);
        transition.finished.finally(routeFocus);
      }
    },

    next(opts) {
      this.goTo(this.currentIndex + 1, 'forward', opts);
    },

    prev(opts) {
      this.goTo(this.currentIndex - 1, 'backward', opts);
    },

    buildSorterThumbnails() {
      const grid = document.getElementById('kslides-sorter-grid');
      if (!grid) return;
      grid.innerHTML = '';

      this.slides.forEach((slide, idx) => {
        const title =
          slide.dataset.slideTitle ||
          slide.querySelector('h1, h2')?.textContent?.trim() ||
          `Slide ${idx + 1}`;
        const badge = slide.querySelector('.kslide-pill')?.textContent?.trim() || `Slide ${idx + 1}`;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ks-thumb-btn';
        if (idx === 0) btn.setAttribute('autofocus', '');
        btn.innerHTML = `
          <span class="ks-thumb-num">${String(idx + 1).padStart(2, '0')} - ${badge}</span>
          <span class="ks-thumb-title">${title}</span>
        `;
        btn.addEventListener('click', async () => {
          await closeTopLayerDialog(this.sorterDialog);
          this.goTo(idx);
        });
        grid.appendChild(btn);
      });
    },

    setupDialogFallbacks() {
      if (!this.sorterDialog) return;

      // Route Esc / cancel through animated close helper
      this.sorterDialog.addEventListener('cancel', (event) => {
        event.preventDefault();
        closeTopLayerDialog(this.sorterDialog);
      });

      const closeForm = this.sorterDialog.querySelector('form[method="dialog"]');
      closeForm?.addEventListener('submit', (event) => {
        event.preventDefault();
        closeTopLayerDialog(this.sorterDialog);
      });

      if (!('closedBy' in HTMLDialogElement.prototype)) {
        this.sorterDialog.addEventListener('click', (event) => {
          if (event.target !== this.sorterDialog) return;
          const rect = this.sorterDialog.getBoundingClientRect();
          const isDialogContent =
            rect.top <= event.clientY &&
            event.clientY <= rect.top + rect.height &&
            rect.left <= event.clientX &&
            event.clientX <= rect.left + rect.width;
          if (!isDialogContent) {
            closeTopLayerDialog(this.sorterDialog);
          }
        });
      }
    },

    bindControls() {
      document.getElementById('ks-prev-btn')?.addEventListener('click', () => this.prev());
      document.getElementById('ks-next-btn')?.addEventListener('click', () => this.next());

      document.querySelectorAll('[data-goto-slide]').forEach((el) => {
        el.addEventListener('click', () => {
          const target = parseInt(el.getAttribute('data-goto-slide'), 10);
          if (!Number.isNaN(target)) this.goTo(target);
        });
      });

      document.getElementById('ks-grid-btn')?.addEventListener('click', () => {
        if (this.sorterDialog && !this.sorterDialog.open) {
          this.sorterDialog.showModal();
        }
      });

      document.getElementById('ks-fs-btn')?.addEventListener('click', () => {
        this.toggleFullscreen();
      });

      document.addEventListener('keydown', (e) => {
        if (e.target.matches('input, textarea, select')) return;
        if (e.target.closest('#ks-photo-compare') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
          return;
        }
        if (this.sorterDialog?.open) return;

        switch (e.key) {
          case 'ArrowRight':
          case 'PageDown':
          case ' ':
            if (e.key === ' ' && e.target.closest('button, a')) return;
            e.preventDefault();
            this.next({ viaKeyboard: true });
            break;
          case 'ArrowLeft':
          case 'PageUp':
            e.preventDefault();
            this.prev({ viaKeyboard: true });
            break;
          case 'Home':
            e.preventDefault();
            this.goTo(0, 'backward', { viaKeyboard: true });
            break;
          case 'End':
            e.preventDefault();
            this.goTo(this.slides.length - 1, 'forward', { viaKeyboard: true });
            break;
          case 'g':
          case 'G':
            e.preventDefault();
            if (this.sorterDialog && !this.sorterDialog.open) {
              this.sorterDialog.showModal();
            }
            break;
          case 'f':
          case 'F':
            e.preventDefault();
            this.toggleFullscreen();
            break;
          case 'n':
          case 'N':
            e.preventDefault();
            if (this.notesDialog && typeof this.notesDialog.togglePopover === 'function') {
              this.notesDialog.togglePopover();
            }
            break;
        }
      });

      // Velocity-aware horizontal swipe (Emil momentum rule: distance >= 50 OR flick velocity > 0.18)
      let touchStartX = 0;
      let touchStartY = 0;
      let touchStartTime = 0;
      const stage = document.querySelector('.kslides-stage');
      if (stage) {
        stage.addEventListener(
          'touchstart',
          (e) => {
            if (e.target.closest('#ks-photo-compare')) return;
            touchStartX = e.changedTouches[0].screenX;
            touchStartY = e.changedTouches[0].screenY;
            touchStartTime = Date.now();
          },
          { passive: true }
        );
        stage.addEventListener(
          'touchend',
          (e) => {
            if (e.target.closest('#ks-photo-compare') || !touchStartTime) return;
            const dx = e.changedTouches[0].screenX - touchStartX;
            const dy = e.changedTouches[0].screenY - touchStartY;
            const dt = Math.max(1, Date.now() - touchStartTime);
            const velocity = Math.abs(dx) / dt;
            touchStartTime = 0;

            if (Math.abs(dx) > Math.abs(dy) * 1.35 && (Math.abs(dx) >= 50 || velocity > 0.25)) {
              if (dx < 0) this.next();
              else this.prev();
            }
          },
          { passive: true }
        );
      }
    },

    toggleFullscreen() {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    },

    bindThemeToggle() {
      const meta = document.querySelector('meta[name="color-scheme"]');
      const btn = document.getElementById('ks-theme-toggle');
      if (!meta || !btn) return;

      const getRenderedScheme = () => {
        const content = meta.getAttribute('content') || 'light dark';
        if (content === 'dark' || content === 'light') return content;
        return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      };

      btn.addEventListener('click', () => {
        const current = getRenderedScheme();
        const target = current === 'dark' ? 'light' : 'dark';
        const sysPref = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';

        try {
          if (target === sysPref) {
            localStorage.removeItem('color-scheme');
            meta.setAttribute('content', 'light dark');
            return;
          }
          localStorage.setItem('color-scheme', target);
        } catch (_) {}

        meta.setAttribute('content', target);
      });

      window.addEventListener('storage', (e) => {
        if (e.key === 'color-scheme') {
          meta.setAttribute('content', e.newValue ?? 'light dark');
        }
      });
    },

    bindInteractiveExtras() {
      const runawayBtn = document.getElementById('ks-btn-runaway');
      const approveBtn = document.getElementById('ks-btn-approve');
      const banner = document.getElementById('ks-approval-banner');

      if (runawayBtn) {
        let dodgeCount = 0;
        const labels = [
          'Rifiuta visto',
          'Sicura sicura?',
          'Errore 403: Rifiuto non autorizzato',
          'Pensa ai ravioli cinesi caldi!',
          'Opzione disattivata per eccesso di amore'
        ];

        const dodge = () => {
          dodgeCount++;
          if (!prefersReducedMotion()) {
            const rx = (Math.random() * 2 - 1) * 125;
            const ry = (Math.random() * 2 - 1) * 48;
            runawayBtn.style.transform = `translate(${rx.toFixed(0)}px, ${ry.toFixed(0)}px)`;
          }
          const labelSpan = runawayBtn.querySelector('span');
          if (labelSpan) {
            labelSpan.textContent = labels[Math.min(dodgeCount, labels.length - 1)];
          }
          if (dodgeCount >= 3 && approveBtn && !prefersReducedMotion()) {
            approveBtn.style.transform = 'scale(1.05)';
          }
        };

        runawayBtn.addEventListener('pointerenter', dodge);
        runawayBtn.addEventListener('click', (e) => {
          e.preventDefault();
          dodge();
        });
      }

      if (approveBtn && banner) {
        approveBtn.addEventListener('click', () => {
          banner.classList.add('is-visible');
          if (runawayBtn) runawayBtn.style.display = 'none';
          approveBtn.innerHTML = '<i class="bi bi-patch-check-fill"></i> Ospitalita Approvata!';
          spawnApprovalCelebration(approveBtn);
        });
      }
    }
  };

  window.KatchSlides = KatchSlides;

  document.addEventListener('DOMContentLoaded', () => {
    KatchSlides.init();
  });
})();
