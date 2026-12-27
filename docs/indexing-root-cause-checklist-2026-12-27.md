# Google Indexing Root-Cause Checklist — 27 December 2026

**Site:** https://www.reseller-fee-calculator.com  
**Repository:** Awaisexpert/reseller-fee-calculator (only)  
**Baseline commit reviewed:** 9f815989f6a7c6ef7c3a265074a618aca77888fa (PR #97 merge)  
**Purpose:** Maintain one evidence-led checklist for diagnosing the site's Crawled – currently not indexed problem. This document supersedes older dated baselines where newer data is available. It is a working investigation, not a promise that every URL should be indexed.

## Executive diagnosis

The current evidence does **not** show a broad technical indexing block. Google successfully crawled 25 URLs, allowed indexing, fetched the pages, and selected the same canonical declared by the site. OpenSEO also crawled all 27 sitemap pages successfully (HTTP 200, indexable) without critical technical findings.

The investigation must therefore concentrate on the quality/selection stage after crawling:
1. Whether each page has a sufficiently distinct purpose and useful information beyond the shared site template.
2. Whether high-value pages are discoverable through meaningful contextual internal links.
3. Whether the site has enough independent reputation, references, and real audience signals.
4. Whether a few pages are lower-value utility/about/contact resources that do not need to be indexed.
5. Whether the sitemap and reporting setup are clean and current.

**Do not assume** that all 25 URLs are duplicates, that every URL must be indexed, or that repeated indexing requests will solve this. The current evidence does not prove one single root cause yet.

## A. Evidence collected

### A1. Google Search Console — latest workbook, 27 December 2026

- [x] Inspected the 27-URL URL Inspection snapshot.
- [x] Confirmed 1 submitted URL indexed (homepage).
- [x] Confirmed 25 URLs are Crawled – currently not indexed.
- [x] Confirmed 1 URL is unknown to Google: `/facebook-marketplace-vs-ebay`.
- [x] For the 25 crawled-not-indexed URLs: robots allowed, indexing allowed, fetch successful, and user-declared canonical matches Google's selected canonical.
- [x] No recorded fetch, robots, noindex, or canonical error explains the 25 URLs.

**Interpretation:** Google has crawled these pages and has not selected them for indexing. This is not the same as “Google has not crawled the pages.” The unknown Facebook comparison URL is a separate discovery/processing case.

### A2. GSC performance — latest 28 days versus previous 28 days

Workbook figures:
- Latest: **1 click / 46 impressions**.
- Previous: **0 clicks / 42 impressions**.
- Main query: `all in one reseller fee calculator` — 14 impressions, 0 clicks, average position 49.5.
- Homepage was the only page with a click.
- Devices: 36 desktop impressions and 10 mobile impressions; the only click was desktop.
- Four legacy `.html` URLs each received one impression (positions 2–5 in this tiny sample). These are legacy redirect URLs, not evidence that extensionless canonicals should be changed.

A connected GSC aggregation previously returned 45 rather than 46 impressions. Use the workbook's 46 for this dated workbook record; the small difference may reflect aggregation or data timing.

**Interpretation:** Search visibility is extremely limited. The average position of the main query is too low to expect meaningful clicks from snippet rewriting alone.

### A3. Sitemap state

- [x] Current repository sitemap contains 27 canonical HTTPS www URLs with extensionless paths.
- [x] Latest `lastmod` in the checked sitemap is 22 December 2026.
- [x] GSC workbook says the www sitemap was last downloaded on 12 December.
- [x] GSC workbook also lists an older apex sitemap with 22 URLs, last downloaded 5 December.
- [ ] In GSC, remove the obsolete apex sitemap submission and retain/resubmit only `https://www.reseller-fee-calculator.com/sitemap.xml`.
- [ ] After resubmission, record the sitemap's processed/download date and any warnings.

**Interpretation:** Sitemap refresh is housekeeping and may help discovery. It does not explain pages that Google has already crawled and declined to index. The sitemap API's indexed count of zero conflicts with URL Inspection showing the homepage indexed; use URL Inspection and the Page indexing report for the relevant status rather than treating that API count as definitive.

### A4. OpenSEO technical audit — 27 December 2026

- [x] 27/27 sitemap pages crawled.
- [x] 27/27 returned HTTP 200.
- [x] 27/27 marked indexable and included in the sitemap.
- [x] No critical technical issues reported.
- [x] No broken-link, duplicate-title, duplicate-meta, or exact-duplicate-content issue flagged.
- [x] One minor issue: Facebook Marketplace vs eBay title length (63 characters).
- [ ] Recheck the title only after the page's intent and title wording are reviewed; do not shorten it mechanically.

**Limit:** A crawler's “no exact duplicate” result does not establish semantic uniqueness or prove Google sees each page as independently valuable. Crawl depth values were mostly null in this sitemap-seeded audit and should not be treated as proof of orphan pages. Lighthouse/Core Web Vitals were not measured by this audit.

### A5. GA4 snapshot — 1–27 December 2026

- Active users: **138**.
- New users: **138**.
- Average active-user engagement time: **11.413 seconds**.
- Events: **650**.
- Sessions by source/medium:
  - Direct / none: 123 sessions, 119 active users.
  - ChatGPT.com / AI-assistant: 17 sessions, 7 active users.
  - Google CPC: 9 sessions, 9 active users.
  - Bing organic: 3 sessions, 1 active user.
  - Google organic: 1 session.
  - Reddit referral: 1 session.
  - Vercel referral: 1 session.
- Homepage: 36 views, 34 active users, bounce rate 0.857.
- Page title “Page Not Found”: 3 views, 1 active user; the export did not include the exact path.
- [ ] Retrieve the exact path(s) behind the Page Not Found title and check whether these were genuine broken URLs, test traffic, or a page-title/reporting artifact.
- [ ] Review engagement and calculator-use events by landing page when a longer time window is available.

**Interpretation:** Organic search traffic is very low. The 11.4-second average engagement is a signal to investigate user experience and landing-page relevance, not proof of why Google chose not to index pages. OpenSEO does not have a live GA4 connection; these figures came from the supplied CSV.

### A6. Ahrefs Site Audit exports — 13 December 2026

Links PDF:
- Internal links: **356**.
- External links (outbound links to other domains): **122**.
- Broken internal links: **0**.
- Broken external links: **0**.

Links CSV:
- 478 HTML href links: 356 internal and 122 external.
- No 4xx/5xx target rows were found in the exported link records.
- Incoming internal links to selected pages were sparse:
  - 2026 marketplace fee changes: 2.
  - Facebook Marketplace vs eBay: 3.
  - How to Price for Resale: 4.
  - Reseller Fee Glossary: 4.
  - About: 5.
  - Whatnot fee calculator: 5.
  - Vinted vs Depop: 5.
  - Whatnot vs eBay: 6.
  - eBay vs Mercari: 6.
  - Etsy vs Depop: 7.
  - Methodology: 8.
  - Contact: 3.
- Main calculator pages generally had 20–24 incoming internal links.
- [ ] Improve contextual internal links to genuinely useful, low-linked pages from relevant existing pages. Do not add repetitive sitewide links or links solely to inflate counts.
- [ ] Re-run link audit after any internal-link changes.

**Important distinction:** 122 external links in this report are outbound references from the site. They are not backlinks/referring domains. Current Ahrefs backlink/API metrics could not be refreshed because the connected plan had insufficient API units. The last saved DR 0.0 is not a Google ranking factor and must not be treated as a direct cause.

### A7. Ahrefs X/Twitter card export — 13 December 2026

- [x] Export lists 12 pages with blank/invalid X card fields.
- [x] Current repository source inspected for Facebook Marketplace vs eBay contains `twitter:card`, title, description, and image tags, despite the older export flag.
- [ ] Re-run this audit before changing any metadata; the report may be stale relative to current source.
- [ ] If still missing, repair social preview metadata in the same consolidated batch.

**Interpretation:** X/Twitter card metadata affects social sharing previews, not Google index eligibility. It is a lower-priority polish item, not an indexing root cause.

### A8. Repository and page-content inspection

- [x] Confirmed the only repository is `Awaisexpert/reseller-fee-calculator`.
- [x] Current main baseline is commit `9f815989f6a7c6ef7c3a265074a618aca77888fa`, the PR #97 merge.
- [x] Sitemap uses clean extensionless canonical URLs; do not reintroduce `.html` links or change canonical strategy without evidence.
- [x] Vercel config and prior production verification remain consistent with the clean URL/apex-to-www setup.
- [x] Repository is static HTML/CSS/JS; no framework migration is justified.
- [x] Site audit CI workflow runs `node --test tests/*.test.mjs` on pull requests targeting main. Push-only workflow triggers currently include main and `fix/**`; PR checks to main still run for other feature branch names.
- [x] Existing tests cover URL/canonical/sitemap/link/schema integrity and numerous calculator calculations.
- [ ] Verify latest CI checks for the audit PR before treating the checklist change as complete.

#### Sampled page differentiation review

Observed main-content word counts from source extraction (approximate, excluding shared header/footer/navigation):
- eBay calculator: 1,533.
- Poshmark calculator: 1,197.
- Whatnot calculator: 1,737.
- Depop vs Poshmark: 1,454.
- Mercari vs Poshmark: 930.
- eBay vs Mercari: 756.
- Poshmark vs eBay: 759.
- Etsy vs Depop: 1,018.
- Whatnot vs eBay: 896.
- Vinted vs Depop: 995.
- Methodology: 898.
- Marketplace fee guide: 831.

Observed differences:
- Calculator pages include platform-specific fee assumptions, official-source references, examples/scenarios, edge cases, and FAQs.
- Comparison pages have distinct pair-specific H1s, calculators, fee bases, examples, and sections.
- Some repeated headings (for example “Related calculators and guides,” “Marketplace calculators,” “Compare marketplaces,” and “Tools and guides”) are shared navigation/footer structures, not proof of duplicated main content.
- The sampled pair pages vary in length and have different decision topics. This is evidence against assuming all comparison pages are exact duplicates.
- Some comparison pages are relatively short (eBay vs Mercari and Poshmark vs eBay are about 750 words); word count alone does not establish thin content.
- Facebook Marketplace vs eBay is a distinct comparison with a calculator and worked example, but part of its shipped-checkout estimate is explicitly described on-page as an unverified 10% + $0.80 scenario. This is a trust/accuracy review priority, not a verified fee correction. Do not change the formula without an official primary source.
- [ ] Complete a full 27-page semantic overlap matrix, comparing main content (not shared navigation/footer), target query intent, examples, fee assumptions, sources, and user task.
- [ ] Map every page to a distinct user question and decide whether it is a primary landing page, supporting resource, or utility page.
- [ ] Check whether any pages compete for the same query intent; consolidate only when genuine overlap is demonstrated.
- [ ] Verify every numeric fee statement against official marketplace sources before changing copy or calculator logic.
- [ ] Review the Facebook Marketplace fee scenario against current official Meta seller documentation and keep uncertainty explicit if a universal public rate cannot be verified.

## B. Root-cause hypotheses — evidence strength

| Hypothesis | Evidence | Status |
|---|---|---|
| Robots/noindex/canonical/HTTP block | GSC and OpenSEO show successful fetch, indexable pages, matching canonicals, HTTP 200 | **Ruled out for the 25 inspected URLs** |
| Sitemap not refreshed | GSC download date behind repository lastmod; old apex sitemap also submitted | **Confirmed housekeeping issue; not sufficient to explain crawled-not-indexed** |
| Weak contextual internal linking | Ahrefs export shows 2–8 inlinks for several useful pages | **Confirmed opportunity; causal impact unproven** |
| Semantic duplication / same search intent | Shared page templates exist, but sampled pages have distinct sections and examples; no complete semantic matrix yet | **Open; must test page by page** |
| Insufficient independent authority/reputation | Low organic clicks; last saved Ahrefs DR 0.0; fresh backlink data unavailable | **Plausible hypothesis; not proven and DR is not a Google factor** |
| Low user engagement | GA4 average engagement 11.4 sec and very little organic traffic | **Signal for UX review; not proof of indexing cause** |
| Social card metadata | Older Ahrefs export flags 12 pages; current source conflicts for at least one page | **Stale/low priority; not an indexing cause** |
| Calculator or fee inaccuracies | Existing tests cover many formulas; Facebook comparison uses an explicitly unverified scenario estimate | **Targeted accuracy review required; do not change rates without official sources** |

## C. Work checklist and sequence

### Phase 1 — Baseline and evidence (mostly complete)
- [x] Latest GSC 27-URL inspection reviewed.
- [x] GSC 28-day performance reviewed.
- [x] Sitemap repository and GSC status compared.
- [x] OpenSEO technical audit reviewed.
- [x] GA4 snapshot reviewed.
- [x] Ahrefs Links PDF and CSV reviewed.
- [x] Ahrefs X/Twitter card export reviewed.
- [x] Current repository tree, sitemap, tests, workflow, and selected page source reviewed.
- [ ] Retrieve exact GA4 Page Not Found paths.
- [ ] Confirm latest GitHub CI run and Vercel preview behavior.

### Phase 2 — Full content and intent audit (in progress)
- [ ] Build a 27-page inventory: canonical URL, page type, target intent/query, GSC status, clicks/impressions, main unique value, worked example, official sources, incoming links, and action.
- [ ] Compare semantic overlap between every calculator, comparison, and guide page.
- [ ] Identify pages that should be indexed versus low-value utility pages that need not be indexed.
- [ ] Flag unsupported, stale, or weakly sourced claims without changing official fee assumptions prematurely.
- [ ] Identify missing contextual links and propose exact source-to-destination placements.
- [ ] Make a keep / improve / consolidate recommendation for each existing URL. No new pages.

### Phase 3 — One consolidated implementation batch (pending audit results)
- [ ] Make only evidence-backed content, title/meta, internal-link, structured-data, or technical changes.
- [ ] Preserve all current extensionless canonicals and legacy redirects.
- [ ] Preserve calculator math unless official fee verification justifies a change.
- [ ] Keep useful visible FAQs; do not rely on FAQ rich results as an indexing tactic.
- [ ] Add or update regression tests for each changed page, link, schema block, or formula.
- [ ] Put all related changes in one feature branch and one PR.
- [ ] Run `node --test tests/*.test.mjs` and review all CI checks.
- [ ] Review one Vercel preview only after the consolidated PR is ready; avoid unnecessary deployments.
- [ ] Do not merge until tests, build, calculations, canonical URLs, and manual preview checks pass.

### Phase 4 — External actions and measurement (pending)
- [ ] In GSC, remove the obsolete apex sitemap submission and retain/resubmit the www sitemap.
- [ ] Inspect the Page indexing report after Google processes the sitemap; do not repeatedly request indexing for unchanged URLs.
- [ ] Build legitimate, relevant references from reseller communities, seller resources, and partners; no paid/spam links.
- [ ] Track GSC clicks, impressions, CTR, average position, indexed priority URLs, and Bing performance on a consistent 28-day basis.
- [ ] Recheck the 25 URL statuses after Google has had time to recrawl; record changes rather than promising an indexing date.
- [ ] Keep the existing no-new-pages gate until GSC shows meaningful clicks, unless the owner explicitly overrides it.

## D. What we will not do

- Do not rewrite all 27 pages simply because Google has not indexed them.
- Do not add pages to increase sitemap size.
- Do not remove correct `.html` redirects or change clean canonical URLs.
- Do not request indexing repeatedly for unchanged pages.
- Do not treat a sitemap submission, IndexNow notification, meta-description rewrite, FAQ schema, social card, Ahrefs DR, or word-count target as a guaranteed indexing fix.
- Do not alter fee rates or tax calculations without current official primary-source verification.
- Do not claim 100% indexing is necessary; prioritize pages that provide distinct search value.

## E. Counter-ideas and higher-leverage opportunities

1. **Prioritize a smaller set of genuinely useful landing pages.** The homepage and core platform calculators are the strongest candidates. Supporting/about/contact pages do not all need to be indexed for the site to succeed.
2. **Use the calculator as the proof, not generic article volume.** Each important page should make it easy to reproduce a fee estimate from stated inputs, see the fee base, and verify the official source.
3. **Build real topical references.** A small number of genuine mentions from reseller education resources or seller communities may be more valuable than another round of low-impact metadata edits.

## F. Change and PR log

| Date | Branch / PR | Scope | Status |
|---|---|---|---|
| 22 Dec 2026 | PR #97 | Poshmark Texas fee-tax correction and calculator event-listener regression | Merged; production READY |
| 27 Dec 2026 | `audit/indexing-root-cause-checklist-2026-12-27` | Evidence-led indexing root-cause checklist | Branch created; checklist documentation in progress |

**Current code-change status:** No fee formulas, page content, canonicals, redirects, or production files have been changed as part of this investigation yet.
