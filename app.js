/* Visa Odds UI. Data: web/data/*.json (built by scripts/build_data.py). Model: model.js */
(function () {
  "use strict";
  const M = window.VisaModel;
  const $ = (id) => document.getElementById(id);
  const ROMAN = ["<I", "I", "II", "III", "IV"];
  const fmt$ = (x) => (x == null || isNaN(x) ? "–" : "$" + Math.round(x).toLocaleString("en-US"));
  const fmtK = (x) => (x == null ? "–" : "$" + Math.round(x / 1000) + "k");
  const pct = (x, d = 0) => (x * 100).toFixed(d) + "%";
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const T = {
    en: {
      tagline: "H-1B odds, by the numbers",
      h1: "Will an employer sponsor you, and what are your lottery odds?",
      lede: "Enter a role, a city and an offer. We place the wage on the official DOL wage-level ladder, estimate your H-1B selection odds under the weighted lottery in effect since FY2027, and list employers that filed for this role in this city in FY2026.",
      role: "Job title or occupation", city: "Metro area (worksite)", wage: "Annual offer wage (USD)",
      wageHint: "Base salary as it would appear on the LCA.",
      masters: "I will hold a U.S. master's degree or higher (eligible for the 20,000 master's cap)",
      try: "Try:", scenarios: "Scenario settings (unconfirmed inputs, so they are switchable)",
      poolL: "Registrant pool", pool_fy2026: "FY2026 actual: ~339k people, 120,141 selected", pool_smaller: "Smaller pool (assumption): 250k people, 120,141 selected", pool_dhs: "DHS rule baseline: 320,711 people, ~95k selected",
      mixL: "Wage-level mix of registrants", mix_fy2027: "Calibrated to FY2027 selections (I 32 / II 36 / III 23 / IV 10%)", mix_dhs: "DHS rule estimate (I 28 / II 55 / III 12 / IV 5%)",
      ruleL: "Wage-level rule", rule_current: "Current DOL levels (in effect)", rule_proposed: "DOL proposed levels (NPRM, not final)",
      levelT: "Your wage level", oddsT: "Estimated chance of selection, one lottery",
      marketT: "Sponsorship market for this role and city (FY2026 certified H-1B LCAs)",
      empT: "Top sponsoring employers", national: "Show nationwide",
      empNote: "LCAs are filings, not hires: one LCA can cover several workers, and employers file LCAs for transfers and extensions as well as new hires. “New” counts LCAs marked new employment. The USCIS column is FY2023 new-employment approvals from the Employer Data Hub; the FY2023 bulk file looks incomplete, so treat it as a rough signal only.",
      assumT: "Assumptions behind these numbers",
      legalT: "Not legal advice.",
      legal: "This is a student data prototype. It estimates probabilities from public data and stated assumptions, and it can be wrong. Rules change often, and some are in litigation. Consult an immigration attorney or your school's international student office before you make decisions.",
      sources: "Sources: DOL OFLC LCA Disclosure Data FY2026 (Q1–Q4); OFLC prevailing wage data, wage year Jul 2026–Jun 2027; USCIS H-1B Employer Data Hub (FY2023); 90 FR 60864 (weighted selection); Proclamation 11069 (91 FR 60497); DOL NPRM 91 FR 15454; DHS NPRM 91 FR 54817. Details: docs/RULES.md.",
      lvNames: ["Below Level I", "Level I · entry", "Level II · qualified", "Level III · experienced", "Level IV · fully competent"],
      levelTxt: (lv, area, soc) => `for <b>${esc(soc)}</b> in ${esc(area)}`,
      below: "Below the Level I prevailing wage. An LCA under the OEWS wage table generally cannot be certified at this wage, so the employer would need a higher salary or another legitimate wage source. In the lottery, this counts as Level I.",
      next: (lv, w) => `Reaching <b>Level ${ROMAN[lv]}</b> takes <b>${fmt$(w)}</b>.`,
      top: "This is already the top level.",
      noWage: "DOL has no leveled wage for this role and area (for example a “high wage” occupation). We can't infer a level.",
      oddsSub: (m) => (m ? "with U.S. master's (two draws)" : "regular cap only (one draw)"),
      lvRow: (i) => `Level ${ROMAN[i + 1]}`,
      oldL: (p) => `For comparison: under the old unweighted lottery, the same pool would give everyone about ${pct(p)}.`,
      mcBtn: "Check with a Monte Carlo simulation", mcRun: "Simulating…",
      mcOut: (p, r, n) => `Monte Carlo: ${pct(p, 1)} (${r} lotteries, pool scaled to ${n.toLocaleString()} people).`,
      st_n: "certified LCAs", st_emp: "distinct employers", st_med: "median offered wage", st_pct: "your offer is higher than",
      st_pctv: (p) => `${pct(p)} of LCAs`,
      mixLbl: "Prevailing-wage level mix on these LCAs (I → IV):",
      th: ["Employer", "LCAs", "Median wage", "Level mix I→IV", "New", "USCIS FY23 new approvals"],
      ce: "likely cap-exempt: no lottery", dep: "H-1B dependent",
      noArea: "Too few LCAs in this metro for this role, so the table shows nationwide employers.",
      empty: "Pick a job title, a metro area and a wage to see results.",
      socHint: (soc, title, share) => `→ SOC ${soc} ${title}${share ? ` (${pct(share)} of LCAs with this title)` : ""}`,
      areaHint: (n) => `${n.toLocaleString()} certified H-1B LCAs here in FY2026 (all roles)`,
      alsoAs: "Also filed as:",
      A: (s) => [
        `Weighted selection: Level IV enters the pool 4×, III 3×, II 2×, I 1× (8 CFR 214.2(h)(8)(iii)(A)(4)(ii), in effect since FY2027).`,
        `Step 1 picks the regular cap from everyone. Step 2 picks the master's cap from U.S. master's holders not picked in step 1. Selections are split 65:20 between the two steps (assumption; USCIS does not publish the split).`,
        `Pool: ${s.n.toLocaleString()} unique registrants; ${s.sel.toLocaleString()} selections in total, across all rounds (FY2026 actual is the default; FY2027 counts are not yet published).`,
        `Level mix: I ${pct(s.mix[0])} / II ${pct(s.mix[1])} / III ${pct(s.mix[2])} / IV ${pct(s.mix[3])}. U.S. master's share ${pct(s.masters, 1)} (FY2027, Proclamation 11069). We assume the master's share is the same at every level.`,
        `Probabilities use the large-pool formula for weighted draws without replacement, P = 1 − e^(−w·t). The Monte Carlo button checks it with exact draws.`,
        `Your wage level is the highest OEWS level your wage meets, for this SOC and metro, from the DOL wage year Jul 2026–Jun 2027 (All Industries table; the ACWIA table for universities is not used).`,
        s.rule === "proposed" ? `Proposed-rule mode: thresholds are rough interpolations to the 34th/52nd/70th/88th percentiles (DOL NPRM, not in effect).` : null,
        `Not modeled: cap-exempt employers (universities, affiliated nonprofits and research organizations have no lottery); multiple registrations (the lowest level counts); repeat attempts in later years; approval after selection.`,
      ].filter(Boolean),
      C: [
        `$100,000 payment (Proclamation 10973, extended to Sep 21, 2027 by Proclamation 11069): it targets beneficiaries outside the U.S. who need a visa to enter. DHS's implementing guidance was vacated by a federal court on Jun 8, 2026, and a stay was denied on Jul 24, 2026. Whether it applies to an F-1 student changing status inside the U.S. is not confirmed here. The employer pays it, and it is not in the odds.`,
        `Proposed $103,265 fee on all cap-subject petitions (DHS NPRM, Aug 2026): this is a proposal only, with no final rule as of Dec 7, 2026. If finalized, it could change which employers register at all.`,
        `The employer pays the $215 registration fee, the $780 I-129 fee ($460 for small employers) and the $600 Asylum Program Fee ($300 small, $0 nonprofit).`,
      ],
    },
    zh: {
      tagline: "用数据看 H-1B 中签率",
      h1: "雇主会不会为你办 H-1B？你的抽签概率有多大？",
      lede: "输入职位、城市和薪资：我们会对照劳工部（DOL）官方工资等级判断你的薪资属于第几级，按 FY2027 起实施的加权抽签规则估算中签概率，并列出 FY2026 在该城市为该职位申报过 LCA 的雇主。",
      role: "职位名称 / 职业", city: "工作地都会区", wage: "年薪 Offer（美元）",
      wageHint: "以 LCA 上会写的基本工资为准",
      masters: "我将持有美国硕士或以上学位（可参加 2 万名额的硕士抽签）",
      try: "示例：", scenarios: "情景设置（这些输入尚未经官方确认，所以可切换）",
      poolL: "注册人数", pool_fy2026: "FY2026 实际：约 33.9 万人，抽中 120,141", pool_smaller: "人数减少（假设）：25 万人，抽中 120,141", pool_dhs: "DHS 规则基线：320,711 人，约 9.5 万抽中",
      mixL: "注册者工资等级分布", mix_fy2027: "按 FY2027 抽中结果校准（I 32 / II 36 / III 23 / IV 10%）", mix_dhs: "DHS 规则估计（I 28 / II 55 / III 12 / IV 5%）",
      ruleL: "工资等级规则", rule_current: "现行 DOL 等级（已生效）", rule_proposed: "DOL 拟议等级（征求意见稿，未生效）",
      levelT: "你的工资等级", oddsT: "单次抽签的中签概率估计",
      marketT: "该职位在该城市的担保市场（FY2026 已认证 H-1B LCA）",
      empT: "主要担保雇主", national: "显示全美",
      empNote: "LCA 是申报而不是实际雇佣：一份 LCA 可能对应多名员工，转雇主和续签也要申报 LCA。“新雇”指标记为新雇佣的 LCA。USCIS 一列为 Employer Data Hub 中 FY2023 的新雇佣批准数；FY2023 批量文件看起来不完整，只能作粗略参考。",
      assumT: "这些数字背后的假设",
      legalT: "非法律建议。",
      legal: "本工具是学生数据原型，根据公开数据和列明的假设估算概率，结果可能有误。相关规则变化频繁，部分仍在诉讼中。做决定前请咨询移民律师或学校国际学生办公室。",
      sources: "数据来源：DOL OFLC LCA 公开数据 FY2026（Q1–Q4）；OFLC 现行工资数据（2026年7月–2027年6月）；USCIS H-1B Employer Data Hub（FY2023）；90 FR 60864（加权抽签）；第 11069 号总统公告（91 FR 60497）；DOL 拟议规则 91 FR 15454；DHS 拟议规则 91 FR 54817。详见 docs/RULES.md。",
      lvNames: ["低于一级", "一级 · 入门", "二级 · 合格", "三级 · 有经验", "四级 · 完全胜任"],
      levelTxt: (lv, area, soc) => `职业 <b>${esc(soc)}</b>，地区 ${esc(area)}`,
      below: "低于一级现行工资：按 OEWS 工资表，LCA 一般无法在这个薪资下获批，雇主需要提高薪资或使用其他合法工资来源。抽签时按一级计算。",
      next: (lv, w) => `达到 <b>${ROMAN[lv]} 级</b>需要年薪 <b>${fmt$(w)}</b>。`,
      top: "已经是最高等级。",
      noWage: "DOL 没有该职业在该地区的分级工资（例如“高工资”职业），无法判断等级。",
      oddsSub: (m) => (m ? "含美国硕士（两轮抽签）" : "仅常规名额（一轮抽签）"),
      lvRow: (i) => `${ROMAN[i + 1]} 级`,
      oldL: (p) => `对比：在旧的不加权抽签下，同样的注册人数里每个人约 ${pct(p)}。`,
      mcBtn: "用蒙特卡洛模拟验证", mcRun: "模拟中…",
      mcOut: (p, r, n) => `蒙特卡洛：${pct(p, 1)}（${r} 次抽签，注册人数按比例缩至 ${n.toLocaleString()} 人）`,
      st_n: "份已认证 LCA", st_emp: "家不同雇主", st_med: "LCA 薪资中位数", st_pct: "你的薪资高于",
      st_pctv: (p) => `${pct(p)} 的 LCA`,
      mixLbl: "这些 LCA 的现行工资等级分布（I → IV）：",
      th: ["雇主", "LCA 数", "薪资中位数", "等级分布 I→IV", "新雇", "USCIS FY23 新雇批准"],
      ce: "可能免抽签（cap-exempt）", dep: "H-1B 依赖型雇主",
      noArea: "该都会区此职位的 LCA 太少，下表显示全美雇主。",
      empty: "请选择职位、都会区并输入薪资。",
      socHint: (soc, title, share) => `→ SOC ${soc} ${title}${share ? `（该职位名称中 ${pct(share)} 的 LCA 属于此类）` : ""}`,
      areaHint: (n) => `FY2026 此地共 ${n.toLocaleString()} 份已认证 H-1B LCA（所有职业）`,
      alsoAs: "也常归类为：",
      A: (s) => [
        `加权抽签：IV 级进入抽签池 4 次、III 级 3 次、II 级 2 次、I 级 1 次（8 CFR 214.2(h)(8)(iii)(A)(4)(ii)，FY2027 起生效）。`,
        `第一轮从所有人中抽常规名额；第二轮从第一轮未中的美国硕士中抽硕士名额。抽中总数按 65:20 分给两轮（假设；USCIS 未公布实际比例）。`,
        `注册人数：${s.n.toLocaleString()} 人（去重），所有轮次共抽中 ${s.sel.toLocaleString()} 人（默认使用 FY2026 实际数据；FY2027 数据尚未公布）。`,
        `等级分布：I ${pct(s.mix[0])} / II ${pct(s.mix[1])} / III ${pct(s.mix[2])} / IV ${pct(s.mix[3])}。美国硕士占比 ${pct(s.masters, 1)}（FY2027，第 11069 号公告）。假设各等级的硕士占比相同。`,
        `概率用大样本下不放回加权抽样公式 P = 1 − e^(−w·t) 计算；可点击蒙特卡洛按钮用精确抽样验证。`,
        `工资等级取你的薪资能达到的最高 OEWS 等级，按该 SOC 和都会区，使用 DOL 2026年7月–2027年6月工资表（全行业表；不使用适用于大学的 ACWIA 表）。`,
        s.rule === "proposed" ? `拟议规则模式：各等级门槛按第 34/52/70/88 百分位粗略插值（DOL 征求意见稿，尚未生效）。` : null,
        `未纳入模型：免抽签雇主（大学、附属非营利机构和研究机构不参加抽签）；同一人的多份注册（按最低等级计）；之后年份重复抽签；抽中后的审批。`,
      ].filter(Boolean),
      C: [
        `10 万美元费用（第 10973 号公告，已由第 11069 号公告延长至 2027年9月21日）：针对身在美国境外、需要签证入境的受益人。DHS 的执行指引已于 2026年6月8日被联邦法院撤销，2026年7月24日暂缓执行的申请被驳回。F-1 学生在美国境内转身份是否适用，此处无法确认。该费用由雇主支付，未计入概率。`,
        `拟对所有抽签类申请加收 103,265 美元（DHS 2026年8月征求意见稿）：目前仅为提案，截至 2026年12月7日没有最终规则。如果最终实施，可能影响雇主是否注册。`,
        `雇主需支付 215 美元注册费、780 美元 I-129 费用（小雇主 460 美元）和 600 美元庇护项目费（小雇主 300 美元，非营利机构免收）。`,
      ],
    },
  };

  let lang = "en";
  try { lang = localStorage.getItem("vo-lang") || (navigator.language.startsWith("zh") ? "zh" : "en"); } catch (e) {}
  const t = (k) => T[lang][k];

  const PRESETS = [
    { title: "Data Analyst", area: "35620", wage: 85000 },
    { title: "Software Engineer", area: "42660", wage: 150000 },
    { title: "Economist", area: "47900", wage: 110000 },
  ];

  const state = { titles: [], titleMap: new Map(), socs: [], socMap: new Map(), areas: [], areaByName: new Map(), areaByCode: new Map(), socCache: new Map(), last: null };

  async function boot() {
    const [titles, socs, areas] = await Promise.all(["titles", "socs", "areas"].map((f) => fetch(`data/${f}.json`).then((r) => r.json())));
    state.titles = titles; titles.forEach((r) => state.titleMap.set(r[0].toLowerCase(), r));
    state.socs = socs; socs.forEach((s) => state.socMap.set(s.soc, s));
    state.areas = areas; areas.forEach((a) => { state.areaByName.set(a.name.toLowerCase(), a); state.areaByCode.set(a.code, a); });
    $("titles").innerHTML = titles.slice(0, 2500).map((r) => `<option value="${esc(r[0])}">`).join("") +
      socs.map((s) => `<option value="${esc(s.title)}">SOC ${s.soc}</option>`).join("");
    $("areas").innerHTML = areas.filter((a) => a.lca > 0).map((a) => `<option value="${esc(a.name)}">`).join("");
    ["title", "area", "wage", "masters", "pool", "mix", "rule", "scope"].forEach((id) => $(id).addEventListener("input", debounce(run, 250)));
    document.querySelectorAll("[data-p]").forEach((b) => b.addEventListener("click", () => applyPreset(PRESETS[+b.dataset.p])));
    $("lang").addEventListener("click", () => { lang = lang === "en" ? "zh" : "en"; try { localStorage.setItem("vo-lang", lang); } catch (e) {} applyLang(); run(); });
    $("mcBtn").addEventListener("click", runMC);
    $("socHint").addEventListener("click", (e) => { const a = e.target.closest("a.alt"); if (a) { e.preventDefault(); $("title").value = a.dataset.t; run(); } });
    applyLang();
    applyPreset(PRESETS[0]);
  }

  function applyPreset(p) {
    $("title").value = p.title; $("area").value = state.areaByCode.get(p.area).name; $("wage").value = p.wage; run();
  }

  function applyLang() {
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    $("lang").textContent = lang === "en" ? "中文" : "English";
    document.querySelectorAll("[data-i18n]").forEach((el) => { const v = t(el.dataset.i18n); if (typeof v === "string") el.textContent = v; });
  }

  function debounce(f, ms) { let h; return () => { clearTimeout(h); h = setTimeout(f, ms); }; }

  function resolveSoc(q) {
    q = q.trim().toLowerCase(); if (!q) return null;
    const hit = state.titleMap.get(q);
    if (hit) return { soc: hit[1], share: hit[3], alts: hit[4] };
    const s = state.socs.find((x) => x.title.toLowerCase() === q || x.soc === q);
    if (s) return { soc: s.soc, share: null };
    // fuzzy: best token overlap among frequent titles
    const qt = new Set(q.split(/\W+/).filter(Boolean));
    let best = null, bs = 0;
    for (const r of state.titles) {
      const rt = r[0].toLowerCase().split(/\W+/);
      const ov = rt.filter((w) => qt.has(w)).length / Math.max(qt.size, rt.length);
      if (ov > bs || (ov === bs && best && r[2] > best[2])) { bs = ov; best = r; }
    }
    return bs >= 0.5 ? { soc: best[1], share: best[3], alts: best[4], fuzzy: best[0] } : null;
  }

  function altLinks(alts) {
    const xs = (alts || []).filter(([s]) => state.socMap.has(s));
    if (!xs.length) return "";
    return `<br>${esc(t("alsoAs"))} ` + xs.map(([s, sh]) => `<a href="#" class="alt" data-t="${esc(state.socMap.get(s).title)}">${esc(state.socMap.get(s).title)}</a> (${pct(sh)})`).join(", ");
  }

  function resolveArea(q) {
    q = q.trim().toLowerCase(); if (!q) return null;
    return state.areaByName.get(q) || state.areas.find((a) => a.lca > 0 && a.name.toLowerCase().includes(q)) || null;
  }

  async function loadSoc(soc) {
    if (!state.socCache.has(soc)) state.socCache.set(soc, fetch(`data/soc/${soc}.json`).then((r) => r.json()));
    return state.socCache.get(soc);
  }

  function scenario() {
    const pool = M.SCENARIOS.pool[$("pool").value];
    return { n: pool.n, sel: pool.sel, mix: M.SCENARIOS.mix[$("mix").value], masters: M.SCENARIOS.mastersShare.fy2027, rule: $("rule").value };
  }

  async function run() {
    const r = resolveSoc($("title").value), a = resolveArea($("area").value), wage = +$("wage").value;
    const socInfo = r && state.socMap.get(r.soc);
    $("socHint").innerHTML = socInfo ? esc(t("socHint")(r.soc, socInfo.title, r.share)) + altLinks(r.alts) : "";
    $("areaHint").textContent = a ? t("areaHint")(a.lca) : "";
    if (!r || !a || !(wage > 0)) { $("results").hidden = true; $("empty").hidden = false; $("empty").textContent = t("empty"); return; }
    $("empty").hidden = true;
    const d = await loadSoc(r.soc);
    const s = scenario();
    const raw = d.wages[a.code];
    const th = Array.isArray(raw) ? (s.rule === "proposed" ? M.proposedThresholds(raw) : raw) : null;
    const lv = th ? M.wageLevel(wage, th) : null;
    const lotLv = lv == null ? null : Math.max(1, lv) - 1; // index 0..3 used in the lottery
    const masters = $("masters").checked;
    const o = M.odds(s);
    const old = M.odds({ ...s, weighted: false });
    state.last = { s, lotLv, masters };
    renderLevel(d, a, wage, th, lv);
    renderOdds(o, old, lotLv, masters);
    renderMarket(d, a, wage);
    renderEmployers(d, a);
    $("assum").innerHTML = t("A")(s).map((x) => `<li>${x}</li>`).join("");
    $("costs").innerHTML = t("C").map((x) => `<li>${x}</li>`).join("");
    $("mcOut").textContent = "";
    $("results").hidden = false;
  }

  function renderLevel(d, a, wage, th, lv) {
    const b = $("badge");
    if (!th) { b.className = "badge l0"; b.textContent = "?"; $("levelText").innerHTML = t("noWage"); $("ladder").innerHTML = ""; $("nextStep").textContent = ""; return; }
    b.className = "badge l" + lv; b.textContent = ROMAN[lv];
    $("levelText").innerHTML = `<b>${t("lvNames")[lv]}</b><br><span class="muted">${t("levelTxt")(lv, a.name, d.title)}</span>`;
    // ladder from 0.8*L1 to 1.2*L4
    const lo = th[0] * 0.8, hi = th[3] * 1.2, pos = (x) => Math.max(0, Math.min(100, ((x - lo) / (hi - lo)) * 100));
    const segs = [lo, ...th, hi];
    const cls = ["l0", "l1", "l2", "l3", "l4"];
    $("ladder").innerHTML = `<div class="track">${segs.slice(0, -1).map((x, i) => `<span class="${cls[i]}" style="flex:${segs[i + 1] - x}"></span>`).join("")}</div>
      <div class="pin" style="left:${pos(wage)}%" data-v="${fmtK(wage)}"></div>
      <div class="ticks">${th.map((x, i) => `<span>${ROMAN[i + 1]} ${fmtK(x)}</span>`).join("")}</div>`;
    const ns = $("nextStep");
    ns.className = "note" + (lv === 0 ? " warn" : "");
    ns.innerHTML = lv === 0 ? t("below") + " " + t("next")(1, th[0]) : lv < 4 ? t("next")(lv + 1, th[lv]) : t("top");
  }

  function gauge(p) {
    const r = 80, cx = 100, cy = 105, a0 = Math.PI, a1 = Math.PI * (1 - p);
    const pt = (a) => [cx + r * Math.cos(a), cy - r * Math.sin(a)];
    const [x0, y0] = pt(a0), [x1, y1] = pt(a1), [xe, ye] = pt(0);
    return `<path d="M${x0},${y0} A${r},${r} 0 0 1 ${xe},${ye}" stroke="var(--soft)" stroke-width="16" fill="none" stroke-linecap="round"/>
            <path d="M${x0},${y0} A${r},${r} 0 0 1 ${x1.toFixed(2)},${y1.toFixed(2)}" stroke="var(--accent)" stroke-width="16" fill="none" stroke-linecap="round"/>`;
  }

  function renderOdds(o, old, lotLv, masters) {
    const arr = masters ? o.withMasters : o.noMasters;
    if (lotLv == null) { $("gauge").innerHTML = gauge(0); $("oddsVal").textContent = "–"; $("oddsSub").textContent = ""; }
    else { const p = arr[lotLv]; $("gauge").innerHTML = gauge(p); $("oddsVal").textContent = pct(p); $("oddsSub").textContent = t("oddsSub")(masters); }
    $("levelBars").innerHTML = arr.map((p, i) => `<span class="${i === lotLv ? "me" : ""}">${t("lvRow")(i)}${i === lotLv ? " ←" : ""}</span>
      <div class="bar"><i class="l${i + 1}" style="width:${(p * 100).toFixed(1)}%"></i></div><span class="${i === lotLv ? "me" : ""}">${pct(p)}</span>`).join("");
    $("oldLottery").textContent = t("oldL")(masters ? old.withMasters[0] : old.noMasters[0]);
  }

  function renderMarket(d, a, wage) {
    const st = d.areas[a.code] || d.national;
    const isNat = !d.areas[a.code];
    let below = null;
    if (st.wq) { // rough percentile from quantiles 10/25/50/75/90
      const q = st.wq, ps = [0.1, 0.25, 0.5, 0.75, 0.9];
      if (wage <= q[0]) below = 0.1 * wage / q[0]; else if (wage >= q[4]) below = 0.95;
      else for (let i = 0; i < 4; i++) if (wage >= q[i] && wage <= q[i + 1]) below = ps[i] + (ps[i + 1] - ps[i]) * (wage - q[i]) / Math.max(1, q[i + 1] - q[i]);
    }
    $("market").innerHTML = [
      [st.n.toLocaleString(), t("st_n") + (isNat ? " (US)" : "")], [st.emp.toLocaleString(), t("st_emp")],
      [st.wq ? fmt$(st.wq[2]) : "–", t("st_med")], [below == null ? "–" : t("st_pctv")(below), t("st_pct")],
    ].map(([v, l]) => `<div class="stat"><b>${v}</b><span>${l}</span></div>`).join("");
    const tot = st.levels.reduce((x, y) => x + y, 0) || 1;
    $("mixBar").innerHTML = `<div class="note" style="margin:0 0 6px">${t("mixLbl")}</div><div class="mix">${st.levels.map((n, i) => `<span class="l${i + 1}" style="flex:${n}">${n / tot > 0.07 ? ROMAN[i + 1] + " " + pct(n / tot) : ""}</span>`).join("")}</div>`;
  }

  function renderEmployers(d, a) {
    const nat = $("scope").checked || !d.areas[a.code];
    const st = nat ? d.national : d.areas[a.code];
    const th = t("th");
    $("emp").querySelector("thead").innerHTML = `<tr><th>${th[0]}</th><th class="num">${th[1]}</th><th class="num">${th[2]}</th><th>${th[3]}</th><th class="num">${th[4]}</th><th class="num">${th[5]}</th></tr>`;
    const rows = st.top.map(([name, n, med, lv, nw, ce, dep, hub]) => {
      const tot = lv.reduce((x, y) => x + y, 0) || 1;
      return `<tr><td>${esc(name)}${ce ? `<span class="tag ce">${t("ce")}</span>` : ""}${dep ? `<span class="tag dep">${t("dep")}</span>` : ""}</td>
        <td class="num">${n}</td><td class="num">${fmt$(med)}</td>
        <td><div class="mini" title="I ${lv[0]} · II ${lv[1]} · III ${lv[2]} · IV ${lv[3]}">${lv.map((x, i) => `<span class="l${i + 1}" style="flex:${x}"></span>`).join("")}</div></td>
        <td class="num">${nw}</td><td class="num">${hub == null ? "–" : hub.toLocaleString()}</td></tr>`;
    });
    $("emp").querySelector("tbody").innerHTML = (!d.areas[a.code] ? `<tr><td colspan="6" class="muted">${t("noArea")}</td></tr>` : "") + rows.join("");
  }

  function runMC() {
    if (!state.last || state.last.lotLv == null) return;
    $("mcOut").textContent = t("mcRun");
    setTimeout(() => {
      const { s, lotLv, masters } = state.last;
      const r = M.monteCarlo(s, 30, 0.2);
      $("mcOut").textContent = t("mcOut")((masters ? r.withMasters : r.noMasters)[lotLv], r.runs, r.n);
    }, 30);
  }

  boot();
})();
