/* Cheers components in code: one implementation, used by the orbit specimens (index.html), the component
   pages (components.html), the Foundations examples and the In practice flows (in-practice.html).
   Renderers return HTML strings built from escaped data; behaviour is attached by the page scripts with
   event delegation, so a re-render never needs a second library. Styles: cheers.css. Icons: icons.js.
   Each renderer marks its root with data-cx="<registry id>" so the inspector and guidance can find it.
   Plain script: exposes window.Cheers. */
(function (root) {
  'use strict';
  var ICONS = root.CHEERS_ICONS || {};
  var D = root.CHEERS_DATA;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function attrs(o) { var s = ''; for (var k in o) if (o[k] != null && o[k] !== false) s += ' ' + k + (o[k] === true ? '' : '="' + esc(o[k]) + '"'); return s; }
  var money = D ? D.money : function (c) { return '$' + (c / 100).toFixed(2); };

  /* Icon: the exported source SVG. Glyph-only exports keep their native size inside the icon box
     (scaled by box/24, the box the glyphs were drawn for); full 24-box exports fill the box. */
  function icon(name, box, opts) {
    opts = opts || {}; box = box || 24;
    var ic = ICONS[name]; if (!ic) return '';
    var vb = ic[0].split(' ').map(Number), k = opts.scale || box / 24;
    var w = vb[2] * k, h = vb[3] * k;
    return '<span class="tl-icon' + (opts.cls ? ' ' + opts.cls : '') + '" style="width:' + box + 'px;height:' + box + 'px" aria-hidden="true"><svg viewBox="' + ic[0] + '" width="' + +w.toFixed(2) + '" height="' + +h.toFixed(2) + '" fill="none" focusable="false">' + ic[1] + '</svg></span>';
  }
  function spinner(size) {
    var ic = ICONS.spinner;
    return '<span class="tl-spinner' + (size === 16 ? ' tl-spinner--16' : '') + '" aria-hidden="true"><svg viewBox="' + ic[0] + '" fill="none" focusable="false">' + ic[1] + '</svg></span>';
  }

  /* Button CTA (578:1159). type: primary|secondary|tertiary · size: large|medium|small ·
     state: default|pressed|loading|disabled · content: one|two (label + price) */
  function button(o) {
    o = o || {};
    var type = o.type || 'primary', size = o.size || 'large', state = o.state || 'default', two = o.content === 'two' || o.price != null;
    var cls = ['tl-btn']; if (type !== 'primary') cls.push('tl-btn--' + type); if (size !== 'large') cls.push('tl-btn--' + size);
    if (size !== 'small' && o.fill !== false) cls.push('tl-btn--fill'); if (two) cls.push('tl-btn--two'); if (state === 'loading') cls.push('tl-btn--loading');
    if (o.cls) cls.push(o.cls);
    var isz = size === 'small' ? 16 : 24;
    var lead = o.leftIcon ? icon(o.leftIcon, isz) : '', trail = o.rightIcon ? icon(o.rightIcon, isz) : '';
    var label = '<span class="tl-btn-label">' + lead + '<span class="tl-btn-text">' + esc(o.label || 'Button Action') + '</span></span>';
    var inner = two ? label + (size === 'small' ? '<span class="tl-btn-sep" aria-hidden="true">·</span>' : '') + '<span class="tl-btn-price">' + esc(o.price == null ? '$$.$$' : o.price) + '</span>' : label + trail;
    if (state === 'loading') inner += spinner(isz);
    var a = { type: o.submit ? 'submit' : 'button', class: cls.join(' '), 'data-cx': 'button-cta', 'data-action': o.action, 'data-state': state === 'pressed' ? 'pressed' : null,
      'aria-disabled': state === 'disabled' || state === 'loading' ? 'true' : null, 'aria-busy': state === 'loading' ? 'true' : null,
      'aria-describedby': o.describedby, 'aria-label': o.ariaLabel, id: o.id, tabindex: o.inert ? '-1' : null };
    return '<button' + attrs(a) + '>' + inner + '</button>';
  }
  /* Loading keeps the starting width and blocks repeat activation (usage 698:38843) */
  function setLoading(btn, on, busyLabel) {
    if (!btn) return;
    if (on) {
      btn.style.minWidth = btn.offsetWidth + 'px';
      btn.classList.add('tl-btn--loading'); btn.setAttribute('aria-disabled', 'true'); btn.setAttribute('aria-busy', 'true');
      if (!btn.querySelector('.tl-spinner')) btn.insertAdjacentHTML('beforeend', spinner(btn.classList.contains('tl-btn--small') ? 16 : 24));
      if (busyLabel) { btn.setAttribute('data-label', btn.getAttribute('aria-label') || ''); btn.setAttribute('aria-label', busyLabel); }
    } else {
      btn.classList.remove('tl-btn--loading'); btn.removeAttribute('aria-busy'); btn.removeAttribute('aria-disabled'); btn.style.minWidth = '';
      var s = btn.querySelector('.tl-spinner'); if (s) s.remove();
      if (btn.hasAttribute('data-label')) { var l = btn.getAttribute('data-label'); if (l) btn.setAttribute('aria-label', l); else btn.removeAttribute('aria-label'); btn.removeAttribute('data-label'); }
    }
  }
  function textCta(o) {
    o = o || {};
    var cls = 'tl-text-cta' + (o.type === 'tertiary' ? ' tl-text-cta--tertiary' : '') + (o.dark ? ' tl-text-cta--dark' : '');
    var chev = o.type === 'secondary' || o.type === 'tertiary' ? icon('chevron-right-text-cta', o.type === 'tertiary' ? 12 : 16) : '';
    return '<button' + attrs({ type: 'button', class: cls, 'data-cx': 'text-cta', 'data-action': o.action, 'aria-disabled': o.disabled ? 'true' : null, 'data-state': o.pressed ? 'pressed' : null, tabindex: o.inert ? '-1' : null }) + '>' + esc(o.label || 'Button Action') + chev + '</button>';
  }
  function floatingFooter(inner, o) { return '<div class="tl-ffooter' + (o && o.cls ? ' ' + o.cls : '') + '" data-cx="floating-footer">' + inner + '</div>'; }

  /* Checkbox (587:54) · Radio (587:133): full-row choices. o: {type, name, value, label, meta, sub, checked, disabled, soldOut} */
  function choice(o) {
    var radio = o.type === 'radio', dis = o.disabled || o.soldOut;
    var glyph = radio ? icon('radio-unselected', 24, { cls: 'off' }) + icon('radio-selected', 24, { cls: 'on' }) : icon('checkbox-unselected', 24, { cls: 'off' }) + icon('checkbox-selected', 24, { cls: 'on' });
    var meta = o.soldOut ? 'Sold out' : o.meta;
    return '<label class="tl-choice tl-choice--' + (radio ? 'radio' : 'checkbox') + (dis ? ' is-disabled' : '') + '" data-cx="' + (radio ? 'radio' : 'checkbox') + '">' +
      '<input' + attrs({ type: radio ? 'radio' : 'checkbox', name: o.name, value: o.value, checked: !!o.checked, disabled: !!dis, tabindex: o.inert ? '-1' : null, 'aria-describedby': o.describedby }) + '>' +
      '<span class="tl-glyph">' + glyph + '</span><span class="tl-choice-label">' + esc(o.label) + (o.sub ? '<span class="tl-choice-sub">' + esc(o.sub) + '</span>' : '') + '</span>' +
      (meta ? '<span class="tl-choice-meta">' + esc(meta) + '</span>' : '') + '</label>';
  }
  function toggle(o) {
    return '<label class="tl-choice tl-choice--toggle" data-cx="toggle"><span class="tl-choice-label">' + esc(o.label) + (o.sub ? '<span class="tl-choice-sub">' + esc(o.sub) + '</span>' : '') + '</span>' +
      '<span class="tl-toggle"><input' + attrs({ type: 'checkbox', role: 'switch', name: o.name, checked: !!o.checked, disabled: !!o.disabled, tabindex: o.inert ? '-1' : null }) + '><span class="track"></span><span class="knob"></span></span></label>';
  }
  /* Tip Option (629:270) row: a radio group. options: [{pct, amount}] or {custom:true} */
  function tips(o) {
    var s = '<fieldset class="tl-tips" data-cx="tip-option"><legend class="tl-vh">' + esc(o.legend || 'Tip') + '</legend>';
    o.options.forEach(function (t) {
      var v = t.custom ? 'custom' : String(t.pct);
      s += '<label class="tl-tip"><input' + attrs({ type: 'radio', name: o.name || 'tip', value: v, checked: String(o.value) === v, tabindex: o.inert ? '-1' : null }) + '>' +
        '<span class="tl-tip-pct">' + esc(t.custom ? 'Other' : t.pct === 0 ? 'None' : t.pct + '%') + '</span>' + (t.amount != null ? '<span class="tl-tip-amt">' + esc(money(t.amount)) + '</span>' : '') + '</label>';
    });
    return s + '</fieldset>';
  }

  /* Inputs (587:9036 text · 587:9574 phone · 587:9985 dropdown · 587:10486 card).
     o: {kind, id, label, value, placeholder, helper, error, required, disabled, multiline, inputmode, autocomplete, options} */
  function field(o) {
    var kind = o.kind || 'text', id = o.id || 'f-' + Math.random().toString(36).slice(2, 8), hid = id + '-help';
    var err = o.error, help = err || o.helper;
    var cls = 'tl-input' + (kind === 'select' ? ' tl-input--select' : '') + (o.multiline ? ' tl-input--multi' : '') + (err ? ' is-error' : '') + (o.disabled ? ' is-disabled' : '');
    var common = { id: id, name: o.name || id, disabled: !!o.disabled, 'aria-invalid': err ? 'true' : null, 'aria-describedby': help ? hid : null, required: !!o.required, tabindex: o.inert ? '-1' : null, 'aria-required': o.required ? 'true' : null };
    var control;
    if (kind === 'select') {
      control = '<select' + attrs(common) + ' class="' + (o.value ? '' : 'is-placeholder') + '"><option value="">' + esc(o.placeholder || 'Select one') + '</option>' +
        (o.options || []).map(function (op) { return '<option' + attrs({ value: op[0], selected: op[0] === o.value }) + '>' + esc(op[1]) + '</option>'; }).join('') + '</select>';
    } else if (o.multiline) {
      control = '<textarea' + attrs(Object.assign(common, { rows: 3, placeholder: o.placeholder, autocomplete: o.autocomplete || 'off', maxlength: o.maxlength })) + '>' + esc(o.value || '') + '</textarea>';
    } else {
      control = '<input' + attrs(Object.assign(common, { type: kind === 'phone' ? 'tel' : 'text', value: o.value || '', placeholder: o.placeholder, inputmode: o.inputmode || (kind === 'phone' ? 'tel' : kind === 'card' ? 'numeric' : null), autocomplete: o.autocomplete || (kind === 'phone' ? 'tel-national' : kind === 'card' ? 'cc-number' : 'off'), maxlength: o.maxlength })) + '>';
    }
    // Text Input: label above the field. Phone / Dropdown / Card: label inside the field (as in the source sets).
    var inside = kind !== 'text';
    var lab = '<label for="' + id + '" class="' + (inside ? 'tl-input-inlabel' : 'tl-field-label') + '">' + esc(o.label) + (o.required ? ' <span class="req" aria-hidden="true">*</span>' : '') + '</label>';
    var before = kind === 'phone' ? '<span class="tl-input-prefix" aria-hidden="true">+1' + icon('arrow-drop-down', 24) + '</span>' : kind === 'card' ? icon('card-placeholder', 40, { cls: 'tl-card-glyph' }) : '';
    var after = (err ? icon('warning-outline', 24, { cls: 'tl-err-icon' }) : '') + (kind === 'select' ? icon('arrow-drop-down', 24, { cls: 'tl-chev' }) : '') + (o.validated && !err ? icon('check-validated', 24) : '');
    var box = '<div class="' + cls + '">' + before + '<div class="tl-input-body">' + (inside ? lab : '') + control + '</div>' + after + '</div>';
    return '<div class="tl-field" data-cx="' + ({ text: 'text-input', phone: 'phone-input', select: 'dropdown', card: 'card-input' }[kind]) + '">' + (inside ? '' : lab) + box +
      '<p class="tl-helper' + (err ? ' is-error' : '') + '" id="' + hid + '"' + (help ? '' : ' hidden') + (err ? ' role="alert"' : '') + '>' + esc(help || '') + '</p></div>';
  }

  /* Quantity Picker (587:966). o: {value, min, max, size, label, removeAtMin}. At min/max the button is disabled, not hidden. */
  function qty(o) {
    var v = o.value, atMin = v <= (o.min == null ? 1 : o.min), atMax = o.max != null && v >= o.max;
    var b = function (dir, dis, ic, lab) { return '<button' + attrs({ type: 'button', class: 'tl-qty-btn', 'data-qty': dir, 'aria-disabled': dis ? 'true' : null, 'aria-label': lab, tabindex: o.inert ? '-1' : null }) + '>' + icon(ic, o.size === 'small' ? 10 : 12, { scale: o.size === 'small' ? 0.7 : 1 }) + '</button>'; };
    var name = o.label || 'item';
    return '<div class="tl-qty' + (o.size === 'small' ? ' tl-qty--small' : '') + '" role="group" aria-label="Quantity, ' + esc(name) + '" data-cx="quantity-picker">' +
      b(-1, atMin, 'minus-large', 'Decrease quantity' + (atMin ? ' (minimum reached)' : '')) +
      '<span class="tl-qty-count" aria-live="polite" aria-atomic="true"><span class="tl-vh">Quantity </span>' + v + '</span>' +
      b(1, atMax, 'plus-large', 'Increase quantity' + (atMax ? ' (limit reached)' : '')) + '</div>';
  }
  /* Quick Add (587:919): at 1, delete replaces minus (decrement removes the item) */
  function quickAdd(o) {
    var one = o.value <= 1;
    return '<div class="tl-qadd' + (o.overlay ? ' tl-qadd--overlay' : '') + '" role="group" aria-label="Quantity, ' + esc(o.label || 'item') + '" data-cx="quick-add">' +
      '<button' + attrs({ type: 'button', 'data-qty': one ? 'remove' : -1, 'aria-label': one ? 'Remove ' + (o.label || 'item') : 'Decrease quantity', tabindex: o.inert ? '-1' : null }) + '>' + (one ? icon('trash-delete', 13, { scale: 13 / 19.5 }) : icon('minus-large', 10, { scale: 8 / 11.4 })) + '</button>' +
      '<span class="tl-qadd-count" aria-live="polite"><span class="tl-vh">Quantity </span>' + o.value + '</span>' +
      '<button' + attrs({ type: 'button', 'data-qty': 1, 'aria-label': 'Increase quantity', 'aria-disabled': o.max != null && o.value >= o.max ? 'true' : null, tabindex: o.inert ? '-1' : null }) + '>' + icon('plus-large', 12, { scale: 8 / 11.6 }) + '</button></div>';
  }

  /* Skeletons (595:5, 595:6, 595:11) */
  function skelLine(w, h) { return '<span class="tl-skel" style="width:' + w + ';height:' + h + 'px"></span>'; }
  function skelRow() { return '<div class="tl-skel-row" data-cx="skeleton"><span class="tl-skel tl-skel--circle"></span><span class="tl-skel-lines">' + skelLine('60%', 20) + skelLine('100%', 18) + '</span></div>'; }
  function skelCard(o) { o = o || {}; return '<div class="tl-skel-card" data-cx="skeleton" aria-hidden="true"><span class="tl-skel img" style="height:' + (o.h || 160) + 'px"></span><span class="lines">' + skelLine('62%', o.line1 || 20) + skelLine('80%', 18) + '</span></div>'; }

  /* App Header (663:9101) */
  function headerMain(o) {
    return '<header class="tl-header tl-header--main" data-cx="app-header"><div class="tl-hdr-address">' +
      '<button' + attrs({ type: 'button', class: 'tl-hdr-addr-btn', 'data-action': 'address', 'aria-label': 'Delivery address, ' + o.address + '. Change', tabindex: o.inert ? '-1' : null }) + '><span>' + esc(o.address) + '</span>' + icon('expand-more', 24, { scale: 1 }) + '</button>' +
      '<span class="tl-cash-pill" data-cx="app-header"><span class="tl-vh">Toast Cash balance </span>' + esc(money(o.cash)) + '</span></div>' +
      (o.filters ? '<div class="tl-filters" role="group" aria-label="Filters">' + o.filters.map(function (f) {
        return '<button' + attrs({ type: 'button', class: 'tl-pebble' + (f.icon ? ' has-icon' : '') + (f.menu ? ' has-chev' : ''), 'data-filter': f.id, 'aria-pressed': f.menu ? null : (f.on ? 'true' : 'false'), 'aria-haspopup': f.menu ? 'dialog' : null, tabindex: o.inert ? '-1' : null }) + '>' + (f.icon ? icon(f.icon, 20, { scale: 1 }) : '') + esc(f.label) + (f.menu ? icon('expand-more', 20, { scale: 1 }) : '') + '</button>';
      }).join('') + '</div>' : '') + '</header>';
  }
  function headerSub(o) {
    var photo = o.photo;
    var back = o.close ? circleBtn('close', o.close, photo, o.inert) : o.back ? circleBtn('arrow-left', o.back, photo, o.inert) : '<span></span>';
    return '<header class="tl-header tl-header--sub' + (photo ? ' tl-header--photo' : '') + '" data-cx="app-header">' + back +
      (photo ? '<span></span>' : '<h1 class="tl-hdr-title">' + esc(o.title || '') + '</h1>') + '<span class="end">' + (o.end || '') + '</span></header>';
  }
  function circleBtn(ic, label, photo, inert, action) {
    return '<button' + attrs({ type: 'button', class: 'tl-circle-btn' + (photo ? ' tl-circle-btn--photo' : ''), 'aria-label': label, 'data-action': action || (ic === 'close' ? 'close' : ic === 'arrow-left' ? 'back' : null), tabindex: inert ? '-1' : null }) + '>' + (ic === 'close' ? icon(ic, 24) : icon(ic, 20, { scale: 1 })) + '</button>';
  }
  function chip(o) {
    return '<button' + attrs({ type: 'button', class: 'tl-chip' + (o.icon ? ' has-icon' : ''), 'aria-pressed': o.on ? 'true' : 'false', 'data-cx': 'filter-chip', 'data-filter': o.id, tabindex: o.inert ? '-1' : null }) + (o.icon ? icon(o.icon, 16, { scale: 16 / 20 }) : '') + esc(o.label) + '</button>';
  }
  function segmented(o) {
    return '<div class="tl-segmented" role="radiogroup" aria-label="' + esc(o.label) + '" data-cx="segmented-control">' + o.options.map(function (op) {
      return '<label class="tl-seg"><input' + attrs({ type: 'radio', name: o.name, value: op[0], checked: op[0] === o.value, tabindex: o.inert ? '-1' : null }) + '>' + esc(op[1]) + '</label>';
    }).join('') + '</div>';
  }
  var TABS = [['home', 'Home', 'nav-home'], ['offers', 'Offers', 'nav-tag'], ['rewards', 'Rewards', 'nav-diamond'], ['wallet', 'Wallet', 'nav-dollar'], ['you', 'You', 'nav-toast-account']];
  function bottomNav(o) {
    o = o || {};
    return '<nav class="tl-bottomnav" aria-label="Toast Local" data-cx="bottom-nav"><div class="tl-nav-pill">' + TABS.map(function (t) {
      return '<a' + attrs({ href: '#', class: 'tl-nav-tab', 'data-tab': t[0], 'aria-current': t[0] === (o.active || 'home') ? 'page' : null, tabindex: o.inert ? '-1' : null }) + '>' + icon(t[2], 24, { scale: 1 }) + '<span>' + t[1] + '</span></a>';
    }).join('') + '</div><button' + attrs({ type: 'button', class: 'tl-nav-search', 'aria-label': 'Search', 'data-tab': 'search', tabindex: o.inert ? '-1' : null }) + '>' + icon('nav-search', 24, { scale: 1 }) + '</button></nav>';
  }


  /* Favorite heart: a toggle button (aria-pressed). Content Card: bare 24px white glyph in a 44pt target.
     Rx Card Lg: 36px white-80% chip with a dark glyph (48px target). Filled heart = selected. */
  function fav(o) {
    var chip = o.style === 'chip';
    return '<button' + attrs({ type: 'button', class: 'tl-fav', 'aria-pressed': o.on ? 'true' : 'false', 'aria-label': 'Favorite ' + o.name, 'data-fav': o.id, tabindex: o.inert ? '-1' : null }) + '>' +
      (chip ? '<span class="chip"></span>' : '') + icon('favorite-heart-outline', 24, { cls: 'off' }) + icon('favorite-heart-selected', 24, { cls: 'on' }) + '</button>';
  }
  function meta(r) {
    return '<span class="tl-meta"><span class="rating">' + icon('star-filled', 12, { scale: 12 / 12 * 1.0 }) + '<span class="tl-vh">Rated </span>' + r.rating.toFixed(1) + '</span><span class="dot" aria-hidden="true"></span>' + esc(r.distance) + '<span class="dot" aria-hidden="true"></span>' + esc(r.eta) + '</span>';
  }
  /* Content Card (623:1492): o = restaurant; opens with data-open */
  function contentCard(r, o) {
    o = o || {};
    return '<article class="tl-ccard" data-cx="content-card" aria-label="' + esc(r.name) + '"><div class="tl-ccard-media"><img src="' + esc(r.photo) + '" alt="' + esc(r.photoAlt || '') + '" width="236" height="180" loading="lazy" decoding="async">' +
      '<a' + attrs({ href: '#', class: 'tl-ccard-open', 'data-open': r.id, tabindex: o.inert ? '-1' : null }) + '><span class="tl-vh">Open ' + esc(r.name) + '</span></a>' +
      fav({ id: r.id, name: r.name, on: o.fav, inert: o.inert }) + '</div><div class="tl-ccard-body"><h3 class="tl-ccard-name">' + esc(r.name) + '</h3>' + meta(r) +
      (o.promo ? '<span class="tl-promo-flag">' + esc(o.promo) + '</span>' : '') + '</div></article>';
  }
  function moreCard(o) {
    return '<article class="tl-ccard tl-ccard--more" data-cx="content-card"><div class="tl-ccard-media"><span class="tl-thumbs" aria-hidden="true">' +
      o.photos.slice(0, 3).map(function (p, i) { return '<img src="' + esc(p) + '" alt="" width="72" height="72" style="left:' + [0, 22, 44][i] + 'px;top:' + [0, 24, 49][i] + 'px" loading="lazy">'; }).join('') +
      '</span><a' + attrs({ href: '#', class: 'tl-ccard-open', 'data-open': o.id || 'see-all', tabindex: o.inert ? '-1' : null }) + '><span class="tl-vh">' + esc(o.title) + '</span></a></div><div class="tl-ccard-body"><h3 class="tl-ccard-name">' + esc(o.title) + '</h3><span class="tl-ccard-sub">' + esc(o.sub) + '</span></div></article>';
  }
  /* Rx Card Lg (587:99789) */
  function rxCard(r, o) {
    o = o || {};
    return '<article class="tl-rxcard" data-cx="rx-card-lg" aria-label="' + esc(r.name) + '"><div class="tl-rxcard-main"><div class="tl-rxcard-media"><img src="' + esc(r.photo) + '" alt="' + esc(r.photoAlt || '') + '" width="326" height="160" loading="lazy" decoding="async">' +
      (o.unavailable ? '<span class="tl-rxcard-scrim">' + esc(o.unavailable) + '</span>' : '') +
      '<a' + attrs({ href: '#', class: 'tl-ccard-open', 'data-open': r.id, tabindex: o.inert ? '-1' : null }) + '><span class="tl-vh">Open ' + esc(r.name) + '</span></a>' + fav({ id: r.id, name: r.name, on: o.fav, style: 'chip', inert: o.inert }) + '</div>' +
      '<div class="tl-rxcard-text"><h3 class="tl-rxcard-name">' + esc(r.name) + '</h3><p class="tl-rxcard-ful">' + esc(r.distance) + ' <span class="b" aria-hidden="true">•</span> ' + esc(o.hours || 'Open until 9:00pm') + '</p>' +
      (o.promo ? '<p class="tl-rxcard-promo">' + icon('nav-tag', 16, { scale: 16 / 24 }) + esc(o.promo) + '</p>' : '') + '</div></div></article>';
  }
  /* Modifiers (587:4723): required radio group or optional checkbox group */
  function modifiers(g, chosen, o) {
    o = o || {};
    var multi = g.max > 1 || !g.required, sel = chosen || [];
    var instr = g.required ? (g.max === 1 ? 'Choose 1' : 'Choose up to ' + g.max) : 'Choose up to ' + g.max;
    var full = multi && sel.length >= g.max;
    return '<fieldset class="tl-mod-group' + (multi ? ' tl-mod-group--multi' : '') + '" data-cx="modifiers" data-group="' + esc(g.id) + '"' + (o.error ? ' aria-describedby="' + esc(g.id) + '-err"' : '') + '>' +
      '<div class="tl-mod-head"><legend class="tl-mod-title"><b>' + esc(g.name) + '</b> <span>' + instr + '</span></legend><span class="tl-mod-badge' + (g.required ? ' req' : '') + (o.error ? ' is-missing' : '') + '">' + (g.required ? 'Required' : 'Optional') + '</span></div>' +
      (o.error ? '<p class="tl-mod-error" id="' + esc(g.id) + '-err">' + icon('warning-outline', 16, { scale: 16 / 24 }) + esc(o.error) + '</p>' : '') +
      g.options.map(function (op) {
        var on = sel.indexOf(op.id) >= 0;
        return choice({ type: multi ? 'checkbox' : 'radio', name: g.id, value: op.id, label: op.name, meta: op.price ? '+ ' + money(op.price) : null, checked: on, soldOut: op.soldOut, disabled: !on && full, inert: o.inert });
      }).join('') + '</fieldset>';
  }
  /* Item-row, Style=cart (626:644): thumb, name, modifiers, price, inline stepper (delete at 1) */
  function itemRow(l, o) {
    o = o || {};
    var m = D.MENU[l.item], max = D.RULES.maxQty;
    var dec = l.qty <= 1 ? '<button' + attrs({ type: 'button', 'data-line': l.key, 'data-qty': 'remove', 'aria-label': 'Remove ' + m.name, tabindex: o.inert ? '-1' : null }) + '>' + icon('trash', 24) + '</button>' :
      '<button' + attrs({ type: 'button', 'data-line': l.key, 'data-qty': -1, 'aria-label': 'Decrease ' + m.name, tabindex: o.inert ? '-1' : null }) + '>' + icon('subtract-circle', 24) + '</button>';
    return '<li class="tl-item-row" data-cx="item-row" data-key="' + esc(l.key) + '"><span class="thumb">' + (m.photo ? '<img src="' + esc(m.photo) + '" alt="" width="78" height="78" loading="lazy">' : '') + '</span>' +
      '<div class="tl-item-meta"><h3 class="tl-item-name">' + esc(m.name) + '</h3><p class="tl-item-mods">' + esc(D.lineSummary(l)) + '</p><p class="tl-item-price">' + esc(money(D.lineTotal(l))) + '</p></div>' +
      '<div class="tl-row-qty" role="group" aria-label="Quantity, ' + esc(m.name) + '" data-cx="quick-add">' + dec + '<span class="count" aria-live="polite"><span class="tl-vh">Quantity </span>' + l.qty + '</span>' +
      '<button' + attrs({ type: 'button', 'data-line': l.key, 'data-qty': 1, 'aria-label': 'Increase ' + m.name + (l.qty >= max ? ' (limit reached)' : ''), 'aria-disabled': l.qty >= max ? 'true' : null, tabindex: o.inert ? '-1' : null }) + '>' + icon('add-circle', 24) + '</button></div></li>';
  }
  /* Order Total (587:3242) */
  function orderTotal(t, o) {
    o = o || {};
    var row = function (lbl, v, cls, extra) { return '<div class="tl-total-row' + (cls ? ' ' + cls : '') + '"><span class="lbl">' + esc(lbl) + (extra || '') + '</span><span>' + esc(money(v)) + '</span></div>'; };
    return '<div class="tl-total" data-cx="order-total"><div class="tl-total-rows">' + row('Subtotal', t.subtotal) +
      row('Tax', t.tax, '', '<button type="button" class="tl-info-btn" data-action="tax-info" aria-label="About tax"' + (o.inert ? ' tabindex="-1"' : '') + '>' + icon('info', 16) + '</button>') +
      (t.delivery ? row('Delivery fee', t.delivery) : '') + (o.tipLabel !== false ? row(o.tipLabel || 'Tip', t.tip) : '') +
      row('Total', t.total, 'is-total') + '</div></div>';
  }
  /* Overlays */
  function sheet(o) {
    return '<div class="tl-sheet" role="dialog" aria-modal="true" aria-labelledby="' + esc(o.id) + '-t" id="' + esc(o.id) + '" tabindex="-1" data-cx="sheet">' +
      '<div class="tl-sheet-head"><button type="button" class="tl-grabber-btn" data-action="sheet-close" aria-label="Close"><span class="tl-grabber"></span></button><div class="tl-sheet-controls">' + circleBtn('close', 'Close', false, false, 'sheet-close') + '</div></div>' +
      '<div class="tl-sheet-top"><h2 id="' + esc(o.id) + '-t">' + esc(o.title) + '</h2>' + (o.text ? '<p>' + esc(o.text) + '</p>' : '') + '</div>' +
      '<div class="tl-sheet-body">' + (o.body || '') + '</div>' + (o.foot ? '<div class="tl-sheet-foot">' + o.foot + '</div>' : '') + '</div>';
  }
  function modal(o) {
    return '<div class="tl-modal-wrap"><div class="tl-modal" role="alertdialog" aria-modal="true" aria-labelledby="' + esc(o.id) + '-t" aria-describedby="' + esc(o.id) + '-d" id="' + esc(o.id) + '" tabindex="-1" data-cx="centered-modal">' +
      '<h2 id="' + esc(o.id) + '-t">' + esc(o.title) + '</h2><p id="' + esc(o.id) + '-d">' + esc(o.text) + '</p><div class="tl-modal-ctas">' + o.ctas + '</div></div></div>';
  }
  function snackbar(o) {
    return '<div class="tl-snackbar' + (o.error ? ' tl-snackbar--error' : '') + '" data-cx="snackbar"' + (o.inert ? '' : ' role="' + (o.error ? 'alert' : 'status') + '"') + '>' + icon(o.error ? 'warning-outline' : 'check-validated', 24) +
      '<span class="msg">' + esc(o.text) + '</span>' + (o.action ? '<button type="button" data-action="' + esc(o.actionId || 'snack-action') + '"' + (o.inert ? ' tabindex="-1"' : '') + '>' + esc(o.action) + '</button>' : '') + '</div>';
  }
  function tooltip(o) {
    return '<div class="tl-tooltip' + (o.bottom ? ' tl-tooltip--bottom' : '') + '" data-cx="tooltip-prompt" role="note"><span class="tri" aria-hidden="true"></span><div class="body">' + icon('location-pin', 24) +
      '<span class="t"><b>' + esc(o.title) + '</b><span class="m">' + esc(o.text) + '</span></span>' + '<button type="button" class="tl-circle-btn" style="background:none;color:inherit;width:32px;height:32px" aria-label="Dismiss"' + (o.inert ? ' tabindex="-1"' : '') + ' data-action="tooltip-close">' + icon('close', 24) + '</button></div></div>';
  }
  function push(o) {
    return '<div class="tl-push" data-cx="push"><img src="' + esc(o.icon) + '" alt="" width="38" height="38"><div class="c"><p class="t">' + esc(o.title) + '<span>' + esc(o.time) + '</span></p><p class="m">' + esc(o.text) + '</p></div></div>';
  }

  root.Cheers = { esc: esc, attrs: attrs, money: money, icon: icon, spinner: spinner, button: button, setLoading: setLoading, textCta: textCta, floatingFooter: floatingFooter,
    choice: choice, toggle: toggle, tips: tips, field: field, qty: qty, quickAdd: quickAdd, skelLine: skelLine, skelRow: skelRow, skelCard: skelCard,
    fav: fav, meta: meta, contentCard: contentCard, moreCard: moreCard, rxCard: rxCard, modifiers: modifiers, itemRow: itemRow, orderTotal: orderTotal, sheet: sheet, modal: modal, snackbar: snackbar, tooltip: tooltip, push: push,
    headerMain: headerMain, headerSub: headerSub, circleBtn: circleBtn, chip: chip, segmented: segmented, bottomNav: bottomNav, TABS: TABS };
})(typeof window !== 'undefined' ? window : globalThis);
