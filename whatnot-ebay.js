/* Whatnot vs eBay comparison calculator — U.S. standard fee estimates. */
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
  function tierFor(volume) {
    var tier = 0;
    for (var i = 1; i < TIERS.length; i++) if (volume >= TIERS[i]) tier = i;
    return tier;
  }
  function calculate(input) {
    var price = Math.max(0, Number(input.price) || 0);
    var cost = Math.max(0, Number(input.cost) || 0);
    var sellerShipping = Math.max(0, Number(input.sellerShipping) || 0);
    var buyerShipping = Math.max(0, Number(input.buyerShipping) || 0);
    var buyerTax = Math.max(0, Number(input.buyerTax) || 0);
    var volume = Math.max(0, Number(input.volume) || 0);
    var category = RATES[input.category] ? input.category : "fashion";
    var tier = tierFor(volume);
    var whatnotRate = RATES[category][tier];
    var whatnotCommission = price * whatnotRate;
    var orderValue = price + buyerShipping + buyerTax;
    var whatnotProcessing = orderValue * 0.029 + 0.30;
    var whatnotFee = whatnotCommission + whatnotProcessing;
    var ebayFeeBase = price + buyerShipping + buyerTax;
    var ebayVariable = Math.min(ebayFeeBase, 7500) * 0.136 + Math.max(0, ebayFeeBase - 7500) * 0.0235;
    var ebayOrderFee = ebayFeeBase <= 10 ? 0.30 : 0.40;
    var ebayFee = ebayVariable + ebayOrderFee;
    return [
      { name: "Whatnot", fee: whatnotFee, commission: whatnotCommission, processing: whatnotProcessing,
        rate: whatnotRate, tier: tier, tierLabel: tier === 0 ? "Standard" : "Tier " + tier,
        feeBase: price, processingBase: orderValue },
      { name: "eBay", fee: ebayFee, commission: ebayVariable, processing: 0,
        orderFee: ebayOrderFee, rate: ebayFeeBase > 7500 ? 0.136 : 0.136,
        feeBase: ebayFeeBase, processingBase: 0 }
    ].map(function (row) {
      row.net = price + buyerShipping - row.fee - sellerShipping;
      row.profit = row.net - cost;
      row.margin = price > 0 ? row.profit / price * 100 : 0;
      return row;
    }).sort(function (a, b) { return b.profit - a.profit; });
  }
  window.WhatnotEbayCalculator = { calculate: calculate, tierFor: tierFor, rates: RATES };
  var root = document.querySelector("[data-whatnot-ebay-calc]");
  if (!root) return;
  var money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
  var value = function (key) {
    var el = root.querySelector('[data-in="' + key + '"]');
    return el ? el.value : "0";
  };
  var round = function (amount) { return Math.round((amount + Number.EPSILON) * 100) / 100; };
  var render = function () {
    var categoryEl = root.querySelector('[data-in="category"]');
    var rows = calculate({
      price: value("price"), cost: value("cost"), sellerShipping: value("ship"),
      buyerShipping: value("buyer"), buyerTax: value("tax"), volume: value("volume"),
      category: categoryEl ? categoryEl.value : "fashion"
    });
    var out = root.querySelector("[data-out]");
    out.innerHTML = rows.map(function (row, index) {
      var details = row.name === "Whatnot"
        ? ["Commission (" + (row.rate * 100).toFixed(2).replace(/0+$/, "").replace(/\\.$/, "") + "%, " + row.tierLabel + "): " + money.format(round(row.commission)),
           "Payment processing (2.9% + $0.30): " + money.format(round(row.processing)),
           "Commission base (item price only): " + money.format(round(row.feeBase)),
           "Processing base (item + buyer shipping + tax): " + money.format(round(row.processingBase))]
        : ["Final value fee estimate (13.6% up to $7,500; 2.35% above): " + money.format(round(row.commission)),
           "Per-order fee: " + money.format(round(row.orderFee)),
           "Final value fee base (item + buyer shipping + tax): " + money.format(round(row.feeBase))];
      return '<article class="result-card' + (index === 0 ? ' result-card--best' : '') + '">' +
        '<h3>' + row.name + '</h3>' + (index === 0 ? '<p class="badge">Best estimated profit</p>' : '') +
        '<p>Estimated marketplace fees: <strong>' + money.format(round(row.fee)) + '</strong></p>' +
        '<ul>' + details.map(function (line) { return '<li>' + line + '</li>'; }).join('') + '</ul>' +
        '<p>Net payout after seller shipping: ' + money.format(round(row.net)) + '</p>' +
        '<p>Estimated profit: <strong>' + money.format(round(row.profit)) + '</strong></p>' +
        '<p>Profit margin: ' + row.margin.toFixed(1) + '%</p></article>';
    }).join("");
    var difference = Math.abs(rows[0].profit - rows[1].profit);
    root.querySelector("[data-reco]").innerHTML =
      '<p>Based on these inputs, <strong>' + rows[0].name + '</strong> has the higher estimated profit by <strong>' +
      money.format(round(difference)) + '</strong>. This does not predict which marketplace will sell the item faster.</p>';
  };
  root.addEventListener("input", render);
  root.addEventListener("change", render);
  render();
})();