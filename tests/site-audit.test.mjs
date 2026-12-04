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
    assert.match(html, /app\.js\?v=20261204-1/, file + " must load the cache-busted calculator script");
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

test("eBay forward fee includes buyer sales tax in the fee base but not seller proceeds", () => {
  const calculator = loadCalculator();
  const withoutTax = calculator.forward("eBay", 100, 20, 5, 10, 0);
  const withTax = calculator.forward("eBay", 100, 20, 5, 10, 8);
  assert.ok(Math.abs((withTax.fee - withoutTax.fee) - 1.088) < 0.000001);
  assert.ok(Math.abs((withoutTax.net - withTax.net) - 1.088) < 0.000001);
});

test("eBay reverse dollar-profit calculation reconciles with forward fees and buyer tax", () => {
  const calculator = loadCalculator();
  const result = calculator.reverse("eBay", 20, 30, 5, "amount", 10, 8)[0];
  const forward = calculator.forward("eBay", result.price, 20, 5, 10, 8);
  assert.ok(Math.abs(forward.profit - 30) < 0.000001);
});

test("eBay reverse margin calculation reconciles with forward fees and buyer tax", () => {
  const calculator = loadCalculator();
  const result = calculator.reverse("eBay", 20, 25, 5, "margin", 10, 8)[0];
  const forward = calculator.forward("eBay", result.price, 20, 5, 10, 8);
  assert.ok(Math.abs(forward.profit / result.price - 0.25) < 0.000001);
});

test("homepage has one consistent marketplace navigation and no duplicate floating menu", () => {
  const html = readFileSync(join(root, "index.html"), "utf8");
  assert.match(html, /<nav id="site-nav"[\s\S]*?href="\/whatnot-fee-calculator">Whatnot<\/a>[\s\S]*?<\/nav>/);
  assert.doesNotMatch(html, /LEFT SIDE MENU|openSideMenu|sideMenuOverlay/);
});

test("eBay calculator exposes buyer sales tax and explains the fee basis", () => {
  const html = readFileSync(join(root, "ebay-fee-calculator.html"), "utf8");
  assert.match(html, /data-in="tax"/);
  assert.match(html, /first \$7,500/);
  assert.match(html, /buyer sales tax/i);
});
