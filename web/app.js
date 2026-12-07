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

  const { T, LANGS, HTML_LANG, LANG_LABEL } = window.VO_I18N;
  const CODES = LANGS.map((l) => l[0]);

  function detectLang() {
    const n = (navigator.language || "en").toLowerCase();
    if (/^zh-(tw|hk|mo|hant)/.test(n)) return "zh-Hant";
    const base = n.split("-")[0];
    return CODES.includes(base) ? base : "en";
  }
  let lang = "en";
  try { const s = localStorage.getItem("vo-lang"); lang = CODES.includes(s) ? s : detectLang(); } catch (e) { lang = detectLang(); }
  const t = (k) => (T[lang] && T[lang][k] !== undefined ? T[lang][k] : T.en[k]);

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
    RolePicker.init({ titles, socs, socMap: state.socMap, getLang: () => lang, onPick: (name) => { $("title").value = name; run(); } });
    const openPicker = () => RolePicker.open();
    $("title").addEventListener("click", openPicker);
    $("title").addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") { e.preventDefault(); openPicker(); } });
    $("areas").innerHTML = areas.filter((a) => a.lca > 0).map((a) => `<option value="${esc(a.name)}">`).join("");
    ["title", "area", "wage", "masters", "pool", "mix", "rule", "scope"].forEach((id) => $(id).addEventListener("input", debounce(run, 250)));
    document.querySelectorAll("[data-p]").forEach((b) => b.addEventListener("click", () => applyPreset(PRESETS[+b.dataset.p])));
    initLangMenu();
    initNavHighlight();
    $("mcBtn").addEventListener("click", runMC);
    $("socHint").addEventListener("click", (e) => { const a = e.target.closest("a.alt"); if (a) { e.preventDefault(); $("title").value = a.dataset.t; run(); } });
    applyLang();
    applyPreset(PRESETS[0]);
  }

  function applyPreset(p) {
    $("title").value = p.title; $("area").value = state.areaByCode.get(p.area).name; $("wage").value = p.wage; run();
  }

  // Highlight the nav link of the section currently under the sticky bar.
  function initNavHighlight() {
    const links = [...document.querySelectorAll(".navlinks a")];
    const update = () => {
      const y = innerHeight * 0.35, atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
      let cur = null;
      links.forEach((a) => { const s = document.querySelector(a.getAttribute("href")); if (s && !s.hidden && s.getBoundingClientRect().top <= y) cur = a; });
      if (atEnd) cur = links.filter((a) => !document.querySelector(a.getAttribute("href")).hidden).pop() || cur;
      links.forEach((a) => { a.classList.toggle("on", a === cur); if (a === cur) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    };
    addEventListener("scroll", update, { passive: true }); addEventListener("resize", update);
    new ResizeObserver(update).observe(document.body); update();
  }

  function initLangMenu() {
    const btn = $("lang"), list = $("langList");
    list.innerHTML = LANGS.map(([c, native, eng]) =>
      `<button type="button" role="menuitemradio" data-lang="${c}" lang="${HTML_LANG[c]}"><span>${native}</span><small>${eng}</small><i aria-hidden="true">✓</i></button>`).join("");
    const close = () => { list.hidden = true; btn.setAttribute("aria-expanded", "false"); };
    const open = () => { list.hidden = false; btn.setAttribute("aria-expanded", "true"); (list.querySelector('[aria-checked="true"]') || list.firstElementChild).focus(); };
    btn.addEventListener("click", (e) => { e.stopPropagation(); list.hidden ? open() : close(); });
    list.addEventListener("click", (e) => {
      const b = e.target.closest("[data-lang]"); if (!b) return;
      lang = b.dataset.lang; try { localStorage.setItem("vo-lang", lang); } catch (err) {}
      close(); btn.focus(); applyLang(); RolePicker.render(); run();
    });
    list.addEventListener("keydown", (e) => {
      const items = [...list.querySelectorAll("[data-lang]")], i = items.indexOf(document.activeElement);
      if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length].focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
      else if (e.key === "Escape") { close(); btn.focus(); }
    });
    document.addEventListener("click", (e) => { if (!list.hidden && !e.target.closest(".langmenu")) close(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !list.hidden) { close(); btn.focus(); } });
  }

  function applyLang() {
    document.documentElement.lang = HTML_LANG[lang] || "en";
    const cur = LANGS.find((l) => l[0] === lang);
    $("langLabel").textContent = LANG_LABEL[lang] || "Languages";
    $("lang").setAttribute("aria-label", `${LANG_LABEL[lang] || "Languages"}: ${cur ? cur[1] : "English"}`);
    $("lang").title = cur ? cur[1] : "English";
    document.querySelectorAll("#langList [data-lang]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.lang === lang)));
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

  function show(on) {
    ["results", "market-sec", "assum-sec"].forEach((id) => ($(id).hidden = !on));
    $("empty").hidden = on;
  }

  async function run() {
    const r = resolveSoc($("title").value), a = resolveArea($("area").value), wage = +$("wage").value;
    const socInfo = r && state.socMap.get(r.soc);
    $("socHint").innerHTML = socInfo ? esc(t("socHint")(r.soc, socInfo.title, r.share)) + altLinks(r.alts) : "";
    $("areaHint").textContent = a ? t("areaHint")(a.lca) : "";
    document.querySelectorAll("[data-p]").forEach((b) => {
      const p = PRESETS[+b.dataset.p];
      b.classList.toggle("on", !!a && p.area === a.code && +p.wage === wage && $("title").value === p.title);
    });
    if (!r || !a || !(wage > 0)) { show(false); $("emptyText").textContent = t("empty"); return; }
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
    show(true);
  }

  function renderLevel(d, a, wage, th, lv) {
    const b = $("badge");
    if (!th) { b.className = "badge bq"; b.textContent = "?"; $("levelText").innerHTML = esc(t("noWage")); $("ladder").innerHTML = ""; $("nextStep").textContent = ""; return; }
    b.className = "badge" + (lv === 0 ? " b0" : ""); b.textContent = ROMAN[lv];
    $("levelText").innerHTML = `<b>${t("lvNames")[lv]}</b><br><span>${t("levelTxt")(lv, a.name, d.title)}</span>`;
    const lo = Math.min(th[0] * 0.8, wage * 0.95), hi = Math.max(th[3] * 1.15, wage * 1.05);
    const pos = (x) => ((x - lo) / (hi - lo)) * 100;
    const segs = [lo, ...th, hi];
    $("ladder").innerHTML = `<div class="track">${segs.slice(0, -1).map((x, i) => `<span class="c${i}" style="flex:${segs[i + 1] - x}"></span>`).join("")}</div>
      <div class="pin" style="left:${pos(wage).toFixed(2)}%" data-v="${t("you")} ${fmtK(wage)}"></div>
      <div class="ticks">${th.map((x, i) => `<span style="left:${pos(x).toFixed(2)}%"><b>${ROMAN[i + 1]}</b>${fmtK(x)}</span>`).join("")}</div>`;
    const ns = $("nextStep");
    ns.className = "note" + (lv === 0 ? " warn" : "");
    ns.innerHTML = lv === 0 ? t("below") + " " + t("next")(1, th[0]) : lv < 4 ? t("next")(lv + 1, th[lv]) : t("top");
  }

  // SVG ring: track + gradient arc. q given -> static arc; else arc starts empty (animated by caller).
  function ring(c, r, w, id, q) {
    const C = 2 * Math.PI * r, off = q == null ? C : C * (1 - q);
    return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--blue2)"/><stop offset="1" stop-color="var(--blue)"/></linearGradient></defs>
      <circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="var(--track)" stroke-width="${w}"/>
      <circle class="arc" cx="${c}" cy="${c}" r="${r}" fill="none" stroke="url(#${id})" stroke-width="${w}" stroke-linecap="round"
        stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"/>`;
  }

  function renderOdds(o, old, lotLv, masters) {
    const arr = masters ? o.withMasters : o.noMasters;
    const p = lotLv == null ? null : arr[lotLv];
    const k = p == null ? 0 : Math.round(p * 100);
    $("oddsHead").textContent = p == null ? t("oddsT") : t("oddsHeadN")(k);
    $("oddsVal").textContent = p == null ? "–" : pct(p);
    $("oddsSub").textContent = p == null ? "" : t("oddsSub")(masters);
    // Big activity-style ring; the arc animates from its previous value
    const svg = $("tickets");
    if (!svg.firstChild) svg.innerHTML = ring(110, 92, 22, "g0") ;
    const arc = svg.querySelector(".arc"), C = 2 * Math.PI * 92;
    requestAnimationFrame(() => arc.setAttribute("stroke-dashoffset", (C * (1 - (p || 0))).toFixed(1)));
    svg.setAttribute("aria-label", p == null ? "" : t("oddsHeadN")(k));
    $("levelBars").innerHTML = arr.map((q, i) => `<div class="mr ${i === lotLv ? "me" : ""}">
      <svg viewBox="0 0 120 120">${ring(60, 48, 12, "g" + (i + 1), q)}</svg>
      <b>${pct(q)}</b><span>${t("lvRow")(i)}${i === lotLv ? " · " + t("you") : ""}</span></div>`).join("");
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
      [st.wq ? fmt$(st.wq[2]) : "–", t("st_med")], [below == null ? "–" : pct(below), t("st_pct")],
    ].map(([v, l]) => `<div class="stat"><b>${v}</b><span>${esc(l)}</span></div>`).join("");
    const tot = st.levels.reduce((x, y) => x + y, 0) || 1;
    $("mixBar").innerHTML = `<div class="mixlbl">${t("mixLbl")}</div><div class="mix">${st.levels.map((n, i) => `<span class="c${i + 1}" style="flex:${n}">${n / tot > 0.08 ? ROMAN[i + 1] + " · " + pct(n / tot) : ""}</span>`).join("")}</div>`;
  }

  function renderEmployers(d, a) {
    const nat = $("scope").checked || !d.areas[a.code];
    const st = nat ? d.national : d.areas[a.code];
    const th = t("th");
    $("emp").querySelector("thead").innerHTML = `<tr><th class="rk">#</th><th>${th[0]}</th><th class="num">${th[1]}</th><th class="num">${th[2]}</th><th>${th[3]}</th><th class="num">${th[4]}</th><th class="num">${th[5]}</th></tr>`;
    const rows = st.top.map(([name, n, med, lv, nw, ce, dep, hub], i) =>
      `<tr><td class="rank">${i + 1}</td><td class="name">${esc(name)}${ce ? `<span class="tag ce">${t("ce")}</span>` : ""}${dep ? `<span class="tag dep">${t("dep")}</span>` : ""}</td>
        <td class="num">${n.toLocaleString()}</td><td class="num">${fmt$(med)}</td>
        <td><div class="mini" title="I ${lv[0]} · II ${lv[1]} · III ${lv[2]} · IV ${lv[3]}">${lv.map((x, j) => `<span class="c${j + 1}" style="flex:${x}"></span>`).join("")}</div></td>
        <td class="num">${nw.toLocaleString()}</td><td class="num">${hub == null ? "–" : hub.toLocaleString()}</td></tr>`);
    $("emp").querySelector("tbody").innerHTML = (!d.areas[a.code] ? `<tr><td colspan="7" class="muted">${t("noArea")}</td></tr>` : "") + rows.join("");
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
