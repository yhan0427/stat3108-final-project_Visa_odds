/* Role picker: a modal sheet with search, category filter, sort, entry-level filter and an A–Z index.
   RolePicker.init({ titles, socs, getLang, onPick }) ; RolePicker.open(query) */
(function () {
  "use strict";
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const GROUPS = [
    ["15", "Computer & Math", "计算机与数学"], ["13", "Business & Finance", "商业与金融"], ["17", "Engineering", "工程"],
    ["19", "Science", "科学研究"], ["11", "Management", "管理"], ["29", "Healthcare", "医疗"], ["25", "Education", "教育"],
    ["27", "Arts & Media", "艺术与传媒"], ["*", "Other", "其他"],
  ];
  const MAIN = new Set(GROUPS.map((g) => g[0]));
  const L = {
    en: { search: "Search a job title, occupation or SOC code", titles: "Job titles", occs: "Occupations", all: "All",
      az: "A–Z", filings: "Most filings", entry: "Most entry-level", rel: "Best match", entryOnly: "Entry-friendly only (≥ 60% Level I–II)",
      lca: "LCAs", entryPct: "entry", none: "No roles match. Try a shorter word, or switch to Occupations.",
      more: (n) => `Show ${n.toLocaleString()} more`, count: (n) => `${n.toLocaleString()} results`, close: "Done", soc: "SOC" },
    zh: { search: "搜索职位名称、职业或 SOC 代码", titles: "职位名称", occs: "职业分类", all: "全部",
      az: "A–Z", filings: "申报最多", entry: "入门级最多", rel: "最相关", entryOnly: "只看入门友好（一、二级 ≥ 60%）",
      lca: "LCA", entryPct: "入门", none: "没有匹配的职位。试试更短的关键词，或切换到“职业分类”。",
      more: (n) => `再显示 ${n.toLocaleString()} 个`, count: (n) => `${n.toLocaleString()} 个结果`, close: "完成", soc: "SOC" },
  };
  const PAGE = 250;
  let D, S = { mode: "titles", group: "all", sort: "az", letter: null, entryOnly: false, q: "", shown: PAGE };
  let rowsCache = null;

  function init(opts) {
    D = opts;
    // Pre-build searchable rows once
    D.titleRows = D.titles.map((r) => {
      const so = D.socMap.get(r[1]);
      return { name: r[0], soc: r[1], socTitle: so ? so.title : "", n: r[2], entry: so ? so.entry : null, g: r[1].slice(0, 2),
        key: (r[0] + " " + (so ? so.title : "") + " " + r[1]).toLowerCase() };
    });
    D.occRows = D.socs.map((s) => ({ name: s.title, soc: s.soc, socTitle: "", n: s.lca, entry: s.entry, g: s.g, med: s.med,
      key: (s.title + " " + s.soc).toLowerCase() }));
    const dlg = document.getElementById("picker");
    dlg.innerHTML = `<div class="pk">
      <div class="pk-top"><div class="pk-search"><svg viewBox="0 0 20 20" width="17" height="17" aria-hidden="true"><circle cx="8.5" cy="8.5" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M13 13l5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        <input id="pk-q" type="search" autocomplete="off" spellcheck="false"></div><button type="button" id="pk-close" class="pk-done"></button></div>
      <div class="pk-ctl">
        <div class="seg" id="pk-mode"></div>
        <div class="seg" id="pk-sort"></div>
      </div>
      <div class="pk-chips" id="pk-groups"></div>
      <label class="switch small pk-entry"><input id="pk-entry" type="checkbox"><i></i><span id="pk-entry-l"></span></label>
      <div class="pk-body"><div class="pk-list" id="pk-list"></div><nav class="pk-rail" id="pk-rail"></nav></div>
    </div>`;
    const q = dlg.querySelector("#pk-q");
    q.addEventListener("input", () => { S.q = q.value.trim(); S.letter = null; S.shown = PAGE; if (S.q && S.sort === "az") S.sort = "rel"; if (!S.q && S.sort === "rel") S.sort = "az"; render(); });
    q.addEventListener("keydown", (e) => { if (e.key === "Enter") { const first = dlg.querySelector(".pk-row"); if (first) first.click(); } });
    dlg.querySelector("#pk-close").addEventListener("click", () => dlg.close());
    dlg.querySelector("#pk-entry").addEventListener("change", (e) => { S.entryOnly = e.target.checked; S.shown = PAGE; render(); });
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg) return dlg.close(); // backdrop
      const b = e.target.closest("[data-k]");
      if (!b) return;
      const [k, v] = [b.dataset.k, b.dataset.v];
      if (k === "mode") { S.mode = v; S.letter = null; S.shown = PAGE; }
      else if (k === "sort") { S.sort = v; S.letter = null; S.shown = PAGE; }
      else if (k === "group") { S.group = v; S.letter = null; S.shown = PAGE; }
      else if (k === "letter") { S.letter = S.letter === v ? null : v; S.shown = PAGE; dlg.querySelector("#pk-list").scrollTop = 0; }
      else if (k === "more") { S.shown += PAGE * 4; }
      else if (k === "pick") { D.onPick(b.dataset.name); dlg.close(); return; }
      render();
    });
  }

  function open(query) {
    const dlg = document.getElementById("picker");
    const q = dlg.querySelector("#pk-q");
    S.q = ""; q.value = ""; S.letter = null; S.shown = PAGE; if (S.sort === "rel") S.sort = "az";
    render();
    dlg.showModal();
    setTimeout(() => q.focus(), 30);
  }

  const firstLetter = (s) => { const c = s[0].toUpperCase(); return c >= "A" && c <= "Z" ? c : "#"; };

  function score(r, toks, q) {
    for (const tk of toks) if (!r.key.includes(tk)) return -1;
    const nm = r.name.toLowerCase();
    let s = 0;
    if (nm === q) s += 1000; else if (nm.startsWith(q)) s += 500;
    if (toks.every((tk) => nm.split(/[\s/&,-]+/).some((w) => w.startsWith(tk)))) s += 200;
    if (toks.every((tk) => nm.includes(tk))) s += 100;
    return s + Math.log10(r.n + 1) * 10;
  }

  function filtered() {
    let rows = S.mode === "titles" ? D.titleRows : D.occRows;
    if (S.group !== "all") rows = rows.filter((r) => (S.group === "*" ? !MAIN.has(r.g) : r.g === S.group));
    if (S.entryOnly) rows = rows.filter((r) => r.entry != null && r.entry >= 0.6);
    const q = S.q.toLowerCase();
    if (q) {
      const toks = q.split(/\s+/).filter(Boolean);
      rows = rows.map((r) => [r, score(r, toks, q)]).filter((x) => x[1] >= 0)
        .sort((a, b) => b[1] - a[1]).map((x) => x[0]);
    }
    const by = {
      az: (a, b) => ((firstLetter(a.name) === "#") - (firstLetter(b.name) === "#")) || a.name.localeCompare(b.name, "en", { sensitivity: "base" }),
      filings: (a, b) => b.n - a.n,
      entry: (a, b) => (b.entry ?? -1) - (a.entry ?? -1) || b.n - a.n,
    }[S.sort];
    if (by) rows = rows.slice().sort(by);
    return rows;
  }

  function hl(text, q) {
    if (!q) return esc(text);
    const toks = q.toLowerCase().split(/\s+/).filter(Boolean);
    let out = esc(text);
    for (const tk of toks) { const re = new RegExp("(" + tk.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig"); out = out.replace(re, "<mark>$1</mark>"); }
    return out;
  }

  function render() {
    const lang = D.getLang(), t = L[lang], dlg = document.getElementById("picker");
    dlg.querySelector("#pk-q").placeholder = t.search;
    dlg.querySelector("#pk-close").textContent = t.close;
    dlg.querySelector("#pk-entry-l").textContent = t.entryOnly;
    const seg = (k, items, cur) => items.map(([v, lbl]) => `<button type="button" data-k="${k}" data-v="${v}" class="${v === cur ? "on" : ""}">${lbl}</button>`).join("");
    dlg.querySelector("#pk-mode").innerHTML = seg("mode", [["titles", `${t.titles} · ${D.titleRows.length.toLocaleString()}`], ["occs", `${t.occs} · ${D.occRows.length}`]], S.mode);
    const sorts = (S.q ? [["rel", t.rel]] : []).concat([["az", t.az], ["filings", t.filings], ["entry", t.entry]]);
    dlg.querySelector("#pk-sort").innerHTML = seg("sort", sorts, S.sort);
    dlg.querySelector("#pk-groups").innerHTML = `<button type="button" data-k="group" data-v="all" class="${S.group === "all" ? "on" : ""}">${t.all}</button>` +
      GROUPS.map(([c, en, zh]) => `<button type="button" data-k="group" data-v="${c}" class="${S.group === c ? "on" : ""}">${lang === "zh" ? zh : en}</button>`).join("");

    let rows = filtered();
    const az = S.sort === "az";
    // A–Z rail: letters present in the current result set
    const present = new Set(rows.map((r) => firstLetter(r.name)));
    dlg.querySelector("#pk-rail").innerHTML = az ? "ABCDEFGHIJKLMNOPQRSTUVWXYZ#".split("").map((c) =>
      `<button type="button" data-k="letter" data-v="${c}" class="${S.letter === c ? "on" : ""}" ${present.has(c) ? "" : "disabled"}>${c}</button>`).join("") : "";
    dlg.querySelector("#pk-rail").hidden = !az;
    if (az && S.letter) rows = rows.filter((r) => firstLetter(r.name) === S.letter);
    const total = rows.length, view = rows.slice(0, S.shown);
    let html = `<div class="pk-count">${t.count(total)}</div>`, last = null;
    for (const r of view) {
      if (az) { const fl = firstLetter(r.name); if (fl !== last) { html += `<div class="pk-letter">${fl}</div>`; last = fl; } }
      const sub = S.mode === "titles" ? `${t.soc} ${r.soc} · ${esc(r.socTitle)}` : `${t.soc} ${r.soc}${r.med ? ` · median $${Math.round(r.med / 1000)}k` : ""}`;
      const ent = r.entry == null ? "" : `<span class="pk-ent ${r.entry >= 0.6 ? "hi" : ""}">${Math.round(r.entry * 100)}% ${t.entryPct}</span>`;
      html += `<button type="button" class="pk-row" data-k="pick" data-name="${esc(r.name)}">
        <span class="pk-main"><b>${hl(r.name, S.q)}</b><small>${hl(sub, S.q)}</small></span>
        <span class="pk-meta">${ent}<span class="pk-n">${r.n.toLocaleString()} ${t.lca}</span></span></button>`;
    }
    if (!total) html += `<p class="pk-none">${t.none}</p>`;
    if (total > view.length) html += `<button type="button" class="pk-more" data-k="more">${t.more(Math.min(PAGE * 4, total - view.length))}</button>`;
    dlg.querySelector("#pk-list").innerHTML = html;
  }

  window.RolePicker = { init, open, render };
})();
