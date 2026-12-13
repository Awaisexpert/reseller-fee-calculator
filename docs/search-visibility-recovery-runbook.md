# Search visibility recovery runbook

**Site:** https://www.reseller-fee-calculator.com  
**Repository:** Awaisexpert/reseller-fee-calculator  
**Canonical host:** https://www.reseller-fee-calculator.com/  
**Last audit evidence reviewed:** 13 December 2026

This runbook is for improving organic traffic through measured Google and Bing diagnosis. It is not a plan to publish more pages by default.

## Current evidence and what it means

### Google Search Console baseline (historical)

The latest GSC figures available in the project history are for **10 November–7 December 2026**:

- 1 click from 54 impressions; CTR 1.85%.
- Homepage average position: 49.37.
- United States: 34 impressions, 0 clicks, average position 61.12.
- Query `all in one reseller fee calculator`: 16 impressions, average position 59.06, 0 clicks.
- 25 URLs in **Crawled – currently not indexed** (11 pending and 14 failed in the reported breakdown).
- 7 redirect errors and 5 URLs classified as **Page with redirect**.

These figures are a dated baseline, not current performance. At positions around 49–61, low clicks are primarily a visibility/ranking problem; rewriting descriptions alone cannot solve it.

### Bing Webmaster Tools baseline (historical)

The latest Bing figures retained in the project history were 79 impressions and 3 clicks across 27 URLs. The homepage accounted for 70 impressions and 2 clicks; `/how-to-price-for-resale` had 5 impressions and 1 click. The apex and www homepages were reported indexed, and the homepage Live URL test was eligible.

The reporting period for these figures is not retained in the current notes. Do not treat them as a current 28-day report.

### Ahrefs Site Audit exports reviewed on 13 December 2026

- 27 HTML pages were listed; all returned HTTP 200 in the Pages export.
- The Links PDF reported 356 internal links, 122 external links, zero broken internal links, and zero broken external links.
- The sitemap contained 27 canonical www URLs.
- Internal links to several secondary pages were sparse: 2026 fee-changes page (2), Facebook Marketplace vs eBay (3), Whatnot fee calculator (5), Vinted vs Depop (5), Whatnot vs eBay (6), and Etsy vs Depop (7). Core calculator pages generally had 20–24 incoming links.
- Ten pages in the Meta Description export had descriptions between 161 and 191 characters.
- Twelve pages in the X/Twitter report were missing a valid X card.

Interpretation:
- The crawl does **not** show a broken-link or widespread HTTP-availability problem in this export.
- Thin internal-link paths to selected comparison/resource pages are an opportunity, but link counts alone do not prove an indexing cause.
- Long meta descriptions can be rewritten for clearer snippets, but description length is not a direct ranking fix.
- Missing X cards affect social previews, not Google/Bing index eligibility.

## Priority order

### 1. Get a fresh search-performance baseline

Export from GSC for the latest complete 28 days and the preceding 28 days:

- Performance > Search results > Queries.
- Performance > Search results > Pages.
- Include clicks, impressions, CTR, average position, country, device, and search type.
- Keep the same property and search type when comparing periods.

Export from Bing Webmaster Tools:

- Search Performance for the latest 28 days and preceding 28 days.
- Index Explorer and URL Inspection results for canonical calculator pages.
- Sitemap status, crawl information, and crawl errors.
- IndexNow submission history where available.

Do not combine Ahrefs estimated traffic with actual GSC/Bing clicks.

### 2. Resolve indexing by exact URL reason

For each important canonical page, record:

- Submitted sitemap status.
- Last crawl and crawl result.
- Indexing allowed and robots.txt status.
- User-declared canonical and Google-selected canonical.
- Final URL after redirects and final HTTP status.
- Whether the page is useful, distinct, and internally linked.

Prioritize the primary calculator pages and the homepage. For the 25 historical crawled-not-indexed URLs and 7 historical redirect errors, obtain the exact URL lists before changing redirects or requesting indexing. Do not guess which URLs caused the counts.

### 3. Protect the extensionless URL migration

The sitemap should contain only canonical HTTPS www extensionless URLs. Old `.html` URLs should permanently redirect to their exact extensionless equivalents, ideally in one hop, and the destination should return HTTP 200 with a self-referencing canonical.

Do not remove old redirects simply because Search Console labels old URLs as Page with redirect; that classification is expected when a legacy URL redirects correctly. Fix only confirmed redirect errors, loops, chains, or mismatched destinations.

### 4. Improve existing pages using query evidence

For pages that receive impressions but rank poorly:

- Match the page's title, H1, opening answer, and calculator to the actual query intent.
- Put the fee result/formula and a concise, accurate fee breakdown near the top.
- Show the assumptions, effective date, and official fee sources next to the estimate.
- Add a worked example and explain what the calculator excludes.
- Make each comparison page answer a distinct comparison question; avoid near-duplicate boilerplate.
- Add contextual internal links from relevant high-authority site pages to useful pages with low inlink counts.

Do not create new pages until GSC confirms organic clicks, unless the project owner explicitly overrides that gate.

### 5. Improve click-through only where impressions exist

Use GSC page/query data to identify pages with meaningful impressions and positions where a snippet change could help. Write concise, specific titles and meta descriptions that accurately summarize the page. Google may generate a different snippet; do not promise exact display.

### 6. Bing discovery and indexing

The repository's IndexNow workflow now submits only the canonical URLs corresponding to changed HTML files when those changes reach main. A manual workflow dispatch can submit the current sitemap URL list for an intentional bulk refresh; avoid repeating bulk submissions for unchanged pages. IndexNow is a notification mechanism; it does not guarantee indexing or replace Bing Webmaster Tools diagnostics.

In Bing Webmaster Tools, confirm the sitemap is processed and inspect any affected URLs. Do not repeatedly submit unchanged URLs without a reason.

## Monthly reporting template

Record one row per month:

| Metric | Google | Bing |
|---|---:|---:|
| Clicks |  |  |
| Impressions |  |  |
| CTR |  |  |
| Average position |  |  |
| Indexed canonical pages |  |  |
| Not-indexed important pages |  |  |
| Sitemap status |  |  |
| Crawl/redirect errors |  |  |
| Top query/page gaining clicks |  |  |
| Top query/page losing visibility |  |  |

For each code change, record the feature branch, PR, changed URLs, test results, merge date, and the next 28-day comparison window.

## Release and governance

- Use only the `Awaisexpert/reseller-fee-calculator` repository.
- Never commit directly to main; use one feature branch and one consolidated PR per batch.
- Do not change marketplace fee constants without official primary-source verification.
- Run the complete site audit tests before recommending merge.
- Avoid unnecessary Vercel deployments. A docs/workflow-only change should not trigger a production deployment.
- Keep Google canonical URLs and existing ranking signals stable while improving Bing and AI discoverability.
