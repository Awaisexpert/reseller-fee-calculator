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

test("reseller profit worked example matches the shared forward fee engine", () => {
  const calculator = loadCalculator();
  const inputs = { price: 50, cost: 10, sellerShipping: 5, buyerShipping: 5, buyerTax: 4 };
  const expected = {
    eBay: { fee: 8.42, net: 41.58, profit: 31.58 },
    Poshmark: { fee: 10.00, net: 35.00, profit: 25.00 },
    Mercari: { fee: 5.50, net: 44.50, profit: 34.50 },
    Etsy: { fee: 5.80, net: 44.20, profit: 34.20 },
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
  assert.match(html, /<th scope="row">Depop<\/th><td>\$2\.40<\/td><td>\$47\.60<\/td><td>\$37\.60<\/td>/);
  assert.match(html, /<th scope="row">Poshmark<\/th><td>\$10\.00<\/td><td>\$35\.00<\/td><td>\$25\.00<\/td>/);
});
