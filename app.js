/* Reseller Fee Calculator: calculation engine, calculator UI, and mobile menu. */
(function () {
  "use strict";

  // Keep preview deployments out of production GA4 reports.
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  var isProductionAnalyticsHost = typeof location !== "undefined" && (
    location.hostname === "www.reseller-fee-calculator.com"
    || location.hostname === "reseller-fee-calculator.com"
  );
  if (isProductionAnalyticsHost) {
    window.gtag("js", new Date());
    window.gtag("config", "G-26QJXYLK0V");
    var googleTag = document.createElement("script");
    googleTag.async = true;
    googleTag.src = "https://www.googletagmanager.com/gtag/js?id=G-26QJXYLK0V";
    document.head.appendChild(googleTag);
  }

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
  var COMPARE_ALL = ["eBay", "Poshmark", "Mercari", "Etsy", "Depop", "Vinted", "Whatnot"];
  var usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
  var money = function (v) { return usd.format(Number.isFinite(v) ? v : 0); };
  var clean = function (v) { return Math.max(0, Number(v) || 0); };
  var round = function (v) { return Math.round((v + Number.EPSILON) * 100) / 100; };
  var roundUpCent = function (v) { return Math.ceil((v - 1e-9) * 100) / 100; };
  var EBAY_CATEGORIES = {
    standard: "Most categories (13.6%)",
    cards: "Trading cards & non-bullion coins (13.25%)",
    books: "Books, movies, TV & most music (15.3%)",
    guitars: "Guitars & basses (6.7%)",
    sneakers: "Athletic sneakers $150 or more (8%, no per-order fee)",
    heavy: "Heavy equipment (3% up to $15,000; 0.5% above)",
    bullion: "Bullion (13.6% up to $7,500; 7% above)",
    jewelry: "Most jewelry & watches (15% up to $5,000; 9% above)",
    watches: "Watches, parts & accessories (tiered rates)",
    handbags: "Women's bags & handbags (15% up to $2,000; 9% above)",
    nfts: "NFTs (5%)"
  };
  function ebayFee(category, amount) {
    category = EBAY_CATEGORIES[category] ? category : "standard";
    var fixed = amount <= 10 ? 0.30 : 0.40, variable = 0;
    if (category === "sneakers" && amount >= 150) return amount * 0.08;
    if (category === "cards") variable = Math.min(amount, 7500) * 0.1325 + Math.max(0, amount - 7500) * 0.0235;
    else if (category === "books") variable = Math.min(amount, 7500) * 0.153 + Math.max(0, amount - 7500) * 0.0235;
    else if (category === "guitars") variable = Math.min(amount, 7500) * 0.067 + Math.max(0, amount - 7500) * 0.0235;
    else if (category === "heavy") variable = Math.min(amount, 15000) * 0.03 + Math.max(0, amount - 15000) * 0.005;
    else if (category === "bullion") variable = Math.min(amount, 7500) * 0.136 + Math.max(0, amount - 7500) * 0.07;
    else if (category === "jewelry") variable = Math.min(amount, 5000) * 0.15 + Math.max(0, amount - 5000) * 0.09;
    else if (category === "watches") variable = Math.min(amount, 1000) * 0.15 + Math.min(Math.max(amount - 1000, 0), 6500) * 0.065 + Math.max(amount - 7500, 0) * 0.03;
    else if (category === "handbags") variable = Math.min(amount, 2000) * 0.15 + Math.max(0, amount - 2000) * 0.09;
    else if (category === "nfts") variable = amount * 0.05;
    else variable = Math.min(amount, 7500) * 0.136 + Math.max(0, amount - 7500) * 0.0235;
    return variable + fixed;
  }
  function ebayFeeLabel(category) {
    if (category === "sneakers") return "8% with no per-order fee when the total sale amount is $150 or more; below $150, the standard rate and per-order fee apply";
    return (EBAY_CATEGORIES[category] || EBAY_CATEGORIES.standard) + "; per-order fee usually $0.30 or $0.40";
  }
  var feeLabel = function (p) { if (p === "eBay") return "eBay category-based final value fee"; if (p === "Whatnot") return "Whatnot commission + 2.9% processing + $0.30"; var f = FEES[p]; return parseFloat((f.rate * 100).toFixed(2)) + "% fee" + (f.fixed ? " + " + money(f.fixed) : ""); };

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

    if (platform === "Vinted") {
      var vintedPrice = type === "margin" ? (1 - margin > 0 ? expenses / (1 - margin) : null) : expenses + desiredProfit;
      if (vintedPrice !== null && Number.isFinite(vintedPrice) && vintedPrice >= 0) out.push({ price: vintedPrice, fee: 0, label: "No standard seller fee for eligible U.S. personal sales" });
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
      // Search the fee schedule directly so category and threshold changes are handled.
      var ebayOptions = options;
      var desired = type === "margin" ? margin : target;
      function meets(price) {
        var result = forward(platform, price, cost, shipping, buyerShipping, buyerTax, ebayOptions);
        return type === "margin" ? result.margin / 100 + 1e-9 >= desired : result.profit + 1e-9 >= desired;
      }
      var low = 0, high = Math.max(1, expenses + desired + buyerShipping + 1);
      while (!meets(high) && high < 1000000000) high *= 2;
      if (!meets(high)) return out;
      for (var step = 0; step < 64; step++) {
        var mid = (low + high) / 2;
        if (meets(mid)) high = mid; else low = mid;
      }
      var estimate = forward(platform, high, cost, shipping, buyerShipping, buyerTax, ebayOptions);
      out.push({ price: high, fee: estimate.fee, label: ebayFeeLabel(ebayOptions.ebayCategory) });
      return out;
    }

    if (platform === "Mercari") {
      var mercariPayoutFee = options.mercariInstantPay ? 3 : 0;
      var mercariPrice = solveLinear(0.10, mercariPayoutFee, buyerShipping, 0);
      if (mercariPrice !== null) {
        var mercariFee = (mercariPrice + buyerShipping) * 0.10;
        out.push({ price: mercariPrice, fee: mercariFee, payoutFee: mercariPayoutFee, label: feeLabel(platform) });
      }
      return out;
    }

    if (platform === "Depop") {
      // Match the forward calculator: Boosted Listings add 12% to the item
      // price and, when the seller arranges shipping, buyer-paid shipping.
      var depopBoostRate = options.depopBoosted ? 0.12 : 0;
      var depopBoostShipping = options.depopBoosted && options.depopUsesOwnShipping ? buyerShipping : 0;
      var depopDenominator = 1 - 0.033 - depopBoostRate - margin;
      var depopPrice = depopDenominator > 0
        ? (expenses + desiredProfit - buyerShipping + 0.033 * (buyerShipping + buyerTax) + 0.45 + depopBoostRate * depopBoostShipping) / depopDenominator
        : null;
      if (depopPrice !== null && Number.isFinite(depopPrice) && depopPrice >= 0) {
        var depopFee = (depopPrice + buyerShipping + buyerTax) * 0.033 + 0.45
          + depopBoostRate * (depopPrice + depopBoostShipping);
        out.push({
          price: depopPrice,
          fee: depopFee,
          label: depopBoostRate ? "3.3% + $0.45 processing + 12% Boosted Listing" : feeLabel(platform)
        });
      }
      return out;
    }

    if (platform === "Etsy") {
      // Etsy transaction fees apply to item + buyer-paid shipping; processing
      // also includes applicable buyer sales tax. Fixed fees include listing + processing.
      var etsyGiftWrap = clean(options.giftWrap);
      // Gift wrapping is seller proceeds and part of the 6.5% transaction-fee
      // base, but it is not part of the 3% payment-processing base.
      var etsyPrice = solveLinear(
        fee.rate,
        fee.fixed,
        buyerShipping,
        buyerTax * 0.03 - etsyGiftWrap * 0.935
      );
      if (etsyPrice !== null) {
        var etsyOrder = etsyPrice + buyerShipping + etsyGiftWrap;
        var etsyProcessingBase = etsyPrice + buyerShipping + buyerTax;
        var etsyFee = etsyOrder * 0.065 + etsyProcessingBase * 0.03 + fee.fixed;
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
    var proceedsBase = (platform === "Poshmark" || platform === "Vinted") ? price : price + buyerShipping + giftWrap;
    var feeBase = proceedsBase, fee = 0, payoutFee = 0, promotedFee = 0, boostFee = 0, feeBreakdown = null;
    if (platform === "eBay") {
      feeBase += buyerTax;
      fee = ebayFee(options.ebayCategory, feeBase);
      if (options.ebayPromotedRate) { promotedFee = feeBase * options.ebayPromotedRate; fee += promotedFee; }
    } else if (platform === "Depop") {
      feeBase += buyerTax;
      fee = feeBase * 0.033 + 0.45;
      if (options.depopBoosted) {
        var boostBase = price + (options.depopUsesOwnShipping ? buyerShipping : 0);
        boostFee = boostBase * 0.12;
        fee += boostFee;
      }
    } else if (platform === "Mercari") {
      fee = proceedsBase * 0.10;
      payoutFee = options.mercariInstantPay ? 3 : 0;
    } else if (platform === "Poshmark") {
      fee = price < 15 ? 2.95 : price * 0.20;
    } else if (platform === "Vinted") {
      fee = 0;
    } else if (platform === "Whatnot") {
      fee = price * whatnotRate(options.whatnotCategory, options.whatnotVolume) + (price + buyerShipping + buyerTax) * 0.029 + 0.30;
    } else if (platform === "Etsy") {
      feeBreakdown = {
        listing: 0.20,
        transaction: (price + buyerShipping + giftWrap) * 0.065,
        processing: (price + buyerShipping + buyerTax) * 0.03 + 0.25
      };
      fee = feeBreakdown.listing + feeBreakdown.transaction + feeBreakdown.processing;
    } else {
      fee = feeBase * FEES[platform].rate + FEES[platform].fixed;
    }
    var net = proceedsBase - fee - payoutFee - shipping;
    return { name: platform, fee: fee, feeBreakdown: feeBreakdown, payoutFee: payoutFee, promotedFee: promotedFee, boostFee: boostFee, net: net, profit: net - cost, margin: price ? ((net - cost) / price) * 100 : 0 };
  }

  var read = function (root, key) { var el = root.querySelector('[data-in="' + key + '"]'); return el ? el.value : ""; };
  var readChecked = function (root, key) { var el = root.querySelector('[data-in="' + key + '"]'); return !!(el && el.checked); };
  var card = function (html, cls) { return '<article class="result-card' + (cls ? " " + cls : "") + '">' + html + "</article>"; };
  function feeBreakdownHtml(breakdown) {
    if (!breakdown) return "";
    return "<p>Fee breakdown: " + money(round(breakdown.listing)) + " listing + " +
      money(round(breakdown.transaction)) + " transaction + " +
      money(round(breakdown.processing)) + " payment processing</p>";
  }

  function minimumPriceForTarget(platform, branch, cost, target, shipping, type, buyerShipping, buyerTax, options) {
    var price = roundUpCent(branch.price), result = null;
    for (var i = 0; i < 10000; i++) {
      result = forward(platform, price, cost, shipping, buyerShipping, buyerTax, options);
      var achieved = type === "margin" ? result.margin + 1e-8 >= target : result.profit + 1e-8 >= target;
      if (achieved) return { price: price, fee: result.fee, feeBreakdown: result.feeBreakdown || null, payoutFee: result.payoutFee || 0, promotedFee: result.promotedFee || 0, boostFee: result.boostFee || 0, profit: result.profit, margin: result.margin };
      price = round(price + 0.01);
    }
    return null;
  }

  function renderReverse(root) {
    var out = root.querySelector("[data-out]"), type = read(root, "type") || "amount", target = clean(read(root, "target")), html = "";
    var cost = read(root, "cost"), shipping = read(root, "ship"), buyerShipping = read(root, "buyer"), buyerTax = read(root, "tax");
    var exportRows = [];
    var options = { depopBoosted: readChecked(root, "boost"), depopUsesOwnShipping: read(root, "depop-shipping") === "own", whatnotCategory: read(root, "whatnot-category"), whatnotVolume: read(root, "whatnot-volume"), giftWrap: read(root, "giftwrap"), mercariInstantPay: readChecked(root, "instantpay"), ebayCategory: read(root, "ebay-category") || "standard", ebayPromotedRate: clean(read(root, "promoted")) / 100 };
    ALL.forEach(function (p) {
      var branches = reverse(p, cost, target, shipping, type, buyerShipping, buyerTax, options);
      if (!branches.length) { html += card("<h3>" + p + "</h3><p>This target is not achievable with the selected assumptions.</p>"); return; }
      branches.forEach(function (b) {
        var actual = minimumPriceForTarget(p, b, cost, target, shipping, type, buyerShipping, buyerTax, options);
        if (!actual) { html += card("<h3>" + p + "</h3><p>This target is not achievable with the selected assumptions.</p>"); return; }
        var breakdown = actual.feeBreakdown ? "listing: " + round(actual.feeBreakdown.listing) + "; transaction: " + round(actual.feeBreakdown.transaction) + "; processing: " + round(actual.feeBreakdown.processing) : "";
        exportRows.push({ platform: p, pricing_branch: b.label, minimum_listing_price: round(actual.price), estimated_fees: round(actual.fee), fee_breakdown: breakdown, optional_payout_fee: round(actual.payoutFee || 0), promoted_fee: round(actual.promotedFee || 0), boost_fee: round(actual.boostFee || 0), estimated_net_profit: round(actual.profit), profit_margin_percent: round(actual.margin), target_type: type, target_value: target });
        html += card("<h3>" + p + '</h3><p>Minimum listing price (rounded up to cents)</p><p class="value">' + money(actual.price) + "</p><p>Estimated fee: " + money(round(actual.fee)) + "</p>" + feeBreakdownHtml(actual.feeBreakdown) + (actual.payoutFee ? "<p>Optional payout fee: " + money(actual.payoutFee) + "</p>" : "") + "<p>Estimated profit: " + money(round(actual.profit)) + "</p><p>Estimated margin: " + actual.margin.toFixed(1) + "%</p><p>" + b.label + "</p><p>" + (type === "margin" ? target + "% target margin" : money(target) + " target profit") + "</p>");
      });
    });
    out.innerHTML = html;
    root._comparisonExportRows = exportRows;
    root._comparisonMode = "reverse";
  }

  function renderForward(root) {
    var out = root.querySelector("[data-out]"), reco = root.querySelector("[data-reco]");
    var list = (root.getAttribute("data-platforms") || ALL.join(",")).split(",");
    var options = { depopBoosted: readChecked(root, "boost"), depopUsesOwnShipping: read(root, "depop-shipping") === "own", mercariInstantPay: readChecked(root, "instantpay"), whatnotCategory: read(root, "whatnot-category"), whatnotVolume: read(root, "whatnot-volume"), giftWrap: read(root, "giftwrap"), ebayCategory: read(root, "ebay-category") || "standard", ebayPromotedRate: clean(read(root, "promoted")) / 100 };
    var rows = list.map(function (p) { return forward(p, read(root, "price"), read(root, "cost"), read(root, "ship"), read(root, "buyer"), read(root, "tax"), options); });
    if (rows.length > 1) rows.sort(function (a, b) { return b.profit - a.profit; });
    out.innerHTML = rows.map(function (r, i) {
      return card("<h3>" + r.name + "</h3>" + (rows.length > 1 && i === 0 ? '<p class="badge">Best estimated profit</p>' : "") + "<p>Estimated fees: " + money(r.fee) + "</p>" + feeBreakdownHtml(r.feeBreakdown) + (r.payoutFee ? "<p>Optional payout fee: " + money(r.payoutFee) + "</p>" : "") +
          (r.promotedFee ? "<p>eBay Promoted Listings estimate: " + money(round(r.promotedFee)) + "</p>" : "") + "<p>Net payout: " + money(r.net) + '</p><p>Estimated profit: <strong>' + money(r.profit) + "</strong></p><p>Profit margin: " + r.margin.toFixed(1) + "%</p>", rows.length > 1 && i === 0 ? "result-card--best" : "");
    }).join("");
    if (reco && rows.length > 1) reco.innerHTML = "<p>Based on these assumptions, <strong>" + rows[0].name + "</strong> produces the highest estimated profit at <strong>" + money(rows[0].profit) + "</strong>.</p>";
  }


  function maximumBuyPrice(platform, salePrice, target, shipping, type, buyerShipping, buyerTax, options) {
    salePrice = clean(salePrice);
    target = clean(target);
    if (type === "margin" && target >= 100) return null;
    var estimated = forward(platform, salePrice, 0, shipping, buyerShipping, buyerTax, options);
    var requiredProfit = type === "margin" ? salePrice * target / 100 : target;
    var cap = Math.floor((estimated.profit - requiredProfit + 1e-9) * 100) / 100;
    return { maximumBuyPrice: Math.max(0, cap), feasible: cap >= 0, estimatedFees: estimated.fee, payoutFee: estimated.payoutFee || 0, netBeforeInventory: estimated.profit, requiredProfit: requiredProfit };
  }

  function renderCompare(root) {
    root._comparisonExportRows = [];
    var out = root.querySelector("[data-out]");
    var mode = read(root, "compare-mode") || "forward";
    var discount = Math.min(90, clean(read(root, "discount")));
    var factor = 1 - discount / 100;
    var cost = clean(read(root, "cost")) + clean(read(root, "packaging"));
    var shipping = clean(read(root, "ship")) + clean(read(root, "shipdiscount"));
    var buyerShipping = clean(read(root, "buyer"));
    var buyerTax = clean(read(root, "tax"));
    var options = {
      ebayCategory: read(root, "ebay-category") || "standard",
      ebayPromotedRate: Math.min(100, clean(read(root, "promoted"))) / 100,
      whatnotCategory: read(root, "whatnot-category") || "fashion",
      whatnotVolume: clean(read(root, "whatnot-volume")),
      depopBoosted: readChecked(root, "boost"),
      depopUsesOwnShipping: read(root, "depop-shipping") === "own",
      mercariInstantPay: readChecked(root, "instantpay"),
      giftWrap: clean(read(root, "giftwrap"))
    };
    var html = "";
    if (mode === "forward") {
      var gross = clean(read(root, "price"));
      var soldPrice = round(gross * factor);
      var rows = COMPARE_ALL.map(function (p) { return forward(p, soldPrice, cost, shipping, buyerShipping, buyerTax, options); });
      rows.sort(function (a, b) { return b.profit - a.profit; });
      var exportRows = rows.map(function (r) {
        return { platform: r.name, sale_price: soldPrice, estimated_fees: round(r.fee), payout_fee: round(r.payoutFee || 0), net_payout: round(r.net), estimated_profit: round(r.profit), profit_margin_percent: round(r.margin) };
      });
      rows.forEach(function (r, i) {
        html += card("<h3>" + r.name + (r.name === "Vinted" ? " · personal-sale reference" : "") + "</h3>" +
          (i === 0 ? '<p class="badge">Highest estimated profit</p>' : "") +
          "<p>Sale price after offer discount: " + money(soldPrice) + "</p>" +
          "<p>Estimated marketplace fees: " + money(round(r.fee)) + "</p>" +
          feeBreakdownHtml(r.feeBreakdown) +
          (r.payoutFee ? "<p>Optional payout fee: " + money(r.payoutFee) + "</p>" : "") +
          (r.promotedFee ? "<p>eBay Promoted Listings estimate: " + money(round(r.promotedFee)) + "</p>" : "") +
          (r.boostFee ? "<p>Depop Boost estimate: " + money(round(r.boostFee)) + "</p>" : "") +
          "<p>Estimated net payout after seller shipping: " + money(round(r.net)) + "</p>" +
          "<p><strong>Estimated net profit: " + money(round(r.profit)) + "</strong></p>" +
          "<p>Profit margin: " + r.margin.toFixed(1) + "%</p>", i === 0 ? "result-card--best" : "");
      });
      html = "<p class='fine-print'>Offer discount applied: " + discount.toFixed(1) + "%. Packaging/sourcing and seller-paid shipping adjustments are included in costs.</p>" + html;
    } else if (mode === "max-buy") {
      var target = clean(read(root, "target"));
      var type = read(root, "type") || "amount";
      var gross = clean(read(root, "price"));
      var salePrice = round(gross * factor);
      if (type === "margin" && target >= 100) {
        out.innerHTML = "<p>Enter a target margin below 100%.</p>";
        return;
      }
      if (salePrice <= 0) {
        out.innerHTML = "<p>Enter an expected sale price greater than $0.00.</p>";
        return;
      }
      var exportRows = [];
      COMPARE_ALL.forEach(function (p) {
        var result = maximumBuyPrice(p, salePrice, target, shipping, type, buyerShipping, buyerTax, options);
        exportRows.push({ platform: p, sale_price_after_discount: salePrice, estimated_fees: round(result.estimatedFees), payout_fee: round(result.payoutFee), maximum_buy_price: result.feasible ? result.maximumBuyPrice : 0, target_profit: round(result.requiredProfit), estimated_profit_at_max_buy: result.feasible ? round(result.netBeforeInventory - result.maximumBuyPrice) : round(result.netBeforeInventory), status: result.feasible ? "within target" : "target not achievable at zero inventory cost" });
        html += card("<h3>" + p + (p === "Vinted" ? " · personal-sale reference" : "") + "</h3>" +
          "<p>Maximum item purchase price</p><p class='value'>" + (result.feasible ? money(result.maximumBuyPrice) : "$0.00") + "</p>" +
          "<p>Estimated marketplace fees: " + money(round(result.estimatedFees)) + "</p>" +
          (result.payoutFee ? "<p>Optional payout fee: " + money(result.payoutFee) + "</p>" : "") +
          "<p>Estimated profit at this buy price: " + money(result.feasible ? round(result.netBeforeInventory - result.maximumBuyPrice) : round(result.netBeforeInventory)) + "</p>" +
          "<p>" + (type === "margin" ? target + "% target margin" : money(target) + " target profit") + "</p>" +
          (result.feasible ? "<p>Purchase cap leaves the selected profit target intact.</p>" : "<p>Even a $0 inventory cost does not meet this target.</p>") +
          (p === "Vinted" ? "<p>U.S. personal-sale reference only; not for professional resale.</p>" : ""));
      });
      html = "<p class='fine-print'>Maximum inventory cost is rounded down to the cent. Offer discount and seller-paid shipping are included. Sales tax is included only in platform fee bases where applicable.</p>" + html;
    } else {
      var target = clean(read(root, "target"));
      var type = read(root, "type") || "amount";
      if (type === "margin" && target >= 100) {
        out.innerHTML = "<p>Enter a target margin below 100%.</p>";
        return;
      }
      var exportRows = [];
      COMPARE_ALL.forEach(function (p) {
        var branches = reverse(p, cost, target, shipping, type, buyerShipping, buyerTax, options);
        if (!branches.length) {
          html += card("<h3>" + p + "</h3><p>This target cannot be reached with the selected assumptions.</p>");
          return;
        }
        var best = null;
        branches.forEach(function (b) {
          var actual = minimumPriceForTarget(p, b, cost, target, shipping, type, buyerShipping, buyerTax, options);
          if (!actual) return;
          var grossPrice = roundUpCent(actual.price / factor);
          var effectivePrice = round(grossPrice * factor);
          while (effectivePrice + 1e-8 < actual.price) {
            grossPrice = round(grossPrice + 0.01);
            effectivePrice = round(grossPrice * factor);
          }
          var verified = forward(p, effectivePrice, cost, shipping, buyerShipping, buyerTax, options);
          if (!best || grossPrice < best.grossPrice) best = { grossPrice: grossPrice, effectivePrice: effectivePrice, result: verified };
        });
        if (!best) {
          html += card("<h3>" + p + "</h3><p>This target cannot be reached with the selected assumptions.</p>");
          return;
        }
        exportRows.push({ platform: p, minimum_listing_price: round(best.grossPrice), sale_price_after_discount: round(best.effectivePrice), estimated_fees: round(best.result.fee), payout_fee: round(best.result.payoutFee || 0), estimated_net_profit: round(best.result.profit), profit_margin_percent: round(best.result.margin), status: "estimate" });
        html += card("<h3>" + p + (p === "Vinted" ? " · personal-sale reference" : "") + "</h3>" +
          "<p>Minimum listing price before offer discount</p><p class='value'>" + money(best.grossPrice) + "</p>" +
          "<p>Estimated sale price after discount: " + money(best.effectivePrice) + "</p>" +
          "<p>Estimated fees: " + money(round(best.result.fee)) + "</p>" +
          feeBreakdownHtml(best.result.feeBreakdown) +
          (best.result.payoutFee ? "<p>Optional payout fee: " + money(best.result.payoutFee) + "</p>" : "") +
          (best.result.promotedFee ? "<p>eBay Promoted Listings estimate: " + money(round(best.result.promotedFee)) + "</p>" : "") +
          (best.result.boostFee ? "<p>Depop Boost estimate: " + money(round(best.result.boostFee)) + "</p>" : "") +
          "<p>Estimated net profit: " + money(round(best.result.profit)) + "</p>" +
          "<p>Estimated margin: " + best.result.margin.toFixed(1) + "%</p>");
      });
      html = "<p class='fine-print'>Minimum listing prices are rounded up to the cent before applying the offer discount. " +
        (type === "margin" ? target + "% target margin." : money(target) + " target net profit.") + "</p>" + html;
    }
    html += "<p class='fine-print'>Vinted is shown only as a U.S. personal-sale payout reference. Vinted's U.S. standard accounts prohibit professional sourcing and resale for profit; do not use this row as a business-reseller recommendation.</p>";
    out.innerHTML = html;
    root._comparisonExportRows = exportRows;
    root._comparisonMode = mode;
  }

  function csvCell(value) {
    var text = value === null || value === undefined ? "" : String(value);
    return '"' + text.replace(/"/g, '""') + '"';
  }
  function downloadComparisonCsv(root) {
    var rows = root._comparisonExportRows || [];
    if (!rows.length) return false;
    var headers = Object.keys(rows[0]);
    var csv = [headers.map(csvCell).join(",")].concat(rows.map(function (row) {
      return headers.map(function (key) { return csvCell(row[key]); }).join(",");
    })).join("\r\n");
    var blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = root._comparisonMode === "reverse" ? "reseller-minimum-listing-prices.csv" : "reseller-platform-comparison.csv";
    link.style.position = "fixed";
    link.style.left = "-9999px";
    document.body.appendChild(link);
    try {
      link.click();
    } catch (error) {
      if (typeof window.open === "function") window.open(url, "_blank", "noopener");
      else throw error;
    }
    link.remove();
    // Mobile browsers may process blob downloads asynchronously.
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    var csvButton = root.querySelector("[data-export-csv]");
    if (csvButton) {
      csvButton.classList.add("is-downloaded");
      csvButton.setAttribute("aria-label", "CSV downloaded successfully");
      window.setTimeout(function () {
        csvButton.classList.remove("is-downloaded");
        csvButton.removeAttribute("aria-label");
      }, 1400);
    }
    if (typeof window.gtag === "function") window.gtag("event", "calculator_csv_exported", { calculator_mode: root._comparisonMode || "forward", marketplace_count: rows.length });
    return true;
  }

  function pdfEscape(value) {
    return String(value === null || value === undefined ? "" : value)
      .replace(/[^\x20-\x7E]/g, "?").replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  }
  function buildComparisonPdf(rows, mode, assumptions) {
    var title = mode === "max-buy" ? "Maximum inventory buy price report" : mode === "reverse" ? "Minimum listing price report" : "Marketplace profit comparison report";
    var subtitle = "Reseller Fee Calculator | Generated " + new Date().toISOString().slice(0, 10);
    var profitKey = mode === "max-buy" ? "estimated_profit_at_max_buy" : mode === "reverse" ? "estimated_net_profit" : "estimated_profit";
    var best = mode === "reverse"
      ? rows.filter(function (row) { return typeof row.minimum_listing_price === "number"; }).sort(function (a, b) { return a.minimum_listing_price - b.minimum_listing_price; })[0]
      : rows.filter(function (row) { return typeof row[profitKey] === "number"; }).sort(function (a, b) { return b[profitKey] - a[profitKey]; })[0];
    var entries = [];
    if (best) entries.push({ text: mode === "reverse" ? "LOWEST REQUIRED LISTING PRICE" : "TOP ESTIMATED RESULT", kind: "summary-label" }, { text: mode === "reverse" ? best.platform + " | Minimum listing price: $" + Number(best.minimum_listing_price).toFixed(2) : best.platform + " | Estimated profit: $" + Number(best[profitKey]).toFixed(2), kind: "summary" });
    entries.push({ text: "Assumptions: " + assumptions, kind: "assumptions" }, { text: "All figures are estimates based on the inputs and selected marketplace settings.", kind: "muted" }, { text: "", kind: "normal" });
    rows.forEach(function (row) {
      entries.push({ text: String(row.platform || "Marketplace"), kind: "section" });
      Object.keys(row).forEach(function (key) {
        if (key !== "platform") entries.push({ text: "  " + key.replace(/_/g, " ") + ": " + row[key], kind: "normal" });
      });
      entries.push({ text: "", kind: "normal" });
    });
    entries.push({ text: "Important: Fees, taxes, shipping, promotions and seller eligibility can vary. Confirm current terms with each marketplace.", kind: "note" });
    entries.push({ text: "Vinted is shown only as a U.S. personal-sale reference, not a professional resale recommendation.", kind: "note" });
    var pages = [], page = [], capacity = 43;
    entries.forEach(function (entry) {
      if (page.length >= capacity) { pages.push(page); page = []; capacity = 48; }
      page.push(entry);
    });
    if (page.length) pages.push(page);
    var objects = ["<< /Type /Catalog /Pages 2 0 R >>", "", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"];
    var pageRefs = [];
    pages.forEach(function (pageEntries, pageIndex) {
      var pageObject = objects.length + 1, contentObject = pageObject + 1;
      pageRefs.push(pageObject + " 0 R");
      var commands = ["q", "0.08 0.20 0.36 rg", "0 752 612 90 re", "f", "Q", "BT", "/F1 17 Tf", "1 1 1 rg"];
      var titleWidth = title.length * 8.2;
      commands.push(((612 - titleWidth) / 2).toFixed(2) + " 803 Td", "(" + pdfEscape(title) + ") Tj", "ET");
      commands.push("BT", "/F1 9 Tf", "0.88 0.93 0.98 rg");
      var subtitleWidth = subtitle.length * 4.7;
      commands.push(((612 - subtitleWidth) / 2).toFixed(2) + " 780 Td", "(" + pdfEscape(subtitle) + ") Tj", "ET");
      commands.push("q", "0.12 0.62 0.60 rg", "50 752 512 3 re", "f", "Q");
      var y = 730;
      pageEntries.forEach(function (entry) {
        if (entry.kind === "summary-label") {
          commands.push("BT", "/F1 8 Tf", "0.12 0.62 0.60 rg", "50 " + y + " Td", "(" + pdfEscape(entry.text) + ") Tj", "ET");
          y -= 12;
        } else if (entry.kind === "summary") {
          commands.push("q", "0.91 0.96 0.97 rg", "45 " + (y - 8) + " 522 27 re", "f", "Q");
          commands.push("BT", "/F1 12 Tf", "0.08 0.30 0.48 rg", "56 " + y + " Td", "(" + pdfEscape(entry.text) + ") Tj", "ET");
          y -= 35;
        } else if (entry.kind === "section") {
          commands.push("BT", "/F1 11 Tf", "0.08 0.30 0.48 rg", "50 " + y + " Td", "(" + pdfEscape(entry.text) + ") Tj", "ET");
          y -= 17;
        } else if (entry.kind === "assumptions") {
          commands.push("BT", "/F1 8 Tf", "0.18 0.28 0.38 rg", "50 " + y + " Td", "(" + pdfEscape(entry.text) + ") Tj", "ET");
          y -= 15;
        } else if (entry.kind === "note") {
          commands.push("BT", "/F1 8 Tf", "0.38 0.42 0.48 rg", "50 " + y + " Td", "(" + pdfEscape(entry.text) + ") Tj", "ET");
          y -= 13;
        } else if (entry.text) {
          commands.push("BT", "/F1 9 Tf", "0.16 0.19 0.23 rg", "58 " + y + " Td", "(" + pdfEscape(entry.text) + ") Tj", "ET");
          y -= 13;
        } else y -= 5;
      });
      commands.push("q", "0.08 0.20 0.36 rg", "50 38 512 1 re", "f", "Q");
      commands.push("BT", "/F1 8 Tf", "0.38 0.43 0.49 rg", "50 24 Td", "(reseller-fee-calculator.com) Tj", "ET");
      commands.push("BT", "/F1 8 Tf", "0.50 0.55 0.60 rg", "540 24 Td", "(" + (pageIndex + 1) + " / " + pages.length + ") Tj", "ET");
      var stream = commands.join("\n");
      objects.push("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 3 0 R >> >> /Contents " + contentObject + " 0 R >>");
      objects.push("<< /Length " + stream.length + " >>\nstream\n" + stream + "\nendstream");
    });
    objects[1] = "<< /Type /Pages /Kids [" + pageRefs.join(" ") + "] /Count " + pages.length + " >>";
    var pdf = "%PDF-1.4\n", offsets = [0];
    objects.forEach(function (object, index) {
      offsets.push(pdf.length);
      pdf += (index + 1) + " 0 obj\n" + object + "\nendobj\n";
    });
    var xref = pdf.length;
    pdf += "xref\n0 " + (objects.length + 1) + "\n0000000000 65535 f \n";
    offsets.slice(1).forEach(function (offset) { pdf += String(offset).padStart(10, "0") + " 00000 n \n"; });
    pdf += "trailer\n<< /Size " + (objects.length + 1) + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF";
    return pdf;
  }
  function downloadComparisonPdf(root) {
    var rows = root._comparisonExportRows || [];
    if (!rows.length) return false;
    var assumptions = ["sale=" + read(root, "price"), "target=" + read(root, "target"), "target_type=" + read(root, "type"), "item_cost=" + read(root, "cost"), "seller_shipping=" + read(root, "ship"), "buyer_shipping=" + read(root, "buyer"), "buyer_tax=" + read(root, "tax"), "discount=" + read(root, "discount") + "%"].join("; ");
    var pdf = buildComparisonPdf(rows, root._comparisonMode || "forward", assumptions);
    var blob = new Blob([pdf], { type: "application/pdf" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = root._comparisonMode === "reverse" ? "reseller-minimum-listing-prices.pdf" : "reseller-platform-profit-report.pdf";
    link.style.position = "fixed";
    link.style.left = "-9999px";
    document.body.appendChild(link);
    try {
      link.click();
    } catch (error) {
      if (typeof window.open === "function") window.open(url, "_blank", "noopener");
      else throw error;
    }
    link.remove();
    // Keep the object URL alive long enough for mobile download handlers.
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    var button = root.querySelector("[data-export-pdf]");
    if (button) {
      button.classList.add("is-downloaded");
      button.setAttribute("aria-label", "PDF report downloaded successfully");
      window.setTimeout(function () {
        button.classList.remove("is-downloaded");
        button.removeAttribute("aria-label");
      }, 1400);
    }
    if (typeof window.gtag === "function") window.gtag("event", "calculator_pdf_exported", { calculator_mode: root._comparisonMode || "forward", marketplace_count: rows.length });
    return true;
  }
  function shareComparison(root, status) {
    var state = {};
    root.querySelectorAll("[data-in]").forEach(function (el) {
      var key = el.getAttribute("data-in");
      state[key] = el.type === "checkbox" ? el.checked : el.value;
    });
    var url = new URL(window.location.href);
    var calculatorType = root.getAttribute("data-calc") === "reverse" ? "reverse" : "compare";
    url.searchParams.set("calculator", calculatorType);
    url.searchParams.set("share", JSON.stringify(state));
    var shareUrl = url.toString();
    var shareData = calculatorType === "reverse"
      ? { title: "Reverse pricing results", text: "Compare minimum listing prices for your target profit:", url: shareUrl }
      : { title: "Reseller Fee Calculator results", text: "Compare estimated reseller profit across marketplaces:", url: shareUrl };
    var finish = function (method) {
      if (typeof window.gtag === "function") window.gtag("event", "calculator_result_shared", { share_method: method, calculator_mode: root._comparisonMode || "forward" });
      if (status) status.textContent = method === "copy" ? "Share link copied." : "Ready to share.";
    };
    var showManualLink = function (message) {
      if (!status) return;
      status.textContent = message + " Select and copy this link:";
      var field = document.createElement("input");
      field.type = "url";
      field.readOnly = true;
      field.value = shareUrl;
      field.setAttribute("aria-label", "Shareable calculator result link");
      field.style.display = "block";
      field.style.width = "100%";
      field.style.marginTop = "0.5rem";
      field.addEventListener("focus", function () { field.select(); });
      status.appendChild(field);
      field.focus();
      field.select();
    };
    var copyLink = function () {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        navigator.clipboard.writeText(shareUrl).then(function () {
          finish("copy");
        }).catch(function () {
          showManualLink("Automatic copying is unavailable.");
        });
      } else {
        showManualLink("Automatic copying is not supported in this browser.");
      }
    };
    var canUseNativeShare = typeof navigator.share === "function";
    try {
      if (canUseNativeShare && typeof navigator.canShare === "function") {
        canUseNativeShare = navigator.canShare(shareData);
      }
    } catch (error) {
      canUseNativeShare = false;
    }
    if (canUseNativeShare) {
      try {
        navigator.share(shareData).then(function () {
          finish("native");
        }).catch(function (error) {
          if (error && error.name === "AbortError") {
            if (status) status.textContent = "Sharing cancelled.";
            return;
          }
          copyLink();
        });
      } catch (error) {
        copyLink();
      }
    } else {
      copyLink();
    }
  }
  function restoreSharedComparison() {
    var currentUrl = new URL(window.location.href);
    var encoded = currentUrl.searchParams.get("share");
    if (!encoded) return;
    try {
      // URLSearchParams already decodes the query value. Also accept older
      // links that stored an extra encoded JSON layer.
      var state;
      try {
        state = JSON.parse(encoded);
      } catch (parseError) {
        state = JSON.parse(decodeURIComponent(encoded));
      }
      var calculatorType = currentUrl.searchParams.get("calculator") === "reverse" ? "reverse" : "compare";
      var root = document.querySelector('[data-calc="' + calculatorType + '"]');
      if (!root || !state || typeof state !== "object") return;
      root.querySelectorAll("[data-in]").forEach(function (el) {
        var key = el.getAttribute("data-in");
        if (!Object.prototype.hasOwnProperty.call(state, key)) return;
        if (el.type === "checkbox") el.checked = state[key] === true || state[key] === "true";
        else el.value = String(state[key]);
      });
      if (typeof window.gtag === "function") window.gtag("event", "calculator_shared_result_opened");
    } catch (error) {
      // Ignore malformed or manually edited share parameters.
    }
  }

  function renderVinted(root) {
    var p = clean(read(root, "price")), s = clean(read(root, "ship"));
    root.querySelector("[data-out]").innerHTML = "<strong>Seller receives: " + money(p - s) + "</strong><br><small>Vinted selling fee: $0.00 · Vinted fee is paid by the buyer</small>";
  }

  var RENDER = { reverse: renderReverse, forward: renderForward, vinted: renderVinted, compare: renderCompare };
  function initCalcs() {
    restoreSharedComparison();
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
          window.gtag("event", "calculator_result_generated", {
            calculator_type: root.getAttribute("data-calc") || "calculator"
          });
          if (root.getAttribute("data-calc") === "compare") {
            window.gtag("event", "marketplace_comparison_used", { marketplace_count: 7 });
          }
        }
      };
      // Modern browsers emit input for text fields, selects, and checkbox/radio controls.
      // One delegated listener avoids a second full render when change fires on blur/commit.
      root.addEventListener("input", go);
      root.addEventListener("input", trackUse);
      go();
      if (root.querySelector("[data-share-result], [data-export-csv], [data-export-pdf]")) {
        var status = root.querySelector("[data-share-status]");
        // Capture clicks at the calculator root so actions still work if result rendering
        // or another UI update replaces an action button after initialization.
        root.addEventListener("click", function (event) {
          var target = event.target;
          var button = target && target.closest ? target.closest("[data-share-result], [data-export-csv], [data-export-pdf]") : null;
          if (!button || !root.contains(button)) return;
          event.preventDefault();
          if (button.hasAttribute("data-share-result")) {
            if (status) status.textContent = "Preparing your share link…";
            try { shareComparison(root, status); }
            catch (error) {
              if (status) status.textContent = "Sharing could not start. Please try again.";
            }
            return;
          }
          try {
            var started = button.hasAttribute("data-export-csv")
              ? downloadComparisonCsv(root)
              : downloadComparisonPdf(root);
            if (status) status.textContent = started
              ? "Your download was requested. Check your browser's Downloads."
              : "No comparison results are ready to export. Change an input and try again.";
          } catch (error) {
            if (status) status.textContent = "The download could not start. Please try again or use another browser.";
          }
        }, true);
      }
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

  window.ResellerCalculator = { maximumBuyPrice: maximumBuyPrice, FEES: FEES, WHATNOT_RATES: WHATNOT_RATES, EBAY_CATEGORIES: EBAY_CATEGORIES, COMPARE_PLATFORMS: COMPARE_ALL, ebayFee: ebayFee, whatnotTier: whatnotTier, whatnotRate: whatnotRate, money: money, round: round, roundUpCent: roundUpCent, minimumPriceForTarget: minimumPriceForTarget, reverse: reverse, forward: forward };
  document.addEventListener("DOMContentLoaded", function () { initCalcs(); initMenu(); injectSpeedInsights(); });
})();
