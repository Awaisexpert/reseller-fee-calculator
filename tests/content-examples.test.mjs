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


test("Whatnot category schedules cover all seven sales tiers and exact boundaries", () => {
  const calculator = loadCalculator();
  const tiers = [0, 15000, 35000, 50000, 100000, 250000, 500000];
  const schedules = {
    sports: [0.08, 0.0775, 0.075, 0.0725, 0.07, 0.0675, 0.065],
    tcg: [0.08, 0.0775, 0.075, 0.0725, 0.07, 0.0675, 0.065],
    fashion: [0.08, 0.07, 0.065, 0.055, 0.05, 0.045, 0.045],
    collectibles: [0.08, 0.0725, 0.065, 0.06, 0.05, 0.05, 0.05],
    coins: [0.04, 0.039, 0.038, 0.037, 0.036, 0.0355, 0.035],
    other: [0.08, 0.07, 0.065, 0.055, 0.04, 0.04, 0.04]
  };
  for (const [category, rates] of Object.entries(schedules)) {
    assert.equal(Array.from(calculator.WHATNOT_RATES[category]).length, tiers.length, category + " tier count");
    tiers.forEach((threshold, index) => {
      assert.equal(calculator.whatnotRate(category, threshold), rates[index], category + " at $" + threshold);
      if (index > 0) {
        assert.equal(calculator.whatnotRate(category, threshold - 0.01), rates[index - 1], category + " immediately below $" + threshold);
      }
    });
  }
});

test("eBay per-order fee changes immediately above $10 and sneaker rate starts at $150", () => {
  const calculator = loadCalculator();
  assert.ok(Math.abs(calculator.ebayFee("standard", 10) - 1.66) < 1e-10);
  assert.ok(Math.abs(calculator.ebayFee("standard", 10.01) - (10.01 * 0.136 + 0.40)) < 1e-10);
  assert.ok(Math.abs(calculator.ebayFee("sneakers", 149.99) - (149.99 * 0.136 + 0.40)) < 1e-10);
  assert.ok(Math.abs(calculator.ebayFee("sneakers", 150) - 12) < 1e-10);
  assert.ok(Math.abs(calculator.ebayFee("standard", 7500) - (7500 * 0.136 + 0.40)) < 1e-8);
  assert.ok(Math.abs(calculator.ebayFee("standard", 7500.01) - (7500 * 0.136 + 0.01 * 0.0235 + 0.40)) < 1e-8);
});

test("Poshmark flat fee applies below $15 and 20% begins at exactly $15", () => {
  const calculator = loadCalculator();
  assert.equal(calculator.forward("Poshmark", 14.99, 0, 0, 0, 0).fee, 2.95);
  assert.equal(calculator.forward("Poshmark", 15, 0, 0, 0, 0).fee, 3);
});

test("Etsy exposes its listing, transaction, and processing components without changing total fees", () => {
  const calculator = loadCalculator();
  const result = calculator.forward("Etsy", 50, 10, 0, 5, 4, { giftWrap: 2 });
  assert.equal(Math.round(result.feeBreakdown.listing * 100) / 100, 0.20);
  assert.equal(Math.round(result.feeBreakdown.transaction * 100) / 100, 3.71);
  assert.equal(Math.round(result.feeBreakdown.processing * 100) / 100, 2.02);
  assert.equal(Math.round(result.fee * 100) / 100, 5.93);
  assert.equal(Math.round(result.fee * 100) / 100,
    Math.round((result.feeBreakdown.listing + result.feeBreakdown.transaction + result.feeBreakdown.processing) * 100) / 100);
});

test("Depop Boost fee base differs correctly between platform-label and seller-arranged shipping", () => {
  const calculator = loadCalculator();
  const label = calculator.forward("Depop", 50, 0, 0, 5, 4, { depopBoosted: true, depopUsesOwnShipping: false });
  const own = calculator.forward("Depop", 50, 0, 0, 5, 4, { depopBoosted: true, depopUsesOwnShipping: true });
  assert.equal(Math.round(label.boostFee * 100) / 100, 6.00);
  assert.equal(Math.round(own.boostFee * 100) / 100, 6.60);
  assert.equal(Math.round((own.fee - label.fee) * 100) / 100, 0.60);
});

test("reverse-price margin estimates meet the target and the previous cent does not", () => {
  const calculator = loadCalculator();
  const options = { whatnotCategory: "fashion", whatnotVolume: 500000, giftWrap: 2, depopBoosted: true, depopUsesOwnShipping: true, mercariInstantPay: true };
  for (const platform of ["eBay", "Poshmark", "Mercari", "Etsy", "Depop", "Whatnot"]) {
    const branches = calculator.reverse(platform, 12, 25, 4, "margin", 3, 2, options);
    assert.ok(branches.length, platform + " should return a 25% margin branch");
    const actual = calculator.minimumPriceForTarget(platform, branches[0], 12, 25, 4, "margin", 3, 2, options);
    assert.ok(actual, platform + " should reach the target margin");
    assert.ok(actual.margin + 1e-8 >= 25, platform + " target margin");
    const previous = calculator.forward(platform, Math.round((actual.price - 0.01) * 100) / 100, 12, 4, 3, 2, options);
    assert.ok(previous.margin + 1e-8 < 25, platform + " previous cent must be below target");
  }
});

test("Etsy fee breakdown is rendered on the calculator and comparison results", () => {
  const app = readFileSync(root + "/app.js", "utf8");
  assert.match(app, /Fee breakdown: /);
  assert.match(app, /feeBreakdownHtml\(r\.feeBreakdown\)/);
  assert.match(app, /feeBreakdownHtml\(best\.result\.feeBreakdown\)/);
});


test("specialist marketplace pages keep their own calculator and link to the homepage comparison", () => {
  const homepage = readFileSync(root + "/index.html", "utf8");
  assert.match(homepage, /id="cross-platform-comparison"[^>]*data-calc="compare"/);

  const specialistPages = [
    ["ebay-fee-calculator.html", /data-calc="forward"/],
    ["poshmark-fee-calculator.html", /data-calc="forward"/],
    ["mercari-fee-calculator.html", /data-calc="forward"/],
    ["etsy-fee-calculator.html", /data-calc="forward"/],
    ["depop-fee-calculator.html", /data-calc="forward"/],
    ["vinted-fee-calculator.html", /data-calc="vinted"/],
    ["whatnot-fee-calculator.html", /whatnot-fee\.js/]
  ];

  for (const [path, calculatorPattern] of specialistPages) {
    const html = readFileSync(root + "/" + path, "utf8");
    assert.doesNotMatch(html, /id="cross-platform-comparison"/, path + " must not duplicate the full comparison widget");
    assert.doesNotMatch(html, /data-calc="compare"/, path + " must not initialize the duplicate comparison calculator");
    assert.match(html, calculatorPattern, path + " must retain its specialist calculator");
    assert.match(html, /href="\/#cross-platform-comparison"/, path + " must link to the full comparison tool");
  }
});


test("eBay order-fee threshold example matches the standard fee engine", () => {
  const calculator = loadCalculator();
  assert.equal(Math.round(calculator.ebayFee("standard", 10) * 100) / 100, 1.66);
  assert.equal(Math.round(calculator.ebayFee("standard", 10.01) * 100) / 100, 1.76);
  const html = readFileSync(root + "/ebay-fee-calculator.html", "utf8");
  assert.match(html, /Why eBay's \$10 order threshold matters/);
  assert.match(html, /total order amount, not just the item price/);
});

test("Depop page explains the October 28, 2026 US shipping-method cutoff", () => {
  const html = readFileSync(root + "/depop-fee-calculator.html", "utf8");
  assert.match(html, /October 28, 2026/);
  assert.match(html, /new listings use a Depop shipping label/);
  assert.match(html, /qualifying legacy listings/);
  assert.match(html, /new listings use Depop shipping labels/);
  assert.match(html, /buyer views the boosted listing and purchases within 28 days/);
  assert.match(html, /Depop Boost: why the shipping method changes the fee/);
});

test("Mercari Instant Pay is described as a withdrawal-level cost, not a per-order fee", () => {
  const html = readFileSync(root + "/mercari-fee-calculator.html", "utf8");
  assert.match(html, /\$3 per completed withdrawal/);
  assert.match(html, /If one withdrawal covers several sales, divide the \$3 across those sales/);
  assert.match(html, /not \$3 per order/);
  assert.match(html, /If one withdrawal covers several sales, allocate the \$3 across those sales/);
  const calculator = loadCalculator();
  const one = calculator.forward("Mercari", 50, 15, 5, 5, 0, { mercariInstantPay: true });
  assert.equal(one.payoutFee, 3);
});

test("Poshmark threshold table matches the exact under-$15 and $15 commission boundary", () => {
  const calculator = loadCalculator();
  const below = calculator.forward("Poshmark", 14.99, 0, 0, 0, 0);
  const at = calculator.forward("Poshmark", 15, 0, 0, 0, 0);
  assert.equal(below.fee, 2.95);
  assert.equal(at.fee, 3);
  assert.equal(Math.round((below.net - at.net) * 100) / 100, 0.04);
  const html = readFileSync(root + "/poshmark-fee-calculator.html", "utf8");
  assert.match(html, /final item price after any seller discount/);
  assert.match(html, /one cent can change your proceeds/);
  assert.match(html, /final item price after seller discounts/);
});
