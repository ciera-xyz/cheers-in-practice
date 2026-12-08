/* Foundations: color roles in context, type styles with editable samples, spacing and shape, elevation,
   icons, gradients and imagery. Every value comes from tokens-data.js (generated from tokens.json, which
   keeps each Figma variable and style ID). Copy gives the CSS custom property and its value. */
(function () {
  'use strict';
  var T = window.CHEERS_TOKENS, C = window.Cheers, D = window.CHEERS_DATA, R = window.CHEERS_REG, Site = window.Site || {};
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var esc = C.esc;
  if (!T) return;
  var col = {}; T.collections.forEach(function (c) { col[c.name] = c; });
  var root = getComputedStyle(document.documentElement);
  var resolved = function (css) { return root.getPropertyValue(css).trim(); };

  /* ---------- Color ---------- */
  var GROUPS = [['text', 'Text'], ['bg', 'Background'], ['surface', 'Surface'], ['border', 'Border'], ['icon', 'Icon'], ['brand', 'Brand'], ['status', 'Status']];
  var roles = col['TL / Color'].variables;
  $('#color-roles').innerHTML = GROUPS.map(function (g) {
    var vs = roles.filter(function (v) { return v.name.indexOf(g[0] + '/') === 0; });
    return '<h3 class="f-group-title">' + g[1] + ' · ' + vs.length + '</h3><div class="f-swatches">' + vs.map(function (v) {
      return '<button type="button" class="sw" data-copy="' + esc(v.css) + '" data-val="' + esc(v.value) + '" title="Copy ' + esc(v.css) + '"><span class="chip" style="background:var(' + v.css + ')' + (/FFFFFF|F7F7F7|FBFBFB/i.test(v.value) ? ';box-shadow:inset 0 -1px 0 var(--tl-border-default)' : '') + '"></span><span class="t"><span class="n">' + esc(v.name.split('/')[1]) + '</span><span class="v">' + esc(v.css) + '</span><span class="v">' + esc(v.value) + (v.alias ? ' · ' + esc(v.alias) : '') + '</span></span></button>';
    }).join('') + '</div>';
  }).join('') + '<details class="disclosure" style="margin-top:24px"><summary>Primitives (' + col['TL / Primitives'].variables.length + ') · for reference only</summary><div><p class="d-small muted" style="margin-bottom:12px">Components use the semantic roles above, never primitives directly.</p><div class="f-swatches">' + col['TL / Primitives'].variables.map(function (v) {
    return '<button type="button" class="sw" data-copy="' + esc(v.css) + '" data-val="' + esc(v.value) + '"><span class="chip" style="background:' + esc(v.value) + '"></span><span class="t"><span class="n">' + esc(v.name) + '</span><span class="v">' + esc(v.value) + '</span></span></button>';
  }).join('') + '</div></div></details>';

  // Roles in context: a small working checkout fragment (shared fixture math); picking a role outlines what uses it
  var ctx = $('#color-demo');
  var frag = { mode: 'delivery', qty: 1 }, currentRole = null;
  function renderFrag(focusSel) {
    var line = { key: 'f1', item: 'og-ramen', qty: frag.qty, choices: { noodles: ['regular'], addons: ['vegan-egg'] } };
    var t = D.totals([line], { mode: frag.mode, tip: frag.mode === 'pickup' ? null : 20 });
    ctx.innerHTML = '<div class="mini-screen tl-app" style="height:auto;padding:0 16px 16px">' + C.headerSub({ title: 'Checkout' }) + C.segmented({ label: 'Fulfillment', name: 'fseg', value: frag.mode, options: [['delivery', 'Delivery'], ['pickup', 'Pickup']] }) +
      '<ul style="margin:8px 0">' + C.itemRow(line) + '</ul>' + (frag.mode === 'delivery' ? C.field({ kind: 'text', id: 'f-apt', label: 'Apartment, suite or gate', helper: 'Shared with your driver', error: 'Add an apartment or gate number' }) : '') +
      '<div style="margin-top:16px">' + C.orderTotal(t, { tipLabel: frag.mode === 'pickup' ? false : 'Tip (20%)' }) + '</div><div style="margin-top:16px">' + C.button({ label: 'Place order', price: C.money(t.total), action: 'frag-place' }) + '</div>' +
      '</div><p class="d-small muted" id="frag-note" role="status" style="margin-top:10px">' + esc(fragNote) + '</p>';
    if (focusSel) { var f = $(focusSel, ctx); if (f) f.focus(); }
    if (currentRole) flag(currentRole);
  }
  var fragNote = 'A working fragment: change the quantity or Delivery / Pickup and the totals follow.';
  renderFrag();
  ctx.addEventListener('change', function (e) { if (e.target.name === 'fseg') { frag.mode = e.target.value; renderFrag('input[name="fseg"][value="' + frag.mode + '"]'); say(frag.mode === 'pickup' ? 'Pickup: no delivery fee or tip.' : 'Delivery: fee and tip added.'); } });
  ctx.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || !ctx.contains(b)) return;
    var q = b.getAttribute('data-qty');
    if (q === '1') { frag.qty = Math.min(10, frag.qty + 1); renderFrag('[data-qty="1"]'); say('Quantity ' + frag.qty + '.'); }
    else if (q === '-1') { frag.qty = Math.max(1, frag.qty - 1); renderFrag(frag.qty === 1 ? '[data-qty="remove"]' : '[data-qty="-1"]'); say('Quantity ' + frag.qty + '.'); }
    else if (q === 'remove') say('This example keeps one item. Removing and Undo are in Review checkout.');
    else if (b.getAttribute('data-action') === 'frag-place') say('Placing the order is in In practice › Review checkout.');
    else if (b.getAttribute('data-action') === 'tax-info') say('Tax is 9.5% of the subtotal in this demo.');
  });
  function say(t) { fragNote = t; var n = $('#frag-note'); if (n) n.textContent = t; }
  var PICK = ['text/text-default', 'text/text-secondary', 'text/text-default-inverse', 'bg/bg-action', 'bg/bg-subtle', 'surface/surface-default', 'surface/surface-secondary', 'border/border-input', 'border/border-subtle', 'icon/icon-default', 'status/status-error'];
  var PROPS = { text: ['color'], bg: ['backgroundColor'], surface: ['backgroundColor'], border: ['boxShadow', 'borderTopColor'], icon: ['color'], status: ['color', 'boxShadow'] };
  $('#color-pick').innerHTML = PICK.map(function (n) { var v = roles.filter(function (x) { return x.name === n; })[0]; return '<button type="button" data-role="' + n + '" aria-pressed="false"><span class="dot" style="background:var(' + v.css + ')"></span>' + esc(n) + '</button>'; }).join('');
  $('#color-pick').addEventListener('click', function (e) {
    var b = e.target.closest('[data-role]'); if (!b) return;
    var on = b.getAttribute('aria-pressed') !== 'true';
    $$('[data-role]', this).forEach(function (x) { x.setAttribute('aria-pressed', 'false'); }); $$('.is-flagged', ctx).forEach(function (x) { x.classList.remove('is-flagged'); });
    if (!on) { currentRole = null; $('#color-count').textContent = ''; return; }
    b.setAttribute('aria-pressed', 'true'); currentRole = b.getAttribute('data-role'); flag(currentRole);
  });
  function flag(name) {
    $$('.is-flagged', ctx).forEach(function (x) { x.classList.remove('is-flagged'); });
    var v = roles.filter(function (x) { return x.name === name; })[0], group = name.split('/')[0];
    var probe = document.createElement('span'); probe.style.color = 'var(' + v.css + ')'; document.body.appendChild(probe); var rgb = getComputedStyle(probe).color; probe.remove();
    var hits = 0;
    $$('*', ctx).forEach(function (el) {
      var st = getComputedStyle(el), match = (PROPS[group] || ['color']).some(function (p) { var x = st[p] || ''; return x === rgb || (p === 'boxShadow' && x.indexOf(rgb) >= 0); });
      if (group === 'text' && match) match = Array.prototype.some.call(el.childNodes, function (n) { return n.nodeType === 3 && n.nodeValue.trim(); });
      if (group === 'icon' && match) match = el.classList.contains('tl-icon');
      if (match && !el.closest('.is-flagged')) { el.classList.add('is-flagged'); hits++; }
    });
    $('#color-count').textContent = hits + ' element' + (hits === 1 ? '' : 's') + ' resolve to ' + v.value + '. Other roles can share a value (for example text-default and bg-action are both #252525); components bind the role, not the hex.';
  }

  /* ---------- Typography ---------- */
  var sample = 'Ramen Hood · OG Ramen $14.00';
  function typeRows() {
    return T.textStyles.map(function (s) {
      return '<tr><th scope="row" style="font:var(--tl-type-subtext-semi);color:var(--tl-text-default);width:200px">' + esc(s.name.replace('TL/', '')) + '<br><button type="button" class="link-site sm" data-copy="var(--' + s.css + ')" style="min-height:28px;border:0;background:none;padding:0;cursor:pointer">Copy</button></th>' +
        '<td><span class="sample ' + s.css + '" contenteditable="plaintext-only" spellcheck="false" aria-label="Sample in ' + esc(s.name) + '">' + esc(sample) + '</span></td><td class="spec">' + s.size + '/' + s.lineHeight + ' · ' + s.weight + (s.decoration === 'UNDERLINE' ? ' · underline' : '') + (s.textCase === 'UPPER' ? ' · caps' : '') + (s.letterSpacing ? ' · ' + s.letterSpacing + 'px' : '') + '</td></tr>';
    }).join('');
  }
  $('#type-rows').innerHTML = typeRows();
  $('#type-sample').addEventListener('input', function () { var v = this.value || sample; $$('#type-rows .sample').forEach(function (el) { if (document.activeElement !== el) el.textContent = v; }); });
  $$('input[name="tscale"]').forEach(function (r) { r.addEventListener('change', function () { $('#type-table').style.zoom = r.value; $('#type-scale-note').textContent = r.value === '1' ? '' : 'Previewing at ' + Math.round(r.value * 100) + '% to check reflow. This is an accessibility check, not a theme.'; }); });

  /* ---------- Spacing & shape ---------- */
  var dim = col['TL / Dimension'].variables;
  var bar = function (vs, scale) { return vs.map(function (v) { return '<div class="scale-row"><span class="n">' + esc(v.name.split('/')[1]) + '</span><span class="bar" style="width:' + Math.min(400, v.value * (scale || 4)) + 'px"></span><span class="v">' + v.value + ' · <button type="button" class="link-site sm" data-copy="var(' + v.css + ')" style="min-height:0;border:0;background:none;padding:0;cursor:pointer">' + esc(v.css) + '</button></span></div>'; }).join(''); };
  $('#space-scale').innerHTML = bar(dim.filter(function (v) { return /^padding/.test(v.name); }));
  $('#radii').innerHTML = dim.filter(function (v) { return /^border radius/.test(v.name); }).map(function (v) { return '<button type="button" class="r sw" style="grid-template-rows:auto;border:0;padding:0;background:none" data-copy="var(' + v.css + ')"><span style="border-radius:' + Math.min(v.value, 36) + 'px"></span><span class="t" style="padding:0"><span class="n">' + esc(v.name.split('/')[1]) + ' · ' + v.value + '</span><span class="v">' + esc(v.css) + '</span></span></button>'; }).join('');
  $('#borders').innerHTML = bar(dim.filter(function (v) { return /^border width|^icon sizes/.test(v.name); }), 8);
  var sp = $('#space-demo');
  sp.innerHTML = '<div class="mini-screen tl-app" style="height:430px"><div class="mini-list" style="padding:0 16px 140px"><ul class="anno" data-anno="16 screen margin">' + C.itemRow(D.CART[0]) + C.itemRow(D.CART[1]) + '</ul><div class="anno" style="margin-top:16px" data-anno="Order Total · 24 sides">' + C.orderTotal(D.totals(D.CART, { tip: 20 }), { tipLabel: 'Tip (20%)' }) + '</div></div><div class="pin-bottom">' + C.floatingFooter(C.button({ label: 'Place order', price: '$53.50' })) + '</div></div>';
  $('#space-anno').addEventListener('change', function () { sp.classList.toggle('anno-on', this.checked); $('.pin-bottom', sp).classList.toggle('show-inset', this.checked); $('#space-note').textContent = this.checked ? 'Rows sit at the 16px screen margin (padding & spacing/medium). Order Total insets 24 (large). The floating footer insets its button 24 on every side.' : ''; });

  /* ---------- Elevation ---------- */
  var USE = { 'elevation-1': 'Hairline under flat headers and rows', 'elevation-2': 'Cards and raised surfaces', 'elevation-3': 'Floating actions, sheets and snackbars' };
  $('#elev').innerHTML = T.effectStyles.map(function (e) { var k = e.name.split('/').pop(); return '<button type="button" class="e sw" style="grid-template-rows:auto;box-shadow:var(' + e.css + ');border:0" data-copy="var(' + e.css + ')"><span><span style="display:block">' + esc(e.name.replace('TL/', '')) + '</span><span class="d-small muted" style="font-weight:400">' + esc(USE[k]) + '</span></span></button>'; }).join('');

  /* ---------- Icons ---------- */
  var names = Object.keys(window.CHEERS_ICONS).filter(function (n) { return !/^(checkbox|radio|spinner|ios-|input-|toast-|chevron-right-text|favorite-heart$|minus-large|plus-large|card-placeholder)/.test(n); });
  $('#icon-grid').innerHTML = names.map(function (n) { return '<li><button type="button" class="ig" data-copy="' + n + '">' + C.icon(n, 24) + '<span>' + esc(n) + '</span></button></li>'; }).join('');

  /* ---------- Gradients & imagery ---------- */
  var GU = { 'Local Orange': 'Marketing moments (Local)', Teal: 'Marketing moments', 'White-Gradient-FAB': 'Behind the floating button footer', AI: 'Marketing moments (AI)', Wallet: 'Marketing moments (Wallet)' };
  $('#grads').innerHTML = T.gradientStyles.map(function (g) { var k = g.name.split('/').pop(); return '<button type="button" class="g sw" style="grid-template-rows:96px auto" data-copy="var(' + g.css + ')"><span style="background:var(' + g.css + ')' + (k === 'White-Gradient-FAB' ? ',#252525' : '') + '"></span><span class="t"><span class="n">' + esc(k) + '</span><span class="v">' + esc(GU[k] || '') + '</span><span class="v">' + esc(g.css) + '</span></span></button>'; }).join('');

  /* Copy: the stable token name with its value */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-copy]'); if (!b || !Site.copy) return;
    var name = b.getAttribute('data-copy'), css = /^var\(/.test(name) ? name.slice(4, -1) : name;
    var val = b.getAttribute('data-val') || (css.indexOf('--') === 0 ? resolved(css) : '');
    Site.copy(/^--|^var/.test(name) ? 'var(' + css + ')' + (val ? ' /* ' + val + ' */' : '') : name, (css.indexOf('--') === 0 ? css : name));
  });
})();
