/* Vinted vs Depop comparison calculator — U.S. personal-sale estimates. */
(function () {
  "use strict";
  function calculate(input) {
    var price = Math.max(0, Number(input.price) || 0);
    var cost = Math.max(0, Number(input.cost) || 0);
    var sellerShipping = Math.max(0, Number(input.sellerShipping) || 0);
    var buyerShipping = Math.max(0, Number(input.buyerShipping) || 0);
    var buyerTax = Math.max(0, Number(input.buyerTax) || 0);
    var depopProcessing = (price + buyerShipping + buyerTax) * 0.033 + 0.45;
    var depopBoostBase = price + (input.depopUsesOwnShipping ? buyerShipping : 0);
    var depopBoost = input.depopBoosted ? depopBoostBase * 0.12 : 0;
    var vintedBuyerFee = price * 0.05 + 0.70;
    var rows = [
      { name: "Vinted", fee: 0, sellerPayout: price, buyerFeeEstimate: vintedBuyerFee,
        buyerTotalEstimate: price + vintedBuyerFee, breakdown: { selling: 0 } },
      { name: "Depop", fee: depopProcessing + depopBoost, sellerPayout: price + buyerShipping - depopProcessing - depopBoost,
        buyerFeeEstimate: 0, buyerTotalEstimate: price + buyerShipping + buyerTax,
        breakdown: { processing: depopProcessing, boost: depopBoost } }
    ];
    return rows.map(function (row) {
      row.profit = row.sellerPayout - sellerShipping - cost;
      row.margin = price > 0 ? row.profit / price * 100 : 0;
      return row;
    });
  }
  window.VintedDepopCalculator = { calculate: calculate };
  var root = document.querySelector("[data-vinted-depop-calc]");
  if (!root) return;
  var money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
  var value = function (key) {
    var el = root.querySelector('[data-in="' + key + '"]');
    return el ? el.value : "0";
  };
  var checked = function (key) {
    var el = root.querySelector('[data-in="' + key + '"]');
    return !!(el && el.checked);
  };
  var round = function (n) { return Math.round((n + Number.EPSILON) * 100) / 100; };
  var render = function () {
    var rows = calculate({
      price: value("price"), cost: value("cost"), sellerShipping: value("ship"),
      buyerShipping: value("buyer"), buyerTax: value("tax"),
      depopBoosted: checked("boost"),
      depopUsesOwnShipping: value("depop-shipping") === "own"
    });
    root.querySelector("[data-out]").innerHTML = rows.map(function (row) {
      var details = row.name === "Vinted"
        ? "<li>Seller selling fee: " + money.format(0) + "</li><li>Buyer Vinted fee estimate (not deducted from seller payout): " + money.format(round(row.buyerFeeEstimate)) + "</li><li>Item + estimated Vinted fee (before shipping and tax): " + money.format(round(row.buyerTotalEstimate)) + "</li>"
        : "<li>Payment processing (3.3% + $0.45): " + money.format(round(row.breakdown.processing)) + "</li><li>Boost fee: " + money.format(round(row.breakdown.boost)) + "</li>";
      return '<article class="result-card"><h3>' + row.name + '</h3><p>Estimated seller fees: <strong>' + money.format(round(row.fee)) + '</strong></p><ul>' + details + '</ul><p>Seller payout before item cost and your shipping expense: ' + money.format(round(row.sellerPayout)) + '</p><p>Estimated profit: <strong>' + money.format(round(row.profit)) + '</strong></p><p>Profit margin: ' + row.margin.toFixed(1) + '%</p></article>';
    }).join("");
    root.querySelector("[data-reco]").innerHTML = "<p>Vinted's seller fee estimate is $0. Depop's fee depends on processing, shipping, tax, and whether the sale qualifies for boosting. Vinted's U.S. terms limit accounts to personal, non-professional use.</p>";
  };
  root.addEventListener("input", render);
  root.addEventListener("change", render);
  render();
})();
