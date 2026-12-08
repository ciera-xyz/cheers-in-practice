/* Orbit catalog: the curated cards on the Home orbit, built from registry.js and rendered with the shared
   components (cheers.js). landing.js (the orbit engine) reads window.CHEERS and window.CheersTiles.
   Each card names one thing and opens one predictable destination. Catalog order is priority order:
   pri 1–2 make the tablet/mobile orbit; pri 3 adds the rest on desktop. The grid view shows all. */
(function (root) {
  'use strict';
  var R = root.CHEERS_REG, C = root.Cheers, D = root.CHEERS_DATA;
  var P = 'assets/cheers/photos/';
  // [registry id or foundation id, shape, priority, specimen]
  var CARDS = [
    ['button-cta', 'landscape', 1], ['content-card', 'portrait', 1], ['modifiers', 'portrait', 1], ['quantity-picker', 'square', 1],
    ['tip-option', 'landscape', 1], ['f:typography', 'portrait', 1], ['text-input', 'landscape', 2], ['f:color', 'portrait', 2],
    ['snackbar', 'landscape', 2], ['item-row', 'landscape', 2], ['segmented-control', 'square', 2], ['bottom-nav', 'landscape', 2],
    ['order-total', 'square', 3], ['skeleton', 'portrait', 3], ['sheet', 'portrait', 3], ['radio', 'square', 3], ['app-header', 'landscape', 3], ['f:spacing', 'square', 3]
  ];
  var SIZE = { portrait: [300, 375], landscape: [360, 270], square: [320, 320] };
  var r0 = D.RESTAURANTS[0], og = D.MENU['og-ramen'];
  var pad = function (inner, cls) { return '<div class="ts-pad' + (cls ? ' ' + cls : '') + '">' + inner + '</div>'; };
  var ART = {
    'button-cta': function () { return pad('<div class="ts-stack">' + C.button({ label: 'Add to cart', price: '$16.00', inert: true }) + C.button({ type: 'secondary', label: 'Schedule for later', inert: true }) + C.button({ state: 'loading', label: 'Place order', price: '$53.50', inert: true }) + '</div>', 'ts-center'); },
    'content-card': function () { return pad(C.contentCard(r0, { inert: true }), 'ts-center ts-cc'); },
    modifiers: function () { return pad(C.modifiers(og.groups[1], ['vegan-egg'], { inert: true })); },
    'quantity-picker': function () { return pad('<div class="ts-stack ts-center" style="align-items:center;gap:20px"><p class="ts-big">OG Ramen</p>' + C.qty({ value: 2, min: 1, max: 10, inert: true, label: 'OG Ramen' }) + '<p class="ts-cap">2 × $14.00 = $28.00</p></div>'); },
    'tip-option': function () { return pad('<div class="ts-stack ts-center"><p class="ts-big">Tip</p>' + C.tips({ name: 'tip-orbit', value: 20, inert: true, options: [15, 18, 20].map(function (p) { return { pct: p, amount: Math.round(3900 * p / 100) }; }) }) + '</div>', 'ts-center'); },
    'f:typography': function () { return '<div class="ts-type"><span class="ts-aa">Aa</span><span><span class="ts-line">Google Sans Flex</span><span class="ts-cap">25 TL text styles · Display 1 to Label</span></span></div>'; },
    'text-input': function () { return pad(C.field({ kind: 'text', id: 'orbit-f', label: 'Apartment, suite or gate', value: '', error: 'Add an apartment or gate number', inert: true }), 'ts-center'); },
    'f:color': function () { return '<div class="ts-palette">' + [['bg-action', '#252525', '#fff'], ['brand-default', '#FF4C00', '#fff'], ['status-success', '#178268', '#fff'], ['bg-subtle', '#F0F0F0', '#252525'], ['border-default', '#D6D5D4', '#252525'], ['border-tab-focus', '#0B77DB', '#fff']].map(function (c) { return '<div style="background:var(--tl-' + c[0] + ');color:' + c[2] + '"><span><b>' + c[0] + '</b> ' + c[1] + '</span></div>'; }).join('') + '</div>'; },
    snackbar: function () { return pad('<div class="ts-stack ts-center ts-snack">' + C.snackbar({ text: 'Removed Spicy Ramen', action: 'Undo', inert: true }) + C.snackbar({ error: true, text: 'Couldn’t load restaurants.', action: 'Retry', inert: true }) + '</div>', 'ts-center'); },
    'item-row': function () { return pad('<ul>' + C.itemRow(D.CART[0], { inert: true }) + C.itemRow({ key: 'o2', item: 'tater-tots', qty: 2, choices: {} }, { inert: true }) + '</ul>', 'ts-center'); },
    'segmented-control': function () { return pad('<div class="ts-stack ts-center">' + C.segmented({ label: 'Fulfillment', name: 'seg-orbit', value: 'delivery', options: [['delivery', 'Delivery'], ['pickup', 'Pickup']], inert: true }) + C.segmented({ label: 'Fulfillment', name: 'seg-orbit2', value: 'pickup', options: [['delivery', 'Delivery'], ['pickup', 'Pickup']], inert: true }) + '</div>', 'ts-center'); },
    'bottom-nav': function () { return '<div class="ts-nav"><img src="' + P + 'saffron-garden-unsplash.webp" alt="" width="360" height="270">' + C.bottomNav({ active: 'home', inert: true }) + '</div>'; },
    'order-total': function () { return pad(C.orderTotal(D.totals(D.CART, { tip: 20 }), { tipLabel: 'Tip (20%)', inert: true }), 'ts-center'); },
    skeleton: function () { return pad('<div style="width:236px">' + C.skelCard({ h: 180, line1: 18 }) + '</div>', 'ts-center ts-cc'); },
    sheet: function () { return '<div class="ts-sheet"><div class="tl-scrim is-open" style="position:absolute"></div>' + C.sheet({ id: 'orbit-sheet', title: 'Payment declined', text: 'Try a different payment method.', foot: C.button({ label: 'Use a different card', inert: true }) }).replace('class="tl-sheet"', 'class="tl-sheet is-open"') + '</div>'; },
    radio: function () { return pad('<div class="ts-stack">' + og.groups[0].options.map(function (o, i) { return C.choice({ type: 'radio', name: 'orbit-r', value: o.id, label: o.name, checked: i === 0, soldOut: o.soldOut, inert: true }); }).join('') + '</div>', 'ts-center'); },
    'app-header': function () { return '<div class="ts-hdr">' + C.headerMain({ address: '123 Spring St', cash: 1242, inert: true, filters: [{ id: 'a', label: 'Delivery', icon: 'pick-up', menu: true }, { id: 'b', label: 'Cuisine', menu: true }, { id: 'c', label: 'Price', icon: 'cost', menu: true }] }) + '</div>'; },
    'f:spacing': function () { return pad('<div class="ts-bars">' + [2, 4, 8, 12, 16, 20, 24, 32].map(function (v) { return '<span style="width:' + v + 'px;height:' + (24 + v * 2) + 'px"></span>'; }).join('') + '</div><p class="ts-cap" style="margin-top:16px">2 · 4 · 8 · 12 · 16 · 20 · 24 · 32</p><div class="ts-radii"><span style="border-radius:8px">8</span><span style="border-radius:16px">16</span><span style="border-radius:800px">800</span></div>', 'ts-stack ts-center'); }
  };
  var F = {}; R.FOUNDATIONS.forEach(function (f) { F[f.id] = f; });
  var CATALOG = CARDS.map(function (c) {
    var id = c[0], isF = id.indexOf('f:') === 0, fid = id.slice(2), x = isF ? F[fid] : R.byId[id];
    return {
      id: id.replace(':', '-'), shape: c[1], pri: c[2], render: id,
      group: isF ? 'foundations' : x.category, status: isF ? 'implemented' : x.status,
      title: x.name, d: isF ? x.desc : x.purpose,
      action: 'Open ' + x.name, href: isF ? 'foundations.html#' + fid : 'components.html#' + x.id,
      dest: isF ? 'Foundations · ' + x.name : 'Components · ' + x.name,
      figma: isF ? '604:57' : x.node, alt: x.name
    };
  });
  var GROUP = Object.assign({ foundations: 'Foundations' }, R.CATEGORY);
  root.CHEERS = { CATALOG: CATALOG, GROUP: GROUP, STATUS: R.STATUS, figma: function (id) { return R.figma(id); } };
  root.CheersTiles = { SIZE: SIZE, render: function (it) { return ART[it.render](); } };
})(typeof window !== 'undefined' ? window : globalThis);
