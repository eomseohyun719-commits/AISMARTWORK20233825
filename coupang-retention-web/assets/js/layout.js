/* layout.js — Shared Sticky Header, Mobile Drawer, Footer, and Scroll Reveal */
(function () {
  'use strict';

  var html = document.documentElement;
  var rootPrefix = (html.getAttribute('data-root') || '').replace(/\/?$/, '/');
  if (rootPrefix === '/') rootPrefix = '';
  var currentPage = html.getAttribute('data-page') || 'home';

  var navItems = [
    { id: 'home', label: 'PROJECT', href: rootPrefix + 'index.html' },
    { id: 'analysis', label: 'ANALYSIS', href: rootPrefix + 'analysis/index.html' },
    { id: 'ebook', label: 'E-BOOK', href: rootPrefix + 'report/index.html' },
    { id: 'motion', label: 'MOTION', href: rootPrefix + 'motion/index.html' },
    { id: 'about', label: 'ABOUT', href: rootPrefix + 'about/index.html' }
  ];

  function buildLinks(isMobile) {
    return navItems.map(function (item) {
      var active = item.id === currentPage ? ' active" aria-current="page' : '';
      return '<a class="nav-link' + active + '" href="' + item.href + '">' + item.label + '</a>';
    }).join('');
  }

  function mountHeader() {
    var host = document.getElementById('site-header-slot');
    if (!host) return;
    host.innerHTML =
      '<header class="site-header">' +
        '<div class="container header-inner">' +
          '<a class="brand" href="' + rootPrefix + 'index.html">' +
            '<span class="brand-mark" aria-hidden="true">CR</span>' +
            '<span class="brand-text">' +
              '<span class="brand-title">RETENTION ANALYTICS</span>' +
              '<span class="brand-sub">배송기사 이탈 예측 및 맞춤형 리텐션 프로젝트</span>' +
            '</span>' +
          '</a>' +
          '<div class="header-right">' +
            '<nav class="main-nav" aria-label="주요 메뉴">' + buildLinks(false) + '</nav>' +
            '<div id="header-audio-slot"></div>' +
            '<button type="button" class="menu-toggle" id="crMenuToggle" aria-expanded="false" aria-controls="crMobileDrawer" aria-label="메뉴 열기">' +
              '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>' +
            '</button>' +
          '</div>' +
        '</div>' +
      '</header>' +
      '<nav class="mobile-drawer" id="crMobileDrawer" aria-label="모바일 메뉴">' + buildLinks(true) + '</nav>';

    var toggle = document.getElementById('crMenuToggle');
    var drawer = document.getElementById('crMobileDrawer');
    if (toggle && drawer) {
      toggle.addEventListener('click', function () {
        var open = !drawer.classList.contains('open');
        drawer.classList.toggle('open', open);
        toggle.setAttribute('aria-expanded', String(open));
      });
      drawer.querySelectorAll('a').forEach(function (a) {
        a.addEventListener('click', function () {
          drawer.classList.remove('open');
          toggle.setAttribute('aria-expanded', 'false');
        });
      });
    }

    if (window.CR_AUDIO) {
      window.CR_AUDIO.init(document.getElementById('header-audio-slot'));
    }
  }

  function mountFooter() {
    var host = document.getElementById('site-footer-slot');
    if (!host) return;
    host.innerHTML =
      '<footer class="site-footer">' +
        '<div class="container">' +
          '<div class="footer-grid">' +
            '<div>' +
              '<h3 class="footer-title">쿠팡 배송기사 이탈 예측 및 맞춤형 리텐션 전략</h3>' +
              '<p style="margin:0 0 10px;line-height:1.65;">데이터 기반 인력 이탈 진단과 비용 최적화된 맞춤형 리텐션 전략을 경영진 보고 플랫폼 형태로 구현한 대학 개인 프로젝트 웹사이트입니다.</p>' +
              '<p style="margin:0;font-size:12px;color:var(--text-muted);">※ 본 사이트의 모든 수치는 제공된 분석 데이터(P3_driver_attrition.csv, 3,000명)와 result.md 분석 결과서에 근거하며, 쿠팡의 공식 제작물이나 실제 내부 수치가 아닙니다.</p>' +
            '</div>' +
            '<div>' +
              '<h4 class="footer-title" style="font-size:13.5px;">콘텐츠 페이지</h4>' +
              '<ul class="footer-links">' +
                '<li><a href="' + rootPrefix + 'index.html">메인 프로젝트 요약</a></li>' +
                '<li><a href="' + rootPrefix + 'analysis/index.html">상세 분석 결과 &amp; KPI</a></li>' +
                '<li><a href="' + rootPrefix + 'report/index.html">분석 보고서 E-BOOK (한/영)</a></li>' +
                '<li><a href="' + rootPrefix + 'motion/index.html">1분 Motion Effect 브리핑</a></li>' +
                '<li><a href="' + rootPrefix + 'about/index.html">데이터·방법론·출처 안내</a></li>' +
              '</ul>' +
            '</div>' +
            '<div>' +
              '<h4 class="footer-title" style="font-size:13.5px;">리소스 및 라이선스</h4>' +
              '<ul class="footer-links">' +
                '<li>데이터: P3_driver_attrition.csv (가상 분석 데이터)</li>' +
                '<li>E-book 엔진: PDF.js (Apache-2.0) · StPageFlip (MIT)</li>' +
                '<li>배경음악: Serene Breeze - Relaxing Piano Music (MP3)</li>' +
                '<li>표지 그래픽: 프로젝트 자체 제작 (cover.png)</li>' +
              '</ul>' +
            '</div>' +
          '</div>' +
          '<div class="footer-bottom">' +
            '<span>© 2026 Retention Analytics Portfolio Project · Built for Educational Evaluation</span>' +
            '<a href="' + rootPrefix + 'index.html" style="color:var(--accent-blue);font-weight:600;">메인 화면으로 이동 ↑</a>' +
          '</div>' +
        '</div>' +
      '</footer>';
  }

  function initReveal() {
    var nodes = document.querySelectorAll('.reveal');
    if (!nodes.length) return;
    if (!('IntersectionObserver' in window)) {
      nodes.forEach(function (n) { n.classList.add('visible'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    nodes.forEach(function (n) { io.observe(n); });
  }

  document.addEventListener('DOMContentLoaded', function () {
    mountHeader();
    mountFooter();
    initReveal();
  });
})();
