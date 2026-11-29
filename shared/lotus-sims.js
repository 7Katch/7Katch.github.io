/* ==========================================================================
   LOTUS: Semantic Operators & Optimization — Interactive Simulations & Diagrams
   File: shared/lotus-sims.js
   Covers Sections 2.4, 3.3, 3.4, and 4 of Patel et al. (PVLDB 2025)
   Framework: KatchSteppedSimulation + AnimFactory (shared/animation.js)
   Supports Full Projector Light Mode + Live Light/Dark Switch
   ========================================================================== */

(function () {
  'use strict';

  const SIM_W = 1000;
  const SIM_H = 420;
  const activeSims = [];

  function isDarkScheme() {
    const meta = document.querySelector('meta[name="color-scheme"]');
    return meta?.getAttribute('content') === 'dark';
  }

  function themePalette() {
    if (isDarkScheme()) {
      return {
        canvasBg: [11, 15, 25],
        panelBg: [18, 24, 38],
        panelBorder: [55, 65, 81],
        ink: [241, 245, 249],
        muted: [148, 163, 184],
        grid: [51, 65, 85],
        violet: [167, 139, 250],
        blue: [56, 189, 248],
        emerald: [52, 211, 153],
        amber: [251, 191, 36],
        coral: [248, 113, 113],
        capBg: [15, 23, 42],
        capInk: [241, 245, 249],
        capBorder: [51, 65, 85]
      };
    }
    return {
      canvasBg: [255, 255, 255],
      panelBg: [248, 250, 252],
      panelBorder: [203, 213, 225],
      ink: [15, 23, 42],
      muted: [71, 85, 105],
      grid: [226, 232, 240],
      violet: [91, 33, 182],
      blue: [29, 78, 216],
      emerald: [4, 120, 87],
      amber: [180, 83, 9],
      coral: [220, 38, 38],
      capBg: [241, 245, 249],
      capInk: [15, 23, 42],
      capBorder: [203, 213, 225]
    };
  }

  function installAdaptiveCaption(sim) {
    if (!sim || !sim.factory) return;
    sim.factory.drawCaption = function (capObj) {
      if (!capObj || capObj.alpha <= 0 || !capObj.text) return;
      const p = this.p;
      const pal = themePalette();
      const barH = 50;
      const barY = p.height - barH;
      const aRatio = capObj.alpha / 255;

      p.push();
      p.rectMode(p.CORNER);
      p.textAlign(p.LEFT, p.TOP);

      p.fill(pal.capBg[0], pal.capBg[1], pal.capBg[2], 248 * aRatio);
      p.noStroke();
      p.rect(0, barY, p.width, barH);

      p.stroke(pal.capBorder[0], pal.capBorder[1], pal.capBorder[2], 255 * aRatio);
      p.strokeWeight(1);
      p.line(0, barY, p.width, barY);

      p.noStroke();
      p.fill(pal.violet[0], pal.violet[1], pal.violet[2], capObj.alpha);
      p.textFont('JetBrains Mono');
      p.textSize(12);
      p.text('//', 20, barY + 16);

      p.fill(pal.capInk[0], pal.capInk[1], pal.capInk[2], capObj.alpha);
      p.textSize(12.5);
      p.textLeading(16);
      p.text(capObj.text, 46, barY + 10, p.width - 66, barH - 12);
      p.pop();
    };
  }

  function makeSteppedSim(id, setupFn, drawFn, steps) {
    if (!document.getElementById(id) || typeof KatchSteppedSimulation === 'undefined') return null;
    const sim = KatchSteppedSimulation.create(id, SIM_W, SIM_H, setupFn, drawFn, steps);
    // p.setup creates this.factory asynchronously on DOM ready, so also patch inside draw guard
    const origDraw = sim.drawFn;
    sim.drawFn = function (p, factory) {
      if (!factory._lightPatched) {
        installAdaptiveCaption(sim);
        factory._lightPatched = true;
      }
      const pal = themePalette();
      p.background(pal.canvasBg[0], pal.canvasBg[1], pal.canvasBg[2]);
      origDraw(p, factory, pal);
    };
    activeSims.push(sim);
    return sim;
  }

  /* ==========================================================================
     SIM 1 — Semantic Top-k (Sections 2.4 & 3.4):
     Quick-Select Pairwise Comparisons: Random Pivot vs Embedding (k + eps) Pivot
     ========================================================================== */
  function initTopKPivotSim() {
    // 8 candidate documents with true latent rank 1..8 (target K = 3)
    const randOrder = [6, 2, 8, 1, 7, 4, 3, 5]; // Random order; pivot picked = rank 7 (index 4)
    const embOrder = [1, 3, 2, 4, 6, 5, 8, 7];  // Sorted by embedding sim; (k + eps) = index 3 (rank 4)

    return makeSteppedSim(
      'sim-topk-pivot',
      (p, factory) => {
        const boxW = 68;
        const boxH = 44;
        const gap = 16;
        const startX = 250;

        p.randCards = randOrder.map((rk) => ({
          id: `Doc #${rk}`,
          rk,
          x: 0,
          y: 0,
          w: boxW,
          h: boxH,
          state: 'idle', // 'idle' | 'pivot' | 'cmp' | 'kept' | 'pruned' | 'winner'
          alpha: 255,
          scale: 1
        }));

        p.embCards = embOrder.map((rk) => ({
          id: `Doc #${rk}`,
          rk,
          x: 0,
          y: 0,
          w: boxW,
          h: boxH,
          state: 'idle',
          alpha: 255,
          scale: 1
        }));

        // Dynamic flex-row layout via AnimFactory (no magic coordinates!)
        factory.layoutRow(p.randCards, startX, 112, gap);
        factory.layoutRow(p.embCards, startX, 268, gap);

        p.stats = { randCalls: 0, randRounds: 0, embCalls: 0, embRounds: 0, badgeAlpha: 0 };
      },
      (p, factory, pal) => {
        // Lane Panels
        p.rectMode(p.CORNER);
        p.stroke(pal.panelBorder[0], pal.panelBorder[1], pal.panelBorder[2]);
        p.strokeWeight(1);
        p.fill(pal.panelBg[0], pal.panelBg[1], pal.panelBg[2]);
        p.rect(24, 44, p.width - 48, 128, 12);
        p.rect(24, 200, p.width - 48, 128, 12);

        // Headers
        p.noStroke();
        p.textFont('JetBrains Mono');
        p.textAlign(p.LEFT, p.CENTER);
        p.textSize(13);
        p.fill(pal.ink[0], pal.ink[1], pal.ink[2]);
        p.text('sem_topk(K = 3) — Pairwise LLM Quick-Select Comparison', 26, 22);

        p.textSize(12);
        p.fill(pal.amber[0], pal.amber[1], pal.amber[2]);
        p.text('A) Reference: Random Pivot', 42, 74);
        p.fill(pal.muted[0], pal.muted[1], pal.muted[2]);
        p.textSize(11);
        p.text(`LLM Calls: ${Math.round(p.stats.randCalls)}`, 42, 102);
        p.text(`Pivot Rounds: ${Math.round(p.stats.randRounds)}`, 42, 124);

        p.textSize(12);
        p.fill(pal.emerald[0], pal.emerald[1], pal.emerald[2]);
        p.text('B) LOTUS: (k + e) Emb Pivot', 42, 230);
        p.fill(pal.muted[0], pal.muted[1], pal.muted[2]);
        p.textSize(11);
        p.text(`LLM Calls: ${Math.round(p.stats.embCalls)}`, 42, 258);
        p.text(`Pivot Rounds: ${Math.round(p.stats.embRounds)}`, 42, 280);

        const drawRow = (cards) => {
          cards.forEach((c) => {
            p.push();
            p.translate(c.x + c.w / 2, c.y);
            p.scale(c.scale);
            p.rectMode(p.CENTER);

            let strokeCol = pal.panelBorder;
            let fillCol = pal.canvasBg;
            let txtCol = pal.ink;

            if (c.state === 'pivot') {
              strokeCol = pal.violet;
              fillCol = isDarkScheme() ? [46, 26, 90] : [237, 233, 254];
              txtCol = pal.violet;
            } else if (c.state === 'kept') {
              strokeCol = pal.blue;
              fillCol = isDarkScheme() ? [18, 42, 76] : [219, 234, 254];
              txtCol = pal.blue;
            } else if (c.state === 'winner') {
              strokeCol = pal.emerald;
              fillCol = isDarkScheme() ? [16, 56, 44] : [209, 250, 229];
              txtCol = pal.emerald;
            } else if (c.state === 'pruned') {
              strokeCol = pal.panelBorder;
              txtCol = pal.muted;
            }

            p.stroke(strokeCol[0], strokeCol[1], strokeCol[2], c.alpha);
            p.strokeWeight(c.state === 'pivot' || c.state === 'winner' ? 2.2 : 1.3);
            p.fill(fillCol[0], fillCol[1], fillCol[2], c.alpha);
            p.rect(0, 0, c.w, c.h, 8);

            p.noStroke();
            p.fill(txtCol[0], txtCol[1], txtCol[2], c.alpha);
            p.textAlign(p.CENTER, p.CENTER);
            p.textSize(11.5);
            p.text(c.id, 0, -6);
            p.textSize(9.5);
            p.fill(pal.muted[0], pal.muted[1], pal.muted[2], c.alpha);
            const tag = c.state === 'pivot' ? 'PIVOT' : (c.state === 'winner' ? 'TOP-3' : `rank ${c.rk}`);
            p.text(tag, 0, 10);
            p.pop();
          });
        };

        drawRow(p.randCards);
        drawRow(p.embCards);

        if (p.stats.badgeAlpha > 0) {
          p.push();
          p.noStroke();
          p.fill(pal.emerald[0], pal.emerald[1], pal.emerald[2], p.stats.badgeAlpha);
          p.textFont('JetBrains Mono');
          p.textSize(11.5);
          p.textAlign(p.RIGHT, p.CENTER);
          p.text('Lossless Quality (Zero Accuracy Drop) + Batched Parallel LLM Calls', p.width - 34, 22);
          p.pop();
        }
      },
      [
        {
          caption: 'Step 1/4 — Input: N = 8 papers, K = 3. Lane B pre-sorts tuples by free embedding similarity (0 LLM calls).',
          run: () => {}
        },
        {
          caption: 'Step 2/4 — Pivot Selection: Reference picks a random pivot (Doc #7). LOTUS picks the (k + eps) = 4th item (Doc #4).',
          run: (p, f, dur, tl) => {
            p.randCards[4].state = 'pivot';
            p.embCards[3].state = 'pivot';
            tl.to([p.randCards[4], p.embCards[3]], { scale: 1.1, duration: dur * 0.6, ease: 'power2.out' });
          }
        },
        {
          caption: 'Step 3/4 — Round 1 Batched Pairwise M({t_i, pivot}, l): LOTUS immediately prunes ranks 4..8, isolating exact Top-3!',
          run: (p, f, dur, tl) => {
            tl.to(p.stats, { randCalls: 7, randRounds: 1, embCalls: 7, embRounds: 1, duration: dur });
            p.randCards.forEach((c) => {
              if (c.rk > 7) tl.to(c, { alpha: 75, scale: 0.92, duration: dur }, '<');
              else if (c.rk < 7) c.state = 'kept';
            });
            p.embCards.forEach((c) => {
              if (c.rk >= 4) {
                if (c.rk > 4) c.state = 'pruned';
                tl.to(c, { alpha: c.rk === 4 ? 140 : 70, scale: 0.92, duration: dur }, '<');
              } else {
                c.state = 'winner';
                tl.to(c, { scale: 1.06, duration: dur }, '<');
              }
            });
          }
        },
        {
          caption: 'Step 4/4 — Recursion: Random Pivot still has 6 unranked candidates (needs extra rounds & 15 LLM calls vs 10 in LOTUS).',
          run: (p, f, dur, tl) => {
            tl.to(p.stats, { randCalls: 15, randRounds: 3, embCalls: 10, embRounds: 2, badgeAlpha: 255, duration: dur });
            p.randCards.forEach((c) => {
              if (c.rk <= 3) {
                c.state = 'winner';
                tl.to(c, { scale: 1.06, alpha: 255, duration: dur }, '<');
              } else {
                c.state = 'pruned';
                tl.to(c, { alpha: 70, scale: 0.92, duration: dur }, '<');
              }
            });
          }
        }
      ]
    );
  }

  /* ==========================================================================
     SIM 2 — Semantic Group-by & Proxy Threshold Cascade (Sections 2.4 & 3.3)
     Stage 1 (Map -> Embed + k-means -> sem_agg Centers) + Stage 2 (Uniform tau)
     ========================================================================== */
  function initGroupByCascadeSim() {
    const centers = [
      { label: 'mu_1: Databases', cx: 250, cy: 145, colKey: 'blue' },
      { label: 'mu_2: Info Retrieval', cx: 520, cy: 115, colKey: 'violet' },
      { label: 'mu_3: AI Security', cx: 760, cy: 175, colKey: 'emerald' }
    ];

    // Points around centers: some inside tau radius (<= 66px -> high sim > tau), some outside (> 66px -> uncertain <= tau)
    const rawPts = [
      { g: 0, dx: -32, dy: -18, fast: true },
      { g: 0, dx: 26, dy: 24, fast: true },
      { g: 0, dx: -18, dy: 38, fast: true },
      { g: 0, dx: 88, dy: 42, fast: false },  // boundary -> Oracle LLM!
      { g: 1, dx: -28, dy: 22, fast: true },
      { g: 1, dx: 34, dy: -16, fast: true },
      { g: 1, dx: 12, dy: 36, fast: true },
      { g: 1, dx: -86, dy: -34, fast: false }, // boundary -> Oracle LLM!
      { g: 2, dx: -30, dy: -20, fast: true },
      { g: 2, dx: 28, dy: 26, fast: true },
      { g: 2, dx: -14, dy: 40, fast: true },
      { g: 2, dx: -92, dy: 28, fast: false }  // boundary -> Oracle LLM!
    ];

    return makeSteppedSim(
      'sim-groupby-cascade',
      (p) => {
        p.centers = centers.map((c) => ({ ...c, alpha: 0, tauAlpha: 0, tauR: 50 }));
        p.docs = rawPts.map((pt, idx) => {
          const c = centers[pt.g];
          return {
            idx,
            g: pt.g,
            fast: pt.fast,
            x: 80 + (idx % 6) * 155,
            y: idx < 6 ? 120 : 250,
            tx: c.cx + pt.dx,
            ty: c.cy + pt.dy,
            mode: 'raw', // 'raw' | 'projected' | 'proxy' | 'oracle'
            sampled: idx % 3 === 0,
            sampleRing: 0
          };
        });
        p.counts = { proxyAssigned: 0, oracleCalls: 0 };
      },
      (p, factory, pal) => {
        p.noStroke();
        p.textFont('JetBrains Mono');
        p.textAlign(p.LEFT, p.CENTER);
        p.textSize(13);
        p.fill(pal.ink[0], pal.ink[1], pal.ink[2]);
        p.text('sem_group_by(C = 3, gamma = 0.90, delta = 0.20) — 2-Stage Clustering & Proxy Cascade', 26, 24);

        // Draw Tau Similarity Threshold Circles
        p.centers.forEach((c) => {
          const col = pal[c.colKey];
          if (c.tauAlpha > 0) {
            p.push();
            p.fill(col[0], col[1], col[2], c.tauAlpha * 0.10);
            p.stroke(col[0], col[1], col[2], c.tauAlpha * 0.75);
            p.strokeWeight(1.5);
            p.drawingContext.setLineDash([5, 5]);
            p.circle(c.cx, c.cy, c.tauR * 2);
            p.drawingContext.setLineDash([]);
            p.noStroke();
            p.fill(col[0], col[1], col[2], c.tauAlpha);
            p.textSize(10);
            p.textAlign(p.CENTER, p.BOTTOM);
            p.text('sim(t\'_i, mu_j) > tau', c.cx, c.cy - c.tauR - 4);
            p.pop();
          }

          if (c.alpha > 0) {
            p.push();
            p.rectMode(p.CENTER);
            p.fill(col[0], col[1], col[2], c.alpha);
            p.noStroke();
            p.rect(c.cx, c.cy, 138, 28, 14);
            p.fill(255, 255, 255, c.alpha);
            p.textAlign(p.CENTER, p.CENTER);
            p.textSize(10.5);
            p.text(c.label, c.cx, c.cy);
            p.pop();
          }
        });

        // Draw Tuple Points
        p.docs.forEach((d) => {
          p.push();
          const cCol = pal[centers[d.g].colKey];
          let fillCol = pal.muted;
          if (d.mode === 'projected') fillCol = pal.violet;
          else if (d.mode === 'proxy') fillCol = cCol;
          else if (d.mode === 'oracle') fillCol = pal.amber;

          // Connect assigned tuples to center
          if (d.mode === 'proxy' || d.mode === 'oracle') {
            p.stroke(fillCol[0], fillCol[1], fillCol[2], 120);
            p.strokeWeight(d.mode === 'oracle' ? 2 : 1.2);
            p.line(d.x, d.y, centers[d.g].cx, centers[d.g].cy);
          }

          if (d.sampleRing > 0) {
            p.noFill();
            p.stroke(pal.coral[0], pal.coral[1], pal.coral[2], d.sampleRing);
            p.strokeWeight(2);
            p.circle(d.x, d.y, 24);
          }

          p.noStroke();
          p.fill(fillCol[0], fillCol[1], fillCol[2]);
          p.circle(d.x, d.y, 14);

          p.fill(pal.ink[0], pal.ink[1], pal.ink[2]);
          p.textAlign(p.CENTER, p.TOP);
          p.textSize(9.5);
          const tag =
            d.mode === 'oracle' ? 'Oracle M()' : (d.mode === 'proxy' ? 'Proxy 0-LLM' : `t_${d.idx + 1}`);
          p.text(tag, d.x, d.y + 10);
          p.pop();
        });

        // Live Counter Box
        p.push();
        p.rectMode(p.CORNER);
        p.fill(pal.panelBg[0], pal.panelBg[1], pal.panelBg[2]);
        p.stroke(pal.panelBorder[0], pal.panelBorder[1], pal.panelBorder[2]);
        p.strokeWeight(1);
        p.rect(26, 314, 948, 42, 8);
        p.noStroke();
        p.textAlign(p.LEFT, p.CENTER);
        p.textSize(11.5);
        p.fill(pal.emerald[0], pal.emerald[1], pal.emerald[2]);
        p.text(`Fast Proxy Assignments (sim > tau): ${Math.round(p.counts.proxyAssigned)} / 12`, 44, 335);
        p.fill(pal.amber[0], pal.amber[1], pal.amber[2]);
        p.text(`Oracle LLM Calls M(t_i, mu_1..C): ${Math.round(p.counts.oracleCalls)} / 12`, 430, 335);
        p.fill(pal.violet[0], pal.violet[1], pal.violet[2]);
        p.text('Guarantee: P[Acc >= gamma] >= 1 - delta', 745, 335);
        p.pop();
      },
      [
        {
          caption: 'Step 1/5 — Unstructured Input Tuples t_i in T (e.g., 647 ArXiv abstracts with unknown topic groups).',
          run: () => {}
        },
        {
          caption: 'Step 2/5 — Stage 1 Discovery: LLM semantic projection predicts candidate labels t\'_i, embedded into vector space.',
          run: (p, f, dur, tl) => {
            p.docs.forEach((d) => {
              d.mode = 'projected';
              tl.to(d, { x: d.tx, y: d.ty, duration: dur, ease: 'power2.inOut' }, 0);
            });
          }
        },
        {
          caption: 'Step 3/5 — k-means + Top-k Centroid Sampling + sem_agg synthesizes C = 3 group labels (mu_1, mu_2, mu_3).',
          run: (p, f, dur, tl) => {
            tl.to(p.centers, { alpha: 255, duration: dur, stagger: 0.08, ease: 'power2.out' });
          }
        },
        {
          caption: 'Step 4/5 — Section 3.3 Optimization: Uniform Sampling across all classes learns similarity threshold tau.',
          run: (p, f, dur, tl) => {
            p.docs.filter((d) => d.sampled).forEach((d) => {
              tl.to(d, { sampleRing: 255, duration: dur * 0.5 }, 0);
            });
            tl.to(p.centers, { tauAlpha: 255, tauR: 68, duration: dur, ease: 'power2.out' }, 0.1);
          }
        },
        {
          caption: 'Step 5/5 — Stage 2 Cascade: 9/12 tuples with sim(t\'_i, mu_j) > tau resolve at 0 LLM cost; only 3 boundary tuples call Oracle M()!',
          run: (p, f, dur, tl) => {
            p.docs.forEach((d) => {
              d.sampleRing = 0;
              d.mode = d.fast ? 'proxy' : 'oracle';
            });
            tl.to(p.counts, { proxyAssigned: 9, oracleCalls: 3, duration: dur, ease: 'power2.out' });
          }
        }
      ]
    );
  }

  /* ==========================================================================
     SIM 3 — Empirical Efficiency & Accuracy-Latency Trade-off (Tables 7 & Fig 6)
     ========================================================================== */
  function initTradeoffSim() {
    const topkMethods = [
      { name: 'Quadratic Top-k', calls: 19900, et: '2116.6s', ratio: 1.0, colKey: 'coral' },
      { name: 'Quick-select (Ref)', calls: 448, et: '49.4s (batched)', ratio: 0.16, colKey: 'blue' },
      { name: 'Heap Top-k', calls: 242, et: '59.4s (sequential!)', ratio: 0.12, colKey: 'amber' },
      { name: 'LOTUS Emb-Pivot', calls: 405, et: '44.5s (-10% lossless)', ratio: 0.145, colKey: 'emerald' }
    ];

    // Pareto curve points from Fig. 6 (ArXiv sem_group_by: ET in seconds vs Accuracy)
    const paretoPts = [
      { label: 'Proxy Only (gamma=0)', et: 5, acc: 0.55, kind: 'proxy' },
      { label: 'gamma=0.75', et: 19, acc: 0.78, kind: 'lotus' },
      { label: 'gamma=0.85', et: 34, acc: 0.86, kind: 'lotus' },
      { label: 'gamma=0.90', et: 48, acc: 0.91, kind: 'lotus' },
      { label: 'Oracle Ref (gamma=1)', et: 84, acc: 0.93, kind: 'oracle' }
    ];

    return makeSteppedSim(
      'sim-lotus-tradeoff',
      (p) => {
        p.bars = topkMethods.map((m) => ({ ...m, prog: 0 }));
        p.pareto = paretoPts.map((pt) => ({ ...pt, alpha: 0 }));
      },
      (p, factory, pal) => {
        p.textFont('JetBrains Mono');
        p.noStroke();
        p.fill(pal.ink[0], pal.ink[1], pal.ink[2]);
        p.textAlign(p.LEFT, p.CENTER);
        p.textSize(12.5);
        p.text('Left: Top-k LLM Calls & Batching (Sec 2.4/3.4)   |   Right: Group-by Accuracy vs Latency (Sec 3.3)', 26, 22);

        // Left Panel: Top-k Method Comparison
        p.stroke(pal.panelBorder[0], pal.panelBorder[1], pal.panelBorder[2]);
        p.fill(pal.panelBg[0], pal.panelBg[1], pal.panelBg[2]);
        p.rect(24, 44, 455, 306, 12);

        p.bars.forEach((b, i) => {
          const y = 84 + i * 68;
          const col = pal[b.colKey];
          p.noStroke();
          p.fill(pal.ink[0], pal.ink[1], pal.ink[2]);
          p.textSize(11);
          p.textAlign(p.LEFT, p.BOTTOM);
          p.text(`${b.name} — ${b.et}`, 42, y - 4);

          p.fill(pal.grid[0], pal.grid[1], pal.grid[2]);
          p.rect(42, y, 340, 20, 5);

          p.fill(col[0], col[1], col[2]);
          p.rect(42, y, Math.max(6, 340 * b.ratio * b.prog), 20, 5);

          p.fill(pal.muted[0], pal.muted[1], pal.muted[2]);
          p.textAlign(p.LEFT, p.CENTER);
          p.textSize(10.5);
          p.text(`${Math.round(b.calls * b.prog)} calls`, 390, y + 10);
        });

        // Right Panel: Pareto Frontier Plot
        p.stroke(pal.panelBorder[0], pal.panelBorder[1], pal.panelBorder[2]);
        p.fill(pal.panelBg[0], pal.panelBg[1], pal.panelBg[2]);
        p.rect(500, 44, 476, 306, 12);

        const ox = 562;
        const oy = 304;
        const gw = 380;
        const gh = 220;

        // Axes & Grid
        p.stroke(pal.grid[0], pal.grid[1], pal.grid[2]);
        p.strokeWeight(1);
        for (let a = 0.5; a <= 1.01; a += 0.1) {
          const gy = oy - ((a - 0.45) / 0.55) * gh;
          p.line(ox, gy, ox + gw, gy);
          p.noStroke();
          p.fill(pal.muted[0], pal.muted[1], pal.muted[2]);
          p.textSize(9.5);
          p.textAlign(p.RIGHT, p.CENTER);
          p.text(a.toFixed(1), ox - 8, gy);
          p.stroke(pal.grid[0], pal.grid[1], pal.grid[2]);
        }

        p.stroke(pal.muted[0], pal.muted[1], pal.muted[2]);
        p.strokeWeight(1.5);
        p.line(ox, oy, ox + gw, oy);
        p.line(ox, oy, ox, oy - gh);

        p.noStroke();
        p.fill(pal.muted[0], pal.muted[1], pal.muted[2]);
        p.textAlign(p.CENTER, p.TOP);
        p.textSize(10.5);
        p.text('Execution Time (s) on ArXiv Corpus ->', ox + gw / 2, oy + 14);

        const mapPt = (pt) => ({
          x: ox + (pt.et / 95) * gw,
          y: oy - ((pt.acc - 0.45) / 0.55) * gh
        });

        // Connect Pareto curve
        p.noFill();
        p.stroke(pal.violet[0], pal.violet[1], pal.violet[2], 160);
        p.strokeWeight(2);
        p.beginShape();
        p.pareto.forEach((pt) => {
          if (pt.alpha > 40) {
            const c = mapPt(pt);
            p.vertex(c.x, c.y);
          }
        });
        p.endShape();

        p.pareto.forEach((pt) => {
          if (pt.alpha <= 0) return;
          const c = mapPt(pt);
          const col = pt.kind === 'proxy' ? pal.coral : (pt.kind === 'oracle' ? pal.emerald : pal.violet);
          p.noStroke();
          p.fill(col[0], col[1], col[2], pt.alpha);
          p.circle(c.x, c.y, 11);
          p.fill(pal.ink[0], pal.ink[1], pal.ink[2], pt.alpha);
          p.textSize(9.5);
          p.textAlign(p.LEFT, p.BOTTOM);
          p.text(pt.label, c.x + 7, c.y - 4);
        });
      },
      [
        {
          caption: 'Step 1/3 — Top-k Scaling (Left): Quadratic O(N^2) needs 19,900 LLM calls. Quick-select & Heap cut calls by >40x.',
          run: (p, f, dur, tl) => {
            tl.to(p.bars, { prog: 1, duration: dur, stagger: 0.1, ease: 'power2.out' });
          }
        },
        {
          caption: 'Step 2/3 — Why Quick-select beats Heap: Heap updates are sequential (59.4s), while Quick-select batches each round in vLLM (49.4s -> 44.5s)!',
          run: (p, f, dur, tl) => {
            tl.to([p.pareto[0], p.pareto[4]], { alpha: 255, duration: dur, stagger: 0.15 });
          }
        },
        {
          caption: 'Step 3/3 — Declarative Pareto Interpolation (Right): Varying gamma in sem_group_by smoothly bridges 17.4x faster Proxy and Oracle!',
          run: (p, f, dur, tl) => {
            tl.to([p.pareto[1], p.pareto[2], p.pareto[3]], { alpha: 255, duration: dur, stagger: 0.12, ease: 'power2.out' });
          }
        }
      ]
    );
  }

  /* ==========================================================================
     THEME SWITCHER IN NAVBAR + LIGHT-MODE MERMAID RENDERER
     ========================================================================== */
  function initThemeToggle() {
    const navRight = document.querySelector('nav .nav-right');
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (!navRight || !meta) return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'kk-theme-switch';

    const syncLabel = () => {
      const dark = isDarkScheme();
      btn.innerHTML = dark
        ? '<i class="bi bi-sun-fill"></i> Light Presentation'
        : '<i class="bi bi-moon-stars-fill"></i> Dark Study';
    };
    syncLabel();

    btn.addEventListener('click', () => {
      const next = isDarkScheme() ? 'light' : 'dark';
      meta.setAttribute('content', next);
      try {
        localStorage.setItem('lotus-ads-scheme', next);
      } catch (_) {}
      syncLabel();
      activeSims.forEach((s) => s?.p?.redraw());
    });

    navRight.prepend(btn);
  }

  async function initProjectorMermaid() {
    const blocks = document.querySelectorAll('.mermaid-light');
    if (!blocks.length) return;

    try {
      const { default: mermaid } = await import(
        'https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.esm.min.mjs'
      );

      const lightStyleMap = {
        purple: 'fill:#f3e8ff,stroke:#6d28d9,stroke-width:2px,color:#1e1b4b',
        blue: 'fill:#dbeafe,stroke:#1d4ed8,stroke-width:2px,color:#1e3a8a',
        good: 'fill:#d1fae5,stroke:#047857,stroke-width:2px,color:#064e3b',
        bad: 'fill:#fee2e2,stroke:#dc2626,stroke-width:2px,color:#7f1d1d',
        yellow: 'fill:#fef3c7,stroke:#b45309,stroke-width:2px,color:#78350f',
        grey: 'fill:#f1f5f9,stroke:#64748b,stroke-width:1.5px,color:#334155'
      };

      blocks.forEach((block) => {
        let txt = block.textContent;
        Object.keys(lightStyleMap).forEach((k) => {
          const rx = new RegExp(`(style\\s+[^\\n:]+?):::${k}`, 'g');
          txt = txt.replace(rx, `$1${lightStyleMap[k]}`);
        });
        block.textContent = txt;
      });

      mermaid.initialize({
        startOnLoad: false,
        theme: 'base',
        themeVariables: {
          background: '#ffffff',
          primaryColor: '#f3e8ff',
          primaryTextColor: '#0f172a',
          primaryBorderColor: '#6d28d9',
          lineColor: '#475569',
          secondaryColor: '#dbeafe',
          tertiaryColor: '#f8fafc',
          fontFamily: 'Inter, sans-serif',
          fontSize: '14px'
        }
      });

      await mermaid.run({ querySelector: '.mermaid-light' });
    } catch (err) {
      console.error('Mermaid Light render error:', err);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const s1 = initTopKPivotSim();
    const s2 = initGroupByCascadeSim();
    const s3 = initTradeoffSim();

    window.LOTUS_SIMS = { topk: s1, groupby: s2, tradeoff: s3 };

    // Defer slightly so <site-navbar> customElement connectedCallback finishes first
    requestAnimationFrame(() => {
      initThemeToggle();
    });
    initProjectorMermaid();
  });
})();
