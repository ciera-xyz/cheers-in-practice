/* Cheers Home: the orbit of live component cards (the signature interaction, kept from the previous site).
   Cards come from orbit-catalog.js (built from registry.js); specimens render with cheers.js.
   Cards, readout, prev/next order, grid and the browse list all come from one catalog (catalog.js).
   The orbit is a projection layer (aria-hidden); the readout, controls and browse list are the
   accessible paths. Cards are live, inert component specimens (tiles.js) laid out at their largest
   size and only scaled down, so text stays crisp.

   Motion is time-based and one state owns it at a time (motionState):
     idle       slow rotation
     dragging   the orbit follows the pointer directly
     settling   a short tween brings the selected card to the front
     coasting   a released drag decays (short, capped fling)
     resting    a recent selection, drag or keyboard move: rotation eases to a stop, then resumes after a quiet period
     paused     the Pause control or reduced motion
     static     grid view
   Hover only emphasizes; it never stops rotation or changes the selection. Opening is a native link with no delay.
   Layout fits each card's full projected bounds (any angle, hover and selection gain, shadow) inside the stage. */
(function () {
  'use strict';
  var root = document.documentElement;
  var eco = document.querySelector('.eco');
  var wrap = document.querySelector('.globe-wrap');
  var globe = document.querySelector('.globe');
  if (!eco || !wrap || !globe || !window.CHEERS || !window.CheersTiles) return;

  // One motion vocabulary. Durations are the brief's proposed ranges, tuned against recordings.
  var SPIN = 0.085;          // idle rotation, rad/s
  var SPIN_UP = 1.2;         // s, time constant for rotation to come back after a quiet period
  var SPIN_DOWN = 0.18;      // s, time constant for rotation to ease to a stop (about 0.5 s to rest)
  var IDLE_AFTER = 2400;     // ms of quiet after the last interaction before rotation resumes
  var HOLD_SELECTED = 5000;  // ms a deliberate selection stays at the front
  var HOVER_TAU = 0.05;      // s, hover emphasis settles in about 200 ms
  var HOVER_GAIN = 0.035;    // hover scale, +3.5%
  var SELECT_GAIN = 0.06;    // selected card, +6% once settled
  var SETTLE_MIN = 280, SETTLE_MAX = 420; // ms, selected-card settle
  var ENTER_MS = 420, ENTER_STAGGER = 140; // ms, entrance
  var FLING_MAX = 1.6, FLING_DECAY = 4.5;  // rad/s cap; decay rate per second
  var DRAG_SLOP = 6;         // px before a press becomes a drag
  var TARGET = { portrait: 158, landscape: 204, square: 174 }; // desktop display width at the equator, before depth

  var store = {
    get: function (k) { try { return localStorage.getItem('cheers.' + k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem('cheers.' + k, v); } catch (e) { /* storage unavailable */ } }
  };
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var reduced = !!(mq && mq.matches);
  var C = window.CHEERS, ITEMS = C.CATALOG, SIZE = window.CheersTiles.SIZE;
  var STATUS_LABEL = C.STATUS; // source status from registry.js

  /* ---------- Cards from the catalog ---------- */
  var allTiles = ITEMS.map(function (it, i) {
    var a = document.createElement('a');
    a.className = 'tile tile--' + it.shape;
    a.href = it.href; a.tabIndex = -1; a.draggable = false;
    if (it.external) { a.target = '_blank'; a.rel = 'noopener'; }
    a.setAttribute('data-id', it.id); a.setAttribute('data-i', String(i)); a.setAttribute('data-pri', String(it.pri));
    var sz = SIZE[it.shape]; a.style.width = sz[0] + 'px'; a.style.height = sz[1] + 'px';
    a._dw = sz[0]; a._dh = sz[1]; a._hov = 0; a._sel = 0;
    var media = document.createElement('div'); media.className = 'tile-media';
    var art = document.createElement('div');
    art.className = 'tile-art tl-app'; art.setAttribute('inert', ''); art.setAttribute('aria-hidden', 'true');
    art.innerHTML = window.CheersTiles.render(it);
    media.appendChild(art); a.appendChild(media);
    var cap = document.createElement('span'); cap.className = 'tile-cap';
    cap.innerHTML = '<span class="tile-name"></span><span class="tile-act"></span>';
    cap.firstChild.textContent = it.title; cap.lastChild.textContent = it.action;
    if (it.external) { var nt = document.createElement('span'); nt.className = 'vh'; nt.textContent = ' (opens in a new tab)'; cap.appendChild(nt); }
    a.appendChild(cap);
    a._art = art; a._media = media;
    globe.appendChild(a);
    return a;
  });
  var topicLinks = Array.prototype.slice.call(document.querySelectorAll('.topic[data-id]'));
  var $ = function (s) { return document.querySelector(s); };
  var readout = $('.readout'), roN = $('.ro-n'), roCount = $('.ro-count'), roCat = $('.ro-cat'), roStatus = $('.ro-status'), roT = $('.ro-t'), roD = $('.ro-d'), roOpen = $('.ro-open'), roLabel = $('.ro-label'), roFigma = $('.ro-figma');
  var status = $('.eco-status'), motionBtn = $('.motion-toggle'), viewBtn = $('.view-toggle');

  /* ---------- Layout ---------- */
  var view = store.get('view') === 'grid' ? 'grid' : 'globe';
  var tiles = [], pts = [], R = 280, D = 2200, W = 0, H = 0;
  function layout() {
    W = wrap.clientWidth; H = wrap.clientHeight;
    var mode = innerWidth >= 1024 ? 'd' : innerWidth >= 600 ? 't' : 'm';
    // The orbit curates by priority on smaller screens; the grid always shows the whole catalog
    var maxPri = view === 'grid' ? Infinity : mode === 'd' ? 3 : 2;
    tiles = allTiles.filter(function (t) { return Number(t.getAttribute('data-pri')) <= maxPri; });
    allTiles.forEach(function (t) { t.style.display = tiles.indexOf(t) >= 0 ? '' : 'none'; });
    wrap.setAttribute('data-view', view);
    var grid = view === 'grid';
    if (grid) globe.removeAttribute('aria-hidden'); else globe.setAttribute('aria-hidden', 'true');
    allTiles.forEach(function (t) {
      t.tabIndex = grid ? 0 : -1;
      if (grid) { t.style.transform = ''; t.style.opacity = ''; t.style.zIndex = ''; t.style.pointerEvents = ''; }
      else t._art.style.cssText = '';
    });
    if (grid) {
      // Fit each specimen inside a square frame without upscaling (contain, centered)
      tiles.forEach(function (t) {
        var box = t._media.clientWidth, m = Math.min(1, box / t._dw, box / t._dh);
        t._art.style.cssText = 'width:' + t._dw + 'px;height:' + t._dh + 'px;transform:translate(' + ((box - t._dw * m) / 2).toFixed(1) + 'px,' + ((box - t._dh * m) / 2).toFixed(1) + 'px) scale(' + m.toFixed(4) + ')';
        t._m = m;
      });
      return;
    }
    var sc0 = mode === 'd' ? 1 : mode === 't' ? 0.9 : 0.74;
    var R0 = Math.min(W * (mode === 'm' ? 0.36 : 0.4), H * (mode === 'm' ? 0.4 : 0.44), 300);
    D = mode === 'm' ? 1500 : 2200;
    // Fit the whole projected card, not just its centre: scale radius and card size together until every
    // card, at any yaw/pitch, enlarged by hover and selection, stays inside the stage with room for its shadow.
    var shapes = {}; tiles.forEach(function (t) { shapes[ITEMS[Number(t.getAttribute('data-i'))].shape] = 1; });
    var f = fitFactor(R0, sc0, Object.keys(shapes));
    R = R0 * f; var sc = sc0 * f;
    var n = tiles.length, ga = Math.PI * (3 - Math.sqrt(5)), sphere = [];
    for (var i = 0; i < n; i++) { var y = 1 - (i + 0.5) / n * 2, rr = Math.sqrt(1 - y * y), th = i * ga; sphere.push([Math.cos(th) * rr, y * 0.94, Math.sin(th) * rr]); }
    // Catalog order is priority order: the strongest cards take the equatorial band
    sphere.sort(function (a, b) { return Math.abs(a[1]) - Math.abs(b[1]); });
    pts = tiles.map(function (t, k) { return sphere[k]; });
    tiles.forEach(function (t) { var it = ITEMS[Number(t.getAttribute('data-i'))]; t._m = TARGET[it.shape] * sc / SIZE[it.shape][0]; });
  }
  // Largest projected half-extent (x and y) of any card for radius R and card scale sc, over every angle a
  // card can reach (pitch is clamped to ±0.9, so any point can rotate to the top, bottom or sides)
  var SHADOW_PAD = 26;
  function extent(Rr, sc, shapes) {
    var ex = 0, ey = 0;
    for (var a = 0; a <= Math.PI + 1e-6; a += Math.PI / 60) {
      var off = Math.sin(a), z = Math.cos(a), k = D / (D - z * Rr), depth = (z + 1) / 2;
      var boost = (0.6 + 0.4 * depth) * k * (1 + HOVER_GAIN + SELECT_GAIN * Math.max(0, z));
      shapes.forEach(function (sh) {
        var m = TARGET[sh] * sc / SIZE[sh][0], s = Math.min(1, boost * m);
        ex = Math.max(ex, Rr * off * k + SIZE[sh][0] * s / 2);
        ey = Math.max(ey, Rr * off * k + SIZE[sh][1] * s / 2);
      });
    }
    return [ex, ey];
  }
  function fitFactor(R0, sc0, shapes) {
    var fits = function (f) { var e = extent(R0 * f, sc0 * f, shapes); return e[0] <= W / 2 - SHADOW_PAD && e[1] <= H / 2 - SHADOW_PAD; };
    if (fits(1)) return 1;
    var lo = 0.4, hi = 1;
    for (var i = 0; i < 18; i++) { var mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; }
    return lo;
  }

  /* ---------- State ---------- */
  var yaw = 0, pitch = -0.12, spinV = 0, vYaw = 0, vPitch = 0, tween = null;
  var pointerIn = false, focusIn = false, hot = null, drag = null, suppressClick = false;
  var lastInteract = -1e9, holdUntil = 0, cur = 0, visible = !document.hidden, inView = true, enterStart = -1;
  var userMotion = store.get('motion'); // 'paused' | 'playing' | null (follow the device setting)
  function paused() { return userMotion ? userMotion === 'paused' : reduced; }
  function now() { return performance.now(); }
  function wrapAngle(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function clampPitch(p) { return Math.max(-0.9, Math.min(0.9, p)); }
  function idx(t) { return Number(t.getAttribute('data-i')); }

  function motionState(t) {
    if (view !== 'globe') return 'static';
    if (drag && drag.active) return 'dragging';
    if (tween) return 'settling';
    if (vYaw || vPitch) return 'coasting';
    if (paused()) return 'paused';
    // Passive hover never stops the orbit: only a drag, a selection, keyboard use or Pause do
    if (t < holdUntil || t - lastInteract < IDLE_AFTER) return 'resting';
    return 'idle';
  }

  function project(p) {
    var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    var x1 = p[0] * cy + p[2] * sy, z1 = -p[0] * sy + p[2] * cy;
    var y2 = p[1] * cp - z1 * sp, z2 = p[1] * sp + z1 * cp;
    var k = D / (D - z2 * R);
    return { x: x1 * R * k, y: y2 * R * k, z: z2, k: k };
  }

  /* ---------- Frame loop: runs only while something moves ---------- */
  var raf = 0, lastT = 0, wakeTimer = 0;
  function kick() { if (!raf && visible && inView) { lastT = 0; raf = requestAnimationFrame(frame); } }

  function frame(t) {
    raf = 0;
    if (!visible || !inView) { lastT = 0; return; } // hidden or offscreen: stop until kick() runs again
    var dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 0; lastT = t;
    var st = motionState(t), moving = false;
    if (st === 'settling') {
      var p = tween.dur ? Math.min(1, (t - tween.t0) / tween.dur) : 1, e = easeOut(p);
      yaw = tween.y0 + tween.dy * e; pitch = tween.p0 + tween.dp * e;
      if (p >= 1) tween = null;
      spinV = 0; moving = true;
    } else if (st === 'coasting') {
      yaw += vYaw * dt; pitch = clampPitch(pitch + vPitch * dt);
      var decay = Math.exp(-dt * FLING_DECAY); vYaw *= decay; vPitch *= decay;
      if (Math.abs(vYaw) < 0.02) vYaw = 0; if (Math.abs(vPitch) < 0.02) vPitch = 0;
      spinV = 0; moving = true;
    } else if (st !== 'dragging' && st !== 'static') {
      // Idle rotation eases toward its goal instead of switching on or off
      var goal = st === 'idle' ? SPIN : 0, tau = goal > spinV ? SPIN_UP : SPIN_DOWN;
      spinV += (goal - spinV) * (1 - Math.exp(-dt / tau));
      if (goal === 0 && spinV < 0.002) spinV = 0;
      if (reduced) { spinV = 0; goal = 0; }
      if (spinV) yaw += spinV * dt;
      if (spinV || goal) moving = true; // keep going while the speed is still easing toward its goal
    }
    var emph = stepEmphasis(dt);
    var entering = enterStart >= 0 && t - enterStart < ENTER_MS + ENTER_STAGGER;
    if (enterStart >= 0 && !entering) enterStart = -1;
    render(t, entering);
    if (moving || emph || entering || st === 'dragging') raf = requestAnimationFrame(frame);
    else scheduleWake(t);
  }
  /* While rotation waits out a quiet period, sleep on a timer instead of rendering every frame */
  function scheduleWake(t) {
    clearTimeout(wakeTimer);
    if (view !== 'globe' || paused() || drag) return;
    var at = Math.max(holdUntil, lastInteract + IDLE_AFTER);
    if (at > t) wakeTimer = setTimeout(kick, at - t + 16);
  }

  // Hover and selection emphasis are interpolated per card; returns true while any card is still easing
  function stepEmphasis(dt) {
    // A woken loop's first frame has dt = 0: no progress yet (not a jump); reduced motion snaps
    var busy = false, k = reduced ? 1 : 1 - Math.exp(-dt / HOVER_TAU), ks = reduced ? 1 : 1 - Math.exp(-dt / 0.09);
    for (var i = 0; i < tiles.length; i++) {
      var el = tiles[i], h = el === hot && !reduced ? 1 : 0, s = idx(el) === cur && !tween ? 1 : 0;
      el._hov += (h - el._hov) * k; el._sel += (s - el._sel) * ks;
      if (Math.abs(h - el._hov) < 0.004) el._hov = h; else busy = true;
      if (Math.abs(s - el._sel) < 0.004) el._sel = s; else busy = true;
    }
    return busy;
  }

  function render(t, entering) {
    if (view !== 'globe') return;
    var n = tiles.length;
    for (var i = 0; i < n; i++) {
      var el = tiles[i], q = project(pts[i]), depth = (q.z + 1) / 2, isCur = idx(el) === cur;
      var x = q.x, y = q.y, s = q.k * (0.6 + 0.4 * depth);
      // The selected card stays fully opaque whenever it faces the viewer; the rest fade with depth
      var op = q.z > 0 || (isCur && q.z > -0.2) ? 1 : Math.max(0.08, 0.1 + 0.9 * Math.pow(q.z + 1, 2));
      s *= 1 + HOVER_GAIN * el._hov + SELECT_GAIN * el._sel * Math.max(0, q.z);
      s *= el._m; // design size → display size; always ≤ 1 so text is never upscaled
      if (entering) {
        var e = easeOut(Math.max(0, Math.min(1, (t - enterStart - ENTER_STAGGER * i / n) / ENTER_MS)));
        x *= 0.9 + 0.1 * e; y *= 0.9 + 0.1 * e; s *= 0.94 + 0.06 * e; op *= e;
      }
      el.style.transform = 'translate(-50%,-50%) translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(' + Math.min(1, s).toFixed(4) + ')';
      el.style.opacity = op.toFixed(3);
      // Stacking follows depth only. No hover or selection boost, so nothing pops through its neighbors.
      el.style.zIndex = String(200 + Math.round(q.z * 100));
      el.style.pointerEvents = q.z > -0.1 ? 'auto' : 'none';
    }
  }

  /* ---------- Selection ---------- */
  function visibleIdx() { return tiles.map(idx).sort(function (a, b) { return a - b; }); }
  function setItem(i, announce) {
    var changed = i !== cur; cur = i;
    var it = ITEMS[cur], vis = visibleIdx(), pos = vis.indexOf(cur);
    roN.textContent = String((pos < 0 ? cur : pos) + 1).padStart(2, '0'); roCount.textContent = 'of ' + String(pos < 0 ? ITEMS.length : vis.length).padStart(2, '0');
    roCat.textContent = C.GROUP[it.group]; roStatus.textContent = STATUS_LABEL[it.status]; roStatus.setAttribute('data-status', it.status);
    roT.textContent = it.title; roD.textContent = it.d; roLabel.textContent = it.action;
    roOpen.setAttribute('href', it.href); roOpen.setAttribute('data-id', it.id);
    if (it.external) { roOpen.target = '_blank'; roOpen.rel = 'noopener'; roOpen.setAttribute('aria-label', it.action + ': ' + it.dest + ' (opens in a new tab)'); }
    else { roOpen.removeAttribute('target'); roOpen.removeAttribute('rel'); roOpen.setAttribute('aria-label', it.action + ': ' + it.dest); }
    // The secondary link always opens this card's exact Figma source; hidden when the card is the library itself
    roFigma.hidden = !!it.external || !it.figma;
    if (it.figma) { roFigma.href = C.figma(it.figma); roFigma.setAttribute('aria-label', 'Open ' + it.title + ' in Figma (opens in a new tab)'); }
    topicLinks.forEach(function (a) { if (a.getAttribute('data-id') === it.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    allTiles.forEach(function (t) { t.classList.toggle('is-current', idx(t) === cur); });
    if (changed && !reduced) { readout.classList.remove('is-swap'); void readout.offsetWidth; readout.classList.add('is-swap'); }
    try { sessionStorage.setItem('cheers.selected', it.id); } catch (e) { /* storage unavailable */ }
    if (announce && status) status.textContent = (pos + 1) + ' of ' + vis.length + ': ' + it.title + '. ' + it.action + '.';
    kick();
  }
  // A deliberate selection: update the readout, settle the card to the front, and hold it there
  function select(i, announce) {
    setItem(i, announce);
    holdUntil = now() + HOLD_SELECTED; lastInteract = now();
    vYaw = vPitch = 0; bringToFront(i);
    kick();
  }
  function bringToFront(i) {
    if (view !== 'globe') return;
    var k = tiles.indexOf(allTiles[i]); if (k < 0) return;
    var p = pts[k];
    var ty = Math.atan2(-p[0], p[2]), tp = Math.atan2(p[1], Math.sqrt(p[0] * p[0] + p[2] * p[2]));
    var dy = wrapAngle(ty - yaw), dp = Math.max(-0.4, Math.min(0.4, tp)) - pitch;
    var dur = reduced ? 0 : Math.round(Math.min(SETTLE_MAX, SETTLE_MIN + (Math.abs(dy) + Math.abs(dp)) / Math.PI * 240));
    if (!dur) { yaw += dy; pitch += dp; tween = null; spinV = 0; kick(); return; }
    tween = { t0: now(), dur: dur, y0: yaw, dy: dy, p0: pitch, dp: dp };
  }

  /* ---------- Pointer: presence, hover, drag, tap ---------- */
  // Presence is tracked for hover styling only. Keyboard focus moving inside the orbit gives a short,
  // bounded rest (IDLE_AFTER) each time, so the card being read holds still; it never pauses indefinitely.
  eco.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' || e.pointerType === 'pen') { pointerIn = true; kick(); } });
  eco.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' || e.pointerType === 'pen') { pointerIn = false; kick(); } });
  eco.addEventListener('focusin', function () { focusIn = true; if (root.classList.contains('kbd')) lastInteract = now(); kick(); });
  eco.addEventListener('focusout', function (e) { if (!e.relatedTarget || !eco.contains(e.relatedTarget)) { focusIn = false; kick(); } });

  allTiles.forEach(function (t) {
    t.addEventListener('pointerenter', function (e) { if (e.pointerType === 'touch' || (drag && drag.active) || view !== 'globe') return; hot = t; t.classList.add('is-hot'); kick(); });
    t.addEventListener('pointerleave', function () { t.classList.remove('is-hot'); if (hot === t) hot = null; kick(); });
  });

  wrap.addEventListener('pointerdown', function (e) {
    suppressClick = false;
    if (view !== 'globe' || (e.pointerType === 'mouse' && e.button !== 0)) return;
    drag = { id: e.pointerId, type: e.pointerType, x0: e.clientX, y0: e.clientY, lx: e.clientX, ly: e.clientY, lt: now(), yaw0: yaw, pitch0: pitch, active: false };
  });
  addEventListener('pointermove', function (e) {
    if (!drag || drag.id !== e.pointerId) return;
    var dx0 = e.clientX - drag.x0, dy0 = e.clientY - drag.y0;
    if (!drag.active) {
      if (Math.hypot(dx0, dy0) < DRAG_SLOP) return;
      // On touch, a mostly vertical gesture belongs to page scrolling: let the browser have it
      if (drag.type !== 'mouse' && Math.abs(dy0) > Math.abs(dx0)) { drag = null; return; }
      drag.active = true; tween = null; vYaw = vPitch = 0; spinV = 0;
      wrap.classList.add('is-dragging');
      if (hot) { hot.classList.remove('is-hot'); hot = null; }
      try { wrap.setPointerCapture(e.pointerId); } catch (err) { /* capture not available */ }
    }
    var t = now(), dts = Math.max(0.008, (t - drag.lt) / 1000);
    var dx = (e.clientX - drag.lx) * 0.0055, dy = drag.type === 'mouse' ? (e.clientY - drag.ly) * 0.0045 : 0;
    yaw += dx; pitch = clampPitch(pitch - dy);
    drag.vy = (drag.vy || 0) * 0.5 + (dx / dts) * 0.5; drag.vp = (drag.vp || 0) * 0.5 + (-dy / dts) * 0.5;
    drag.lx = e.clientX; drag.ly = e.clientY; drag.lt = t;
    render(t, false);
  }, { passive: true });
  function endDrag(e, cancelled) {
    if (!drag || (e && e.pointerId !== undefined && drag.id !== e.pointerId)) return;
    var d = drag; drag = null;
    wrap.classList.remove('is-dragging');
    try { if (d.active) wrap.releasePointerCapture(d.id); } catch (err) { /* already released */ }
    if (!d.active) return;
    lastInteract = now();
    // A cancelled drag never becomes a click (the next pointerdown clears this)
    if (cancelled) { vYaw = vPitch = 0; suppressClick = true; kick(); return; }
    suppressClick = true;
    // A pause before release means the guest stopped deliberately: no fling. Otherwise a short, capped coast.
    var still = now() - d.lt > 80;
    vYaw = reduced || still ? 0 : Math.max(-FLING_MAX, Math.min(FLING_MAX, d.vy || 0));
    vPitch = reduced || still ? 0 : Math.max(-FLING_MAX / 2, Math.min(FLING_MAX / 2, d.vp || 0));
    kick();
  }
  addEventListener('pointerup', function (e) { endDrag(e, false); });
  addEventListener('pointercancel', function (e) { endDrag(e, true); });
  wrap.addEventListener('lostpointercapture', function (e) { if (drag && drag.active && drag.id === e.pointerId) endDrag(e, false); });
  // Escape during a drag puts the orbit back where the drag started
  addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !drag || !drag.active) return;
    yaw = drag.yaw0; pitch = drag.pitch0; endDrag({ pointerId: drag.id }, true); render(now(), false);
  });
  wrap.addEventListener('dragstart', function (e) { e.preventDefault(); });

  /* Selecting and opening. A drag never navigates. A plain click or tap on another card selects it and
     settles it to the front; the readout's Try action (or a click on the settled, selected card) opens
     it as an ordinary link, with no delay. Modified clicks and the grid use the browser's default. */
  function modified(e) { return e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (e.button && e.button !== 0); }
  globe.addEventListener('click', function (e) {
    var t = e.target.closest('.tile'); if (!t) return;
    if (suppressClick) { e.preventDefault(); suppressClick = false; return; }
    if (view !== 'globe' || modified(e)) return;
    var i = idx(t);
    if (i === cur && !tween) return; // open the selected card natively
    e.preventDefault(); select(i, true);
  }, true);

  /* ---------- Controls ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('[data-step]'), function (b) {
    b.addEventListener('click', function () {
      var vis = visibleIdx(), pos = vis.indexOf(cur); if (pos < 0) pos = 0;
      select(vis[(pos + Number(b.getAttribute('data-step')) + vis.length) % vis.length], true);
    });
  });
  function syncMotionBtn() {
    var p = paused();
    motionBtn.setAttribute('aria-pressed', p ? 'true' : 'false');
    motionBtn.setAttribute('aria-label', p ? 'Resume motion' : 'Pause motion');
    motionBtn.disabled = view !== 'globe';
    root.classList.toggle('motion-paused', p);
  }
  motionBtn.addEventListener('click', function () {
    userMotion = paused() ? 'playing' : 'paused'; store.set('motion', userMotion);
    vYaw = vPitch = 0; tween = null;
    if (paused()) spinV = 0; else { lastInteract = -1e9; holdUntil = 0; }
    syncMotionBtn(); kick();
  });
  function syncViewBtn() {
    var g = view === 'grid';
    viewBtn.setAttribute('aria-pressed', g ? 'true' : 'false');
    viewBtn.setAttribute('aria-label', g ? 'Show components as an orbit' : 'Show all components as a grid');
  }
  viewBtn.addEventListener('click', function () {
    view = view === 'grid' ? 'globe' : 'grid'; store.set('view', view);
    hot = null; tween = null; vYaw = vPitch = 0; enterStart = -1; layout(); syncViewBtn(); syncMotionBtn();
    if (visibleIdx().indexOf(cur) < 0) cur = visibleIdx()[0];
    setItem(cur, false); if (view === 'globe') snapToFront(cur);
    render(now(), false); kick();
  });
  function snapToFront(i) { var r = reduced; reduced = true; bringToFront(i); reduced = r; }

  /* Reduced motion: honored on load and whenever the preference changes */
  function onReducedChange() {
    reduced = !!(mq && mq.matches);
    if (reduced) { enterStart = -1; vYaw = vPitch = 0; spinV = 0; if (tween) { yaw = tween.y0 + tween.dy; pitch = tween.p0 + tween.dp; tween = null; } }
    else lastInteract = -1e9;
    syncMotionBtn(); kick();
  }
  if (mq) { if (mq.addEventListener) mq.addEventListener('change', onReducedChange); else if (mq.addListener) mq.addListener(onReducedChange); }

  /* Stop work while hidden or scrolled away */
  document.addEventListener('visibilitychange', function () { visible = !document.hidden; if (visible) { lastInteract = now(); kick(); } });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) { inView = entries[entries.length - 1].isIntersecting; if (inView) kick(); }).observe(wrap);
  }
  var resizeRaf = 0;
  function onResize() { if (resizeRaf) return; resizeRaf = requestAnimationFrame(function () { resizeRaf = 0; layout(); if (visibleIdx().indexOf(cur) < 0) setItem(visibleIdx()[0], false); render(now(), false); kick(); }); }
  if ('ResizeObserver' in window) new ResizeObserver(onResize).observe(wrap); else addEventListener('resize', onResize);

  /* Browse list: focusing an entry selects it (no rotation; the orbit may be offscreen) */
  topicLinks.forEach(function (a) {
    var i = ITEMS.map(function (x) { return x.id; }).indexOf(a.getAttribute('data-id'));
    a.addEventListener('focus', function () { setItem(i, false); });
  });

  /* Back / forward cache: restore an interactive page */
  addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    hot = null; pointerIn = false; drag = null; tween = null; vYaw = vPitch = 0; enterStart = -1;
    allTiles.forEach(function (t) { t.classList.remove('is-hot'); });
    wrap.classList.remove('is-dragging'); lastInteract = now(); kick();
  });

  root.classList.add('globe-ready');
  // Returning in the same tab (Back from a playground) comes back to the card that was opened
  layout(); syncViewBtn(); syncMotionBtn();
  var start = 0; try { var sid = sessionStorage.getItem('cheers.selected'), si = ITEMS.map(function (x) { return x.id; }).indexOf(sid); if (si >= 0 && visibleIdx().indexOf(si) >= 0) start = si; } catch (e) { /* storage unavailable */ }
  setItem(start, false); snapToFront(start);
  allTiles.forEach(function (t) { t._sel = idx(t) === cur ? 1 : 0; });
  if (!reduced && view === 'globe') enterStart = now();
  render(now(), enterStart >= 0); kick();

  /* Test hook: read-only state for the regression suite */
  window.__cheersGlobe = { state: function () { var t = now(); return { yaw: yaw, pitch: pitch, cur: cur, id: ITEMS[cur].id, view: view, paused: paused(), reduced: reduced, running: !!raf, tiles: tiles.length, entering: enterStart >= 0, motion: motionState(t), spin: spinV, hot: hot ? hot.getAttribute('data-id') : null, pointerIn: pointerIn, focusIn: focusIn, R: R }; } };
})();
