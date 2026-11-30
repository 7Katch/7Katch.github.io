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

  function makeSteppedSim(id, setupFn, drawFn, steps, customH = SIM_H) {
    if (!document.getElementById(id) || typeof KatchSteppedSimulation === 'undefined') return null;
    const sim = KatchSteppedSimulation.create(id, SIM_W, customH, setupFn, drawFn, steps);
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

  /**
   * Returns a safe timeline start offset for KatchSteppedSimulation steps.
   * During live step playback (dur > 0), starts at 0 alongside the caption fade-in.
   * During goTo() fast-forward (dur === 0, shared ffTl), places each step strictly
   * after all prior steps so earlier tweens never overwrite later state resets.
   */
  function stepStart(tl, dur) {
    return dur > 0 ? 0 : tl.duration() + 0.01;
  }

  /* ==========================================================================
     SIM 0 — Opening Motivation: Traditional SQL RDBMS vs. LOTUS Semantic Engine
     Block-diagram packet animation showing lexical failure vs. LLM reasoning
     ========================================================================== */
  function initRdbmsVsLotusSim() {
    const tuples = [
      { id: 't1', text: '"Surpasses RoBERTa by +3.8 F1"', sqlPass: false, semPass: true, route: 'Oracle M()' },
      { id: 't2', text: '"Fails to outperform BERT"', sqlPass: true, semPass: false, route: 'Proxy Fast' },
      { id: 't3', text: '"Exceeds masked LMs on BioDEX"', sqlPass: false, semPass: true, route: 'Oracle M()' },
      { id: 't4', text: '"B-Tree index latch crabbing"', sqlPass: false, semPass: false, route: 'Proxy Fast' }
    ];

    return makeSteppedSim(
      'sim-rdbms-vs-lotus',
      (p, factory) => {
        // Layout 3 main pipeline columns dynamically with AnimFactory.layoutRow (no magic X!)
        p.blocks = [
          { id: 'Query', w: 185, h: 90, x: 0, y: 0 },
          { id: 'Corpus', w: 300, h: 260, x: 0, y: 0 },
          { id: 'Engines', w: 405, h: 260, x: 0, y: 0 }
        ];
        factory.layoutRow(p.blocks, 32, 190, 24);

        p.sqlState = { active: 0, packetProg: 0, verdictAlpha: 0 };
        p.lotusState = { active: 0, packetProg: 0, verdictAlpha: 0, optBadge: 0 };
        p.rows = tuples.map((t) => ({ ...t, mode: 'neutral' })); // 'neutral' | 'sql' | 'lotus' | 'lotus-opt'
      },
      (p, factory, pal) => {
        const [qBlk, cBlk, eBlk] = p.blocks;

        p.noStroke();
        p.textFont('JetBrains Mono');
        p.textAlign(p.LEFT, p.CENTER);
        p.textSize(12.5);
        p.fill(pal.ink[0], pal.ink[1], pal.ink[2]);
        p.text('Why Traditional SQL Fails on Unstructured Semantics — And How LOTUS Solves It', 32, 22);

        // 1. Query Block (Left)
        p.rectMode(p.CORNER);
        p.stroke(pal.violet[0], pal.violet[1], pal.violet[2]);
        p.strokeWeight(1.8);
        p.fill(pal.panelBg[0], pal.panelBg[1], pal.panelBg[2]);
        p.rect(qBlk.x, 128, qBlk.w, 124, 12);

        p.noStroke();
        p.fill(pal.violet[0], pal.violet[1], pal.violet[2]);
        p.textSize(11);
        p.text('USER INTENT', qBlk.x + 14, 148);
        p.fill(pal.ink[0], pal.ink[1], pal.ink[2]);
        p.textSize(10.5);
        p.textAlign(p.LEFT, p.TOP);
        p.text('"Find papers that claim to outperform BERT"', qBlk.x + 14, 166, qBlk.w - 28, 76);

        // Arrow Query -> Corpus
        p.stroke(pal.muted[0], pal.muted[1], pal.muted[2], 140);
        p.strokeWeight(2);
        p.line(qBlk.x + qBlk.w + 4, 190, cBlk.x - 6, 190);

        // 2. Corpus Table Block (Center)
        p.stroke(pal.panelBorder[0], pal.panelBorder[1], pal.panelBorder[2]);
        p.strokeWeight(1.4);
        p.fill(pal.panelBg[0], pal.panelBg[1], pal.panelBg[2]);
        p.rect(cBlk.x, 54, cBlk.w, 276, 12);

        p.noStroke();
        p.fill(pal.blue[0], pal.blue[1], pal.blue[2]);
        p.textAlign(p.LEFT, p.CENTER);
        p.textSize(11);
        p.text('TABLE: papers_df (abstract)', cBlk.x + 14, 74);

        p.rows.forEach((r, idx) => {
          const ry = 94 + idx * 56;
          let borderCol = pal.panelBorder;
          let badgeTxt = '';
          let badgeCol = pal.muted;

          if (r.mode === 'sql') {
            if (r.sqlPass) {
              borderCol = pal.coral;
              badgeTxt = 'SQL MATCH (FALSE +!)';
              badgeCol = pal.coral;
            } else if (r.semPass) {
              borderCol = pal.amber;
              badgeTxt = 'MISSED (FALSE -!)';
              badgeCol = pal.amber;
            } else {
              badgeTxt = 'SQL DROP';
            }
          } else if (r.mode === 'lotus' || r.mode === 'lotus-opt') {
            if (r.semPass) {
              borderCol = pal.emerald;
              badgeTxt = r.mode === 'lotus-opt' ? `PASS [${r.route}]` : 'LLM TRUE';
              badgeCol = pal.emerald;
            } else {
              borderCol = pal.panelBorder;
              badgeTxt = r.mode === 'lotus-opt' ? `DROP [${r.route}]` : 'LLM FALSE';
              badgeCol = r.mode === 'lotus-opt' ? pal.blue : pal.muted;
            }
          }

          p.stroke(borderCol[0], borderCol[1], borderCol[2]);
          p.strokeWeight(r.mode !== 'neutral' && (r.sqlPass || r.semPass) ? 1.8 : 1);
          p.fill(pal.canvasBg[0], pal.canvasBg[1], pal.canvasBg[2]);
          p.rect(cBlk.x + 12, ry, cBlk.w - 24, 46, 8);

          p.noStroke();
          p.fill(pal.ink[0], pal.ink[1], pal.ink[2]);
          p.textAlign(p.LEFT, p.CENTER);
          p.textSize(10);
          p.text(`${r.id}: ${r.text}`, cBlk.x + 20, ry + 16);

          if (badgeTxt) {
            p.fill(badgeCol[0], badgeCol[1], badgeCol[2]);
            p.textSize(9.2);
            p.text(badgeTxt, cBlk.x + 20, ry + 34);
          }
        });

        // 3. Dual Engine Comparison Blocks (Right: Top = SQL RDBMS, Bottom = LOTUS)
        const sqlY = 54;
        const lotY = 198;
        const boxH = 132;

        // Top Box: Traditional RDBMS
        p.stroke(
          p.sqlState.active > 0.2 ? pal.coral[0] : pal.panelBorder[0],
          p.sqlState.active > 0.2 ? pal.coral[1] : pal.panelBorder[1],
          p.sqlState.active > 0.2 ? pal.coral[2] : pal.panelBorder[2]
        );
        p.strokeWeight(p.sqlState.active > 0.2 ? 2 : 1.2);
        p.fill(pal.panelBg[0], pal.panelBg[1], pal.panelBg[2]);
        p.rect(eBlk.x, sqlY, eBlk.w, boxH, 12);

        p.noStroke();
        p.fill(pal.coral[0], pal.coral[1], pal.coral[2]);
        p.textAlign(p.LEFT, p.CENTER);
        p.textSize(11.5);
        p.text('1) Traditional RDBMS (SQL Engine)', eBlk.x + 16, sqlY + 22);

        p.fill(pal.muted[0], pal.muted[1], pal.muted[2]);
        p.textSize(10);
        p.text("WHERE abstract LIKE '%outperform%BERT%'", eBlk.x + 16, sqlY + 44);

        if (p.sqlState.verdictAlpha > 0) {
          p.fill(pal.coral[0], pal.coral[1], pal.coral[2], p.sqlState.verdictAlpha);
          p.textSize(10);
          p.text('x Blind to negation ("Fails to outperform")', eBlk.x + 16, sqlY + 72);
          p.text('x Misses synonyms ("Surpasses RoBERTa")', eBlk.x + 16, sqlY + 92);
          p.text('Result: 0% Precision, 0% Recall!', eBlk.x + 16, sqlY + 112);
        }

        // Bottom Box: LOTUS Semantic Engine
        p.stroke(
          p.lotusState.active > 0.2 ? pal.emerald[0] : pal.panelBorder[0],
          p.lotusState.active > 0.2 ? pal.emerald[1] : pal.panelBorder[1],
          p.lotusState.active > 0.2 ? pal.emerald[2] : pal.panelBorder[2]
        );
        p.strokeWeight(p.lotusState.active > 0.2 ? 2.2 : 1.2);
        p.fill(pal.panelBg[0], pal.panelBg[1], pal.panelBg[2]);
        p.rect(eBlk.x, lotY, eBlk.w, boxH, 12);

        p.noStroke();
        p.fill(pal.emerald[0], pal.emerald[1], pal.emerald[2]);
        p.textSize(11.5);
        p.text('2) LOTUS System (LLM Semantic Engine)', eBlk.x + 16, lotY + 22);

        p.fill(pal.muted[0], pal.muted[1], pal.muted[2]);
        p.textSize(10);
        p.text('sem_filter("{{abstract}} claims to beat BERT")', eBlk.x + 16, lotY + 44);

        if (p.lotusState.verdictAlpha > 0) {
          p.fill(pal.emerald[0], pal.emerald[1], pal.emerald[2], p.lotusState.verdictAlpha);
          p.textSize(10);
          p.text('+ Understands synonyms, context & negation', eBlk.x + 16, lotY + 72);
          p.text('+ Returns exact semantic matches: {t1, t3}', eBlk.x + 16, lotY + 92);
        }

        if (p.lotusState.optBadge > 0) {
          p.fill(pal.violet[0], pal.violet[1], pal.violet[2], p.lotusState.optBadge);
          p.textSize(10);
          p.text('+ Proxy + vLLM Batching: up to 1,000x faster!', eBlk.x + 16, lotY + 112);
        }

        // Animated Connector Packets from Corpus -> Engines
        const sx = cBlk.x + cBlk.w;
        const ex = eBlk.x;
        p.stroke(pal.panelBorder[0], pal.panelBorder[1], pal.panelBorder[2]);
        p.strokeWeight(1.5);
        p.line(sx, 140, ex, sqlY + 66);
        p.line(sx, 235, ex, lotY + 66);

        if (p.sqlState.packetProg > 0 && p.sqlState.packetProg < 1) {
          const px = sx + (ex - sx) * p.sqlState.packetProg;
          const py = 140 + (sqlY + 66 - 140) * p.sqlState.packetProg;
          p.noStroke();
          p.fill(pal.coral[0], pal.coral[1], pal.coral[2]);
          p.circle(px, py, 12);
        }

        if (p.lotusState.packetProg > 0 && p.lotusState.packetProg < 1) {
          const px = sx + (ex - sx) * p.lotusState.packetProg;
          const py = 235 + (lotY + 66 - 235) * p.lotusState.packetProg;
          p.noStroke();
          p.fill(pal.emerald[0], pal.emerald[1], pal.emerald[2]);
          p.circle(px, py, 12);
        }
      },
      [
        {
          caption: 'Step 1/4 — Problem Setup: We want all papers in papers_df claiming to outperform BERT. Notice synonyms & negations!',
          run: () => {}
        },
        {
          caption: 'Step 2/4 — Traditional SQL Database: Exact keyword matching catches negated trap t2 (False +) and misses t1, t3 (False -)!',
          run: (p, f, dur, tl) => {
            const t0 = stepStart(tl, dur);
            tl.set(p.rows, { mode: 'sql' }, t0)
              .to(p.sqlState, { active: 1, packetProg: 1, duration: dur * 0.6, ease: 'power2.out' }, t0)
              .to(p.sqlState, { verdictAlpha: 255, duration: dur * 0.5 }, t0 + dur * 0.15);
          }
        },
        {
          caption: 'Step 3/4 — Power of LLM Reasoning in LOTUS: Natural-language langex understands semantics & rejects negated trap t2!',
          run: (p, f, dur, tl) => {
            const t0 = stepStart(tl, dur);
            tl.set(p.sqlState, { verdictAlpha: 175 }, t0)
              .set(p.rows, { mode: 'lotus' }, t0)
              .to(p.lotusState, { active: 1, packetProg: 1, duration: dur * 0.6, ease: 'power2.out' }, t0)
              .to(p.lotusState, { verdictAlpha: 255, duration: dur * 0.5 }, t0 + dur * 0.15);
          }
        },
        {
          caption: 'Step 4/4 — Why LOTUS Beats Raw LLM Calls: Proxy cascades filter easy rows (t2, t4) cheaply, giving accuracy guarantees at DBMS speed!',
          run: (p, f, dur, tl) => {
            const t0 = stepStart(tl, dur);
            tl.set(p.rows, { mode: 'lotus-opt' }, t0)
              .to(p.lotusState, { optBadge: 255, duration: dur, ease: 'power2.out' }, t0);
          }
        }
      ]
    );
  }

  /* ==========================================================================
     SIM 0.5 — Semantic Top-k Reference Algorithm: Inside 1 Quick-Select Round
     CPU Table (7 rows) -> Top-Down Pivot Scan -> Parallel GPU (vLLM) -> Barrier
     -> Green S_better (1) vs Red S_worse (0) -> Next-Round Recursion (Sec. 2.4)
     ========================================================================== */
  function initTopKRefSim() {
    const tableRows = [
      { id: 't_1', label: 'Paper A', rk: 3, bit: 1 },
      { id: 't_2', label: 'Paper B', rk: 6, bit: 0 },
      { id: 't_3', label: 'Paper C', rk: 1, bit: 1 },
      { id: 't_4', label: 'Paper D', rk: 7, bit: 0 },
      { id: 't_5', label: 'Paper E', rk: 4, bit: -1 }, // chosen random pivot p!
      { id: 't_6', label: 'Paper F', rk: 2, bit: 1 },
      { id: 't_7', label: 'Paper G', rk: 5, bit: 0 }
    ];

    return makeSteppedSim(
      'sim-topk-ref',
      (p, factory) => {
        // 3 Architectural Stage Columns laid out dynamically via layoutRow
        p.cols = [
          { id: 'CPU', w: 236, h: 356, x: 0, y: 0 },
          { id: 'GPU', w: 344, h: 356, x: 0, y: 0 },
          { id: 'RES', w: 328, h: 356, x: 0, y: 0 }
        ];
        factory.layoutRow(p.cols, 24, 50, 22);

        const [colCPU, colGPU, colRES] = p.cols;

        // 1) 7 CPU Table Rows (t_1 .. t_7)
        p.cpuRows = tableRows.map((r, idx) => ({
          ...r,
          x: colCPU.x + 12,
          y: 108 + idx * 41,
          w: colCPU.w - 24,
          h: 34,
          alpha: 255,
          state: 'idle' // 'idle' | 'pivot' | 'paired' | 'round2' | 'pruned'
        }));

        // Animated top-to-bottom random pivot scanner bar on CPU table
        p.scan = { y: p.cpuRows[0].y, alpha: 0 };

        // 2) 6 GPU (vLLM) Pairwise Comparison Lanes (all t_i != t_5)
        p.gpuPairs = tableRows
          .filter((r) => r.id !== 't_5')
          .map((r, idx) => ({
            id: r.id,
            bit: r.bit,
            x: colGPU.x + 14,
            y: 108 + idx * 41,
            w: colGPU.w - 28,
            h: 34,
            dx: -14,
            alpha: 0,
            outAlpha: 0
          }));

        // 3) Partitioned Cards in S_better (Green) and S_worse (Red) via layoutRow
        const cardW = 82;
        const cardH = 40;
        const cardGap = 13;
        const cardsStartX = colRES.x + 28; // centers 3*82 + 2*13 = 272 inside 328px

        p.betterCards = tableRows
          .filter((r) => r.bit === 1)
          .map((r) => ({ id: r.id, rk: r.rk, w: cardW, h: cardH, x: 0, y: 0, scale: 0.9, alpha: 0 }));
        factory.layoutRow(p.betterCards, cardsStartX, 144, cardGap);

        p.worseCards = tableRows
          .filter((r) => r.bit === 0)
          .map((r) => ({ id: r.id, rk: r.rk, w: cardW, h: cardH, x: 0, y: 0, scale: 0.9, alpha: 0 }));
        factory.layoutRow(p.worseCards, cardsStartX, 286, cardGap);

        p.phase = {
          gpuIdleAlpha: 255,
          gpuTransferAlpha: 0,
          gpuWaveNoteAlpha: 0,
          resIdleAlpha: 255,
          barrierAlpha: 90,
          betterBoxAlpha: 0,
          pivStripAlpha: 0,
          worseBoxAlpha: 0,
          worsePruned: 0,
          step4FooterAlpha: 0,
          recurseAlpha: 0
        };
      },
      (p, factory, pal) => {
        const [colCPU, colGPU, colRES] = p.cols;
        const dark = isDarkScheme();

        // Top Canvas Title & Formula Tag
        p.noStroke();
        p.textFont('JetBrains Mono');
        p.textAlign(p.LEFT, p.CENTER);
        p.textSize(12.2);
        p.fill(pal.ink[0], pal.ink[1], pal.ink[2]);
        p.text('Inside 1 Round of Batched Quick-Select Top-k (N = 7, Target K = 2)', 24, 22);

        p.textAlign(p.RIGHT, p.CENTER);
        p.textSize(10.5);
        p.fill(pal.violet[0], pal.violet[1], pal.violet[2]);
        p.text('Pairwise Oracle M({t_i, p}, l) -> {1, 0}', p.width - 24, 22);

        // =====================================================================
        // COLUMN 1 — CPU HOST: TABLE T (7 ROWS) & TOP-DOWN PIVOT SCAN
        // =====================================================================
        p.rectMode(p.CORNER);
        p.stroke(pal.panelBorder[0], pal.panelBorder[1], pal.panelBorder[2]);
        p.strokeWeight(1.3);
        p.fill(pal.panelBg[0], pal.panelBg[1], pal.panelBg[2]);
        p.rect(colCPU.x, colCPU.y, colCPU.w, colCPU.h, 12);

        p.noStroke();
        p.textAlign(p.LEFT, p.CENTER);
        p.fill(pal.blue[0], pal.blue[1], pal.blue[2]);
        p.textSize(10.8);
        p.text('1) CPU HOST: TABLE T', colCPU.x + 14, colCPU.y + 20);
        p.fill(pal.muted[0], pal.muted[1], pal.muted[2]);
        p.textSize(9.3);
        p.text('7 rows | Random pivot scan', colCPU.x + 14, colCPU.y + 38);

        p.cpuRows.forEach((r, idx) => {
          let sCol = pal.panelBorder;
          let fCol = pal.canvasBg;
          let idCol = pal.ink;
          let tagTxt = `row #${idx + 1}`;
          let tagCol = pal.muted;

          if (r.state === 'pivot') {
            sCol = pal.violet;
            fCol = dark ? [46, 26, 90] : [237, 233, 254];
            idCol = pal.violet;
            tagTxt = 'PIVOT p';
            tagCol = pal.violet;
          } else if (r.state === 'paired') {
            sCol = pal.blue;
            fCol = dark ? [16, 36, 66] : [239, 246, 255];
            tagTxt = `(${r.id}, p)`;
            tagCol = pal.blue;
          } else if (r.state === 'round2') {
            sCol = pal.emerald;
            fCol = dark ? [16, 56, 44] : [220, 252, 231];
            idCol = pal.emerald;
            tagTxt = 'Round 2';
            tagCol = pal.emerald;
          } else if (r.state === 'pruned') {
            tagTxt = 'pruned';
          }

          p.stroke(sCol[0], sCol[1], sCol[2], r.alpha);
          p.strokeWeight(r.state === 'pivot' || r.state === 'round2' ? 2 : 1.1);
          p.fill(fCol[0], fCol[1], fCol[2], r.alpha);
          p.rect(r.x, r.y, r.w, r.h, 7);

          p.noStroke();
          p.textAlign(p.LEFT, p.CENTER);
          p.textSize(10);
          p.fill(idCol[0], idCol[1], idCol[2], r.alpha);
          p.text(`${r.id}: ${r.label}`, r.x + 10, r.y + r.h / 2);

          p.textAlign(p.RIGHT, p.CENTER);
          p.textSize(9.2);
          p.fill(tagCol[0], tagCol[1], tagCol[2], r.alpha);
          p.text(tagTxt, r.x + r.w - 10, r.y + r.h / 2);
        });

        // Animated Top-to-Bottom Scanner Highlight Bar
        if (p.scan.alpha > 0) {
          p.push();
          p.noFill();
          p.stroke(pal.violet[0], pal.violet[1], pal.violet[2], p.scan.alpha);
          p.strokeWeight(2.6);
          p.rect(colCPU.x + 9, p.scan.y - 2, colCPU.w - 18, 38, 8);
          p.pop();
        }

        // Connector Arrow CPU -> GPU
        const c1x = colCPU.x + colCPU.w + 3;
        const c2x = colGPU.x - 3;
        const midY = colCPU.y + colCPU.h / 2;
        const arrowCol = p.phase.gpuTransferAlpha > 40 ? pal.violet : pal.panelBorder;
        p.stroke(arrowCol[0], arrowCol[1], arrowCol[2]);
        p.strokeWeight(2);
        p.line(c1x, midY, c2x, midY);
        p.line(c2x - 5, midY - 5, c2x, midY);
        p.line(c2x - 5, midY + 5, c2x, midY);

        // =====================================================================
        // COLUMN 2 — GPU (vLLM PARALLEL BATCH ENGINE)
        // =====================================================================
        p.stroke(
          p.phase.gpuTransferAlpha > 40 ? pal.violet[0] : pal.panelBorder[0],
          p.phase.gpuTransferAlpha > 40 ? pal.violet[1] : pal.panelBorder[1],
          p.phase.gpuTransferAlpha > 40 ? pal.violet[2] : pal.panelBorder[2]
        );
        p.strokeWeight(p.phase.gpuTransferAlpha > 40 ? 1.8 : 1.3);
        p.fill(pal.panelBg[0], pal.panelBg[1], pal.panelBg[2]);
        p.rect(colGPU.x, colGPU.y, colGPU.w, colGPU.h, 12);

        p.noStroke();
        p.textAlign(p.LEFT, p.CENTER);
        p.fill(pal.violet[0], pal.violet[1], pal.violet[2]);
        p.textSize(10.8);
        p.text('2) GPU: vLLM PARALLEL BATCH', colGPU.x + 14, colGPU.y + 20);
        p.fill(pal.muted[0], pal.muted[1], pal.muted[2]);
        p.textSize(9.3);
        p.text('All |T|-1 = 6 pairs evaluated together', colGPU.x + 14, colGPU.y + 38);

        if (p.phase.gpuIdleAlpha > 0) {
          p.push();
          p.stroke(pal.panelBorder[0], pal.panelBorder[1], pal.panelBorder[2], p.phase.gpuIdleAlpha);
          p.strokeWeight(1.2);
          p.drawingContext.setLineDash([5, 5]);
          p.noFill();
          p.rect(colGPU.x + 22, 188, colGPU.w - 44, 78, 10);
          p.drawingContext.setLineDash([]);
          p.noStroke();
          p.fill(pal.muted[0], pal.muted[1], pal.muted[2], p.phase.gpuIdleAlpha);
          p.textAlign(p.CENTER, p.CENTER);
          p.textSize(10);
          p.text('Waiting for CPU batch [(t_i, p)]...', colGPU.x + colGPU.w / 2, 216);
          p.textSize(9.2);
          p.text('vLLM continuous batching stands ready', colGPU.x + colGPU.w / 2, 240);
          p.pop();
        }

        p.gpuPairs.forEach((gp) => {
          if (gp.alpha <= 0) return;
          const gx = gp.x + gp.dx;
          p.push();
          p.stroke(pal.violet[0], pal.violet[1], pal.violet[2], gp.alpha * 0.75);
          p.strokeWeight(1.2);
          p.fill(pal.canvasBg[0], pal.canvasBg[1], pal.canvasBg[2], gp.alpha);
          p.rect(gx, gp.y, gp.w, gp.h, 7);

          p.noStroke();
          p.textAlign(p.LEFT, p.CENTER);
          p.textSize(9.8);
          p.fill(pal.ink[0], pal.ink[1], pal.ink[2], gp.alpha);
          p.text(`M({${gp.id}, t_5}, l): ${gp.id} > p ?`, gx + 10, gp.y + gp.h / 2);

          // Binary Output Pill (1 in Green / 0 in Red)
          if (gp.outAlpha > 0) {
            const isWin = gp.bit === 1;
            const bCol = isWin ? pal.emerald : pal.coral;
            const bgCol = isWin
              ? (dark ? [16, 56, 44] : [209, 250, 229])
              : (dark ? [68, 22, 26] : [254, 226, 226]);
            const pillW = 68;
            const pillH = 22;
            const px = gx + gp.w - pillW - 8;
            const py = gp.y + (gp.h - pillH) / 2;

            p.fill(bgCol[0], bgCol[1], bgCol[2], gp.outAlpha);
            p.stroke(bCol[0], bCol[1], bCol[2], gp.outAlpha);
            p.strokeWeight(1.2);
            p.rect(px, py, pillW, pillH, 11);

            p.noStroke();
            p.fill(bCol[0], bCol[1], bCol[2], gp.outAlpha);
            p.textAlign(p.CENTER, p.CENTER);
            p.textSize(9.3);
            p.text(isWin ? '1 (YES)' : '0 (NO)', px + pillW / 2, py + pillH / 2);
          }
          p.pop();
        });

        if (p.phase.gpuWaveNoteAlpha > 0) {
          p.noStroke();
          p.fill(pal.violet[0], pal.violet[1], pal.violet[2], p.phase.gpuWaveNoteAlpha);
          p.textAlign(p.CENTER, p.CENTER);
          p.textSize(9.6);
          p.text('1 GPU Wave -> Binary Vector [1, 0, 1, 0, 1, 0]', colGPU.x + colGPU.w / 2, 376);
        }

        // =====================================================================
        // SYNCHRONIZATION BARRIER BETWEEN GPU AND PARTITIONS
        // =====================================================================
        const barX = (colGPU.x + colGPU.w + colRES.x) / 2;
        const barActive = p.phase.barrierAlpha > 150;
        const barCol = barActive ? pal.amber : pal.panelBorder;
        p.push();
        p.stroke(barCol[0], barCol[1], barCol[2], p.phase.barrierAlpha);
        p.strokeWeight(barActive ? 2.2 : 1.4);
        p.drawingContext.setLineDash([6, 4]);
        p.line(barX, colGPU.y + 14, barX, colGPU.y + colGPU.h - 14);
        p.drawingContext.setLineDash([]);

        if (barActive) {
          p.rectMode(p.CENTER);
          p.fill(pal.canvasBg[0], pal.canvasBg[1], pal.canvasBg[2]);
          p.stroke(pal.amber[0], pal.amber[1], pal.amber[2], p.phase.barrierAlpha);
          p.strokeWeight(1.5);
          p.rect(barX, midY, 38, 20, 6);
          p.noStroke();
          p.fill(pal.amber[0], pal.amber[1], pal.amber[2], p.phase.barrierAlpha);
          p.textAlign(p.CENTER, p.CENTER);
          p.textSize(8.5);
          p.text('SYNC', barX, midY);
          p.rectMode(p.CORNER);
        }
        p.pop();

        // =====================================================================
        // COLUMN 3 — BARRIER & PARTITIONS: GREEN S_better vs RED S_worse
        // =====================================================================
        p.stroke(pal.panelBorder[0], pal.panelBorder[1], pal.panelBorder[2]);
        p.strokeWeight(1.3);
        p.fill(pal.panelBg[0], pal.panelBg[1], pal.panelBg[2]);
        p.rect(colRES.x, colRES.y, colRES.w, colRES.h, 12);

        p.noStroke();
        p.textAlign(p.LEFT, p.CENTER);
        p.fill(pal.emerald[0], pal.emerald[1], pal.emerald[2]);
        p.textSize(10.8);
        p.text('3) BARRIER & PARTITIONS', colRES.x + 14, colRES.y + 20);
        p.fill(pal.muted[0], pal.muted[1], pal.muted[2]);
        p.textSize(9.3);
        p.text('Collect all 6 outputs before next step', colRES.x + 14, colRES.y + 38);

        if (p.phase.resIdleAlpha > 0) {
          p.push();
          p.stroke(pal.panelBorder[0], pal.panelBorder[1], pal.panelBorder[2], p.phase.resIdleAlpha);
          p.strokeWeight(1.2);
          p.drawingContext.setLineDash([5, 5]);
          p.noFill();
          p.rect(colRES.x + 20, 188, colRES.w - 40, 78, 10);
          p.drawingContext.setLineDash([]);
          p.noStroke();
          p.fill(pal.muted[0], pal.muted[1], pal.muted[2], p.phase.resIdleAlpha);
          p.textAlign(p.CENTER, p.CENTER);
          p.textSize(10);
          p.text('Synchronization Barrier', colRES.x + colRES.w / 2, 216);
          p.textSize(9.2);
          p.text('CPU waits for all 6 GPU answers', colRES.x + colRES.w / 2, 240);
          p.pop();
        }

        // Zone A: GREEN S_better Container (y = 108..198)
        if (p.phase.betterBoxAlpha > 0) {
          const bx = colRES.x + 14;
          const bw = colRES.w - 28;
          const gFill = dark ? [14, 48, 38] : [236, 253, 245];
          p.stroke(pal.emerald[0], pal.emerald[1], pal.emerald[2], p.phase.betterBoxAlpha);
          p.strokeWeight(p.phase.recurseAlpha > 50 ? 2.3 : 1.6);
          p.fill(gFill[0], gFill[1], gFill[2], p.phase.betterBoxAlpha);
          p.rect(bx, 108, bw, 90, 9);

          p.noStroke();
          p.fill(pal.emerald[0], pal.emerald[1], pal.emerald[2], p.phase.betterBoxAlpha);
          p.textAlign(p.LEFT, p.CENTER);
          p.textSize(10);
          p.text('S_better (Output = 1)', bx + 12, 125);
          p.textAlign(p.RIGHT, p.CENTER);
          p.textSize(9.5);
          p.text('|S_better| = 3', bx + bw - 12, 125);

          p.betterCards.forEach((c) => {
            if (c.alpha <= 0) return;
            p.push();
            p.translate(c.x + c.w / 2, c.y + c.h / 2);
            p.scale(c.scale);
            p.rectMode(p.CENTER);
            const cardBg = dark ? [20, 72, 56] : [209, 250, 229];
            p.fill(cardBg[0], cardBg[1], cardBg[2], c.alpha);
            p.stroke(pal.emerald[0], pal.emerald[1], pal.emerald[2], c.alpha);
            p.strokeWeight(1.6);
            p.rect(0, 0, c.w, c.h, 7);

            p.noStroke();
            p.fill(pal.emerald[0], pal.emerald[1], pal.emerald[2], c.alpha);
            p.textAlign(p.CENTER, p.CENTER);
            p.textSize(10.8);
            p.text(c.id, 0, -6);
            p.textSize(8.8);
            p.text(p.phase.recurseAlpha > 50 ? 'Round 2' : '1 · better', 0, 9);
            p.pop();
          });
        }

        // Zone B: Middle Pivot Strip (y = 208..240)
        if (p.phase.pivStripAlpha > 0) {
          const bx = colRES.x + 14;
          const bw = colRES.w - 28;
          const pFill = dark ? [42, 26, 82] : [243, 232, 255];
          p.stroke(pal.violet[0], pal.violet[1], pal.violet[2], p.phase.pivStripAlpha);
          p.strokeWeight(1.3);
          p.fill(pFill[0], pFill[1], pFill[2], p.phase.pivStripAlpha);
          p.rect(bx, 208, bw, 32, 8);

          p.noStroke();
          p.fill(pal.violet[0], pal.violet[1], pal.violet[2], p.phase.pivStripAlpha);
          p.textAlign(p.CENTER, p.CENTER);
          p.textSize(9.6);
          p.text(
            p.phase.worsePruned > 0.5 ? 'Pivot p = t_5 (discarded after Round 1)' : 'Pivot p = t_5 (Rank #4 boundary)',
            bx + bw / 2,
            224
          );
        }

        // Zone C: RED S_worse Container (y = 250..340)
        if (p.phase.worseBoxAlpha > 0) {
          const bx = colRES.x + 14;
          const bw = colRES.w - 28;
          const rFill = dark ? [58, 20, 24] : [254, 242, 242];
          p.stroke(pal.coral[0], pal.coral[1], pal.coral[2], p.phase.worseBoxAlpha);
          p.strokeWeight(1.5);
          p.fill(rFill[0], rFill[1], rFill[2], p.phase.worseBoxAlpha);
          p.rect(bx, 250, bw, 90, 9);

          p.noStroke();
          p.fill(pal.coral[0], pal.coral[1], pal.coral[2], p.phase.worseBoxAlpha);
          p.textAlign(p.LEFT, p.CENTER);
          p.textSize(10);
          p.text('S_worse (Output = 0)', bx + 12, 267);
          p.textAlign(p.RIGHT, p.CENTER);
          p.textSize(9.5);
          p.text(p.phase.worsePruned > 0.5 ? 'PRUNED!' : '|S_worse| = 3', bx + bw - 12, 267);

          p.worseCards.forEach((c) => {
            if (c.alpha <= 0) return;
            p.push();
            p.translate(c.x + c.w / 2, c.y + c.h / 2);
            p.scale(c.scale);
            p.rectMode(p.CENTER);
            const cardBg = dark ? [76, 24, 28] : [254, 226, 226];
            p.fill(cardBg[0], cardBg[1], cardBg[2], c.alpha);
            p.stroke(pal.coral[0], pal.coral[1], pal.coral[2], c.alpha);
            p.strokeWeight(1.5);
            p.rect(0, 0, c.w, c.h, 7);

            p.noStroke();
            p.fill(pal.coral[0], pal.coral[1], pal.coral[2], c.alpha);
            p.textAlign(p.CENTER, p.CENTER);
            p.textSize(10.8);
            p.text(c.id, 0, -6);
            p.textSize(8.8);
            p.text(p.phase.worsePruned > 0.5 ? 'dropped' : '0 · worse', 0, 9);
            p.pop();
          });
        }

        // Zone D: Mutually Exclusive Bottom Footer inside colRES (y = 350..394)
        if (p.phase.step4FooterAlpha > 0) {
          p.noStroke();
          p.fill(pal.amber[0], pal.amber[1], pal.amber[2], p.phase.step4FooterAlpha);
          p.textAlign(p.CENTER, p.CENTER);
          p.textSize(9.5);
          p.text('Barrier passed! All 6 binary flags collected.', colRES.x + colRES.w / 2, 364);
          p.fill(pal.muted[0], pal.muted[1], pal.muted[2], p.phase.step4FooterAlpha);
          p.text('Next: CPU compares |S_better| = 3 vs. K = 2', colRES.x + colRES.w / 2, 382);
        }

        if (p.phase.recurseAlpha > 0) {
          const bx = colRES.x + 14;
          const bw = colRES.w - 28;
          const recBg = dark ? [16, 56, 44] : [220, 252, 231];
          p.fill(recBg[0], recBg[1], recBg[2], p.phase.recurseAlpha);
          p.stroke(pal.emerald[0], pal.emerald[1], pal.emerald[2], p.phase.recurseAlpha);
          p.strokeWeight(1.2);
          p.rect(bx, 349, bw, 45, 8);

          p.noStroke();
          p.fill(pal.emerald[0], pal.emerald[1], pal.emerald[2], p.phase.recurseAlpha);
          p.textAlign(p.CENTER, p.CENTER);
          p.textSize(9.5);
          p.text('|S_better| = 3 > K = 2 -> Discard 4 rows!', bx + bw / 2, 363);
          p.fill(pal.ink[0], pal.ink[1], pal.ink[2], p.phase.recurseAlpha);
          p.textSize(9.2);
          p.text('Round 2: New pivot in S_better -> 2 GPU pairs', bx + bw / 2, 381);
        }
      },
      [
        {
          caption: 'Step 1/5 — CPU Prepares Table T: 7 candidate rows (t_1..t_7) in memory. Goal: find exact Top-K (K = 2) via pairwise LLM calls.',
          run: () => {}
        },
        {
          caption: 'Step 2/5 — Top-Down Random Pivot Scan & Batch Assembly: CPU scans downward, selects pivot p = t_5, and builds 6 pairs (t_i, p).',
          run: (p, f, dur, tl) => {
            const t0 = stepStart(tl, dur);
            const scanDur = dur * 1.35;
            const nonPivot = p.cpuRows.filter((r) => r.id !== 't_5');
            const pivRow = p.cpuRows[4];

            tl.set(p.scan, { y: p.cpuRows[0].y, alpha: 255 }, t0)
              .to(p.scan, { y: pivRow.y, duration: scanDur, ease: 'power2.inOut' }, t0)
              .set(pivRow, { state: 'pivot' }, t0 + scanDur)
              .set(nonPivot, { state: 'paired' }, t0 + scanDur)
              .to(p.scan, { alpha: 0, duration: dur * 0.35 }, t0 + scanDur + dur * 0.1);
          }
        },
        {
          caption: 'Step 3/5 — Parallel Fade-In on GPU (vLLM): All 6 pairs enter GPU together; vLLM evaluates every M({t_i, p}, l) concurrently -> {1, 0}!',
          run: (p, f, dur, tl) => {
            const t0 = stepStart(tl, dur);
            const stg = dur > 0 ? 0.05 : 0;
            tl.set(p.phase, { gpuIdleAlpha: 0 }, t0)
              .to(p.phase, { gpuTransferAlpha: 255, duration: dur * 0.4 }, t0)
              .to(p.gpuPairs, { alpha: 255, dx: 0, duration: dur * 0.65, stagger: stg, ease: 'power2.out' }, t0)
              .to(p.gpuPairs, { outAlpha: 255, duration: dur * 0.5, stagger: stg, ease: 'power2.out' }, t0 + dur * 0.55)
              .to(p.phase, { gpuWaveNoteAlpha: 255, duration: dur * 0.45 }, t0 + dur * 0.75);
          }
        },
        {
          caption: 'Step 4/5 — Synchronization Barrier: CPU waits for all 6 GPU outputs, splitting rows into Green S_better (1) and Red S_worse (0).',
          run: (p, f, dur, tl) => {
            const t0 = stepStart(tl, dur);
            const stg = dur > 0 ? 0.06 : 0;
            tl.set(p.phase, { resIdleAlpha: 0 }, t0)
              .to(p.phase, { barrierAlpha: 255, betterBoxAlpha: 255, pivStripAlpha: 255, worseBoxAlpha: 255, duration: dur * 0.5 }, t0)
              .to(p.betterCards, { alpha: 255, scale: 1, duration: dur * 0.55, stagger: stg, ease: 'back.out(1.4)' }, t0 + dur * 0.15)
              .to(p.worseCards, { alpha: 255, scale: 1, duration: dur * 0.55, stagger: stg, ease: 'back.out(1.4)' }, t0 + dur * 0.25)
              .to(p.phase, { step4FooterAlpha: 255, duration: dur * 0.45 }, t0 + dur * 0.45);
          }
        },
        {
          caption: 'Step 5/5 — Next Round Recursion: Since |S_better| = 3 > K = 2, CPU discards S_worse + t_5 and recurses ONLY on Green S_better (2 pairs)!',
          run: (p, f, dur, tl) => {
            const t0 = stepStart(tl, dur);
            const keepRows = p.cpuRows.filter((r) => r.bit === 1);
            const dropRows = p.cpuRows.filter((r) => r.bit !== 1);

            tl.set(p.phase, { step4FooterAlpha: 0, worsePruned: 1 }, t0)
              .set(keepRows, { state: 'round2' }, t0)
              .set(dropRows, { state: 'pruned' }, t0)
              .to(dropRows, { alpha: 75, duration: dur * 0.6 }, t0)
              .to(p.phase, { worseBoxAlpha: 75, pivStripAlpha: 75, recurseAlpha: 255, duration: dur * 0.6, ease: 'power2.out' }, t0)
              .to(p.worseCards, { alpha: 75, scale: 0.92, duration: dur * 0.6 }, t0)
              .to(p.betterCards, { scale: 1.05, duration: dur * 0.5, ease: 'power2.out' }, t0 + dur * 0.1);
          }
        }
      ],
      470
    );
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
        const boxW = 66;
        const boxH = 44;
        const gap = 15;
        const startX = 262;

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
        factory.layoutRow(p.randCards, startX, 108, gap);
        factory.layoutRow(p.embCards, startX, 260, gap);

        p.stats = { randCalls: 0, randRounds: 0, embCalls: 0, embRounds: 0, badgeAlpha: 0 };
      },
      (p, factory, pal) => {
        // Lane Panels
        p.rectMode(p.CORNER);
        p.stroke(pal.panelBorder[0], pal.panelBorder[1], pal.panelBorder[2]);
        p.strokeWeight(1);
        p.fill(pal.panelBg[0], pal.panelBg[1], pal.panelBg[2]);
        p.rect(24, 44, p.width - 48, 124, 12);
        p.rect(24, 196, p.width - 48, 124, 12);

        // Headers
        p.noStroke();
        p.textFont('JetBrains Mono');
        p.textAlign(p.LEFT, p.CENTER);
        p.textSize(13);
        p.fill(pal.ink[0], pal.ink[1], pal.ink[2]);
        p.text('sem_topk(K = 3) — Pairwise LLM Quick-Select: Random vs. Embedding Pivot', 26, 22);

        p.textSize(12);
        p.fill(pal.amber[0], pal.amber[1], pal.amber[2]);
        p.text('A) Reference: Random Pivot', 42, 72);
        p.fill(pal.muted[0], pal.muted[1], pal.muted[2]);
        p.textSize(11);
        p.text(`LLM Calls: ${Math.round(p.stats.randCalls)}`, 42, 100);
        p.text(`Pivot Rounds: ${Math.round(p.stats.randRounds)}`, 42, 122);

        p.textSize(12);
        p.fill(pal.emerald[0], pal.emerald[1], pal.emerald[2]);
        p.text('B) LOTUS: (k + e) Emb Pivot', 42, 224);
        p.fill(pal.muted[0], pal.muted[1], pal.muted[2]);
        p.textSize(11);
        p.text(`LLM Calls: ${Math.round(p.stats.embCalls)}`, 42, 252);
        p.text(`Pivot Rounds: ${Math.round(p.stats.embRounds)}`, 42, 274);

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

        // Dedicated bottom summary strip (y = 345, safely between panel y=320 and caption y=370)
        if (p.stats.badgeAlpha > 0) {
          p.push();
          p.noStroke();
          p.fill(pal.emerald[0], pal.emerald[1], pal.emerald[2], p.stats.badgeAlpha);
          p.textFont('JetBrains Mono');
          p.textSize(11);
          p.textAlign(p.CENTER, p.CENTER);
          p.text(
            'Result: Lossless Quality (Zero Accuracy Drop) + 33% Fewer Pairwise LLM Calls via (k + eps) Pivot!',
            p.width / 2,
            345
          );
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
            const t0 = stepStart(tl, dur);
            tl.set([p.randCards[4], p.embCards[3]], { state: 'pivot' }, t0)
              .to([p.randCards[4], p.embCards[3]], { scale: 1.1, duration: dur * 0.6, ease: 'power2.out' }, t0);
          }
        },
        {
          caption: 'Step 3/4 — Round 1 Batched Pairwise M({t_i, pivot}, l): LOTUS immediately prunes ranks 4..8, isolating exact Top-3!',
          run: (p, f, dur, tl) => {
            const t0 = stepStart(tl, dur);
            tl.to(p.stats, { randCalls: 7, randRounds: 1, embCalls: 7, embRounds: 1, duration: dur }, t0);
            p.randCards.forEach((c) => {
              if (c.rk > 7) tl.set(c, { state: 'pruned' }, t0).to(c, { alpha: 75, scale: 0.92, duration: dur }, t0);
              else if (c.rk < 7) tl.set(c, { state: 'kept' }, t0);
            });
            p.embCards.forEach((c) => {
              if (c.rk >= 4) {
                if (c.rk > 4) tl.set(c, { state: 'pruned' }, t0);
                tl.to(c, { alpha: c.rk === 4 ? 140 : 70, scale: 0.92, duration: dur }, t0);
              } else {
                tl.set(c, { state: 'winner' }, t0).to(c, { scale: 1.06, duration: dur }, t0);
              }
            });
          }
        },
        {
          caption: 'Step 4/4 — Recursion: Random Pivot still has 6 unranked candidates (needs extra rounds & 15 LLM calls vs 10 in LOTUS).',
          run: (p, f, dur, tl) => {
            const t0 = stepStart(tl, dur);
            tl.to(p.stats, { randCalls: 15, randRounds: 3, embCalls: 10, embRounds: 2, badgeAlpha: 255, duration: dur }, t0);
            p.randCards.forEach((c) => {
              if (c.rk <= 3) {
                tl.set(c, { state: 'winner' }, t0).to(c, { scale: 1.06, alpha: 255, duration: dur }, t0);
              } else {
                tl.set(c, { state: 'pruned' }, t0).to(c, { alpha: 70, scale: 0.92, duration: dur }, t0);
              }
            });
          }
        }
      ]
    );
  }

  /* ==========================================================================
     SIM 1.8 — Semantic Group-by Reference Algorithm (Section 2.4):
     Long Text Row -> Enters [LLM] Rectangle -> Spits Out Short Title ->
     Table Cascade -> k-means + sem_agg Centers -> Classical GROUP BY Buckets
     ========================================================================== */
  function initGroupByRefSim() {
    const rawRows = [
      {
        id: 't_1',
        line1: '"Detecting kernel malware',
        line2: 'via syscall traces..."',
        shortRow: 't_1 · Kernel malware syscalls',
        cand: '"Malware detection"',
        g: 0
      },
      {
        id: 't_2',
        line1: '"Deep packet intrusion',
        line2: 'in enterprise nets..."',
        shortRow: 't_2 · Deep packet intrusion',
        cand: '"Network intrusion"',
        g: 0
      },
      {
        id: 't_3',
        line1: '"Zero-day binary fuzzing',
        line2: 'on IoT firmware..."',
        shortRow: 't_3 · Zero-day binary fuzzing',
        cand: '"Zero-day fuzzing"',
        g: 0
      },
      {
        id: 't_4',
        line1: '"Indoor LiDAR visual SLAM',
        line2: 'in narrow halls..."',
        shortRow: 't_4 · Indoor LiDAR visual SLAM',
        cand: '"LiDAR SLAM map"',
        g: 1
      },
      {
        id: 't_5',
        line1: '"Autonomous drone obstacle',
        line2: 'flight navigation..."',
        shortRow: 't_5 · Autonomous drone nav',
        cand: '"Drone obstacle nav"',
        g: 1
      },
      {
        id: 't_6',
        line1: '"Torque control for bipedal',
        line2: 'robot locomotion..."',
        shortRow: 't_6 · Bipedal robot control',
        cand: '"Bipedal walking"',
        g: 1
      }
    ];

    return makeSteppedSim(
      'sim-groupby-ref',
      (p, factory) => {
        // 3 Architectural Columns laid out dynamically via layoutRow
        p.cols = [
          { id: 'TBL', w: 294, h: 362, x: 0, y: 0 },
          { id: 'LLM', w: 318, h: 362, x: 0, y: 0 },
          { id: 'GRP', w: 296, h: 362, x: 0, y: 0 }
        ];
        factory.layoutRow(p.cols, 24, 50, 22);

        const [colTBL, colLLM, colGRP] = p.cols;

        p.rows = rawRows.map((r, idx) => ({
          ...r,
          idx,
          x: colTBL.x + 12,
          y: 108 + idx * 49,
          w: colTBL.w - 24,
          h: 41,
          state: 'raw' // 'raw' | 'active' | 'done' | 'grouped'
        }));

        p.llmBox = {
          x: colLLM.x + 34,
          y: 142,
          w: colLLM.w - 68,
          h: 98,
          cx: colLLM.x + colLLM.w / 2,
          cy: 191,
          scale: 1,
          glow: 0
        };

        p.candSlots = rawRows.map((r, idx) => ({
          id: `t'_${idx + 1}`,
          cand: r.cand,
          g: r.g,
          x: colGRP.x + 12,
          y: 108 + idx * 49,
          w: colGRP.w - 24,
          h: 41,
          alpha: 0,
          clustered: 0
        }));

        // Traveling packets for Slide 2 (single long-text -> [LLM] -> spit-out title)
        p.inPkt = { x: p.rows[0].x + p.rows[0].w / 2, y: p.rows[0].y + 20, scale: 1, alpha: 0 };
        p.outPkt = { x: p.llmBox.cx + 40, y: p.llmBox.cy, scale: 0.85, alpha: 0 };

        // Cascade traveling dots/pills for Slide 3 (rows 2..6)
        p.cascadePkts = rawRows.slice(1).map((r, i) => ({
          cand: r.cand,
          x: p.rows[i + 1].x + p.rows[i + 1].w - 20,
          y: p.rows[i + 1].y + 20,
          alpha: 0
        }));

        p.refState = {
          stepIdx: 1,
          llmMode: 'proj', // 'proj' | 'agg' | 'classify'
          candViewAlpha: 255,
          bucketViewAlpha: 0,
          bucketCardsAlpha: 0,
          step2TraceAlpha: 0,
          step3TraceAlpha: 0,
          centersAlpha: 0,
          step4FootAlpha: 0,
          step5FootAlpha: 0
        };
      },
      (p, factory, pal) => {
        const [colTBL, colLLM, colGRP] = p.cols;
        const dark = isDarkScheme();

        p.noStroke();
        p.textFont('JetBrains Mono');
        p.textAlign(p.LEFT, p.CENTER);
        p.textSize(12.2);
        p.fill(pal.ink[0], pal.ink[1], pal.ink[2]);
        p.text('Section 2.4 Reference Algorithm: sem_group_by(C = 2) — Row-wise LLM to Group Buckets', 24, 22);

        // =====================================================================
        // COLUMN 1 — INPUT TABLE T OF LONG UNSTRUCTURED ABSTRACTS
        // =====================================================================
        p.rectMode(p.CORNER);
        p.stroke(pal.panelBorder[0], pal.panelBorder[1], pal.panelBorder[2]);
        p.strokeWeight(1.3);
        p.fill(pal.panelBg[0], pal.panelBg[1], pal.panelBg[2]);
        p.rect(colTBL.x, colTBL.y, colTBL.w, colTBL.h, 12);

        p.noStroke();
        p.fill(pal.blue[0], pal.blue[1], pal.blue[2]);
        p.textAlign(p.LEFT, p.CENTER);
        p.textSize(10.5);
        p.text('1) TABLE T: LONG TEXT ROWS', colTBL.x + 14, colTBL.y + 20);
        p.fill(pal.muted[0], pal.muted[1], pal.muted[2]);
        p.textSize(9.1);
        p.text('Raw abstracts (no discrete SQL key)', colTBL.x + 14, colTBL.y + 38);

        p.rows.forEach((r) => {
          let sCol = pal.panelBorder;
          let fCol = pal.canvasBg;
          let headCol = pal.ink;

          if (r.state === 'active') {
            sCol = pal.violet;
            fCol = dark ? [46, 26, 90] : [237, 233, 254];
            headCol = pal.violet;
          } else if (r.state === 'done') {
            sCol = pal.violet;
          } else if (r.state === 'grouped') {
            sCol = r.g === 0 ? pal.blue : pal.emerald;
            fCol = r.g === 0
              ? (dark ? [16, 38, 68] : [239, 246, 255])
              : (dark ? [16, 52, 42] : [236, 253, 245]);
            headCol = sCol;
          }

          p.stroke(sCol[0], sCol[1], sCol[2]);
          p.strokeWeight(r.state === 'active' || r.state === 'grouped' ? 1.8 : 1.1);
          p.fill(fCol[0], fCol[1], fCol[2]);
          p.rect(r.x, r.y, r.w, r.h, 7);

          p.noStroke();
          p.textAlign(p.LEFT, p.CENTER);
          p.textSize(9.3);
          p.fill(headCol[0], headCol[1], headCol[2]);
          p.text(`${r.id}: ${r.line1}`, r.x + 9, r.y + 13);

          p.textSize(8.7);
          p.fill(pal.muted[0], pal.muted[1], pal.muted[2]);
          p.text(`     ${r.line2}`, r.x + 9, r.y + 29);
        });

        // Connector Arrows Between Columns
        const midY = p.llmBox.cy;
        p.stroke(pal.panelBorder[0], pal.panelBorder[1], pal.panelBorder[2]);
        p.strokeWeight(1.8);
        p.line(colTBL.x + colTBL.w + 3, midY, colLLM.x - 3, midY);
        p.line(colLLM.x + colLLM.w + 3, midY, colGRP.x - 3, midY);

        // =====================================================================
        // COLUMN 2 — CENTRAL RECTANGULAR [ LLM ] ENGINE & DISCOVERED CENTERS
        // =====================================================================
        p.stroke(pal.panelBorder[0], pal.panelBorder[1], pal.panelBorder[2]);
        p.strokeWeight(1.3);
        p.fill(pal.panelBg[0], pal.panelBg[1], pal.panelBg[2]);
        p.rect(colLLM.x, colLLM.y, colLLM.w, colLLM.h, 12);

        p.noStroke();
        p.fill(pal.violet[0], pal.violet[1], pal.violet[2]);
        p.textAlign(p.LEFT, p.CENTER);
        p.textSize(10.5);
        p.text('2) LLM & CLUSTERING ENGINE', colLLM.x + 14, colLLM.y + 20);

        const subs = {
          1: 'Standing by to process table rows',
          2: 'Row t_1 enters [LLM] -> spits out title',
          3: 'Cascade: rows t_2..t_6 stream via [LLM]',
          4: 'Embed + k-means + sem_agg -> C=2 titles',
          5: 'Stage 2: LLM classifies rows into groups'
        };
        p.fill(pal.muted[0], pal.muted[1], pal.muted[2]);
        p.textSize(9.1);
        p.text(subs[p.refState.stepIdx] || '', colLLM.x + 14, colLLM.y + 38);

        // Rectangular [ LLM ] Engine Block
        p.push();
        p.translate(p.llmBox.cx, p.llmBox.cy);
        p.scale(p.llmBox.scale);
        p.rectMode(p.CENTER);

        const modeCol =
          p.refState.llmMode === 'agg'
            ? pal.blue
            : (p.refState.llmMode === 'classify' ? pal.emerald : pal.violet);
        const boxFill = dark ? [28, 22, 54] : [245, 243, 255];

        p.stroke(modeCol[0], modeCol[1], modeCol[2]);
        p.strokeWeight(2.3);
        p.fill(boxFill[0], boxFill[1], boxFill[2]);
        p.rect(0, 0, p.llmBox.w, p.llmBox.h, 12);

        p.noStroke();
        p.textAlign(p.CENTER, p.CENTER);
        p.fill(modeCol[0], modeCol[1], modeCol[2]);
        p.textSize(11);
        if (p.refState.llmMode === 'proj') {
          p.text('[ LLM M(t_i, l) ]', 0, -24);
          p.fill(pal.ink[0], pal.ink[1], pal.ink[2]);
          p.textSize(9.2);
          p.text('Reads long abstract t_i', 0, 2);
          p.fill(pal.muted[0], pal.muted[1], pal.muted[2]);
          p.text('-> Spits short topic t\'_i', 0, 22);
        } else if (p.refState.llmMode === 'agg') {
          p.text('[ Embed + k-means + sem_agg ]', 0, -24);
          p.fill(pal.ink[0], pal.ink[1], pal.ink[2]);
          p.textSize(9.2);
          p.text('Clusters 6 titles into C = 2', 0, 2);
          p.fill(pal.muted[0], pal.muted[1], pal.muted[2]);
          p.text('-> Synthesizes mu_1 & mu_2', 0, 22);
        } else {
          p.text('[ LLM M(t_i, mu_1..C) ]', 0, -24);
          p.fill(pal.ink[0], pal.ink[1], pal.ink[2]);
          p.textSize(9.2);
          p.text('Stage 2 Point-wise Classifier', 0, 2);
          p.fill(pal.muted[0], pal.muted[1], pal.muted[2]);
          p.text('-> Assigns row to mu_1 or mu_2', 0, 22);
        }
        p.pop();

        // Lower Zone inside colLLM (y = 260..396) — Mutually Exclusive per Step
        if (p.refState.step2TraceAlpha > 0) {
          const bx = colLLM.x + 16;
          const bw = colLLM.w - 32;
          p.stroke(pal.violet[0], pal.violet[1], pal.violet[2], p.refState.step2TraceAlpha * 0.7);
          p.strokeWeight(1.2);
          p.fill(pal.canvasBg[0], pal.canvasBg[1], pal.canvasBg[2], p.refState.step2TraceAlpha);
          p.rect(bx, 262, bw, 92, 9);

          p.noStroke();
          p.textAlign(p.LEFT, p.CENTER);
          p.textSize(9.2);
          p.fill(pal.muted[0], pal.muted[1], pal.muted[2], p.refState.step2TraceAlpha);
          p.text('In:  "Detecting kernel malware..."', bx + 12, 284);
          p.fill(pal.violet[0], pal.violet[1], pal.violet[2], p.refState.step2TraceAlpha);
          p.text('Out: t\'_1 = "Malware detection"', bx + 12, 308);
          p.fill(pal.ink[0], pal.ink[1], pal.ink[2], p.refState.step2TraceAlpha);
          p.text('Stage 1a Calls: 1 / 6 completed', bx + 12, 332);
        }

        if (p.refState.step3TraceAlpha > 0) {
          const bx = colLLM.x + 16;
          const bw = colLLM.w - 32;
          p.stroke(pal.violet[0], pal.violet[1], pal.violet[2], p.refState.step3TraceAlpha * 0.7);
          p.strokeWeight(1.2);
          p.fill(pal.canvasBg[0], pal.canvasBg[1], pal.canvasBg[2], p.refState.step3TraceAlpha);
          p.rect(bx, 262, bw, 92, 9);

          p.noStroke();
          p.textAlign(p.LEFT, p.CENTER);
          p.textSize(9.2);
          p.fill(pal.violet[0], pal.violet[1], pal.violet[2], p.refState.step3TraceAlpha);
          p.text('Cascade done: 6 / 6 titles spit out!', bx + 12, 284);
          p.fill(pal.ink[0], pal.ink[1], pal.ink[2], p.refState.step3TraceAlpha);
          p.text('6 different strings != C=2 groups', bx + 12, 308);
          p.fill(pal.muted[0], pal.muted[1], pal.muted[2], p.refState.step3TraceAlpha);
          p.text('Next: Cluster & name C=2 centers', bx + 12, 332);
        }

        if (p.refState.centersAlpha > 0) {
          const bx = colLLM.x + 18;
          const bw = colLLM.w - 36;
          const bFill = dark ? [16, 38, 68] : [219, 234, 254];
          const gFill = dark ? [16, 52, 42] : [209, 250, 229];

          p.stroke(pal.blue[0], pal.blue[1], pal.blue[2], p.refState.centersAlpha);
          p.strokeWeight(1.5);
          p.fill(bFill[0], bFill[1], bFill[2], p.refState.centersAlpha);
          p.rect(bx, 260, bw, 34, 8);
          p.noStroke();
          p.fill(pal.blue[0], pal.blue[1], pal.blue[2], p.refState.centersAlpha);
          p.textAlign(p.CENTER, p.CENTER);
          p.textSize(9.5);
          p.text('mu_1: AI Security & Malware', bx + bw / 2, 277);

          p.stroke(pal.emerald[0], pal.emerald[1], pal.emerald[2], p.refState.centersAlpha);
          p.strokeWeight(1.5);
          p.fill(gFill[0], gFill[1], gFill[2], p.refState.centersAlpha);
          p.rect(bx, 304, bw, 34, 8);
          p.noStroke();
          p.fill(pal.emerald[0], pal.emerald[1], pal.emerald[2], p.refState.centersAlpha);
          p.text('mu_2: Robotics & Navigation', bx + bw / 2, 321);
        }

        if (p.refState.step4FootAlpha > 0) {
          p.noStroke();
          p.fill(pal.muted[0], pal.muted[1], pal.muted[2], p.refState.step4FootAlpha);
          p.textAlign(p.CENTER, p.CENTER);
          p.textSize(9.1);
          p.text('Synthesized from nearest centroid labels', colLLM.x + colLLM.w / 2, 362);
          p.text('Ready for Stage 2 GROUP BY assignment!', colLLM.x + colLLM.w / 2, 380);
        }

        if (p.refState.step5FootAlpha > 0) {
          p.noStroke();
          p.fill(pal.amber[0], pal.amber[1], pal.amber[2], p.refState.step5FootAlpha);
          p.textAlign(p.CENTER, p.CENTER);
          p.textSize(9.2);
          p.text('Stage 2 Cost: N = 6 Oracle LLM calls', colLLM.x + colLLM.w / 2, 362);
          p.fill(pal.violet[0], pal.violet[1], pal.violet[2], p.refState.step5FootAlpha);
          p.text('(Optimized in Sec. 3.3 via Cosine tau!)', colLLM.x + colLLM.w / 2, 380);
        }

        // =====================================================================
        // COLUMN 3 — CANDIDATE TITLES (SLIDES 1-4) -> GROUP BY BUCKETS (SLIDE 5)
        // =====================================================================
        p.stroke(pal.panelBorder[0], pal.panelBorder[1], pal.panelBorder[2]);
        p.strokeWeight(1.3);
        p.fill(pal.panelBg[0], pal.panelBg[1], pal.panelBg[2]);
        p.rect(colGRP.x, colGRP.y, colGRP.w, colGRP.h, 12);

        if (p.refState.candViewAlpha > 0) {
          p.noStroke();
          p.fill(pal.violet[0], pal.violet[1], pal.violet[2], p.refState.candViewAlpha);
          p.textAlign(p.LEFT, p.CENTER);
          p.textSize(10.5);
          p.text('3) SPIT-OUT CANDIDATE TITLES', colGRP.x + 14, colGRP.y + 20);
          p.fill(pal.muted[0], pal.muted[1], pal.muted[2], p.refState.candViewAlpha);
          p.textSize(9.1);
          p.text('Concise topic t\'_i per table row', colGRP.x + 14, colGRP.y + 38);

          p.candSlots.forEach((s) => {
            if (s.alpha < 20) {
              p.push();
              p.stroke(pal.panelBorder[0], pal.panelBorder[1], pal.panelBorder[2], p.refState.candViewAlpha * 0.7);
              p.strokeWeight(1);
              p.drawingContext.setLineDash([4, 4]);
              p.noFill();
              p.rect(s.x, s.y, s.w, s.h, 7);
              p.drawingContext.setLineDash([]);
              p.noStroke();
              p.fill(pal.muted[0], pal.muted[1], pal.muted[2], p.refState.candViewAlpha * 0.65);
              p.textAlign(p.CENTER, p.CENTER);
              p.textSize(9);
              p.text(`awaiting ${s.id}...`, s.x + s.w / 2, s.y + s.h / 2);
              p.pop();
            } else {
              const effA = Math.min(s.alpha, p.refState.candViewAlpha);
              const isClust = s.clustered > 0.5;
              const cCol = isClust ? (s.g === 0 ? pal.blue : pal.emerald) : pal.violet;
              const bgCol = isClust
                ? (s.g === 0
                  ? (dark ? [16, 38, 68] : [239, 246, 255])
                  : (dark ? [16, 52, 42] : [236, 253, 245]))
                : (dark ? [38, 24, 74] : [245, 243, 255]);

              p.stroke(cCol[0], cCol[1], cCol[2], effA);
              p.strokeWeight(1.5);
              p.fill(bgCol[0], bgCol[1], bgCol[2], effA);
              p.rect(s.x, s.y, s.w, s.h, 7);

              p.noStroke();
              p.fill(cCol[0], cCol[1], cCol[2], effA);
              p.textAlign(p.LEFT, p.CENTER);
              p.textSize(9.5);
              p.text(`${s.id}: ${s.cand}`, s.x + 10, s.y + s.h / 2);
            }
          });
        }

        // Slide 5 View: Classical GROUP BY Result Buckets
        if (p.refState.bucketViewAlpha > 0) {
          const ba = p.refState.bucketViewAlpha;
          p.noStroke();
          p.fill(pal.emerald[0], pal.emerald[1], pal.emerald[2], ba);
          p.textAlign(p.LEFT, p.CENTER);
          p.textSize(10.5);
          p.text('3) CLASSICAL GROUP BY RESULT', colGRP.x + 14, colGRP.y + 20);
          p.fill(pal.muted[0], pal.muted[1], pal.muted[2], ba);
          p.textSize(9.1);
          p.text('All 6 rows grouped under mu_1 & mu_2', colGRP.x + 14, colGRP.y + 38);

          const drawBucket = (by, title, countTxt, colKey, groupIdx) => {
            const bx = colGRP.x + 12;
            const bw = colGRP.w - 24;
            const bh = 138;
            const col = pal[colKey];
            const tint = groupIdx === 0
              ? (dark ? [14, 34, 62] : [239, 246, 255])
              : (dark ? [14, 48, 38] : [236, 253, 245]);

            p.stroke(col[0], col[1], col[2], ba);
            p.strokeWeight(1.7);
            p.fill(tint[0], tint[1], tint[2], ba);
            p.rect(bx, by, bw, bh, 9);

            p.noStroke();
            p.fill(col[0], col[1], col[2], ba);
            p.textAlign(p.LEFT, p.CENTER);
            p.textSize(9.6);
            p.text(title, bx + 10, by + 18);
            p.textAlign(p.RIGHT, p.CENTER);
            p.textSize(9.1);
            p.text(countTxt, bx + bw - 10, by + 18);

            const memberRows = p.rows.filter((r) => r.g === groupIdx);
            memberRows.forEach((mr, idx) => {
              const ca = p.refState.bucketCardsAlpha;
              if (ca <= 0) return;
              const ry = by + 35 + idx * 32;
              p.stroke(col[0], col[1], col[2], ca * 0.7);
              p.strokeWeight(1.1);
              p.fill(pal.canvasBg[0], pal.canvasBg[1], pal.canvasBg[2], ca);
              p.rect(bx + 9, ry, bw - 18, 26, 5);

              p.noStroke();
              p.fill(pal.ink[0], pal.ink[1], pal.ink[2], ca);
              p.textAlign(p.LEFT, p.CENTER);
              p.textSize(8.9);
              p.text(mr.shortRow, bx + 17, ry + 13);
            });
          };

          drawBucket(108, 'GROUP mu_1: AI Security', 'COUNT = 3', 'blue', 0);
          drawBucket(258, 'GROUP mu_2: Robotics & Nav', 'COUNT = 3', 'emerald', 1);
        }

        // =====================================================================
        // FLYING PACKETS OVERLAY (SLIDE 2 SINGLE ROW + SLIDE 3 CASCADE)
        // =====================================================================
        if (p.inPkt.alpha > 0) {
          p.push();
          p.translate(p.inPkt.x, p.inPkt.y);
          p.scale(p.inPkt.scale);
          p.rectMode(p.CENTER);
          p.fill(pal.canvasBg[0], pal.canvasBg[1], pal.canvasBg[2], p.inPkt.alpha);
          p.stroke(pal.violet[0], pal.violet[1], pal.violet[2], p.inPkt.alpha);
          p.strokeWeight(1.8);
          p.rect(0, 0, 196, 30, 7);
          p.noStroke();
          p.fill(pal.ink[0], pal.ink[1], pal.ink[2], p.inPkt.alpha);
          p.textAlign(p.CENTER, p.CENTER);
          p.textSize(9);
          p.text('"Detecting kernel malware..."', 0, 0);
          p.pop();
        }

        if (p.outPkt.alpha > 0) {
          p.push();
          p.translate(p.outPkt.x, p.outPkt.y);
          p.scale(p.outPkt.scale);
          p.rectMode(p.CENTER);
          const vFill = dark ? [46, 26, 90] : [237, 233, 254];
          p.fill(vFill[0], vFill[1], vFill[2], p.outPkt.alpha);
          p.stroke(pal.violet[0], pal.violet[1], pal.violet[2], p.outPkt.alpha);
          p.strokeWeight(2);
          p.rect(0, 0, 168, 30, 15);
          p.noStroke();
          p.fill(pal.violet[0], pal.violet[1], pal.violet[2], p.outPkt.alpha);
          p.textAlign(p.CENTER, p.CENTER);
          p.textSize(9.4);
          p.text('"Malware detection"', 0, 0);
          p.pop();
        }

        p.cascadePkts.forEach((cp) => {
          if (cp.alpha <= 0) return;
          p.push();
          p.rectMode(p.CENTER);
          const vFill = dark ? [46, 26, 90] : [237, 233, 254];
          p.fill(vFill[0], vFill[1], vFill[2], cp.alpha);
          p.stroke(pal.violet[0], pal.violet[1], pal.violet[2], cp.alpha);
          p.strokeWeight(1.5);
          p.rect(cp.x, cp.y, 138, 24, 12);
          p.noStroke();
          p.fill(pal.violet[0], pal.violet[1], pal.violet[2], cp.alpha);
          p.textAlign(p.CENTER, p.CENTER);
          p.textSize(8.6);
          p.text(cp.cand, cp.x, cp.y);
          p.pop();
        });
      },
      [
        {
          caption: 'Step 1/5 — Unstructured Input Table T: 6 rows of long raw abstracts with no discrete column to GROUP BY on.',
          run: () => {}
        },
        {
          caption: 'Step 2/5 — Single-Row LLM Projection: Long text t_1 flies into [LLM M(t_1, l)], which digests it and spits out concise title "Malware detection"!',
          run: (p, f, dur, tl) => {
            const t0 = stepStart(tl, dur);
            const flyIn = dur * 0.85;
            const flyOut = dur * 0.85;
            const slot0 = p.candSlots[0];

            tl.set(p.refState, { stepIdx: 2, llmMode: 'proj' }, t0)
              .set(p.rows[0], { state: 'active' }, t0)
              .set(p.inPkt, { x: p.rows[0].x + p.rows[0].w / 2, y: p.rows[0].y + 20, scale: 1, alpha: dur > 0 ? 255 : 0 }, t0)
              // 1) Long text glides from Row 1 into [LLM] rectangle
              .to(p.inPkt, { x: p.llmBox.cx, y: p.llmBox.cy, scale: 0.65, duration: flyIn, ease: 'power2.inOut' }, t0)
              .to(p.inPkt, { alpha: 0, duration: dur * 0.2 }, t0 + flyIn * 0.85)
              // 2) [LLM] pulses and spits out short title pill toward Slot 1
              .to(p.llmBox, { scale: 1.07, duration: dur * 0.25, yoyo: true, repeat: 1 }, t0 + flyIn * 0.8)
              .set(p.outPkt, { x: p.llmBox.cx + 30, y: p.llmBox.cy, scale: 0.85, alpha: dur > 0 ? 255 : 0 }, t0 + flyIn)
              .to(p.outPkt, { x: slot0.x + slot0.w / 2, y: slot0.y + slot0.h / 2, scale: 1, duration: flyOut, ease: 'power2.out' }, t0 + flyIn)
              .to(p.outPkt, { alpha: 0, duration: dur * 0.2 }, t0 + flyIn + flyOut * 0.85)
              // 3) Permanent candidate slot 1 locks in
              .to(slot0, { alpha: 255, duration: dur * 0.3 }, t0 + flyIn + flyOut * 0.75)
              .to(p.refState, { step2TraceAlpha: 255, duration: dur * 0.45 }, t0 + flyIn * 0.6);
          }
        },
        {
          caption: 'Step 3/5 — Cascade Across Remaining Rows: Rows t_2..t_6 stream through [LLM] in a cascade, spitting out all 6 candidate topic titles!',
          run: (p, f, dur, tl) => {
            const t0 = stepStart(tl, dur);
            const stepDelay = dur * 0.22;
            const travel = dur * 0.75;

            tl.set(p.refState, { stepIdx: 3, step2TraceAlpha: 0 }, t0)
              .set(p.rows[0], { state: 'done' }, t0);

            p.cascadePkts.forEach((cp, i) => {
              const rowObj = p.rows[i + 1];
              const slotObj = p.candSlots[i + 1];
              const st = t0 + i * stepDelay;

              tl.set(rowObj, { state: 'active' }, st)
                .set(cp, { x: p.llmBox.cx, y: p.llmBox.cy, alpha: dur > 0 ? 255 : 0 }, st + travel * 0.35)
                .to(cp, { x: slotObj.x + slotObj.w / 2, y: slotObj.y + slotObj.h / 2, duration: travel * 0.65, ease: 'power2.out' }, st + travel * 0.35)
                .to(cp, { alpha: 0, duration: dur * 0.18 }, st + travel * 0.88)
                .to(slotObj, { alpha: 255, duration: dur * 0.28 }, st + travel * 0.75)
                .set(rowObj, { state: 'done' }, st + travel);
            });

            tl.to(p.llmBox, { scale: 1.05, duration: dur * 0.2, yoyo: true, repeat: 3 }, t0 + dur * 0.1)
              .to(p.refState, { step3TraceAlpha: 255, duration: dur * 0.45 }, t0 + dur * 0.9);
          }
        },
        {
          caption: 'Step 4/5 — Stage 1b Center Discovery: Candidate titles are embedded, clustered via k-means, and summarized via sem_agg into C = 2 group titles!',
          run: (p, f, dur, tl) => {
            const t0 = stepStart(tl, dur);
            tl.set(p.refState, { stepIdx: 4, llmMode: 'agg', step3TraceAlpha: 0 }, t0)
              .set(p.candSlots, { clustered: 1 }, t0)
              .to(p.refState, { centersAlpha: 255, step4FootAlpha: 255, duration: dur * 0.65, ease: 'power2.out' }, t0 + dur * 0.15);
          }
        },
        {
          caption: 'Step 5/5 — Stage 2 Classical GROUP BY Classification: Oracle LLM M(t_i, (l, mu_1, mu_2)) classifies every row into its final group bucket!',
          run: (p, f, dur, tl) => {
            const t0 = stepStart(tl, dur);
            tl.set(p.refState, { stepIdx: 5, llmMode: 'classify', candViewAlpha: 0, step4FootAlpha: 0 }, t0)
              .set(p.rows, { state: 'grouped' }, t0)
              .to(p.refState, { bucketViewAlpha: 255, step5FootAlpha: 255, duration: dur * 0.5, ease: 'power2.out' }, t0)
              .to(p.refState, { bucketCardsAlpha: 255, duration: dur * 0.65, ease: 'power2.out' }, t0 + dur * 0.2);
          }
        }
      ],
      480
    );
  }

  /* ==========================================================================
     SIM 2 — Concrete Semantic Group-by: Embeddings, Euclidean k-means (Use #1)
     & Cosine Similarity Threshold Cascade (Use #2) (Sections 2.4 & 3.3)
     ========================================================================== */
  function initGroupByCascadeSim() {
    const centers = [
      {
        id: 'mu_1',
        shortTitle: 'mu_1: AI Security',
        fullTitle: 'Advancements in AI Security & Malware',
        cx: 548,
        cy: 196,
        colKey: 'blue'
      },
      {
        id: 'mu_2',
        shortTitle: 'mu_2: Robotics & Nav',
        fullTitle: 'Autonomous Robotics & SLAM Navigation',
        cx: 836,
        cy: 272,
        colKey: 'emerald'
      }
    ];

    // 7 concrete paper rows with real candidate labels t'_i, vectors, sims & non-overlapping 2D coords
    const concreteDocs = [
      {
        id: 't_1',
        cand: '"Malware detection"',
        vec: '[0.88, 0.14..]',
        sim: '0.94',
        g: 0,
        fast: true,
        sampled: true,
        tx: 548,
        ty: 148,
        lblAlign: 'CENTER',
        lblDy: -11
      },
      {
        id: 't_2',
        cand: '"Network intrusion"',
        vec: '[0.82, 0.21..]',
        sim: '0.91',
        g: 0,
        fast: true,
        sampled: false,
        tx: 504,
        ty: 234,
        lblAlign: 'RIGHT',
        lblDx: 8,
        lblDy: 12
      },
      {
        id: 't_3',
        cand: '"Zero-day exploit"',
        vec: '[0.85, 0.09..]',
        sim: '0.89',
        g: 0,
        fast: true,
        sampled: false,
        tx: 592,
        ty: 234,
        lblAlign: 'LEFT',
        lblDx: -8,
        lblDy: 12
      },
      {
        id: 't_4',
        cand: '"Secure drone nav"',
        vec: '[0.51, 0.54..]',
        sim: '0.68',
        g: 0, // Oracle resolves halfway paper!
        fast: false,
        sampled: true,
        tx: 698,
        ty: 152,
        lblAlign: 'CENTER',
        lblDy: -12
      },
      {
        id: 't_5',
        cand: '"Robot navigation"',
        vec: '[0.12, 0.91..]',
        sim: '0.95',
        g: 1,
        fast: true,
        sampled: true,
        tx: 836,
        ty: 224,
        lblAlign: 'CENTER',
        lblDy: -11
      },
      {
        id: 't_6',
        cand: '"LiDAR SLAM map"',
        vec: '[0.18, 0.86..]',
        sim: '0.90',
        g: 1,
        fast: true,
        sampled: false,
        tx: 794,
        ty: 312,
        lblAlign: 'RIGHT',
        lblDx: 8,
        lblDy: 12
      },
      {
        id: 't_7',
        cand: '"Bipedal control"',
        vec: '[0.09, 0.89..]',
        sim: '0.92',
        g: 1,
        fast: true,
        sampled: false,
        tx: 878,
        ty: 312,
        lblAlign: 'LEFT',
        lblDx: -8,
        lblDy: 12
      }
    ];

    return makeSteppedSim(
      'sim-groupby-cascade',
      (p, factory) => {
        // Layout 2 main columns dynamically via layoutRow (zero magic X!)
        p.gbCols = [
          { id: 'TBL', w: 360, h: 336, x: 0, y: 0 },
          { id: 'VEC', w: 572, h: 336, x: 0, y: 0 }
        ];
        factory.layoutRow(p.gbCols, 24, 48, 20);

        const [colTbl] = p.gbCols;

        p.centers = centers.map((c) => ({
          ...c,
          alpha: 0,
          euclidAlpha: 0,
          tauAlpha: 0,
          tauR: 54
        }));

        p.docs = concreteDocs.map((d, idx) => {
          const rowY = 102 + idx * 39;
          return {
            ...d,
            idx,
            rowX: colTbl.x + 12,
            rowY,
            rowW: colTbl.w - 24,
            rowH: 33,
            // Start dot inside table right edge, then fly into 2D vector space on Slide 2!
            x: colTbl.x + colTbl.w - 30,
            y: rowY + 16.5,
            dotAlpha: 0,
            sampleRing: 0,
            rowState: 'cand', // 'cand' | 'vec' | 'sim' | 'proxy' | 'oracle'
            dotMode: 'vec'    // 'vec' | 'clustered' | 'proxy' | 'oracle'
          };
        });

        p.gbState = {
          subStep: 1,
          idlePlotAlpha: 255,
          oracleSplitAlpha: 0,
          proxyCount: 0,
          oracleCount: 0
        };
      },
      (p, factory, pal) => {
        const [colTbl, colVec] = p.gbCols;
        const dark = isDarkScheme();

        p.noStroke();
        p.textFont('JetBrains Mono');
        p.textAlign(p.LEFT, p.CENTER);
        p.textSize(12.2);
        p.fill(pal.ink[0], pal.ink[1], pal.ink[2]);
        p.text('sem_group_by(C = 2, tau = 0.82) — Vector Embeddings Used Twice: Discovery & Cascade', 24, 22);

        // =====================================================================
        // LEFT COLUMN: CONCRETE CANDIDATE LABELS, VECTORS & SIMILARITY SCORES
        // =====================================================================
        p.rectMode(p.CORNER);
        p.stroke(pal.panelBorder[0], pal.panelBorder[1], pal.panelBorder[2]);
        p.strokeWeight(1.3);
        p.fill(pal.panelBg[0], pal.panelBg[1], pal.panelBg[2]);
        p.rect(colTbl.x, colTbl.y, colTbl.w, colTbl.h, 12);

        p.noStroke();
        p.fill(pal.violet[0], pal.violet[1], pal.violet[2]);
        p.textAlign(p.LEFT, p.CENTER);
        p.textSize(10.5);
        p.text('1) CANDIDATE LABELS t\'_i (TABLE T)', colTbl.x + 14, colTbl.y + 20);
        p.fill(pal.muted[0], pal.muted[1], pal.muted[2]);
        p.textSize(9.1);
        p.text('Model: E5 / text-embedding-3-small -> R^768', colTbl.x + 14, colTbl.y + 37);

        p.docs.forEach((d) => {
          const cCol = pal[centers[d.g].colKey];
          let sCol = pal.panelBorder;
          let fCol = pal.canvasBg;
          let rightTxt = 'LLM t\'_i';
          let rightCol = pal.violet;

          if (d.rowState === 'vec') {
            rightTxt = d.vec;
            rightCol = pal.blue;
          } else if (d.rowState === 'sim') {
            rightTxt = `sim = ${d.sim}`;
            rightCol = d.fast ? pal.emerald : pal.amber;
          } else if (d.rowState === 'proxy') {
            sCol = cCol;
            fCol = d.g === 0
              ? (dark ? [16, 38, 68] : [239, 246, 255])
              : (dark ? [16, 52, 42] : [236, 253, 245]);
            rightTxt = `${d.sim} -> Proxy`;
            rightCol = cCol;
          } else if (d.rowState === 'oracle') {
            sCol = pal.amber;
            fCol = dark ? [62, 38, 12] : [254, 243, 199];
            rightTxt = `${d.sim} -> Oracle`;
            rightCol = pal.amber;
          }

          p.stroke(sCol[0], sCol[1], sCol[2]);
          p.strokeWeight(d.rowState === 'proxy' || d.rowState === 'oracle' ? 1.7 : 1.1);
          p.fill(fCol[0], fCol[1], fCol[2]);
          p.rect(d.rowX, d.rowY, d.rowW, d.rowH, 7);

          p.noStroke();
          p.textAlign(p.LEFT, p.CENTER);
          p.textSize(9.5);
          p.fill(pal.ink[0], pal.ink[1], pal.ink[2]);
          p.text(`${d.idx + 1}. ${d.cand}`, d.rowX + 9, d.rowY + d.rowH / 2);

          p.textAlign(p.RIGHT, p.CENTER);
          p.textSize(8.9);
          p.fill(rightCol[0], rightCol[1], rightCol[2]);
          p.text(rightTxt, d.rowX + d.rowW - 9, d.rowY + d.rowH / 2);
        });

        // =====================================================================
        // RIGHT COLUMN: 2D EMBEDDING SPACE (EUCLIDEAN K-MEANS + COSINE TAU)
        // =====================================================================
        p.stroke(pal.panelBorder[0], pal.panelBorder[1], pal.panelBorder[2]);
        p.strokeWeight(1.3);
        p.fill(pal.panelBg[0], pal.panelBg[1], pal.panelBg[2]);
        p.rect(colVec.x, colVec.y, colVec.w, colVec.h, 12);

        p.noStroke();
        p.fill(pal.blue[0], pal.blue[1], pal.blue[2]);
        p.textAlign(p.LEFT, p.CENTER);
        p.textSize(10.5);
        p.text('2) EMBEDDING VECTOR SPACE (SUB-MILLISECOND MATH)', colVec.x + 16, colVec.y + 20);

        const stepSubtitles = {
          1: 'Step 1: LLM generates short candidate topic labels t\'_i per row',
          2: 'Step 2: Embedding model maps each label string into vector v_i in R^768',
          3: 'Use #1 (Stage 1): Euclidean ||u - v||_2 k-means + sem_agg group titles',
          4: 'Calibration: Uniform sample (red rings) learns Cosine cutoff tau = 0.82',
          5: 'Use #2 (Stage 2): Cosine sim(t\'_i, mu_j) > 0.82 -> 0-LLM Fast Proxy!',
          6: 'Halfway Boundary (sim = 0.68 <= 0.82) -> Only row #4 calls Oracle LLM!'
        };
        p.fill(pal.muted[0], pal.muted[1], pal.muted[2]);
        p.textSize(9.1);
        p.text(stepSubtitles[p.gbState.subStep] || '', colVec.x + 16, colVec.y + 37);

        // Subtle Coordinate Grid Axes inside colVec
        p.stroke(pal.grid[0], pal.grid[1], pal.grid[2]);
        p.strokeWeight(1);
        p.line(colVec.x + 22, colVec.y + colVec.h - 20, colVec.x + colVec.w - 22, colVec.y + colVec.h - 20);
        p.line(colVec.x + 22, colVec.y + 56, colVec.x + 22, colVec.y + colVec.h - 20);

        if (p.gbState.idlePlotAlpha > 0) {
          p.push();
          p.stroke(pal.panelBorder[0], pal.panelBorder[1], pal.panelBorder[2], p.gbState.idlePlotAlpha);
          p.strokeWeight(1.2);
          p.drawingContext.setLineDash([5, 5]);
          p.noFill();
          p.rect(colVec.x + 110, 182, colVec.w - 220, 78, 10);
          p.drawingContext.setLineDash([]);
          p.noStroke();
          p.fill(pal.muted[0], pal.muted[1], pal.muted[2], p.gbState.idlePlotAlpha);
          p.textAlign(p.CENTER, p.CENTER);
          p.textSize(10);
          p.text('768-D Vector Space (projected to 2D)', colVec.x + colVec.w / 2, 210);
          p.textSize(9.1);
          p.text('Click Next to embed candidate labels into vectors', colVec.x + colVec.w / 2, 234);
          p.pop();
        }

        // Draw Cosine Similarity Threshold Circles & Synthesized Center Pills
        p.centers.forEach((c) => {
          const col = pal[c.colKey];
          if (c.tauAlpha > 0) {
            p.push();
            p.fill(col[0], col[1], col[2], c.tauAlpha * 0.11);
            p.stroke(col[0], col[1], col[2], c.tauAlpha * 0.8);
            p.strokeWeight(1.5);
            p.drawingContext.setLineDash([5, 5]);
            p.circle(c.cx, c.cy, c.tauR * 2);
            p.drawingContext.setLineDash([]);

            p.noStroke();
            p.fill(col[0], col[1], col[2], c.tauAlpha);
            p.textSize(9.2);
            p.textAlign(p.CENTER, p.BOTTOM);
            p.text(`sim(t'_i, ${c.id}) > 0.82`, c.cx, c.cy - c.tauR - 4);
            p.pop();
          }

          if (c.alpha > 0) {
            p.push();
            p.rectMode(p.CENTER);
            p.fill(col[0], col[1], col[2], c.alpha);
            p.noStroke();
            p.rect(c.cx, c.cy, 166, 24, 12);
            p.fill(255, 255, 255, c.alpha);
            p.textAlign(p.CENTER, p.CENTER);
            p.textSize(9.4);
            p.text(c.shortTitle, c.cx, c.cy);
            p.pop();
          }
        });

        // Ambiguous Boundary Lines from "Secure drone nav" to BOTH Centers on Slide 6
        if (p.gbState.oracleSplitAlpha > 0) {
          const bDoc = p.docs[3];
          p.push();
          p.stroke(pal.amber[0], pal.amber[1], pal.amber[2], p.gbState.oracleSplitAlpha);
          p.strokeWeight(1.8);
          p.drawingContext.setLineDash([4, 4]);
          p.line(bDoc.x, bDoc.y, centers[0].cx, centers[0].cy);
          p.line(bDoc.x, bDoc.y, centers[1].cx, centers[1].cy);
          p.drawingContext.setLineDash([]);
          p.pop();
        }

        // Draw Embedded Vector Points & Concrete Text Labels
        p.docs.forEach((d) => {
          if (d.dotAlpha <= 0) return;
          p.push();
          const cCol = pal[centers[d.g].colKey];
          let dotCol = pal.violet;
          if (d.dotMode === 'clustered' || d.dotMode === 'proxy') dotCol = cCol;
          else if (d.dotMode === 'oracle') dotCol = pal.amber;

          // Euclidean k-means spoke (Slide 3) or Fast Proxy spoke (Slides 5-6)
          if (d.fast && (d.dotMode === 'clustered' || d.dotMode === 'proxy')) {
            p.stroke(cCol[0], cCol[1], cCol[2], d.dotAlpha * 0.45);
            p.strokeWeight(1.3);
            p.line(d.x, d.y, centers[d.g].cx, centers[d.g].cy);
          }

          // Uniform Sample Ring (Slide 4)
          if (d.sampleRing > 0) {
            p.noFill();
            p.stroke(pal.coral[0], pal.coral[1], pal.coral[2], d.sampleRing);
            p.strokeWeight(2);
            p.circle(d.x, d.y, 21);
          }

          p.noStroke();
          p.fill(dotCol[0], dotCol[1], dotCol[2], d.dotAlpha);
          p.circle(d.x, d.y, 11);

          // Concrete Semantic Label (never generic t_i!)
          const shortCand = d.cand.replace(/"/g, '');
          p.fill(
            d.dotMode === 'oracle' ? pal.amber[0] : pal.ink[0],
            d.dotMode === 'oracle' ? pal.amber[1] : pal.ink[1],
            d.dotMode === 'oracle' ? pal.amber[2] : pal.ink[2],
            d.dotAlpha
          );
          p.textSize(8.9);
          const hAlign =
            d.lblAlign === 'LEFT' ? p.LEFT : (d.lblAlign === 'RIGHT' ? p.RIGHT : p.CENTER);
          const vAlign = d.lblDy < 0 ? p.BOTTOM : p.TOP;
          p.textAlign(hAlign, vAlign);
          p.text(shortCand, d.x + (d.lblDx || 0), d.y + d.lblDy);

          // Extra explicit callout under "Secure drone nav" when boundary check runs
          if (!d.fast && p.gbState.subStep >= 4) {
            p.textAlign(p.CENTER, p.TOP);
            p.textSize(8.6);
            p.fill(pal.amber[0], pal.amber[1], pal.amber[2], d.dotAlpha);
            p.text(
              p.gbState.subStep >= 6 ? 'Oracle M(t_4, mu_1..2)!' : 'halfway: sim = 0.68',
              d.x,
              d.y + 9
            );
          }
          p.pop();
        });

        // =====================================================================
        // BOTTOM SUMMARY SCOREBOARD (y = 394..430)
        // =====================================================================
        p.push();
        p.rectMode(p.CORNER);
        p.fill(pal.panelBg[0], pal.panelBg[1], pal.panelBg[2]);
        p.stroke(pal.panelBorder[0], pal.panelBorder[1], pal.panelBorder[2]);
        p.strokeWeight(1.1);
        p.rect(24, 394, p.width - 48, 36, 8);

        p.noStroke();
        p.textAlign(p.LEFT, p.CENTER);
        p.textSize(10.2);
        p.fill(pal.emerald[0], pal.emerald[1], pal.emerald[2]);
        p.text(
          `Fast Vector Proxy (sim > 0.82): ${Math.round(p.gbState.proxyCount)} / 7 (0 LLM)`,
          40,
          412
        );
        p.fill(pal.amber[0], pal.amber[1], pal.amber[2]);
        p.text(
          `Oracle LLM Fallback (sim <= 0.82): ${Math.round(p.gbState.oracleCount)} / 7`,
          425,
          412
        );
        p.fill(pal.violet[0], pal.violet[1], pal.violet[2]);
        p.text('P[Acc >= gamma] >= 1 - delta', 775, 412);
        p.pop();
      },
      [
        {
          caption: 'Step 1/6 — Stage 1a (Candidate Labels): For each paper, LLM generates a concise topic string t\'_i (e.g., "Malware detection", "Robot navigation").',
          run: () => {}
        },
        {
          caption: 'Step 2/6 — Text to Vector (Embedding): Model E5 / text-embedding-3-small maps each label into a 768-D vector v_i in sub-milliseconds.',
          run: (p, f, dur, tl) => {
            const t0 = stepStart(tl, dur);
            const stg = dur > 0 ? 0.05 : 0;
            tl.set(p.gbState, { subStep: 2, idlePlotAlpha: 0 }, t0)
              .set(p.docs, { rowState: 'vec', dotAlpha: 255 }, t0);
            p.docs.forEach((d, idx) => {
              tl.to(d, { x: d.tx, y: d.ty, duration: dur * 0.85, ease: 'power2.inOut' }, t0 + idx * stg);
            });
          }
        },
        {
          caption: 'Step 3/6 — Vector Distance Use #1 (Discovery): Euclidean ||u - v||_2 k-means clusters vectors; nearest labels feed sem_agg to name mu_1 & mu_2!',
          run: (p, f, dur, tl) => {
            const t0 = stepStart(tl, dur);
            const fastDocs = p.docs.filter((d) => d.fast);
            tl.set(p.gbState, { subStep: 3 }, t0)
              .set(fastDocs, { dotMode: 'clustered' }, t0)
              .to(p.centers, { alpha: 255, duration: dur * 0.7, stagger: dur > 0 ? 0.1 : 0, ease: 'power2.out' }, t0);
          }
        },
        {
          caption: 'Step 4/6 — Threshold Calibration: Reuse Stage 1 vectors! Uniform sample (red rings) calibrates Cosine similarity threshold tau = 0.82.',
          run: (p, f, dur, tl) => {
            const t0 = stepStart(tl, dur);
            const sampledDocs = p.docs.filter((d) => d.sampled);
            tl.set(p.gbState, { subStep: 4 }, t0)
              .set(p.docs, { rowState: 'sim' }, t0)
              .to(sampledDocs, { sampleRing: 255, duration: dur * 0.5 }, t0)
              .to(p.centers, { tauAlpha: 255, tauR: 76, duration: dur * 0.8, ease: 'power2.out' }, t0 + dur * 0.15);
          }
        },
        {
          caption: 'Step 5/6 — Vector Distance Use #2 (Fast Proxy): 6/7 rows have Cosine sim(t\'_i, mu_j) > 0.82 -> assigned immediately at ZERO LLM cost!',
          run: (p, f, dur, tl) => {
            const t0 = stepStart(tl, dur);
            const fastDocs = p.docs.filter((d) => d.fast);
            tl.set(p.gbState, { subStep: 5 }, t0)
              .set(p.docs, { sampleRing: 0 }, t0)
              .set(fastDocs, { rowState: 'proxy', dotMode: 'proxy' }, t0)
              .to(p.gbState, { proxyCount: 6, duration: dur * 0.7, ease: 'power2.out' }, t0);
          }
        },
        {
          caption: 'Step 6/6 — Boundary Disambiguation: "Secure drone nav" sits halfway (sim = 0.68 <= 0.82), so ONLY this 1 row invokes the expensive Oracle LLM!',
          run: (p, f, dur, tl) => {
            const t0 = stepStart(tl, dur);
            const bDoc = p.docs[3];
            tl.set(p.gbState, { subStep: 6 }, t0)
              .set(bDoc, { rowState: 'oracle', dotMode: 'oracle' }, t0)
              .to(p.gbState, { oracleSplitAlpha: 255, oracleCount: 1, duration: dur * 0.7, ease: 'power2.out' }, t0);
          }
        }
      ],
      490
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
    // Explicit label offsets prevent right-border clipping and neighbor label overlap
    const paretoPts = [
      { label: 'Proxy Only (gamma=0)', et: 5, acc: 0.55, kind: 'proxy', alignX: 'left', dx: 9, dy: 2 },
      { label: 'gamma=0.75', et: 19, acc: 0.78, kind: 'lotus', alignX: 'left', dx: 8, dy: 12 },
      { label: 'gamma=0.85', et: 34, acc: 0.86, kind: 'lotus', alignX: 'right', dx: -8, dy: -6 },
      { label: 'gamma=0.90', et: 48, acc: 0.91, kind: 'lotus', alignX: 'left', dx: 8, dy: 13 },
      { label: 'Oracle Ref (gamma=1)', et: 84, acc: 0.93, kind: 'oracle', alignX: 'right', dx: -6, dy: -9 }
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
          p.textAlign(pt.alignX === 'right' ? p.RIGHT : p.LEFT, p.CENTER);
          p.text(pt.label, c.x + pt.dx, c.y + pt.dy);
        });
      },
      [
        {
          caption: 'Step 1/3 — Top-k Scaling (Left): Quadratic O(N^2) needs 19,900 LLM calls. Quick-select & Heap cut calls by >40x.',
          run: (p, f, dur, tl) => {
            const t0 = stepStart(tl, dur);
            const stg = dur > 0 ? 0.1 : 0;
            tl.to(p.bars, { prog: 1, duration: dur, stagger: stg, ease: 'power2.out' }, t0);
          }
        },
        {
          caption: 'Step 2/3 — Why Quick-select beats Heap: Heap updates are sequential (59.4s), while Quick-select batches each round in vLLM (49.4s -> 44.5s)!',
          run: (p, f, dur, tl) => {
            const t0 = stepStart(tl, dur);
            const stg = dur > 0 ? 0.15 : 0;
            tl.to([p.pareto[0], p.pareto[4]], { alpha: 255, duration: dur, stagger: stg }, t0);
          }
        },
        {
          caption: 'Step 3/3 — Declarative Pareto Interpolation (Right): Varying gamma in sem_group_by smoothly bridges 17.4x faster Proxy and Oracle!',
          run: (p, f, dur, tl) => {
            const t0 = stepStart(tl, dur);
            const stg = dur > 0 ? 0.12 : 0;
            tl.to([p.pareto[1], p.pareto[2], p.pareto[3]], { alpha: 255, duration: dur, stagger: stg, ease: 'power2.out' }, t0);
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
    const s0 = initRdbmsVsLotusSim();
    const sRef = initTopKRefSim();
    const s1 = initTopKPivotSim();
    const sGbRef = initGroupByRefSim();
    const s2 = initGroupByCascadeSim();
    const s3 = initTradeoffSim();

    window.LOTUS_SIMS = {
      intro: s0,
      topkRef: sRef,
      topk: s1,
      groupbyRef: sGbRef,
      groupby: s2,
      tradeoff: s3
    };

    // Defer slightly so <site-navbar> customElement connectedCallback finishes first
    requestAnimationFrame(() => {
      initThemeToggle();
    });
    initProjectorMermaid();
  });
})();
