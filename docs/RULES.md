# H-1B cap rules as of December 7, 2026: what is verified and what is modeled

> **Not legal advice.** This is a summary of public primary sources, written for a student data project. Rules change often, and some of the rules below are being challenged in court. Ask a qualified immigration attorney or your school's international student office before you act on any of it.

Sources: USCIS pages, the Federal Register (FR, read through the FR API and the GovInfo mirror), and DOL/OFLC pages. All were accessed Dec 7, 2026. Every line below is labeled **VERIFIED** (from a primary source), **DERIVED** (our calculation from verified numbers), or **UNCONFIRMED → toggle** (the app models it as a scenario switch).

---

## 1. The cap and the two-step selection

| Item | Status | Detail |
|---|---|---|
| Regular cap | VERIFIED (statute, INA 214(g)(1)(A)) | 65,000 per fiscal year, minus set-asides (H-1B1 Chile/Singapore). |
| Advanced-degree ("master's") exemption | VERIFIED (INA 214(g)(5)(C)) | 20,000 for holders of a U.S. master's or higher degree. |
| Selection order | VERIFIED (8 CFR 214.2(h)(8)(iii)(A)(5)–(6), as amended by 90 FR 60864) | **Step 1:** USCIS selects enough unique beneficiaries to meet the regular cap, from *all* registrations, U.S. master's holders included. **Step 2:** USCIS selects enough to meet the 20,000 exemption, only from U.S.-master's beneficiaries who were *not* selected in step 1. The weighting applies in both steps. |
| Reserve and later rounds | VERIFIED (8 CFR 214.2(h)(8)(iii)(A)(7)) | Unselected registrations stay "on reserve" and can be picked in later rounds if USCIS needs more filings. |
| FY2027 caps reached | VERIFIED ([USCIS H-1B Cap Season](https://www.uscis.gov/working-in-the-united-states/temporary-workers/h-1b-specialty-occupations/h-1b-cap-season), updated 11/09/2026) | "USCIS has received enough petitions to reach" the regular cap and the master's cap for FY 2027. |

## 2. Weighted selection (in effect from FY2027)

**Source:** DHS final rule, *Weighted Selection Process for Registrants and Petitioners Seeking To File Cap-Subject H-1B Petitions*, [90 FR 60864](https://www.federalregister.gov/documents/2025/12/29/2025-23853/weighted-selection-process-for-registrants-and-petitioners-seeking-to-file-cap-subject-h-1b), published Dec 29, 2025, effective **Feb 27, 2026**. It applied to the FY2027 season (registration Mar 4–19, 2026) and was confirmed in use by Proclamation 11069 (91 FR 60497).

| Item | Status | Detail |
|---|---|---|
| Weights | VERIFIED (new 8 CFR 214.2(h)(8)(iii)(A)(4)(ii)) | Each unique beneficiary enters the pool **Level IV = 4 times, Level III = 3, Level II = 2, Level I = 1**. |
| Which level counts | VERIFIED | The **highest OEWS wage level that the offered wage equals or exceeds**, for the SOC code and area of intended employment. The OEWS wage data are locked in as of the registration date. |
| Wage below Level I | VERIFIED | If the wage is below OEWS Level I (for example, set from a private survey), the registrant must select **Level I**. |
| Multiple worksites or a wage range | VERIFIED | The **lowest** applicable level counts, and the **bottom** of a range counts. |
| Multiple registrations for one person | VERIFIED | USCIS assigns the beneficiary the **lowest** level among all registrations filed for them. |
| One count per person | VERIFIED (USCIS cap season page) | A beneficiary counts once toward the numbers, however many times they appear in the pool. |
| DHS's own projection | VERIFIED (final rule, preamble, Table 13 of the NPRM) | Based on 320,711 unique beneficiaries (5-year average) and a level mix of **I 28% / II 55% / III 12% / IV 5%** (from cap petitions), DHS projected selection probabilities of **I 15.29%, II 30.58%, III ≈45.9%, IV 61.16%**, against ≈29.6% for everyone under the old random lottery. |

## 3. Registration history (USCIS)

Source: [USCIS H-1B Electronic Registration Process](https://www.uscis.gov/working-in-the-united-states/temporary-workers/h-1b-specialty-occupations/h-1b-electronic-registration-process), "Historical Data", page updated 09/21/2026.

| Cap FY | Eligible registrations | Unique beneficiaries (approx.) | Selected registrations | Selected ÷ eligible (DERIVED) |
|---|---|---|---|---|
| 2021 | 269,424 | – | 124,415 | 46.2% |
| 2022 | 301,447 | – | 131,924 | 43.8% |
| 2023 | 474,421 | – | 127,600 | 26.9% |
| 2024 | 758,994 | – | 188,400 | 24.8% |
| 2025 | 470,342 | ≈442,000 | 135,137 | 28.7% |
| 2026 | 343,981 | ≈339,000 | 120,141 | 34.9% |
| 2027 | **not yet published** | **not yet published** | **not yet published** | – |

**FY2027 partial facts (VERIFIED, Proclamation 11069, [91 FR 60497](https://www.govinfo.gov/content/pkg/FR-2026-09-23/html/2026-19554.htm), Sep 23, 2026):**
- Registrations for beneficiaries with at least a U.S. master's degree were **66.1%** of registrants in FY2027, up from 45.1% in FY2026.
- Of FY2027 selections, wage Levels III+IV were **≈46.3%** and Level I was **≈17.8%**, so Level II was ≈35.9% (DERIVED).
- Registrations by the largest IT staffing and outsourcing firms fell from 24,946 to 2,055.

**UNCONFIRMED → toggle:** the FY2027 pool size and the number selected. The app's default scenario uses the FY2026 values (≈339,000 unique beneficiaries, ≈120,141 selections). A "smaller pool" scenario uses 250,000, a guess at the deterrent effect of the $100k fee and weighting. That figure is an assumption, not a published number.

**DERIVED level mix of FY2027 registrants**, for the default scenario: we calibrate the registrant mix by fixed-point iteration so that *this app's model*, with the FY2026 pool (339k people, 120,141 selections, 66.1% master's), reproduces the published FY2027 selection shares exactly (I 17.8%, II 35.9%, III+IV 46.3%). Registrants at Level III and IV are assumed to be in a 12:5 ratio, as in DHS's petition mix. The result is **I 31.9% / II 35.9% / III 22.7% / IV 9.5%**. This is an approximation, and the app shows it as one assumption. A DHS-mix scenario (28/55/12/5) is also offered.

**Model check (DERIVED):** with DHS's inputs (320,711 people, 28/55/12/5 mix), the app's simple linear formula reproduces DHS's published 15.29 / 30.58 / 45.9 / 61.16%. The app's default formula for weighted draws without replacement gives **17.0%** for Level I. That matches DHS's own Monte Carlo result (15,330 selected of 89,911 = **17.05%**), which the final rule describes as "slightly higher" than the linear figure.

## 4. Fees

| Fee | Status | Amount, and who pays |
|---|---|---|
| Registration fee | VERIFIED (USCIS) | **$215** per registration (FY2027). Paid by the employer. |
| I-129 H-1B petition and Asylum Program Fee | VERIFIED ([G-1055](https://www.uscis.gov/sites/default/files/document/forms/g-1055.pdf)) | $780 ($460 for small employers and nonprofits). Asylum Program Fee $600 ($300 small, $0 nonprofit). Optional premium processing, raised Mar 1, 2026 (91 FR, doc 2026-00321). |
| **$100,000 payment** (Proclamation 10973, Sep 19, 2025) | VERIFIED as policy, **UNCERTAIN in force → toggle** | Required for new H-1B petitions filed on or after Sep 21, 2025 for beneficiaries **outside the U.S.** who must be admitted, for example through consular processing. **Extended to Sep 21, 2027** by Proclamation 11069 (Sep 18, 2026). **However**, on **Jun 8, 2026** the U.S. District Court for the District of Massachusetts *vacated* DHS's implementing guidance (*State of California v. Mullin*, 1:25-cv-13829), and on **Jul 24, 2026** the First Circuit denied a stay. USCIS says it "will comply with the court's order" but "still plans to collect" the payment if the order is lifted. *For an F-1 student changing status inside the U.S.*, the proclamation's text targets beneficiaries "currently outside the United States" who must seek admission. We **cannot confirm** the current treatment from primary sources, so the app shows it as a toggle with "likely not applicable to in-U.S. change of status" as the default, and does not count it in the odds. |
| Proposed $103,265 cap petition fee | VERIFIED as **proposed only** | DHS NPRM *Fee for Certain H-1B Petitions*, [91 FR 54817](https://www.federalregister.gov/documents/2026/08/25/2026-17324/fee-for-certain-h-1b-petitions) (Aug 25, 2026; comments closed Sep 24, 2026). It would apply to **all cap-subject petitions, master's included**, on top of any proclamation payment. **No final rule** was found in the FR as of Dec 7, 2026. Shown in the app as a "proposed" cost note only. |
| 9-11 Response and Biometric Entry-Exit Fee | VERIFIED final (doc 2026-16231, effective Sep 9, 2026) | Applies to certain large H-1B/L-1-dependent employers. Not modeled. |

## 5. Wage levels (DOL / OFLC)

| Item | Status | Detail |
|---|---|---|
| Current computation | VERIFIED (described in DOL NPRM 91 FR 15454) | The four OEWS levels sit at roughly the **17th / 34th / 50th / 67th percentiles** of the local wage distribution for the occupation. |
| Wage table used | VERIFIED | OFLC wage year **July 2026 – June 2027** (`OFLC_Wages_2026-27.zip`, [flag.dol.gov](https://flag.dol.gov/wage-data/wage-data-downloads), file dated Jul 1, 2026). `ALC_Export.csv` holds the All-Industry levels (hourly); `EDC_Export.csv` holds the ACWIA (higher-education and research) levels. |
| Proposed new levels | VERIFIED as **proposed only** → toggle | DOL NPRM *Improving Wage Protections…*, [91 FR 15454](https://www.federalregister.gov/documents/2026/03/27/2026-06017/improving-wage-protections-for-the-temporary-and-permanent-employment-of-certain-foreign-nationals) (Mar 27, 2026; comments closed May 26, 2026). It would move the levels to the **34th / 52nd / 70th / 88th** percentiles. **No final rule** was found as of Dec 7, 2026. In the app, a toggle re-scores your wage against approximate proposed thresholds, interpolated from the current four levels (see METHOD in the README). |

## 6. What the app models and what it does not

The app models:
- Your wage level, from the current OFLC table for your SOC code and area.
- Your probability of selection under weighted selection, with the two steps (regular cap, then the master's exemption).
- Scenario toggles: pool size, level mix, the proposed DOL levels, and the $100k payment note.

The app does not model:
- Cap-exempt employers (universities, affiliated nonprofits, nonprofit or government research organizations). They are **not subject to the lottery**, and the app flags this.
- OPT or STEM OPT timelines, the number of attempts you get, or employer willingness to register.
- Approval or denial after selection, or RFEs.
- Multiple registrations for the same person, which take the lowest level.
- Whether the employer's LCA wage level will match the level you compute.
