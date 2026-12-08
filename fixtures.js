/* Sample data for the In practice flows. Fictional restaurants and orders; photos are high-resolution Unsplash demo imagery
   (assets/cheers/photos; sources and attribution in PHOTO_CREDITS.md). One coherent cart, priced in integer cents.
   Pricing rules here are demo rules, not business rules:
     tax       9.5% of the subtotal, rounded half up to the cent (matches the Cheers checkout frame 685:14156)
     delivery  a flat $2.99 fee, only for Delivery
     tip       a percentage of the subtotal, rounded half up
   Plain script: exposes window.CHEERS_DATA. */
(function (root) {
  'use strict';
  var P = 'assets/cheers/photos/';
  var RESTAURANTS = [
    { id: 'ramen-hood', name: 'Ramen Hood', rating: 4.8, distance: '0.8 mi', eta: '25 min', photo: P + 'ramen-hood-unsplash.webp', photoAlt: 'Overhead view of ramen with golden tofu, seaweed and a lemon wedge', cuisine: 'Ramen', price: 2, delivery: true, open: true },
    { id: 'saffron-garden', name: 'Saffron Garden', rating: 4.2, distance: '1.8 mi', eta: '24 min', photo: P + 'saffron-garden-unsplash.webp', photoAlt: 'Curry, yellow rice and flatbread on a metal platter', cuisine: 'Indian', price: 2, delivery: true, open: true },
    { id: 'ramen-hood-2', name: 'Ramen Hood', rating: 4.8, distance: '0.8 mi', eta: '25 min', photo: P + 'ramen-hood-2-unsplash.webp', photoAlt: 'Close-up of ramen with golden tofu, seaweed and a lemon wedge', cuisine: 'Ramen', price: 2, delivery: true, open: true }
  ];
  var MENU = {
    'og-ramen': {
      id: 'og-ramen', restaurant: 'ramen-hood', name: 'OG Ramen', price: 1400, tags: ['Vegan'], photo: P + 'ramen-hood-unsplash.webp', photoAlt: 'Illustrative ramen bowl with golden tofu, seaweed and a lemon wedge',
      desc: 'Sunflower seed broth, sprouts, scallions, bok choy, king oyster mushrooms, nori and chili threads.',
      groups: [
        { id: 'noodles', name: 'Noodles', required: true, min: 1, max: 1, options: [
          { id: 'regular', name: 'Regular', price: 0 }, { id: 'firm', name: 'Firm', price: 0 }, { id: 'extra-firm', name: 'Extra firm', price: 0, soldOut: true }] },
        { id: 'addons', name: 'Add-ons', required: false, min: 0, max: 3, options: [
          { id: 'vegan-egg', name: 'Vegan egg', price: 200 }, { id: 'bok-choy', name: 'Bok choy', price: 200 }, { id: 'extra-noodles', name: 'Extra noodles', price: 300 }, { id: 'chili-oil', name: 'Chili oil', price: 100, soldOut: true }] }
      ]
    },
    'spicy-ramen': { id: 'spicy-ramen', restaurant: 'ramen-hood', name: 'Spicy Ramen', price: 1600, desc: 'Spicy sunflower seed broth', groups: [] },
    'tater-tots': { id: 'tater-tots', restaurant: 'ramen-hood', name: 'Togarashi Tater Tots', price: 700, desc: 'Vegan sriracha mayo', groups: [] }
  };
  // The starting cart for Review checkout: the three lines from the Cheers checkout frame
  var CART = [
    { key: 'l1', item: 'og-ramen', qty: 1, choices: { noodles: ['regular'], addons: ['vegan-egg'] } },
    { key: 'l2', item: 'spicy-ramen', qty: 1, choices: {} },
    { key: 'l3', item: 'tater-tots', qty: 1, choices: {} }
  ];
  var RULES = { taxRate: 0.095, deliveryFee: 299, tips: [15, 18, 20, 22], defaultTip: 20, maxQty: 10, wallet: 1242 };

  function roundHalfUp(x) { return Math.floor(x + 0.5); }
  // Price of one unit of a line: base + chosen options
  function unitPrice(line) {
    var m = MENU[line.item], cents = m.price;
    (m.groups || []).forEach(function (g) { (line.choices[g.id] || []).forEach(function (oid) { var o = g.options.filter(function (x) { return x.id === oid; })[0]; if (o) cents += o.price; }); });
    return cents;
  }
  function lineTotal(line) { return unitPrice(line) * line.qty; }
  // Option summary shown under a cart line, e.g. "Vegan egg" (included choices are not listed)
  function lineSummary(line) {
    var m = MENU[line.item], out = [];
    (m.groups || []).forEach(function (g) { (line.choices[g.id] || []).forEach(function (oid) { var o = g.options.filter(function (x) { return x.id === oid; })[0]; if (o && (o.price || !g.required)) out.push(o.name); }); });
    return out.length ? out.join(', ') : (m.desc || '');
  }
  function totals(cart, opts) {
    opts = opts || {};
    var subtotal = cart.reduce(function (s, l) { return s + lineTotal(l); }, 0);
    var tax = roundHalfUp(subtotal * RULES.taxRate);
    var delivery = opts.mode === 'pickup' || !subtotal ? 0 : RULES.deliveryFee;
    var tip = opts.tip == null ? 0 : roundHalfUp(subtotal * opts.tip / 100);
    return { subtotal: subtotal, tax: tax, delivery: delivery, tip: tip, total: subtotal + tax + delivery + tip, count: cart.reduce(function (s, l) { return s + l.qty; }, 0) };
  }
  function money(c) { var neg = c < 0; c = Math.abs(c); return (neg ? '−' : '') + '$' + Math.floor(c / 100) + '.' + String(c % 100).padStart(2, '0'); }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }

  root.CHEERS_DATA = { RESTAURANTS: RESTAURANTS, MENU: MENU, CART: CART, RULES: RULES, unitPrice: unitPrice, lineTotal: lineTotal, lineSummary: lineSummary, totals: totals, money: money, clone: clone, roundHalfUp: roundHalfUp };
})(typeof window !== 'undefined' ? window : globalThis);
