// Visa Odds: wage-level inference and H-1B weighted-selection model.
// Pure functions, no DOM. Works in the browser (window.VisaModel) and in Node (module.exports).
(function (root) {
  "use strict";

  const WEIGHTS = [1, 2, 3, 4]; // Level I..IV entries in the pool (8 CFR 214.2(h)(8)(iii)(A)(4)(ii))

  // Scenario presets. Every number is documented in docs/RULES.md.
  const SCENARIOS = {
    pool: {
      fy2026: { n: 339000, sel: 120141 },   // USCIS: ~339k unique beneficiaries, 120,141 selected (FY2026)
      smaller: { n: 250000, sel: 120141 },  // ASSUMPTION: deterrence from $100k payment + weighting
      dhs: { n: 320711, sel: 95131 },       // DHS 5-yr average; selections implied by its 15.29% L-I projection
    },
    mix: {
      // DERIVED: calibrated (fixed-point) so this model, with the FY2026 pool, reproduces the FY2027
      // selection shares in Proclamation 11069 (I 17.8%, II 35.9%, III+IV 46.3%); III:IV registrants 12:5 as in DHS.
      fy2027: [0.319, 0.359, 0.227, 0.095],
      dhs: [0.28, 0.55, 0.12, 0.05],        // DHS final rule Table 12 (cap petition receipts by level)
    },
    mastersShare: { fy2027: 0.661, fy2026: 0.451 }, // Proclamation 11069
  };

  // Wage level from the four OEWS thresholds [L1, L2, L3, L4] (annual $).
  // Returns 0 (below Level I), 1..4.
  function wageLevel(wage, th) {
    let lv = 0;
    for (let i = 0; i < 4; i++) if (wage >= th[i]) lv = i + 1;
    return lv;
  }

  // DOL NPRM (91 FR 15454) proposes moving the levels from ~17/34/50/67th to 34/52/70/88th percentiles.
  // We only have the four current thresholds, so we place them at percentiles 17/34/50/67 and
  // interpolate linearly (extrapolating past 67 with the 50-67 slope). Rough by design.
  function proposedThresholds(th) {
    const pts = [[17, th[0]], [34, th[1]], [50, th[2]], [67, th[3]]];
    const at = (p) => {
      let a = pts[0], b = pts[1];
      for (let i = 0; i < 3; i++) { if (p >= pts[i][0]) { a = pts[i]; b = pts[i + 1]; } }
      return a[1] + (p - a[0]) * (b[1] - a[1]) / (b[0] - a[0]);
    };
    return [34, 52, 70, 88].map((p) => Math.round(at(p)));
  }

  // Successive weighted sampling without replacement: for large pools, a unit with weight w is
  // selected with probability 1 - exp(-w * t), where t solves  sum_i n_i (1 - exp(-w_i t)) = S.
  function solveT(counts, S) {
    const total = counts.reduce((a, b) => a + b, 0);
    if (S >= total) return Infinity;
    let lo = 0, hi = 1;
    const f = (t) => counts.reduce((acc, n, i) => acc + n * (1 - Math.exp(-WEIGHTS[i] * t)), 0);
    while (f(hi) < S) hi *= 2;
    for (let k = 0; k < 100; k++) { const m = (lo + hi) / 2; if (f(m) < S) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }
  const pSel = (t, lv) => (t === Infinity ? 1 : 1 - Math.exp(-WEIGHTS[lv] * t));

  // Two-step selection (regular cap from everyone, then master's cap from unselected U.S.-master's holders).
  // opts: { n, sel, mix[4], masters, regShare, weighted }
  function odds(opts) {
    const { n, sel, mix, masters } = opts;
    const regShare = opts.regShare ?? 65 / 85;
    const w = opts.weighted === false ? [1, 1, 1, 1] : WEIGHTS;
    const S1 = sel * regShare, S2 = sel - S1;
    const counts = mix.map((f) => n * f);
    const t1 = solveTw(counts, S1, w);
    const p1 = w.map((wi) => (t1 === Infinity ? 1 : 1 - Math.exp(-wi * t1)));
    const mCounts = counts.map((c, i) => c * masters * (1 - p1[i]));
    const t2 = solveTw(mCounts, S2, w);
    const p2 = w.map((wi) => (t2 === Infinity ? 1 : 1 - Math.exp(-wi * t2)));
    const noMasters = p1.slice();
    const withMasters = p1.map((p, i) => p + (1 - p) * p2[i]);
    return { p1, p2, noMasters, withMasters, S1, S2, t1, t2,
             overall: counts.reduce((a, c, i) => a + c * ((1 - masters) * noMasters[i] + masters * withMasters[i]), 0) / n };
  }
  function solveTw(counts, S, w) {
    const total = counts.reduce((a, b) => a + b, 0);
    if (S >= total) return Infinity;
    const f = (t) => counts.reduce((acc, c, i) => acc + c * (1 - Math.exp(-w[i] * t)), 0);
    let lo = 0, hi = 1e-6;
    while (f(hi) < S) hi *= 2;
    for (let k = 0; k < 200; k++) { const m = (lo + hi) / 2; if (f(m) < S) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }

  // Linear "simple weighted probability" as DHS computed it (p_i = S * w_i / sum n_j w_j), single step.
  function dhsLinear(n, sel, mix) {
    const W = mix.reduce((a, f, i) => a + n * f * WEIGHTS[i], 0);
    return WEIGHTS.map((w) => Math.min(1, (sel * w) / W));
  }

  // Monte Carlo: exact weighted sampling without replacement via exponential keys (key = E / w,
  // take the S smallest). Scaled pool (scale < 1) keeps it fast; ratios are preserved.
  function monteCarlo(opts, runs = 40, scale = 0.25, rng = Math.random) {
    const n = Math.round(opts.n * scale), sel = opts.sel * scale;
    const regShare = opts.regShare ?? 65 / 85;
    const S1 = Math.round(sel * regShare), S2 = Math.round(sel - S1);
    const lvl = new Uint8Array(n), mas = new Uint8Array(n);
    let k = 0;
    opts.mix.forEach((f, i) => { const c = Math.round(n * f); for (let j = 0; j < c && k < n; j++) lvl[k++] = i; });
    for (; k < n; k++) lvl[k] = 1;
    for (let j = 0; j < n; j++) mas[j] = rng() < opts.masters ? 1 : 0;
    const hits = { no: [0, 0, 0, 0], yes: [0, 0, 0, 0] }, tot = { no: [0, 0, 0, 0], yes: [0, 0, 0, 0] };
    const keys = new Float64Array(n), idx = new Uint32Array(n);
    for (let r = 0; r < runs; r++) {
      for (let j = 0; j < n; j++) { keys[j] = -Math.log(1 - rng()) / WEIGHTS[lvl[j]]; idx[j] = j; }
      const order = Array.from(idx).sort((a, b) => keys[a] - keys[b]);
      const chosen = new Uint8Array(n);
      for (let j = 0; j < S1; j++) chosen[order[j]] = 1;
      // step 2: among unselected master's holders, fresh keys
      const rest = [];
      for (let j = 0; j < n; j++) if (!chosen[j] && mas[j]) { keys[j] = -Math.log(1 - rng()) / WEIGHTS[lvl[j]]; rest.push(j); }
      rest.sort((a, b) => keys[a] - keys[b]);
      for (let j = 0; j < Math.min(S2, rest.length); j++) chosen[rest[j]] = 1;
      for (let j = 0; j < n; j++) { const g = mas[j] ? "yes" : "no"; tot[g][lvl[j]]++; hits[g][lvl[j]] += chosen[j]; }
    }
    return { noMasters: hits.no.map((h, i) => h / Math.max(1, tot.no[i])),
             withMasters: hits.yes.map((h, i) => h / Math.max(1, tot.yes[i])), runs, n };
  }

  const api = { WEIGHTS, SCENARIOS, wageLevel, proposedThresholds, odds, dhsLinear, monteCarlo, solveT, pSel };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.VisaModel = api;
})(typeof window !== "undefined" ? window : globalThis);
