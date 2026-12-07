/* Facebook Marketplace vs eBay comparison calculator — U.S. seller estimates. */
(function () {
  "use strict";

  function calculate(input) {
    var price = Math.max(0, Number(input.price) || 0);
    var cost = Math.max(0, Number(input.cost) || 0);
    var sellerShipping = Math.max(0, Number(input.sellerShipping) || 0);
    var buyerShipping = Math.max(0, Number(input.buyerShipping) || 0);
    var buyerTax = Math.max(0, Number(input.buyerTax) || 0);
    var facebookMethod = input.facebookMethod === "shipped" ? "shipped" : "local";
    var facebookFeeBase = facebookMethod === "shipped" ? price + buyerShipping + buyerTax : 0;
    var facebookFee = facebookMethod === "shipped" ? Math.max(facebookFeeBase * 0.10, 0.80) : 0;
    var ebayFeeBase = price + buyerShipping + buyerTax;
    var ebayVariable = Math.min(ebayFeeBase, 7500) * 0.136 + Math.max(0, ebayFeeBase - 7500) * 0.0235;
    var ebayOrderFee = ebayFeeBase <= 10 ? 0.30 : 0.40;
    var ebayFee = ebayVariable + ebayOrderFee;

    var rows = [
      {
        name: "Facebook Marketplace",
        method: facebookMethod,
        fee: facebookFee,
        feeBase: facebookFeeBase,
        sellerPayout: price + (facebookMethod === "shipped" ? buyerShipping : 0) - facebookFee - (facebookMethod === "shipped" ? sellerShipping : 0),
        breakdown: { selling: facebookFee, minimumApplied: facebookMethod === "shipped" && facebookFeeBase * 0.10 < 0.80 }
      },
      {
        name: "eBay",
        method: "standard",
        fee: ebayFee,
        feeBase: ebayFeeBase,
        sellerPayout: price + buyerShipping - ebayFee - sellerShipping,
        breakdown: { percentage: ebayVariable, order: ebayOrderFee }
      }
    ];

    return rows.map(function (row) {
      row.profit = row.sellerPayout - cost;
      row.margin = price > 0 ? row.profit / price * 100 : 0;
      return row;
    }).sort(function (a, b) { return b.profit - a.profit; });
  }

  window.FacebookEbayCalculator = { calculate: calculate };

  var root = document.querySelector("[data-facebook-ebay-calc]");
  if (!root) return;
  var money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
  var value = function (key) {
    var el = root.querySelector('[data-in="' + key + '"]');
    return el ? el.value : "0";
  };
  var round = function (n) { return Math.round((n + Number.EPSILON) * 100) / 100; };

  var render = function () {
    var rows = calculate({
      price: value("price"),
      cost: value("cost"),
      sellerShipping: value("ship"),
      buyerShipping: value("buyer"),
      buyerTax: value("tax"),
      facebookMethod: value("facebook-method")
    });
    root.querySelector("[data-out]").innerHTML = rows.map(function (row, index) {
      var details;
      if (row.name === "Facebook Marketplace") {
        details = row.method === "local"
          ? "<li>Sale method: local pickup / payment in person</li><li>Marketplace selling fee: " + money.format(0) + "</li><li>Buyer-paid shipping and sales tax are not used for this off-checkout local estimate.</li>"
          : "<li>Fee: 10% of item + buyer shipping + applicable tax</li><li>Fee base: " + money.format(round(row.feeBase)) + "</li>" +
            (row.breakdown.minimumApplied ? "<li>$0.80 minimum fee applied</li>" : "") +
            "<li>Shipping label cost is a separate seller expense.</li>";
      } else {
        details = "<li>Final value fee: 13.6% up to $7,500; 2.35% above</li><li>Percentage fee base (item + buyer shipping + tax): " + money.format(round(row.feeBase)) + "</li><li>Per-order fee: " + money.format(round(row.breakdown.order)) + "</li>";
      }
      return '<article class="result-card' + (index === 0 ? ' result-card--best' : '') + '">' +
        '<h3>' + row.name + '</h3>' + (index === 0 ? '<p class="badge">Best estimated profit</p>' : '') +
        '<p>Estimated marketplace fees: <strong>' + money.format(round(row.fee)) + '</strong></p>' +
        '<ul>' + details + '</ul>' +
        '<p>Estimated seller payout after seller shipping: ' + money.format(round(row.sellerPayout)) + '</p>' +
        '<p>Estimated profit: <strong>' + money.format(round(row.profit)) + '</strong></p>' +
        '<p>Profit margin: ' + row.margin.toFixed(1) + '%</p></article>';
    }).join("");
    var difference = Math.abs(rows[0].profit - rows[1].profit);
    root.querySelector("[data-reco]").innerHTML =
      '<p>Based on these inputs, <strong>' + rows[0].name + '</strong> has the higher estimated profit by <strong>' +
      money.format(round(difference)) + '</strong>. Local pickup and shipped checkout are different Facebook selling paths; this estimate does not predict buyer demand or selling speed.</p>';
  };

  root.addEventListener("input", render);
  root.addEventListener("change", render);
  render();
})();
