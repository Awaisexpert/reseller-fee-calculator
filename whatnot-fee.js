/* Standalone Whatnot U.S. fee calculator with current category and sales tiers. */
(function () {
  "use strict";
  var TIERS = [0, 15000, 35000, 50000, 100000, 250000, 500000];
  var RATES = {
    sports: [0.08, 0.0775, 0.075, 0.0725, 0.07, 0.0675, 0.065],
    tcg: [0.08, 0.0775, 0.075, 0.0725, 0.07, 0.0675, 0.065],
    fashion: [0.08, 0.07, 0.065, 0.055, 0.05, 0.045, 0.045],
    collectibles: [0.08, 0.0725, 0.065, 0.06, 0.05, 0.05, 0.05],
    coins: [0.04, 0.039, 0.038, 0.037, 0.036, 0.0355, 0.035],
    other: [0.08, 0.07, 0.065, 0.055, 0.04, 0.04, 0.04]
  };
  function calculate(input) {
    var price = Math.max(0, Number(input.price) || 0);
    var cost = Math.max(0, Number(input.cost) || 0);
    var sellerShipping = Math.max(0, Number(input.sellerShipping) || 0);
    var buyerShipping = Math.max(0, Number(input.buyerShipping) || 0);
    var buyerTax = Math.max(0, Number(input.buyerTax) || 0);
    var volume = Math.max(0, Number(input.volume) || 0);
    var category = RATES[input.category] ? input.category : "fashion";
    var tier = 0;
    for (var i = 1; i < TIERS.length; i++) if (volume >= TIERS[i]) tier = i;
    var rate = RATES[category][tier];
    var commission = price * rate;
    var processing = (price + buyerShipping + buyerTax) * 0.029 + 0.30;
    var fee = commission + processing;
    var net = price + buyerShipping - fee - sellerShipping;
    return { rate: rate, tier: tier, commission: commission, processing: processing, fee: fee,
      net: net, profit: net - cost, margin: price > 0 ? (net - cost) / price * 100 : 0 };
  }
  window.WhatnotFeeCalculator = { calculate: calculate, rates: RATES };
  var root = document.querySelector("[data-whatnot-fee-calc]");
  if (!root) return;
  var money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
  var value = function (key) {
    var el = root.querySelector('[data-in="' + key + '"]');
    return el ? el.value : "0";
  };
  function render() {
    var row = calculate({ price: value("price"), cost: value("cost"), sellerShipping: value("ship"),
      buyerShipping: value("buyer"), buyerTax: value("tax"), volume: value("volume"), category: value("category") });
    var tierName = row.tier === 0 ? "Standard" : "Tier " + row.tier;
    root.querySelector("[data-out]").innerHTML =
      '<article class="result-card result-card--best"><h3>Whatnot estimated fees</h3>' +
      '<p>Estimated commission rate for the next four-week period: <strong>' + (row.rate * 100).toFixed(2) + '%</strong> (' + tierName + ')</p>' +
      '<p>Commission on item price: ' + money.format(row.commission) + '</p>' +
      '<p>Payment processing (2.9% + $0.30): ' + money.format(row.processing) + '</p>' +
      '<p>Total marketplace fees: <strong>' + money.format(row.fee) + '</strong></p>' +
      '<p>Net payout after seller shipping: ' + money.format(row.net) + '</p>' +
      '<p>Estimated profit: <strong>' + money.format(row.profit) + '</strong></p>' +
      '<p>Profit margin: ' + row.margin.toFixed(1) + '%</p></article>';
  }
  root.addEventListener("input", render);
  root.addEventListener("change", render);
  render();
})();