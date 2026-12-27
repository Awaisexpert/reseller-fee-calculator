import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const root = process.cwd();

function loadCalculator() {
  const source = readFileSync(root + "/app.js", "utf8");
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

test("calculator landing pages state distinct user intents and link to the complementary tool", () => {
  const reverse = readFileSync(root + "/reverse-price-calculator.html", "utf8");
  const profit = readFileSync(root + "/reseller-profit-calculator.html", "utf8");
  const comparison = readFileSync(root + "/compare-reseller-fees.html", "utf8");

  assert.match(reverse, /when you know your target profit but have not chosen a listing price/);
  assert.match(reverse, /href="\/reseller-profit-calculator"/);
  assert.match(profit, /when you already have an expected sale price/);
  assert.match(profit, /A payout is not profit/);
  assert.match(profit, /href="\/reverse-price-calculator"/);
  assert.match(comparison, /fee-rate snapshot, not a personalized profit estimate/);
  assert.match(comparison, /href="\/marketplace-fee-guide"/);
});

test("reseller profit worked example matches the shared forward fee engine", () => {
  const calculator = loadCalculator();
  const inputs = { price: 50, cost: 10, sellerShipping: 5, buyerShipping: 5, buyerTax: 4 };
  const expected = {
    eBay: { fee: 8.42, net: 41.58, profit: 31.58 },
    Poshmark: { fee: 10.00, net: 35.00, profit: 25.00 },
    Mercari: { fee: 5.50, net: 44.50, profit: 34.50 },
    Etsy: { fee: 5.80, net: 44.21, profit: 34.21 },
    Depop: { fee: 2.40, net: 47.60, profit: 37.60 },
    Whatnot: { fee: 6.01, net: 43.99, profit: 33.99 }
  };

  for (const [platform, values] of Object.entries(expected)) {
    const actual = calculator.forward(
      platform,
      inputs.price,
      inputs.cost,
      inputs.sellerShipping,
      inputs.buyerShipping,
      inputs.buyerTax,
      { whatnotCategory: "fashion", whatnotVolume: 0 }
    );
    assert.equal(Math.round(actual.fee * 100) / 100, values.fee, platform + " fee");
    assert.equal(Math.round(actual.net * 100) / 100, values.net, platform + " net payout");
    assert.equal(Math.round(actual.profit * 100) / 100, values.profit, platform + " net profit");
  }
});

test("worked example labels buyer sales tax as a fee-base input, not seller income", () => {
  const html = readFileSync(root + "/reseller-profit-calculator.html", "utf8");
  assert.match(html, /Buyer sales tax is not counted as seller income/);
  assert.match(html, /Illustrative net payout and profit for the same \$50 item/);
  assert.match(html, /Displayed fee amounts are rounded to cents/);
  assert.match(html, /<th scope="row">Depop<\/th><td>\$2\.40<\/td><td>\$47\.60<\/td><td>\$37\.60<\/td>/);
  assert.match(html, /<th scope="row">Poshmark<\/th><td>\$10\.00<\/td><td>\$35\.00<\/td><td>\$25\.00<\/td>/);
});


test("reverse-price worked example reaches the target in the shared fee engine", () => {
  const calculator = loadCalculator();
  const inputs = { cost: 10, target: 25, sellerShipping: 5, buyerShipping: 5, buyerTax: 4 };
  const expectedPrices = {
    eBay: 42.39,
    Poshmark: 50.00,
    Mercari: 39.45,
    Etsy: 39.83,
    Depop: 36.97,
    Whatnot: 39.92
  };
  const options = { whatnotCategory: "fashion", whatnotVolume: 0 };
  for (const [platform, expectedPrice] of Object.entries(expectedPrices)) {
    const branches = calculator.reverse(
      platform,
      inputs.cost,
      inputs.target,
      inputs.sellerShipping,
      "amount",
      inputs.buyerShipping,
      inputs.buyerTax,
      options
    );
    assert.ok(branches.length, platform + " should return a target-price branch");
    const actual = calculator.minimumPriceForTarget(
      platform,
      branches[0],
      inputs.cost,
      inputs.target,
      inputs.sellerShipping,
      "amount",
      inputs.buyerShipping,
      inputs.buyerTax,
      options
    );
    assert.ok(actual, platform + " should reach the target");
    assert.equal(actual.price, expectedPrice, platform + " minimum listing price");
    assert.ok(actual.profit + 1e-8 >= inputs.target, platform + " must meet the target");
  }
});

test("reverse-price page publishes the same six-platform worked example", () => {
  const html = readFileSync(root + "/reverse-price-calculator.html", "utf8");
  assert.match(html, /Worked example: price needed to keep \$25 profit/);
  assert.match(html, /Illustrative minimum listing price for a \$25 target profit/);
  assert.match(html, /<th scope="row">eBay<\/th><td>\$42\.39<\/td>/);
  assert.match(html, /<th scope="row">Poshmark<\/th><td>\$50\.00<\/td>/);
  assert.match(html, /<th scope="row">Depop<\/th><td>\$36\.97<\/td>/);
});


test("Depop versus Poshmark same-order example matches the shared fee engine", () => {
  const calculator = loadCalculator();
  const depop = calculator.forward("Depop", 50, 15, 5, 5, 4);
  const poshmark = calculator.forward("Poshmark", 50, 15, 5, 5, 4);
  assert.equal(Math.round(depop.fee * 100) / 100, 2.40);
  assert.equal(Math.round(depop.net * 100) / 100, 47.60);
  assert.equal(Math.round(depop.profit * 100) / 100, 32.60);
  assert.equal(Math.round(poshmark.fee * 100) / 100, 10.00);
  assert.equal(Math.round(poshmark.net * 100) / 100, 35.00);
  assert.equal(Math.round(poshmark.profit * 100) / 100, 20.00);
});

test("Depop versus Poshmark page states the same-order assumptions and shipping distinction", () => {
  const html = readFileSync(root + "/depop-vs-poshmark.html", "utf8");
  assert.match(html, /Same-order profit example: Depop versus Poshmark/);
  assert.match(html, /Not part of seller proceeds or commission base/);
  assert.match(html, /\$32\.60/);
  assert.match(html, /\$20\.00/);
});


test("methodology, fee guide, and glossary now have distinct editorial roles", () => {
  const methodology = readFileSync(root + "/methodology.html", "utf8");
  const guide = readFileSync(root + "/marketplace-fee-guide.html", "utf8");
  const glossary = readFileSync(root + "/reseller-fee-glossary.html", "utf8");
  assert.match(methodology, /How official fee policies become calculator rules/);
  assert.match(methodology, /calculation method, not a second marketplace rate directory/);
  assert.match(guide, /Fee bases matter more than headline percentages/);
  assert.match(guide, /Common pricing mistake/);
  assert.match(glossary, /A marketplace charge applied when an item sells/);
  assert.match(glossary, /Payment processing fee/);
  assert.doesNotMatch(glossary, /eBay's percentage-based selling charge/);
});
