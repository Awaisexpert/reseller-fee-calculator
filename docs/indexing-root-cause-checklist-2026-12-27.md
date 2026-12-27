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
| Weak contextual internal linking | 13 Dec Ahrefs export shows 2–8 inlinks for several pages, but current main was updated 22 Dec and tests now assert homepage links to comparison pages and calculators | **Historical signal; current state unverified until a fresh crawl** |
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
- [x] Add a regression test that every public legacy `.html` page (excluding `index.html`) has exactly one permanent redirect to its clean path.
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



## F. Official guidance applied to this investigation

- Google says a sitemap helps it discover URLs but does not guarantee indexing or improve ranking by itself: https://developers.google.com/search/help/crawling-index-faq
- Google says HTTP 200, crawl access, and indexable content make a page eligible, but do not guarantee indexing: https://developers.google.com/search/docs/essentials/technical
- Google groups similar pages when selecting canonical URLs; not every crawled page is indexed: https://developers.google.com/search/docs/fundamentals/how-search-works
- Google says recrawling can take days to weeks; repeated indexing requests for unchanged URLs do not make Google crawl them faster: https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl
- Google notes that pages may be crawled but not shown if they lack sufficient value or user demand: https://developers.google.com/search/docs/crawling-indexing/troubleshoot-crawling-errors
- Vercel documents that `permanent: true` creates a 308 redirect: https://vercel.com/docs/project-configuration/vercel-json

These sources support the investigation approach; they do not establish the site's exact cause. The cause must be inferred from the site's own GSC, content, redirect, and traffic evidence.

## G. Additional workbook findings — full page-readiness and GEOAI tabs

The 27 December workbook contains a second set of GEOAI-prefixed report tabs in addition to the standard GSC export. These are recorded separately here so they are not accidentally mixed with standard Web performance.

### G1. GEOAI-prefixed collection run

- [x] Final run status: **SUCCESS** (the summary contains an earlier intermediate RUNNING row followed by SUCCESS).
- [x] 283 report rows returned.
- [x] 19 API calls completed.
- [x] 27 pages audited.
- [x] Zero errors recorded.
- The recorded date windows were 27 November–24 December (latest 28 days), 30 October–26 November (previous 28 days), and 26 September–24 December (90-day trend).
- The `web` daily sheet contains 5 impressions and 0 clicks across the 90-day rows; its page comparison shows 0 current-period impressions versus 5 previous-period impressions.
- The `webMultimoda` daily sheet contains 2 impressions and 0 clicks across the 90-day rows.
- The `discover` daily sheet contains 0 impressions and 0 clicks; its page report explicitly says no rows were returned.
- The `web` page comparison shows the five previous-period impressions distributed across two apex homepage URL variants, one legacy eBay `.html` URL, and canonical Etsy and Poshmark URLs. All show zero current-period impressions.
- [ ] Confirm the Apps Script's exact meaning of the `GEOAI`, `webMultimoda`, and `discover` labels before calling any of these “AI Overviews,” “AI Mode,” or generative-AI impressions. The tab names alone do not establish that mapping.
- [ ] Keep these report families separate from standard GSC Web performance and from GA4 referrals.

Additional current OpenSEO GSC API check for the connector's `scope=generativeAi` returned no rows for Web or Discover in the latest 28 days, and one WebMultimodal impression for the HTTP apex homepage. The workbook's `GEOAI` tab names alone do not prove that its `web` or `webMultimoda` tabs represent AI Overviews or AI Mode.

**Interpretation:** The separate report shows very little activity. Keep ordinary Web, WebMultimodal, Discover, and the connector's generativeAi scope separate; do not report the 17 GA4 ChatGPT referral sessions as Google AI Overview traffic.

### G2. URL Inspection discovery fields need a data-quality check

In the 27 December URL Inspection sheet:
- The `Sitemaps` field is blank for all 27 URLs.
- The `Referring URLs` field is blank for 26 URLs; the reseller tax guide alone lists `https://www.reseller-fee-calculator.com/sitemap.xml`.
- The GSC Sitemaps report separately confirms that the www sitemap was submitted and contains 27 URLs.
- Prior review of the Bulk Inspector script shows it maps the API's `sitemap` and `referringUrls` fields; no obvious field-name mapping bug was found.

- [ ] Compare one indexed URL and two crawled-not-indexed URLs in the GSC URL Inspection UI with the spreadsheet.
- [ ] Check whether the UI reports sitemap discovery differently from the URL Inspection API response.
- [ ] Do not conclude that Google has no sitemap or referring-page discovery signal from these fields alone.

### G3. Full 27-page readiness inventory

The following counts come from the workbook's page-readiness audit. “Internal links” and “External links” here are links **leaving each page**; they are not incoming-link counts. Incoming links are listed separately in section A6.

| Canonical page | Visible words | Tables | Outgoing internal links | Outgoing external links |
|---|---:|---:|---:|---:|
| / | 1,249 | 0 | 68 | 0 |
| /reverse-price-calculator | 1,049 | 1 | 33 | 7 |
| /ebay-fee-calculator | 1,644 | 2 | 34 | 1 |
| /poshmark-fee-calculator | 1,307 | 2 | 33 | 1 |
| /mercari-fee-calculator | 1,253 | 2 | 31 | 1 |
| /etsy-fee-calculator | 1,251 | 3 | 33 | 2 |
| /depop-fee-calculator | 1,367 | 2 | 33 | 2 |
| /vinted-fee-calculator | 1,444 | 3 | 42 | 7 |
| /poshmark-vs-ebay | 869 | 1 | 30 | 4 |
| /depop-vs-poshmark | 1,564 | 1 | 37 | 3 |
| /mercari-vs-poshmark | 1,041 | 0 | 30 | 4 |
| /reseller-profit-calculator | 863 | 1 | 31 | 6 |
| /reseller-tax-guide | 1,828 | 1 | 33 | 17 |
| /marketplace-fee-guide | 942 | 1 | 49 | 10 |
| /methodology | 1,013 | 1 | 32 | 11 |
| /reseller-fee-glossary | 1,255 | 0 | 35 | 8 |
| /how-to-price-for-resale | 1,110 | 1 | 38 | 6 |
| /about | 372 | 0 | 33 | 0 |
| /whatnot-fee-calculator | 1,778 | 2 | 16 | 3 |
| /contact | 273 | 0 | 8 | 0 |
| /2026-marketplace-fee-changes | 1,652 | 1 | 19 | 9 |
| /compare-reseller-fees | 763 | 1 | 25 | 8 |
| /ebay-vs-mercari | 825 | 1 | 17 | 2 |
| /etsy-vs-depop | 1,087 | 1 | 18 | 4 |
| /whatnot-vs-ebay | 962 | 1 | 17 | 5 |
| /vinted-vs-depop | 1,060 | 1 | 18 | 10 |
| /facebook-marketplace-vs-ebay | 1,026 | 1 | 19 | 6 |

Additional audit observations:
- All 27 rows show HTTP 200, one H1, a passing canonical check, and no basic technical flags.
- All 27 have zero detected HTML `img` tags in this audit; CSS/background images were not measured. This is an opportunity to assess whether original diagrams or calculator screenshots would help users, not a technical indexing error.
- Contact (273 words) and About (372 words) are utility/trust pages; their counts should not be judged by the same editorial standard as a calculator landing page.
- The 763–869 word range for some comparison/overview pages deserves manual usefulness review, but word count is not a ranking rule and must not trigger automatic expansion.
- The Whatnot calculator has 1,778 visible words but only 16 outgoing internal links in this audit; the incoming-link export separately lists 5 links to it. Review whether its navigation and related links give it enough prominence.
- The reseller tax guide has 17 outgoing external links, the highest in this inventory. Verify that each is a relevant, current primary source and that external citations do not replace original explanation.

### G4. Schema and image notes

- Calculator and comparison pages commonly include BreadcrumbList, WebApplication/Offer, and FAQPage/Question/Answer structured data.
- Guide/resource pages use different schema types (Article, Organization, AboutPage, ContactPage, DefinedTermSet, etc.).
- Visible FAQ content can remain useful. FAQ rich-result eligibility is not a reason to keep or add FAQ markup, and FAQ markup is not an indexing fix.
- [ ] Validate the complete JSON-LD graph on the priority pages after the content audit; preserve accurate WebApplication, Organization, BreadcrumbList, and Article information where appropriate.
- [ ] Assess original visual evidence only where it explains a fee calculation, fee base, or comparison. Do not add decorative stock imagery.



### I4. Internal-link count reconciliation

The Ahrefs link export is dated 13 December, while current main includes changes through 22 December. Current repository tests include:
- Homepage links directly to every published marketplace comparison page.
- Indexed/public page navigation links contextually to the seven dedicated marketplace fee calculators.
- Marketplace calculators link to relevant comparison and pricing resources.

Therefore, some low Ahrefs inlink counts may have improved since the export. Do not add links based only on the old CSV. First obtain a fresh crawl or verify the current source-to-target graph. The current code-level link tests establish that links exist in source; they do not prove Google has recrawled or weighted them.

## H. Revised priority decision

Based on the current GSC page/query data, the priority order is:

1. **Protect the pages already earning search impressions.** Keep the seven marketplace calculators and pair-comparison pages while improving their unique evidence, examples, and search intent. The US three-month report shows demand for eBay, Depop, Mercari, Poshmark, Etsy, Vinted, and selected comparisons.
2. **Complete the URL migration loop.** The 26 legacy redirects are configured in production, but Google’s old-URL inspection snapshots predate the latest production deployment. Resubmit the www sitemap and monitor recrawling; do not rewrite redirect rules without a failed live test.
3. **Review the real overlap candidates.** `/compare-reseller-fees` has no impressions in the latest three-month page report and overlaps the homepage table and fee guide. Decide whether to differentiate or consolidate it after a full content check. Do not consolidate platform calculators or pair comparisons merely because they share a template.
4. **Improve target-market rankings, not just index counts.** US impressions are mostly at average positions around 60–90 and the latest 28-day US report shows only 21 homepage impressions and zero clicks. Stronger page usefulness, primary-source evidence, and legitimate off-site references are needed.
5. **Recheck internal links with a fresh crawl.** The Ahrefs counts are from 13 December; current source/tests have changed since then. Do not add links based only on stale counts.
6. **Resolve reporting gaps.** Confirm the blank URL Inspection sitemap/referring fields and retrieve exact GA4 Page Not Found paths.

No new pages. No mass rewrites. No fee formula changes without official source verification.

## I. Full 27-page intent and overlap review — 27 December

All 27 sitemap pages have now had their page title, H1, main H2 structure, opening copy, and page-readiness metrics reviewed. This is a structural/editorial audit, not yet a sentence-by-sentence semantic similarity calculation.

| Page / group | Primary user intent | Unique value observed | Overlap risk / decision |
|---|---|---|---|
| Homepage | All-in-one reseller fee and profit calculator | Target-profit mode, forward-profit mode, seven-platform comparison, resource links | Primary hub; already indexed. Several dedicated tool pages repeat parts of this functionality. |
| Reverse Price Calculator | Work backward to a target profit or margin | Dedicated reverse form, formula explanation, worked $25-profit example, platform assumptions | **High overlap with homepage target-profit mode.** Keep only if its explanatory depth and search intent are clearly distinct. |
| Reseller Profit Calculator | Calculate forward net payout and profit | Dedicated forward calculator, six-marketplace example, tax/shipping explanation | **High overlap with homepage standard-profit mode.** Needs a distinct task or a clear consolidation decision. |
| Compare Reseller Fees | Quick static fee comparison | Standard-rate table, fee-base notes, best-for column | **High overlap with homepage comparison table and Marketplace Fee Guide.** Strongest candidate for consolidation or a more distinct fee-base matrix. |
| Marketplace Fee Guide | Understand how fee bases and costs differ | Fee-base checklist, common pricing mistakes, platform-policy context | Moderate overlap with comparison hub, but distinct educational purpose; retain if its main content stays focused on fee mechanics. |
| eBay calculator | Calculate eBay category-aware final value fees and profit | Category exceptions, high-value tiers, promoted listings, worked scenarios | Distinct platform calculator. Shared seven-platform comparison module appears on calculator pages and may be redundant. |
| Poshmark calculator | Calculate commission and shipping-discount effects | $2.95 / 20% threshold, order-price fee base, worked scenarios | Distinct platform calculator. |
| Mercari calculator | Calculate 10% seller fee and optional Instant Pay | Buyer-paid shipping fee base, buyer protection distinction, Instant Pay | Distinct platform calculator. |
| Etsy calculator | Calculate listing, transaction, processing, and ad fees | Gift wrap, tax/processing bases, Offsite Ads, worked scenarios | Distinct platform calculator. |
| Depop calculator | Calculate processing and optional Boosted Listing costs | 3.3% + $0.45 processing, 12% Boost, shipping-method distinction | Distinct platform calculator. |
| Vinted calculator | Estimate eligible U.S. personal-sale payout | Explicit U.S. personal-use restriction, buyer-paid fee, no standard seller fee | Distinct but lower commercial relevance for professional U.S. resellers; keep caveat prominent. |
| Whatnot calculator | Calculate category/tier commission and processing | Six category schedules, four-week sales tier, examples | Distinct platform calculator; incoming internal links are low (5 in Ahrefs export). |
| Poshmark vs eBay | Compare threshold commission with eBay category/tax fee base | Specific worked example around Poshmark's $15 threshold | Pair-specific intent; retain if examples and recommendations remain unique. |
| Depop vs Poshmark | Compare processing/Boost with Poshmark commission | Same-order example and shipping/Boost distinctions | Pair-specific intent; retain. |
| Mercari vs Poshmark | Compare seller fee bases and buyer-paid shipping | Distinct fee-base and seller-vs-buyer cost explanation | Pair-specific intent; retain. |
| eBay vs Mercari | Compare category-based eBay fees with Mercari 10% fee | Category/tier and Instant Pay considerations | Pair-specific intent; shorter than several other comparisons; review usefulness, not word count alone. |
| Etsy vs Depop | Compare stacked Etsy charges with Depop processing/Boost | $50 worked example, Offsite Ads and Boost controls | Pair-specific intent; retain. |
| Whatnot vs eBay | Compare tiered Whatnot commission with eBay category fees | Whatnot category/volume inputs and worked example | Pair-specific intent; retain. |
| Vinted vs Depop | Compare personal-sale payout with Depop seller fees | U.S. Vinted account restriction and buyer-fee distinction | Pair-specific intent, but make personal-use scope unmistakable. |
| Facebook Marketplace vs eBay | Compare local pickup and eligible shipped checkout with eBay | Local-versus-shipped method selector and worked example | Distinct intent, but shipped fee uses an explicitly unverified 10% + $0.80 scenario; trust/accuracy review is urgent. Google currently reports URL unknown. |
| How to Price for Resale | Learn a practical resale pricing workflow | Five-step method, $10 COGS / $25 target example, common mistakes | Distinct guide; useful candidate for more contextual links (4 incoming links in Ahrefs export). |
| 2026 Marketplace Fee Changes | Understand confirmed 2026 changes and upcoming 2027 transitions | Dated change log, confirmed vs unchanged fees, Jan 1 2027 Whatnot transition | Distinct time-sensitive guide; only 2 incoming links. Update date and scope when 2027 changes take effect. |
| Reseller Tax Guide | Understand sales tax, 1099-K, income tax, COGS, records | Separate tax concepts and current IRS figures | Distinct high-value guide; maintain official-source accuracy. |
| Methodology | Understand calculation assumptions and formulas | Fee-source verification process, formula, exclusions | Distinct trust/transparency resource; 8 incoming links. |
| Reseller Fee Glossary | Understand fee and pricing terminology | Definitions grouped by fee, shipping, promotion, calculator terms | Distinct reference; 4 incoming links. |
| About | Understand the site and its purpose | Mission, accuracy process, limits | Utility/trust page; not a priority indexing target. |
| Contact | Send corrections or partnership inquiries | Contact details and correction instructions | Utility page; not a priority indexing target. |

### I1. Strongest overlap finding — qualified by GSC demand

The homepage contains a target-profit calculator, a standard/forward-profit calculator, a seven-platform comparison calculator, and a marketplace fee-comparison table. Dedicated pages repeat parts of these tasks:
- `/reverse-price-calculator` overlaps the homepage target-profit mode.
- `/reseller-profit-calculator` overlaps the homepage forward-profit mode.
- `/compare-reseller-fees` overlaps the homepage comparison table and `/marketplace-fee-guide`.

However, the three-month GSC data shows that the dedicated pages are not all disposable duplicates:
- eBay calculator: 36 clean-URL impressions plus 92 legacy `.html` impressions overall.
- Depop calculator: 47 clean-URL impressions.
- Mercari calculator: 33 clean-URL impressions.
- Poshmark calculator: 27 clean-URL impressions plus 10 legacy `.html` impressions.
- Reverse-price calculator: 8 clean-URL impressions plus 19 legacy `.html` impressions; the legacy URL received one click.
- Selected comparison pages also received impressions.
- `/compare-reseller-fees` received no impressions in the three-month page report.
- The query “reseller profit calculator” appeared once on the homepage (average position 29); the dedicated reseller-profit page had four page-level impressions overall but no query rows and no US page-level impressions in the filtered report.

**Decision:** Preserve platform calculators and comparison pages that have demonstrated search demand. Preserve the reverse-price calculator while the old URL redirect is reprocessed. Keep the reseller-profit calculator for now, but clarify its distinct task from the homepage. Treat `/compare-reseller-fees` as the strongest consolidation/differentiation candidate because it has no reported impressions and overlaps two existing destinations.

**Proposed treatment for the consolidated implementation PR:**
1. Keep the homepage as the main all-in-one entry point.
2. Keep the seven platform calculators and pair-comparison pages; improve their distinct, platform-specific evidence rather than removing their shared navigation.
3. Keep the reverse-price calculator and verify that legacy impressions transfer to the clean URL after recrawl.
4. Clarify the reseller-profit page's unique use case and worked example; do not redirect it based on four low-volume impressions alone.
5. Decide whether `/compare-reseller-fees` should become a genuinely deeper fee-base/eligibility comparison or be consolidated into the marketplace fee guide. Verify all fee claims before changing the table.
6. Review the repeated seven-platform comparison module on individual calculators, but do not remove it without confirming the UX and regression-test impact.

### I2. Test coverage gap

The current `tests/site-audit.test.mjs` contains 118 tests, and `tests/content-examples.test.mjs` checks several worked examples and editorial-role distinctions. Existing tests strongly cover:
- HTML metadata, one H1, JSON-LD validity, sitemap and clean URLs.
- Internal link resolution and key page inclusion.
- Calculator fee formulas, reverse/forward parity, rounding, and examples.
- Selected page-specific fee disclosures and source links.

The tests do **not** currently measure:
- Main-content semantic overlap between pages.
- Whether each page maps to a distinct search intent.
- Whether shared comparison modules dominate multiple page bodies.
- Minimum contextual incoming-link coverage for priority URLs.
- Whether a page should remain a standalone indexable destination versus be consolidated.

- [ ] Add a lightweight editorial inventory test or maintained manifest for page intent and primary unique section. Do not use arbitrary word-count thresholds as a substitute for editorial review.
- [ ] Add a test that guards against accidental duplication of large shared page sections, where technically practical.
- [ ] Add an incoming-link coverage check for selected priority URLs after internal-link changes.

### I3. Revised likely explanation

The best-supported working explanation is a **combined selection, authority, and migration-timing problem**:
- The site is young, and its US search positions are mostly low (often around 60–90); the latest 28-day US report shows only 21 impressions on the homepage and zero clicks.
- The homepage and a few standalone tools overlap, but GSC confirms that platform calculators and comparison pages have received search impressions. They should not be mass-consolidated.
- The most obvious low-demand overlap candidate is `/compare-reseller-fees`.
- The legacy `.html` URLs generated many earlier impressions. Their last recorded Google crawls predate the December 21 production deployment containing the permanent redirects; GSC's current old-URL states are therefore stale snapshots.
- The current 28-day query/page report maps all returned query rows to the homepage, while the three-month report shows wider but low-ranking page-level visibility.
- Independent backlink data is unavailable; last saved Ahrefs DR 0.0 is not a Google ranking factor.

The next implementation should preserve pages with proven demand, consolidate only the low-demand redundant comparison hub if full content review supports it, and build legitimate authority. Do not add more pages or inflate word counts.
## F. Change and PR log

| Date | Branch / PR | Scope | Status |
|---|---|---|---|
| 22 Dec 2026 | PR #97 | Poshmark Texas fee-tax correction and calculator event-listener regression | Merged; production READY |
| 27 Dec 2026 | `audit/indexing-root-cause-checklist-2026-12-27` | GSC, GA4, OpenSEO, Ahrefs, page-intent, legacy-URL and redirect-test audit | Checklist and redirect regression test prepared; PR/CI pending |

**Current code-change status:** No fee formulas, page content, canonicals, or production redirect rules have been changed. One CI regression test is being added to guard the existing 26 legacy redirects.
