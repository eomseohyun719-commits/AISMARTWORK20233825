/* ebook.js — PDF rendering (pdf.js), page flipping (StPageFlip), zoom/pan, language switching */
(function () {
  'use strict';
  var E = window.EB = window.EB || {};
  var $ = function (id) { return document.getElementById(id); };

  var PDF_URL = { ko: 'assets/pdf/original.pdf', en: 'assets/pdf/english.pdf' };
  var COVER_URL = 'assets/images/cover.png';
  var MIN_Z = 0.5, MAX_Z = 2;

  var S = E.S = {
    docs: {}, imgs: { ko: {}, en: {} }, inflight: {}, N: 0, ratio: 842 / 595,
    flip: null, single: false, zoom: 1, panX: 0, panY: 0, cur: 0, state: 'read',
    base: { w: 0, h: 0 }, pending: null, canSave: false, gen: 0, errShown: false, listeners: []
  };

  /* ---------- helpers ---------- */
  E.toast = function (msg, ms) {
    var t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(E._tt); E._tt = setTimeout(function () { t.classList.remove('show'); }, ms || 2400);
  };
  E.onChange = function (fn) { S.listeners.push(fn); };
  function emit() { S.listeners.forEach(function (f) { try { f(); } catch (e) { console.error(e); } }); }
  E.N = function () { return S.N; };
  E.getDoc = function (lang) { return S.docs[lang]; };
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function normIndex(p) { return (!S.single && p > 0 && p % 2 === 0) ? p - 1 : p; }

  E.visible = function () {
    var i = S.cur;
    if (S.single || i === 0) return [i];
    return (i + 1 <= S.N) ? [i, i + 1] : [i];
  };

  /* ---------- PDF loading & page images ---------- */
  function loadDoc(lang) {
    if (S.docs[lang]) return Promise.resolve(S.docs[lang]);
    if (!window.pdfjsLib) return Promise.reject(new Error('pdf.js missing'));
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'libraries/pdf.worker.min.js';
    return pdfjsLib.getDocument({ url: PDF_URL[lang] }).promise.then(function (d) { S.docs[lang] = d; return d; });
  }

  function renderPage(lang, p) {
    var have = S.imgs[lang][p]; if (have) return Promise.resolve(have);
    var key = lang + ':' + p; if (S.inflight[key]) return S.inflight[key];
    var job = loadDoc(lang).then(function (doc) { return doc.getPage(p); }).then(function (page) {
      var sc = Math.min(3, Math.max(2.2, (window.devicePixelRatio || 1) * 1.6));
      var vp = page.getViewport({ scale: sc });
      var c = document.createElement('canvas'); c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
      var ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
      return page.render({ canvasContext: ctx, viewport: vp, background: '#ffffff' }).promise.then(function () {
        page.cleanup();
        return new Promise(function (res) { c.toBlob(function (b) { res(b); }, 'image/jpeg', 0.92); });
      });
    }).then(function (blob) {
      if (!blob) throw new Error('blob');
      var url = URL.createObjectURL(blob); S.imgs[lang][p] = url; delete S.inflight[key];
      if (lang === E.lang) pageReady(p, url);
      return url;
    }).catch(function (err) {
      delete S.inflight[key]; console.error('render failed', p, err);
      if (lang === E.lang) markError(p);
      throw err;
    });
    S.inflight[key] = job; return job;
  }
  E.ensure = function (p) { return renderPage(E.lang, p); };

  function pageReady(p, url) {
    document.querySelectorAll('.page[data-i="' + p + '"] .pg').forEach(function (pg) {
      var img = pg.querySelector('img'); if (!img) return;
      img.onload = function () { pg.classList.add('done'); pg.classList.remove('err'); };
      img.src = url;
    });
    var th = document.querySelector('.thumb[data-p="' + p + '"] img'); if (th) th.src = url;
  }
  function markError(p) {
    if (!S.errShown) { S.errShown = true; E.toast(E.t('errPdfPage'), 5000); }
    document.querySelectorAll('.page[data-i="' + p + '"] .pg').forEach(function (pg) { pg.classList.add('err'); });
  }

  var running = 0;
  function prefetch(center) {
    var gen = ++running, lang = E.lang, order = [];
    for (var p = 1; p <= S.N; p++) order.push(p);
    order.sort(function (a, b) { return Math.abs(a - center) - Math.abs(b - center); });
    (function step(k) {
      if (gen !== running || lang !== E.lang || k >= order.length) return;
      renderPage(lang, order[k]).then(function () { step(k + 1); }, function () { step(k + 1); });
    })(0);
  }

  /* ---------- DOM: pages / thumbnails / TOC ---------- */
  function makePage(i) {
    var d = document.createElement('div'); d.className = 'page'; d.setAttribute('data-i', i);
    if (i === 0) d.setAttribute('data-density', 'hard');
    var inner = document.createElement('div'); inner.className = 'pg' + (i === 0 ? ' cover' : '');
    var img = document.createElement('img'); img.alt = i === 0 ? E.t('coverTitle') : (E.t('pageWord') + ' ' + i); img.draggable = false;
    var hl = document.createElement('div'); hl.className = 'hl';
    var sp = document.createElement('div'); sp.className = 'pspin';
    inner.appendChild(img); inner.appendChild(hl); inner.appendChild(sp);
    if (i === 0) {
      var fb = document.createElement('div'); fb.className = 'cover-fallback';
      fb.innerHTML = '<small>EXECUTIVE STRATEGY REPORT</small>' + E.t('title').replace(/&/g, '&amp;');
      inner.appendChild(fb);
      img.onload = function () { inner.classList.add('done'); };
      img.onerror = function () { inner.classList.add('noimg', 'done'); E.toast(E.t('errPdfPage')); };
      img.src = COVER_URL;
    } else if (S.imgs[E.lang][i]) {
      img.onload = function () { inner.classList.add('done'); };
      img.src = S.imgs[E.lang][i];
    }
    d.appendChild(inner);
    d.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    return d;
  }

  function buildThumbs() {
    var box = $('thumbList'); box.innerHTML = '';
    for (var p = 0; p <= S.N; p++) {
      var b = document.createElement('button'); b.className = 'thumb' + (p === 0 ? ' cov' : ''); b.setAttribute('data-p', p);
      var im = document.createElement('span'); im.className = 'im';
      var img = document.createElement('img'); img.alt = ''; img.draggable = false;
      img.src = p === 0 ? COVER_URL : (S.imgs[E.lang][p] || '');
      if (!img.getAttribute('src')) img.removeAttribute('src');
      im.appendChild(img); b.appendChild(im);
      var lb = document.createElement('span'); lb.textContent = p === 0 ? E.t('cover') : String(p); b.appendChild(lb);
      (function (pp) { b.addEventListener('click', function () { E.goTo(pp); closeDrawerIfMobile(); }); })(p);
      box.appendChild(b);
    }
  }

  function buildToc() {
    var ul = $('tocList'); ul.innerHTML = ''; var g = null;
    E.tocOf(E.lang).forEach(function (it, idx) {
      if (it.l === 1 || !g) {
        g = document.createElement('li'); g.className = 'toc-g leaf';
        var row = document.createElement('div'); row.className = 'row';
        var chev = document.createElement('button'); chev.className = 'chev'; chev.innerHTML = '<svg><use href="#i-down"/></svg>'; chev.setAttribute('aria-label', 'toggle');
        chev.addEventListener('click', function (e) { var li = e.currentTarget.closest('.toc-g'); li.classList.toggle('collapsed'); });
        row.appendChild(chev); row.appendChild(tocBtn(it, idx)); g.appendChild(row);
        var sub = document.createElement('div'); sub.className = 'sub'; g.appendChild(sub); ul.appendChild(g);
      } else {
        g.classList.remove('leaf'); g.querySelector('.sub').appendChild(tocBtn(it, idx));
      }
    });
  }
  function tocBtn(it, idx) {
    var b = document.createElement('button'); b.className = 'toc-item l' + it.l; b.setAttribute('data-k', idx);
    var t = document.createElement('span'); t.textContent = it.t; b.appendChild(t);
    var n = document.createElement('span'); n.className = 'pn'; n.textContent = it.p; b.appendChild(n);
    b.addEventListener('click', function () { E.goTo(it.p); closeDrawerIfMobile(); });
    return b;
  }
  function closeDrawerIfMobile() { if (window.innerWidth <= 900) document.body.classList.remove('sb-open'); }

  /* ---------- layout ---------- */
  function calcBase() {
    var vp = $('viewport'), vw = vp.clientWidth, vh = vp.clientHeight;
    var padX = vw < 640 ? 8 : 28, padY = vw < 640 ? 10 : 22;
    var single = vw < 900 || vw / vh < 1.05;
    var aw = Math.max(120, vw - 2 * padX), ah = Math.max(160, vh - 2 * padY);
    var pw = Math.min(single ? aw : aw / 2, ah / S.ratio);
    return { single: single, pw: pw, w: single ? pw : 2 * pw, h: pw * S.ratio, vw: vw, vh: vh, aw: aw };
  }

  function applyBoxSize() {
    var b = S.base, box = $('bookbox');
    box.style.width = Math.round(b.w * S.zoom) + 'px';
    box.style.height = Math.round(b.h * S.zoom) + 'px';
    clampPan(); applyPan();
    $('shield').classList.toggle('on', S.zoom > 1.001);
    $('zoomVal').textContent = Math.round(S.zoom * 100) + '%';
    if (S.flip) { try { S.flip.update(); } catch (e) { /* ignore */ } }
  }
  function clampPan() {
    var vp = $('viewport'), W = S.base.w * S.zoom, H = S.base.h * S.zoom;
    var mx = W > vp.clientWidth ? (W - vp.clientWidth) / 2 + 40 : 0;
    var my = H > vp.clientHeight ? (H - vp.clientHeight) / 2 + 40 : 0;
    S.panX = clamp(S.panX, -mx, mx); S.panY = clamp(S.panY, -my, my);
  }
  function applyPan() { $('bookbox').style.transform = 'translate(' + Math.round(S.panX) + 'px,' + Math.round(S.panY) + 'px)'; }

  E.setZoom = function (z) {
    z = clamp(Math.round(z * 100) / 100, MIN_Z, MAX_Z);
    if (z <= 1) { S.panX = 0; S.panY = 0; }
    S.zoom = z; applyBoxSize(); emit();
  };
  E.zoomBy = function (d) { E.setZoom(S.zoom + d); };
  E.zoomMul = function (m) { E.setZoom(S.zoom * m); };
  E.resetZoom = function () { S.panX = 0; S.panY = 0; E.setZoom(1); };
  E.fitWidth = function () {
    var b = calcBase(); S.panX = 0; S.panY = 0; E.setZoom(clamp(b.aw / b.w, MIN_Z, MAX_Z) > 1.02 ? b.aw / b.w : 1);
  };
  E.toggleZoom = function () { if (S.zoom > 1.05) E.resetZoom(); else E.setZoom(1.8); };
  E.panBy = function (dx, dy) { S.panX += dx; S.panY += dy; clampPan(); applyPan(); };
  E.zoom = function () { return S.zoom; };

  var rt = null;
  E.relayout = function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      if (!S.N) return;
      var b = calcBase();
      if (b.single !== S.single || !S.flip) { buildBook(S.cur); }
      else { S.base = b; applyBoxSize(); }
    }, 120);
  };

  /* ---------- book ---------- */
  function buildBook(startPage) {
    var b = calcBase(); S.base = b; S.single = b.single;
    if (S.flip) { try { S.flip.destroy(); } catch (e) { /* ignore */ } S.flip = null; }
    var box = $('bookbox'); box.innerHTML = '<div id="book"></div>';
    var book = $('book'); box.className = ''; box.setAttribute('data-mode', S.single ? 'single' : 'spread');
    box.style.width = Math.round(b.w * S.zoom) + 'px'; box.style.height = Math.round(b.h * S.zoom) + 'px';
    var els = []; for (var i = 0; i <= S.N; i++) { var el = makePage(i); els.push(el); book.appendChild(el); }
    var start = clamp(normIndex(startPage || 0), 0, S.N);
    var pf = new St.PageFlip(book, {
      width: 595, height: Math.round(595 * S.ratio), size: 'stretch',
      minWidth: S.single ? 4000 : 1, maxWidth: 8000, minHeight: 1, maxHeight: 12000,
      showCover: true, usePortrait: true, autoSize: true, drawShadow: true, maxShadowOpacity: 0.45,
      flippingTime: 850, mobileScrollSupport: false, swipeDistance: 30, showPageCorners: true,
      disableFlipByClick: true, startPage: start, useMouseEvents: true, clickEventForward: true
    });
    pf.loadFromHTML(els);
    pf.on('flip', function (e) { S.cur = e.data; afterFlip(); });
    pf.on('changeState', function (e) {
      S.state = e.data;
      if (e.data === 'read' && S.pending !== null) { var p = S.pending; S.pending = null; setTimeout(function () { E.goTo(p); }, 30); }
    });
    S.flip = pf; S.cur = start;
    applyBoxSize(); afterFlip(true);
    if (E.applyHighlights) E.applyHighlights();
  }

  function afterFlip(initial) {
    updateUI();
    if (S.canSave && !initial) E.Pos.save(E.lang, E.visible()[0] || 0);
    prefetch(E.visible()[0] || 1);
    emit();
  }

  /* ---------- navigation ---------- */
  function force(fn) { var st = S.flip.getSettings(); var old = st.disableFlipByClick; st.disableFlipByClick = false; try { return fn(); } finally { st.disableFlipByClick = old; } }
  function busy() { return S.state === 'flipping' || S.state === 'user_fold'; }
  E.busy = busy;
  E.goTo = function (p) {
    if (!S.flip) return; p = clamp(parseInt(p, 10) || 0, 0, S.N);
    if (busy()) { S.pending = p; return; }
    var vis = E.visible(); if (vis.indexOf(p) >= 0) return;
    S.canSave = true;
    if (S.zoom > 1) { S.panX = 0; S.panY = 0; applyPan(); }
    try { force(function () { S.flip.flip(p, 'bottom'); }); } catch (e) { S.flip.turnToPage(p); }
    // fall back to immediate jump if the animation did not start
    setTimeout(function () { if (!busy() && E.visible().indexOf(p) < 0) { try { S.flip.turnToPage(p); } catch (e) { /* ignore */ } } }, 1400);
  };
  E.next = function () { if (!S.flip || busy()) return; S.canSave = true; var v = E.visible(); if (v[v.length - 1] >= S.N) return; force(function () { S.flip.flipNext('bottom'); }); };
  E.prev = function () { if (!S.flip || busy()) return; S.canSave = true; if (E.visible()[0] <= 0) return; force(function () { S.flip.flipPrev('bottom'); }); };
  E.first = function () { E.goTo(0); };
  E.last = function () { E.goTo(S.N); };

  /* ---------- UI refresh ---------- */
  function updateUI() {
    var v = E.visible(), N = S.N, L = v[0], R = v[v.length - 1];
    var inp = $('pageInput');
    if (document.activeElement !== inp) inp.value = L === 0 ? E.t('cover') : (v.length > 1 ? L + '–' + R : String(L));
    $('pageTotal').textContent = E.t('ofWord') + ' ' + N;
    var pct = N ? Math.round(R / N * 100) : 0;
    $('progressFill').style.width = pct + '%'; $('progressPct').textContent = pct + '%';
    $('progressTrack').setAttribute('aria-valuenow', pct);
    var sl = $('pageSlider'); if (sl) { sl.max = String(N); sl.value = String(L); }
    var shift = 0; if (!S.single) { if (L === 0) shift = -25; else if (v.length === 1 && R === N) shift = 25; }
    $('book').style.transform = shift ? 'translateX(' + shift + '%)' : '';
    var atStart = L <= 0, atEnd = R >= N;
    $('btnPrev').disabled = atStart; $('sidePrev').disabled = atStart;
    $('btnNext').disabled = atEnd; $('sideNext').disabled = atEnd;
    document.querySelectorAll('.thumb').forEach(function (t) { t.classList.toggle('active', v.indexOf(+t.getAttribute('data-p')) >= 0); });
    var k = L > 0 ? E.sectionIndex(E.lang, L) : -1;
    document.querySelectorAll('.toc-item').forEach(function (t) { t.classList.toggle('active', +t.getAttribute('data-k') === k); });
    var a = document.querySelector('.toc-item.active'); if (a && a.scrollIntoView && $('paneToc').classList.contains('on')) { try { a.scrollIntoView({ block: 'nearest' }); } catch (e) { /* ignore */ } }
    var th = document.querySelector('.thumb.active'); if (th && $('paneThumbs').classList.contains('on')) { try { th.scrollIntoView({ block: 'nearest' }); } catch (e) { /* ignore */ } }
  }
  E.updateUI = updateUI;

  /* ---------- highlights ---------- */
  var HL = {};
  E.setHighlights = function (map) { HL = map || {}; E.applyHighlights(); };
  E.applyHighlights = function () {
    document.querySelectorAll('.page .hl').forEach(function (h) {
      var pg = h.closest('.page'); if (!pg) return; var p = +pg.getAttribute('data-i');
      var rects = HL[p]; var html = '';
      if (rects) rects.forEach(function (r) { html += '<i class="' + (r.cur ? 'cur' : '') + '" style="left:' + r.x + '%;top:' + r.y + '%;width:' + r.w + '%;height:' + r.h + '%"></i>'; });
      h.innerHTML = html;
    });
  };

  /* ---------- pointer gestures on #shield (touch swipe, pinch, pan) ---------- */
  (function gestures() {
    var shield = $('shield'), ptrs = {}, n = 0, g = null, lastTap = { t: 0, x: 0, y: 0 };
    function dist() { var k = Object.keys(ptrs); var a = ptrs[k[0]], b = ptrs[k[1]]; return Math.hypot(a.x - b.x, a.y - b.y); }
    shield.addEventListener('pointerdown', function (e) {
      try { shield.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY }; n = Object.keys(ptrs).length;
      if (n === 2) { g = { mode: 'pinch', d0: dist(), z0: S.zoom }; }
      else if (n === 1) { g = { mode: 'drag', x0: e.clientX, y0: e.clientY, t0: Date.now(), px: S.panX, py: S.panY, type: e.pointerType, moved: 0 }; if (S.zoom > 1.001) shield.classList.add('grab'); }
    });
    shield.addEventListener('pointermove', function (e) {
      if (!ptrs[e.pointerId]) return; ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (!g) return;
      if (g.mode === 'pinch' && n >= 2) { E.setZoom(g.z0 * dist() / g.d0); return; }
      if (g.mode === 'drag' && n === 1) {
        var dx = e.clientX - g.x0, dy = e.clientY - g.y0; g.moved = Math.max(g.moved, Math.hypot(dx, dy));
        if (S.zoom > 1.001) { S.panX = g.px + dx; S.panY = g.py + dy; clampPan(); applyPan(); }
      }
    });
    function up(e) {
      if (!ptrs[e.pointerId]) return; var x = e.clientX, y = e.clientY; delete ptrs[e.pointerId]; n = Object.keys(ptrs).length;
      shield.classList.remove('grab');
      if (g && g.mode === 'drag' && n === 0 && e.type === 'pointerup') {
        var dx = x - g.x0, dy = y - g.y0, dt = Date.now() - g.t0;
        if (g.type !== 'mouse') {
          if (g.moved < 10 && dt < 350) {
            var now = Date.now();
            if (now - lastTap.t < 320 && Math.hypot(x - lastTap.x, y - lastTap.y) < 40) { E.toggleZoom(); lastTap.t = 0; }
            else { lastTap = { t: now, x: x, y: y }; }
          } else if (S.zoom <= 1.001 && Math.abs(dx) > 45 && Math.abs(dx) > 1.4 * Math.abs(dy) && dt < 800) {
            if (dx < 0) E.next(); else E.prev();
          }
        }
      }
      if (n === 0) g = null; else if (n === 1) { var k = Object.keys(ptrs)[0]; g = { mode: 'drag', x0: ptrs[k].x, y0: ptrs[k].y, t0: Date.now(), px: S.panX, py: S.panY, type: 'touch', moved: 99 }; }
    }
    shield.addEventListener('pointerup', up); shield.addEventListener('pointercancel', up);
    shield.addEventListener('dblclick', function () { E.toggleZoom(); });
    var vp = $('viewport');
    vp.addEventListener('dblclick', function (e) { if (e.target.closest('.side')) return; E.toggleZoom(); });
    vp.addEventListener('wheel', function (e) {
      e.preventDefault();
      var dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      E.zoomMul(Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0016)));
    }, { passive: false });
  })();

  /* ---------- init / language switch ---------- */
  function showLoading(msg) { $('loading').hidden = false; if (msg) $('loadingMsg').textContent = msg; }
  function hideLoading() { $('loading').hidden = true; }
  function showError(msg, retry) {
    hideLoading(); $('errorMsg').textContent = msg; $('errorBox').hidden = false;
    $('errorRetry').onclick = function () { $('errorBox').hidden = true; retry(); };
  }

  E.init = function (lang, startPage) {
    E.lang = lang; E.applyI18n(); showLoading(E.t('loading'));
    return loadDoc(lang).then(function (doc) {
      S.N = doc.numPages; window.EB_N = S.N;
      return doc.getPage(1).then(function (pg) { var v = pg.view; S.ratio = (v[3] - v[1]) / (v[2] - v[0]); });
    }).then(function () {
      buildToc(); buildThumbs(); buildBook(startPage || 0);
      var need = [1]; var v = E.visible(); v.forEach(function (p) { if (p > 0 && need.indexOf(p) < 0) need.push(p); });
      var all = Promise.all(need.map(function (p) { return renderPage(lang, p).catch(function () { }); }));
      var timeout = new Promise(function (r) { setTimeout(r, 9000); });
      return Promise.race([all, timeout]);
    }).then(function () { hideLoading(); emit(); })
      .catch(function (err) { console.error(err); showError(E.t('errPdf'), function () { E.init(lang, startPage); }); });
  };

  E.switchLanguage = function (to) {
    if (to === E.lang) return Promise.resolve();
    var from = E.lang, pos = E.visible()[0] || 0, target = E.mapPage(from, to, pos);
    showLoading(E.t('loading'));
    E.lang = to; E.LangPref.save(to); E.applyI18n(); S.errShown = false; S.state = 'read'; S.pending = null;
    if (E.clearSearch) E.clearSearch(true);
    return loadDoc(to).then(function (doc) {
      S.N = doc.numPages; window.EB_N = S.N;
      return doc.getPage(1).then(function (pg) { var v = pg.view; S.ratio = (v[3] - v[1]) / (v[2] - v[0]); });
    }).then(function () {
      buildToc(); buildThumbs(); buildBook(target); if (S.canSave) E.Pos.save(to, E.visible()[0] || 0);
      var v = E.visible(); return Promise.all(v.filter(function (p) { return p > 0; }).map(function (p) { return renderPage(to, p).catch(function () { }); }));
    }).then(function () { hideLoading(); emit(); E.toast(E.t('langChanged')); if (E.rerunSearch) E.rerunSearch(); })
      .catch(function (err) {
        console.error(err); E.lang = from; E.LangPref.save(from); E.applyI18n();
        showError(E.t('errPdf'), function () { E.switchLanguage(to); });
      });
  };

  /* resize handling */
  if (window.ResizeObserver) new ResizeObserver(function () { E.relayout(); }).observe($('viewport'));
  window.addEventListener('resize', E.relayout);
  window.addEventListener('orientationchange', E.relayout);
})();
