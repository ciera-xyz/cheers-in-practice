/* In practice: a working Toast Local journey built from the shared Cheers components.
     Browse restaurants (home)  →  Ramen Hood (restaurant)  →  Customize an item (item sheet)  →  Review checkout  →  Order placed
   One state model, one cart in integer cents (fixtures.js). Screens render once when you arrive; ordinary
   updates patch only the region that changed and restore focus, caret and scroll. Presets and safe demo
   state live in the URL (Share); screen changes are history entries (Back/Forward). Nothing is sent:
   outcomes are simulated and deterministic. */
(function () {
  'use strict';
  var C = window.Cheers, D = window.CHEERS_DATA, R = window.CHEERS_REG, Site = window.Site || {};
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var esc = C.esc, money = C.money, icon = C.icon;
  var app = $('#app'), screenEl = $('.screen'), logEl = $('#ip-log');
  if (!app) return;
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Presets and state ---------- */
  var FLOWS = { browse: 'home', item: 'item', checkout: 'checkout' };
  var PRESETS = {
    browse: [['ready', 'Loaded'], ['loading', 'First load'], ['error', 'Load error']],
    item: [['fresh', 'Fresh item'], ['required', 'Missing a required choice']],
    checkout: [['ready', 'Ready to place'], ['declined', 'Card declines'], ['pickup', 'Pickup'], ['empty', 'Empty cart']]
  };
  var CARDS = { visa: { id: 'visa', label: 'Visa •••• 4224' }, mc: { id: 'mc', label: 'Mastercard •••• 8812' } };
  var DEFAULTS = { flow: 'browse', preset: 'ready', screen: 'home', mode: 'delivery', tip: 20, card: 'visa', favs: [], filters: [], cuisine: '', price: '', address: 0, declines: false, loadFails: false };
  var ADDRESSES = ['123 Spring St', '88 Harbor Ave'];          // sample addresses (fixture data)
  var CUISINES = ['Ramen', 'Indian'], PRICES = ['$$'], TOGGLES = ['u30', 'offers'];
  var S;

  /* ---------- Session lifecycle ----------
     Every Reset, preset, flow change and history restore starts a new generation. Pending work belongs to the
     generation that started it: later() drops a callback whose generation has ended, and dispose() clears every
     layer, timer and reference of the old screen before the next one is built. */
  var gen = 0, viewGen = 0, timers = [];
  function later(fn, ms) {
    var g = gen, id = setTimeout(function () { timers = timers.filter(function (t) { return t !== id; }); if (g === gen) fn(); }, ms);
    timers.push(id); return id;
  }
  function cancel(id) { clearTimeout(id); timers = timers.filter(function (t) { return t !== id; }); }
  function dispose() {
    timers.forEach(clearTimeout); timers = [];
    busy = false; undo = null; lastFav = null; opener = null; sheetToken++;
    var ov = $('#overlay'); if (ov) ov.innerHTML = '';
    var sn = $('#snack'); if (sn) sn.innerHTML = '';
    var vs = $('#views'); if (vs) vs.innerHTML = '';
    if (S) { S.sheet = null; S.snack = null; S.submitting = false; }
    sel = null; highlight(null);
    var rv = $('#ip-reveal'); if (rv) rv.innerHTML = '';
  }
  // Replace the whole demo state (Reset, presets, flows, Back/Forward): clean up first, then build one screen
  function replace(next, opts) {
    dispose(); gen++;
    S = next;
    show(S.screen, opts || { instant: true });
  }

  function freshState(flow, preset) {
    var s = D.clone(DEFAULTS);
    s.flow = flow; s.preset = preset || PRESETS[flow][0][0]; s.screen = FLOWS[flow];
    s.cart = flow === 'checkout' ? D.clone(D.CART) : [];
    s.loading = flow === 'browse' && (s.preset === 'loading' || s.preset === 'error');
    s.loadFails = flow === 'browse' && s.preset === 'error';
    s.declines = flow === 'checkout' && s.preset === 'declined';
    if (flow === 'checkout' && s.preset === 'pickup') s.mode = 'pickup';
    if (flow === 'checkout' && s.preset === 'empty') s.cart = [];
    s.draft = newDraft('og-ramen');
    s.under = flow === 'item' ? 'restaurant' : null;
    s.apt = ''; s.phone = ''; s.placed = null; s.submitting = false; s.snack = null; s.sheet = null; s.errors = {};
    s.restaurant = 'ramen-hood';
    s.done = {};               // actions the visitor actually took (drives the Try it checklist)
    return s;
  }
  function newDraft(itemId) {
    var m = D.MENU[itemId], choices = {};
    (m.groups || []).forEach(function (g) { choices[g.id] = []; });
    return { item: itemId, qty: 1, choices: choices, tried: false };
  }

  /* URL: safe demo state only (flow, preset, screen and choices). Typed text is never encoded. */
  function encodeCart(cart) {
    return cart.map(function (l) { var ch = []; for (var g in l.choices) l.choices[g].forEach(function (o) { ch.push(o); }); return l.item + '.' + l.qty + (ch.length ? '.' + ch.join('+') : ''); }).join('~');
  }
  function decodeCart(s) {
    if (!s) return [];
    return s.split('~').map(function (part, i) {
      var bits = part.split('.'), m = D.MENU[bits[0]]; if (!m) return null;
      var line = { key: 'u' + i, item: m.id, qty: Math.max(1, Math.min(D.RULES.maxQty, parseInt(bits[1], 10) || 1)), choices: {} };
      var opts = (bits[2] || '').split('+');
      (m.groups || []).forEach(function (g) { line.choices[g.id] = g.options.filter(function (o) { return opts.indexOf(o.id) >= 0 && !o.soldOut; }).map(function (o) { return o.id; }).slice(0, g.max); });
      return line;
    }).filter(Boolean);
  }
  function toQuery() {
    var q = new URLSearchParams();
    q.set('flow', S.flow); if (S.preset !== PRESETS[S.flow][0][0]) q.set('preset', S.preset);
    if (S.screen !== FLOWS[S.flow]) q.set('screen', S.screen);
    if (S.cart.length && !(S.flow === 'checkout' && encodeCart(S.cart) === encodeCart(D.CART))) q.set('cart', encodeCart(S.cart));
    if (S.flow === 'checkout' && !S.cart.length && S.preset !== 'empty') q.set('cart', '');
    if (S.mode !== 'delivery' && S.preset !== 'pickup') q.set('mode', S.mode);
    if (S.tip !== 20) q.set('tip', String(S.tip));
    if (S.card !== 'visa') q.set('card', S.card);
    if (S.favs.length) q.set('fav', S.favs.join(','));
    if (S.restaurant !== 'ramen-hood' && (S.screen === 'restaurant')) q.set('rx', S.restaurant);
    if (S.filters.length) q.set('f', S.filters.join(','));
    if (S.cuisine) q.set('cuisine', S.cuisine);
    if (S.price) q.set('price', S.price);
    if (S.address) q.set('addr', String(S.address));
    if (S.screen === 'item') { var ch = []; for (var g in S.draft.choices) ch = ch.concat(S.draft.choices[g]); if (ch.length) q.set('opts', ch.join(',')); if (S.draft.qty > 1) q.set('qty', String(S.draft.qty)); }
    if (guideOn) q.set('guide', '1');
    return q.toString();
  }
  function fromQuery(qs) {
    var q = new URLSearchParams(qs), flow = q.get('flow');
    if (!FLOWS[flow]) flow = 'browse';
    var preset = q.get('preset'); if (!PRESETS[flow].some(function (p) { return p[0] === preset; })) preset = null;
    var s = freshState(flow, preset);
    var screen = q.get('screen'); if (['home', 'restaurant', 'item', 'checkout', 'placed'].indexOf(screen) >= 0) s.screen = screen;
    if (s.screen === 'placed') s.screen = 'checkout'; // a placed order is not restorable from a link
    if (q.has('cart')) s.cart = decodeCart(q.get('cart'));
    if (q.get('mode') === 'pickup') s.mode = 'pickup';
    var tip = parseInt(q.get('tip'), 10); if (D.RULES.tips.indexOf(tip) >= 0) s.tip = tip;
    if (CARDS[q.get('card')]) s.card = q.get('card');
    s.favs = (q.get('fav') || '').split(',').filter(function (id) { return D.RESTAURANTS.some(function (r) { return r.id === id; }); });
    // Allowlisted context: unknown values fall back to defaults
    var rx = q.get('rx'); if (rx === 'saffron-garden' && s.screen === 'restaurant') s.restaurant = rx;
    s.filters = (q.get('f') || '').split(',').filter(function (x, i, a) { return TOGGLES.indexOf(x) >= 0 && a.indexOf(x) === i; });
    if (CUISINES.indexOf(q.get('cuisine')) >= 0) s.cuisine = q.get('cuisine');
    if (PRICES.indexOf(q.get('price')) >= 0) s.price = q.get('price');
    var ad = parseInt(q.get('addr'), 10); if (ad > 0 && ad < ADDRESSES.length) s.address = ad;
    if (s.screen === 'item') {
      s.under = 'restaurant';
      var opts = (q.get('opts') || '').split(',');
      D.MENU[s.draft.item].groups.forEach(function (g) { s.draft.choices[g.id] = g.options.filter(function (o) { return opts.indexOf(o.id) >= 0 && !o.soldOut; }).map(function (o) { return o.id; }).slice(0, g.max); });
      s.draft.qty = Math.max(1, Math.min(D.RULES.maxQty, parseInt(q.get('qty'), 10) || 1));
    }
    if (flow === 'item' && preset === 'required') s.draft.tried = true;
    return s;
  }
  function syncUrl(push) {
    var url = location.pathname + '?' + toQuery();
    if (push) history.pushState({ ip: 1 }, '', url); else history.replaceState({ ip: 1 }, '', url);
  }

  /* ---------- Rendering helpers ---------- */
  // The view the visitor is looking at (the item sheet when open, otherwise the single screen view)
  function activeView() { var v = $$('#views > .view'); return v[v.length - 1] || null; }
  // Replace a region's HTML, keeping focus (by data-key / id / data-qty+data-line), caret and scroll.
  // Regions are looked up in the active view first, then in any view (e.g. the restaurant under the item sheet).
  function patch(sel, html, root) {
    var el = typeof sel === 'string' ? ((root ? $(sel, root) : null) || $(sel, activeView() || app) || $(sel, $('#views'))) : sel; if (!el) return;
    var a = document.activeElement, key = null, scrollers = [];
    if (a && el.contains(a)) key = a.id ? '#' + a.id : keyOf(a);
    $$('.app-scroll, .carousel', app).forEach(function (s) { scrollers.push([s, s.scrollTop, s.scrollLeft]); });
    el.innerHTML = html;
    scrollers.forEach(function (x) { if (x[0].isConnected) { x[0].scrollTop = x[1]; x[0].scrollLeft = x[2]; } });
    if (key) { var n = key[0] === '#' ? $(key, el) : $(key, el); if (n) n.focus({ preventScroll: true }); }
  }
  function keyOf(a) {
    var parts = [];
    ['data-qty', 'data-line', 'data-fav', 'data-action', 'data-filter', 'data-open', 'name', 'value'].forEach(function (k) { if (a.hasAttribute(k)) parts.push('[' + k + '="' + CSS.escape(a.getAttribute(k)) + '"]'); });
    return parts.length ? a.tagName.toLowerCase() + parts.join('') : null;
  }
  var liveTimer = 0;
  function announce(t) { var s = $('#app-live'); if (!s) return; s.textContent = ''; clearTimeout(liveTimer); liveTimer = setTimeout(function () { s.textContent = t; }, 60); }
  function log(t) { if (logEl) logEl.textContent = t; }
  function restaurant(id) { return D.RESTAURANTS.filter(function (r) { return r.id === id; })[0]; }
  function isFav(id) { return S.favs.indexOf(id) >= 0; }
  function totals() { return D.totals(S.cart, { mode: S.mode, tip: S.mode === 'pickup' ? null : S.tip }); }
  function statusBar(dark) { var sb = $('.statusbar'); if (sb) sb.classList.toggle('on-dark', !!dark); var hi = $('.home-ind'); if (hi) hi.classList.toggle('on-dark', false); }

  /* ---------- Screens ---------- */
  var FILTERS = [{ id: 'fulfillment', label: 'Delivery', icon: 'pick-up', menu: true }, { id: 'cuisine', label: 'Cuisine', menu: true }, { id: 'price', label: 'Price', icon: 'cost', menu: true }, { id: 'u30', label: 'Under 30 min' }, { id: 'offers', label: 'Offers' }];
  var PROMO = { 'saffron-garden': 'Save $5, spend $30' };
  function homeHeader() {
    var f = FILTERS.map(function (x) {
      var y = D.clone(x);
      if (x.id === 'fulfillment') y.label = S.mode === 'pickup' ? 'Pickup' : 'Delivery';
      if (x.id === 'cuisine' && S.cuisine) { y.label = S.cuisine; y.on = true; }
      if (x.id === 'price' && S.price) { y.label = S.price; y.on = true; }
      if (!x.menu) y.on = S.filters.indexOf(x.id) >= 0;
      return y;
    });
    return C.headerMain({ address: ADDRESSES[S.address], cash: D.RULES.wallet, filters: f });
  }
  function homeScreen() {
    return '<div class="app-scroll" tabindex="-1" aria-label="Home">' +
      '<div class="sticky-top" data-region="hdr">' + homeHeader() + '</div>' +
      '<main class="home-main" data-region="home">' + homeContent() + '</main><div class="home-pad"></div></div>' +
      '<div class="pin-bottom" data-region="nav">' + navAndCart() + '</div>';
  }
  function homeContent() {
    if (S.loading) {
      var sk = '<div class="carousel" aria-hidden="true">' + C.skelCard({ h: 180, line1: 18 }) + C.skelCard({ h: 180, line1: 18 }) + '</div>';
      var t = function (w) { return '<div class="sec-title" aria-hidden="true"><span class="tl-skel" style="width:' + w + 'px;height:20px"></span></div>'; };
      return '<p class="tl-vh" role="status">Loading restaurants</p><section class="home-section" data-cx="skeleton">' + t(140) + sk + '</section><section class="home-section" data-cx="skeleton">' + t(130) + sk + '</section>';
    }
    var popular = D.RESTAURANTS.filter(function (r) { return r.id !== 'ramen-hood'; }).filter(passes);
    var recent = [restaurant('ramen-hood')].filter(passes);
    var sec = function (title, cards, id) {
      return '<section class="home-section" aria-labelledby="sec-' + id + '"><div class="sec-title"><h2 id="sec-' + id + '">' + esc(title) + '</h2>' + icon('chevron-right', 20, { scale: 20 / 24 }) + '</div>' +
        (cards ? '<div class="carousel">' + cards + '</div>' : '<div class="home-empty"><span>No restaurants match these filters.</span>' + C.textCta({ type: 'tertiary', label: 'Clear filters', action: 'clear-filters' }) + '</div>') + '</section>';
    };
    var recentCards = recent.map(function (r) { return C.contentCard(r, { fav: isFav(r.id) }); }).join('');
    if (recent.length) recentCards += C.moreCard({ title: 'See all', sub: '+6', photos: ['assets/cheers/photos/saffron-garden-unsplash.webp', 'assets/cheers/photos/saffron-garden-unsplash.webp', 'assets/cheers/photos/saffron-garden-unsplash.webp'], id: 'see-all' });
    return sec('Recently ordered', recentCards, 'recent') + sec('Popular near you', popular.map(function (r) { return C.contentCard(r, { fav: isFav(r.id), promo: S.filters.indexOf('offers') >= 0 && PROMO[r.id] ? 'Limited time offer!' : null }); }).join(''), 'popular');
  }
  function passes(r) {
    if (S.filters.indexOf('u30') >= 0 && parseInt(r.eta, 10) > 30) return false;
    if (S.filters.indexOf('offers') >= 0 && !PROMO[r.id]) return false;
    if (S.cuisine && r.cuisine !== S.cuisine) return false;
    if (S.price && '$$$$'.slice(0, r.price) !== S.price) return false;
    return true;
  }
  function navAndCart() {
    var t = totals();
    return (t.count ? '<div class="tl-float-ctas"><button type="button" class="tl-cart-pill" data-action="go-checkout" data-cx="bottom-nav" aria-label="Cart, ' + t.count + (t.count === 1 ? ' item' : ' items') + '">' + icon('cart', 24, { scale: 1 }) + t.count + '</button></div>' : '') + C.bottomNav({ active: 'home' });
  }

  function restaurantScreen() {
    var r = restaurant(S.restaurant) || restaurant('ramen-hood'), closed = r.id !== 'ramen-hood';
    var items = closed ? [{ id: 'x1', name: 'Saag paneer', desc: 'Spinach, house paneer, cumin', price: 1500 }, { id: 'x2', name: 'Garlic naan', desc: 'Baked to order', price: 500 }] : [D.MENU['og-ramen'], D.MENU['spicy-ramen'], D.MENU['tater-tots']];
    var rows = items.map(function (m) {
      var inner = '<span class="meta"><span class="n">' + esc(m.name) + '</span><span class="d">' + esc(m.desc) + '</span><span class="p">' + money(m.price) + '</span></span>';
      if (closed) return '<li><div class="menu-row">' + inner + '</div></li>';
      var add = m.photo ? '<span class="ph"><img src="' + esc(m.photo) + '" alt="" width="120" height="120" loading="lazy"><span class="add" aria-hidden="true">' + icon('add-circle', 16, { scale: 16 / 24 }) + '</span></span>' : '<span class="add inline" aria-hidden="true">' + icon('add-circle', 16, { scale: 16 / 24 }) + '</span>';
      return '<li><button type="button" class="menu-row" data-item="' + m.id + '" data-cx="item-row" aria-label="' + esc(m.name) + ', ' + money(m.price) + (m.groups && m.groups.length ? '. Customize' : '. Add to cart') + '">' + inner + add + '</button></li>';
    }).join('');
    return '<div class="app-scroll" tabindex="-1" aria-label="' + esc(r.name) + '"><div class="rx-hero"><img src="' + esc(r.photo) + '" alt="' + esc(r.photoAlt) + '" width="393" height="243">' +
      C.headerSub({ photo: true, back: 'Back to Home', end: '<span class="tl-toolbar-pill tl-toolbar-pill--photo">' + C.circleBtn('share', 'Share', true, false, 'share-rx') + '<button type="button" class="tl-circle-btn tl-circle-btn--photo" style="background:none" data-fav="' + r.id + '" aria-pressed="' + isFav(r.id) + '" aria-label="Favorite ' + esc(r.name) + '">' + icon(isFav(r.id) ? 'favorite-heart-selected' : 'favorite-heart-outline', 20, { scale: 20 / 24 }) + '</button></span>' }) + '</div>' +
      '<div class="rx-info"><h1>' + esc(r.name) + '</h1>' + C.meta(r) + (closed ? '<p class="rx-msg" data-cx="app-header">' + icon('schedule', 20, { scale: 20 / 24 }) + 'Closed now · ordering opens at 11:00 AM</p>' : '') + '</div>' +
      '<h2 class="menu-title">' + (closed ? 'Menu preview' : 'Popular') + '</h2><ul class="menu">' + rows + '</ul><div class="home-pad"></div></div>' +
      '<div class="pin-bottom" data-region="rxfoot">' + rxFooter() + '</div>';
  }
  function rxFooter() {
    var t = totals(); if (!t.count) return '';
    return C.floatingFooter(C.button({ label: 'View cart · ' + t.count + (t.count === 1 ? ' item' : ' items'), price: money(t.subtotal), action: 'go-checkout' }));
  }

  function itemScreen() {
    var m = D.MENU[S.draft.item];
    return '<div class="item-modal' + (reduced ? '' : ' is-entering') + '" role="dialog" aria-modal="true" aria-labelledby="item-title" data-cx="sheet"><div class="peek" aria-hidden="true"></div><div class="sheetbody">' +
      '<div class="app-scroll" tabindex="-1"><div class="item-hero"><img src="' + esc(m.photo) + '" alt="' + esc(m.photoAlt) + '" width="393" height="243">' + C.circleBtn('close', 'Close ' + m.name, false, false, 'item-close') + '</div>' +
      '<div class="item-content"><div class="item-title"><h2 id="item-title">' + esc(m.name) + '</h2><p class="sub">' + money(m.price) + (m.tags ? '<span class="dot" aria-hidden="true"></span>' + esc(m.tags.join(', ')) : '') + '</p><p>' + esc(m.desc) + '</p></div>' +
      '<div class="item-options" data-region="options">' + itemOptions() + '</div></div></div>' +
      '<div class="pin-bottom" data-region="itemfoot">' + itemFooter() + '</div></div></div>';
  }
  function missingGroups() { var m = D.MENU[S.draft.item]; return (m.groups || []).filter(function (g) { return g.required && (S.draft.choices[g.id] || []).length < g.min; }); }
  function itemOptions() {
    var m = D.MENU[S.draft.item], miss = S.draft.tried ? missingGroups().map(function (g) { return g.id; }) : [];
    return (m.groups || []).map(function (g) { return C.modifiers(g, S.draft.choices[g.id], { error: miss.indexOf(g.id) >= 0 ? 'Choose ' + (g.max === 1 ? 'one ' : '') + g.name.toLowerCase().replace(/s$/, '') + ' option to continue' : null }); }).join('') +
      '<div data-region="qty">' + C.qty({ value: S.draft.qty, min: 1, max: D.RULES.maxQty, label: m.name }) + '</div>';
  }
  function draftPrice() { return D.unitPrice(S.draft) * S.draft.qty; }
  function itemFooter() { return C.floatingFooter(C.button({ label: 'Add to cart', price: money(draftPrice()), action: 'add-to-cart', id: 'add-btn' })); }

  function checkoutScreen() {
    return '<div class="app-scroll" tabindex="-1" aria-label="Checkout"><div class="sticky-top">' + C.headerSub({ title: 'Checkout', back: 'Back to Ramen Hood' }) + '</div>' +
      '<main class="co-body" data-region="co">' + checkoutBody() + '</main></div><div class="pin-bottom" data-region="cofoot">' + checkoutFooter() + '</div>';
  }
  function checkoutBody() {
    if (!S.cart.length) return C.segmented({ label: 'Fulfillment', name: 'mode', value: S.mode, options: [['delivery', 'Delivery'], ['pickup', 'Pickup']] }) +
      '<div class="co-empty"><h2>Your cart is empty</h2><p>Add something from Ramen Hood to check out.</p>' + C.button({ label: 'Browse the menu', action: 'go-restaurant', fill: false }) + '</div>';
    var t = totals(), tipOpts = D.RULES.tips.map(function (p) { return { pct: p, amount: D.roundHalfUp(t.subtotal * p / 100) }; });
    var fulfil = S.mode === 'delivery'
      ? '<div class="co-row" data-cx="list-item">' + icon('location-pin', 24) + '<span class="tl-li-text"><span class="tl-li-title">Deliver to ' + esc(ADDRESSES[S.address]) + '</span><span class="tl-li-sub">Soonest · 25–35 min</span></span></div>' +
        C.field({ kind: 'text', id: 'apt', label: 'Apartment, suite or gate', value: S.apt, required: true, helper: 'Shared with your driver', error: S.errors.apt, autocomplete: 'address-line2' })
      : '<div class="co-row" data-cx="list-item">' + icon('pick-up', 24, { scale: 1 }) + '<span class="tl-li-text"><span class="tl-li-title">Pick up at Ramen Hood</span><span class="tl-li-sub">0.8 mi · Ready in 15–20 min</span></span></div>' +
        C.field({ kind: 'phone', id: 'phone', label: 'Phone number', value: S.phone, required: true, helper: 'For pickup updates. Demo only: nothing is sent.', error: S.errors.phone, placeholder: '555-555-5555' });
    return C.segmented({ label: 'Fulfillment', name: 'mode', value: S.mode, options: [['delivery', 'Delivery'], ['pickup', 'Pickup']] }) +
      '<ul class="co-items" aria-label="Items" data-region="items">' + S.cart.map(function (l) { return C.itemRow(l); }).join('') + '</ul>' +
      '<div class="co-block">' + fulfil + '</div>' +
      (S.mode === 'delivery' ? '<div class="co-block" data-region="tips"><h2 id="tip-h">Tip</h2><p class="sub">100% of your tip goes to the driver. Based on the subtotal before promos.</p>' + C.tips({ name: 'tip', value: S.tip, options: tipOpts, legend: 'Tip' }) + '</div>' : '') +
      '<button type="button" class="co-row" data-action="pay-sheet" data-cx="list-item" aria-haspopup="dialog">' + icon('credit-card', 24) + '<span class="tl-li-text"><span class="tl-li-title">Payment</span><span class="tl-li-sub" data-region="paylabel">' + esc(CARDS[S.card].label) + '</span></span>' + icon('chevron-right', 24) + '</button>' +
      '<div data-region="totals">' + totalsHtml() + '</div>';
  }
  function totalsHtml() { var t = totals(); return C.orderTotal(t, { tipLabel: S.mode === 'pickup' ? false : 'Tip (' + S.tip + '%)' }); }
  function checkoutFooter() {
    if (!S.cart.length) return '';
    return C.floatingFooter(C.button({ label: 'Place order', price: money(totals().total), action: 'place-order', id: 'place-btn', state: S.submitting ? 'loading' : 'default' }));
  }
  function placedScreen() {
    var p = S.placed;
    return '<div class="app-scroll" tabindex="-1" aria-label="Order placed"><div class="sticky-top">' + C.headerSub({ title: 'Order placed' }) + '</div>' +
      '<div class="placed">' + icon('check-circle', 48, { scale: 2 }) + '<h2 tabindex="-1" id="placed-h">Ramen Hood has your order</h2><p>' + esc(p.mode === 'pickup' ? 'Pickup in about 15–20 minutes.' : 'Delivery to ' + ADDRESSES[S.address] + ' in about 25–35 minutes.') + ' Total ' + money(p.total) + ' on ' + esc(CARDS[p.card].label) + '.</p>' +
      '<p class="note">Simulated order: nothing was sent or charged.</p>' + C.button({ label: 'Back to Home', action: 'go-home', fill: false }) + '</div></div>';
  }

  /* ---------- Overlay layer: sheets, snackbar ---------- */
  var opener = null, sheetToken = 0;
  function openSheet(kind) {
    closeSnack(true);
    S.sheet = kind; opener = document.activeElement;
    var html;
    if (kind === 'pay') {
      html = C.sheet({ id: 'sh-pay', title: 'Payment method', text: 'Saved cards on this account (sample data).',
        body: '<div class="pay-list" role="radiogroup" aria-label="Payment method">' + Object.keys(CARDS).map(function (k) { return C.choice({ type: 'radio', name: 'card', value: k, label: CARDS[k].label, checked: S.card === k }); }).join('') + '</div>',
        foot: C.button({ label: 'Done', action: 'sheet-close' }) });
    } else if (kind === 'decline') {
      html = C.sheet({ id: 'sh-decline', title: 'Payment declined', text: 'We weren’t able to charge this card. Double-check the details or try a different payment method.',
        body: '<div class="decline-card">' + icon('credit-card', 24) + '<span>' + esc(CARDS[S.card].label) + '</span><span class="st">Declined</span></div>',
        foot: C.button({ label: 'Use a different card', action: 'decline-switch' }) + C.button({ label: 'Cancel', type: 'secondary', action: 'sheet-close' }) });
    } else if (kind === 'fulfillment') {
      html = C.sheet({ id: 'sh-ful', title: 'How do you want it?', body: '<div class="pay-list" role="radiogroup" aria-label="Fulfillment">' + C.choice({ type: 'radio', name: 'homemode', value: 'delivery', label: 'Delivery', checked: S.mode === 'delivery' }) + C.choice({ type: 'radio', name: 'homemode', value: 'pickup', label: 'Pickup', checked: S.mode === 'pickup' }) + '</div>', foot: C.button({ label: 'Show restaurants', action: 'apply-mode' }) });
    } else if (kind === 'cuisine' || kind === 'price') {
      var opts = kind === 'cuisine' ? [['', 'Any cuisine'], ['Ramen', 'Ramen'], ['Indian', 'Indian']] : [['', 'Any price'], ['$$', '$$']];
      html = C.sheet({ id: 'sh-' + kind, title: kind === 'cuisine' ? 'Cuisine' : 'Price', text: kind === 'price' ? 'Both demo restaurants are $$, so this filter keeps them both.' : null, body: '<div class="pay-list" role="radiogroup" aria-label="' + kind + '">' + opts.map(function (o) { return C.choice({ type: 'radio', name: 'pick-' + kind, value: o[0], label: o[1], checked: (kind === 'cuisine' ? S.cuisine : S.price) === o[0] }); }).join('') + '</div>', foot: C.button({ label: 'Apply', action: 'apply-' + kind }) });
    } else if (kind === 'address') {
      html = C.sheet({ id: 'sh-address', title: 'Delivery address', text: 'Sample addresses on this demo account.', body: '<div class="pay-list" role="radiogroup" aria-label="Delivery address">' + ADDRESSES.map(function (a, i) { return C.choice({ type: 'radio', name: 'pick-address', value: String(i), label: a, checked: S.address === i }); }).join('') + '</div>', foot: C.button({ label: 'Deliver here', action: 'apply-address' }) });
    } else if (kind === 'tax') {
      html = C.sheet({ id: 'sh-tax', title: 'About tax', text: 'Tax is 9.5% of the subtotal in this demo. Rates are illustrative, not a business rule.', foot: C.button({ label: 'Got it', action: 'sheet-close' }) });
    }
    var layer = $('#overlay'); sheetToken++;
    // Everything behind the sheet is inert: focus stays in the sheet and returns to its opener on close
    $$('.view', app).forEach(function (v) { v.setAttribute('inert', ''); });
    layer.innerHTML = '<div class="tl-scrim" data-action="sheet-close"></div>' + html;
    var sh = $('.tl-sheet', layer), scrim = $('.tl-scrim', layer);
    requestAnimationFrame(function () { scrim.classList.add('is-open'); sh.classList.add('is-open'); });
    var first = $('input:checked', sh) || $('h2', sh); if (first && first.tagName === 'H2') { first.setAttribute('tabindex', '-1'); }
    (first || sh).focus({ preventScroll: true });
    announceSheet(sh);
    refreshGuide();
  }
  function announceSheet(sh) { /* role=dialog with aria-labelledby announces itself on focus */ }
  function closeSheet(restore) {
    var layer = $('#overlay'), sh = $('.tl-sheet', layer); if (!sh) return;
    var kind = S.sheet; S.sheet = null;
    $$('.view', app).forEach(function (v) { v.removeAttribute('inert'); });
    var tok = ++sheetToken, done = function () { if (tok === sheetToken) layer.innerHTML = ''; };
    sh.classList.remove('is-open'); var sc = $('.tl-scrim', layer); if (sc) sc.classList.remove('is-open');
    if (reduced) done(); else later(done, 260);
    if (restore !== false && opener && opener.isConnected) opener.focus({ preventScroll: true });
    else if (restore !== false) { var b = kind === 'decline' ? $('#place-btn') : null; if (b) b.focus(); }
    refreshGuide();
  }
  var snackTimer = 0;
  function snack(o) {
    var el = $('#snack'); cancel(snackTimer);
    S.snack = o; el.innerHTML = C.snackbar(o);
    var sb = $('.tl-snackbar', el);
    // Above the bottom nav or floating footer when one is present (16px above, as for the safe area)
    var pin = $('.pin-bottom', activeView() || app); var lift = pin && pin.offsetHeight ? pin.offsetHeight - 34 + 8 : 0;
    if (lift > 0) sb.style.bottom = 'calc(34px + 16px + ' + lift + 'px)';
    requestAnimationFrame(function () { sb.classList.add('is-open'); });
    if (!o.error) snackTimer = later(function () { closeSnack(); }, 4000);
  }
  function closeSnack(now) { cancel(snackTimer); var el = $('#snack'); var sb = el && $('.tl-snackbar', el); S.snack = null; if (!sb) return; sb.classList.remove('is-open'); if (now || reduced) el.innerHTML = ''; else later(function () { if (!S.snack) el.innerHTML = ''; }, 200); }

  /* ---------- Show a screen ---------- */
  var current = null;
  function show(screen, opts) {
    opts = opts || {};
    closeSnack(true); if (S.sheet) closeSheet(false);
    viewGen++; S.screen = screen;
    var html = screen === 'home' ? homeScreen() : screen === 'restaurant' ? restaurantScreen() : screen === 'item' ? '' : screen === 'checkout' ? checkoutScreen() : placedScreen();
    var stack = $('#views');
    if (screen === 'item') {
      // The item sheet opens over the restaurant: keep (or build) exactly one restaurant view and one item layer
      $$('.view[data-screen="item"]', stack).forEach(function (v) { v.remove(); });
      if (S.restaurant !== 'ramen-hood') S.restaurant = 'ramen-hood';
      var under = $$('.view', stack);
      if (under.length !== 1 || under[0].getAttribute('data-screen') !== 'restaurant') stack.innerHTML = '<div class="view" data-screen="restaurant">' + restaurantScreen() + '</div>';
      $$('.view', stack).forEach(function (v) { v.setAttribute('inert', ''); });
      stack.insertAdjacentHTML('beforeend', '<div class="view view--modal" data-screen="item" style="background:none">' + itemScreen() + '</div>');
      statusBar(true);
    } else {
      var back = opts.back;
      stack.innerHTML = '<div class="view' + (reduced || opts.instant ? '' : back ? ' is-back' : ' is-entering') + '" data-screen="' + screen + '">' + html + '</div>';
      statusBar(screen === 'restaurant');
    }
    current = screen;
    if (opts.push) syncUrl(true); else syncUrl(false);
    syncPanel();
    if (!opts.instant || opts.focus) focusScreen(screen, opts);
    if (screen === 'home' && S.loading) startLoad();
    refreshGuide();
  }
  function focusScreen(screen, opts) {
    var v = activeView();
    var target = opts.focusSel ? $(opts.focusSel, v) : screen === 'item' ? $('.tl-circle-btn', v) : screen === 'placed' ? $('#placed-h', v) : $('.app-scroll', v);
    if (target) target.focus({ preventScroll: true });
    var sc = $('.app-scroll', v); if (sc && !opts.keepScroll) sc.scrollTop = 0;
  }
  var loadTimer = 0;
  function startLoad() {
    cancel(loadTimer);
    loadTimer = later(function () {
      if (S.screen !== 'home') return;
      if (S.loadFails) { snack({ error: true, text: 'Couldn’t load restaurants. Check your connection.', action: 'Retry', actionId: 'retry-load' }); log('Load failed (simulated). Retry is in the snackbar.'); return; }
      S.loading = false; S.done.loaded = true; patch('[data-region="home"]', homeContent()); announce('Restaurants loaded'); log('Loaded. The skeletons were replaced without moving the layout.'); refreshGuide();
    }, reduced ? 400 : 1400);
  }

  /* ---------- Events (delegated) ---------- */
  app.addEventListener('click', function (e) {
    if (inspectOn) return; // handled by the inspector (capture phase)
    var t = e.target.closest('button, a, [data-action]'); if (!t || !app.contains(t)) return;
    if (t.tagName === 'A') e.preventDefault();
    if (t.getAttribute('aria-disabled') === 'true' && !t.hasAttribute('data-qty')) { if (t.id === 'add-btn' || t.id === 'place-btn') e.preventDefault(); return; }
    var act = t.getAttribute('data-action');
    if (t.hasAttribute('data-fav')) return toggleFav(t.getAttribute('data-fav'), t);
    if (t.hasAttribute('data-open')) return openRestaurant(t.getAttribute('data-open'));
    if (t.hasAttribute('data-item')) return openItem(t.getAttribute('data-item'), t);
    if (t.hasAttribute('data-qty')) return qtyClick(t);
    if (t.hasAttribute('data-filter')) return filterClick(t);
    if (t.hasAttribute('data-tab')) { snack({ text: t.getAttribute('data-tab') === 'home' ? 'You’re on Home.' : 'Only Home is part of this demo.' }); return; }
    switch (act) {
      case 'back': if (S.screen === 'restaurant') return go('home', { back: true }); if (S.screen === 'checkout') return go('restaurant', { back: true }); return;
      case 'item-close': return closeItem();
      case 'add-to-cart': return addToCart(t);
      case 'go-checkout': return go('checkout');
      case 'go-restaurant': return go('restaurant', { back: true });
      case 'go-home': S.cart = []; S.placed = null; return go('home');
      case 'place-order': return placeOrder(t);
      case 'pay-sheet': return openSheet('pay');
      case 'sheet-close': return closeSheet();
      case 'decline-switch': { var keep = opener; closeSheet(false); openSheet('pay'); opener = keep; var other = $('input[name="card"]:not(:checked)', $('#overlay')); if (other) { other.checked = true; other.dispatchEvent(new Event('change', { bubbles: true })); other.focus(); } } log('Choose another card, then place the order again.'); return;
      case 'apply-mode': { var m = $('input[name="homemode"]:checked', $('#overlay')); closeSheet(); if (m && m.value !== S.mode) { S.mode = m.value; S.loading = true; patch('[data-region="hdr"]', homeHeader()); patch('[data-region="home"]', homeContent()); syncUrl(false); startLoad(); log('Switching to ' + S.mode + ': skeletons while restaurants reload.'); } return; }
      case 'apply-cuisine': { var c = $('input[name="pick-cuisine"]:checked', $('#overlay')); S.cuisine = c ? c.value : ''; closeSheet(); refreshHome(); return; }
      case 'apply-price': { var pr = $('input[name="pick-price"]:checked', $('#overlay')); S.price = pr ? pr.value : ''; closeSheet(); refreshHome(); if (S.price) log('Price ' + S.price + ' applied. Both demo restaurants are $$, so both still show.'); return; }
      case 'address': return openSheet('address');
      case 'apply-address': { var ad = $('input[name="pick-address"]:checked', $('#overlay')); var n = ad ? Number(ad.value) : 0; closeSheet(); if (n !== S.address) { S.address = n; patch('[data-region="hdr"]', homeHeader()); syncUrl(false); } announce('Delivering to ' + ADDRESSES[S.address]); log('Address set to ' + ADDRESSES[S.address] + ' (sample data). Checkout uses it too.'); return; }
      case 'clear-filters': S.filters = []; S.cuisine = ''; S.price = ''; refreshHome(); var f0 = $('[data-filter="u30"]', activeView()); if (f0) f0.focus(); return;
      case 'retry-load': closeSnack(true); S.loadFails = false; S.loading = true; patch('[data-region="home"]', homeContent()); startLoad(); log('Retrying…'); return;
      case 'snack-undo': return undoSnack();
      case 'snack-view-cart': closeSnack(true); return go('checkout');
      case 'tax-info': return openSheet('tax');
      case 'share-rx': snack({ text: 'Sharing is simulated in this demo.' }); return;
    }
  });
  app.addEventListener('change', function (e) {
    var t = e.target;
    if (t.name === 'mode') { S.mode = t.value; S.done.mode = true; S.errors = {}; patch('[data-region="co"]', checkoutBody()); patch('[data-region="cofoot"]', checkoutFooter()); syncUrl(false); announce(t.value === 'pickup' ? 'Pickup. Delivery fee and tip removed.' : 'Delivery. Delivery fee and tip added.'); log(t.value === 'pickup' ? 'Pickup drops the delivery fee and the tip row.' : 'Delivery adds the $2.99 fee and the tip.'); var r = $('input[name="mode"][value="' + t.value + '"]'); if (r) r.focus(); refreshGuide(); return; }
    if (t.name === 'tip') { S.tip = parseInt(t.value, 10); S.done.tip = true; patch('[data-region="totals"]', totalsHtml()); patch('[data-region="cofoot"]', checkoutFooter()); syncUrl(false); log('Tip ' + S.tip + '%: ' + money(totals().tip) + ' on a ' + money(totals().subtotal) + ' subtotal.'); refreshGuide(); return; }
    if (t.name === 'card') { S.card = t.value; var pl = $('[data-region="paylabel"]'); if (pl) pl.textContent = CARDS[S.card].label; syncUrl(false); log('Paying with ' + CARDS[S.card].label + '.'); return; }
    var grp = t.closest('[data-group]');
    if (grp && S.screen === 'item') {
      var g = D.MENU[S.draft.item].groups.filter(function (x) { return x.id === grp.getAttribute('data-group'); })[0];
      S.draft.choices[g.id] = $$('input:checked', grp).map(function (i) { return i.value; }).slice(0, g.max);
      if (S.draft.choices[g.id].length) S.done[g.id] = true;
      patch('[data-region="options"]', itemOptions()); patch('[data-region="itemfoot"]', itemFooter()); syncUrl(false);
      log(g.required ? g.name + ': exactly one choice (radio).' : g.name + ': any combination up to ' + g.max + ' (checkboxes). Price ' + money(draftPrice()) + '.');
      refreshGuide();
    }
  });
  app.addEventListener('input', function (e) {
    var t = e.target;
    // Typing never re-renders the field. An error clears as soon as the value would pass, without losing text or caret.
    if (t.id === 'apt') { S.apt = t.value; if (S.errors.apt && t.value.trim()) clearFieldError('apt', 'Shared with your driver'); }
    if (t.id === 'phone') { S.phone = t.value; if (S.errors.phone && digits(t.value).length === 10) clearFieldError('phone', 'For pickup updates. Demo only: nothing is sent.'); }
  });
  app.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (S.sheet) { e.preventDefault(); closeSheet(); }
      else if (S.screen === 'item') { e.preventDefault(); closeItem(); }
      else if (S.snack && S.snack.error) { /* errors stay until dismissed or retried */ }
    }
    if (e.key === 'Tab' && S.sheet) trap(e, $('.tl-sheet', $('#overlay')));
    else if (e.key === 'Tab' && S.screen === 'item') trap(e, $('.item-modal', app));
  });
  function trap(e, box) {
    if (!box) return;
    var f = $$('button:not([tabindex="-1"]), input:not([disabled]), a[href], select, textarea, [tabindex="0"]', box).filter(function (x) { return x.offsetParent !== null || x.getClientRects().length; });
    var snackBtns = $$('#snack button'); f = f.concat(snackBtns);
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  // Scroll only the app's own scroller (never the page), centring the element in the visible area
  function scrollInApp(el) {
    var sc = el.closest('.app-scroll, .tl-sheet-body'); if (!sc) return;
    var a = el.getBoundingClientRect(), b = sc.getBoundingClientRect(), k = screenEl.getBoundingClientRect().width / screenEl.offsetWidth || 1;
    var target = sc.scrollTop + ((a.top + a.height / 2) - (b.top + b.height / 2)) / k;
    if (sc.scrollTo) sc.scrollTo({ top: Math.max(0, target), behavior: reduced ? 'auto' : 'smooth' }); else sc.scrollTop = target;
  }
  function digits(s) { return String(s).replace(/\D/g, ''); }
  function clearFieldError(id, helper) {
    delete S.errors[id];
    var inp = $('#' + id), box = inp && inp.closest('.tl-input'), help = $('#' + id + '-help');
    if (!box) return;
    box.classList.remove('is-error'); inp.removeAttribute('aria-invalid');
    var ic = $('.tl-err-icon', box); if (ic) ic.remove();
    help.classList.remove('is-error'); help.removeAttribute('role'); help.textContent = helper;
  }
  function setFieldError(id, msg) {
    S.errors[id] = msg;
    var inp = $('#' + id), box = inp && inp.closest('.tl-input'), help = $('#' + id + '-help');
    if (!box) return;
    box.classList.add('is-error'); inp.setAttribute('aria-invalid', 'true');
    if (!$('.tl-err-icon', box)) box.insertAdjacentHTML('beforeend', icon('warning-outline', 24, { cls: 'tl-err-icon' }));
    help.hidden = false; help.classList.add('is-error'); help.textContent = msg;
  }

  function go(screen, opts) { opts = opts || {}; show(screen, { push: true, back: opts.back, focusSel: opts.focusSel }); }
  function openRestaurant(id) {
    if (id === 'see-all') { snack({ text: '“See all” isn’t part of this demo. Try Ramen Hood.' }); return; }
    S.restaurant = id === 'ramen-hood-2' ? 'ramen-hood' : id; if (S.restaurant === 'ramen-hood') S.done.opened = true; go('restaurant'); log('Opened ' + restaurant(S.restaurant).name + '. Sub · Over photo header, info sheet over the hero.');
  }
  function openItem(id, from) {
    var m = D.MENU[id];
    if (!m.groups || !m.groups.length) { addLine({ key: 'k' + Date.now(), item: id, qty: 1, choices: {} }); patch('[data-region="rxfoot"]', rxFooter()); snack({ text: 'Added ' + m.name, action: 'View cart', actionId: 'snack-view-cart' }); log('Added ' + m.name + ' (no options to choose).'); return; }
    S.draft = newDraft(id); S.itemOpener = id;
    show('item', { push: true });
    log('Item sheet open. Noodles is required (radio); Add-ons are optional (checkboxes).');
  }
  function closeItem(after) {
    var stack = $('#views');
    viewGen++;
    $$('.view[data-screen="item"]', stack).forEach(function (v) { v.remove(); });
    if (!$('.view[data-screen="restaurant"]', stack)) stack.innerHTML = '<div class="view" data-screen="restaurant">' + restaurantScreen() + '</div>';
    $$('.view', stack).forEach(function (x) { x.removeAttribute('inert'); });
    S.screen = 'restaurant'; statusBar(true);
    if (after) after();
    syncUrl(true); refreshGuide();
    var b = $('[data-item="' + (S.itemOpener || 'og-ramen') + '"]', activeView()) || $('.app-scroll', activeView()); if (b) b.focus({ preventScroll: false });
  }
  function addLine(line) {
    var sig = function (l) { return l.item + JSON.stringify(l.choices); };
    var same = S.cart.filter(function (l) { return sig(l) === sig(line); })[0];
    if (same) same.qty = Math.min(D.RULES.maxQty, same.qty + line.qty); else S.cart.push(line);
  }
  var busy = false;
  function addToCart(btn) {
    if (busy) return;
    S.draft.tried = true;
    var miss = missingGroups();
    if (miss.length) {
      patch('[data-region="options"]', itemOptions());
      var g = $('[data-group="' + miss[0].id + '"]'); if (g) { scrollInApp(g); var r = $('input:not([disabled])', g); if (r) r.focus({ preventScroll: true }); }
      announce('Choose a ' + miss[0].name.toLowerCase() + ' option to continue'); log('Required group missing: the group says so in words, and focus moves to it.'); refreshGuide();
      return;
    }
    busy = true; C.setLoading(btn, true, 'Adding to cart');
    // Snapshot what was submitted; the callback never reads whatever draft exists later
    var v0 = viewGen, submitted = { key: 'k' + Date.now(), item: S.draft.item, qty: S.draft.qty, choices: D.clone(S.draft.choices) };
    later(function () {
      busy = false;
      if (viewGen !== v0) return; // the sheet was closed or replaced while adding
      S.done.added = true;
      addLine(submitted);
      closeItem(function () { patch('[data-region="rxfoot"]', rxFooter()); });
      snack({ text: 'Added ' + submitted.qty + ' × ' + D.MENU[submitted.item].name, action: 'View cart', actionId: 'snack-view-cart' });
      log('Added to cart. The button kept its width while loading and ignored repeat taps.');
    }, reduced ? 300 : 700);
  }
  var undo = null;
  function qtyClick(t) {
    var v = t.getAttribute('data-qty');
    if (t.getAttribute('aria-disabled') === 'true') { announce(v === '1' ? 'Limit reached' : 'Minimum reached'); return; }
    if (S.screen === 'item') {
      S.draft.qty = Math.max(1, Math.min(D.RULES.maxQty, S.draft.qty + Number(v)));
      patch('[data-region="qty"]', C.qty({ value: S.draft.qty, min: 1, max: D.RULES.maxQty, label: D.MENU[S.draft.item].name }));
      patch('[data-region="itemfoot"]', itemFooter()); syncUrl(false);
      log('Quantity ' + S.draft.qty + (S.draft.qty === 1 ? ' (minimum: minus is disabled, not hidden)' : S.draft.qty === D.RULES.maxQty ? ' (limit: plus is disabled)' : '') + '. Price ' + money(draftPrice()) + '.');
      return;
    }
    var key = t.getAttribute('data-line'), idx = -1;
    S.cart.forEach(function (l, i) { if (l.key === key) idx = i; }); if (idx < 0) return;
    var line = S.cart[idx];
    S.done.edit = true;
    if (v === 'remove') {
      S.cart.splice(idx, 1); undo = { line: line, idx: idx };
      refreshCheckout();
      var next = $('.tl-item-row button') || $('.co-empty .tl-btn'); if (next) next.focus();
      snack({ text: 'Removed ' + D.MENU[line.item].name, action: 'Undo', actionId: 'snack-undo' });
      log('At 1, the stepper’s minus is delete. Undo is in the snackbar (nonblocking).');
    } else {
      line.qty = Math.max(1, Math.min(D.RULES.maxQty, line.qty + Number(v)));
      refreshCheckout(); log(D.MENU[line.item].name + ' × ' + line.qty + '. Subtotal ' + money(totals().subtotal) + '.');
    }
  }
  function undoSnack() {
    closeSnack(true);
    if (undo) { S.cart.splice(undo.idx, 0, undo.line); var k = undo.line.key; undo = null; if (S.screen === 'checkout') { if (S.cart.length === 1) { patch('[data-region="co"]', checkoutBody()); } refreshCheckout(); var b = $('[data-line="' + k + '"]'); if (b) b.focus(); } log('Restored.'); return; }
    if (lastFav) { toggleFav(lastFav, null, true); lastFav = null; }
  }
  function refreshCheckout() {
    if (S.screen !== 'checkout') return;
    if (!S.cart.length || !$('[data-region="items"]')) patch('[data-region="co"]', checkoutBody());
    else { patch('[data-region="items"]', S.cart.map(function (l) { return C.itemRow(l); }).join('')); if ($('[data-region="tips"]')) patch('[data-region="tips"]', tipsInner()); patch('[data-region="totals"]', totalsHtml()); }
    patch('[data-region="cofoot"]', checkoutFooter()); syncUrl(false); refreshGuide();
  }
  function tipsInner() { var t = totals(); return '<h2 id="tip-h">Tip</h2><p class="sub">100% of your tip goes to the driver. Based on the subtotal before promos.</p>' + C.tips({ name: 'tip', value: S.tip, legend: 'Tip', options: D.RULES.tips.map(function (p) { return { pct: p, amount: D.roundHalfUp(t.subtotal * p / 100) }; }) }); }
  var lastFav = null;
  function toggleFav(id, btn, silent) {
    var i = S.favs.indexOf(id); if (i >= 0) S.favs.splice(i, 1); else S.favs.push(id);
    var on = S.favs.indexOf(id) >= 0;
    if (on) S.done.fav = true;
    $$('[data-fav="' + id + '"]', app).forEach(function (b) {
      b.setAttribute('aria-pressed', String(on));
      if (b.classList.contains('tl-circle-btn')) b.innerHTML = icon(on ? 'favorite-heart-selected' : 'favorite-heart-outline', 20, { scale: 20 / 24 });
    });
    syncUrl(false);
    var name = restaurant(id).name;
    if (!silent) { lastFav = id; undo = null; snack({ text: on ? 'Saved ' + name + ' to favorites' : 'Removed ' + name + ' from favorites', action: 'Undo', actionId: 'snack-undo' }); }
    log((on ? 'Favorited ' : 'Unfavorited ') + name + '. The heart is a toggle button (aria-pressed).');
    refreshGuide();
  }
  function filterClick(t) {
    var id = t.getAttribute('data-filter');
    if (id === 'fulfillment' || id === 'cuisine' || id === 'price') return openSheet(id);
    var i = S.filters.indexOf(id); if (i >= 0) S.filters.splice(i, 1); else S.filters.push(id);
    refreshHome();
  }
  function refreshHome() {
    if (S.screen !== 'home') return;
    patch('[data-region="hdr"]', homeHeader());
    patch('[data-region="home"]', homeContent()); syncUrl(false);
    var n = D.RESTAURANTS.filter(passes).length;
    announce(n ? n + ' restaurants' : 'No restaurants match'); log(n ? 'Filters narrow the carousels: ' + n + ' match.' : 'Nothing matches. The empty state offers Clear filters.');
    refreshGuide();
  }
  function placeOrder(btn) {
    if (S.submitting) return; // repeat activation is ignored while processing
    S.errors = {};
    if (S.mode === 'delivery' && !S.apt.trim()) {
      setFieldError('apt', 'Add an apartment or gate number'); var f = $('#apt'); if (f) { f.focus({ preventScroll: true }); scrollInApp(f); }
      announce('Add an apartment or gate number'); log('Validation: the field names the fix in words and keeps what you typed.'); return;
    }
    if (S.mode === 'pickup' && digits(S.phone).length !== 10) {
      setFieldError('phone', 'Enter a 10-digit phone number'); var p = $('#phone'); if (p) { p.focus({ preventScroll: true }); scrollInApp(p); }
      announce('Enter a 10-digit phone number'); return;
    }
    S.submitting = true; submits++; C.setLoading(btn, true, 'Placing order'); log('Placing order… the button keeps its width and ignores repeat taps.');
    var v0 = viewGen, order = { total: totals().total, mode: S.mode, card: S.card };
    later(function () {
      S.submitting = false;
      if (viewGen !== v0 || S.sheet) return; // left checkout while processing: nothing happens
      if (S.declines && order.card === 'visa') {
        C.setLoading($('#place-btn', activeView()), false);
        openSheet('decline'); log('Simulated decline on ' + CARDS.visa.label + '. Recover with another card.');
        return;
      }
      S.placed = order;
      show('placed', { push: true }); announce('Order placed');
      log('Order placed (simulated). Exactly one submission was made.');
    }, reduced ? 500 : 1300);
  }
  var submits = 0;

  /* ---------- Side panel: flows, presets, reset, share, guidance, inspect, reveal ---------- */
  var guideOn = false, inspectOn = false, revealKind = '', sel = null;
  function syncPanel() {
    $$('.flow-tabs a').forEach(function (a) { var f = a.getAttribute('data-flow'); if (f === S.flow) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    var pr = $('#ip-presets'); if (pr) {
      pr.innerHTML = PRESETS[S.flow].map(function (p) { return '<button type="button" class="btn-site sm secondary" data-preset="' + p[0] + '" aria-pressed="' + (p[0] === S.preset) + '">' + esc(p[1]) + '</button>'; }).join('');
    }
    var steps = $('#ip-steps'); if (steps) steps.innerHTML = stepsFor().map(function (s) { return '<li class="' + (s[1] ? 'done' : '') + '">' + esc(s[0]) + '</li>'; }).join('');
    var fl = R.FLOWS.filter(function (f) { return f.id === S.flow; })[0]; var d = $('#ip-flow-desc'); if (d && fl) d.textContent = fl.desc;
  }
  function stepsFor() {
    var sc = S.screen, d = S.done;
    if (S.flow === 'browse') return [['Wait for the skeletons to become restaurants', !!d.loaded || (!S.loading && S.preset === 'ready')], ['Favorite a restaurant', !!d.fav], ['Open Ramen Hood', !!d.opened]];
    if (S.flow === 'item') return [['Choose noodles (required, pick one)', !!d.noodles], ['Add up to three add-ons', !!d.addons], ['Add to cart', !!d.added]];
    return [['Edit a quantity or remove an item', !!d.edit], ['Switch Delivery / Pickup and pick a tip', !!d.mode && !!d.tip], ['Place the order' + (S.declines ? ', then recover from the decline' : ''), sc === 'placed']];
  }
  document.addEventListener('click', function (e) {
    var p = e.target.closest('[data-preset]'); if (p) { replace(freshState(S.flow, p.getAttribute('data-preset')), { push: true, instant: true }); log('Preset: ' + p.textContent + '.'); return; }
    var f = e.target.closest('.flow-tabs a'); if (f && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); replace(freshState(f.getAttribute('data-flow')), { push: true, instant: true }); log(''); return; }
  });
  on('#ip-reset', 'click', function () { replace(freshState(S.flow, S.preset)); log('Reset to the start of this flow.'); var sc = $('.app-scroll', activeView()); if (sc) sc.focus({ preventScroll: true }); });
  on('#ip-share', 'click', function () {
    syncUrl(false); if (!Site.copy) return;
    // A completed order is not restorable: the link reopens checkout with the same cart and choices
    Site.copy(location.href, S.screen === 'placed' ? 'link (it reopens checkout; completed orders aren’t restored)' : 'link to this state');
  });
  on('#ip-guide', 'click', function () { guideOn = !guideOn; this.setAttribute('aria-pressed', String(guideOn)); $('#ip-guide-panel').hidden = !guideOn; syncUrl(false); refreshGuide(); });
  on('#ip-inspect', 'click', function () { setInspect(!inspectOn); });
  on('#ip-reveal-select', 'change', function () { revealKind = this.value; drawReveal(); });
  /* Fit: scale the whole device uniformly so it fits under the header and controls with a small margin.
     The visitor's choice is remembered, but Fit never applies in the full-width mobile layout (where its
     button is hidden), so a resize can't strand a miniature preview. Fit is the default. */
  var fitWanted = true, mobileMq = window.matchMedia ? matchMedia('(max-width: 520px)') : null;
  on('#ip-fit', 'click', function () { fitWanted = !fitWanted; fit(); });
  function on(sel, ev, fn) { var el = $(sel); if (el) el.addEventListener(ev, fn); }
  var DEVICE_W = 393 + 22, DEVICE_H = 852 + 22, FIT_MARGIN = 16, FIT_MIN = 0.4;
  function fit() {
    var s = $('.device-scaler'), btn = $('#ip-fit'); if (!s) return;
    var active = fitWanted && !(mobileMq && mobileMq.matches);
    if (btn) btn.setAttribute('aria-pressed', String(fitWanted));
    if (!active) { s.setAttribute('data-fit', 'false'); s.style.removeProperty('--fit'); s.style.removeProperty('height'); s.style.removeProperty('width'); refreshOverlays(); return; }
    var stage = s.parentElement, top = stage.getBoundingClientRect().top + scrollY;   // page position of the stage
    var availH = innerHeight - top - FIT_MARGIN, availW = stage.clientWidth;
    var k = Math.max(FIT_MIN, Math.min(1, availH / DEVICE_H, availW / DEVICE_W));
    s.setAttribute('data-fit', 'true'); s.style.setProperty('--fit', k.toFixed(4));
    s.style.height = (DEVICE_H * k).toFixed(1) + 'px'; s.style.width = (DEVICE_W * k).toFixed(1) + 'px';
    refreshOverlays();
  }
  var fitRaf = 0;
  function refit() { if (fitRaf) return; fitRaf = requestAnimationFrame(function () { fitRaf = 0; fit(); }); }
  addEventListener('resize', refit);
  if (mobileMq && mobileMq.addEventListener) mobileMq.addEventListener('change', refit);
  // Wrapped controls above the stage change its position: refit when the bar's size changes
  if ('ResizeObserver' in window) { var bar = $('.ip-bar'); if (bar) new ResizeObserver(refit).observe(bar); }

  /* Guidance: short notes tied to the components on this screen. Inspect: select a component without operating it. */
  var GUIDE = {
    home: [['app-header', 'Main header: address and Toast Cash, filters scroll sideways (12 inset, 8 gap, 40 tall).'], ['content-card', 'Content cards scroll horizontally; the next card peeks past the edge. The heart toggles a favorite.'], ['skeleton', 'First load shows skeletons the size of the cards, so nothing shifts when content arrives.'], ['bottom-nav', 'The nav floats over content; content scrolls beneath it.']],
    restaurant: [['app-header', 'Sub · Over photo: 38px buttons on white 80%, no title over the photo.'], ['item-row', 'Menu rows: a tap opens the item sheet; items without options add directly.'], ['floating-footer', 'Once the cart has items, a floating footer offers View cart with the subtotal.']],
    item: [['modifiers', 'Required groups are radio (exactly one). Optional add-ons are checkboxes (up to three). Sold out stays visible, disabled, in words.'], ['quantity-picker', 'At 1, minus is disabled (not hidden). The price follows the count.'], ['floating-footer', '24px inset over the white gradient. Add to cart keeps its width while loading.'], ['sheet', 'Modals close with ×, never back. Escape also closes and focus returns to the menu row.']],
    checkout: [['segmented-control', 'Delivery / Pickup is a radio group. Pickup drops the delivery fee and the tip.'], ['item-row', 'At quantity 1, minus becomes delete. Removing offers Undo without blocking.'], ['text-input', 'Errors replace helper text with the fix in words. What you typed stays.'], ['tip-option', 'Selected = 2px ink border + subtle fill. Amounts come from the subtotal.'], ['order-total', 'Totals are computed in cents: subtotal + 9.5% tax + fee + tip.'], ['button-cta', 'Place order shows the spinner at the same width and ignores repeat taps.']],
    placed: [['button-cta', 'One clear next step. The order is simulated; nothing is sent.']]
  };
  function refreshGuide() {
    syncPanel(); refreshOverlays();
    var panel = $('#ip-guide-panel'); if (!panel || !guideOn) return;
    var list = (S.sheet ? [['sheet', S.sheet === 'decline' ? 'Errors in Toast Local use a sheet over the dimmed screen with a way forward. This one recovers with another card.' : 'Sheets rise over a 40% scrim and hug their content. Grabber, ×, Escape and the scrim dismiss.']] : []).concat(GUIDE[S.screen] || []);
    var scope = inspectScope();
    panel.innerHTML = '<p class="g-kicker">Show guidance</p><h2>' + esc({ home: 'Home', restaurant: 'Restaurant', item: 'Item detail', checkout: 'Checkout', placed: 'Order placed' }[S.screen]) + '</h2><ul>' +
      list.map(function (g) {
        var c = R.byId[g[0]], here = scope && $('[data-cx="' + g[0] + '"]', scope);
        // Show only for something on screen; the skeleton note offers its preset instead
        var act = here ? '<button type="button" class="link-site sm" data-show="' + g[0] + '" style="min-height:0;border:0;background:none;padding:0;cursor:pointer">Show</button>'
          : g[0] === 'skeleton' && S.flow === 'browse' ? '<button type="button" class="link-site sm" data-preset="loading" style="min-height:0;border:0;background:none;padding:0;cursor:pointer">Try First load</button>' : '';
        return '<li><b>' + esc(c ? c.name : g[0]) + '.</b> ' + esc(g[1]) + ' ' + act + '</li>';
      }).join('') + '</ul>';
  }
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-show]'); if (!b) return; var el = $('[data-cx="' + b.getAttribute('data-show') + '"]', inspectScope()); if (el) { scrollInApp(el); later(function () { highlight(el, R.byId[b.getAttribute('data-show')].name); }, reduced ? 0 : 320); } });
  function setInspect(v) {
    inspectOn = v; var b = $('#ip-inspect'); if (b) b.setAttribute('aria-pressed', String(v));
    app.classList.toggle('is-inspecting', v); $('#ip-inspector').hidden = !v;
    if (!v) { highlight(null); sel = null; return; }
    renderInspector(); log('Inspect is on: selecting a component shows its details and does not operate it.');
  }
  // Capture phase: in Inspect mode, a click selects the component and never reaches the control
  app.addEventListener('click', function (e) {
    if (!inspectOn) return;
    var el = e.target.closest('[data-cx]'); e.preventDefault(); e.stopPropagation();
    if (el) select(el);
  }, true);
  ['mousedown', 'beforeinput', 'paste', 'cut', 'drop'].forEach(function (ev) { app.addEventListener(ev, function (e) { if (inspectOn) e.preventDefault(); }, true); });
  // Keyboard in Inspect: Tab moves between components, Enter/Space selects; nothing else reaches the controls
  app.addEventListener('keydown', function (e) {
    if (!inspectOn || e.key === 'Tab' || e.metaKey || e.ctrlKey) return;
    var cx = e.target.closest && e.target.closest('[data-cx]');
    e.preventDefault(); e.stopPropagation();
    if (e.key === 'Escape') { setInspect(false); log('Inspect is off.'); return; }
    if ((e.key === 'Enter' || e.key === ' ') && cx) select(cx);
  }, true);
  function select(el) { sel = el; highlight(el, (R.byId[el.getAttribute('data-cx')] || {}).name); renderInspector(); }
  function inspectScope() { return S.sheet ? $('#overlay') : activeView(); }
  // Keep the inspector, highlight and reveal annotations true to what is on screen now
  var ovRaf = 0;
  function refreshOverlays() {
    if (ovRaf) return;
    ovRaf = requestAnimationFrame(function () {
      ovRaf = 0;
      if (sel && (!sel.isConnected || !inspectScope() || !inspectScope().contains(sel))) sel = null;
      if (inspectOn) { renderInspector(); if (sel) highlight(sel, (R.byId[sel.getAttribute('data-cx')] || {}).name); else highlight(null); }
      if (revealKind) drawReveal();
    });
  }
  function renderInspector() {
    var box = $('#ip-inspector'); if (!box) return;
    var scope = inspectScope();
    var seen = {}, list = scope ? $$('[data-cx]', scope).filter(function (el) { var id = el.getAttribute('data-cx'); if (seen[id]) return false; seen[id] = 1; return true; }) : [];
    var cur = sel && sel.getAttribute('data-cx'), c = cur && R.byId[cur];
    box.innerHTML = '<p class="g-kicker">Inspect component</p>' + (c ? '<h2>' + esc(c.name) + '</h2><p class="d-small">' + esc(c.purpose) + '</p>' +
      '<dl><dt>Category</dt><dd>' + esc(R.CATEGORY[c.category]) + '</dd><dt>Figma</dt><dd>' + esc(c.node) + '</dd><dt>Status</dt><dd>' + esc(R.STATUS[c.status]) + '</dd>' + (c.specs || []).slice(0, 4).map(function (s) { return '<dt>' + esc(s[0]) + '</dt><dd>' + esc(s[1]) + '</dd>'; }).join('') + '</dl>' +
      '<p class="g-links"><a class="link-site sm" href="components.html#' + c.id + '">Component details</a><a class="link-site sm figma-link" href="' + R.figma(c.node) + '" target="_blank" rel="noopener">Open in Figma<span class="vh"> (opens in a new tab)</span></a></p>' : '<p class="d-small muted">Select a component in the app, or choose one below.</p>') +
      '<div class="inspect-list" role="group" aria-label="Components on this screen">' + list.map(function (el) { var id = el.getAttribute('data-cx'), x = R.byId[id]; return x ? '<button type="button" data-pick="' + id + '" aria-pressed="' + (id === cur) + '">' + esc(x.name) + '<span class="muted d-small">' + esc(x.node) + '</span></button>' : ''; }).join('') + '</div>';
  }
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-pick]'); if (!b) return; var el = $('[data-cx="' + b.getAttribute('data-pick') + '"]', inspectScope()); if (el) { scrollInApp(el); select(el); var nb = $('[data-pick="' + b.getAttribute('data-pick') + '"]'); if (nb) nb.focus(); } else refreshOverlays(); });
  function highlight(el, name) {
    var hl = $('#ip-hl'); if (!hl) return;
    if (!el) { hl.hidden = true; return; }
    var a = el.getBoundingClientRect(), b = screenEl.getBoundingClientRect(), k = b.width / screenEl.offsetWidth || 1;
    hl.hidden = false; hl.style.left = (a.left - b.left) / k - 3 + 'px'; hl.style.top = (a.top - b.top) / k - 3 + 'px'; hl.style.width = a.width / k + 6 + 'px'; hl.style.height = a.height / k + 6 + 'px';
    hl.innerHTML = '<span class="tag">' + esc(name || '') + '</span>';
    if (!inspectOn) setTimeout(function () { hl.hidden = true; }, 2200);
  }

  /* Reveal: annotate the live screen with the actual type styles, color roles or spacing */
  var TYPE = {}, COLOR = {};
  (function indexTokens() {
    var cs = getComputedStyle(document.documentElement);
    (window.CHEERS_TOKENS || []).forEach(function () {});
    var probe = document.createElement('span'); probe.style.position = 'absolute'; probe.style.visibility = 'hidden'; document.body.appendChild(probe);
    ['display-1', 'display-2', 'display-3', 'head-1', 'head-2', 'head-3', 'body', 'subtext', 'label'].forEach(function (r) {
      ['regular', 'medium', 'semi', 'link'].forEach(function (w) {
        var v = cs.getPropertyValue('--tl-type-' + r + '-' + w).trim(); if (!v) return;
        probe.style.font = v; var st = getComputedStyle(probe), k = st.fontSize + '/' + st.lineHeight + '/' + st.fontWeight;
        if (!TYPE[k]) TYPE[k] = 'TL/' + r.replace(/-(\d)/, ' $1').replace(/^./, function (c) { return c.toUpperCase(); }).replace('Head', 'Head').replace('Display', 'Display') + '/' + w.replace(/^./, function (c) { return c.toUpperCase(); });
      });
    });
    ['text-default', 'text-secondary', 'text-default-inverse', 'text-action', 'text-default-disabled', 'bg-action', 'bg-subtle', 'bg-secondary', 'bg-overlay-icon', 'bg-overlay-card', 'surface-default', 'surface-secondary', 'status-error', 'status-success', 'brand-default', 'brand-secondary', 'brand-fill', 'border-focus', 'icon-default'].forEach(function (n) {
      probe.style.color = 'var(--tl-' + n + ')'; var c = getComputedStyle(probe).color; (COLOR[c] = COLOR[c] || []).push(n);
    });
    probe.remove();
  })();
  function drawReveal() {
    var layer = $('#ip-reveal'); if (!layer) return; layer.innerHTML = '';
    if (!revealKind) return;
    var scope = inspectScope(), b = screenEl.getBoundingClientRect(), k = b.width / screenEl.offsetWidth || 1, out = '', n = 0;
    if (!scope) return;
    var vis = function (r) { return r.width > 0 && r.height > 0 && r.bottom > b.top && r.top < b.bottom && r.left < b.right && r.right > b.left; };
    var box = function (r, cls, label) { out += '<span class="r ' + (cls || '') + '" style="left:' + (r.left - b.left) / k + 'px;top:' + (r.top - b.top) / k + 'px;width:' + r.width / k + 'px;height:' + r.height / k + 'px"></span>'; if (label) out += '<span class="b" style="left:' + (r.left - b.left) / k + 'px;top:' + Math.max(0, (r.top - b.top) / k - 14) + 'px">' + esc(label) + '</span>'; };
    if (revealKind === 'type') {
      var seenTop = {};
      $$('h1,h2,h3,p,span,label,button,a,legend', scope).forEach(function (el) {
        if (n > 40 || !el.childNodes.length) return;
        var own = Array.prototype.some.call(el.childNodes, function (x) { return x.nodeType === 3 && x.nodeValue.trim(); }); if (!own) return;
        var r = el.getBoundingClientRect(); if (!vis(r)) return;
        var st = getComputedStyle(el), key = st.fontSize + '/' + st.lineHeight + '/' + st.fontWeight, name = TYPE[key] || st.fontSize + '/' + st.lineHeight + ' (not a TL style)';
        var row = Math.round(r.top / 8); if (seenTop[row + name]) return; seenTop[row + name] = 1;
        box(r, '', name.replace('TL/', '')); n++;
      });
    } else if (revealKind === 'color') {
      $$('[data-cx], .tl-btn, .tl-pebble, .tl-cash-pill, .tl-seg, .tl-tip', scope).forEach(function (el) {
        if (n > 24) return; var r = el.getBoundingClientRect(); if (!vis(r)) return;
        var st = getComputedStyle(el), bg = st.backgroundColor; if (!bg || bg === 'rgba(0, 0, 0, 0)') return;
        var roles = (COLOR[bg] || []).filter(function (x) { return /^(bg|surface|brand|status)/.test(x); });
        box(r, '', roles.length ? roles.join(' / ') : bg); n++;
      });
    } else if (revealKind === 'spacing') {
      $$('.tl-header--main, .tl-hdr-address, .tl-filters, .sec-title, .carousel, .item-title, .item-options, .co-body, .tl-ffooter, .tl-total, .rx-info, .tl-sheet-body, .tl-sheet-foot', scope).forEach(function (el) {
        var r = el.getBoundingClientRect(); if (!vis(r)) return; var st = getComputedStyle(el);
        var pl = parseFloat(st.paddingLeft), pt = parseFloat(st.paddingTop), gap = st.rowGap !== 'normal' ? parseFloat(st.rowGap) : parseFloat(st.columnGap);
        if (pl) box({ left: r.left, top: r.top, width: pl * k, height: r.height }, 'pad', pl + ' inset');
        if (pt && pt !== 44) box({ left: r.left, top: r.top, width: r.width, height: pt * k }, 'pad');
        if (gap) out += '<span class="b" style="left:' + ((r.right - b.left) / k - 56) + 'px;top:' + (r.top - b.top) / k + 'px">gap ' + gap + '</span>';
      });
    }
    layer.innerHTML = out;
  }
  app.addEventListener('scroll', function () { if (revealKind) { clearTimeout(drawReveal._t); drawReveal._t = setTimeout(drawReveal, 80); } if (inspectOn && sel) highlight(sel, (R.byId[sel.getAttribute('data-cx')] || {}).name); }, true);

  /* ---------- Start ---------- */
  addEventListener('popstate', function () { replace(fromQuery(location.search), { instant: true, back: true }); });
  S = fromQuery(location.search);
  guideOn = new URLSearchParams(location.search).get('guide') === '1';
  if (guideOn) { var gb = $('#ip-guide'); if (gb) gb.setAttribute('aria-pressed', 'true'); $('#ip-guide-panel').hidden = false; }
  if (new URLSearchParams(location.search).get('from') === 'retired' && Site.flash) setTimeout(function () { Site.flash('That example was retired. Here is the closest current flow.'); }, 300);
  show(S.screen, { instant: true });
  fit();
  window.__inPractice = { state: function () { return { flow: S.flow, preset: S.preset, screen: S.screen, cart: S.cart.length, count: totals().count, total: totals().total, mode: S.mode, tip: S.tip, card: S.card, favs: S.favs.slice(), submits: submits, sheet: S.sheet, loading: S.loading, query: toQuery(), restaurant: S.restaurant, cuisine: S.cuisine, price: S.price, filters: S.filters.slice(), address: S.address, apt: S.apt, done: Object.keys(S.done), views: $$('#views > .view').length, overlayNodes: $('#overlay').children.length, timers: timers.length, gen: gen }; } };
})();
