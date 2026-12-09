/* Etsy vs Depop comparison calculator (U.S. seller assumptions). */
(function () {
  "use strict";
  function calculate(input) {
    var price = Math.max(0, Number(input.price) || 0);
    var cost = Math.max(0, Number(input.cost) || 0);
    var sellerShipping = Math.max(0, Number(input.sellerShipping) || 0);
    var buyerShipping = Math.max(0, Number(input.buyerShipping) || 0);
    var buyerTax = Math.max(0, Number(input.buyerTax) || 0);
    var giftWrap = Math.max(0, Number(input.giftWrap) || 0);
    var adsRate = Math.max(0, Number(input.etsyAdsRate) || 0);
    var orderBeforeTax = price + buyerShipping;
    var etsyOrderBeforeTax = orderBeforeTax + giftWrap;
    var etsyListing = 0.20;
    var etsyTransaction = etsyOrderBeforeTax * 0.065;
    var etsyProcessing = (orderBeforeTax + buyerTax) * 0.03 + 0.25;
    var etsyOffsiteAds = adsRate ? Math.min(etsyOrderBeforeTax * adsRate, 100) : 0;
    var depopProcessing = (orderBeforeTax + buyerTax) * 0.033 + 0.45;
    var depopBoostBase = price + (input.depopOwnShipping ? buyerShipping : 0);
    var depopBoostFee = input.depopBoosted ? depopBoostBase * 0.12 : 0;
    return [
      { name: "Etsy", fee: etsyListing + etsyTransaction + etsyProcessing + etsyOffsiteAds,
        breakdown: { listing: etsyListing, transaction: etsyTransaction, processing: etsyProcessing, ads: etsyOffsiteAds } },
      { name: "Depop", fee: depopProcessing + depopBoostFee,
        breakdown: { listing: 0, transaction: 0, processing: depopProcessing, boost: depopBoostFee } }
    ].map(function (row) {
      row.net = price + buyerShipping + (row.name === "Etsy" ? giftWrap : 0) - row.fee - sellerShipping;
      row.profit = row.net - cost;
      row.margin = price > 0 ? row.profit / price * 100 : 0;
      return row;
    }).sort(function (a, b) { return b.profit - a.profit; });
  }
  window.EtsyDepopCalculator = { calculate: calculate };

  var root = document.querySelector("[data-etsy-depop-calc]");
  if (!root) return;
  var money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
  var value = function (key) {
    var el = root.querySelector('[data-in="' + key + '"]');
    return el ? el.value : "0";
  };
  var round = function (amount) { return Math.round((amount + Number.EPSILON) * 100) / 100; };
  var render = function () {
    var rows = calculate({
      price: value("price"), cost: value("cost"), sellerShipping: value("ship"),
      buyerShipping: value("buyer"), buyerTax: value("tax"), giftWrap: value("giftwrap"), etsyAdsRate: value("etsy-ads"),
      depopBoosted: value("depop-boost") === "1", depopOwnShipping: value("depop-shipping") === "own"
    });
    var out = root.querySelector("[data-out]");
    out.innerHTML = rows.map(function (row, index) {
      var b = row.breakdown;
      var details = row.name === "Etsy"
        ? ["Listing fee: " + money.format(b.listing), "Transaction fee (6.5%): " + money.format(b.transaction), "Payment processing (3% + $0.25): " + money.format(b.processing), "Offsite Ads: " + money.format(b.ads)]
        : ["Standard selling fee: " + money.format(0), "Payment processing (3.3% + $0.45): " + money.format(b.processing), "Boosted Listing fee: " + money.format(b.boost)];
      return '<article class="result-card' + (index === 0 ? ' result-card--best' : '') + '">' +
        '<h3>' + row.name + '</h3>' + (index === 0 ? '<p class="badge">Best estimated profit</p>' : '') +
        '<p>Estimated marketplace fees: <strong>' + money.format(round(row.fee)) + '</strong></p>' +
        '<ul>' + details.map(function (line) { return '<li>' + line + '</li>'; }).join('') + '</ul>' +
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