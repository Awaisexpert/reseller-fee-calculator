/* Homepage-only marketplace comparison. Uses the shared calculator engine and its current fee assumptions. */
(function () {
  "use strict";

  function initComparison() {
    var form = document.querySelector("[data-comparison-form]");
    if (!form || !window.ResellerCalculator) return;

    var output = form.querySelector("[data-comparison-out]");
    var platforms = ["eBay", "Poshmark", "Mercari", "Etsy", "Depop", "Whatnot"];
    var money = window.ResellerCalculator.money;
    var clean = function (value) {
      var number = Number(value);
      return Number.isFinite(number) && number > 0 ? number : 0;
    };
    var read = function (name) {
      var input = form.querySelector('[data-compare-in="' + name + '"]');
      return input ? clean(input.value) : 0;
    };

    function render() {
      var price = read("price");
      var cost = read("cost");
      var shipping = read("shipping");
      var buyerShipping = read("buyer-shipping");
      var tax = read("tax");
      var whatnotCategory = form.querySelector('[data-compare-in="whatnot-category"]');
      var ebayCategory = form.querySelector('[data-compare-in="ebay-category"]');
      var whatnotOptions = { whatnotCategory: whatnotCategory ? whatnotCategory.value : "fashion", whatnotVolume: read("whatnot-volume"), ebayCategory: ebayCategory ? ebayCategory.value : "standard" };
      var rows = platforms.map(function (platform) {
        return window.ResellerCalculator.forward(platform, price, cost, shipping, buyerShipping, tax, whatnotOptions);
      }).sort(function (a, b) {
        return b.profit - a.profit;
      });

      output.innerHTML =
        '<table><caption>Estimated results, ranked by profit</caption>' +
        '<thead><tr><th scope="col">Marketplace</th><th scope="col">Estimated fees</th><th scope="col">Net payout</th><th scope="col">Profit</th><th scope="col">Margin</th></tr></thead>' +
        '<tbody>' + rows.map(function (row, index) {
          return '<tr' + (index === 0 ? ' class="is-best"' : '') + '>' +
            '<th scope="row">' + row.name + (index === 0 ? '<span class="best-label">Highest estimate</span>' : '') + '</th>' +
            '<td>' + money(row.fee) + '</td>' +
            '<td>' + money(row.net) + '</td>' +
            '<td>' + money(row.profit) + '</td>' +
            '<td>' + row.margin.toFixed(1) + '%</td>' +
          '</tr>';
        }).join("") + '</tbody></table>';

      if (price === 0) {
        output.insertAdjacentHTML("beforeend", '<p class="fine-print">Enter a sale price above $0 to compare estimated results.</p>');
      }
    }

    var comparisonTracked = false;
    var onChange = function () {
      if (!comparisonTracked) {
        comparisonTracked = true;
        if (typeof window.gtag === "function") {
          window.gtag("event", "marketplace_comparison_used", { marketplace_count: 6 });
        }
      }
      render();
    };
    form.addEventListener("input", onChange);
    form.addEventListener("change", onChange);
    render();
  }

  document.addEventListener("DOMContentLoaded", initComparison);
})();
