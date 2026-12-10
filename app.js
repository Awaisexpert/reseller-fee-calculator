/* Reseller Fee Calculator: calculation engine, calculator UI, and mobile menu. */
(function () {
  "use strict";

  // Load Google Analytics on every page that includes this shared script.
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag("js", new Date());
  window.gtag("config", "G-26QJXYLK0V");
  var googleTag = document.createElement("script");
  googleTag.async = true;
  googleTag.src = "https://www.googletagmanager.com/gtag/js?id=G-26QJXYLK0V";
  document.head.appendChild(googleTag);

  var FEES = {
    eBay: { rate: 0.136, fixed: 0.40 },
    Poshmark: { rate: 0.20, fixed: 0 },
    Mercari: { rate: 0.10, fixed: 0 },
    Etsy: { rate: 0.095, fixed: 0.45 },
    Depop: { rate: 0.033, fixed: 0.45 },
    Whatnot: { rate: 0.08, fixed: 0.30 }
  };
  var WHATNOT_TIERS = [0, 15000, 35000, 50000, 100000, 250000, 500000];
  var WHATNOT_RATES = {
    sports: [0.08, 0.0775, 0.075, 0.0725, 0.07, 0.0675, 0.065],
    tcg: [0.08, 0.0775, 0.075, 0.0725, 0.07, 0.0675, 0.065],
    fashion: [0.08, 0.07, 0.065, 0.055, 0.05, 0.045, 0.045],
    collectibles: [0.08, 0.0725, 0.065, 0.06, 0.05, 0.05, 0.05],
    coins: [0.04, 0.039, 0.038, 0.037, 0.036, 0.0355, 0.035],
    other: [0.08, 0.07, 0.065, 0.055, 0.04, 0.04, 0.04]
  };
  function whatnotTier(volume) {
    var tier = 0;
    volume = clean(volume);
    for (var i = 1; i < WHATNOT_TIERS.length; i++) if (volume >= WHATNOT_TIERS[i]) tier = i;
    return tier;
  }
  function whatnotRate(category, volume) {
    category = WHATNOT_RATES[category] ? category : "fashion";
    return WHATNOT_RATES[category][whatnotTier(volume)];
  }
  var ALL = Object.keys(FEES);
  var usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
  var money = function (v) { return usd.format(Number.isFinite(v) ? v : 0); };
  var clean = function (v) { return Math.max(0, Number(v) || 0); };
  var round = function (v) { return Math.round((v + Number.EPSILON) * 100) / 100; };
  var roundUpCent = function (v) { return Math.ceil((v - 1e-9) * 100) / 100; };
  var feeLabel = function (p) { if (p === "eBay") return "13.6% fee + $0.30-$0.40"; if (p === "Whatnot") return "Whatnot commission + 2.9% processing + $0.30"; var f = FEES[p]; return parseFloat((f.rate * 100).toFixed(2)) + "% fee" + (f.fixed ? " + " + money(f.fixed) : ""); };

  function reverse(platform, cost, target, shipping, type, buyerShipping, buyerTax, options) {
    cost = clean(cost); target = clean(target); shipping = clean(shipping); buyerShipping = clean(buyerShipping); buyerTax = clean(buyerTax);
    options = options || {};
    var expenses = cost + shipping, fee = FEES[platform], out = [];
    var margin = type === "margin" ? target / 100 : 0;
    if (type === "margin" && target >= 100) return out;
    var desiredProfit = type === "margin" ? 0 : target;

    function solveLinear(rate, fixed, feeBaseExtra, feeConstant) {
      var denominator = 1 - rate - margin;
      if (denominator <= 0) return null;
      var price = (expenses + desiredProfit - buyerShipping + rate * feeBaseExtra + fixed + (feeConstant || 0)) / denominator;
      return Number.isFinite(price) && price >= 0 ? price : null;
    }

    if (platform === "Poshmark") {
      if (type === "margin") {
        var flatMargin = (expenses + 2.95) / (1 - margin);
        if (flatMargin < 15) out.push({ price: flatMargin, fee: 2.95, label: "Flat $2.95 fee" });
        var poshMarginDen = 1 - fee.rate - margin;
        var poshMarginPrice = poshMarginDen > 0 ? expenses / poshMarginDen : Infinity;
        if (Number.isFinite(poshMarginPrice) && poshMarginPrice >= 15) out.push({ price: poshMarginPrice, fee: poshMarginPrice * fee.rate, label: "20% fee" });
      } else {
        if (expenses + target + 2.95 < 15) out.push({ price: expenses + target + 2.95, fee: 2.95, label: "Flat $2.95 fee" });
        var poshPctPrice = (expenses + target) / (1 - fee.rate);
        if (poshPctPrice >= 15) out.push({ price: poshPctPrice, fee: poshPctPrice * fee.rate, label: "20% fee" });
      }
      return out;
    }

    if (platform === "Whatnot") {
      var commissionRate = whatnotRate(options.whatnotCategory, options.whatnotVolume);
      var whatnotDenominator = 1 - commissionRate - 0.029 - margin;
      if (whatnotDenominator <= 0) return out;
      var whatnotPrice = (expenses + desiredProfit - buyerShipping + 0.029 * (buyerShipping + buyerTax) + 0.30) / whatnotDenominator;
      if (Number.isFinite(whatnotPrice) && whatnotPrice >= 0) {
        var whatnotFee = whatnotPrice * commissionRate + (whatnotPrice + buyerShipping + buyerTax) * 0.029 + 0.30;
        out.push({ price: whatnotPrice, fee: whatnotFee, label: (commissionRate * 100).toFixed(2) + "% commission + 2.9% processing + $0.30" });
      }
      return out;
    }

    if (platform === "eBay") {
      var ebayCandidates = [
        { rate: 0.136, fixed: 0.30, constant: 0, minBase: 0, maxBase: 10 },
        { rate: 0.136, fixed: 0.40, constant: 0, minBase: 10, maxBase: 7500 },
        { rate: 0.0235, fixed: 0.40, constant: 843.75, minBase: 7500, maxBase: Infinity }
      ];
      ebayCandidates.forEach(function (tier) {
        var price = solveLinear(tier.rate, tier.fixed, buyerShipping + buyerTax, tier.constant);
        if (price === null) return;
        var feeBase = price + buyerShipping + buyerTax;
        if (feeBase <= tier.minBase || feeBase > tier.maxBase) return;
        var result = forward(platform, price, cost, shipping, buyerShipping, buyerTax);
        var actual = type === "margin" ? result.profit / (price || 1) : result.profit;
        var expected = type === "margin" ? margin : target;
        if (Math.abs(actual - expected) < 0.000001) {
          out.push({ price: price, fee: result.fee, label: feeLabel(platform) });
        }
      });
      return out;
    }

    if (platform === "Mercari") {
      var mercariPrice = solveLinear(0.10, 0, buyerShipping, 0);
      if (mercariPrice !== null) {
        var mercariFee = (mercariPrice + buyerShipping) * 0.10;
        out.push({ price: mercariPrice, fee: mercariFee, label: feeLabel(platform) });
      }
      return out;
    }

    if (platform === "Depop") {
      var depopPrice = solveLinear(0.033, 0.45, buyerShipping + buyerTax, 0);
      if (depopPrice !== null) {
        var depopFee = (depopPrice + buyerShipping + buyerTax) * 0.033 + 0.45;
        out.push({ price: depopPrice, fee: depopFee, label: feeLabel(platform) });
      }
      return out;
    }

    if (platform === "Etsy") {
      // Etsy transaction fees apply to item + buyer-paid shipping; processing
      // also includes applicable buyer sales tax. Fixed fees include listing + processing.
      var etsyPrice = solveLinear(fee.rate, fee.fixed, buyerShipping, buyerTax * 0.03);
      if (etsyPrice !== null) {
        var etsyOrder = etsyPrice + buyerShipping;
        var etsyFee = etsyOrder * 0.065 + (etsyOrder + buyerTax) * 0.03 + fee.fixed;
        out.push({ price: etsyPrice, fee: etsyFee, label: "6.5% transaction + 3% processing (including applicable sales tax) + $0.45 fixed" });
      }
      return out;
    }

    var fallbackPrice = solveLinear(fee.rate, fee.fixed, buyerShipping, 0);
    if (fallbackPrice !== null) {
      out.push({ price: fallbackPrice, fee: (fallbackPrice + buyerShipping) * fee.rate + fee.fixed, label: feeLabel(platform) });
    }
    return out;
  }

  function forward(platform, price, cost, shipping, buyerShipping, buyerTax, options) {
    price = clean(price); cost = clean(cost); shipping = clean(shipping); buyerShipping = clean(buyerShipping); buyerTax = clean(buyerTax);
    options = options || {};
    var giftWrap = platform === "Etsy" ? clean(options.giftWrap) : 0;
    var proceedsBase = platform === "Poshmark" ? price : price + buyerShipping + giftWrap;
    var feeBase = proceedsBase, fee = 0, payoutFee = 0;
    if (platform === "eBay") {
      feeBase += buyerTax;
      fee = Math.min(feeBase, 7500) * 0.136 + Math.max(0, feeBase - 7500) * 0.0235 + (feeBase <= 10 ? 0.30 : 0.40);
    } else if (platform === "Depop") {
      feeBase += buyerTax;
      fee = feeBase * 0.033 + 0.45;
      if (options.depopBoosted) {
        var boostBase = price + (options.depopUsesOwnShipping ? buyerShipping : 0);
        fee += boostBase * 0.12;
      }
    } else if (platform === "Mercari") {
      fee = proceedsBase * 0.10;
      payoutFee = options.mercariInstantPay ? 3 : 0;
    } else if (platform === "Poshmark") {
      fee = price < 15 ? 2.95 : price * 0.20;
    } else if (platform === "Whatnot") {
      fee = price * whatnotRate(options.whatnotCategory, options.whatnotVolume) + (price + buyerShipping + buyerTax) * 0.029 + 0.30;
    } else if (platform === "Etsy") {
      fee = (price + buyerShipping + giftWrap) * 0.065 + (price + buyerShipping + buyerTax) * 0.03 + FEES.Etsy.fixed;
    } else {
      fee = feeBase * FEES[platform].rate + FEES[platform].fixed;
    }
    var net = proceedsBase - fee - payoutFee - shipping;
    return { name: platform, fee: fee, payoutFee: payoutFee, net: net, profit: net - cost, margin: price ? ((net - cost) / price) * 100 : 0 };
  }

  var read = function (root, key) { var el = root.querySelector('[data-in="' + key + '"]'); return el ? el.value : ""; };
  var readChecked = function (root, key) { var el = root.querySelector('[data-in="' + key + '"]'); return !!(el && el.checked); };
  var card = function (html, cls) { return '<article class="result-card' + (cls ? " " + cls : "") + '">' + html + "</article>"; };

  function minimumPriceForTarget(platform, branch, cost, target, shipping, type, buyerShipping, buyerTax, options) {
    var price = roundUpCent(branch.price), result = null;
    for (var i = 0; i < 10000; i++) {
      result = forward(platform, price, cost, shipping, buyerShipping, buyerTax, options);
      var achieved = type === "margin" ? result.margin + 1e-8 >= target : result.profit + 1e-8 >= target;
      if (achieved) return { price: price, fee: result.fee, profit: result.profit, margin: result.margin };
      price = round(price + 0.01);
    }
    return null;
  }

  function renderReverse(root) {
    var out = root.querySelector("[data-out]"), type = read(root, "type") || "amount", target = clean(read(root, "target")), html = "";
    var cost = read(root, "cost"), shipping = read(root, "ship"), buyerShipping = read(root, "buyer"), buyerTax = read(root, "tax");
    var options = { whatnotCategory: read(root, "whatnot-category"), whatnotVolume: read(root, "whatnot-volume"), giftWrap: read(root, "giftwrap") };
    ALL.forEach(function (p) {
      var branches = reverse(p, cost, target, shipping, type, buyerShipping, buyerTax, options);
      if (!branches.length) { html += card("<h3>" + p + "</h3><p>This target is not achievable with the selected assumptions.</p>"); return; }
      branches.forEach(function (b) {
        var actual = minimumPriceForTarget(p, b, cost, target, shipping, type, buyerShipping, buyerTax, options);
        if (!actual) { html += card("<h3>" + p + "</h3><p>This target is not achievable with the selected assumptions.</p>"); return; }
        html += card("<h3>" + p + '</h3><p>Minimum listing price (rounded up to cents)</p><p class="value">' + money(actual.price) + "</p><p>Estimated fee: " + money(round(actual.fee)) + "</p><p>Estimated profit: " + money(round(actual.profit)) + "</p><p>Estimated margin: " + actual.margin.toFixed(1) + "%</p><p>" + b.label + "</p><p>" + (type === "margin" ? target + "% target margin" : money(target) + " target profit") + "</p>");
      });
    });
    out.innerHTML = html;
  }

  function renderForward(root) {
    var out = root.querySelector("[data-out]"), reco = root.querySelector("[data-reco]");
    var list = (root.getAttribute("data-platforms") || ALL.join(",")).split(",");
    var options = { depopBoosted: readChecked(root, "boost"), depopUsesOwnShipping: read(root, "depop-shipping") === "own", mercariInstantPay: readChecked(root, "instantpay"), whatnotCategory: read(root, "whatnot-category"), whatnotVolume: read(root, "whatnot-volume"), giftWrap: read(root, "giftwrap") };
    var rows = list.map(function (p) { return forward(p, read(root, "price"), read(root, "cost"), read(root, "ship"), read(root, "buyer"), read(root, "tax"), options); });
    if (rows.length > 1) rows.sort(function (a, b) { return b.profit - a.profit; });
    out.innerHTML = rows.map(function (r, i) {
      return card("<h3>" + r.name + "</h3>" + (rows.length > 1 && i === 0 ? '<p class="badge">Best estimated profit</p>' : "") + "<p>Estimated fees: " + money(r.fee) + "</p>" + (r.payoutFee ? "<p>Optional payout fee: " + money(r.payoutFee) + "</p>" : "") + "<p>Net payout: " + money(r.net) + '</p><p>Estimated profit: <strong>' + money(r.profit) + "</strong></p><p>Profit margin: " + r.margin.toFixed(1) + "%</p>", rows.length > 1 && i === 0 ? "result-card--best" : "");
    }).join("");
    if (reco && rows.length > 1) reco.innerHTML = "<p>Based on these assumptions, <strong>" + rows[0].name + "</strong> produces the highest estimated profit at <strong>" + money(rows[0].profit) + "</strong>.</p>";
  }

  function renderVinted(root) {
    var p = clean(read(root, "price")), s = clean(read(root, "ship"));
    root.querySelector("[data-out]").innerHTML = "<strong>Seller receives: " + money(p - s) + "</strong><br><small>Vinted selling fee: $0.00 · Buyer Protection is paid by the buyer</small>";
  }

  var RENDER = { reverse: renderReverse, forward: renderForward, vinted: renderVinted };
  function initCalcs() {
    document.querySelectorAll("[data-calc]").forEach(function (root) {
      var fn = RENDER[root.getAttribute("data-calc")];
      if (!fn) return;
      var go = function () { fn(root); };
      var trackUse = function () {
        if (root.getAttribute("data-analytics-tracked") === "true") return;
        root.setAttribute("data-analytics-tracked", "true");
        if (typeof window.gtag === "function") {
          window.gtag("event", "calculator_used", {
            calculator_type: root.getAttribute("data-calc") || "calculator"
          });
        }
      };
      root.addEventListener("input", go); root.addEventListener("change", go);
      root.addEventListener("input", trackUse); root.addEventListener("change", trackUse);
      go();
    });
    var btns = document.querySelectorAll("[data-mode-btn]");
    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        var mode = b.getAttribute("data-mode-btn");
        btns.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        document.querySelectorAll("[data-mode-panel]").forEach(function (p) { p.hidden = p.getAttribute("data-mode-panel") !== mode; });
        if (typeof window.gtag === "function") {
          window.gtag("event", "calculator_mode_selected", { calculator_mode: mode });
        }
      });
    });
  }

  function initMenu() {
    var t = document.querySelector(".nav-toggle"), n = document.getElementById("site-nav");
    if (!t || !n) return;
    document.documentElement.classList.add("js");
    var set = function (o) { n.classList.toggle("open", o); t.setAttribute("aria-expanded", String(o)); t.textContent = o ? "Close" : "Menu"; };
    t.addEventListener("click", function () { set(!n.classList.contains("open")); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && n.classList.contains("open")) { set(false); t.focus(); } });
    n.addEventListener("click", function (e) { if (e.target.closest("a")) set(false); });
  }

  function injectSpeedInsights() {
    if (document.querySelector('script[data-speed-insights="true"]')) return;
    var s = document.createElement("script");
    s.src = "/_vercel/speed-insights/script.js";
    s.defer = true;
    s.setAttribute("data-speed-insights", "true");
    document.body.appendChild(s);
  }

  window.ResellerCalculator = { FEES: FEES, WHATNOT_RATES: WHATNOT_RATES, whatnotTier: whatnotTier, whatnotRate: whatnotRate, money: money, round: round, roundUpCent: roundUpCent, minimumPriceForTarget: minimumPriceForTarget, reverse: reverse, forward: forward };
  document.addEventListener("DOMContentLoaded", function () { initCalcs(); initMenu(); injectSpeedInsights(); });
})();
