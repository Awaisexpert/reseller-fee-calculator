import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";
import vm from "node:vm";

const root = process.cwd();
const htmlFiles = readdirSync(root).filter((name) => name.endsWith(".html"));
const publicHtmlFiles = htmlFiles.filter((name) => name !== "404.html");

function localFileForUrl(rawUrl) {
  const pathname = decodeURIComponent(rawUrl.split(/[?#]/, 1)[0] || "/");
  if (pathname === "/") return join(root, "index.html");
  const relative = pathname.replace(/^\/+/, "").replace(/\/$/, "");
  const direct = join(root, relative);
  if (existsSync(direct)) return direct;
  if (!extname(relative)) return join(root, relative + ".html");
  return direct;
}

test("all public pages have canonical metadata, a description, and one H1", () => {
  for (const file of publicHtmlFiles) {
    const html = readFileSync(join(root, file), "utf8");
    assert.match(html, /<title>[^<]+<\/title>/i, file + " title");
    assert.match(html, /<meta\s+name=["']description["']\s+content=["'][^"']+["']/i, file + " description");
    assert.match(html, /<link\s+rel=["']canonical["']\s+href=["']https:\/\/www\.reseller-fee-calculator\.com(?:\/[^"']*)?["']/i, file + " canonical");
    assert.equal((html.match(/<h1\b/gi) || []).length, 1, file + " must have one H1");
    assert.match(html, /<meta\s+name=["']robots["']\s+content=["']index,follow/i, file + " must be indexable");
    assert.match(html, /app\.js\?v=[0-9-]+/, file + " must load the cache-busted calculator script");
  }
});

test("every JSON-LD block is valid JSON", () => {
  for (const file of htmlFiles) {
    const html = readFileSync(join(root, file), "utf8");
    for (const match of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
      assert.doesNotThrow(() => JSON.parse(match[1]), file + " JSON-LD");
    }
  }
});

test("sitemap is valid, unique, canonical, and covers every public HTML page", () => {
  const xml = readFileSync(join(root, "sitemap.xml"), "utf8");
  assert.match(xml, /<urlset\b[^>]*xmlns=["']http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9["']/i);
  const urls = [...xml.matchAll(/<loc>(https:\/\/www\.reseller-fee-calculator\.com[^<]*)<\/loc>/g)].map((m) => m[1]);
  assert.ok(urls.length > 0, "sitemap must contain URLs");
  assert.equal(new Set(urls).size, urls.length, "sitemap URLs must be unique");
  const mappedFiles = new Set();
  for (const url of urls) {
    const pathname = new URL(url).pathname;
    assert.ok(existsSync(localFileForUrl(pathname)), "sitemap URL has no source file: " + url);
    mappedFiles.add(pathname === "/" ? "index.html" : pathname.replace(/^\//, "") + ".html");
  }
  for (const file of publicHtmlFiles) {
    assert.ok(mappedFiles.has(file), "public page missing from sitemap: " + file);
  }
});

test("all internal root-relative links resolve to a repository file", () => {
  for (const file of htmlFiles) {
    const html = readFileSync(join(root, file), "utf8");
    for (const match of html.matchAll(/\bhref=["']([^"']+)["']/gi)) {
      const href = match[1];
      if (!href.startsWith("/") || href.startsWith("//")) continue;
      const target = localFileForUrl(href);
      assert.ok(existsSync(target), file + " has a broken internal link: " + href);
    }
  }
});

test("eBay vs Mercari comparison page is included in the sitemap and exposes relevant inputs", () => {
  const html = readFileSync(join(root, "ebay-vs-mercari.html"), "utf8");
  const sitemap = readFileSync(join(root, "sitemap.xml"), "utf8");
  assert.ok(html.includes('data-platforms="eBay,Mercari"'));
  assert.ok(html.includes('data-in="tax"'));
  assert.ok(html.includes('data-in="instantpay"'));
  assert.ok(sitemap.includes("<loc>https://www.reseller-fee-calculator.com/ebay-vs-mercari</loc>"));
  assert.match(html, /Compare the fee base, not just the percentage/i);
  assert.match(html, /Example: the same \$50 item on both platforms/i);
  assert.match(html, /\$8\.42/);
  assert.match(html, /\$5\.50/);
  assert.match(html, /\$1\.98 paid by buyer, not deducted from seller proceeds/i);
  assert.ok(html.includes("https://www.ebay.com/sellercenter/selling/start-selling-on-ebay/seller-fees"));
  assert.ok(html.includes("https://www.mercari.com/us/help_center/article/169/"));
});

test("robots.txt points to the canonical sitemap", () => {
  const robots = readFileSync(join(root, "robots.txt"), "utf8");
  assert.match(robots, /Sitemap:\s*https:\/\/www\.reseller-fee-calculator\.com\/sitemap\.xml/i);
});

function loadCalculator() {
  const source = readFileSync(join(root, "app.js"), "utf8");
  const context = {
    window: {},
    document: {
      addEventListener() {},
      querySelector() { return null; },
      createElement() { return {}; },
      head: { appendChild() {} },
      body: { appendChild() {} }
    },
    Intl,
    Math,
    Number
  };
  vm.runInNewContext(source, context, { filename: "app.js" });
  return context.window.ResellerCalculator;
}

test("Whatnot reverse dollar-profit calculation agrees with forward profit", () => {
  const calculator = loadCalculator();
  const result = calculator.reverse("Whatnot", 10, 25, 5, "amount", 4, 2)[0];
  const forward = calculator.forward("Whatnot", result.price, 10, 5, 4, 2);
  assert.ok(Math.abs(forward.profit - 25) < 0.000001, "expected $25 profit, got " + forward.profit);
});

test("Whatnot reverse margin calculation agrees with forward profit margin", () => {
  const calculator = loadCalculator();
  const result = calculator.reverse("Whatnot", 10, 25, 5, "margin", 4, 2)[0];
  const forward = calculator.forward("Whatnot", result.price, 10, 5, 4, 2);
  assert.ok(Math.abs(forward.profit / result.price - 0.25) < 0.000001, "expected 25% listing-price margin");
});

test("Vercel keeps clean URLs and the apex-to-www permanent redirect", () => {
  const config = JSON.parse(readFileSync(join(root, "vercel.json"), "utf8"));
  assert.equal(config.cleanUrls, true);
  assert.equal(config.trailingSlash, false);
  const redirect = (config.redirects || []).find((item) =>
    (item.has || []).some((condition) => condition.type === "host" && condition.value === "reseller-fee-calculator.com")
  );
  assert.ok(redirect, "apex host redirect must be configured");
  assert.equal(redirect.statusCode, 308);
  assert.equal(redirect.destination, "https://www.reseller-fee-calculator.com/:path*");
});

test("every public legacy .html page has one permanent redirect to its clean URL", () => {
  const config = JSON.parse(readFileSync(join(root, "vercel.json"), "utf8"));
  const legacyPages = publicHtmlFiles.filter((file) => file !== "index.html");
  const legacyRedirects = (config.redirects || []).filter((item) =>
    typeof item.source === "string" && /\.html$/i.test(item.source)
  );

  assert.equal(
    legacyRedirects.length,
    legacyPages.length,
    "every public legacy .html page must have exactly one redirect"
  );

  for (const file of legacyPages) {
    const source = "/" + file;
    const matches = legacyRedirects.filter((item) => item.source === source);
    assert.equal(matches.length, 1, source + " must have exactly one redirect");
    assert.equal(
      matches[0].destination,
      "/" + file.replace(/\.html$/i, ""),
      source + " must redirect to its matching extensionless URL"
    );
    assert.equal(matches[0].permanent, true, source + " must use a permanent redirect");
    assert.equal(matches[0].statusCode, undefined, source + " must not override Vercel's permanent status");
  }
});

test("public URLs consistently use clean paths without .html extensions", () => {
  const sitemap = readFileSync(join(root, "sitemap.xml"), "utf8");
  assert.doesNotMatch(sitemap, /https:\/\/www\.reseller-fee-calculator\.com\/[^<]*\.html/i);
  for (const file of publicHtmlFiles) {
    const html = readFileSync(join(root, file), "utf8");
    for (const match of html.matchAll(/\b(?:href|src)=["']([^"']+)["']/gi)) {
      const url = match[1];
      if (url.startsWith("/") && !url.startsWith("//")) {
        assert.doesNotMatch(url, /\.html(?:[?#]|$)/i, file + " must link to clean URLs: " + url);
      }
    }
    const canonical = (html.match(/<link\s+rel=["']canonical["']\s+href=["']([^"']+)/i) || [])[1] || "";
    assert.ok(canonical && !/\.html(?:[?#]|$)/i.test(canonical), file + " canonical must be a clean URL");
  }
});


test("homepage exposes the unified seven-platform comparison with forward and reverse modes", () => {
  const html = readFileSync(join(root, "index.html"), "utf8");
  assert.ok(html.includes('data-calc="compare"'));
  assert.ok(html.includes('data-in="compare-mode"'));
  assert.ok(html.includes('value="forward"'));
  assert.ok(html.includes('value="reverse"'));
  assert.ok(html.includes('data-in="target"'));
  assert.ok(html.includes('data-in="packaging"'));
  assert.ok(html.includes('data-in="promoted"'));
  assert.ok(html.includes("Compare six marketplaces, plus a Vinted reference"));
  assert.ok(!html.includes("data-comparison-form"));
  assert.ok(!html.includes("comparison.js?v="));
  for (const platform of ["eBay", "Poshmark", "Mercari", "Etsy", "Depop", "Vinted", "Whatnot"]) {
    assert.ok(html.includes(platform), "homepage comparison should identify " + platform);
  }
});

test("homepage comparison exposes share and CSV export actions with privacy-safe analytics", () => {
  const html = readFileSync(join(root, "index.html"), "utf8");
  const app = readFileSync(join(root, "app.js"), "utf8");
  assert.match(html, /data-share-result/);
  assert.match(html, /data-export-csv/);
  assert.match(html, /data-share-status/);
  assert.match(app, /calculator_result_shared/);
  assert.match(app, /calculator_csv_exported/);
  assert.match(app, /calculator_shared_result_opened/);
  assert.ok(app.includes('searchParams.set("share"'));
  assert.match(app, /_comparisonExportRows/);
  assert.ok(!/gtag\([^;]*(?:price|cost)/i.test(app));
});

test("calculator engagement events record tool usage without sending entered values", () => {
  const app = readFileSync(join(root, "app.js"), "utf8");
  assert.ok(app.includes('"calculator_used"'));
  assert.ok(app.includes('"calculator_mode_selected"'));
  assert.ok(app.includes('data-analytics-tracked'));
  assert.ok(app.includes('calculator_type: root.getAttribute("data-calc")'));
  assert.ok(app.includes('"marketplace_comparison_used"'));
  assert.ok(app.includes('marketplace_count: 7'));
});

test("shared calculator engine exposes the seven comparison platforms and uses the same forward fee engine", () => {
  const source = readFileSync(join(root, "app.js"), "utf8");
  assert.ok(source.includes("var COMPARE_ALL = [\"eBay\", \"Poshmark\", \"Mercari\", \"Etsy\", \"Depop\", \"Vinted\", \"Whatnot\"]"));
  assert.ok(source.includes("forward(p, soldPrice, cost, shipping, buyerShipping, buyerTax, options)"));
  assert.ok(source.includes("reverse(p, cost, target, shipping, type, buyerShipping, buyerTax, options)"));
});


test("eBay forward fee includes buyer sales tax and applies the published high-value tier", () => {
  const calculator = loadCalculator();
  const result = calculator.forward("eBay", 50, 10, 5, 4, 5);
  const expectedFee = 59 * 0.136 + 0.40;
  assert.ok(Math.abs(result.fee - expectedFee) < 0.000001);
  assert.ok(Math.abs(result.profit - (50 + 4 - expectedFee - 5 - 10)) < 0.000001);
  const highValue = calculator.forward("eBay", 8000, 0, 0, 0, 0);
  const highValueFee = 7500 * 0.136 + 500 * 0.0235 + 0.40;
  assert.ok(Math.abs(highValue.fee - highValueFee) < 0.000001);
});

test("Depop includes tax in payment processing and applies optional 12% boost fee correctly", () => {
  const calculator = loadCalculator();
  const standard = calculator.forward("Depop", 50, 10, 5, 5, 5);
  assert.ok(Math.abs(standard.fee - (60 * 0.033 + 0.45)) < 0.000001);
  const boostedWithOwnShipping = calculator.forward("Depop", 50, 10, 5, 5, 5, { depopBoosted: true, depopUsesOwnShipping: true });
  assert.ok(Math.abs(boostedWithOwnShipping.fee - (60 * 0.033 + 0.45 + 55 * 0.12)) < 0.000001);
  const boostedWithDepopLabel = calculator.forward("Depop", 50, 10, 5, 5, 5, { depopBoosted: true, depopUsesOwnShipping: false });
  assert.ok(Math.abs(boostedWithDepopLabel.fee - (60 * 0.033 + 0.45 + 50 * 0.12)) < 0.000001);
});

test("Depop reverse dollar-profit prices match forward results with and without Boosted Listing", () => {
  const calculator = loadCalculator();
  const cases = [
    { options: {}, expectedBoost: 0 },
    { options: { depopBoosted: true, depopUsesOwnShipping: false }, expectedBoost: 0.12 },
    { options: { depopBoosted: true, depopUsesOwnShipping: true }, expectedBoost: 0.12 }
  ];
  for (const scenario of cases) {
    const branches = calculator.reverse("Depop", 10, 25, 5, "amount", 5, 5, scenario.options);
    assert.equal(branches.length, 1);
    const forward = calculator.forward("Depop", branches[0].price, 10, 5, 5, 5, scenario.options);
    assert.ok(Math.abs(forward.profit - 25) < 0.000001, "reverse/forward profit mismatch for " + JSON.stringify(scenario.options));
    const expectedFee = (branches[0].price + 10) * 0.033 + 0.45
      + scenario.expectedBoost * (branches[0].price + (scenario.options.depopUsesOwnShipping ? 5 : 0));
    assert.ok(Math.abs(forward.fee - expectedFee) < 0.000001);
  }
});

test("Depop reverse margin and cent-rounded minimum price match forward results when boosted", () => {
  const calculator = loadCalculator();
  for (const ownShipping of [false, true]) {
    const options = { depopBoosted: true, depopUsesOwnShipping: ownShipping };
    const branch = calculator.reverse("Depop", 10, 30, 5, "margin", 5, 5, options)[0];
    assert.ok(branch);
    const actual = calculator.minimumPriceForTarget("Depop", branch, 10, 30, 5, "margin", 5, 5, options);
    assert.ok(actual);
    const forward = calculator.forward("Depop", actual.price, 10, 5, 5, 5, options);
    assert.ok(forward.margin >= 30 - 1e-8);
    const previousCent = calculator.forward("Depop", actual.price - 0.01, 10, 5, 5, 5, options);
    assert.ok(previousCent.margin < 30 - 1e-8, "returned price should be the minimum cent-safe price");
  }
});

test("reverse calculator exposes Depop Boosted Listing controls on the homepage and dedicated page", () => {
  const home = readFileSync(join(root, "index.html"), "utf8");
  const reverse = readFileSync(join(root, "reverse-price-calculator.html"), "utf8");
  for (const html of [home, reverse]) {
    assert.match(html, /data-in="boost"/);
    assert.match(html, /data-in="depop-shipping"/);
  }
  assert.match(home, /app\.js\?v=20270102-1/);
  assert.match(reverse, /app\.js\?v=20270101-1/);
  assert.match(reverse, /Depop Boosted Listing adds 12%/);
});

test("Mercari Instant Pay is an optional $3 payout cost, not a selling fee", () => {
  const calculator = loadCalculator();
  const standard = calculator.forward("Mercari", 50, 10, 5, 5, 0);
  const instant = calculator.forward("Mercari", 50, 10, 5, 5, 0, { mercariInstantPay: true });
  assert.equal(standard.payoutFee, 0);
  assert.equal(instant.payoutFee, 3);
  assert.ok(Math.abs((standard.profit - instant.profit) - 3) < 0.000001);
});


test("eBay, Depop, and Mercari calculator pages expose their new fee assumptions", () => {
  const mercariSource = readFileSync(join(root, "mercari-fee-calculator.html"), "utf8");
  assert.match(mercariSource, /Fee details checked December 9, 2026/i);
  assert.match(mercariSource, /10% seller fee applies to the item price plus buyer-paid shipping/i);
  assert.match(mercariSource, /does not charge a separate seller payment-processing fee/i);
  assert.doesNotMatch(mercariSource, /10% fee[^.]*includes payment processing/i);
  assert.ok(mercariSource.includes("https://www.mercari.com/us/help_center/article/169/"));
  const ebay = readFileSync(join(root, "ebay-fee-calculator.html"), "utf8");
  const depop = readFileSync(join(root, "depop-fee-calculator.html"), "utf8");
  const mercari = readFileSync(join(root, "mercari-fee-calculator.html"), "utf8");
  assert.match(ebay, /data-in="tax"/);
  assert.match(depop, /data-in="boost"/);
  assert.match(depop, /data-in="depop-shipping"/);
  assert.match(mercari, /data-in="instantpay"/);
});


test("Etsy vs Depop comparison page is indexable, linked, and included in the sitemap", () => {
  const html = readFileSync(join(root, "etsy-vs-depop.html"), "utf8");
  const sitemap = readFileSync(join(root, "sitemap.xml"), "utf8");
  assert.ok(html.includes('data-etsy-depop-calc'));
  assert.ok(html.includes('data-in="etsy-ads"'));
  assert.ok(html.includes('data-in="depop-boost"'));
  assert.ok(html.includes('data-in="depop-shipping"'));
  assert.ok(html.includes('etsy-depop.js?v=20261209-1'));
  assert.ok(sitemap.includes("<loc>https://www.reseller-fee-calculator.com/etsy-vs-depop</loc>"));
  assert.match(html, /Example: the fees on the same \$50 item/i);
  assert.match(html, /\$5\.80/);
  assert.match(html, /\$2\.40/);
  assert.match(html, /\$6\.60 when you arrange shipping yourself/i);
  assert.match(html, /For U\.S\. sellers, the transaction fee does not apply to sales tax/i);
  assert.ok(html.includes("https://help.etsy.com/hc/en-us/articles/115015628847-What-are-Payment-Processing-Fees-for-Selling-on-Etsy"));
  assert.ok(html.includes("https://depophelp.zendesk.com/hc/en-gb/articles/360001791127-Seller-fees-and-charges"));
  assert.ok(html.includes("https://depophelp.zendesk.com/hc/en-gb/articles/9253129255569-Boosted-Listings-Policy"));
  assert.match(html, /Fee assumptions checked December 13, 2026/i);
  assert.match(html, /one-time shop setup fee/i);
  assert.match(html, /dateModified":"2026-12-13"/);
  assert.ok(html.includes("Offsite Ads are estimated on the order total (item price, buyer-paid shipping, and any gift wrapping charged; U.S. buyer sales tax is excluded) and capped at $100 per order."));
});

test("Etsy vs Depop calculator includes fixed, percentage, tax, and optional ad fees", () => {
  const source = readFileSync(join(root, "etsy-depop.js"), "utf8");
  const context = {
    window: {},
    document: { querySelector() { return null; } },
    Intl, Math, Number
  };
  vm.runInNewContext(source, context, { filename: "etsy-depop.js" });
  const calculate = context.window.EtsyDepopCalculator.calculate;
  const rows = calculate({
    price: 50, cost: 10, sellerShipping: 5, buyerShipping: 5, buyerTax: 5,
    etsyAdsRate: 0, depopBoosted: false, depopOwnShipping: false
  });
  const etsy = rows.find((row) => row.name === "Etsy");
  const depop = rows.find((row) => row.name === "Depop");
  assert.ok(Math.abs(etsy.fee - (0.20 + 55 * 0.065 + 60 * 0.03 + 0.25)) < 0.000001);
  assert.ok(Math.abs(depop.fee - (60 * 0.033 + 0.45)) < 0.000001);
  const ads = calculate({
    price: 50, cost: 10, sellerShipping: 5, buyerShipping: 5, buyerTax: 5,
    etsyAdsRate: 0.15, depopBoosted: false, depopOwnShipping: false
  }).find((row) => row.name === "Etsy");
  assert.ok(Math.abs(ads.fee - (etsy.fee + 55 * 0.15)) < 0.000001);
});

test("Depop Boosted Listing fee excludes sales tax and Depop shipping labels", () => {
  const context = {
    window: {},
    document: { querySelector() { return null; } },
    Intl, Math, Number
  };
  vm.runInNewContext(readFileSync(join(root, "etsy-depop.js"), "utf8"), context, { filename: "etsy-depop.js" });
  const calculate = context.window.EtsyDepopCalculator.calculate;
  const label = calculate({
    price: 50, cost: 10, sellerShipping: 5, buyerShipping: 5, buyerTax: 5,
    etsyAdsRate: 0, depopBoosted: true, depopOwnShipping: false
  }).find((row) => row.name === "Depop");
  const own = calculate({
    price: 50, cost: 10, sellerShipping: 5, buyerShipping: 5, buyerTax: 5,
    etsyAdsRate: 0, depopBoosted: true, depopOwnShipping: true
  }).find((row) => row.name === "Depop");
  assert.ok(Math.abs(label.breakdown.boost - 6) < 0.000001);
  assert.ok(Math.abs(own.breakdown.boost - 6.6) < 0.000001);
  const page = readFileSync(join(root, "vinted-vs-depop.html"), "utf8");
  assert.ok(page.includes("purchases the item within 28 days of that view"));
  assert.ok(page.includes("The buyer does not need to click the tile"));
  assert.ok(page.includes("official Boosted Listings Policy"));
  assert.ok(page.includes('"dateModified":"2026-12-13"'));
  assert.ok(page.includes("Fee assumptions checked December 13, 2026."));
  assert.ok(page.includes("When does Depop charge the 12% Boosted Listing fee?"));
  const sitemap = readFileSync(join(root, "sitemap.xml"), "utf8");
  assert.ok(sitemap.includes("<loc>https://www.reseller-fee-calculator.com/vinted-vs-depop</loc><lastmod>2026-12-13</lastmod>"));
});

test("Etsy Offsite Ads estimate respects the $100 per-order cap", () => {
  const context = {
    window: {},
    document: { querySelector() { return null; } },
    Intl, Math, Number
  };
  vm.runInNewContext(readFileSync(join(root, "etsy-depop.js"), "utf8"), context, { filename: "etsy-depop.js" });
  const row = context.window.EtsyDepopCalculator.calculate({
    price: 1000, cost: 0, sellerShipping: 0, buyerShipping: 0, buyerTax: 0,
    etsyAdsRate: 0.15, depopBoosted: false, depopOwnShipping: false
  }).find((item) => item.name === "Etsy");
  assert.equal(row.breakdown.ads, 100);
});


test("Whatnot vs eBay comparison page is indexable, linked, and included in the sitemap", () => {
  const html = readFileSync(join(root, "whatnot-vs-ebay.html"), "utf8");
  const sitemap = readFileSync(join(root, "sitemap.xml"), "utf8");
  assert.ok(html.includes('data-whatnot-ebay-calc'));
  assert.ok(html.includes('data-in="category"'));
  assert.ok(html.includes('data-in="volume"'));
  assert.ok(html.includes('whatnot-ebay.js?v=20261207-1'));
  assert.ok(sitemap.includes("<loc>https://www.reseller-fee-calculator.com/whatnot-vs-ebay</loc>"));
  assert.ok(readFileSync(join(root, "whatnot-fee-calculator.html"), "utf8").includes("/whatnot-vs-ebay"));
  assert.ok(readFileSync(join(root, "ebay-fee-calculator.html"), "utf8").includes("/whatnot-vs-ebay"));
  assert.match(html, /Worked example: the same \$50 item/i);
  assert.match(html, /\$6\.01/);
  assert.match(html, /\$8\.42/);
  assert.match(html, /Fee assumptions checked December 13, 2026/i);
  assert.match(html, /dateModified":"2026-12-13"/i);
  assert.match(html, /Whatnot calculates fees separately for each transaction, even if purchases are later bundled/i);
  assert.match(html, /Are Whatnot fees calculated separately when purchases are bundled/i);
  assert.ok(html.includes("https://help.whatnot.com/hc/en-us/articles/4847069165965-Whatnot-seller-fees"));
});

test("Etsy Offsite Ads base includes gift wrap but excludes U.S. buyer sales tax", () => {
  const context = {
    window: {},
    document: { querySelector() { return null; } },
    Intl, Math, Number
  };
  vm.runInNewContext(readFileSync(join(root, "etsy-depop.js"), "utf8"), context, { filename: "etsy-depop.js" });
  const row = context.window.EtsyDepopCalculator.calculate({
    price: 50, cost: 0, sellerShipping: 0, buyerShipping: 5, buyerTax: 5,
    giftWrap: 8, etsyAdsRate: 0.15, depopBoosted: false, depopOwnShipping: false
  }).find((item) => item.name === "Etsy");
  assert.equal(row.breakdown.ads, 9.45);
});

test("Whatnot U.S. commission matrix matches all seven official tiers for every category", () => {
  const expected = {
    sports: [0.08, 0.0775, 0.075, 0.0725, 0.07, 0.0675, 0.065],
    tcg: [0.08, 0.0775, 0.075, 0.0725, 0.07, 0.0675, 0.065],
    fashion: [0.08, 0.07, 0.065, 0.055, 0.05, 0.045, 0.045],
    collectibles: [0.08, 0.0725, 0.065, 0.06, 0.05, 0.05, 0.05],
    coins: [0.04, 0.039, 0.038, 0.037, 0.036, 0.0355, 0.035],
    other: [0.08, 0.07, 0.065, 0.055, 0.04, 0.04, 0.04]
  };
  const shared = loadCalculator();
  const standaloneContext = {
    window: {}, document: { querySelector() { return null; } }, Intl, Math, Number
  };
  vm.runInNewContext(readFileSync(join(root, "whatnot-fee.js"), "utf8"), standaloneContext, { filename: "whatnot-fee.js" });
  const comparisonContext = {
    window: {}, document: { querySelector() { return null; } }, Intl, Math, Number
  };
  vm.runInNewContext(readFileSync(join(root, "whatnot-ebay.js"), "utf8"), comparisonContext, { filename: "whatnot-ebay.js" });
  const standalone = standaloneContext.window.WhatnotFeeCalculator;
  const comparison = comparisonContext.window.WhatnotEbayCalculator;
  for (const [category, rates] of Object.entries(expected)) {
    assert.deepEqual(Array.from(shared.WHATNOT_RATES[category]), rates, "shared calculator: " + category);
    assert.deepEqual(Array.from(standalone.rates[category]), rates, "standalone calculator: " + category);
    assert.deepEqual(Array.from(comparison.rates[category]), rates, "comparison calculator: " + category);
  }
  const boundaries = [[0, 0], [14999, 0], [15000, 1], [34999, 1], [35000, 2],
    [49999, 2], [50000, 3], [99999, 3], [100000, 4], [249999, 4],
    [250000, 5], [499999, 5], [500000, 6]];
  for (const [volume, tier] of boundaries) {
    assert.equal(shared.whatnotTier(volume), tier, "shared tier at $" + volume);
    assert.equal(comparison.tierFor(volume), tier, "comparison tier at $" + volume);
    assert.equal(standalone.calculate({ price: 100, category: "fashion", volume }).tier, tier,
      "standalone tier at $" + volume);
  }
});

test("Whatnot vs eBay calculator applies Whatnot category tiers and separate processing base", () => {
  const context = {
    window: {},
    document: { querySelector() { return null; } },
    Intl, Math, Number
  };
  vm.runInNewContext(readFileSync(join(root, "whatnot-ebay.js"), "utf8"), context, { filename: "whatnot-ebay.js" });
  const calculator = context.window.WhatnotEbayCalculator;
  const rows = calculator.calculate({
    price: 50, cost: 10, sellerShipping: 5, buyerShipping: 5, buyerTax: 4,
    category: "fashion", volume: 0
  });
  const whatnot = rows.find((row) => row.name === "Whatnot");
  const ebay = rows.find((row) => row.name === "eBay");
  assert.equal(whatnot.rate, 0.08);
  assert.ok(Math.abs(whatnot.commission - 4) < 0.000001);
  assert.ok(Math.abs(whatnot.processing - 2.011) < 0.000001);
  assert.ok(Math.abs(whatnot.fee - 6.011) < 0.000001);
  assert.ok(Math.abs(whatnot.profit - 33.989) < 0.000001);
  assert.ok(Math.abs(ebay.fee - (59 * 0.136 + 0.40)) < 0.000001);
  assert.equal(calculator.tierFor(14999), 0);
  assert.equal(calculator.tierFor(15000), 1);
  assert.equal(calculator.tierFor(35000), 2);
  assert.equal(calculator.tierFor(500000), 6);
  const fashionTier2 = calculator.calculate({
    price: 100, cost: 0, sellerShipping: 0, buyerShipping: 0, buyerTax: 0,
    category: "fashion", volume: 35000
  }).find((row) => row.name === "Whatnot");
  assert.equal(fashionTier2.rate, 0.065);
  const coins = calculator.calculate({
    price: 100, cost: 0, sellerShipping: 0, buyerShipping: 0, buyerTax: 0,
    category: "coins", volume: 500000
  }).find((row) => row.name === "Whatnot");
  assert.equal(coins.rate, 0.035);
});

test("Whatnot vs eBay calculator applies eBay's high-value fee tier", () => {
  const context = {
    window: {},
    document: { querySelector() { return null; } },
    Intl, Math, Number
  };
  vm.runInNewContext(readFileSync(join(root, "whatnot-ebay.js"), "utf8"), context, { filename: "whatnot-ebay.js" });
  const ebay = context.window.WhatnotEbayCalculator.calculate({
    price: 8000, cost: 0, sellerShipping: 0, buyerShipping: 0, buyerTax: 0,
    category: "fashion", volume: 0
  }).find((row) => row.name === "eBay");
  assert.ok(Math.abs(ebay.fee - (7500 * 0.136 + 500 * 0.0235 + 0.40)) < 0.000001);
});


test("standalone Whatnot fee calculator uses category-based four-week tiers", () => {
  const html = readFileSync(join(root, "whatnot-fee-calculator.html"), "utf8");
  const source = readFileSync(join(root, "whatnot-fee.js"), "utf8");
  assert.ok(html.includes('data-whatnot-fee-calc'));
  assert.ok(html.includes('data-in="category"'));
  assert.ok(html.includes('data-in="volume"'));
  assert.ok(html.includes('whatnot-fee.js?v=20261208-1'));
  assert.doesNotMatch(html, /data-calc="forward"/);
  const context = { window: {}, document: { querySelector() { return null; }, addEventListener() {} }, Intl, Math, Number };
  vm.runInNewContext(source, context, { filename: "whatnot-fee.js" });
  const result = context.window.WhatnotFeeCalculator.calculate({
    price: 100, cost: 20, sellerShipping: 5, buyerShipping: 4, buyerTax: 8,
    category: "fashion", volume: 35000
  });
  assert.equal(result.rate, 0.065);
  assert.ok(Math.abs(result.commission - 6.5) < 0.000001);
  assert.ok(Math.abs(result.processing - (112 * 0.029 + 0.30)) < 0.000001);
});


test("Vinted vs Depop comparison page is indexable, linked, and included in the sitemap", () => {
  const html = readFileSync(join(root, "vinted-vs-depop.html"), "utf8");
  const sitemap = readFileSync(join(root, "sitemap.xml"), "utf8");
  assert.ok(html.includes("data-vinted-depop-calc"));
  assert.ok(html.includes('data-in="boost"'));
  assert.ok(html.includes('data-in="depop-shipping"'));
  assert.ok(html.includes("vinted-depop.js?v=20261207-1"));
  assert.ok(html.includes("cannot be used for professional selling"));
  assert.ok(sitemap.includes("<loc>https://www.reseller-fee-calculator.com/vinted-vs-depop</loc>"));
  assert.ok(readFileSync(join(root, "vinted-fee-calculator.html"), "utf8").includes("/vinted-vs-depop"));
  assert.ok(readFileSync(join(root, "depop-fee-calculator.html"), "utf8").includes("/vinted-vs-depop"));
  assert.ok(readFileSync(join(root, "compare-reseller-fees.html"), "utf8").includes("/vinted-vs-depop"));
  assert.match(html, /Worked example: a \$50 personal secondhand item/i);
  assert.match(html, /\$2\.27/);
  assert.match(html, /Vinted Pro is not currently available in the U.S./i);
  assert.match(html, /cannot be used for professional selling/i);
  assert.ok(html.includes("https://www.vinted.com/help/1120-commerciele-verkoop"));
  assert.ok(html.includes("https://www.vinted.com/pricelist"));
  assert.ok(html.includes("https://depophelp.zendesk.com/hc/en-gb/articles/360001791127-Seller-fees-and-charges"));
});

test("Vinted vs Depop calculator separates Vinted buyer fee from seller payout", () => {
  const context = { window: {}, document: { querySelector() { return null; }, createElement() { return {}; }, head: { appendChild() {} }, addEventListener() {} }, Intl, Math, Number };
  vm.runInNewContext(readFileSync(join(root, "vinted-depop.js"), "utf8"), context, { filename: "vinted-depop.js" });
  const rows = context.window.VintedDepopCalculator.calculate({
    price: 50, cost: 10, sellerShipping: 0, buyerShipping: 5, buyerTax: 3,
    depopBoosted: false, depopUsesOwnShipping: false
  });
  const vinted = rows.find((row) => row.name === "Vinted");
  const depop = rows.find((row) => row.name === "Depop");
  assert.equal(vinted.fee, 0);
  assert.equal(vinted.buyerFeeEstimate, 3.20);
  assert.equal(vinted.sellerPayout, 50);
  assert.equal(vinted.profit, 40);
  assert.ok(Math.abs(depop.fee - (58 * 0.033 + 0.45)) < 0.000001);
  assert.ok(Math.abs(depop.profit - (55 - (58 * 0.033 + 0.45) - 10)) < 0.000001);
});

test("Depop boost fee applies only to item price and seller-arranged shipping", () => {
  const context = { window: {}, document: { querySelector() { return null; }, createElement() { return {}; }, head: { appendChild() {} }, addEventListener() {} }, Intl, Math, Number };
  vm.runInNewContext(readFileSync(join(root, "vinted-depop.js"), "utf8"), context, { filename: "vinted-depop.js" });
  const calculate = context.window.VintedDepopCalculator.calculate;
  const label = calculate({
    price: 50, cost: 0, sellerShipping: 0, buyerShipping: 5, buyerTax: 3,
    depopBoosted: true, depopUsesOwnShipping: false
  }).find((row) => row.name === "Depop");
  const own = calculate({
    price: 50, cost: 0, sellerShipping: 0, buyerShipping: 5, buyerTax: 3,
    depopBoosted: true, depopUsesOwnShipping: true
  }).find((row) => row.name === "Depop");
  assert.ok(Math.abs(label.breakdown.boost - 6) < 0.000001);
  assert.ok(Math.abs(own.breakdown.boost - 6.6) < 0.000001);
});


test("Facebook Marketplace vs eBay comparison page is indexable, linked, and included in the sitemap", () => {
  const html = readFileSync(join(root, "facebook-marketplace-vs-ebay.html"), "utf8");
  const sitemap = readFileSync(join(root, "sitemap.xml"), "utf8");
  assert.ok(html.includes("data-facebook-ebay-calc"));
  assert.ok(html.includes('data-in="facebook-method"'));
  assert.ok(html.includes("facebook-ebay.js?v=20261207-1"));
  assert.ok(sitemap.includes("<loc>https://www.reseller-fee-calculator.com/facebook-marketplace-vs-ebay</loc>"));
  assert.ok(readFileSync(join(root, "ebay-fee-calculator.html"), "utf8").includes("/facebook-marketplace-vs-ebay"));
  assert.ok(readFileSync(join(root, "compare-reseller-fees.html"), "utf8").includes("/facebook-marketplace-vs-ebay"));
  assert.match(html, /Worked example: a \$50 item on both platforms/i);
  assert.match(html, /\$5\.90/);
  assert.match(html, /\$8\.42/);
  assert.match(html, /eligible U\.S\. shipped order/i);
  assert.match(html, /not a verified universal Meta rate/i);
  assert.match(html, /check the fee shown in your own seller account/i);
  assert.ok(html.includes("https://www.facebook.com/help/329122794534612"));
});

test("Facebook Marketplace and eBay fee calculations model local pickup, shipped checkout, and eBay's standard tiers", () => {
  const context = { window: {}, document: { querySelector() { return null; }, createElement() { return {}; }, head: { appendChild() {} }, addEventListener() {} }, Intl, Math, Number };
  vm.runInNewContext(readFileSync(join(root, "facebook-ebay.js"), "utf8"), context, { filename: "facebook-ebay.js" });
  const calculate = context.window.FacebookEbayCalculator.calculate;

  const shipped = calculate({
    price: 50, cost: 10, sellerShipping: 5, buyerShipping: 5, buyerTax: 4,
    facebookMethod: "shipped"
  });
  const facebookShipped = shipped.find((row) => row.name === "Facebook Marketplace");
  const ebayShipped = shipped.find((row) => row.name === "eBay");
  assert.ok(Math.abs(facebookShipped.fee - 5.90) < 0.000001);
  assert.ok(Math.abs(facebookShipped.sellerPayout - 44.10) < 0.000001);
  assert.ok(Math.abs(facebookShipped.profit - 34.10) < 0.000001);
  assert.ok(Math.abs(ebayShipped.fee - (59 * 0.136 + 0.40)) < 0.000001);

  const local = calculate({
    price: 50, cost: 10, sellerShipping: 5, buyerShipping: 5, buyerTax: 4,
    facebookMethod: "local"
  });
  const facebookLocal = local.find((row) => row.name === "Facebook Marketplace");
  assert.equal(facebookLocal.fee, 0);
  assert.equal(facebookLocal.sellerPayout, 50);
  assert.equal(facebookLocal.profit, 40);

  const minimum = calculate({
    price: 3, cost: 0, sellerShipping: 0, buyerShipping: 0, buyerTax: 0,
    facebookMethod: "shipped"
  }).find((row) => row.name === "Facebook Marketplace");
  assert.equal(minimum.fee, 0.80);

  const highValue = calculate({
    price: 8000, cost: 0, sellerShipping: 0, buyerShipping: 0, buyerTax: 0,
    facebookMethod: "local"
  }).find((row) => row.name === "eBay");
  assert.ok(Math.abs(highValue.fee - (7500 * 0.136 + 500 * 0.0235 + 0.40)) < 0.000001);
});


test("reverse price calculations agree with forward profit across marketplaces", () => {
  const calculator = loadCalculator();
  for (const platform of ["eBay", "Poshmark", "Mercari", "Etsy", "Depop", "Whatnot"]) {
    const result = calculator.reverse(platform, 10, 25, 5, "amount", 4, 2)[0];
    assert.ok(result, platform + " should return a required price");
    const forward = calculator.forward(platform, result.price, 10, 5, 4, 2);
    assert.ok(Math.abs(forward.profit - 25) < 0.000001, platform + " expected $25 profit, got " + forward.profit);
  }
});

test("reverse margin calculations agree with forward margin across marketplaces", () => {
  const calculator = loadCalculator();
  for (const platform of ["eBay", "Poshmark", "Mercari", "Etsy", "Depop", "Whatnot"]) {
    const result = calculator.reverse(platform, 10, 25, 5, "margin", 4, 2)[0];
    assert.ok(result, platform + " should return a required price");
    const forward = calculator.forward(platform, result.price, 10, 5, 4, 2);
    assert.ok(Math.abs(forward.profit / result.price - 0.25) < 0.000001, platform + " expected 25% listing-price margin");
  }
});

test("eBay reverse pricing handles its fixed-fee and high-value percentage tiers", () => {
  const calculator = loadCalculator();
  const low = calculator.reverse("eBay", 1, 2, 0, "amount", 0, 0)[0];
  assert.ok(low && low.price + 0 <= 10);
  assert.ok(Math.abs(calculator.forward("eBay", low.price, 1, 0, 0, 0).profit - 2) < 0.000001);
  const high = calculator.reverse("eBay", 8000, 1000, 0, "amount", 0, 0)[0];
  assert.ok(high && high.price > 7500);
  assert.ok(Math.abs(calculator.forward("eBay", high.price, 8000, 0, 0, 0).profit - 1000) < 0.000001);
});



test("shared calculator applies Whatnot category-specific four-week commission tiers", () => {
  const calculator = loadCalculator();
  assert.equal(calculator.whatnotRate("fashion", 0), 0.08);
  assert.equal(calculator.whatnotRate("fashion", 15000), 0.07);
  assert.equal(calculator.whatnotRate("fashion", 35000), 0.065);
  assert.equal(calculator.whatnotRate("fashion", 50000), 0.055);
  assert.equal(calculator.whatnotRate("coins", 500000), 0.035);
  assert.equal(calculator.whatnotRate("sports", 500000), 0.065);

  const options = { whatnotCategory: "fashion", whatnotVolume: 35000 };
  const forward = calculator.forward("Whatnot", 100, 20, 5, 4, 8, options);
  const expectedFee = 100 * 0.065 + (100 + 4 + 8) * 0.029 + 0.30;
  assert.ok(Math.abs(forward.fee - expectedFee) < 0.000001);

  const reverse = calculator.reverse("Whatnot", 20, 25, 5, "amount", 4, 8, options)[0];
  const reverseForward = calculator.forward("Whatnot", reverse.price, 20, 5, 4, 8, options);
  assert.ok(Math.abs(reverseForward.profit - 25) < 0.000001);
});

test("homepage exposes Whatnot category and four-week sales inputs in the seven-platform comparison", () => {
  const html = readFileSync(join(root, "index.html"), "utf8");
  assert.ok((html.match(/data-in="whatnot-category"/g) || []).length >= 2);
  assert.ok((html.match(/data-in="whatnot-volume"/g) || []).length >= 2);
  assert.ok(html.includes("Whatnot completed sales in previous 4 weeks"));
  assert.ok(html.includes('data-calc="compare"'));
});

test("methodology explains the difference between tax liability and marketplace fee bases", () => {
  const html = readFileSync(join(root, "methodology.html"), "utf8");
  assert.match(html, /Sales tax as seller income or a seller tax liability/i);
  assert.match(html, /Whatnot includes it in payment processing/i);
  assert.match(html, /Whatnot seller fee policy/i);
  assert.match(html, /main target-profit and reverse-price calculators cover six marketplaces/i);
  for (const url of [
    "https://www.ebay.com/help/selling/fees-credits-invoices/fee-tables?id=4822",
    "https://support.poshmark.com/s/article/297755057?language=en_US",
    "https://www.mercari.com/us/help_center/article/169/",
    "https://help.etsy.com/hc/en-us/articles/115014483627-What-are-the-Fees-and-Taxes-for-Selling-on-Etsy",
    "https://depophelp.zendesk.com/hc/en-gb/articles/360001791127-Seller-fees-and-charges",
    "https://www.vinted.com/pricelist",
    "https://www.vinted.com/help/1120-commerciele-verkoop",
    "https://www.facebook.com/help/329122794534612"
  ]) assert.ok(html.includes(url), "methodology must link to " + url);
  assert.match(html, /reviewed on <strong>December 19, 2026/i);
});

test("Whatnot calculator page contains original practical guidance and current U.S. tier schedule", () => {
  const html = readFileSync(join(root, "whatnot-fee-calculator.html"), "utf8");
  assert.match(html, /Published U\.S\. commission tiers/);
  assert.match(html, /four-week period/i);
  assert.ok(html.includes("$15k+"));
  assert.ok(html.includes("$500k+"));
  assert.ok(html.includes("$50 item"));
  assert.match(html, /Whatnot’s official seller-fee policy/);
});


test("2026 fee-change guide distinguishes confirmed changes from unchanged base fees", () => {
  const html = readFileSync(join(root, "2026-marketplace-fee-changes.html"), "utf8");
  assert.match(html, /Checked December 22, 2026/);
  assert.match(html, /September 21, 2026/);
  assert.match(html, /March 23, 2026/);
  assert.match(html, /October 14, 2026/);
  assert.match(html, /not an extra 3\.25% on every ordinary U\.S\. domestic sale/i);
  assert.ok(html.toLowerCase().includes("did not find a new nationwide u.s. base-commission change for poshmark"));
  assert.match(html, /Mercari's current U\.S\. seller-fee structure began on January 6, 2025/i);
  assert.match(html, /did not find a confirmed 2026 change to Etsy's standard U\.S\./i);
  for (const url of [
    "https://help.whatnot.com/hc/en-us/articles/4847069165965-Whatnot-seller-fees",
    "https://depophelp.zendesk.com/hc/en-gb/articles/360001791127-Seller-fees-and-charges",
    "https://www.ebay.com/help/selling/fees-credits-invoices/fee-tables?id=4822",
    "https://support.poshmark.com/s/article/297755057?language=en_US",
    "https://www.mercari.com/us/help_center/article/169/",
    "https://help.etsy.com/hc/en-us/articles/115014483627-What-are-the-Fees-and-Taxes-for-Selling-on-Etsy"
  ]) assert.ok(html.includes(url), "guide must link to official source " + url);
});

test("llms.txt accurately lists the current site and begins with a valid heading", () => {
  const llms = readFileSync(join(root, "llms.txt"), "utf8");
  assert.match(llms, /^# Reseller Fee Calculator/m);
  for (const slug of [
    "ebay-vs-mercari", "etsy-vs-depop", "whatnot-vs-ebay",
    "vinted-vs-depop", "facebook-marketplace-vs-ebay",
    "whatnot-fee-calculator", "vinted-fee-calculator"
  ]) {
    assert.ok(llms.includes("https://www.reseller-fee-calculator.com/" + slug), "llms.txt must list " + slug);
  }
  assert.match(llms, /sales tax/i);
  assert.match(llms, /Google Analytics/);
});

test("marketplace fee guide links to current marketplace calculators and comparison hub", () => {
  const html = readFileSync(join(root, "marketplace-fee-guide.html"), "utf8");
  for (const slug of [
    "vinted-fee-calculator", "whatnot-fee-calculator", "compare-reseller-fees",
    "ebay-vs-mercari", "etsy-vs-depop", "whatnot-vs-ebay",
    "vinted-vs-depop", "facebook-marketplace-vs-ebay"
  ]) {
    assert.ok(html.includes('href="/' + slug + '"'), "fee guide must link to " + slug);
  }
});


test("2027 reseller tax guide uses current official IRS figures and separates seller tax from marketplace fees", () => {
  const html = readFileSync(join(root, "reseller-tax-guide.html"), "utf8");
  const sitemap = readFileSync(join(root, "sitemap.xml"), "utf8");
  assert.match(html, /2027 Reseller Tax Guide/);
  assert.match(html, /\$16,600/);
  assert.match(html, /\$33,200/);
  assert.match(html, /\$24,925/);
  assert.match(html, /15\.3%/);
  assert.match(html, /\$20,000/);
  assert.match(html, /more than 200 transactions/);
  assert.match(html, /2027 filing season specifically concerns 2026 federal returns/i);
  assert.ok(html.includes("https://www.irs.gov/newsroom/irs-reminder-get-ready-now-for-2027-filing-season"));
  assert.ok(html.includes("https://www.irs.gov/instructions/i1099k"));
  assert.match(html, /does not decide whether money is taxable/i);
  assert.match(html, /sales tax a buyer pays at checkout is not the same as your income tax/i);
  for (const url of [
    "https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2027-taxpayers-continue-to-benefit-from-the-working-families-tax-cuts",
    "https://www.irs.gov/businesses/small-businesses-self-employed/self-employed-individuals-tax-center",
    "https://www.irs.gov/businesses/understanding-your-form-1099-k",
    "https://www.ebay.com/help/selling/fees-credits-invoices/sales-tax?id=4121",
    "https://help.etsy.com/hc/en-us/articles/360000343968-How-US-State-Sales-Tax-and-Fees-Applies-to-Etsy-Orders",
    "https://help.whatnot.com/hc/en-us/articles/32083195713421-Taxes-on-Whatnot-commissions-and-fees",
    "https://depophelp.zendesk.com/hc/en-gb/articles/360012516318-State-Sales-Tax-in-the-US",
    "https://www.mercari.com/us/help_center/article/467/"
  ]) assert.ok(html.includes(url), "tax guide must link to official source " + url);
  assert.match(sitemap, /<loc>https:\/\/www\.reseller-fee-calculator\.com\/reseller-tax-guide<\/loc><lastmod>2026-12-22<\/lastmod>/);
});


test("reseller fee glossary distinguishes seller fees, buyer fees, and platform-specific fee bases", () => {
  const html = readFileSync(join(root, "reseller-fee-glossary.html"), "utf8");
  assert.match(html, /Vinted fee/i);
  assert.match(html, /Mercari charges a 3\.6% Buyer Protection fee/i);
  assert.match(html, /Poshmark's current seller fee policy does not list a separate buyer protection fee/i);
  assert.match(html, /seller-arranged shipping/i);
  assert.match(html, /Depop shipping label is excluded/i);
  assert.match(html, /buyer sales tax collected and remitted by a marketplace/i);
  assert.match(html, /dateModified":"2026-12-14"/);
  for (const url of [
    "https://www.ebay.com/help/selling/fees-credits-invoices/fee-tables?id=4822",
    "https://www.mercari.com/us/help_center/article/169/",
    "https://support.poshmark.com/s/article/297755057?language=en_US",
    "https://help.etsy.com/hc/en-us/articles/115014483627-What-are-the-Fees-and-Taxes-for-Selling-on-Etsy",
    "https://depophelp.zendesk.com/hc/en-gb/articles/360001791127-Seller-fees-and-charges",
    "https://www.vinted.com/pricelist",
    "https://help.whatnot.com/hc/en-us/articles/4847069165965-Whatnot-seller-fees"
  ]) assert.ok(html.includes(url), "glossary must link to official source " + url);
});

test("reseller fee comparison hub uses cautious fee assumptions and routes to detailed guides", () => {
  const html = readFileSync(join(root, "compare-reseller-fees.html"), "utf8");
  assert.match(html, /eight resale marketplaces/i);
  assert.match(html, /Does the seller fee include buyer-paid shipping/i);
  assert.match(html, /Commission: no; processing: yes/i);
  assert.match(html, /Boosting: only seller-arranged shipping without a Depop label/i);
  assert.match(html, /Page reviewed December 13, 2026/i);
  assert.match(html, /\$2\.95 under \$15; 20% at \$15\+/i);
  assert.ok(html.includes("https://www.facebook.com/legal/merchant_policies"));
  assert.match(html, /What the headline fee does not tell you/i);
  assert.match(html, /no selling fee listed for in-person local pickup/i);
  assert.match(html, /Do not assume a universal shipped-order fee base/i);
  assert.match(html, /Do not treat a 10% shipped-checkout estimate.*verified universal Meta rate/i);
  assert.match(html, /dedicated comparisons explain the relevant fee bases/i);
  assert.match(html, /Vinted's U\.S\. platform is intended for personal rather than professional selling/i);
  assert.doesNotMatch(html, /Worked example: a \$50 item/i);
  for (const slug of ["/ebay-vs-mercari", "/etsy-vs-depop", "/mercari-vs-poshmark", "/poshmark-vs-ebay", "/depop-vs-poshmark", "/whatnot-vs-ebay", "/vinted-vs-depop", "/facebook-marketplace-vs-ebay"]) {
    assert.ok(html.includes('href="' + slug + '"'), "comparison hub should link to " + slug);
  }
  for (const url of [
    "https://www.ebay.com/help/selling/fees-credits-invoices/fee-tables?id=4822",
    "https://www.mercari.com/us/help_center/article/169/",
    "https://support.poshmark.com/s/article/297755057?language=en_US",
    "https://help.etsy.com/hc/en-us/articles/115014483627-What-are-the-Fees-and-Taxes-for-Selling-on-Etsy",
    "https://depophelp.zendesk.com/hc/en-gb/articles/360001791127-Seller-fees-and-charges",
    "https://www.vinted.com/pricelist",
    "https://help.whatnot.com/hc/en-us/articles/4847069165965-Whatnot-seller-fees"
  ]) assert.ok(html.includes(url), "comparison must link to official source " + url);
});

test("priority marketplace calculators show dated official fee sources", () => {
  const sources = [
    ["ebay-fee-calculator.html", "https://www.ebay.com/help/selling/fees-credits-invoices/fee-tables?id=4822"],
    ["poshmark-fee-calculator.html", "https://support.poshmark.com/s/article/297755057?language=en_US"],
    ["depop-fee-calculator.html", "https://depophelp.zendesk.com/hc/en-gb/articles/360001791127-Seller-fees-and-charges"]
  ];
  for (const [file, sourceUrl] of sources) {
    const html = readFileSync(join(root, file), "utf8");
    assert.ok(html.includes("Fee details checked " + (file === "ebay-fee-calculator.html" ? "December 12, 2026" : file === "poshmark-fee-calculator.html" ? "December 22, 2026" : "January 2, 2027")), file + " fee review date");
    assert.ok(html.includes(sourceUrl), file + " official fee source");
  }
  const ebay = readFileSync(join(root, "ebay-fee-calculator.html"), "utf8");
  assert.doesNotMatch(ebay, /which this calculator does not include/i);
  assert.match(ebay, /Enter buyer sales tax in the calculator/i);
  const poshmark = readFileSync(join(root, "poshmark-fee-calculator.html"), "utf8");
  assert.match(poshmark, /Texas Seller Fee Tax/i);
  const mercari = readFileSync(join(root, "mercari-fee-calculator.html"), "utf8");
  assert.match(mercari, /Buyer Protection fee is charged to the buyer/i);
});


test("sitemap lastmod matches the dates of fee and comparison page updates", () => {
  const sitemap = readFileSync(join(root, "sitemap.xml"), "utf8");
  const expected = [
    ["depop-fee-calculator", "2027-01-02"],
    ["reseller-fee-glossary", "2026-12-14"]
  ];
  for (const [slug, lastmod] of expected) {
    assert.ok(
      sitemap.includes("<loc>https://www.reseller-fee-calculator.com/" + slug + "</loc><lastmod>" + lastmod + "</lastmod>"),
      slug + " sitemap lastmod must match its content update"
    );
  }
});


test("Depop vs Poshmark comparison matches its two-platform calculator and explains distinct fee structures", () => {
  const html = readFileSync(join(root, "depop-vs-poshmark.html"), "utf8");
  assert.ok(html.includes('data-platforms="Depop,Poshmark"'));
  assert.ok(html.includes('data-in="tax"'));
  assert.match(html, /3\.3% \+ \$0\.45 payment processing/i);
  assert.match(html, /eligible U\.S\. Boosted Listings for new listings from March 23, 2026 can add 12%/i);
  assert.match(html, /\$2\.95 on sales under \$15 and 20% at \$15/i);
  assert.match(html, /Depop payment processing includes buyer-paid shipping/i);
  assert.doesNotMatch(html, /Compare all five marketplaces/i);
});

test("Poshmark vs eBay comparison includes buyer sales tax in the eBay fee estimate and disclosures", () => {
  const html = readFileSync(join(root, "poshmark-vs-ebay.html"), "utf8");
  assert.ok(html.includes('data-platforms="Poshmark,eBay"'));
  assert.ok(html.includes('data-in="tax"'));
  assert.match(html, /buyer sales tax entered above/i);
  assert.doesNotMatch(html, /which this calculator does not include/i);
  const calculator = loadCalculator();
  const result = calculator.forward("eBay", 50, 10, 5, 5, 5);
  assert.ok(Math.abs(result.fee - (60 * 0.136 + 0.40)) < 0.000001);
  const poshmark = calculator.forward("Poshmark", 50, 10, 5, 5, 5);
  assert.equal(poshmark.fee, 10);
});

test("Mercari vs Poshmark comparison explains the current seller fee bases accurately", () => {
  const html = readFileSync(join(root, "mercari-vs-poshmark.html"), "utf8");
  assert.match(html, /10% of the item price plus buyer-paid shipping/i);
  assert.match(html, /no separate payment-processing fee/i);
  assert.match(html, /3\.6% Buyer Protection fee is paid by the buyer/i);
  assert.match(html, /Example: on a \$50 item with \$5 buyer-paid shipping, Mercari's seller fee is \$5\.50/i);
  assert.match(html, /Poshmark's commission is \$10/i);
  assert.doesNotMatch(html, /10% fee[^.]*includes payment processing/i);
  const calculator = loadCalculator();
  const mercari = calculator.forward("Mercari", 50, 10, 0, 5, 0);
  const poshmark = calculator.forward("Poshmark", 50, 10, 0, 5, 0);
  assert.ok(Math.abs(mercari.fee - 5.5) < 0.000001);
  assert.ok(Math.abs(poshmark.fee - 10) < 0.000001);
});


test("About page accurately distinguishes the six calculators from additional comparison guides", () => {
  const html = readFileSync(join(root, "about.html"), "utf8");
  assert.match(html, /main target-profit calculator covers six marketplaces/i);
  assert.match(html, /additional marketplaces/i);
  assert.match(html, /check marketplace policies when we review or update/i);
  assert.match(html, /dateModified":"2026-12-08"/);
});


test("resale pricing guide uses current platform-specific fee bases and avoids universal margin claims", () => {
  const html = readFileSync(join(root, "how-to-price-for-resale.html"), "utf8");
  assert.match(html, /U\.S\. fee assumptions reviewed December 8, 2026; Whatnot fee bases reviewed January 2, 2027/i);
  assert.match(html, /Whatnot commission is based on the item sale price/i);
  assert.match(html, /2\.9% \+ \$0\.30/i);
  assert.match(html, /previous four-week period/i);
  assert.match(html, /Depop and Whatnot include buyer-paid shipping in payment processing/i);
  const schemaStart = html.indexOf('<script type="application/ld+json">');
  const schemaEnd = html.indexOf("</script>", schemaStart);
  const schema = JSON.parse(html.slice(schemaStart + '<script type="application/ld+json">'.length, schemaEnd));
  const faq = schema["@graph"].find(item => item["@type"] === "FAQPage");
  const question = faq.mainEntity.find(item => item.name === "How does Whatnot calculate commission and payment processing?");
  assert.ok(question, "Whatnot fee explanation must be represented in FAQPage schema");
  assert.ok(question.acceptedAnswer.text.includes("2.9% + $0.30"));
  assert.match(html, /13\.6% on the total sale amount/i);
  assert.match(html, /10% seller fee on item price plus buyer-paid shipping/i);
  assert.match(html, /There is no reliable margin target/i);
  assert.match(html, /https:\/\/www\.ebay\.com\/sellercenter\/selling\/start-selling-on-ebay\/seller-fees/);
});

test("marketplace fee guide compares fee bases and links official platform policies", () => {
  const html = readFileSync(join(root, "marketplace-fee-guide.html"), "utf8");
  assert.match(html, /Fee bases matter more than headline percentages/i);
  for (const platform of ["eBay", "Poshmark", "Mercari", "Etsy", "Depop", "Whatnot", "Vinted", "Facebook Marketplace"]) {
    assert.ok(html.includes(platform), "fee guide should include " + platform);
  }
  assert.match(html, /buyer-paid shipping or tax/i);
  assert.ok(html.includes("https://help.whatnot.com/hc/en-us/articles/4847069165965-Whatnot-seller-fees"));
  assert.equal((html.match(/"@type":"Article"/g) || []).length, 1, "fee guide should have one Article entity");
});

test("2027 tax guide includes the confirmed Social Security taxable maximum", () => {
  const html = readFileSync(join(root, "reseller-tax-guide.html"), "utf8");
  assert.match(html, /dateModified":"2026-12-17"/);
  assert.match(html, /\$192,300/);
  assert.ok(html.includes("https://www.ssa.gov/oact/COLA/cbb.html"));
});


test("Etsy forward and reverse calculations use separate transaction and processing fee bases", () => {
  const calculator = loadCalculator();
  const forward = calculator.forward("Etsy", 30, 10, 5, 5, 2.80);
  const expected = (35 * 0.065) + (37.80 * 0.03) + 0.45;
  assert.ok(Math.abs(forward.fee - expected) < 0.000001, "Etsy processing must include buyer tax while transaction fee does not");
  const reverse = calculator.reverse("Etsy", 10, 25, 5, "amount", 5, 2.80)[0];
  const check = calculator.forward("Etsy", reverse.price, 10, 5, 5, 2.80);
  assert.ok(Math.abs(check.profit - 25) < 0.000001, "Etsy reverse price should reproduce the target profit");
});

test("Etsy fee calculator asks for buyer sales tax and explains its processing fee base", () => {
  const html = readFileSync(join(root, "etsy-fee-calculator.html"), "utf8");
  assert.ok(html.includes('data-in="tax"'));
  assert.match(html, /processing.*applicable sales tax/i);
  assert.match(html, /U\.S\. fee details reviewed December 9, 2026/i);
  assert.ok(html.includes("https://help.etsy.com/hc/en-us/articles/115015628847-What-are-Payment-Processing-Fees-for-Selling-on-Etsy"));
});

test("Vinted U.S. calculator clearly limits the no-seller-fee estimate to personal-use accounts", () => {
  const html = readFileSync(join(root, "vinted-fee-calculator.html"), "utf8");
  assert.match(html, /personal-use accounts/i);
  assert.match(html, /professional activity/i);
  assert.match(html, /Vinted Pro is not currently available in the U\.S\./i);
  assert.match(html, /varies by item and order/i);
  assert.ok(html.includes("https://www.vinted.com/help/1120-commerciele-verkoop"));
  assert.ok(html.includes("https://www.vinted.com/pricelist"));
});

test("Whatnot calculator discloses state-specific taxes on platform fees", () => {
  const html = readFileSync(join(root, "whatnot-fee-calculator.html"), "utf8");
  assert.match(html, /Some U\.S\. states require Whatnot to collect tax on commission or processing fees/i);
  assert.ok(html.includes("https://help.whatnot.com/hc/en-us/articles/32083195713421-Taxes-on-Whatnot-commissions-and-fees"));
  assert.match(html, /reviewed December 14, 2026/i);
});


test("reseller profit calculator compares all six core marketplaces and accepts buyer tax and Whatnot tier inputs", () => {
  const html = readFileSync(join(root, "reseller-profit-calculator.html"), "utf8");
  assert.ok(html.includes('data-platforms="eBay,Poshmark,Mercari,Etsy,Depop,Whatnot"'));
  assert.ok(html.includes('data-in="tax"'));
  assert.ok(html.includes('data-in="whatnot-category"'));
  assert.ok(html.includes('data-in="whatnot-volume"'));
  assert.match(html, /Etsy includes it in payment processing/i);
  assert.match(html, /income taxes/i);
});

test("reverse price calculator explains marketplace-specific fee bases and links official policies", () => {
  const html = readFileSync(join(root, "reverse-price-calculator.html"), "utf8");
  assert.match(html, /no single fee base for every marketplace/i);
  assert.match(html, /3% \+ \$0\.25 processing on item price, shipping, and applicable buyer sales tax/i);
  assert.match(html, /Vinted is not included in this business-pricing comparison/i);
  assert.ok(html.includes("https://help.etsy.com/hc/en-us/articles/115015628847-What-are-Payment-Processing-Fees-for-Selling-on-Etsy"));
});

test("homepage fee-base note includes Etsy payment processing sales tax", () => {
  const html = readFileSync(join(root, "index.html"), "utf8");
  assert.match(html, /Etsy payment processing, and Whatnot payment processing/i);
  assert.match(html, /income taxes/i);
});

test("reverse price estimates reproduce target dollar profit for all six core marketplaces", () => {
  const calculator = loadCalculator();
  for (const platform of ["eBay", "Poshmark", "Mercari", "Etsy", "Depop", "Whatnot"]) {
    const branches = calculator.reverse(platform, 10, 25, 5, "amount", 4, 2.80, {
      whatnotCategory: "fashion", whatnotVolume: 0
    });
    assert.ok(branches.length, platform + " should return a valid target price");
    const forward = calculator.forward(platform, branches[0].price, 10, 5, 4, 2.80, {
      whatnotCategory: "fashion", whatnotVolume: 0
    });
    assert.ok(Math.abs(forward.profit - 25) < 0.00001, platform + " reverse/forward profit mismatch: " + forward.profit);
  }
});


test("reverse listing prices round up to cents and still achieve the requested target", () => {
  const calculator = loadCalculator();
  const options = { whatnotCategory: "fashion", whatnotVolume: 0 };
  for (const platform of ["eBay", "Poshmark", "Mercari", "Etsy", "Depop", "Whatnot"]) {
    const branches = calculator.reverse(platform, 10, 25, 5, "amount", 4, 2.8, options);
    assert.ok(branches.length, platform + " should return a reverse-price candidate");
    for (const branch of branches) {
      const actual = calculator.minimumPriceForTarget(platform, branch, 10, 25, 5, "amount", 4, 2.8, options);
      assert.ok(actual, platform + " should produce a cent-safe listing price");
      assert.ok(actual.price >= branch.price - 1e-9, platform + " must not round the price down");
      assert.ok(actual.profit >= 25 - 1e-8, platform + " must still reach the target profit");
    }
  }
});

test("reverse price rounding handles Poshmark's $15 fee threshold", () => {
  const calculator = loadCalculator();
  const branch = calculator.reverse("Poshmark", 10, 2.049, 0, "amount", 0, 0)[0];
  const actual = calculator.minimumPriceForTarget("Poshmark", branch, 10, 2.049, 0, "amount", 0, 0);
  assert.ok(actual.price >= 15);
  assert.ok(actual.profit >= 2.049 - 1e-8);
});

test("desktop calculator layout uses readable three-column grids and homepage has no floating page tab", () => {
  const css = readFileSync(join(root, "index.html"), "utf8");
  const profit = readFileSync(join(root, "reseller-profit-calculator.html"), "utf8");
  const reverse = readFileSync(join(root, "reverse-price-calculator.html"), "utf8");
  for (const html of [css, profit, reverse]) {
    assert.match(html, /@media \(min-width: 901px\)[\s\S]*?grid-template-columns: repeat\(3, minmax\(0, 1fr\)\)/);
  }
  assert.doesNotMatch(css, /id="openSideMenu"|class="side-menu-btn"|id="sideMenu"/);
});


test("three core marketplace comparisons show current official fee sources and review dates", () => {
  const cases = [
    ["poshmark-vs-ebay.html", ["https://www.ebay.com/help/selling/fees-credits-invoices/fee-tables?id=4822", "https://support.poshmark.com/s/article/297755057?language=en_US"]],
    ["depop-vs-poshmark.html", ["https://depophelp.zendesk.com/hc/en-gb/articles/360001791127-Seller-fees-and-charges", "https://depophelp.zendesk.com/hc/en-gb/articles/9253129255569-Boosted-Listings-Policy", "https://support.poshmark.com/s/article/297755057?language=en_US"]],
    ["mercari-vs-poshmark.html", ["https://www.mercari.com/us/help_center/article/169/", "https://support.poshmark.com/s/article/297755057?language=en_US", "https://support.poshmark.com/s/article/What-does-sales-tax-mean-for-me"]]
  ];
  for (const [file, urls] of cases) {
    const html = readFileSync(join(root, file), "utf8");
    const expectedDate = file === "depop-vs-poshmark.html" ? "December 14, 2026" : (file === "poshmark-vs-ebay.html" ? "December 9, 2026" : "December 22, 2026");
    const expectedJsonDate = file === "depop-vs-poshmark.html" ? "2026-12-17" : (file === "poshmark-vs-ebay.html" ? "2026-12-09" : "2026-12-22");
    assert.ok(html.includes("Fee details checked " + expectedDate + "."));
    assert.ok(html.includes('"dateModified":"' + expectedJsonDate + '"'));
    if (file === "poshmark-vs-ebay.html") assert.match(html, /dateModified":"2026-12-09"/);
    for (const url of urls) assert.ok(html.includes(url), file + " must link to " + url);
  }
});

test("Depop comparison states the correct U.S. boosted-fee base and excludes Depop-label shipping", () => {
  const html = readFileSync(join(root, "depop-vs-poshmark.html"), "utf8");
  assert.match(html, /12% on the item sale price excluding taxes, plus shipping costs when you arrange shipping yourself/i);
  assert.match(html, /Depop-label postage is excluded from this boost-fee base/i);
  assert.match(html, /3.3% \+ \$0.45/i);
});

test("Mercari comparison separates buyer protection charges from seller fees", () => {
  const html = readFileSync(join(root, "mercari-vs-poshmark.html"), "utf8");
  assert.match(html, /3.6% Buyer Protection fee[^.]*paid by the buyer/i);
  assert.match(html, /not deducted from the seller's payout/i);
  assert.match(html, /10% of the item price plus buyer-paid shipping/i);
});

test("updated comparison page lastmod dates match the content review", () => {
  const sitemap = readFileSync(join(root, "sitemap.xml"), "utf8");
  assert.ok(sitemap.includes("<loc>https://www.reseller-fee-calculator.com/depop-vs-poshmark</loc><lastmod>2026-12-17</lastmod>"));
  assert.ok(sitemap.includes("<loc>https://www.reseller-fee-calculator.com/mercari-vs-poshmark</loc><lastmod>2026-12-22</lastmod>"));
  assert.ok(sitemap.includes("<loc>https://www.reseller-fee-calculator.com/poshmark-vs-ebay</loc><lastmod>2026-12-09</lastmod>"));
});


test("marketplace calculator pages include relevant contextual links to comparison and pricing resources", () => {
  const expectations = {
    "ebay-fee-calculator.html": ["/reseller-profit-calculator", "/compare-reseller-fees"],
    "poshmark-fee-calculator.html": ["/poshmark-vs-ebay", "/reverse-price-calculator"],
    "mercari-fee-calculator.html": ["/mercari-vs-poshmark"],
    "etsy-fee-calculator.html": ["/etsy-vs-depop", "/marketplace-fee-guide"],
    "depop-fee-calculator.html": ["/depop-vs-poshmark"],
    "vinted-fee-calculator.html": ["/vinted-vs-depop"],
    "whatnot-fee-calculator.html": ["/whatnot-vs-ebay"]
  };
  for (const [file, destinations] of Object.entries(expectations)) {
    const html = readFileSync(join(root, file), "utf8");
    for (const destination of destinations) {
      assert.ok(html.includes('href="' + destination + '"'), file + " should include contextual link to " + destination);
    }
  }
});


test("every public page Open Graph URL exactly matches its canonical URL", () => {
  for (const file of publicHtmlFiles) {
    const html = readFileSync(join(root, file), "utf8");
    const canonical = (html.match(/<link\s+rel=["']canonical["']\s+href=["']([^"']+)/i) || [])[1];
    const ogUrl = (html.match(/<meta\s+property=["']og:url["']\s+content=["']([^"']+)/i) || [])[1];
    assert.ok(canonical, file + " must declare a canonical URL");
    assert.equal(ogUrl, canonical, file + " Open Graph URL must match its canonical URL");
  }
});


test("every public page canonical exactly matches its clean public URL", () => {
  for (const file of publicHtmlFiles) {
    const html = readFileSync(join(root, file), "utf8");
    const canonical = (html.match(/<link\s+rel=["']canonical["']\s+href=["']([^"']+)/i) || [])[1];
    const expected = "https://www.reseller-fee-calculator.com/" +
      (file === "index.html" ? "" : file.replace(/\.html$/i, ""));
    assert.equal(canonical, expected, file + " canonical must match its exact clean URL");
  }
});

test("sitemap contains exactly the public page URLs and no stale or extra entries", () => {
  const xml = readFileSync(join(root, "sitemap.xml"), "utf8");
  const urls = [...xml.matchAll(/<loc>(https:\/\/www\.reseller-fee-calculator\.com[^<]*)<\/loc>/g)].map((m) => m[1]);
  const expected = publicHtmlFiles.map((file) =>
    "https://www.reseller-fee-calculator.com/" +
    (file === "index.html" ? "" : file.replace(/\.html$/i, ""))
  );
  assert.deepEqual([...urls].sort(), [...expected].sort(), "sitemap must exactly match public clean page URLs");
});

test("llms.txt explains calculator scope, estimate limits, and links primary official sources", () => {
  const llms = readFileSync(join(root, "llms.txt"), "utf8");
  for (const phrase of [
    "The main target-profit calculator and its forward mode model six U.S. marketplaces",
    "Vinted has a separate calculator page",
    "buyer-side charge is not automatically a seller fee",
    "2027 tax year",
    "Freshness and source hierarchy",
    "https://www.ebay.com/help/selling/fees-credits-invoices/fee-tables?id=4822",
    "https://www.mercari.com/us/help_center/article/169/",
    "https://help.etsy.com/hc/en-us/articles/115014483627-What-are-the-Fees-and-Taxes-for-Selling-on-Etsy",
    "https://help.whatnot.com/hc/en-us/articles/4847069165965-Whatnot-seller-fees",
    "https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2027-taxpayers-continue-to-benefit-from-the-working-families-tax-cuts",
    "https://www.irs.gov/businesses/understanding-your-form-1099-k"
  ]) {
    assert.ok(llms.includes(phrase), "llms.txt should include: " + phrase);
  }
});


test("shared navigation links meet a 44px touch target and retain visible keyboard focus", () => {
  const css = readFileSync(join(root, "styles.css"), "utf8");
  assert.match(css, /\.nav-links a\s*\{[^}]*display\s*:\s*inline-flex/i);
  assert.match(css, /\.nav-links a\s*\{[^}]*min-height\s*:\s*44px/i);
  assert.match(css, /:focus-visible\s*\{[^}]*outline\s*:/i);
});

test("reduced-motion preferences suppress transitions and animations", () => {
  const css = readFileSync(join(root, "styles.css"), "utf8");
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/i);
  assert.match(css, /animation-duration:\s*0\.01ms\s*!important/i);
  assert.match(css, /transition-duration:\s*0\.01ms\s*!important/i);
});

test("touch devices do not trigger decorative button hover movement", () => {
  const css = readFileSync(join(root, "styles.css"), "utf8");
  assert.match(css, /@media\s*\(hover:\s*none\)[\s\S]*?\.button:hover\s*\{\s*transform:\s*none;/i);
});


test("all public pages use the current cache-busted shared stylesheet URL", () => {
  for (const file of publicHtmlFiles) {
    const html = readFileSync(join(root, file), "utf8");
    assert.match(html, /styles\.css\?v=[0-9-]+/, file + " must reference a cache-busted stylesheet URL");
    if (["index.html", "ebay-fee-calculator.html", "poshmark-fee-calculator.html", "mercari-fee-calculator.html", "etsy-fee-calculator.html", "depop-fee-calculator.html", "vinted-fee-calculator.html", "whatnot-fee-calculator.html"].includes(file)) assert.match(html, /styles\.css\?v=20261217-1/, file + " must load the updated comparison styles");
  }
});


test("homepage explains that Whatnot commission and processing apply only to Whatnot estimates", () => {
  const html = readFileSync(join(root, "index.html"), "utf8");
  assert.ok(html.includes("Whatnot commission and payment processing are included only in the Whatnot fee estimate."));
  assert.ok(html.includes("eBay, Depop, Mercari, Etsy, and Poshmark use their own fee rules."));
  assert.ok(!html.includes("Whatnot commission is included in eBay and Depop fee estimates"));
});


test("reverse calculator describes Mercari's current seller fee and separate processing correctly", () => {
  const html = readFileSync(join(root, "reverse-price-calculator.html"), "utf8");
  assert.ok(html.includes("Mercari: 10% selling fee on item price plus buyer-paid shipping; no separate seller payment-processing fee."));
  assert.ok(!html.includes("Mercari: 10% (payment processing included)."));
});


test("Etsy calculator includes gift wrapping in the transaction-fee basis and tells sellers how to enter it", () => {
  const html = readFileSync(join(root, "etsy-fee-calculator.html"), "utf8");
  assert.match(html, /6\.5% transaction fee applies to item price, buyer-paid shipping, and gift wrapping/i);
  assert.match(html, /data-in="giftwrap"/i);
  assert.match(html, /3% \+ \$0\.25 on the item price, buyer-paid shipping, and the buyer sales tax/i);
  assert.match(html, /U\.S\. fee details reviewed December 9, 2026/i);
});


test("Etsy gift-wrap charge is included in transaction fee and seller proceeds, but not double-counted in processing", () => {
  const source = readFileSync(join(root, "app.js"), "utf8");
  assert.match(source, /giftWrap: read\(root, "giftwrap"\)/);
  const calculator = loadCalculator();
  const result = calculator.forward("Etsy", 30, 10, 0, 5, 2, { giftWrap: 4 });
  const expectedFee = (30 + 5 + 4) * 0.065 + (30 + 5 + 2) * 0.03 + 0.45;
  assert.ok(Math.abs(result.fee - expectedFee) < 0.000001);
  assert.ok(Math.abs(result.net - (30 + 5 + 4 - expectedFee)) < 0.000001);
});


test("Etsy reverse prices include gift wrapping in proceeds and transaction fees, but not processing fees", () => {
  const calculator = loadCalculator();
  const options = { giftWrap: 4 };
  for (const type of ["amount", "margin"]) {
    const target = type === "amount" ? 25 : 25;
    const branches = calculator.reverse("Etsy", 10, target, 5, type, 5, 2, options);
    assert.equal(branches.length, 1);
    const forward = calculator.forward("Etsy", branches[0].price, 10, 5, 5, 2, options);
    if (type === "amount") {
      assert.ok(Math.abs(forward.profit - target) < 0.000001,
        "Etsy reverse dollar-profit price must include gift-wrap proceeds and fees");
    } else {
      assert.ok(Math.abs(forward.margin - target) < 0.000001,
        "Etsy reverse margin price must include gift-wrap proceeds and fees");
    }
    const actual = calculator.minimumPriceForTarget("Etsy", branches[0], 10, target, 5, type, 5, 2, options);
    assert.ok(actual, "Etsy should return a cent-safe price with gift wrapping");
    const roundedForward = calculator.forward("Etsy", actual.price, 10, 5, 5, 2, options);
    const previousCent = calculator.forward("Etsy", actual.price - 0.01, 10, 5, 5, 2, options);
    if (type === "amount") {
      assert.ok(roundedForward.profit >= target - 1e-8);
      assert.ok(previousCent.profit < target - 1e-8);
    } else {
      assert.ok(roundedForward.margin >= target - 1e-8);
      assert.ok(previousCent.margin < target - 1e-8);
    }
  }
});

test("Etsy gift-wrap fee basis is consistent across dedicated and comparison calculators", () => {
  const dedicated = readFileSync(join(root, "etsy-fee-calculator.html"), "utf8");
  assert.match(dedicated, /3% \+ \$0\.25 payment processing[\s\S]*?Item price \+ buyer-paid shipping \+ applicable sales tax/i);
  for (const file of ["index.html", "reseller-profit-calculator.html", "etsy-vs-depop.html"]) {
    const html = readFileSync(join(root, file), "utf8");
    assert.match(html, /data-in="giftwrap"/, file + " must expose the Etsy gift-wrap input");
  }
  const homepage = readFileSync(join(root, "index.html"), "utf8");
  const comparisonStart = homepage.indexOf('data-calc="compare"');
  const comparisonEnd = homepage.indexOf("</section>", comparisonStart);
  assert.ok(comparisonStart >= 0 && comparisonEnd > comparisonStart, "homepage comparison section should exist");
  assert.match(homepage.slice(comparisonStart, comparisonEnd), /data-in="giftwrap"/, "homepage comparison must expose Etsy gift wrap");
  const appSource = readFileSync(join(root, "app.js"), "utf8");
  assert.match(appSource, /giftWrap:\s*clean\(read\(root, "giftwrap"\)\)/, "homepage comparison must pass gift wrap into the existing fee calculation");
  const source = readFileSync(join(root, "etsy-depop.js"), "utf8");
  const context = { window: {}, document: { querySelector: () => null } };
  vm.runInNewContext(source, context);
  const rows = context.window.EtsyDepopCalculator.calculate({price:50,cost:10,sellerShipping:5,buyerShipping:5,buyerTax:4,giftWrap:6});
  const etsy = rows.find(row => row.name === "Etsy");
  const expected = 0.20 + (50+5+6)*0.065 + (50+5+4)*0.03 + 0.25;
  assert.ok(Math.abs(etsy.fee - expected) < 0.000001);
  assert.ok(Math.abs(etsy.net - (50+5+6-expected-5)) < 0.000001);
});


test("eBay and Poshmark explain their distinct buyer-paid shipping fee bases", () => {
  const ebay = readFileSync(join(root, "ebay-fee-calculator.html"), "utf8");
  assert.match(ebay, /cheapest domestic option/i);
  assert.match(ebay, /1-day or international shipping/i);
  assert.match(ebay, /account-performance adjustments/i);
  const poshmark = readFileSync(join(root, "poshmark-fee-calculator.html"), "utf8");
  assert.match(poshmark, /final order prices? under \$15/i);
  assert.match(poshmark, /Buyer-paid label shipping is separate/i);
  assert.match(poshmark, /shipping discount you fund/i);
  const comparison = readFileSync(join(root, "poshmark-vs-ebay.html"), "utf8");
  assert.match(comparison, /For eBay, buyer-paid shipping is generally part of the fee base/i);
  assert.match(comparison, /For Poshmark, buyer-paid label shipping is separate/i);
  const context = { window: {}, document: { querySelector() { return null; }, createElement() { return {}; }, head: { appendChild() {} }, addEventListener() {} }, Intl, Math, Number };
  vm.runInNewContext(readFileSync(join(root, "app.js"), "utf8"), context, { filename: "app.js" });
  const calc = context.window.ResellerCalculator;
  const withBuyerLabel = calc.forward("Poshmark", 50, 10, 5, 12, 4);
  const withoutBuyerLabel = calc.forward("Poshmark", 50, 10, 5, 0, 0);
  assert.ok(Math.abs(withBuyerLabel.fee - withoutBuyerLabel.fee) < 0.000001);
  assert.ok(Math.abs(withBuyerLabel.profit - withoutBuyerLabel.profit) < 0.000001);
});


test("Mercari fee guidance and the maintenance helper do not describe processing as bundled into the seller fee", () => {
  const guide = readFileSync(join(root, "2026-marketplace-fee-changes.html"), "utf8");
  assert.match(guide, /10% of the item price plus buyer-paid shipping/i);
  assert.match(guide, /does not apply a separate payment-processing fee to new or updated listings/i);
  assert.doesNotMatch(guide, /seller fee includes payment processing/i);
  assert.match(guide, /dateModified":"2026-12-22"/);
  const helper = readFileSync(join(root, "_build/update_fees.py"), "utf8");
  assert.match(helper, /no separate seller payment-processing fee applies/i);
  assert.match(helper, /no separate seller payment-processing fee\. Instant Pay costs an optional \$3/i);
  assert.doesNotMatch(helper, /N_MERC = "The 10% fee applies[^"]*includes payment processing/i);
});

test("Mercari calculator distinguishes its seller fee from a separate payment-processing fee", () => {
  const html = readFileSync(join(root, "mercari-fee-calculator.html"), "utf8");
  assert.match(html, /10% seller fee applies to the item price plus buyer-paid shipping/i);
  assert.match(html, /does not charge a separate seller payment-processing fee/i);
  assert.doesNotMatch(html, /10% fee[^.]*includes payment processing/i);
});


test("contact and reseller-profit pages provide clear, consistent visitor guidance", () => {
  const contact = readFileSync(join(root, "contact.html"), "utf8");
  assert.equal((contact.match(/<meta property="og:url"/g) || []).length, 1, "contact page must have one Open Graph URL");
  const feeChanges = readFileSync(join(root, "2026-marketplace-fee-changes.html"), "utf8");
  assert.equal((feeChanges.match(/<meta property="og:url"/g) || []).length, 1, "fee changes page must have one Open Graph URL");
  assert.match(contact, /What to include in a fee correction/i);
  assert.match(contact, /official help page or fee schedule/i);
  assert.match(contact, /Please do not email passwords/i);
  const profit = readFileSync(join(root, "reseller-profit-calculator.html"), "utf8");
  assert.match(profit, /Buyer sales tax can affect certain marketplace fees/i);
  assert.match(profit, /does not calculate your personal income tax/i);
  assert.match(profit, /Net payout:/i);
  assert.match(profit, /Profit margin:/i);
  const sitemap = readFileSync(join(root, "sitemap.xml"), "utf8");
  assert.match(sitemap, /<loc>https:\/\/www\.reseller-fee-calculator\.com\/contact<\/loc><lastmod>2026-12-10<\/lastmod>/);
  assert.match(sitemap, /<loc>https:\/\/www\.reseller-fee-calculator\.com\/reseller-profit-calculator<\/loc><lastmod>2026-12-10<\/lastmod>/);
  assert.doesNotMatch(profit, /No\. Taxes, promoted listings, refunds/i);
});


test("eBay category fees match official U.S. individual-seller rates and thresholds", () => {
  const calculator = loadCalculator();
  const cases = [
    ["standard", 1000, 136.40],
    ["cards", 1000, 132.90],
    ["books", 1000, 153.40],
    ["guitars", 1000, 67.40],
    ["heavy", 20000, 475.40],
    ["bullion", 7500, 1020.40],
    ["bullion", 8000, 1055.40],
    ["jewelry", 5000, 750.40],
    ["jewelry", 5001, 750.49],
    ["watches", 8000, 587.90],
    ["handbags", 2000, 300.40],
    ["handbags", 2001, 300.49],
    ["nfts", 1000, 50.40],
    ["sneakers", 150, 12.00],
    ["sneakers", 149.99, 20.79864]
  ];
  for (const [category, amount, expected] of cases) {
    const result = calculator.forward("eBay", amount, 0, 0, 0, 0, { ebayCategory: category });
    assert.ok(Math.abs(result.fee - expected) < 0.000001,
      category + " fee mismatch at $" + amount + ": " + result.fee + " vs " + expected);
  }
});

test("eBay category-aware reverse prices reproduce the selected category's forward profit", () => {
  const calculator = loadCalculator();
  for (const category of Object.keys(calculator.EBAY_CATEGORIES)) {
    const options = { ebayCategory: category };
    const branches = calculator.reverse("eBay", 10, 25, 5, "amount", 4, 2, options);
    assert.ok(branches.length, category + " should return a reverse-price estimate");
    const result = calculator.forward("eBay", branches[0].price, 10, 5, 4, 2, options);
    assert.ok(Math.abs(result.profit - 25) < 0.00001,
      category + " reverse/forward profit mismatch: " + result.profit);
  }
});


test("dedicated eBay calculator uses the shared category selector and clear fee exclusions", () => {
  const html = readFileSync(join(root, "ebay-fee-calculator.html"), "utf8");
  assert.match(html, /data-in="ebay-category"/);
  for (const category of ["standard", "cards", "books", "guitars", "sneakers", "heavy", "bullion", "jewelry", "watches", "handbags", "nfts"]) {
    assert.ok(html.includes('value="' + category + '"'), "dedicated eBay calculator must offer " + category);
  }
  assert.match(html, /Heavy equipment has a \$20 insertion fee that is not included/i);
  assert.match(html, /Store-subscription discounts/i);
  assert.ok(html.includes("/app.js?v=20261217-1"));
});

test("eBay sneaker reverse-price explanation does not incorrectly promise a per-order fee", () => {
  const calculator = loadCalculator();
  const options = { ebayCategory: "sneakers" };
  const result = calculator.reverse("eBay", 10, 25, 5, "amount", 0, 0, options)[0];
  assert.ok(result);
  assert.match(result.label, /no per-order fee when the total sale amount is \$150 or more/i);
  assert.match(result.label, /below \$150, the standard rate and per-order fee apply/i);
});


test("Mercari reverse pricing includes the optional $3 Instant Pay withdrawal", () => {
  const calculator = loadCalculator();
  for (const type of ["amount", "margin"]) {
    for (const instantPay of [false, true]) {
      const options = { mercariInstantPay: instantPay };
      const target = type === "amount" ? 25 : 30;
      const branch = calculator.reverse("Mercari", 10, target, 5, type, 4, 2, options)[0];
      assert.ok(branch, "Mercari should return a " + type + " estimate");
      const actual = calculator.minimumPriceForTarget("Mercari", branch, 10, target, 5, type, 4, 2, options);
      assert.ok(actual);
      const forward = calculator.forward("Mercari", actual.price, 10, 5, 4, 2, options);
      assert.ok(type === "amount" ? forward.profit >= target - 1e-8 : forward.margin >= target - 1e-8);
      assert.equal(actual.payoutFee, instantPay ? 3 : 0);
      const previous = calculator.forward("Mercari", actual.price - 0.01, 10, 5, 4, 2, options);
      assert.ok(type === "amount" ? previous.profit < target - 1e-8 : previous.margin < target - 1e-8);
    }
  }
});

test("Poshmark reverse estimates respect the $15 fee boundary", () => {
  const calculator = loadCalculator();
  for (const targetPrice of [14.99, 15, 15.01]) {
    const targetProfit = targetPrice - 10 - (targetPrice < 15 ? 2.95 : targetPrice * 0.20);
    const branches = calculator.reverse("Poshmark", 10, targetProfit, 0, "amount", 0, 0);
    const matching = branches.find((item) => Math.abs(item.price - targetPrice) < 1e-8);
    assert.ok(matching, "expected reverse branch at $" + targetPrice);
    const forward = calculator.forward("Poshmark", matching.price, 10, 0, 0, 0);
    assert.ok(Math.abs(forward.profit - targetProfit) < 1e-8);
  }
  const atBoundary = calculator.forward("Poshmark", 15, 0, 0, 0, 0);
  assert.equal(atBoundary.fee, 3);
});

test("Whatnot reverse/forward parity covers every public U.S. category and volume tier", () => {
  const calculator = loadCalculator();
  const categories = Object.keys(calculator.WHATNOT_RATES);
  const volumes = [0, 14999.99, 15000, 34999.99, 35000, 49999.99, 50000, 99999.99, 100000, 249999.99, 250000, 499999.99, 500000];
  for (const category of categories) {
    for (const volume of volumes) {
      const options = { whatnotCategory: category, whatnotVolume: volume };
      for (const type of ["amount", "margin"]) {
        const target = type === "amount" ? 20 : 25;
        const branch = calculator.reverse("Whatnot", 10, target, 5, type, 4, 2, options)[0];
        assert.ok(branch, category + " at volume " + volume + " should have a reverse estimate");
        const actual = calculator.minimumPriceForTarget("Whatnot", branch, 10, target, 5, type, 4, 2, options);
        assert.ok(actual, category + " at volume " + volume + " should reach target");
        const forward = calculator.forward("Whatnot", actual.price, 10, 5, 4, 2, options);
        assert.ok(type === "amount" ? forward.profit >= target - 1e-8 : forward.margin >= target - 1e-8,
          category + " at volume " + volume + " failed " + type + " parity");
        const previous = calculator.forward("Whatnot", actual.price - 0.01, 10, 5, 4, 2, options);
        assert.ok(type === "amount" ? previous.profit < target - 1e-8 : previous.margin < target - 1e-8,
          category + " at volume " + volume + " was not cent-minimal");
      }
    }
  }
});

test("Etsy reverse pricing includes gift-wrap proceeds and transaction fee, but excludes it from processing base", () => {
  const calculator = loadCalculator();
  for (const type of ["amount", "margin"]) {
    const target = type === "amount" ? 25 : 30;
    const options = { giftWrap: 6 };
    const branch = calculator.reverse("Etsy", 10, target, 5, type, 4, 2, options)[0];
    assert.ok(branch);
    const actual = calculator.minimumPriceForTarget("Etsy", branch, 10, target, 5, type, 4, 2, options);
    assert.ok(actual);
    const forward = calculator.forward("Etsy", actual.price, 10, 5, 4, 2, options);
    assert.ok(type === "amount" ? forward.profit >= target - 1e-8 : forward.margin >= target - 1e-8);
    const expectedFee = (actual.price + 4 + 6) * 0.065 + (actual.price + 4 + 2) * 0.03 + 0.45;
    assert.ok(Math.abs(forward.fee - expectedFee) < 1e-8);
    const previous = calculator.forward("Etsy", actual.price - 0.01, 10, 5, 4, 2, options);
    assert.ok(type === "amount" ? previous.profit < target - 1e-8 : previous.margin < target - 1e-8);
  }
});

test("reverse calculator exposes Mercari Instant Pay and Etsy gift wrap on both reverse interfaces", () => {
  const home = readFileSync(join(root, "index.html"), "utf8");
  const reverse = readFileSync(join(root, "reverse-price-calculator.html"), "utf8");
  for (const html of [home, reverse]) {
    assert.match(html, /data-calc="reverse"/);
    assert.match(html, /data-in="instantpay"/);
    assert.match(html, /Mercari Instant Pay \(\$3 per withdrawal\)/);
    assert.match(html, /data-in="giftwrap"/);
  }
  assert.match(home, /successful Direct Deposit is free/i);
  assert.match(home, /Etsy gift-wrap proceeds are included in reverse pricing/i);
  assert.match(reverse, /successful Direct Deposit is free/i);
  assert.match(reverse, /Gift-wrap proceeds are included in Etsy reverse pricing/i);
});

test("Mercari vs Poshmark explains the December 2026 end of Texas tax on qualifying platform fees", () => {
  const html = readFileSync(join(root, "mercari-vs-poshmark.html"), "utf8");
  assert.ok(html.includes("stopped deducting the Texas Seller Fee Tax on applicable sales made on or after December 7, 2026"));
  assert.ok(html.includes("The former tax was separate from buyer sales tax"));
  assert.ok(html.includes("What changed for the former Texas Seller Fee Tax on Poshmark?"));
  assert.ok(!html.includes("at an illustrative combined rate of 8.25%, the tax is $1.32"));
  const sitemap = readFileSync(join(root, "sitemap.xml"), "utf8");
  assert.ok(sitemap.includes("<loc>https://www.reseller-fee-calculator.com/mercari-vs-poshmark</loc><lastmod>2026-12-22</lastmod>"));
});

test("marketplace fee guide provides contextual next steps to fee changes and practical pricing", () => {
  const guide = readFileSync(join(root, "marketplace-fee-guide.html"), "utf8");
  assert.ok(guide.includes('href="/2026-marketplace-fee-changes"'));
  assert.ok(guide.includes('href="/how-to-price-for-resale"'));
  assert.match(guide, /dateModified":"2026-12-14"/);
  const sitemap = readFileSync(join(root, "sitemap.xml"), "utf8");
  assert.ok(sitemap.includes("<loc>https://www.reseller-fee-calculator.com/marketplace-fee-guide</loc><lastmod>2026-12-14</lastmod>"));
});

test("GSC-driven core calculator pages include clear worked payout examples", () => {
  const examples = [
    ["ebay-fee-calculator.html", ["$58.00", "$8.29", "$41.71", "$26.71"]],
    ["poshmark-fee-calculator.html", ["$50.00", "$10.00", "$35.00", "$20.00"]],
    ["mercari-fee-calculator.html", ["$55.00", "$5.50", "$44.50", "$29.50"]],
    ["depop-fee-calculator.html", ["$2.27", "$6.60", "$8.87", "$32.73", "$26.13"]]
  ];
  for (const [file, values] of examples) {
    const html = readFileSync(join(root, file), "utf8");
    assert.match(html, /class=["']card section worked-example["']/i, file + " worked example section");
    assert.match(html, /<\/section><section class=["']card section worked-example["']/i, file + " example must be a sibling section");
    assert.match(html, /<\/section><section class=["']card faq section["']/i, file + " FAQ must follow the worked example");
    for (const value of values) assert.ok(html.includes(value), file + " must show " + value);
  }
});

test("homepage title aligns with the leading GSC query wording", () => {
  const html = readFileSync(join(root, "index.html"), "utf8");
  assert.match(html, /<title>All-in-One Reseller Fee Calculator \| Compare 6 Marketplaces<\/title>/i);
  assert.match(html, /<meta property=["']og:title["'] content=["']All-in-One Reseller Fee Calculator \| Compare 6 Marketplaces["']/i);
  assert.match(html, /<meta name=["']twitter:title["'] content=["']All-in-One Reseller Fee Calculator \| Compare 6 Marketplaces["']/i);
});

test("sitemap lastmod dates reflect the GSC-driven calculator content updates", () => {
  const sitemap = readFileSync(join(root, "sitemap.xml"), "utf8");
  for (const slug of ["", "ebay-fee-calculator", "poshmark-fee-calculator", "mercari-fee-calculator", "depop-fee-calculator"]) {
    const url = "https://www.reseller-fee-calculator.com/" + slug;
    const escaped = url.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const expectedLastmod = ["ebay-fee-calculator", "poshmark-fee-calculator", "mercari-fee-calculator", "depop-fee-calculator"].includes(slug) ? (slug === "depop-fee-calculator" ? "2027-01-02" : "2026-12-28") : "2027-01-02";
    assert.match(sitemap, new RegExp("<loc>" + escaped + "</loc>\\s*<lastmod>" + expectedLastmod + "</lastmod>"));
  }
});


test("Whatnot pages explain the official January 2027 Sports and TCG transition", () => {
  const calculator = readFileSync(join(root, "whatnot-fee-calculator.html"), "utf8");
  const changes = readFileSync(join(root, "2026-marketplace-fee-changes.html"), "utf8");
  const official = "https://help.whatnot.com/hc/en-us/articles/4847069165965-Whatnot-seller-fees";
  assert.ok(calculator.includes("Sports and TCG fee update effective January 1, 2027"));
  assert.ok(calculator.includes(official));
  assert.ok(changes.includes("Upcoming January 1, 2027: Whatnot Sports and TCG commission transition"));
  assert.ok(changes.includes(official));
  const sitemap = readFileSync(join(root, "sitemap.xml"), "utf8");
  assert.ok(sitemap.includes("<loc>https://www.reseller-fee-calculator.com/whatnot-fee-calculator</loc><lastmod>2026-12-17</lastmod>"));
  assert.ok(sitemap.includes("<loc>https://www.reseller-fee-calculator.com/2026-marketplace-fee-changes</loc><lastmod>2026-12-22</lastmod>"));
});


test("Marketplace shipping FAQs explain platform-specific fee treatment", () => {
  const ebay = readFileSync(join(root, "ebay-fee-calculator.html"), "utf8");
  const mercari = readFileSync(join(root, "mercari-fee-calculator.html"), "utf8");
  const depop = readFileSync(join(root, "depop-fee-calculator.html"), "utf8");
  const depopPoshmark = readFileSync(join(root, "depop-vs-poshmark.html"), "utf8");
  const mercariPoshmark = readFileSync(join(root, "mercari-vs-poshmark.html"), "utf8");
  const generic = "Yes. Shipping you pay as the seller is subtracted from your payout. If the buyer pays shipping, enter it separately so the estimate reflects it.";
  for (const html of [ebay, mercari, depop, depopPoshmark, mercariPoshmark]) {
    assert.ok(!html.includes(generic), "Generic shipping FAQ should not be reused");
  }
  assert.ok(ebay.includes("eBay's final value fee generally includes buyer-paid shipping"));
  assert.ok(mercari.includes("Mercari's seller-fee base includes the item price plus buyer-paid shipping"));
  assert.ok(depop.includes("Depop's payment-processing fee is based on the buyer-paid amount"));
  assert.ok(depopPoshmark.includes("the fee treatment differs"));
  assert.ok(mercariPoshmark.includes("Mercari includes buyer-paid shipping in its seller-fee base"));
});

test("Marketplace comparison CTAs explain the actual comparison inputs", () => {
  const poshmarkEbay = readFileSync(join(root, "poshmark-vs-ebay.html"), "utf8");
  const depopPoshmark = readFileSync(join(root, "depop-vs-poshmark.html"), "utf8");
  const mercariPoshmark = readFileSync(join(root, "mercari-vs-poshmark.html"), "utf8");
  const generic = "Enter your sale price, item cost, and shipping to see estimated fees and profit side by side.";
  for (const html of [poshmarkEbay, depopPoshmark, mercariPoshmark]) {
    assert.ok(!html.includes(generic), "Generic comparison CTA should not be reused");
  }
  assert.ok(poshmarkEbay.includes("eBay's total-sale fee base with Poshmark's order-price commission"));
  assert.ok(depopPoshmark.includes("Depop's processing and optional boost charges"));
  assert.ok(mercariPoshmark.includes("Mercari's buyer-paid shipping fee base"));
});


test("contact and marketplace fee changes pages expose complete Open Graph image metadata", () => {
  for (const file of ["contact.html", "2026-marketplace-fee-changes.html"]) {
    const html = readFileSync(join(root, file), "utf8");
    const start = html.indexOf("<head");
    const end = html.indexOf("</head>");
    const head = start >= 0 && end >= 0 ? html.slice(start, end + 7) : "";
    assert.ok(head.includes('<meta property="og:image" content="https://www.reseller-fee-calculator.com/og-image.jpg">'), file + " Open Graph image");
    assert.ok(head.includes('<meta property="og:title"'), file + " Open Graph title");
    assert.ok(head.includes('<meta property="og:description"'), file + " Open Graph description");
    assert.ok(head.includes('<meta name="twitter:card" content="summary_large_image">'), file + " X card");
    assert.equal((head.match(/property="og:image"/gi) || []).length, 1, file + " must have one Open Graph image");
  }
});


test("Ahrefs-flagged pages retain complete X summary-card metadata", () => {
  const files = [
    "compare-reseller-fees.html",
    "methodology.html",
    "etsy-vs-depop.html",
    "about.html",
    "whatnot-fee-calculator.html",
    "vinted-vs-depop.html",
    "whatnot-vs-ebay.html",
    "ebay-vs-mercari.html",
    "how-to-price-for-resale.html",
    "facebook-marketplace-vs-ebay.html",
    "contact.html",
    "2026-marketplace-fee-changes.html"
  ];
  for (const file of files) {
    const html = readFileSync(join(root, file), "utf8");
    const start = html.indexOf("<head");
    const end = html.indexOf("</head>");
    const head = start >= 0 && end >= 0 ? html.slice(start, end + 7) : "";
    for (const name of ["twitter:card", "twitter:title", "twitter:description", "twitter:image"]) {
      assert.match(head, new RegExp('<meta name="' + name + '" content="[^"]+">'), file + " " + name);
      assert.equal((head.match(new RegExp('name="' + name + '"', "gi")) || []).length, 1, file + " must have one " + name);
    }
    assert.match(head, /<meta name="twitter:card" content="summary_large_image">/, file + " X card type");
  }
});

test("Facebook Marketplace vs eBay title stays concise without changing its canonical URL", () => {
  const html = readFileSync(join(root, "facebook-marketplace-vs-ebay.html"), "utf8");
  const title = (html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || "";
  assert.ok(title.length <= 60, "Facebook Marketplace vs eBay title should be 60 characters or fewer");
  assert.ok(html.includes('<link rel="canonical" href="https://www.reseller-fee-calculator.com/facebook-marketplace-vs-ebay">'));
});

test("homepage links directly to every published marketplace comparison page", () => {
  const html = readFileSync(join(root, "index.html"), "utf8");
  for (const [slug, label] of [
    ["/poshmark-vs-ebay", "Poshmark vs eBay fees"],
    ["/depop-vs-poshmark", "Depop vs Poshmark fees"],
    ["/mercari-vs-poshmark", "Mercari vs Poshmark fees"],
    ["/ebay-vs-mercari", "eBay vs Mercari fees"],
    ["/etsy-vs-depop", "Etsy vs Depop fees"],
    ["/facebook-marketplace-vs-ebay", "Facebook Marketplace vs eBay fees"],
    ["/vinted-vs-depop", "Vinted vs Depop fees"],
    ["/whatnot-vs-ebay", "Whatnot vs eBay fees"]
  ]) {
    assert.ok(html.includes('href="' + slug + '">' + label + '</a>'), "homepage must link to " + slug);
  }
});


test("seven-platform comparison includes the requested marketplaces and estimates optional eBay ads", () => {
  const calculator = loadCalculator();
  assert.deepEqual(Array.from(calculator.COMPARE_PLATFORMS), ["eBay", "Poshmark", "Mercari", "Etsy", "Depop", "Vinted", "Whatnot"]);
  const personalSale = calculator.forward("Vinted", 50, 10, 5, 8, 4, {});
  assert.equal(personalSale.fee, 0);
  assert.equal(personalSale.net, 45);
  assert.equal(personalSale.profit, 35);
  const standard = calculator.forward("eBay", 50, 10, 5, 5, 4, {});
  const promoted = calculator.forward("eBay", 50, 10, 5, 5, 4, { ebayPromotedRate: 0.05 });
  assert.ok(promoted.fee > standard.fee);
  assert.equal(calculator.round(promoted.fee - standard.fee), calculator.round((50 + 5 + 4) * 0.05));
});

test("Vinted reverse pricing does not count buyer-paid shipping as seller proceeds", () => {
  const calculator = loadCalculator();
  const branch = calculator.reverse("Vinted", 10, 25, 5, "amount", 99, 99, {})[0];
  assert.ok(branch);
  assert.equal(calculator.round(branch.price), 40);
  const actual = calculator.minimumPriceForTarget("Vinted", branch, 10, 25, 5, "amount", 99, 99, {});
  assert.equal(actual.price, 40);
  assert.equal(calculator.forward("Vinted", 40, 10, 5, 99, 99, {}).profit, 25);
});

test("homepage retains the full comparison while specialist calculators stay focused", () => {
  const homepage = readFileSync(join(root, "index.html"), "utf8");
  assert.match(homepage, /data-calc="compare"/, "homepage comparison mode");
  assert.match(homepage, /value="reverse">Find minimum listing price for target profit/, "homepage reverse mode");
  assert.match(homepage, /Vinted is included only as a U\.S\. personal-sale payout reference/i, "homepage Vinted restriction");

  const specialistPages = [
    ["ebay-fee-calculator.html", /data-calc="forward"/],
    ["poshmark-fee-calculator.html", /data-calc="forward"/],
    ["mercari-fee-calculator.html", /data-calc="forward"/],
    ["etsy-fee-calculator.html", /data-calc="forward"/],
    ["depop-fee-calculator.html", /data-calc="forward"/],
    ["vinted-fee-calculator.html", /data-calc="vinted"/],
    ["whatnot-fee-calculator.html", /whatnot-fee\.js/]
  ];

  for (const [file, calculatorPattern] of specialistPages) {
    const html = readFileSync(join(root, file), "utf8");
    assert.doesNotMatch(html, /data-calc="compare"/, file + " must not duplicate the full comparison calculator");
    assert.match(html, /href="\/#cross-platform-comparison"/, file + " must link to the homepage comparison");
    assert.match(html, calculatorPattern, file + " specialist calculator");
    assert.match(html, file === "poshmark-fee-calculator.html" ? /Last verified: December 22, 2026/i : file === "depop-fee-calculator.html" ? /Fee details checked January 2, 2027/i : /Last verified: December 19, 2026/i, file + " verified note");
    assert.match(html, /"@type":"WebApplication"/, file + " WebApplication schema");
    assert.match(html, /"@type":"FAQPage"/, file + " FAQPage schema");
  }

  const vinted = readFileSync(join(root, "vinted-fee-calculator.html"), "utf8");
  assert.match(vinted, /Important U\.S\. account restriction/i);
});

test("each marketplace calculator contains the three requested worked price tiers and edge cases", () => {
  for (const [file, platform] of [["ebay-fee-calculator.html","eBay"],["poshmark-fee-calculator.html","Poshmark"],["mercari-fee-calculator.html","Mercari"],["etsy-fee-calculator.html","Etsy"],["depop-fee-calculator.html","Depop"],["vinted-fee-calculator.html","Vinted"],["whatnot-fee-calculator.html","Whatnot"]]) {
    const html = readFileSync(join(root, file), "utf8");
    assert.ok(html.includes("Three " + platform + " pricing scenarios: $15, $75, and $275") || html.includes("Three " + platform + " personal-sale scenarios: $15, $75, and $275"));
    assert.ok(html.includes(platform + " platform edge cases &amp; gotchas"));
    for (const price of ["$15.00", "$75.00", "$275.00"]) assert.ok(html.includes(price), file + " " + price);
  }
});

test("FAQPage structured data matches the visible platform FAQ questions", () => {
  for (const file of ["ebay-fee-calculator.html","poshmark-fee-calculator.html","mercari-fee-calculator.html","etsy-fee-calculator.html","depop-fee-calculator.html","vinted-fee-calculator.html","whatnot-fee-calculator.html"]) {
    const html = readFileSync(join(root, file), "utf8");
    const visible = [...html.matchAll(/<section\b[^>]*class=["'][^"']*\bfaq\b[^"']*["'][^>]*>([\s\S]*?)<\/section>/gi)].map(m => m[1]).join("\n");
    const visibleCount = [...visible.matchAll(/<h3[^>]*>[\s\S]*?<\/h3>\s*<p[^>]*>[\s\S]*?<\/p>/gi)].length;
    const schemas = [...html.matchAll(/<script type=["']application\/ld\+json["']>([\s\S]*?)<\/script>/gi)].map(m => JSON.parse(m[1]));
    const faq = schemas.flatMap(s => s["@graph"] || [s]).find(s => s["@type"] === "FAQPage");
    assert.ok(faq, file + " FAQPage schema");
    assert.equal(faq.mainEntity.length, visibleCount, file + " FAQ count");
  }
});

test("indexed pages link contextually to all seven dedicated marketplace fee calculators", () => {
  for (const file of ["index.html","reseller-tax-guide.html","depop-vs-poshmark.html"]) {
    const html = readFileSync(join(root, file), "utf8");
    for (const slug of ["ebay","poshmark","mercari","etsy","depop","vinted","whatnot"]) assert.ok(html.includes('href="/' + slug + '-fee-calculator"'), file + " missing " + slug);
  }
});

test("reverse-pricing returns a cent-rounded minimum for every comparison platform", () => {
  const calculator = loadCalculator();
  const options = { ebayCategory: "standard", ebayPromotedRate: 0.02, whatnotCategory: "fashion", whatnotVolume: 0 };
  for (const platform of calculator.COMPARE_PLATFORMS) {
    const branches = calculator.reverse(platform, 10, 25, 5, "amount", 4, 2, options);
    assert.ok(branches.length, platform + " must return a reverse-price branch");
    const candidates = branches.map(branch => calculator.minimumPriceForTarget(platform, branch, 10, 25, 5, "amount", 4, 2, options)).filter(Boolean);
    assert.ok(candidates.length, platform + " must produce a verified minimum price");
    const best = candidates.sort((a, b) => a.price - b.price)[0];
    const result = calculator.forward(platform, best.price, 10, 5, 4, 2, options);
    assert.ok(result.profit >= 25 - 1e-8, platform + " must meet target profit");
    if (best.price >= 0.01) {
      const prior = calculator.forward(platform, calculator.round(best.price - 0.01), 10, 5, 4, 2, options);
      assert.ok(prior.profit < 25 + 1e-8, platform + " price should be the minimum cent");
    }
  }
});


test("calculator recalculates once per input event without duplicate change listeners", () => {
  const app = readFileSync(join(root, "app.js"), "utf8");
  assert.ok(app.includes('root.addEventListener("input", go);'));
  assert.ok(app.includes('root.addEventListener("input", trackUse);'));
  assert.ok(!app.includes('root.addEventListener("change", go)'));
  assert.ok(!app.includes('root.addEventListener("change", trackUse)'));
});


test("maximum-buy-price helper protects target profit across all seven comparison rows", () => {
  const calculator = loadCalculator();
  const options = { ebayCategory: "standard", ebayPromotedRate: 0.02, whatnotCategory: "fashion", whatnotVolume: 0, depopBoosted: true, depopUsesOwnShipping: true, mercariInstantPay: true };
  for (const platform of calculator.COMPARE_PLATFORMS) {
    for (const type of ["amount", "margin"]) {
      const target = type === "amount" ? 12 : 20;
      const result = calculator.maximumBuyPrice(platform, 75, target, 5, type, 4, 2, options);
      assert.ok(result);
      if (result.feasible) {
        const actual = calculator.forward(platform, 75, result.maximumBuyPrice, 5, 4, 2, options);
        assert.ok(type === "amount" ? actual.profit >= target - 1e-8 : actual.margin >= target - 1e-8, platform + " must preserve target");
        const nextCent = calculator.forward(platform, 75, result.maximumBuyPrice + 0.01, 5, 4, 2, options);
        assert.ok(type === "amount" ? nextCent.profit < target + 1e-8 : nextCent.margin < target + 1e-8, platform + " cap must be the highest cent");
      }
    }
  }
  assert.equal(calculator.maximumBuyPrice("eBay", 75, 100, 5, "margin", 4, 2, options), null);
});

test("homepage offers maximum-buy-price mode and CSV success feedback", () => {
  const html = readFileSync(join(root, "index.html"), "utf8");
  const app = readFileSync(join(root, "app.js"), "utf8");
  const css = readFileSync(join(root, "styles.css"), "utf8");
  assert.match(html, /value="max-buy">Find maximum inventory buy price/);
  assert.match(app, /function maximumBuyPrice\(/);
  assert.match(app, /calculator_mode: root\._comparisonMode/);
  assert.match(app, /is-downloaded/);
  assert.match(css, /\.button\.secondary\.is-downloaded/);
});


test("homepage provides a PDF profit report for the current comparison results", () => {
  const html = readFileSync(join(root, "index.html"), "utf8");
  const app = readFileSync(join(root, "app.js"), "utf8");
  assert.match(html, /data-export-pdf>Download PDF report/);
  assert.ok(app.includes("function buildComparisonPdf("));
  assert.ok(app.includes("application/pdf"));
  assert.match(app, /calculator_pdf_exported/);
  assert.match(app, /data-export-pdf/);
  assert.ok(app.includes("reseller-platform-profit-report.pdf"));
});


test("PDF profit report uses a centered colored title and marketplace section styling", () => {
  const app = readFileSync(join(root, "app.js"), "utf8");
  assert.match(app, /612 - titleWidth/);
  assert.match(app, /0\.08 0\.20 0\.36 rg/);
  assert.match(app, /0\.12 0\.62 0\.60 rg/);
  assert.match(app, /kind: "section"/);
  assert.match(app, /pageIndex \+ 1/);
});


test("PDF report highlights the best estimated result and includes a branded footer", () => {
  const app = readFileSync(join(root, "app.js"), "utf8");
  assert.match(app, /TOP ESTIMATED RESULT/);
  assert.match(app, /estimated_profit_at_max_buy/);
  assert.match(app, /estimated_net_profit/);
  assert.match(app, /reseller-fee-calculator\.com/);
});


test("homepage explains U.S. seller-account fee assumptions to international visitors", () => {
  const html = readFileSync(join(root, "index.html"), "utf8");
  const schemaStart = html.indexOf('<script type="application/ld+json">');
  const schemaEnd = html.indexOf("</script>", schemaStart);
  const schema = JSON.parse(html.slice(schemaStart + '<script type="application/ld+json">'.length, schemaEnd));
  const faq = schema["@graph"].find(item => item["@type"] === "FAQPage");
  const question = faq.mainEntity.find(item => item.name === "Can I use this calculator from outside the United States?");
  assert.ok(html.includes("for sellers worldwide"));
  assert.ok(html.includes("U.S. marketplace seller-account fee assumptions"));
  assert.ok(html.includes("If your account is registered in another country"));
  assert.ok(question, "international-use FAQ must be represented in FAQPage schema");
  assert.ok(question.acceptedAnswer.text.includes("U.S. fee assumptions and U.S. dollars"));
});

test("Google Analytics loads only on the production domains, not Vercel previews", () => {
  const app = readFileSync(join(root, "app.js"), "utf8");
  assert.ok(app.includes('var isProductionAnalyticsHost = typeof location !== "undefined" && ('));
  assert.ok(app.includes('typeof location !== "undefined"'));
  assert.ok(app.includes('location.hostname === "www.reseller-fee-calculator.com"'));
  assert.ok(app.includes('|| location.hostname === "reseller-fee-calculator.com"'));
  const guardStart = app.indexOf("if (isProductionAnalyticsHost) {");
  const guardEnd = app.indexOf("\n  }", guardStart);
  assert.ok(guardStart >= 0 && guardEnd > guardStart, "GA4 loading must be inside the production-host guard");
  const guardedBlock = app.slice(guardStart, guardEnd);
  assert.ok(guardedBlock.includes('window.gtag("config", "G-26QJXYLK0V")'));
  assert.ok(guardedBlock.includes("document.head.appendChild(googleTag)"));
});

test("Depop bundle guidance explains order totals and mixed Boost estimates", () => {
  const html = readFileSync(join(root, "depop-fee-calculator.html"), "utf8");
  const schemaStart = html.indexOf('<script type="application/ld+json">');
  const schemaEnd = html.indexOf("</script>", schemaStart);
  const schema = JSON.parse(html.slice(schemaStart + '<script type="application/ld+json">'.length, schemaEnd));
  const faq = schema["@graph"].find(item => item["@type"] === "FAQPage");
  const question = faq.mainEntity.find(item => item.name === "Can I estimate a Depop bundle order?");
  assert.ok(html.includes("enter the combined item sale amount and combined item cost"));
  assert.ok(html.includes("estimate the boosted portion separately"));
  assert.ok(question, "bundle guidance must be represented in FAQPage schema");
  assert.ok(question.acceptedAnswer.text.includes("one $0.45 fixed processing component per transaction"));
  const international = faq.mainEntity.find(item => item.name === "Does this U.S. Depop calculator work for sellers based outside the U.S.?");
  assert.ok(html.includes("This calculator follows U.S. seller-account fees, not your visitor location."));
  assert.ok(international, "international seller-account warning must be represented in FAQPage schema");
  assert.ok(international.acceptedAnswer.text.includes("10% selling fee"));
});

test("dedicated reverse pricing calculator supports shareable results and downloadable reports", () => {
  const html = readFileSync(join(root, "reverse-price-calculator.html"), "utf8");
  const app = readFileSync(join(root, "app.js"), "utf8");
  assert.match(html, /data-share-result/);
  assert.match(html, /data-export-csv/);
  assert.match(html, /data-export-pdf/);
  assert.match(html, /data-share-status/);
  assert.match(app, /root._comparisonMode = "reverse"/);
  assert.match(app, /minimum_listing_price/);
  assert.match(app, /LOWEST REQUIRED LISTING PRICE/);
  assert.match(app, /reseller-minimum-listing-prices\.csv/);
  assert.match(app, /reseller-minimum-listing-prices\.pdf/);
  assert.match(app, /searchParams.set\("calculator", calculatorType\)/);
  assert.match(app, /currentUrl.searchParams.get\("calculator"\) === "reverse"/);
  assert.match(app, /calculator_result_shared/);
  assert.match(app, /calculator_csv_exported/);
  assert.match(app, /calculator_pdf_exported/);
});
