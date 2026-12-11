/* search.js — full-text search over the PDF text layer with in-page highlighting */
(function () {
  'use strict';
  var E = window.EB = window.EB || {};
  var $ = function (id) { return document.getElementById(id); };

  var cache = {};                       // lang -> Promise<[page data]>
  var st = { q: '', occ: [], idx: -1, pages: 0, token: 0 };

  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rx(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  function extract(lang) {
    if (cache[lang]) return cache[lang];
    var doc = E.getDoc(lang), n = doc.numPages, out = new Array(n);
    cache[lang] = (function step(p) {
      if (p > n) return Promise.resolve(out);
      return doc.getPage(p).then(function (page) {
        var v = page.view, pw = v[2] - v[0], ph = v[3] - v[1];
        return page.getTextContent().then(function (tc) {
          var items = [], norm = '', map = [];
          tc.items.forEach(function (it) {
            if (!it.str || !it.str.trim()) return;
            var h = it.height || Math.abs(it.transform[3]) || 10, ii = items.length;
            items.push({
              s: it.str, len: it.str.length,
              x: (it.transform[4] - v[0]) / pw * 100, w: it.width / pw * 100,
              y: (v[3] - (it.transform[5] + h * 0.88)) / ph * 100, h: h * 1.18 / ph * 100
            });
            for (var c = 0; c < it.str.length; c++) {
              var ch = it.str.charAt(c); if (/\s/.test(ch)) continue;
              norm += ch.toLowerCase().charAt(0); map.push([ii, c]);
            }
          });
          out[p - 1] = { items: items, norm: norm, map: map };
          return step(p + 1);
        });
      });
    })(1);
    return cache[lang];
  }

  function build(pages, q) {
    var nq = q.toLowerCase().replace(/\s+/g, ''), occ = [], pset = {};
    if (!nq) return { occ: occ, pages: 0 };
    pages.forEach(function (pd, pi) {
      if (!pd) return; var from = 0, k;
      while ((k = pd.norm.indexOf(nq, from)) >= 0) {
        var byItem = {};
        for (var j = k; j < k + nq.length; j++) { var m = pd.map[j]; (byItem[m[0]] = byItem[m[0]] || []).push(m[1]); }
        var rects = [], first = null;
        Object.keys(byItem).forEach(function (ik) {
          var it = pd.items[ik], offs = byItem[ik], a = Math.min.apply(null, offs), b = Math.max.apply(null, offs);
          if (first === null) first = +ik;
          rects.push({ x: +(it.x + it.w * a / it.len).toFixed(3), y: +it.y.toFixed(3), w: +(it.w * (b - a + 1) / it.len).toFixed(3), h: +it.h.toFixed(3) });
        });
        var ctx = [];
        for (var q2 = Math.max(0, first - 1); q2 <= Math.min(pd.items.length - 1, first + 1); q2++) ctx.push(pd.items[q2].s);
        var snip = ctx.join(' ').replace(/\s+/g, ' ').trim();
        if (snip.length > 110) { var at = snip.toLowerCase().indexOf(q.toLowerCase().trim()); at = at < 0 ? 0 : Math.max(0, at - 40); snip = (at > 0 ? '…' : '') + snip.substr(at, 110) + '…'; }
        occ.push({ page: pi + 1, rects: rects, snip: snip }); pset[pi + 1] = 1; from = k + nq.length;
      }
    });
    return { occ: occ, pages: Object.keys(pset).length };
  }

  function paintHighlights() {
    var map = {};
    st.occ.forEach(function (o, i) { (map[o.page] = map[o.page] || []).push.apply(map[o.page], o.rects.map(function (r) { return { x: r.x, y: r.y, w: r.w, h: r.h, cur: i === st.idx }; })); });
    E.setHighlights(map);
  }

  function renderList(q) {
    var ul = $('searchResults'); ul.innerHTML = '';
    var re = new RegExp(rx(q.trim()).replace(/\s+/g, '\\s*'), 'ig');
    st.occ.slice(0, 300).forEach(function (o, i) {
      var li = document.createElement('li'); if (i === st.idx) li.className = 'cur';
      var b = document.createElement('button');
      b.innerHTML = '<span class="pp">' + esc(E.t('bmPage', { p: o.page })) + '</span><span>' + esc(o.snip).replace(re, function (m) { return '<mark>' + m + '</mark>'; }) + '</span>';
      b.addEventListener('click', function () { select(i, true); });
      li.appendChild(b); ul.appendChild(li);
    });
  }

  function meta() {
    var m = $('searchMeta');
    if (!st.q) { m.textContent = E.t('searchHint'); return; }
    if (!st.occ.length) { m.textContent = E.t('searchNone'); return; }
    m.innerHTML = E.t('searchCount', { n: st.occ.length, p: st.pages }) + ' · ' + E.t('searchPos', { i: st.idx + 1, n: st.occ.length });
  }

  function select(i, go) {
    if (!st.occ.length) return;
    st.idx = (i + st.occ.length) % st.occ.length;
    paintHighlights(); meta();
    document.querySelectorAll('#searchResults li').forEach(function (li, k) { li.classList.toggle('cur', k === st.idx); });
    var cur = document.querySelector('#searchResults li.cur'); if (cur && cur.scrollIntoView) { try { cur.scrollIntoView({ block: 'nearest' }); } catch (e) { /* ignore */ } }
    if (go) E.goTo(st.occ[st.idx].page);
  }

  function minLen(q) { return /[^\x00-\x7f]/.test(q) ? 1 : 2; }

  function run(q, jump) {
    var tok = ++st.token; q = q.trim(); st.q = q;
    if (q.replace(/\s+/g, '').length < minLen(q)) { st.occ = []; st.idx = -1; st.pages = 0; $('searchResults').innerHTML = ''; E.setHighlights({}); $('searchMeta').textContent = q ? E.t('searchHint') : E.t('searchHint'); return Promise.resolve(); }
    $('searchMeta').textContent = E.t('searchBusy');
    return extract(E.lang).then(function (pages) {
      if (tok !== st.token) return;
      var total = pages.reduce(function (a, p) { return a + (p ? p.norm.length : 0); }, 0);
      if (!total) { $('searchMeta').textContent = E.t('searchNoText'); $('searchResults').innerHTML = ''; return; }
      var r = build(pages, q); st.occ = r.occ; st.pages = r.pages;
      var vis = E.visible(), start = 0;
      for (var i = 0; i < st.occ.length; i++) { if (st.occ[i].page >= (vis[0] || 1)) { start = i; break; } }
      st.idx = st.occ.length ? start : -1;
      renderList(q); paintHighlights(); meta();
      if (!st.occ.length) { $('searchResults').innerHTML = '<li class="empty">' + esc(E.t('searchNone')) + '</li>'; }
      else if (jump && st.occ[st.idx] && E.visible().indexOf(st.occ[st.idx].page) < 0) E.goTo(st.occ[st.idx].page);
    }).catch(function (e) { console.error(e); $('searchMeta').textContent = E.t('searchNoText'); });
  }

  E.clearSearch = function (keepInput) {
    st.token++; st.q = ''; st.occ = []; st.idx = -1; st.pages = 0;
    $('searchResults').innerHTML = ''; E.setHighlights({});
    if (!keepInput) $('searchInput').value = '';
    $('searchMeta').textContent = E.t('searchHint');
  };
  E.rerunSearch = function () { var q = $('searchInput').value; if (q.trim()) run(q, false); else meta(); };
  E.runSearch = run;

  var timer = null, input = $('searchInput');
  input.addEventListener('input', function () {
    clearTimeout(timer);
    if (!input.value.trim()) { E.clearSearch(true); return; }
    timer = setTimeout(function () { run(input.value, true); }, 260);
  });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault(); clearTimeout(timer);
      if (input.value.trim() !== st.q) run(input.value, true);
      else select(st.idx + (e.shiftKey ? -1 : 1), true);
    }
  });
  $('searchNext').addEventListener('click', function () { select(st.idx + 1, true); });
  $('searchPrev').addEventListener('click', function () { select(st.idx - 1, true); });
  $('searchMeta').textContent = E.t('searchHint');
})();
