# Visa Odds · H-1B 胜算

> **Not legal advice / 非法律建议.** This is a student data prototype. It estimates probabilities from public data and stated assumptions, and it can be wrong. Some of the rules it models are in litigation or only proposed.

## The problem

International students hunting for jobs have to answer three questions with almost no information:

1. **Who actually sponsors** H-1B visas for my role in my city?
2. **What wage level** does my offer correspond to?
3. **What are my real lottery odds?** Since FY2027 the lottery is **weighted by wage level**, so this depends on the answer to question 2.

The government publishes all of the raw material. It is spread across a 340 MB set of DOL spreadsheets, a DOL wage table keyed by obscure area codes, and Federal Register rules. Visa Odds joins them into one page: enter a role, a city and an offer, and get your wage-level badge, your selection odds with every assumption shown, and the employers that sponsored for this role and city last year. The page is bilingual (EN / 中文).

## Run it

```bash
python3 -m http.server 8737 --directory web
```

Then open http://127.0.0.1:8737. It is a static site with no build step and no dependencies. The processed data ships in `web/data/` (about 12 MB, loaded one occupation at a time).

To rebuild the data from raw files (see "Data" below for where to get them):

```bash
python3 -m venv .venv && .venv/bin/pip install pandas pyarrow python-calamine
.venv/bin/python -I scripts/build_data.py
```

## Data

| Source | File | What we use |
|---|---|---|
| DOL OFLC, [Performance Data](https://www.dol.gov/agencies/eta/foreign-labor/performance) | `LCA_Disclosure_Data_FY2026_Q1–Q4.xlsx` (61 / 81 / 122 / 80 MB; each file covers one quarter of FY2026, Oct 2025–Sep 2026) | 553,859 LCA cases, of which **492,941 are certified H-1B**. We use SOC code, job title, worksite county, wage, prevailing-wage level, employer, new-employment flag and H-1B-dependent flag. |
| DOL OFLC, [FLAG wage data](https://flag.dol.gov/wage-data/wage-data-downloads) | `OFLC_Wages_2026-27.zip` (12.7 MB; wage year Jul 2026–Jun 2027) | Level I–IV prevailing wages by SOC × area (`ALC_Export.csv`, All Industries), and the county→area crosswalk (`Geography.csv`). |
| USCIS, [H-1B Employer Data Hub files](https://www.uscis.gov/tools/reports-and-studies/h-1b-employer-data-hub/h-1b-employer-data-hub-files) | `h1b_datahubexport-2023.csv` (2.2 MB) | Initial (new-employment) approvals by employer. FY2023 is the newest bulk file; newer years exist only in the hub's interactive viewer. **Caveat:** this file sums to only 38,315 initial approvals, far below a normal year, so it looks incomplete. The app labels it as a rough signal. |
| Federal Register, USCIS | see `docs/RULES.md` | Selection rules, weights, registration counts, fees. Every number has a citation. |

Processing (`scripts/build_data.py`):
- Deduplicate on case number, then keep certified H-1B cases.
- Annualize wages (hourly × 2,080).
- Map each worksite county to its OFLC wage area (99.99% of rows matched).
- Normalize employer names (strip LLC/Inc/punctuation).
- Flag likely cap-exempt employers (NAICS 6113, or names containing "University", "College" and similar).
- Write one JSON file per SOC code with:
  - the Level I–IV wage thresholds for every area;
  - LCA counts, wage quantiles and level mix per area;
  - the top employers per area and nationwide, with filings, median wage, level mix, new-employment count and USCIS approvals.

A job-title index maps the 4,000 most common LCA job titles to their dominant SOC, plus any alternative SOCs used for at least 5% of that title.

## Method

**1. Wage level.** Your level is the highest OEWS level (I–IV) that your wage meets, for the SOC and area, using the current DOL table. This is the same rule USCIS uses for weighting (8 CFR 214.2(h)(8)(iii)(A)(4)). A wage below Level I counts as Level I in the lottery, and the app warns that an LCA at that wage generally can't be certified on the OEWS table.

**2. Selection odds.** The two steps follow the regulation:
- Step 1 draws the regular cap from all unique registrants.
- Step 2 draws the master's cap from U.S.-master's holders who were *not* drawn in step 1.

Each person enters the pool with weight 1, 2, 3 or 4 by wage level. For a large pool, a weighted draw without replacement selects a weight-*w* person with probability `P = 1 − exp(−w·t)`, where *t* solves `Σ nᵢ (1 − exp(−wᵢ t)) = S`. A master's holder's chance is `P₁ + (1 − P₁)·P₂`. An in-browser **Monte Carlo** button checks this with exact draws (exponential keys).

**3. Checked against DHS.** With DHS's own inputs (320,711 people, level mix 28/55/12/5):
- The app's linear formula reproduces DHS's published **15.29 / 30.58 / 45.9 / 61.16%**.
- The exact formula gives **17.0%** for Level I, matching DHS's own Monte Carlo (15,330 / 89,911 = **17.05%**).

**4. Scenario inputs** (unconfirmed, so they can be switched in the UI):

| Input | Default | Alternatives |
|---|---|---|
| Pool and selections | FY2026 actual: 339k people, 120,141 selected (FY2027 counts are not yet published) | 250k (assumed deterrence effect); DHS baseline |
| Level mix | Calibrated so the model reproduces the published FY2027 selection shares (I 17.8%, III+IV 46.3%): **I 31.9 / II 35.9 / III 22.7 / IV 9.5%** | DHS estimate 28/55/12/5 |
| Wage rule | Current DOL levels | DOL NPRM proposed levels (34/52/70/88th percentile, interpolated; *not in effect*) |

Fixed assumptions:
- U.S. master's share is **66.1%** (FY2027, Proclamation 11069), the same at every level.
- Selections are split 65:20 between the two steps.

## Limitations

- **LCA ≠ hire.** LCAs are filed before hiring, for transfers and extensions as well as new hires, and one LCA can cover several workers. The "New" column counts LCAs marked new employment, which is a better new-grad signal.
- **SOC ambiguity.** "Data Analyst" is filed mostly (74%) as SOC 15-2051 *Data Scientists*, whose wage thresholds are much higher than a generic analyst's. The app shows the SOC mapping and alternatives, so you can switch.
- **Unpublished FY2027 numbers.** Pool size and level mix are scenarios, not facts.
- **Not modeled:**
  - cap-exempt employers (no lottery; flagged in the table);
  - multiple registrations for one person (the lowest level counts);
  - repeat attempts in later years;
  - RFEs or denials after selection;
  - the **$100k proclamation payment** (court-vacated guidance, scope for in-U.S. change of status unconfirmed);
  - the **proposed $103,265 cap fee** (not final).
- **Wage table.** Uses the All Industries table. Universities and research organizations use the lower ACWIA table, but they are usually cap-exempt anyway.
- **USCIS approvals.** The FY2023 bulk file appears incomplete.
- **Translations.** The UI is available in 简体中文, 繁體中文, English, हिन्दी, 한국어, Tiếng Việt, 日本語, Español and Português (`web/i18n.js`). Everything except Chinese and English was machine-assisted and should be reviewed by a native speaker. Any missing string falls back to English, and job titles and employer names stay in English as filed.

## Headline numbers (for slides)

1. **492,941** certified H-1B LCAs in FY2026, filed by **57,704** distinct employers.
2. Only **18%** of all certified H-1B LCAs are at wage **Level I**, but among LCAs for *new employment* (the closest proxy for new grads) it is **30%**. Entry-level hires are exactly the group the weighted lottery disadvantages.
3. Weighted lottery, default scenario. Odds of selection by wage level:

   | | Level I | Level IV |
   |---|---|---|
   | With a U.S. master's | **22%** | **64%** |
   | Without a U.S. master's | **14%** | **46%** |

   Under the old unweighted lottery, the same pool gave everyone **40%** (with a master's) or **27%** (without). A Level I master's holder's odds fall by about **43%** under weighting.
4. FY2027 registrants with a U.S. master's or higher rose to **66.1%**, up from 45.1%. Registrations from the largest IT outsourcing firms fell **92%**, from 24,946 to 2,055 (Proclamation 11069).
5. Demo profiles (default scenario):

   | Profile | SOC | Wage level | Odds (with master's) | What it takes |
   |---|---|---|---|---|
   | Data Analyst · NYC · $85k | 15-2051 Data Scientists | **below Level I** (Level I = $87,256) | **22%** | +$2.3k to reach Level I |
   | Software Engineer · Seattle · $150k | 15-1252 | **Level II** | **40%** | $174,595 for Level III (53%) |
   | Economist · DC · $110k | 19-3011 | **Level I** | **22%** | $133,266 for Level II (40%) |

6. In NYC, **9%** of certified Data Scientist LCAs pay less than $85k. The median is **$140,000**.
7. The model reproduces DHS's own Monte Carlo result for Level I (**17.05%**) to within 0.1 point.

## Repo layout

```
docs/RULES.md          verified rules, with citations and VERIFIED / DERIVED / UNCONFIRMED labels
scripts/build_data.py  raw → web/data
web/                   static app: index.html, style.css, app.js (UI + i18n), model.js (pure model)
data/raw/              downloads (git-ignored)
```
