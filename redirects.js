/* Route compatibility for retired URLs (playground.html, Cheers.dc.html, the legacy board).
   Maps an old URL to its closest current destination and replaces the history entry, so Back still
   works. Plain script; also exposes window.CHEERS_ROUTES for the tests. */
(function (root) {
  'use strict';
  function playground(q) {
    var s = q.get('scenario') || '', notice = 'moved';
    var to = {
      buttons: 'components.html#button-cta',
      payment: q.get('step') === 'declined' ? 'in-practice.html?flow=checkout&preset=declined' : 'in-practice.html?flow=checkout',
      cart: q.get('cart') === 'empty' ? 'in-practice.html?flow=checkout&preset=empty' : 'in-practice.html?flow=checkout',
      typography: 'foundations.html#typography',
      cards: ({ 'menu-item': 'in-practice.html?flow=item', receipt: 'components.html#order-total' })[q.get('card')] || 'components.html#cards',
      host: 'foundations.html#color'
    }[s];
    if (!to) { to = 'in-practice.html'; if (s) notice = 'retired'; }
    return { to: to, notice: notice };
  }
  function story(hash) {
    var h = (hash || '').replace(/^#/, '');
    var map = { top: 'index.html', identity: 'index.html', patterns: 'index.html', pass: 'in-practice.html', practice: 'in-practice.html',
      components: 'components.html', resources: 'components.html', foundations: 'foundations.html', color: 'foundations.html#color',
      type: 'foundations.html#typography', typography: 'foundations.html#typography', spacing: 'foundations.html#spacing' };
    if (map[h]) return { to: map[h], notice: 'moved' };
    if (/^(moment|work)-/.test(h)) return { to: 'in-practice.html', notice: 'moved' };
    return { to: 'index.html', notice: h ? 'retired' : 'moved' };
  }
  function resolve(loc) {
    var file = decodeURIComponent(loc.pathname.split('/').pop());
    if (file === 'playground.html') return playground(new URLSearchParams(loc.search));
    if (file === 'Cheers.dc.html') return story(loc.hash);
    return { to: 'index.html', notice: 'retired' };
  }
  root.CHEERS_ROUTES = { playground: playground, story: story, resolve: resolve };
  if (typeof document !== 'undefined' && document.documentElement.hasAttribute('data-redirect')) {
    var r = resolve(location);
    var sep = r.to.indexOf('#') >= 0 ? r.to.indexOf('#') : r.to.length;
    var dest = r.to.slice(0, sep) + (r.notice === 'retired' ? (r.to.indexOf('?') >= 0 ? '&' : '?') + 'from=retired' : '') + r.to.slice(sep);
    var a = document.getElementById('redirect-link'); if (a) a.href = dest;
    location.replace(dest);
  }
})(typeof window !== 'undefined' ? window : globalThis);
