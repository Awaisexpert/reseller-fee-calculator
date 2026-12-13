# Search Growth and AI Visibility Plan — 13 December 2026

## Purpose

This plan combines the latest available Google Search Console (GSC) Run D workbook, the 13 December Bing Site Explorer export, and a review of the current repository. It is a working implementation plan, not a claim that rankings or indexing will improve automatically.

Repository governance:
- Repository: `Awaisexpert/reseller-fee-calculator` only.
- All code changes must be made on a feature branch and reviewed through one consolidated pull request.
- Do not add new pages until GSC confirms meaningful search clicks.
- Verify all marketplace fee and tax claims against official primary sources before changing calculator formulas or fee data.

## 1. Baseline from supplied reports

### Google Search Console — Run D

Reporting windows:
- Latest: 13 November–10 December 2026.
- Previous: 16 October–12 November 2026.

Latest performance:
- 1 click, 50 impressions, 2.00% CTR.
- Previous period: 0 clicks, 67 impressions, 0% CTR.
- The daily-export impression-weighted position calculation is 53.50 latest versus 43.69 previous. Treat this as a calculated directional metric, not a replacement for GSC's own aggregation.

Search intent:
- `all in one reseller fee calculator`: 21 impressions, 0 clicks, average position 52.33; mapped to the homepage.
- Other recorded queries have only one or two impressions each and are too small to support major targeting decisions.

Top pages:
- Homepage: 50 impressions, 1 click.
- Old `.html` versions of Depop vs Poshmark, eBay, Etsy, reseller tax guide, and Vinted calculator collectively received 8 impressions and no clicks in this window. Their reported average positions are based on very small samples and should not be interpreted as stable rankings.

Index inspection:
- 27 URLs inspected: 1 submitted and indexed, 21 crawled but currently not indexed, 5 unknown to Google.
- The 21 crawled-not-indexed URLs were allowed by robots, indexing allowed, successfully fetched, and had matching user and Google canonicals in this inspection snapshot.
- The five unknown URLs are the comparison pages `/ebay-vs-mercari`, `/etsy-vs-depop`, `/facebook-marketplace-vs-ebay`, `/vinted-vs-depop`, and `/whatnot-vs-ebay`. They are listed in the current sitemap; recheck after another crawl rather than repeatedly submitting them.

Sitemaps:
- The current www sitemap reports 27 submitted URLs and zero warnings/errors.
- The older apex sitemap reports 22 submitted URLs and zero warnings/errors.
- Both API sitemap content summaries report zero indexed. This conflicts with the individually indexed homepage and must be compared with the GSC interface; do not infer that the current sitemap has failed.

### Bing — 13 December 2026 export

- 86 impressions and 3 clicks across the exported URLs.
- Homepage (apex URL): 75 impressions, 2 clicks.
- `/how-to-price-for-resale`: 6 impressions, 1 click.
- Exported status counts include 16 HTTP 200, 2 HTTP 304, 7 HTTP 308, 1 HTTP 404, and 1 status code 0.
- The reported `/contact` 404 conflicts with the GSC canonical www inspection, which was successfully fetched. Check exact host/path and current live response before changing routes.
- The seven 308 responses may be intentional old-.html or apex-to-www redirects. Validate destinations; do not remove correct permanent redirects.

## 2. Five latest opportunities — adopted into the plan

### Opportunity 1 — Automate Google generative-AI performance reporting

Google announced on 9 December 2026 that Search Analytics API now accepts optional `scope: "generativeAi"`. It returns clicks, impressions, and CTR for generative-AI Search/Discover experiences, with supported breakdowns such as page, country, device, and date. Historical data begins 18 May 2026.

Implementation requirements:
- Add a separate `Generative_AI_Performance` report to the existing GSC Apps Script workflow.
- Query the same verified domain property and report windows used for standard GSC data.
- Keep this dataset separate from ordinary Web performance to avoid double-counting.
- Do not expect average position or individual query rows in this scope; Google says those are not included.
- An empty response means no rows were returned for the selected period, not that the API failed.
- Log API errors in the existing Errors tab and preserve the current run naming convention.

Example Search Analytics request body:

```json
{
  "startDate": "2026-11-13",
  "endDate": "2026-12-10",
  "type": "web",
  "scope": "generativeAi",
  "dimensions": ["page"],
  "rowLimit": 25000
}
```

The integration must be tested in the existing Apps Script project before being treated as complete. This repository plan does not claim that the user's live Apps Script has been modified.

Official source: https://developers.google.com/search/blog/2026/12/search-console-api-ai-platforms

### Opportunity 2 — Make calculator evidence genuinely distinctive

Prioritize existing pages rather than publishing more articles:
- Add reproducible worked scenarios using clearly stated item cost, sale price, shipping, fee base, category, and optional promotion assumptions.
- Show the fee breakdown and net proceeds, not only a generic explanation.
- Link each worked scenario to the relevant calculator and methodology.
- Label estimates and exclusions plainly.
- Only publish a numerical example after the underlying fee assumptions have been checked against official marketplace sources.

Initial priority pages:
1. Homepage — the only GSC page with clicks in Run D and the page receiving the main all-in-one query impressions.
2. How to Price for Resale — already earned a Bing click.
3. Marketplace Fee Guide — central source for platform comparisons.
4. Existing comparison pages — add distinct scenarios only where they answer a real platform-specific decision.

### Opportunity 3 — Measure AI query groups and impression share

Google's 1 December Search Console update introduced generative-AI query groups and impression-share ranges in the Insights interface, alongside AI clicks, impressions, and CTR in the AI performance reports.

Implementation:
- Add a manual monthly review of the Search Console Insights AI query-groups card, where available for this property.
- Record query-group label, impressions, impression-share band, date captured, and related existing page.
- Do not fabricate individual queries: Google groups semantically similar queries and does not expose the individual queries in this report.
- Do not claim this query-group view is available through the Search Analytics API unless Google documents an API endpoint for it.

Official source: https://developers.google.com/search/blog/2026/12/search-generative-ai-insights

### Opportunity 4 — Add useful original visual evidence to existing pages

Use original, current calculator screenshots or annotated fee-breakdown diagrams only when they explain a calculation:
- One visual for forward versus reverse pricing.
- One annotated example showing how marketplace fee bases change the payout.
- Short, accessible captions and descriptive alt text.
- Keep visuals lightweight, responsive, and below-the-fold where they do not help the initial task.
- Do not use stock imagery as a substitute for evidence and do not add visual assets merely for decoration.

Google's current AI Search guidance encourages unique, non-commodity content and useful media where it helps users; it does not promise ranking gains from adding images.

Official source: https://developers.google.com/search/blog/2026/12/the-ai-search-conversation

### Opportunity 5 — Reassess FAQ structured data without deleting useful FAQs

Google ended FAQ rich results in Search on 7 May 2026. Visible FAQs can still help visitors, but FAQPage markup should no longer be treated as a Google rich-result opportunity.

Implementation:
- Keep useful visible FAQ content.
- Inventory FAQPage JSON-LD across the existing pages.
- Validate other schema types independently (WebSite, Organization, WebApplication, BreadcrumbList where applicable).
- Remove FAQPage markup only where it has no other justified consumer and after checking the full site; do not remove visible FAQs.
- Do not replace it with unsupported schema or promise a rich result.

Official source: https://developers.google.com/search/updates

## 3. Additional high-priority actions from the audit

1. Investigate the Bing `/contact` 404 and status-code-0 URL against the exact canonical www destinations.
2. Verify all old `.html` routes resolve directly to their corresponding extensionless canonical URL and avoid redirect chains.
3. Compare the apex sitemap property and www sitemap property in GSC. Preserve the existing apex-to-www 308 redirect.
4. Review the 21 crawled-not-indexed pages for page-specific usefulness, originality, search intent, and overlap. Technical fetch/canonical checks alone do not prove content quality is the cause.
5. Strengthen existing internal links only where a user would naturally need the destination. Do not add repetitive sitewide links to every page.
6. Review desktop and mobile calculator usability; the Run D device data is 41 desktop impressions and 9 mobile impressions, with one desktop click. This is a small sample, not evidence that mobile UX is broken.

## 4. Work sequencing and acceptance criteria

### Batch A — Measurement
- Implement the generative-AI API query in the user's existing Apps Script source.
- Add a separate output tab and error handling.
- Compare the API response with the Search Console UI for the same property/date range.
- Verify empty-result handling and repeat-run naming.

### Batch B — Existing-page usefulness
- Rewrite/expand only content supported by search intent and official fee sources.
- Add transparent, reproducible worked examples.
- Keep existing URLs and canonical structure.
- Do not create new pages.

### Batch C — Technical verification
- Confirm contact and status-code-0 URLs.
- Validate redirect destinations and sitemap property alignment.
- Validate structured data and internal links.
- Run the full repository test/build suite and calculator edge cases.

A single consolidated PR should contain related repository changes after the implementation is ready. Do not merge until CI, build, calculation tests, and preview checks pass.

## 5. Governance and status

- Latest completed PR before this plan: #83, merged.
- This plan is being added on a feature branch; main is not edited directly.
- No marketplace fee rates or tax rules are changed by this plan.
- No new pages are authorized.
- No production deployment is triggered by this plan.
- External account actions (GSC UI review and editing/running the Apps Script project) remain separate until the source script is available for a safe complete replacement.

## 6. Official references

- Google Search Console API generative-AI data, 9 December 2026: https://developers.google.com/search/blog/2026/12/search-console-api-ai-platforms
- Search generative-AI insights, 1 December 2026: https://developers.google.com/search/blog/2026/12/search-generative-ai-insights
- Google guidance on the AI Search conversation, 1 December 2026: https://developers.google.com/search/blog/2026/12/the-ai-search-conversation
- Google Search documentation updates, including FAQ rich-result deprecation: https://developers.google.com/search/updates
