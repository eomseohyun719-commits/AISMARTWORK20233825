/* language.js — UI strings (ko/en), language state, page mapping between the two PDFs */
(function () {
  var E = window.EB = window.EB || {};

  var I18N = {
    ko: {
      title: '배송기사 이탈 예측 및 맞춤형 리텐션 전략 보고서',
      toc: '목차', thumbs: '미리보기', search: '검색', bookmarks: '북마크',
      zoomIn: '확대 (+)', zoomOut: '축소 (-)', resetZoom: '원래 크기로 복원 (0)', fit: '화면에 맞추기',
      fullscreen: '전체 화면 (F)', exitFullscreen: '전체 화면 종료 (Esc)', langSwitch: 'English로 보기',
      langLabel: 'EN', prev: '이전 페이지', next: '다음 페이지', close: '닫기',
      progress: '읽기 진행률', cover: '표지', coverShort: '표지',
      loading: '전자책을 준비하는 중입니다…', loadingN: '페이지 준비 중… {n} / {t}',
      retry: '다시 시도',
      searchPh: '단어 또는 문장을 검색하세요', searchNone: '검색 결과가 없습니다.',
      searchCount: '검색 결과 <b>{n}</b>건 · {p}개 페이지', searchPos: '{i} / {n}',
      searchBusy: '본문을 검색하는 중…', searchHint: '2글자 이상 입력하세요. 그림 안의 글자는 검색되지 않습니다.',
      searchNoText: '이 PDF에서 텍스트를 읽지 못했습니다. (이미지로만 구성된 페이지는 OCR 없이는 검색할 수 없습니다.)',
      bmAdd: '현재 페이지 북마크 추가', bmRemove: '현재 페이지 북마크 해제',
      bmNone: '저장된 북마크가 없습니다.', bmAdded: '{p}쪽을 북마크했습니다.', bmRemoved: '북마크를 해제했습니다.',
      bmCover: '표지는 북마크할 수 없습니다.', bmDel: '삭제', bmPage: '{p}쪽',
      resumeTitle: '이어 읽기', resumeMsg: '마지막으로 읽던 <b>{p}쪽</b>{s}이(가) 저장되어 있습니다.<br>이어서 읽으시겠습니까?',
      resumeYes: '이어 읽기', resumeNo: '처음부터',
      errPdf: 'PDF 파일을 불러오지 못했습니다. 네트워크 연결을 확인한 뒤 다시 시도해 주세요.',
      errPdfPage: '일부 페이지를 그리지 못했습니다. 새로고침 후에도 반복되면 파일을 교체해 주세요.',
      errStorage: '브라우저 저장소를 사용할 수 없어 북마크·읽던 위치가 이 탭에서만 유지됩니다.',
      invalidPage: '1 ~ {n} 사이의 페이지 번호를 입력해 주세요.',
      langChanged: '한국어 본문으로 전환했습니다.', pageWord: '쪽', ofWord: '/', coverTitle: '표지'
    },
    en: {
      title: 'Driver Attrition Prediction & Tailored Retention Strategy Report',
      toc: 'Contents', thumbs: 'Pages', search: 'Search', bookmarks: 'Bookmarks',
      zoomIn: 'Zoom in (+)', zoomOut: 'Zoom out (-)', resetZoom: 'Reset zoom (0)', fit: 'Fit to screen',
      fullscreen: 'Full screen (F)', exitFullscreen: 'Exit full screen (Esc)', langSwitch: '한국어로 보기',
      langLabel: '한국어', prev: 'Previous page', next: 'Next page', close: 'Close',
      progress: 'Reading progress', cover: 'Cover', coverShort: 'Cover',
      loading: 'Preparing the e-book…', loadingN: 'Preparing pages… {n} / {t}',
      retry: 'Try again',
      searchPh: 'Search words or sentences', searchNone: 'No results found.',
      searchCount: '<b>{n}</b> result(s) · {p} page(s)', searchPos: '{i} / {n}',
      searchBusy: 'Searching the text…', searchHint: 'Enter at least 2 characters. Text inside figures is not searchable.',
      searchNoText: 'No text could be read from this PDF. (Image-only pages cannot be searched without OCR.)',
      bmAdd: 'Bookmark this page', bmRemove: 'Remove bookmark from this page',
      bmNone: 'No bookmarks saved yet.', bmAdded: 'Page {p} bookmarked.', bmRemoved: 'Bookmark removed.',
      bmCover: 'The cover cannot be bookmarked.', bmDel: 'Delete', bmPage: 'p. {p}',
      resumeTitle: 'Continue reading', resumeMsg: 'You were last reading <b>page {p}</b>{s}.<br>Would you like to continue from there?',
      resumeYes: 'Continue', resumeNo: 'Start over',
      errPdf: 'The PDF could not be loaded. Please check your connection and try again.',
      errPdfPage: 'Some pages could not be drawn. If this persists after reloading, please replace the file.',
      errStorage: 'Browser storage is unavailable, so bookmarks and reading position last only for this tab.',
      invalidPage: 'Enter a page number between 1 and {n}.',
      langChanged: 'Switched to the English edition.', pageWord: 'p.', ofWord: '/', coverTitle: 'Cover'
    }
  };

  E.lang = 'ko';
  E.t = function (k, v) {
    var s = (I18N[E.lang] && I18N[E.lang][k]) || I18N.ko[k] || k;
    if (v) Object.keys(v).forEach(function (x) { s = s.replace('{' + x + '}', v[x]); });
    return s;
  };

  E.applyI18n = function () {
    document.documentElement.lang = E.lang;
    document.title = E.t('title');
    document.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = E.t(el.getAttribute('data-i18n')); });
    document.querySelectorAll('[data-i18n-title]').forEach(function (el) {
      var t = E.t(el.getAttribute('data-i18n-title')); el.title = t; el.setAttribute('aria-label', t);
    });
    document.querySelectorAll('[data-i18n-ph]').forEach(function (el) { el.placeholder = E.t(el.getAttribute('data-i18n-ph')); });
    var ll = document.getElementById('langLabel'); if (ll) ll.textContent = E.t('langLabel');
    var fs = document.getElementById('btnFull');
    if (fs) { var t = E.t(document.body.classList.contains('fs') ? 'exitFullscreen' : 'fullscreen'); fs.title = t; fs.setAttribute('aria-label', t); }
  };

  /* TOC data for a language */
  E.tocOf = function (lang) { return (window.EB_TOC && window.EB_TOC[lang] && window.EB_TOC[lang].toc) || []; };
  E.sectionIndex = function (lang, page) {
    var toc = E.tocOf(lang), k = -1;
    for (var i = 0; i < toc.length; i++) { if (toc[i].p <= page) k = i; }
    return k;
  };
  E.sectionTitle = function (lang, page) {
    var k = E.sectionIndex(lang, page); if (k < 0) return '';
    var toc = E.tocOf(lang), t = toc[k];
    if (t.l === 2) { for (var j = k; j >= 0; j--) { if (toc[j].l === 1) { return toc[j].t.replace(/^\d+\.\s*/, '') + ' › ' + t.t; } } }
    return t.t;
  };

  /* Map a page of one language edition to the same reading position in the other edition. */
  E.mapPage = function (from, to, page) {
    if (page <= 0 || from === to) return page;
    var a = E.tocOf(from), b = E.tocOf(to), nA = window.EB_TOC[from].pages, nB = window.EB_TOC[to].pages;
    var k = E.sectionIndex(from, page); if (k < 0 || !b[k]) return Math.min(page, nB);
    var a0 = a[k].p, a1 = nA + 1; for (var i = k + 1; i < a.length; i++) { if (a[i].p > a0) { a1 = a[i].p; break; } }
    var b0 = b[k].p, b1 = nB + 1; for (var j = k + 1; j < b.length; j++) { if (b[j].p > b0) { b1 = b[j].p; break; } }
    var f = a1 > a0 ? (page - a0) / (a1 - a0) : 0;
    var t = b0 + Math.floor(f * Math.max(1, b1 - b0));
    return Math.max(1, Math.min(nB, t));
  };
})();
