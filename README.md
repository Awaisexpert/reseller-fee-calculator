# Reseller Fee Calculator

A free, client-side reseller pricing toolkit for U.S. sellers on eBay, Poshmark, Mercari, Etsy, Depop, Vinted, and Whatnot.

**Website:** https://www.reseller-fee-calculator.com/

## Features

- Calculate the required listing price for a target dollar profit or profit margin
- Compare estimated fees and net profit across major resale marketplaces
- Calculate forward profit from an expected sale price
- Calculate marketplace-specific fees for eBay, Poshmark, Mercari, Etsy, Depop, Vinted, and Whatnot
- Review resale pricing guides, fee comparisons, tax information, and methodology
- Use the calculator without a database or account

## How it works

The site is a static collection of HTML, CSS, and JavaScript files. `app.js` contains the fee assumptions and calculator logic. Most calculations run entirely in the browser.

Fee rates and marketplace rules may change. The site includes planning estimates, and sellers should verify current rates with the marketplace before listing an item.

## Project structure

- `index.html` - Main target-profit and forward-profit calculator
- `app.js` - Calculator logic and mobile navigation
- `styles.css` - Shared site styles
- `*-fee-calculator.html` - Marketplace-specific calculators
- `how-to-price-for-resale.html` - Reseller pricing guide
- `compare-reseller-fees.html` - Marketplace fee comparison
- `tests/site-audit.test.mjs` - Repository integrity and calculator tests
- `sitemap.xml` - Canonical public URLs
- `vercel.json` - Hosting redirects and HTTP headers

## Running locally

This project does not require a package manager or build step.

```bash
git clone https://github.com/Awaisexpert/reseller-fee-calculator.git
cd reseller-fee-calculator
python3 -m http.server 4173
```

Open `http://localhost:4173` in your browser.

## Running tests

The test suite uses Node.js's built-in test runner and requires no dependencies:

```bash
node --test
```

The tests verify page metadata, sitemap coverage, internal links, JSON-LD, clean URLs, redirects, and selected calculator calculations.

## Deployment

The site is configured for Vercel through `vercel.json`. It supports clean URLs and permanently redirects the apex domain to `www.reseller-fee-calculator.com`.

## License

No license has been added to this repository.
