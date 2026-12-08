/* Components page: a searchable index by category, and one detail view per component (components.html#<id>).
   Every specimen is rendered by the shared library (cheers.js) with only the variants and states the
   Figma source supports (registry.js › controls). Teaching demos change the real example. */
(function () {
  'use strict';
  var R = window.CHEERS_REG, C = window.Cheers, D = window.CHEERS_DATA, Site = window.Site || {};
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var esc = C.esc, money = C.money;
  var detail = $('#detail'), index = $('#index'), rail = $('#rail');
  if (!detail) return;

  /* Rail: categories and their components, current one marked */
  rail.innerHTML = '<a href="components.html#" data-id="">All components</a>' + R.CATEGORIES.map(function (c) {
    var items = R.COMPONENTS.filter(function (x) { return x.category === c[0]; });
    if (!items.length) return '';
    return '<h2>' + esc(c[1]) + '</h2>' + items.map(function (x) { return '<a href="#' + x.id + '" data-id="' + x.id + '"><span>' + esc(x.name) + '</span>' + (x.impl === 'live' ? '' : '<span class="muted d-small">Figma</span>') + '</a>'; }).join('');
  }).join('');

  var R_ = {
    'button-cta': function (v) {
      var icon = v.icon === 'left' ? { leftIcon: 'cart' } : v.icon === 'right' ? { rightIcon: 'chevron-right' } : {};
      var o = Object.assign({ type: v.type, size: v.size, state: v.state, label: v.content === 'two' ? 'Add to cart' : 'Place order', price: v.content === 'two' ? '$16.00' : null, fill: v.size !== 'small' }, icon);
      return '<div class="sp-btn" style="width:' + (v.size === 'small' ? 'auto' : '361px;max-width:100%') + '">' + C.button(o) + '</div>' + (v.state === 'disabled' ? '<p class="sp-reason" id="why">Choose a pickup time to continue</p>' : '');
    },
    'text-cta': function (v) { return C.textCta({ type: v.type, label: v.type === 'tertiary' ? 'Reorder' : 'See all', disabled: v.state === 'disabled', pressed: v.state === 'pressed' }); },
    'floating-footer': function (v) { return miniScreen('<div class="mini-list">' + fakeRows(6) + '</div><div class="pin-bottom' + (v.inset === 'on' ? ' show-inset' : '') + '">' + C.floatingFooter(C.button({ label: 'Place order', price: '$53.50' })) + '</div>', 360); },
    checkbox: function (v) { return '<div class="sp-col">' + C.choice({ type: 'checkbox', name: 'cb', value: 'egg', label: 'Vegan egg', meta: '+ $2.00', checked: v.checked === 'on', disabled: v.disabled === 'disabled' }) + '</div>'; },
    radio: function (v) { return '<div class="sp-col">' + C.choice({ type: 'radio', name: 'rd', value: 'r', label: 'Regular', checked: v.checked === 'on', disabled: v.disabled === 'disabled' }) + '</div>'; },
    toggle: function (v) { return '<div class="sp-col">' + C.toggle({ label: 'Text me order updates', sub: 'Ready, delayed or picked up', checked: v.checked === 'on', disabled: v.disabled === 'disabled' }) + '</div>'; },
    'tip-option': function (v) { return '<div style="width:98px">' + C.tips({ name: 'tp', value: v.selected === 'on' ? (v.percentage === 'on' ? '20' : 'custom') : 'x', options: [v.percentage === 'on' ? { pct: 20, amount: 780 } : { custom: true }] }).replace('>Other<', '>Custom amount<') + '</div>'; },
    'text-input': function (v) { return '<div class="sp-col">' + C.field({ kind: 'text', id: 'sp-text', label: 'Delivery instructions', value: v.state === 'default' ? '' : 'Leave at the door', placeholder: 'Leave at the door', helper: 'Shared with your driver', error: v.state === 'error' ? 'Add an apartment or gate number' : null, disabled: v.state === 'disabled', multiline: v.size === 'multiline' }) + '</div>'; },
    'phone-input': function (v) { return '<div class="sp-col">' + C.field({ kind: 'phone', id: 'sp-phone', label: 'Phone number', value: v.state === 'error' ? '555-01' : '', placeholder: '555-555-5555', error: v.state === 'error' ? 'Enter a 10-digit phone number' : null, disabled: v.state === 'disabled' }) + '</div>'; },
    dropdown: function (v) { return '<div class="sp-col">' + C.field({ kind: 'select', id: 'sp-dd', label: 'Pickup time', options: [['asap', 'Soonest · 15–20 min'], ['1200', '12:00 PM'], ['1230', '12:30 PM']], error: v.state === 'error' ? 'Select an option to continue' : null, disabled: v.state === 'disabled' }) + '</div>'; },
    'card-input': function (v) { return '<div class="sp-col">' + C.field({ kind: 'card', id: 'sp-card', label: 'Card number', value: v.state === 'default' ? '' : '4242 4242 4242 4241', placeholder: '0000 0000 0000 0000', error: v.state === 'error' ? 'Your credit card number is incorrect.' : null, validated: v.state === 'validated', disabled: v.state === 'disabled' }) + '</div>'; },
    'quantity-picker': function (v, st) { var max = v.bounds === '1–3' ? 3 : 10; st.q = Math.min(st.q || 1, max); return '<div class="sp-qty" data-max="' + max + '">' + C.qty({ value: st.q, min: 1, max: max, size: v.size, label: 'OG Ramen' }) + '<p class="sp-total">OG Ramen × <b>' + st.q + '</b> = <b class="tl-num">' + money(1400 * st.q) + '</b></p></div>'; },
    'quick-add': function (v, st) {
      if (st.qaFrom !== v.qty) { st.qaFrom = v.qty; st.qa = v.qty === '1' ? 1 : 2; }
      var photo = v.style === 'overlay' ? '<img src="assets/cheers/photos/ramen-hood-unsplash.webp" alt="" width="200" height="140">' : '';
      if (!st.qa) return '<div class="sp-col sp-center"><p class="sp-total">OG Ramen removed.</p>' + C.button({ type: 'secondary', size: 'small', label: 'Add it back', action: 'demo-restore' }) + '</div>';
      return '<div class="sp-photo"' + (v.style === 'overlay' ? '' : ' style="background:none;box-shadow:none"') + '>' + photo + '<span class="qa-pos">' + C.quickAdd({ value: st.qa, max: 10, overlay: v.style === 'overlay', label: 'OG Ramen' }) + '</span></div><p class="sp-total">OG Ramen × <b>' + st.qa + '</b></p>';
    },
    skeleton: function (v) { var r = D.RESTAURANTS[0]; return '<div class="sp-swap" style="width:236px;height:228px">' + (v.state === 'loading' ? C.skelCard({ h: 180, line1: 18 }) : C.contentCard(r)) + '</div><p class="sp-total" id="shift">Height ' + (v.state === 'loading' ? 'skeleton' : 'loaded') + ': <b class="tl-num" data-h></b></p>'; },
    'app-header': function (v) {
      if (v.type === 'main') return miniScreen('<div class="sticky-top" style="padding-top:12px">' + C.headerMain({ address: '123 Spring St', cash: 1242, filters: [{ id: 'f', label: 'Delivery', icon: 'pick-up', menu: true }, { id: 'c', label: 'Cuisine', menu: true }, { id: 'u', label: 'Under 30 min' }, { id: 'o', label: 'Offers' }] }) + '</div>', 150);
      if (v.type === 'photo') return miniScreen('<div class="rx-hero" style="height:150px"><img src="assets/cheers/photos/ramen-hood-unsplash.webp" alt="" width="393" height="150">' + C.headerSub({ photo: true, back: 'Back', end: '<span class="tl-toolbar-pill tl-toolbar-pill--photo">' + C.circleBtn('share', 'Share', true) + C.circleBtn('favorite-heart-outline', 'Favorite', true) + '</span>' }).replace('top: 44px', '') + '</div>', 150);
      return miniScreen(C.headerSub({ title: 'Checkout', back: 'Back' }), 70);
    },
    'filter-chip': function (v) { return '<div style="padding:12px;background:var(--tl-bg-subtle);border-radius:12px">' + C.chip({ id: 'p', label: 'Pickup', icon: v.icon === 'yes' ? 'pick-up' : null, on: v.selected === 'on' }) + '</div>'; },
    'segmented-control': function (v) { return '<div style="width:361px;max-width:100%">' + C.segmented({ label: 'Fulfillment', name: 'sg', value: 'delivery', options: v.count === '3' ? [['delivery', 'Delivery'], ['pickup', 'Pickup'], ['dinein', 'Dine-in']] : [['delivery', 'Delivery'], ['pickup', 'Pickup']] }) + '</div>'; },
    'bottom-nav': function (v) { return miniScreen('<div class="mini-list">' + fakeRows(4) + '</div><div class="pin-bottom">' + C.bottomNav({ active: v.active }) + '</div>', 220); },
    'content-card': function (v) { return C.contentCard(D.RESTAURANTS[1], { fav: v.fav === 'on', promo: v.promo === 'on' ? 'Limited time offer!' : null }); },
    'rx-card-lg': function (v) { return '<div style="width:326px;max-width:100%">' + C.rxCard(D.RESTAURANTS[0], { fav: v.fav === 'on', promo: 'Save $5, spend $30', unavailable: v.availability === 'no' ? 'ASAP Pickup Unavailable' : null }) + '</div>'; },
    'favorites-card': function (v) {
      var add = '<div class="tl-fave"><span class="add">' + C.icon('plus-large', 16, { scale: 1 }) + '</span>Add favorite</div>';
      if (v.state === 'new user') return '<div class="tl-faves" data-cx="favorites-card">' + add + '</div>';
      return '<div class="tl-faves" data-cx="favorites-card">' + [2, 4, 6].map(function (i) { return '<div class="tl-fave"><img src="assets/cheers/photos/rx-logo-' + i + '.webp" alt="" width="62" height="62">Favorite ' + ({ 2: 1, 4: 2, 6: 3 }[i]) + '</div>'; }).join('') + add + '</div>';
    },
    'list-item': function (v) { return '<div class="sp-col" style="width:361px;max-width:100%">' + '<div class="tl-list-item">' + C.icon('location-pin', 24) + '<span class="tl-li-text"><span class="tl-li-title">Home</span><span class="tl-li-sub">123 Spring St</span></span>' + (v.style === 'cta' ? C.button({ type: 'secondary', size: 'small', label: 'Edit' }) : C.icon('chevron-right', 24)) + '</div></div>'; },
    modifiers: function (v, st) { var g = D.MENU['og-ramen'].groups[v.type === 'required' ? 0 : 1]; st.sel = st.sel || {}; return '<div class="sp-col" style="width:345px;max-width:100%" data-mod>' + C.modifiers(g, st.sel[g.id] || [], { error: st.err && v.type === 'required' && !(st.sel[g.id] || []).length ? 'Choose one noodle option to continue' : null }) + '</div>'; },
    'item-row': function (v, st) {
      if (st.irFrom !== v.qty) { st.irFrom = v.qty; st.ir = v.qty === '1' ? 1 : 2; }
      if (!st.ir) return '<div class="sp-col sp-center"><p class="sp-total">Removed OG Ramen from the cart.</p>' + C.button({ type: 'secondary', size: 'small', label: 'Undo', action: 'demo-restore' }) + '</div>';
      var l = { key: 'x', item: 'og-ramen', qty: st.ir, choices: { noodles: ['regular'], addons: ['vegan-egg'] } };
      return '<ul class="sp-col sp-fill">' + C.itemRow(l) + '</ul>';
    },
    'order-total': function (v) { var t = D.totals(D.CART, { mode: v.delivery === 'on' ? 'delivery' : 'pickup', tip: 20 }); return '<div class="sp-col" style="width:361px;max-width:100%">' + C.orderTotal(t, { tipLabel: 'Tip (20%)' }) + '</div>'; },
    sheet: function () { return miniScreen('<div class="mini-list">' + fakeRows(5) + '</div><div class="pin-bottom" style="padding:16px">' + C.button({ label: 'Choose a pickup time', action: 'demo-sheet' }) + '</div><div class="demo-overlay"></div><div class="demo-snack"></div>', 520); },
    'centered-modal': function (v) { return miniScreen('<div class="mini-list">' + fakeRows(5) + '</div><div class="pin-bottom" style="padding:16px">' + C.button({ label: 'Place order', price: '$53.50', action: 'demo-modal' }) + '</div><div class="demo-overlay"></div><div class="demo-snack"></div>', 520); },
    snackbar: function (v, st) {
      var rows = st.removed ? [0, 2, 3, 4] : [0, 1, 2, 3, 4];
      return miniScreen('<div class="mini-list">' + rows.map(function (i) { return fakeRows(1, i); }).join('') + '</div><div class="pin-bottom" style="padding:16px">' + C.button({ type: 'secondary', label: v.style === 'error' ? 'Save (simulate a failure)' : (st.removed ? 'Spicy Ramen removed' : 'Remove Spicy Ramen'), action: 'demo-snack', state: v.style !== 'error' && st.removed ? 'disabled' : 'default' }) + '</div><div class="demo-snack"></div>', 420);
    },
    'tooltip-prompt': function (v, st) {
      if (st.tipClosed) return '<div class="sp-col sp-center"><p class="sp-total">Prompt dismissed.</p>' + C.button({ type: 'secondary', size: 'small', label: 'Show it again', action: 'demo-restore' }) + '</div>';
      return C.tooltip({ title: 'Is this the right address?', text: 'You seem far away. Tap to edit your address.', bottom: v.tri === 'bottom' });
    },
    push: function () { return '<div class="sp-lock">' + C.push({ icon: 'assets/cheers/toast-local-app-icon.webp', title: 'Your order is ready', time: 'now', text: 'Ramen Hood: OG Ramen and 2 more items are ready for pickup at the counter.' }) + '</div>'; },
    icons: function () { var names = Object.keys(window.CHEERS_ICONS).filter(function (n) { return !/^(checkbox|radio|spinner|ios-|input-|toast-|chevron-right-text|favorite-heart$)/.test(n); }); return '<ul class="icon-grid" data-cx="icons">' + names.map(function (n) { return '<li><button type="button" class="ig" data-copy="' + n + '">' + C.icon(n, 24) + '<span>' + esc(n) + '</span></button></li>'; }).join('') + '</ul>'; }
  };
  function fakeRows(n, from) { var s = ''; for (var j = 0; j < n; j++) { var i = j + (from || 0); s += '<div class="tl-list-item"><span class="tl-li-text"><span class="tl-li-title">' + ['OG Ramen', 'Spicy Ramen', 'Togarashi Tater Tots', 'Bok choy', 'Cold brew', 'Matcha'][i % 6] + '</span><span class="tl-li-sub">' + ['Vegan egg', 'Spicy sunflower seed broth', 'Vegan sriracha mayo', 'Side', 'Drink', 'Drink'][i % 6] + '</span></span></div>'; } return s; }
  function miniScreen(inner, h) { return '<div class="mini-screen tl-app" style="height:' + h + 'px">' + inner + '</div>'; }

  /* Behaviour inside specimens (same handlers as the flows: the components are the same) */
  var state = {};
  function wire(stage, c, v) {
    stage.onclick = function (e) {
      // Delegated: buttons, links and anything with an action (the sheet scrim is a plain element)
      var t = e.target.closest('button, a, [data-action]'); if (!t || !stage.contains(t)) return;
      if (t.tagName === 'A') e.preventDefault();
      if (t.hasAttribute('data-copy')) return Site.copy && Site.copy(t.getAttribute('data-copy'), t.getAttribute('data-copy') + ' (icon name)');
      if (t.hasAttribute('data-fav')) { var onf = t.getAttribute('aria-pressed') !== 'true'; t.setAttribute('aria-pressed', String(onf)); note(onf ? 'Favorited: the heart fills.' : 'Unfavorited.'); return; }
      if (t.classList.contains('tl-chip') || t.classList.contains('tl-pebble')) { if (t.hasAttribute('aria-pressed')) { var onc = t.getAttribute('aria-pressed') !== 'true'; t.setAttribute('aria-pressed', String(onc)); note(onc ? 'Selected.' : 'Not selected.'); } else note('Opens a filter sheet in the app; try it in Browse restaurants.'); return; }
      if (t.hasAttribute('data-tab')) { e.preventDefault(); $$('.tl-nav-tab', stage).forEach(function (x) { x.removeAttribute('aria-current'); }); if (t.classList.contains('tl-nav-tab')) { t.setAttribute('aria-current', 'page'); note('Selected tab: tint plus brand icon and label.'); } else note('Search is a separate circle, not a tab.'); return; }
      if (c.id === 'quantity-picker' && t.hasAttribute('data-qty')) {
        var max = Number($('[data-max]', stage).getAttribute('data-max'));
        if (t.getAttribute('aria-disabled') === 'true') { note(t.getAttribute('data-qty') === '1' ? 'Limit reached: plus is disabled, never hidden.' : 'Minimum reached: minus is disabled, never hidden.'); return; }
        state.q = Math.max(1, Math.min(max, (state.q || 1) + Number(t.getAttribute('data-qty')))); render(true, '[data-qty="' + t.getAttribute('data-qty') + '"]'); return;
      }
      if ((c.id === 'quick-add' || c.id === 'item-row') && t.hasAttribute('data-qty')) {
        var k = c.id === 'quick-add' ? 'qa' : 'ir', d = t.getAttribute('data-qty');
        if (t.getAttribute('aria-disabled') === 'true') { note('Limit reached: plus is disabled.'); return; }
        if (d === 'remove') { state[k] = 0; render(true, '[data-action="demo-restore"]'); note('At 1 the minus is delete, so the decrement removes the item.'); return; }
        state[k] = Math.max(1, Math.min(10, state[k] + Number(d)));
        render(true, '[data-qty="' + (state[k] === 1 && d === '-1' ? 'remove' : d) + '"]');
        note(c.id === 'item-row' ? 'Quantity ' + state.ir + ': the line price is ' + C.money(D.unitPrice({ item: 'og-ramen', choices: { noodles: ['regular'], addons: ['vegan-egg'] } }) * state.ir) + '.' + (state.ir === 1 ? ' At 1, minus becomes delete.' : '') : 'Quantity ' + state.qa + '.' + (state.qa === 1 ? ' At 1, delete replaces minus.' : ''));
        return;
      }
      if (c.id === 'button-cta' && t.classList.contains('tl-btn')) {
        if (t.getAttribute('aria-disabled') === 'true') { note(v.state === 'disabled' ? 'Disabled: not activatable, with the reason next to it.' : 'Activated ' + (state.presses || 0) + ((state.presses || 0) === 1 ? ' time' : ' times') + '. Repeat taps while loading are ignored.'); return; }
        state.presses = (state.presses || 0) + 1;
        C.setLoading(t, true, 'Working'); note('Activated ' + state.presses + (state.presses === 1 ? ' time' : ' times') + '. The spinner keeps the starting width; extra taps are ignored.');
        setTimeout(function () { C.setLoading(t, false); }, 1600); return;
      }
      var act = t.getAttribute('data-action');
      if (act === 'demo-sheet') return demoSheet(stage, t);
      if (act === 'demo-modal') return demoModal(stage, t);
      if (act === 'demo-snack') return demoSnack(stage, v);
      if (act === 'sheet-close' || act === 'modal-close') { var conf = t.textContent.trim() === 'Confirm'; closeDemo(stage); if (conf) demoSnackMsg(stage, { text: 'Pickup time saved (simulated)' }); else note(act === 'modal-close' ? 'Closed. Nothing changed.' : 'Dismissed without changes.'); return; }
      if (act === 'modal-retry') { closeDemo(stage); return demoSnackMsg(stage, { text: 'Scheduled for tomorrow at 11:00 AM (simulated)' }); }
      if (act === 'snack-undo') { state.removed = false; render(true); note('Undo restored Spicy Ramen.'); return; }
      if (act === 'snack-retry') { render(true); demoSnackMsg(stage, { text: 'Saved (simulated retry)' }); return; }
      if (act === 'tooltip-close') { state.tipClosed = true; render(true, '[data-action="demo-restore"]'); note('Dismissed.'); return; }
      if (act === 'demo-restore') { state.qa = state.qa || 1; state.ir = state.ir || 1; state.tipClosed = false; render(true, c.id === 'tooltip-prompt' ? '[data-action="tooltip-close"]' : '[data-qty]'); note('Restored.'); return; }
      // Anything else is a component whose destination lives elsewhere: say so instead of failing silently
      note('In the app this opens its own screen; this page shows the component itself.');
    };
    stage.onchange = function (e) {
      var t = e.target;
      if (c.id === 'modifiers') { var g = t.closest('[data-group]'); state.sel = state.sel || {}; state.sel[g.getAttribute('data-group')] = $$('input:checked', g).map(function (i) { return i.value; }); render(true, 'input[value="' + t.value + '"]'); note(t.type === 'radio' ? 'Radio: selecting one clears the other.' : 'Checkbox: any combination, up to the group maximum.'); }
    };
    stage.onkeydown = function (e) { if (e.key === 'Escape' && $('.demo-overlay.is-on, .demo-overlay:not(:empty)', stage)) { e.preventDefault(); closeDemo(stage); } if (e.key === 'Tab') { var d = $('[role=dialog], [role=alertdialog]', stage); if (d) trap(e, d); } };
    if (c.id === 'skeleton') { var h = $('[data-h]', stage), sw = $('.sp-swap', stage); if (h && sw) h.textContent = sw.firstElementChild.getBoundingClientRect().height.toFixed(0) + 'px of a 228px card'; }
  }
  function trap(e, box) { var f = $$('button, input:not([disabled]), select', box); if (!f.length) return; if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); } }
  var demoOpener = null;
  function demoSheet(stage, t) {
    demoOpener = t; var o = $('.demo-overlay', stage);
    o.innerHTML = '<div class="tl-scrim" data-action="sheet-close" style="cursor:pointer"></div>' + C.sheet({ id: 'demo-sh', title: 'Pickup time', text: 'Ramen Hood is open until 9:00 PM.', body: '<div role="radiogroup" aria-label="Pickup time">' + C.choice({ type: 'radio', name: 'pt', value: 'a', label: 'Soonest · 15–20 min', checked: true }) + C.choice({ type: 'radio', name: 'pt', value: 'b', label: '12:30 PM' }) + '</div>', foot: C.button({ label: 'Confirm', action: 'sheet-close' }) + C.button({ type: 'secondary', label: 'Cancel', action: 'sheet-close' }) });
    $$('.mini-list, .pin-bottom', stage).forEach(function (x) { x.setAttribute('inert', ''); });
    requestAnimationFrame(function () { $('.tl-scrim', o).classList.add('is-open'); $('.tl-sheet', o).classList.add('is-open'); $('input:checked', o).focus({ preventScroll: true }); });
    note('Sheet: 40% scrim, grabber and ×; tap outside, Escape or an action dismisses. Focus stays inside and returns to the button.');
  }
  function demoModal(stage, t) {
    demoOpener = t; var o = $('.demo-overlay', stage);
    o.innerHTML = '<div class="tl-scrim is-open"></div>' + C.modal({ id: 'demo-md', title: 'Ramen Hood just closed', text: 'They stopped taking orders for today. Your cart is saved, and nothing was charged.', ctas: C.button({ label: 'Schedule for tomorrow', action: 'modal-retry' }) + C.button({ type: 'secondary', label: 'Keep browsing', action: 'modal-close' }) });
    $$('.mini-list, .pin-bottom', stage).forEach(function (x) { x.setAttribute('inert', ''); });
    requestAnimationFrame(function () { $('.tl-modal', o).classList.add('is-open'); $('.tl-modal .tl-btn', o).focus({ preventScroll: true }); });
    note('Centered modal: only for a blocking problem, with one clear action. (Illustrative copy.)');
  }
  function closeDemo(stage) { var o = $('.demo-overlay', stage); if (o) o.innerHTML = ''; $$('[inert]', stage).forEach(function (x) { x.removeAttribute('inert'); }); if (demoOpener && demoOpener.isConnected) demoOpener.focus(); }
  function demoSnack(stage, v) {
    if (v.style === 'error') return demoSnackMsg(stage, { error: true, text: 'Couldn’t save your changes. Check your connection.', action: 'Retry', actionId: 'snack-retry' });
    state.removed = true; render(true);
    demoSnackMsg(stage, { text: 'Removed Spicy Ramen', action: 'Undo', actionId: 'snack-undo' });
  }
  function demoSnackMsg(stage, o) {
    var box = $('.demo-snack', stage); if (!box) return; box.innerHTML = C.snackbar(o);
    var sb = $('.tl-snackbar', box); sb.style.bottom = '82px'; requestAnimationFrame(function () { sb.classList.add('is-open'); });
    if (!o.error) setTimeout(function () { if (sb.isConnected) sb.classList.remove('is-open'); }, 4000);
    note(o.error ? 'Error: brand-secondary fill, icon and the fix in words. It stays until dismissed or retried.' : o.text + '. Nonblocking: the screen stays usable; it leaves on its own (4 s in this demo).');
  }
  function note(t) { var n = $('#sp-note'); if (n) n.textContent = t; }

  /* Detail view */
  var cur = null, vals = {};
  function render(keep, focusSel) {
    var c = cur, stage = $('#stage');
    stage.innerHTML = '<div class="tl-app sp-wrap">' + R_[c.id](vals, state) + '</div>';
    wire(stage, c, vals);
    if (keep && focusSel) { var f = $(focusSel, stage); if (f) f.focus(); }
    var code = $('#code'); if (code) code.textContent = codeFor(c);
  }
  function codeFor(c) {
    var args = {}; (c.controls || []).forEach(function (ct) { args[ct[0]] = vals[ct[0]]; });
    var fn = { 'button-cta': 'button', 'text-cta': 'textCta', checkbox: 'choice', radio: 'choice', 'text-input': 'field', 'phone-input': 'field', dropdown: 'field', 'card-input': 'field', 'quantity-picker': 'qty', 'quick-add': 'quickAdd', 'content-card': 'contentCard', 'rx-card-lg': 'rxCard', modifiers: 'modifiers', 'item-row': 'itemRow', 'order-total': 'orderTotal', sheet: 'sheet', 'centered-modal': 'modal', snackbar: 'snackbar', 'tooltip-prompt': 'tooltip', toggle: 'toggle', 'tip-option': 'tips', 'segmented-control': 'segmented', 'bottom-nav': 'bottomNav', 'app-header': 'headerMain / headerSub', 'filter-chip': 'chip', skeleton: 'skelCard', push: 'push', icons: 'icon', 'floating-footer': 'floatingFooter', 'list-item': '(markup: .tl-list-item)', 'favorites-card': '(markup: .tl-faves)' }[c.id];
    return '// cheers.js · Cheers.' + fn + '\n// options shown: ' + JSON.stringify(args) + '\n// styles: cheers.css (.tl-*) · tokens: tokens.css (--tl-*)\n' + (($('#stage .sp-wrap') || {}).innerHTML || '').replace(/></g, '>\n<').slice(0, 1400);
  }
  function show(id) {
    var c = R.byId[id];
    $$('a', rail).forEach(function (a) { if (a.getAttribute('data-id') === (c ? c.id : '')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (!c) { detail.hidden = true; index.hidden = false; document.title = 'Components · Cheers · toast.design'; if (id && /^cat-/.test(id)) { var h = document.getElementById(id); if (h) h.scrollIntoView(); } return; }
    cur = c; state = {}; vals = {};
    (c.controls || []).forEach(function (ct) { vals[ct[0]] = ct[2][0]; });
    if (c.id === 'centered-modal' || c.id === 'sheet') vals = {};
    index.hidden = true; detail.hidden = false;
    document.title = c.name + ' · Components · Cheers · toast.design';
    var scenes = (c.scenes || []).map(function (s) { var f = R.FLOWS.filter(function (x) { return x.id === s; })[0]; return '<a class="link-site sm" href="in-practice.html?flow=' + s + '">' + esc(f.name) + '</a>'; }).join('');
    detail.innerHTML = '<p class="d-label"><a href="components.html#cat-' + c.category + '" class="crumb">' + esc(R.CATEGORY[c.category]) + '</a></p>' +
      '<div class="cd-head"><div><h1 class="d-h1" tabindex="-1" id="cd-title">' + esc(c.name) + '</h1><p class="d-lede">' + esc(c.purpose) + '</p></div>' +
      '<div class="cd-meta"><span class="chip-status" data-s="' + c.status + '">' + esc(R.STATUS[c.status]) + '</span><a class="link-site sm figma-link" href="' + R.figma(c.node) + '" target="_blank" rel="noopener">Open in Figma · ' + esc(c.node) + '<svg class="si" aria-hidden="true"><use href="#si-ext"/></svg><span class="vh"> (opens in a new tab)</span></a></div></div>' +
      (c.statusNote ? '<p class="callout"><b>Source status</b>' + esc(c.statusNote) + '</p>' : '') +
      '<div class="cd-grid"><div class="cd-stage-col"><div class="stage" id="stage" aria-label="Live example"></div><p class="sp-note d-small muted" id="sp-note" aria-live="polite">' + (c.impl === 'live' ? 'This is the live component. Try it.' : '') + '</p>' + controls(c) + '</div>' +
      '<div class="cd-guide"><h2 class="d-h3">Usage</h2><ul class="prose">' + (c.usage || []).map(function (u) { return '<li>' + esc(u) + '</li>'; }).join('') + '</ul>' +
      (scenes ? '<div class="cd-scenes"><h2 class="d-h3">See in practice</h2><p>' + scenes + '</p></div>' : '') +
      '<details class="disclosure"><summary>Specs</summary><div><table class="spec-table"><tbody>' + (c.specs || []).map(function (s) { return '<tr><td>' + esc(s[0]) + '</td><td>' + esc(s[1]) + '</td></tr>'; }).join('') +
      '<tr><td>Figma</td><td><a href="' + R.figma(c.node) + '" target="_blank" rel="noopener">' + esc(c.node) + '</a>' + (c.usageNode ? ' · usage <a href="' + R.figma(c.usageNode) + '" target="_blank" rel="noopener">' + esc(c.usageNode) + '</a>' : '') + '</td></tr><tr><td>Verified</td><td>' + esc(R.VERIFIED) + ' · ' + (c.impl === 'live' ? 'live in cheers.js' : 'Figma reference only') + '</td></tr></tbody></table></div></details>' +
      ((c.notes || []).length ? '<details class="disclosure"><summary>Source notes</summary><div><ul class="prose">' + c.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul></div></details>' : '') +
      '<details class="disclosure"><summary>Code</summary><div><pre class="code-block" id="code"></pre></div></details></div></div>';
    render();
    $$('[data-ctl]', detail).forEach(function (inp) { inp.addEventListener('change', function () { vals[inp.name] = inp.value; render(true); }); });
  }
  function controls(c) {
    if (!c.controls || !c.controls.length) return '';
    return '<div class="controls" role="group" aria-label="Variants and states">' + c.controls.map(function (ct) {
      return '<fieldset class="ctl"><legend>' + esc(ct[1]) + '</legend><div class="seg">' + ct[2].map(function (o, i) { return '<label><input type="radio" data-ctl name="' + ct[0] + '" value="' + esc(o) + '"' + (i === 0 ? ' checked' : '') + '><span>' + esc(cap(o)) + '</span></label>'; }).join('') + '</div></fieldset>';
    }).join('') + '</div>';
  }
  function cap(s) { return ({ one: 'One string', two: 'Two strings', on: 'On', off: 'Off', yes: 'Yes', no: 'No' })[s] || s.charAt(0).toUpperCase() + s.slice(1); }

  function route() {
    var id = decodeURIComponent(location.hash.slice(1));
    show(id);
    if (R.byId[id]) { var h = $('#cd-title'); if (h && document.activeElement !== h && route.n++) h.focus({ preventScroll: true }); scrollTo(0, 0); }
  }
  route.n = 0;
  addEventListener('hashchange', route);
  route();
})();
