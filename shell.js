/* toast.design shell: mobile menu, local search and small shared helpers.
   Search reads the component registry (registry.js) plus the Foundations and In practice entries below.
   Plain script; exposes window.Site. */
(function () {
  'use strict';
  var R = window.CHEERS_REG;
  var $ = function (s, el) { return (el || document).querySelector(s); };

  /* ---------- Mobile menu ---------- */
  var menuBtn = $('.menu-btn'), menu = $('#site-menu');
  if (menuBtn && menu) {
    var close = function (focus) { menu.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); if (focus) menuBtn.focus(); };
    menuBtn.addEventListener('click', function () {
      var open = menu.hidden; menu.hidden = !open; menuBtn.setAttribute('aria-expanded', String(open));
      if (open) { var a = menu.querySelector('a'); if (a) a.focus(); }
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) close(true); });
    document.addEventListener('click', function (e) { if (!menu.hidden && !menu.contains(e.target) && !menuBtn.contains(e.target)) close(false); });
    addEventListener('resize', function () { if (innerWidth > 860 && !menu.hidden) close(false); });
  }

  /* ---------- Search index ---------- */
  function norm(s) { return String(s || '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9%]+/g, ' ').trim(); }
  var INDEX = [];
  if (R) {
    R.COMPONENTS.forEach(function (c) {
      INDEX.push({ kind: 'Component', name: c.name, desc: c.purpose, href: 'components.html#' + c.id, aliases: c.aliases || [], cat: R.CATEGORY[c.category], text: (c.usage || []).join(' ') + ' ' + (c.variantsText || '') });
    });
    R.FOUNDATIONS.forEach(function (f) { INDEX.push({ kind: 'Foundation', name: f.name, desc: f.desc, href: 'foundations.html#' + f.id, aliases: f.aliases || [], cat: 'Foundations', text: f.text || '' }); });
    R.FLOWS.forEach(function (f) { INDEX.push({ kind: 'In practice', name: f.name, desc: f.desc, href: 'in-practice.html?flow=' + f.id, aliases: f.aliases || [], cat: 'In practice', text: (f.components || []).join(' ') }); });
  }
  INDEX.forEach(function (e) { e._n = norm(e.name); e._a = e.aliases.map(norm); e._c = norm(e.cat); e._t = norm(e.desc + ' ' + e.text); });

  // Ranking: name prefix > name word > alias > category > description/guidance
  function search(q) {
    q = norm(q); if (!q) return [];
    var words = q.split(' ');
    var res = [];
    INDEX.forEach(function (e) {
      var s = 0, via = null;
      if (e._n === q) s = 100; else if (e._n.indexOf(q) === 0) s = 80; else if ((' ' + e._n).indexOf(' ' + q) >= 0) s = 70;
      if (s < 80) e._a.forEach(function (a) { var v = a === q ? 75 : a.indexOf(q) === 0 ? 55 : (' ' + a).indexOf(' ' + q) >= 0 ? 50 : 0; if (v > s) { s = v; via = e.aliases[e._a.indexOf(a)]; } });
      if (s < 40 && e._c.indexOf(q) === 0) s = 40;
      if (!s && words.every(function (w) { return (e._n + ' ' + e._a.join(' ') + ' ' + e._c + ' ' + e._t).indexOf(w) >= 0; })) s = 20;
      if (s) res.push({ e: e, s: s, via: s < 70 ? via : null });
    });
    return res.sort(function (a, b) { return b.s - a.s || a.e.name.localeCompare(b.e.name); }).slice(0, 12);
  }

  /* ---------- Search dialog (combobox + listbox) ---------- */
  var dlg = $('#search-dialog'), input = $('#search-input'), list = $('#search-results'), opener = null, active = -1, items = [];
  function render(q) {
    var res = search(q); items = res; active = res.length ? 0 : -1;
    list.innerHTML = '';
    if (!q.trim()) {
      list.innerHTML = '<li class="sd-empty" role="presentation"><span class="muted">Try “button”, “stepper”, “toast”, “radio” or “sheet”.</span></li>';
      input.removeAttribute('aria-activedescendant'); input.setAttribute('aria-expanded', 'false'); return;
    }
    if (!res.length) {
      var li = document.createElement('li'); li.className = 'sd-empty'; li.setAttribute('role', 'presentation');
      li.innerHTML = '<b></b><span class="muted">Search covers component names, common aliases, categories and guidance. Browse <a href="components.html">all components</a> or <a href="foundations.html">foundations</a>.</span>';
      li.firstChild.textContent = 'No results for “' + q.trim() + '”';
      list.appendChild(li); input.removeAttribute('aria-activedescendant'); input.setAttribute('aria-expanded', 'false');
      announce('No results'); return;
    }
    res.forEach(function (r, i) {
      var li = document.createElement('li'); li.id = 'sr-' + i; li.setAttribute('role', 'option'); li.className = 'sd-item';
      li.setAttribute('aria-selected', i === active ? 'true' : 'false');
      li.innerHTML = '<span class="sd-name"></span><span class="sd-kind"></span><span class="sd-desc"></span>' + (r.via ? '<span class="sd-match"></span>' : '');
      li.children[0].textContent = r.e.name; li.children[1].textContent = r.e.kind; li.children[2].textContent = r.e.desc;
      if (r.via) li.children[3].textContent = 'Also called “' + r.via + '”';
      li.addEventListener('click', function () { go(i); });
      li.addEventListener('mousemove', function () { if (active !== i) setActive(i); });
      list.appendChild(li);
    });
    input.setAttribute('aria-expanded', 'true'); input.setAttribute('aria-activedescendant', 'sr-0');
    announce(res.length + (res.length === 1 ? ' result' : ' results'));
  }
  var liveTimer = 0;
  function announce(t) { var s = $('#search-status'); if (!s) return; clearTimeout(liveTimer); liveTimer = setTimeout(function () { s.textContent = t; }, 400); }
  function setActive(i) {
    active = i;
    Array.prototype.forEach.call(list.querySelectorAll('[role=option]'), function (li, k) { li.setAttribute('aria-selected', k === i ? 'true' : 'false'); if (k === i) li.scrollIntoView({ block: 'nearest' }); });
    input.setAttribute('aria-activedescendant', 'sr-' + i);
  }
  function go(i) {
    var r = items[i]; if (!r) return;
    var href = r.e.href, here = location.pathname.split('/').pop() || 'index.html';
    dlg.close();
    if (href.split('#')[0] === here && href.indexOf('#') > 0) { location.hash = href.split('#')[1]; return; }
    location.href = href;
  }
  function openSearch() {
    if (!dlg) return;
    opener = document.activeElement;
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    input.value = ''; render(''); input.focus();
  }
  if (dlg) {
    Array.prototype.forEach.call(document.querySelectorAll('[data-search-open]'), function (b) { b.addEventListener('click', openSearch); });
    input.addEventListener('input', function () { render(input.value); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' && items.length) { e.preventDefault(); setActive((active + 1) % items.length); }
      else if (e.key === 'ArrowUp' && items.length) { e.preventDefault(); setActive((active - 1 + items.length) % items.length); }
      else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); go(active); }
    });
    dlg.addEventListener('close', function () { if (opener && opener.focus) opener.focus(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    document.addEventListener('keydown', function (e) {
      var t = e.target, typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) { if (!dlg.open) { e.preventDefault(); openSearch(); } }
    });
    // ?q= opens search prefilled (useful for sharing a search)
    var q0 = new URLSearchParams(location.search).get('q');
    if (q0 && location.pathname.indexOf('in-practice') < 0) { openSearch(); input.value = q0; render(q0); }
  }

  /* Input modality: the TL tab-focus ring on text fields is for keyboard focus only (Figma: "web-only") */
  document.addEventListener('keydown', function (e) { if (e.key === 'Tab') document.documentElement.classList.add('kbd'); }, true);
  document.addEventListener('pointerdown', function () { document.documentElement.classList.remove('kbd'); }, true);
  if (new URLSearchParams(location.search).get('from') === 'retired' && location.pathname.indexOf('in-practice') < 0) setTimeout(function () { flash('That page was retired. This is the closest current page.'); }, 300);

  /* ---------- Shared helpers ---------- */
  var msgTimer = 0;
  function flash(text) {
    var m = $('.toast-msg'); if (!m) { m = document.createElement('div'); m.className = 'toast-msg'; m.setAttribute('role', 'status'); document.body.appendChild(m); }
    m.textContent = text; m.hidden = false; clearTimeout(msgTimer); msgTimer = setTimeout(function () { m.hidden = true; }, 1800);
  }
  function copy(text, label) {
    var done = function () { flash('Copied ' + (label || text)); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, function () { fallback(); });
    else fallback();
    function fallback() { var t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (e) { flash('Copy not available'); } t.remove(); }
  }
  window.Site = { search: search, openSearch: openSearch, flash: flash, copy: copy, INDEX: INDEX };
})();
