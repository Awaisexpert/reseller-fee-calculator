/* Etsy vs Depop comparison calculator (U.S. seller assumptions). */
(function () {
  "use strict";
  var root = document.querySelector("[data-etsy-depop-calc]");
  if (!root) return;
  var money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
  var value = function (key) {
    var el = root.querySelector('[data-in="' + key + '"]');
    return el ? el.value : "0";
  };
  var clean = function (raw) { return Math.max(0, Number(raw) || 0); };
  var round = function (amount) { return Math.round((amount + Number.EPSILON) * 100) / 100; };
  var render = function () {
    var price = clean(value("price"));
    var cost = clean(value("cost"));
    var sellerShipping = clean(value("ship"));
    var buyerShipping = clean(value("buyer"));
    var buyerTax = clean(value("tax"));
    var etsyAdsRate = clean(value("etsy-ads"));
    var depopBoosted = value("depop-boost") === "1";
    var depopOwnShipping = value("depop-shipping") === "own";
    var orderBeforeTax = price + buyerShipping;

    var etsyListing = 0.20;
    var etsyTransaction = orderBeforeTax * 0.065;
    var etsyProcessing = (orderBeforeTax + buyerTax) * 0.03 + 0.25;
    var etsyOffsiteAds = etsyAdsRate ? Math.min(orderBeforeTax * etsyAdsRate, 100) : 0;
    var etsyFee = etsyListing + etsyTransaction + etsyProcessing + etsyOffsiteAds;

    var depopProcessing = (orderBeforeTax + buyerTax) * 0.033 + 0.45;
    var depopBoostBase = price + (depopOwnShipping ? buyerShipping : 0);
    var depopBoostFee = depopBoosted ? depopBoostBase * 0.12 : 0;
    var depopFee = depopProcessing + depopBoostFee;

    var rows = [
      { name: "Etsy", fee: etsyFee, breakdown: [
        "Listing fee: " + money.format(etsyListing),
        "Transaction fee (6.5%): " + money.format(etsyTransaction),
        "Payment processing (3% + $0.25): " + money.format(etsyProcessing),
        "Offsite Ads: " + money.format(etsyOffsiteAds)
      ] },
      { name: "Depop", fee: depopFee, breakdown: [
        "Standard selling fee: " + money.format(0),
        "Payment processing (3.3% + $0.45): " + money.format(depopProcessing),
        "Boosted Listing fee: " + money.format(depopBoostFee)
      ] }
    ].map(function (row) {
      var net = price + buyerShipping - row.fee - sellerShipping;
      row.net = net;
      row.profit = net - cost;
      row.margin = price > 0 ? row.profit / price * 100 : 0;
      return row;
    }).sort(function (a, b) { return b.profit - a.profit; });

    var out = root.querySelector("[data-out]");
    out.innerHTML = rows.map(function (row, index) {
      return '<article class="result-card' + (index === 0 ? ' result-card--best' : '') + '">' +
        '<h3>' + row.name + '</h3>' +
        (index === 0 ? '<p class="badge">Best estimated profit</p>' : '') +
        '<p>Estimated marketplace fees: <strong>' + money.format(round(row.fee)) + '</strong></p>' +
        '<ul>' + row.breakdown.map(function (line) { return '<li>' + line + '</li>'; }).join('') + '</ul>' +
        '<p>Net payout after seller shipping: ' + money.format(round(row.net)) + '</p>' +
        '<p>Estimated profit: <strong>' + money.format(round(row.profit)) + '</strong></p>' +
        '<p>Profit margin: ' + row.margin.toFixed(1) + '%</p></article>';
    }).join("");
    root.querySelector("[data-reco]").innerHTML =
      '<p>Based on these inputs, <strong>' + rows[0].name + '</strong> has the higher estimated profit by <strong>' +
      money.format(round(Math.abs(rows[0].profit - rows[1].profit))) + '</strong>. This does not predict which marketplace will sell the item faster.</p>';
  };
  root.addEventListener("input", render);
  root.addEventListener("change", render);
  render();
})();