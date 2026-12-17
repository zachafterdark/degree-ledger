# Degree Ledger

A goal-first static web prototype for evaluating higher-education pathways, not ranking students or universally ranking colleges. Serve `dist/` locally with any static HTTP server, e.g. `python -m http.server 8000 --directory dist`.

## Data provenance
- Institution snapshot: U.S. Department of Education College Scorecard November 2, 2026, [bulk ZIP](https://ed-public-download.scorecard.network/downloads/Most-Recent-Cohorts-Institution_11022026.zip). Processed by `scripts/transform.py`.
- Field-of-study snapshot: October 15, 2026 [bulk ZIP](https://ed-public-download.scorecard.network/downloads/Most-Recent-Cohorts-Field-of-Study_10152026.zip); active-institution rows deduplicated by UNITID, CIP4 and credential, with missing values kept null. Processed by `scripts/transform_fields.py`.
- BEA RPP archive: [RPP.zip](https://apps.bea.gov/regional/zip/RPP.zip), 2023 observations from SARPP and MARPP all-items price parity tables. Processed by `scripts/transform_rpp.py`.
- Historical tuition and admissions: College Scorecard API. Featured institutions have cached observations in `dist/seed-history.json`; others query via API on demand. Native demo key rate limits apply, or users can supply their own key in-session.

## Model
- Effective credit price is fixed at annual reported full-time tuition/fees / 30 reference credits. Modeled total changes with annual credit load and years; actual full-time block pricing and differential tuition can differ.
- Planner models scholarships as a cost reduction, loans as funding rather than costs, and a simplified fixed-rate monthly payment. No tax, interest accrual during school, inflation, or career-placement prediction.
- Goal fit = weighted mean of target attainment scores, capped at 100. Cost ratio is target/cost; earnings and completion are actual/target. Missing measures are excluded and the weighted coverage disclosed; partial scores must not be compared as if fully observed.
- Degree-level earnings use a consistent post-completion horizon, never silently substitute a school-level entry cohort. National field medians and manual salary assumptions are clearly marked. Graduate program tuition needs a manual input; undergraduate cost is a school-wide proxy.

Planner choices and comparison data are browser-local only. Source release data are publicly available aggregate data; no student records or credentials included.

## Goal-first path exploration
A deterministic local matcher connects goal text to fields of study, credential and location. The pathway cards show lower sticker tuition, higher reported earnings and a cost/earnings balance; they are not a universal ranking. Public out-of-state sticker tuition is the default unless the user confirms residency eligibility. Refinements and optional detailed scoring remain available.


Live public prototype: https://degree-ledger.heyzach.chatgpt.site/
