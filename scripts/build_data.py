"""Build the compact dataset for the Visa Odds web app.

Inputs (in data/raw/, which git ignores; see README for sources):
  LCA_Disclosure_Data_FY2026_Q1..Q4.xlsx   DOL OFLC LCA disclosure, FY2026 (one file per quarter)
  oflc_wages/ALC_Export.csv, Geography.csv OFLC prevailing wage levels, wage year Jul 2026 - Jun 2027
  h1b_datahubexport-2023.csv               USCIS H-1B Employer Data Hub (latest bulk file, FY2023)

Outputs (in web/data/):
  areas.json                  metro / OFLC wage areas with LCA counts
  titles.json                 job-title search index -> SOC
  socs.json                   SOC list with titles and LCA counts
  soc/<SOC>.json              per-SOC: wage levels by area, LCA stats by area, top employers by area
  summary.json                headline numbers
Usage:  .venv/bin/python -I scripts/build_data.py
"""
import json, re, sys
from pathlib import Path
import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw"
OUT = ROOT / "web" / "data"
CACHE = ROOT / "data" / "processed"
OUT.mkdir(parents=True, exist_ok=True)
(OUT / "soc").mkdir(exist_ok=True)
CACHE.mkdir(parents=True, exist_ok=True)

COLS = ["CASE_NUMBER", "CASE_STATUS", "VISA_CLASS", "JOB_TITLE", "SOC_CODE", "SOC_TITLE",
        "FULL_TIME_POSITION", "TOTAL_WORKER_POSITIONS", "NEW_EMPLOYMENT", "EMPLOYER_NAME",
        "EMPLOYER_STATE", "EMPLOYER_FEIN", "NAICS_CODE", "WORKSITE_CITY", "WORKSITE_COUNTY",
        "WORKSITE_STATE", "WAGE_RATE_OF_PAY_FROM", "WAGE_UNIT_OF_PAY", "PREVAILING_WAGE",
        "PW_UNIT_OF_PAY", "PW_WAGE_LEVEL", "H_1B_DEPENDENT"]
ANNUAL = {"Year": 1, "Hour": 2080, "Week": 52, "Bi-Weekly": 26, "Month": 12}
LEVELS = ["I", "II", "III", "IV"]
MIN_SOC = 3     # occupations with at least this many certified LCAs get a page
MIN_TITLE = 3   # job titles with at least this many certified LCAs go in the search index


def load_lca():
    cache = CACHE / "lca_fy2026_h1b_certified.parquet"
    if cache.exists():
        return pd.read_parquet(cache)
    parts = []
    for q in range(1, 5):
        f = RAW / f"LCA_Disclosure_Data_FY2026_Q{q}.xlsx"
        print("reading", f.name, file=sys.stderr)
        d = pd.read_excel(f, engine="calamine", usecols=COLS, dtype=str)
        d["QUARTER"] = q
        parts.append(d)
    df = pd.concat(parts, ignore_index=True)
    raw_n = len(df)
    df = df.drop_duplicates("CASE_NUMBER", keep="last")
    df = df[(df.VISA_CLASS == "H-1B") & (df.CASE_STATUS == "Certified")].copy()
    for c in ["WAGE_RATE_OF_PAY_FROM", "PREVAILING_WAGE", "TOTAL_WORKER_POSITIONS", "NEW_EMPLOYMENT"]:
        df[c] = pd.to_numeric(df[c], errors="coerce")
    df["WAGE_ANNUAL"] = df.WAGE_RATE_OF_PAY_FROM * df.WAGE_UNIT_OF_PAY.map(ANNUAL)
    df["SOC"] = df.SOC_CODE.str.slice(0, 7)
    df["WORKSITE_STATE"] = df.WORKSITE_STATE.str.upper().str.strip()
    df["COUNTY"] = (df.WORKSITE_COUNTY.fillna("").str.upper()
                    .str.replace(r"\b(COUNTY|PARISH|BOROUGH|CITY AND BOROUGH|MUNICIPALITY|CENSUS AREA)\b", "", regex=True)
                    .str.replace(r"[^A-Z ]", "", regex=True).str.split().str.join(" "))
    df = df.drop(columns=["WORKSITE_COUNTY"])
    df.attrs["raw_rows"] = raw_n
    df.to_parquet(cache)
    print(f"raw rows {raw_n:,}; H-1B certified unique cases {len(df):,}", file=sys.stderr)
    return df


def load_geo():
    g = pd.read_csv(RAW / "oflc_wages" / "Geography.csv", dtype=str)
    g["COUNTY"] = (g.CountyTownName.str.upper()
                   .str.replace(r"\b(COUNTY|PARISH|BOROUGH|CITY AND BOROUGH|MUNICIPALITY|CENSUS AREA|TOWN)\b", "", regex=True)
                   .str.replace(r"[^A-Z ]", "", regex=True).str.split().str.join(" "))
    # Prefer 5-digit metro (MSA) codes over long nonmetro/other codes when a county appears twice
    g["is_msa"] = g.Area.str.len() == 5
    g = g.sort_values("is_msa", ascending=False).drop_duplicates(["StateAb", "COUNTY"])
    names = g.drop_duplicates("Area").set_index("Area")[["AreaName", "StateAb"]]
    return g[["StateAb", "COUNTY", "Area"]], names


def load_wages():
    a = pd.read_csv(RAW / "oflc_wages" / "ALC_Export.csv", dtype=str)
    for c in ["Level1", "Level2", "Level3", "Level4", "Average"]:
        a[c] = pd.to_numeric(a[c], errors="coerce")
    mult = np.where(a.Label.fillna("") == "Annual Wage", 1, 2080)
    for c in ["Level1", "Level2", "Level3", "Level4", "Average"]:
        a[c] = (a[c] * mult).round(0)
    return a


ACRONYMS = {"QA", "QC", "SAP", "ABAP", "LLC", "AI", "ML", "IT", "UI", "UX", "SQL", "AWS", "ETL", "BI", "HR", "VP", "AVP", "SVP",
            "CEO", "CFO", "CTO", "COO", "CIO", "R&D", "US", "USA", "ERP", "CRM", "DBA", "GIS", "IOS", "API", "SRE", "HPC", "RF",
            "CAD", "PLC", "EHS", "PMO", "SOC", "NLP", "BIM", "MEP", "CPA", "MD", "RN", "PHD", "SDET", "DSP", "FPGA", "ASIC",
            "SOX", "KYC", "AML", "CX", "GTM", "ESG", "PCB", "IP", "SAS", "ITSM", "SAAS", "CRO", "PM", "EDI", "OT", "PT", "MRI"}
ROMAN = re.compile(r"^(I{1,3}|IV|V|VI{0,3}|IX|X)$")


def smart_title(s):
    out = []
    for w in str(s).split():
        u = w.upper()
        if u in ACRONYMS or ROMAN.match(u):
            out.append(u)
        elif u.startswith("NONR&D"):
            out.append("Non-R&D")
        else:
            out.append("-".join(p[:1].upper() + p[1:].lower() for p in w.split("-")))
    return " ".join(out)


def norm_emp(s):
    s = str(s).upper()
    s = re.sub(r"[^A-Z0-9 ]", " ", s)
    s = re.sub(r"\b(INC|INCORPORATED|LLC|L L C|LLP|LP|CORP|CORPORATION|CO|COMPANY|LTD|LIMITED|PLLC|PC|PA|THE|USA|US|N A|NA)\b", " ", s)
    return " ".join(s.split())


def likely_cap_exempt(name, naics):
    n = str(name).upper()
    nc = str(naics or "")
    return bool(nc.startswith("6113") or re.search(r"UNIVERSITY|COLLEGE|INSTITUTE OF TECHNOLOGY|RESEARCH FOUNDATION|BOARD OF REGENTS|SCHOOL OF MEDICINE", n))


def main():
    df = load_lca()
    geo, area_names = load_geo()
    wages = load_wages()

    df = df.merge(geo, left_on=["WORKSITE_STATE", "COUNTY"], right_on=["StateAb", "COUNTY"], how="left")
    print(f"area match rate {df.Area.notna().mean():.1%}", file=sys.stderr)
    df["EMP_KEY"] = df.EMPLOYER_NAME.map(norm_emp)
    df["CAP_EXEMPT_LIKELY"] = [likely_cap_exempt(n, c) for n, c in zip(df.EMPLOYER_NAME, df.NAICS_CODE)]
    df["WORKERS"] = df.TOTAL_WORKER_POSITIONS.fillna(1).clip(lower=1)

    # USCIS Employer Data Hub FY2023: initial approvals by normalized employer name
    hub = pd.read_csv(RAW / "h1b_datahubexport-2023.csv", dtype=str)
    for c in ["Initial Approval", "Initial Denial", "Continuing Approval", "Continuing Denial"]:
        hub[c] = pd.to_numeric(hub[c].str.replace(",", ""), errors="coerce").fillna(0)
    hub["EMP_KEY"] = hub.Employer.map(norm_emp)
    hub_agg = hub.groupby("EMP_KEY")[["Initial Approval", "Initial Denial"]].sum()

    # Display name per employer key = most common raw name
    disp = df.groupby("EMP_KEY").EMPLOYER_NAME.agg(lambda s: s.value_counts().index[0])

    # ---- areas.json
    ac = df.groupby("Area").size().rename("lca")
    areas = area_names.join(ac, how="left").fillna({"lca": 0}).reset_index()
    areas = areas.sort_values("lca", ascending=False)
    json.dump([{"code": r.Area, "name": r.AreaName, "lca": int(r.lca)} for r in areas.itertuples()],
              open(OUT / "areas.json", "w"), ensure_ascii=False)

    # ---- socs.json
    soc_title = df.groupby("SOC").SOC_TITLE.agg(lambda s: s.value_counts().index[0])
    sc = df.groupby("SOC").size()
    lvk = df[df.PW_WAGE_LEVEL.isin(LEVELS)].groupby("SOC").PW_WAGE_LEVEL
    entry = lvk.apply(lambda x: x.isin(["I", "II"]).mean())
    medw = df[(df.WAGE_ANNUAL > 15000) & (df.WAGE_ANNUAL < 2_000_000)].groupby("SOC").WAGE_ANNUAL.median()
    socs = [{"soc": s, "title": smart_title(soc_title[s]), "lca": int(sc[s]), "g": s[:2],
             "entry": None if s not in entry.index else round(float(entry[s]), 3),
             "med": None if s not in medw.index else int(medw[s])}
            for s in sc.sort_values(ascending=False).index if sc[s] >= MIN_SOC and re.match(r"^\d\d-\d{4}$", str(s))]
    json.dump(socs, open(OUT / "socs.json", "w"), ensure_ascii=False)
    keep_socs = {s["soc"] for s in socs}

    # ---- titles.json: normalized job title -> dominant SOC
    t = df[df.SOC.isin(keep_socs)].copy()
    t["TT"] = t.JOB_TITLE.str.upper().str.replace(r"[^A-Z0-9 /&+-]", " ", regex=True).str.split().str.join(" ").map(smart_title)
    tg = t.groupby(["TT", "SOC"]).size().rename("n").reset_index().sort_values("n", ascending=False)
    tot = tg.groupby("TT").n.sum()
    top = tg.drop_duplicates("TT")
    top = top[top.TT.map(tot) >= MIN_TITLE].copy()
    top["share"] = top.n / top.TT.map(tot)
    top["tot"] = top.TT.map(tot)
    top = top.sort_values("tot", ascending=False).head(25000)
    # up to 3 alternative SOCs used for the same title (share >= 5%)
    tg["rk"] = tg.groupby("TT").cumcount()
    tg["sh"] = tg.n / tg.TT.map(tot)
    sec = tg[(tg.rk.between(1, 3)) & (tg.sh >= 0.05) & tg.TT.isin(set(top.TT))]
    alts = {k: [[s, round(float(h), 2)] for s, h in zip(g.SOC, g.sh)] for k, g in sec.groupby("TT")}
    json.dump([[r.TT, r.SOC, int(r.tot), round(float(r.share), 2), alts.get(r.TT, [])] for r in top.itertuples()],
              open(OUT / "titles.json", "w"), ensure_ascii=False)

    # ---- per-SOC files
    def level_mix(s):
        vc = s.value_counts()
        n = int(vc.reindex(LEVELS).fillna(0).sum())
        return [int(vc.get(l, 0)) for l in LEVELS], n

    wages_by_soc = {k: g for k, g in wages.groupby("SocCode")}
    d_by_soc = {k: g for k, g in df[df.SOC.isin(keep_socs)].groupby("SOC")}
    for s in keep_socs:
        d = d_by_soc[s]
        w = wages_by_soc.get(s)
        out = {"soc": s, "title": smart_title(soc_title[s]), "wages": {}, "areas": {}, "national": {}}
        if w is not None:
            for r in w.itertuples():
                if pd.notna(r.Level1):
                    out["wages"][r.Area] = [r.Level1, r.Level2, r.Level3, r.Level4]
                elif r.Label == "High Wage":
                    out["wages"][r.Area] = "high"

        def stats(g, top_n):
            lv, nlv = level_mix(g.PW_WAGE_LEVEL)
            emp = g.groupby("EMP_KEY").agg(n=("CASE_NUMBER", "size"), med=("WAGE_ANNUAL", "median"),
                                           new=("NEW_EMPLOYMENT", lambda x: int((x > 0).sum())),
                                           l1=("PW_WAGE_LEVEL", lambda x: int((x == "I").sum())),
                                           l2=("PW_WAGE_LEVEL", lambda x: int((x == "II").sum())),
                                           l3=("PW_WAGE_LEVEL", lambda x: int((x == "III").sum())),
                                           l4=("PW_WAGE_LEVEL", lambda x: int((x == "IV").sum())),
                                           ce=("CAP_EXEMPT_LIKELY", "max"),
                                           dep=("H_1B_DEPENDENT", lambda x: bool((x == "Yes").mean() > 0.5)))
            emp = emp.sort_values("n", ascending=False).head(top_n)
            rows = []
            for k, r in emp.iterrows():
                ha = hub_agg.loc[k] if k in hub_agg.index else None
                rows.append([disp[k], int(r.n), None if pd.isna(r.med) else int(r.med), [int(r.l1), int(r.l2), int(r.l3), int(r.l4)],
                             int(r.new), bool(r.ce), bool(r.dep),
                             None if ha is None else int(ha["Initial Approval"])])
            wq = g.WAGE_ANNUAL.dropna()
            wq = wq[(wq > 15000) & (wq < 2_000_000)]
            return {"n": int(len(g)), "emp": int(g.EMP_KEY.nunique()), "levels": lv,
                    "wq": [int(x) for x in wq.quantile([.1, .25, .5, .75, .9])] if len(wq) else None,
                    "top": rows}

        out["national"] = stats(d, 25)
        for a, g in d.groupby("Area"):
            if len(g) >= 3:
                out["areas"][a] = stats(g, 15)
        json.dump(out, open(OUT / "soc" / f"{s}.json", "w"), ensure_ascii=False, separators=(",", ":"))

    # ---- summary.json
    lv, nlv = level_mix(df.PW_WAGE_LEVEL)
    summ = {"lca_rows_certified_h1b": int(len(df)), "employers": int(df.EMP_KEY.nunique()),
            "level_mix": lv, "level_known": nlv,
            "new_employment_share": float((df.NEW_EMPLOYMENT > 0).mean()),
            "cap_exempt_likely_share": float(df.CAP_EXEMPT_LIKELY.mean()),
            "area_match_rate": float(df.Area.notna().mean()),
            "socs": len(socs)}
    json.dump(summ, open(OUT / "summary.json", "w"), indent=1)
    print(json.dumps(summ, indent=1))


if __name__ == "__main__":
    main()
