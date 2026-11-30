/* charts.js — Interactive SVG charts with tooltips, legend toggles, and responsive sizing */
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var tooltipEl = null;

  function ensureTooltip() {
    if (tooltipEl) return tooltipEl;
    tooltipEl = document.createElement('div');
    tooltipEl.className = 'chart-tooltip';
    tooltipEl.setAttribute('role', 'status');
    document.body.appendChild(tooltipEl);
    document.addEventListener('pointerdown', function (e) {
      if (!e.target.closest('.chart-bar') && !e.target.closest('.chart-node')) hideTip();
    });
    return tooltipEl;
  }

  function showTip(evt, html) {
    var t = ensureTooltip();
    t.innerHTML = html;
    t.classList.add('show');
    var x = evt.clientX || (evt.touches && evt.touches[0] && evt.touches[0].clientX) || 200;
    var y = evt.clientY || (evt.touches && evt.touches[0] && evt.touches[0].clientY) || 200;
    var pad = 14;
    var rect = t.getBoundingClientRect();
    var left = Math.min(window.innerWidth - rect.width - pad, Math.max(pad, x + 14));
    var top = y - rect.height - 14;
    if (top < pad) top = Math.min(window.innerHeight - rect.height - pad, y + 18);
    t.style.left = left + 'px';
    t.style.top = top + 'px';
  }

  function hideTip() {
    if (tooltipEl) tooltipEl.classList.remove('show');
  }

  function el(tag, attrs, text) {
    var node = document.createElementNS(NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    }
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function bindTip(node, htmlBuilder) {
    node.setAttribute('tabindex', '0');
    node.addEventListener('pointerenter', function (e) { showTip(e, htmlBuilder()); });
    node.addEventListener('pointermove', function (e) { showTip(e, htmlBuilder()); });
    node.addEventListener('pointerleave', hideTip);
    node.addEventListener('click', function (e) { showTip(e, htmlBuilder()); });
    node.addEventListener('focus', function () {
      var r = node.getBoundingClientRect();
      showTip({ clientX: r.left + r.width / 2, clientY: r.top }, htmlBuilder());
    });
    node.addEventListener('blur', hideTip);
  }

  /* ---------- 1. Attrition Breakdown Chart (Tabs: Tenure / Employment / Region) ---------- */
  function renderAttritionChart(host) {
    if (!host || !window.PROJECT_DATA) return;
    var data = window.PROJECT_DATA.attritionBreakdown;
    var mode = 'tenure';

    host.innerHTML =
      '<div class="chart-head">' +
        '<div>' +
          '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">' +
            '<h3 class="chart-title">집단별 6개월 이탈률 비교</h3>' +
            '<span class="badge badge-obs">관측값</span>' +
          '</div>' +
          '<span class="chart-unit">단위: % (전체 3,000명 기준 평균 27.53% 점선 표시)</span>' +
        '</div>' +
        '<div class="chart-controls">' +
          '<button type="button" class="chart-tab active" data-mode="tenure">근속기간별</button>' +
          '<button type="button" class="chart-tab" data-mode="employment">고용형태별</button>' +
          '<button type="button" class="chart-tab" data-mode="region">권역별</button>' +
        '</div>' +
      '</div>' +
      '<div class="chart-stage" data-stage></div>' +
      '<p class="chart-insight" data-insight></p>';

    var stage = host.querySelector('[data-stage]');
    var insight = host.querySelector('[data-insight]');

    function draw() {
      var rows = data[mode];
      var W = 560, H = 265, pl = 48, pr = 18, pt = 22, pb = 42;
      var cw = W - pl - pr, ch = H - pt - pb;
      var maxY = 45;
      var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart-svg' });

      [0, 10, 20, 30, 40].forEach(function (v) {
        var y = pt + ch - (v / maxY) * ch;
        svg.appendChild(el('line', { x1: pl, y1: y, x2: W - pr, y2: y, stroke: '#263142', 'stroke-dasharray': v === 0 ? '' : '3 4' }));
        svg.appendChild(el('text', { x: pl - 8, y: y + 4, 'text-anchor': 'end', fill: '#727E92', 'font-size': '11' }, v + '%'));
      });

      // Overall average dashed line (27.53%)
      var avgY = pt + ch - (27.53 / maxY) * ch;
      svg.appendChild(el('line', { x1: pl, y1: avgY, x2: W - pr, y2: avgY, stroke: '#4C8DFF', 'stroke-width': '1.5', 'stroke-dasharray': '5 4' }));
      svg.appendChild(el('text', { x: W - pr, y: avgY - 6, 'text-anchor': 'end', fill: '#8AB6FF', 'font-size': '10.5', 'font-weight': '700' }, '전체 평균 27.53%'));

      var step = cw / rows.length;
      var bw = Math.min(54, step * 0.56);

      rows.forEach(function (r, idx) {
        var cx = pl + step * (idx + 0.5);
        var bh = (r.rate / maxY) * ch;
        var y = pt + ch - bh;
        var isHigh = r.rate >= 30;
        var fill = isHigh ? '#E31837' : '#4C8DFF';
        var bar = el('rect', {
          x: cx - bw / 2, y: y, width: bw, height: bh, rx: 6,
          fill: fill, class: 'chart-bar', opacity: '0.92'
        });
        bindTip(bar, function () {
          return '<strong>' + r.label + '</strong>' +
            '이탈률: <b>' + r.rate.toFixed(2) + '%</b> (' + r.attrited + ' / ' + r.total + '명)<br>' +
            '<span style="color:#A7B0BF">' + r.note + '</span>';
        });
        svg.appendChild(bar);
        svg.appendChild(el('text', { x: cx, y: y - 7, 'text-anchor': 'middle', fill: '#F4F6FA', 'font-size': '11.5', 'font-weight': '700' }, r.rate.toFixed(1) + '%'));
        svg.appendChild(el('text', { x: cx, y: H - 16, 'text-anchor': 'middle', fill: '#A7B0BF', 'font-size': '11.5' }, r.label));
      });

      stage.innerHTML = '';
      stage.appendChild(svg);

      var notes = {
        tenure: '<b>핵심 해석:</b> 입사 0–3개월 신입 이탈률은 <b>36.62%</b>로 25개월 이상(18.26%)의 2배 수준이며, 특히 위탁 신입은 <b>51.80%</b>가 초기 3개월 내 이탈했습니다.',
        employment: '<b>핵심 해석:</b> 위탁 기사 이탈률(<b>37.51%</b>)이 직고용(20.30%)보다 +17.21%p 높으며 통계적으로 매우 유의합니다(χ²=107.66, p=3.19×10⁻²⁵).',
        region: '<b>핵심 해석:</b> 호남 권역(34.32%)이 가장 높게 나타났으나 전체 권역 차이는 통계적 유의수준(p=0.2609)에 도달하지 않았습니다.'
      };
      insight.innerHTML = notes[mode];
    }

    host.querySelectorAll('.chart-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        mode = btn.getAttribute('data-mode');
        host.querySelectorAll('.chart-tab').forEach(function (b) { b.classList.toggle('active', b === btn); });
        draw();
      });
    });
    draw();
  }

  /* ---------- 2. Risk Factors Horizontal Bar Chart (Linear SHAP vs Top-3 Frequency) ---------- */
  function renderFactorsChart(host) {
    if (!host || !window.PROJECT_DATA) return;
    var items = window.PROJECT_DATA.riskFactors;
    var metric = 'shap';

    host.innerHTML =
      '<div class="chart-head">' +
        '<div>' +
          '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">' +
            '<h3 class="chart-title">상위 10% 고위험군 핵심 이탈 요인</h3>' +
            '<span class="badge badge-pred">모델 예측 · SHAP</span>' +
          '</div>' +
          '<span class="chart-unit">OOF 상위 300명 기준 평균 SHAP 기여도 및 Top-3 위험요인 빈도</span>' +
        '</div>' +
        '<div class="chart-controls">' +
          '<button type="button" class="chart-tab active" data-m="shap">평균 SHAP 기여</button>' +
          '<button type="button" class="chart-tab" data-m="freq">Top-3 빈도(%)</button>' +
        '</div>' +
      '</div>' +
      '<div class="chart-stage" data-stage></div>' +
      '<p class="chart-insight"><b>핵심 해석:</b> 상위 10% 위험군(300명)의 위험 점수를 가장 크게 끌어올린 요인은 <b>낮은 직무만족도(+0.494)</b>와 <b>12개월 산재·부상(+0.318)</b>이며, 두 요인이 고위험 요인으로 반복 중첩됩니다.</p>';

    var stage = host.querySelector('[data-stage]');

    function draw() {
      var sorted = items.slice().sort(function (a, b) {
        return metric === 'shap' ? b.shapTop10 - a.shapTop10 : b.top3Freq - a.top3Freq;
      });
      var W = 560, rowH = 31, pt = 10, pb = 14, pl = 160, pr = 64;
      var H = pt + pb + sorted.length * rowH;
      var cw = W - pl - pr;
      var maxV = metric === 'shap' ? 0.55 : 75;
      var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart-svg' });

      sorted.forEach(function (d, idx) {
        var val = metric === 'shap' ? d.shapTop10 : d.top3Freq;
        var y = pt + idx * rowH + 4;
        var bw = (val / maxV) * cw;
        var fill = idx < 2 ? '#E31837' : '#4C8DFF';

        svg.appendChild(el('text', { x: pl - 10, y: y + 15, 'text-anchor': 'end', fill: '#D5E0F2', 'font-size': '11.5', 'font-weight': '600' }, d.name));
        svg.appendChild(el('rect', { x: pl, y: y + 2, width: cw, height: 18, rx: 5, fill: '#101722' }));
        var bar = el('rect', { x: pl, y: y + 2, width: bw, height: 18, rx: 5, fill: fill, class: 'chart-bar', opacity: '0.92' });

        bindTip(bar, function () {
          return '<strong>' + d.name + '</strong>' +
            '상위 10% 평균 SHAP: <b>+' + d.shapTop10.toFixed(4) + '</b><br>' +
            'Top-3 위험요인 빈도: <b>' + d.top3Freq.toFixed(1) + '%</b><br>' +
            '상위 10% 평균 ' + d.top10Avg + ' vs 나머지 ' + d.restAvg;
        });

        svg.appendChild(bar);
        var txt = metric === 'shap' ? '+' + val.toFixed(3) : val.toFixed(1) + '%';
        svg.appendChild(el('text', { x: pl + bw + 8, y: y + 15, fill: '#F4F6FA', 'font-size': '11.5', 'font-weight': '700' }, txt));
      });

      stage.innerHTML = '';
      stage.appendChild(svg);
    }

    host.querySelectorAll('.chart-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        metric = btn.getAttribute('data-m');
        host.querySelectorAll('.chart-tab').forEach(function (b) { b.classList.toggle('active', b === btn); });
        draw();
      });
    });
    draw();
  }

  /* ---------- 3. What-if Sensitivity Grouped Chart (Legend Toggleable) ---------- */
  function renderWhatIfChart(host) {
    if (!host || !window.PROJECT_DATA) return;
    var rows = window.PROJECT_DATA.whatIfScenarios;
    var visible = { all: true, top10: true };

    host.innerHTML =
      '<div class="chart-head">' +
        '<div>' +
          '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">' +
            '<h3 class="chart-title">근무환경 개선 What-if 시뮬레이션</h3>' +
            '<span class="badge badge-sim">시뮬레이션 · 민감도</span>' +
          '</div>' +
          '<span class="chart-unit">보정 확률 기준 (실제 인과효과가 아닌 모델 민감도 변화, %p)</span>' +
        '</div>' +
        '<div class="chart-legend">' +
          '<button type="button" class="legend-item" data-s="all"><span class="legend-dot" style="background:#4C8DFF"></span>전체 (3,000명)</button>' +
          '<button type="button" class="legend-item" data-s="top10"><span class="legend-dot" style="background:#E31837"></span>상위 10% (300명)</button>' +
        '</div>' +
      '</div>' +
      '<div class="chart-stage" data-stage></div>' +
      '<p class="chart-insight"><b>핵심 해석:</b> 단일 시나리오 중 <b>주당 휴무 +1일</b>(-6.04%p / 상위 10% -9.97%p)과 <b>근무시간 -1시간</b>(-5.34%p)의 민감도가 가장 크며, 두 정책은 운영 충돌로 동시 배정에서 제외했습니다.</p>';

    var stage = host.querySelector('[data-stage]');

    function draw() {
      var W = 560, H = 280, pl = 44, pr = 14, pt = 18, pb = 62;
      var cw = W - pl - pr, ch = H - pt - pb;
      var maxY = 80;
      var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart-svg' });

      [0, 20, 40, 60, 80].forEach(function (v) {
        var y = pt + ch - (v / maxY) * ch;
        svg.appendChild(el('line', { x1: pl, y1: y, x2: W - pr, y2: y, stroke: '#263142', 'stroke-dasharray': v === 0 ? '' : '3 4' }));
        svg.appendChild(el('text', { x: pl - 6, y: y + 4, 'text-anchor': 'end', fill: '#727E92', 'font-size': '10.5' }, v + '%'));
      });

      var step = cw / rows.length;
      var activeCount = (visible.all ? 1 : 0) + (visible.top10 ? 1 : 0);
      var bw = activeCount === 2 ? Math.min(20, step * 0.34) : Math.min(34, step * 0.5);

      rows.forEach(function (r, idx) {
        var cx = pl + step * (idx + 0.5);
        var xAll = activeCount === 2 ? cx - bw - 2 : cx - bw / 2;
        var xTop = activeCount === 2 ? cx + 2 : cx - bw / 2;

        if (visible.all) {
          var bh1 = (r.allRate / maxY) * ch;
          var b1 = el('rect', { x: xAll, y: pt + ch - bh1, width: bw, height: bh1, rx: 4, fill: '#4C8DFF', class: 'chart-bar' });
          bindTip(b1, function () {
            return '<strong>' + r.label + ' (전체)</strong>' +
              '예측 이탈확률: <b>' + r.allRate.toFixed(2) + '%</b> (' + (r.deltaAll ? r.deltaAll.toFixed(2) + '%p' : '기준선') + ')<br>' +
              '<span style="color:#A7B0BF">조건: ' + r.change + '</span>';
          });
          svg.appendChild(b1);
        }

        if (visible.top10) {
          var bh2 = (r.top10Rate / maxY) * ch;
          var b2 = el('rect', { x: xTop, y: pt + ch - bh2, width: bw, height: bh2, rx: 4, fill: '#E31837', class: 'chart-bar' });
          bindTip(b2, function () {
            return '<strong>' + r.label + ' (상위 10%)</strong>' +
              '예측 이탈확률: <b>' + r.top10Rate.toFixed(2) + '%</b> (' + (r.deltaTop10 ? r.deltaTop10.toFixed(2) + '%p' : '기준선') + ')<br>' +
              '<span style="color:#A7B0BF">조건: ' + r.change + '</span>';
          });
          svg.appendChild(b2);
        }

        var labelParts = r.label.split(' ');
        labelParts.slice(0, 2).forEach(function (part, li) {
          svg.appendChild(el('text', {
            x: cx, y: H - 36 + li * 13, 'text-anchor': 'middle', fill: '#A7B0BF', 'font-size': '10'
          }, part));
        });
      });

      stage.innerHTML = '';
      stage.appendChild(svg);
    }

    host.querySelectorAll('.legend-item').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-s');
        if (visible[key] && !visible[key === 'all' ? 'top10' : 'all']) return;
        visible[key] = !visible[key];
        btn.classList.toggle('off', !visible[key]);
        draw();
      });
    });
    draw();
  }

  /* ---------- 4. Budget Optimization ROI & Net Savings Curve ---------- */
  function renderBudgetChart(host) {
    if (!host || !window.PROJECT_DATA) return;
    var rows = window.PROJECT_DATA.budgetOptimization;
    var show = { net: true, roi: true };

    host.innerHTML =
      '<div class="chart-head">' +
        '<div>' +
          '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">' +
            '<h3 class="chart-title">예산별 MILP 최적화 순절감액 &amp; ROI</h3>' +
            '<span class="badge badge-asm">비용·효과 가정</span>' +
          '</div>' +
          '<span class="chart-unit">종합 이탈비용 500만원/명 · 중간 정책 성공률 가정 기준</span>' +
        '</div>' +
        '<div class="chart-legend">' +
          '<button type="button" class="legend-item" data-s="net"><span class="legend-dot" style="background:#4C8DFF"></span>종합 순절감(만원)</button>' +
          '<button type="button" class="legend-item" data-s="roi"><span class="legend-dot" style="background:#E31837"></span>종합 ROI(%)</button>' +
        '</div>' +
      '</div>' +
      '<div class="chart-stage" data-stage></div>' +
      '<p class="chart-insight"><b>핵심 해석:</b> <b>1억 5,550만원</b>(P4+P3+P7 조합) 지점에서 종합 순절감이 <b>+1억 7,347.3만원(ROI +111.6%)</b>으로 정점을 찍으며, 전액 집행(4억 4,005만원) 시 순절감은 오히려 +2,080.6만원으로 급감합니다.</p>';

    var stage = host.querySelector('[data-stage]');

    function draw() {
      var W = 560, H = 280, pl = 62, pr = 46, pt = 24, pb = 54;
      var cw = W - pl - pr, ch = H - pt - pb;
      var maxNet = 20000;
      var maxRoi = 320;
      var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart-svg' });

      [0, 5000, 10000, 15000, 20000].forEach(function (v) {
        var y = pt + ch - (v / maxNet) * ch;
        svg.appendChild(el('line', { x1: pl, y1: y, x2: W - pr, y2: y, stroke: '#263142', 'stroke-dasharray': v === 0 ? '' : '3 4' }));
        svg.appendChild(el('text', { x: pl - 8, y: y + 4, 'text-anchor': 'end', fill: '#8AB6FF', 'font-size': '10.5' }, (v / 10000).toFixed(1) + '억'));
      });

      [0, 100, 200, 300].forEach(function (r) {
        var y = pt + ch - (r / maxRoi) * ch;
        svg.appendChild(el('text', { x: W - pr + 8, y: y + 4, fill: '#FF8B9D', 'font-size': '10.5' }, r + '%'));
      });

      var step = cw / rows.length;
      var bw = Math.min(44, step * 0.48);
      var linePts = [];

      rows.forEach(function (r, idx) {
        var cx = pl + step * (idx + 0.5);
        var bh = (r.netTotal / maxNet) * ch;
        var yBar = pt + ch - bh;
        if (show.net) {
          var bar = el('rect', {
            x: cx - bw / 2, y: yBar, width: bw, height: bh, rx: 5,
            fill: r.highlight ? '#38BDF8' : '#4C8DFF',
            opacity: r.highlight ? '1' : '0.78',
            class: 'chart-bar'
          });
          bindTip(bar, function () {
            return '<strong>' + r.label + '</strong>' +
              '집행 예산: <b>' + r.cost.toLocaleString('ko-KR') + '만원</b><br>' +
              '종합 순절감: <b>+' + r.netTotal.toLocaleString('ko-KR') + '만원</b><br>' +
              '종합 ROI: <b>+' + r.roiTotal.toFixed(1) + '%</b> · 방지 ' + r.prevented + '명<br>' +
              '<span style="color:#A7B0BF">구성: ' + r.mix + '</span>';
          });
          svg.appendChild(bar);
          svg.appendChild(el('text', { x: cx, y: yBar - 6, 'text-anchor': 'middle', fill: r.highlight ? '#38BDF8' : '#D5E0F2', 'font-size': '10.5', 'font-weight': '700' }, '+' + Math.round(r.netTotal / 100) / 100 + '억'));
        }
        var ry = pt + ch - (r.roiTotal / maxRoi) * ch;
        linePts.push([cx, ry, r]);

        svg.appendChild(el('text', { x: cx, y: H - 30, 'text-anchor': 'middle', fill: r.highlight ? '#fff' : '#A7B0BF', 'font-size': '10.5', 'font-weight': r.highlight ? '700' : '500' }, r.label.split(' ')[0]));
        svg.appendChild(el('text', { x: cx, y: H - 15, 'text-anchor': 'middle', fill: '#727E92', 'font-size': '10' }, (r.cost / 10000).toFixed(2) + '억'));
      });

      if (show.roi) {
        var d = linePts.map(function (p, idx) { return (idx === 0 ? 'M' : 'L') + p[0] + ' ' + p[1]; }).join(' ');
        svg.appendChild(el('path', { d: d, fill: 'none', stroke: '#E31837', 'stroke-width': '2.6' }));
        linePts.forEach(function (p) {
          var r = p[2];
          var dot = el('circle', { cx: p[0], cy: p[1], r: r.highlight ? 6.5 : 5, fill: '#E31837', stroke: '#080B12', 'stroke-width': '2', class: 'chart-bar chart-node' });
          bindTip(dot, function () {
            return '<strong>' + r.label + ' ROI</strong>' +
              '종합 ROI: <b>+' + r.roiTotal.toFixed(1) + '%</b><br>' +
              '직접비 ROI: <b>' + (r.roiDirect > 0 ? '+' : '') + r.roiDirect.toFixed(1) + '%</b>';
          });
          svg.appendChild(dot);
        });
      }

      stage.innerHTML = '';
      stage.appendChild(svg);
    }

    host.querySelectorAll('.legend-item').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-s');
        if (show[key] && !show[key === 'net' ? 'roi' : 'net']) return;
        show[key] = !show[key];
        btn.classList.toggle('off', !show[key]);
        draw();
      });
    });
    draw();
  }

  window.CR_CHARTS = {
    mountAll: function () {
      renderAttritionChart(document.getElementById('chart-attrition'));
      renderFactorsChart(document.getElementById('chart-factors'));
      renderWhatIfChart(document.getElementById('chart-whatif'));
      renderBudgetChart(document.getElementById('chart-budget'));
    }
  };

  document.addEventListener('DOMContentLoaded', function () {
    window.CR_CHARTS.mountAll();
  });
})();
