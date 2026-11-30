/* bookmark.js — safe localStorage wrapper, reading position, bookmarks */
(function () {
  var E = window.EB = window.EB || {};
  var mem = {}, warned = false;

  var Store = E.Store = {
    get: function (k) {
      try { var v = window.localStorage.getItem(k); return v === null ? (mem[k] === undefined ? null : mem[k]) : v; }
      catch (e) { return mem[k] === undefined ? null : mem[k]; }
    },
    set: function (k, v) {
      mem[k] = v;
      try { window.localStorage.setItem(k, v); return true; }
      catch (e) { if (!warned) { warned = true; if (E.toast) E.toast(E.t('errStorage'), 5000); } return false; }
    },
    getJSON: function (k, d) { try { var v = Store.get(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    setJSON: function (k, o) { return Store.set(k, JSON.stringify(o)); }
  };

  var K_POS = 'ebook.position.v1', K_BM = 'ebook.bookmarks.v1', K_LANG = 'ebook.lang.v1';

  E.Pos = {
    save: function (lang, page) { Store.setJSON(K_POS, { lang: lang, page: page, ts: Date.now() }); },
    load: function () { var p = Store.getJSON(K_POS, null); return (p && (p.lang === 'ko' || p.lang === 'en') && p.page >= 0) ? p : null; }
  };
  E.LangPref = {
    save: function (l) { Store.set(K_LANG, l); },
    load: function () { var l = Store.get(K_LANG); return (l === 'ko' || l === 'en') ? l : null; }
  };

  function all() { var o = Store.getJSON(K_BM, {}); if (!o || typeof o !== 'object') o = {}; o.ko = o.ko || []; o.en = o.en || []; return o; }
  E.Bookmarks = {
    list: function (lang) { return all()[lang].slice().sort(function (a, b) { return a.page - b.page; }); },
    has: function (lang, page) { return all()[lang].some(function (b) { return b.page === page; }); },
    add: function (lang, page, title) {
      var o = all(); if (o[lang].some(function (b) { return b.page === page; })) return;
      o[lang].push({ page: page, title: title || '', ts: Date.now() }); Store.setJSON(K_BM, o);
    },
    remove: function (lang, page) { var o = all(); o[lang] = o[lang].filter(function (b) { return b.page !== page; }); Store.setJSON(K_BM, o); }
  };
})();
