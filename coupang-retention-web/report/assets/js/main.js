/* main.js — boot sequence, UI wiring, keyboard, fullscreen, bookmarks panel */
(function () {
  'use strict';
  var E = window.EB, $ = function (id) { return document.getElementById(id); };

  /* ---------- sidebar & tabs ---------- */
  function setSidebar(open) { document.body.classList.toggle('sb-open', open); }
  $('btnSidebar').addEventListener('click', function () { setSidebar(!document.body.classList.contains('sb-open')); });
  $('btnSidebarClose').addEventListener('click', function () { setSidebar(false); });
  $('backdrop').addEventListener('click', function () { setSidebar(false); });
  document.querySelectorAll('.tab').forEach(function (t) {
    t.addEventListener('click', function () {
      document.querySelectorAll('.tab').forEach(function (x) { x.classList.toggle('on', x === t); });
      $('paneToc').classList.toggle('on', t.dataset.tab === 'toc');
      $('paneThumbs').classList.toggle('on', t.dataset.tab === 'thumbs');
      E.updateUI();
    });
  });

  /* ---------- navigation controls ---------- */
  $('btnPrev').addEventListener('click', E.prev); $('btnNext').addEventListener('click', E.next);
  $('sidePrev').addEventListener('click', E.prev); $('sideNext').addEventListener('click', E.next);

  var pin = $('pageInput');
  pin.addEventListener('focus', function () { pin.select(); });
  pin.addEventListener('blur', function () { E.updateUI(); });
  pin.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return; e.preventDefault();
    var v = pin.value.trim(), m = v.match(/\d+/), N = E.N();
    if (!m) { if (v === E.t('cover')) { E.goTo(0); pin.blur(); return; } E.toast(E.t('invalidPage', { n: N })); return; }
    var p = parseInt(m[0], 10);
    if (p < 0 || p > N) { E.toast(E.t('invalidPage', { n: N })); return; }
    E.goTo(p); pin.blur();
  });
  $('progressTrack').addEventListener('click', function (e) {
    var r = this.getBoundingClientRect(), f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    E.goTo(Math.max(1, Math.round(f * E.N())));
  });
  if ($('pageSlider')) {
    $('pageSlider').addEventListener('input', function (e) {
      E.goTo(parseInt(e.target.value, 10) || 0);
    });
  }

  /* ---------- zoom controls ---------- */
  $('btnZoomIn').addEventListener('click', function () { E.zoomBy(0.1); });
  $('btnZoomOut').addEventListener('click', function () { E.zoomBy(-0.1); });
  $('zoomVal').addEventListener('click', E.resetZoom);
  $('btnFit').addEventListener('click', E.fitWidth);

  /* ---------- language ---------- */
  $('btnLang').addEventListener('click', function () { E.switchLanguage(E.lang === 'ko' ? 'en' : 'ko').then(refreshBm); });

  /* ---------- panels (search / bookmarks) ---------- */
  function openPanel(which) {
    var s = $('searchPanel'), b = $('bmPanel');
    s.hidden = which !== 'search'; b.hidden = which !== 'bm';
    $('btnSearch').classList.toggle('on', which === 'search');
    if (which === 'search') { setTimeout(function () { $('searchInput').focus(); $('searchInput').select(); }, 30); }
    if (which === 'bm') refreshBm();
  }
  $('btnSearch').addEventListener('click', function () { openPanel($('searchPanel').hidden ? 'search' : null); });
  $('btnBookmarks').addEventListener('click', function () { openPanel($('bmPanel').hidden ? 'bm' : null); });
  $('searchClose').addEventListener('click', function () { openPanel(null); });
  $('bmClose').addEventListener('click', function () { openPanel(null); });

  /* ---------- bookmarks ---------- */
  function visibleBookmarked() { return E.visible().filter(function (p) { return p > 0 && E.Bookmarks.has(E.lang, p); }); }
  function refreshBm() {
    var has = visibleBookmarked().length > 0, cover = E.visible()[0] === 0;
    $('btnBookmarks').classList.toggle('on', has);
    var tb = $('bmToggle'); tb.textContent = E.t(has ? 'bmRemove' : 'bmAdd'); tb.disabled = cover;
    var ul = $('bmList'); ul.innerHTML = ''; var list = E.Bookmarks.list(E.lang);
    if (!list.length) { ul.innerHTML = '<li class="empty">' + E.t('bmNone') + '</li>'; return; }
    list.forEach(function (b) {
      var li = document.createElement('li'); li.className = 'bm-row';
      var go = document.createElement('button');
      var pp = document.createElement('span'); pp.className = 'pp'; pp.textContent = E.t('bmPage', { p: b.page });
      var tt = document.createElement('span'); tt.textContent = E.sectionTitle(E.lang, b.page) || b.title;
      go.appendChild(pp); go.appendChild(tt);
      go.addEventListener('click', function () { E.goTo(b.page); if (window.innerWidth <= 900) openPanel(null); });
      var del = document.createElement('button'); del.className = 'ib sm'; del.title = E.t('bmDel'); del.setAttribute('aria-label', E.t('bmDel'));
      del.innerHTML = '<svg><use href="#i-trash"/></svg>';
      del.addEventListener('click', function () { E.Bookmarks.remove(E.lang, b.page); refreshBm(); });
      li.appendChild(go); li.appendChild(del); ul.appendChild(li);
    });
  }
  function toggleBookmark() {
    var v = E.visible();
    if (v[0] === 0) { E.toast(E.t('bmCover')); return; }
    var marked = visibleBookmarked();
    if (marked.length) { marked.forEach(function (p) { E.Bookmarks.remove(E.lang, p); }); E.toast(E.t('bmRemoved')); }
    else { var p = v[0] > 0 ? v[0] : v[1]; E.Bookmarks.add(E.lang, p, E.sectionTitle(E.lang, p)); E.toast(E.t('bmAdded', { p: p })); }
    refreshBm();
  }
  $('bmToggle').addEventListener('click', toggleBookmark);
  E.onChange(refreshBm);

  /* ---------- fullscreen ---------- */
  var pseudo = false, idleTimer = null;
  var rootEl = document.documentElement;
  var canFS = !!(rootEl.requestFullscreen || rootEl.webkitRequestFullscreen);
  function isFS() { return !!(document.fullscreenElement || document.webkitFullscreenElement) || pseudo; }
  function wake() {
    if (!isFS()) return; document.body.classList.remove('idle'); clearTimeout(idleTimer);
    idleTimer = setTimeout(function () {
      var keep = !$('searchPanel').hidden || !$('bmPanel').hidden || document.activeElement === $('pageInput') || document.activeElement === $('searchInput') || $('topbar').matches(':hover') || $('bottombar').matches(':hover');
      if (keep) { wake(); return; } document.body.classList.add('idle');
    }, 2600);
  }
  function syncFS() {
    var on = isFS(); document.body.classList.toggle('fs', on); document.body.classList.remove('idle');
    $('btnFull').querySelector('use').setAttribute('href', on ? '#i-shrink' : '#i-expand');
    E.applyI18n(); clearTimeout(idleTimer); if (on) wake(); E.relayout();
  }
  function toggleFS() {
    if (isFS()) {
      if (pseudo) { pseudo = false; syncFS(); }
      else { (document.exitFullscreen || document.webkitExitFullscreen).call(document); }
      return;
    }
    if (canFS) {
      var req = rootEl.requestFullscreen || rootEl.webkitRequestFullscreen;
      var r; try { r = req.call(rootEl); } catch (e) { r = null; }
      if (r && r.catch) r.catch(function () { pseudo = true; syncFS(); });
    } else { pseudo = true; syncFS(); }
  }
  $('btnFull').addEventListener('click', toggleFS);
  document.addEventListener('fullscreenchange', syncFS);
  document.addEventListener('webkitfullscreenchange', syncFS);
  ['mousemove', 'pointerdown', 'touchstart', 'keydown', 'wheel'].forEach(function (ev) { document.addEventListener(ev, wake, { passive: true }); });

  /* ---------- keyboard ---------- */
  document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') {
      if (e.key === 'Escape') { e.target.blur(); if (e.target.id === 'searchInput') openPanel(null); }
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    switch (e.key) {
      case 'ArrowRight': case 'PageDown': e.preventDefault(); E.next(); break;
      case 'ArrowLeft': case 'PageUp': e.preventDefault(); E.prev(); break;
      case 'Home': e.preventDefault(); E.first(); break;
      case 'End': e.preventDefault(); E.last(); break;
      case '+': case '=': e.preventDefault(); E.zoomBy(0.1); break;
      case '-': case '_': e.preventDefault(); E.zoomBy(-0.1); break;
      case '0': e.preventDefault(); E.resetZoom(); break;
      case 'f': case 'F': e.preventDefault(); toggleFS(); break;
      case 'b': case 'B': e.preventDefault(); toggleBookmark(); break;
      case 't': case 'T': e.preventDefault(); setSidebar(!document.body.classList.contains('sb-open')); break;
      case '/': e.preventDefault(); openPanel('search'); break;
      case 'Escape':
        if (!$('searchPanel').hidden || !$('bmPanel').hidden) openPanel(null);
        else if (pseudo) { pseudo = false; syncFS(); }
        break;
    }
  });

  /* ---------- boot ---------- */
  function boot() {
    var saved = E.Pos.load();
    var lang = saved ? saved.lang : (E.LangPref.load() || 'ko');
    setSidebar(window.innerWidth >= 1280);
    E.applyI18n();
    $('btnFull').hidden = false;
    E.init(lang, 0).then(function () {
      refreshBm();
      if (saved && saved.page > 0 && saved.page <= E.N()) {
        var sec = E.sectionTitle(lang, saved.page);
        $('resumeMsg').innerHTML = E.t('resumeMsg', { p: saved.page, s: sec ? ' (' + sec.replace(/[<>&]/g, '') + ')' : '' });
        $('resume').hidden = false;
        $('resumeYes').onclick = function () { $('resume').hidden = true; E.goTo(saved.page); };
        $('resumeNo').onclick = function () { $('resume').hidden = true; E.Pos.save(E.lang, 0); };
        setTimeout(function () { $('resumeYes').focus(); }, 50);
      }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
