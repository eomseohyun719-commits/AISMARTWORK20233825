/* data.js — Single source of truth derived strictly from result.md & P3_driver_attrition.csv */
(function () {
  'use strict';

  window.PROJECT_DATA = {
    meta: {
      title: '쿠팡 배송기사 이탈 예측 및 맞춤형 리텐션 전략',
      dataset: 'P3_driver_attrition.csv',
      sampleSize: 3000,
      variablesCount: 17,
      attritedCount: 826,
      retainedCount: 2174,
      overallAttritionRate: 27.53,
      modelName: "로지스틱 회귀 (class_weight='balanced' + default 보정 병행)",
      disclaimer:
        '본 프로젝트의 수치는 제공된 가상 분석 데이터(P3_driver_attrition.csv, 3,000명)와 result.md 분석 결과서에 근거하며, 쿠팡의 공식 내부 현황이나 실측 성과가 아닙니다.'
    },

    kpis: [
      {
        id: 'total',
        label: '전체 분석 대상 / 6개월 이탈률',
        value: '27.53%',
        sub: '총 3,000명 중 826명 이탈 (재직 2,174명, 결측·중복 0건)',
        badgeType: 'obs',
        badgeText: '관측값',
        tone: 'blue'
      },
      {
        id: 'contract',
        label: '고용형태별 이탈률 격차',
        value: '37.51% vs 20.30%',
        sub: '위탁 기사(473/1,261명)가 직고용(353/1,739명) 대비 +17.21%p 높음',
        badgeType: 'obs',
        badgeText: '관측값',
        tone: 'red'
      },
      {
        id: 'rookie',
        label: '위탁 신입(≤3개월) 이탈률',
        value: '51.80%',
        sub: '위탁 신입 139명 중 72명 이탈 (전체 신입 36.62% / 325명)',
        badgeType: 'obs',
        badgeText: '관측값',
        tone: 'red'
      },
      {
        id: 'precision',
        label: '예측 모델 상위 10% 적중률',
        value: '78.33%',
        sub: '테스트셋(n=600) 상위 60명 중 47명 적중 (Lift 2.85배) · OOF 69.00%',
        badgeType: 'pred',
        badgeText: '모델 예측',
        tone: 'blue'
      },
      {
        id: 'budget',
        label: 'MILP 경제적 최적 예산',
        value: '1억 5,550만원',
        sub: '전체 패키지(4억 4,005만원)의 35.3% · 상위 300명 선별 집중',
        badgeType: 'asm',
        badgeText: '비용·효과 가정',
        tone: 'blue'
      },
      {
        id: 'roi',
        label: '예상 종합 순절감 / ROI',
        value: '+111.6%',
        sub: '예상 순절감 +1억 7,347.3만원 (예상 방지 65.79명, 중간 가정)',
        badgeType: 'asm',
        badgeText: '비용·효과 가정',
        tone: 'red'
      }
    ],

    attritionBreakdown: {
      employment: [
        { label: '위탁 기사', rate: 37.51, attrited: 473, total: 1261, note: '상위 10% 위험군의 80.0%(240명) 차지' },
        { label: '직고용 기사', rate: 20.30, attrited: 353, total: 1739, note: '상위 10% 위험군 내 60명(20.0%)' }
      ],
      tenure: [
        { label: '0–3개월', rate: 36.62, attrited: 119, total: 325, note: '위탁 신입 51.80% / 직고용 신입 25.27%' },
        { label: '4–6개월', rate: 32.45, attrited: 123, total: 379, note: '초기 적응 이후 점진 완화' },
        { label: '7–12개월', rate: 30.78, attrited: 229, total: 744, note: '중기 피로 누적 구간' },
        { label: '13–24개월', rate: 25.94, attrited: 242, total: 933, note: '전체 평균(27.53%) 하회 시작' },
        { label: '25개월+', rate: 18.26, attrited: 113, total: 619, note: '장기 근속 안정 집단' }
      ],
      region: [
        { label: '호남', rate: 34.32, attrited: 81, total: 236, note: '권역 중 이탈률 최고(p=0.2609)' },
        { label: '강원·제주', rate: 28.48, attrited: 45, total: 158, note: '신입 소표본(n=15) 이탈률 높음' },
        { label: '서울', rate: 27.56, attrited: 194, total: 704, note: '전체 평균(27.53%) 수준' },
        { label: '경기·인천', rate: 26.94, attrited: 291, total: 1080, note: '최대 인원 권역' },
        { label: '충청', rate: 26.27, attrited: 93, total: 354, note: '평균 소폭 하회' },
        { label: '영남', rate: 26.07, attrited: 122, total: 468, note: '권역 중 최저 이탈률' }
      ]
    },

    riskFactors: [
      { name: '직무 만족도 (저만족)', shapTop10: 0.4943, cohenD: -0.758, permRoc: 0.02506, top3Freq: 65.0, top10Avg: '2.51점', restAvg: '3.65점' },
      { name: '산재·부상 건수 (12개월)', shapTop10: 0.3178, cohenD: 0.419, permRoc: 0.01406, top3Freq: 35.3, top10Avg: '1.16건', restAvg: '0.36건' },
      { name: '일평균 근무시간 (장시간)', shapTop10: 0.2428, cohenD: 0.382, permRoc: 0.02945, top3Freq: 33.7, top10Avg: '10.53h', restAvg: '9.81h' },
      { name: '위탁 고용형태', shapTop10: 0.2183, cohenD: 0.378, permRoc: 0.00867, top3Freq: 31.0, top10Avg: '80.0%', restAvg: '37.8%' },
      { name: '경로 난이도 (고난도)', shapTop10: 0.1959, cohenD: 0.386, permRoc: 0.01553, top3Freq: 25.0, top10Avg: '7.32점', restAvg: '5.29점' },
      { name: '주당 휴무일 (저휴무)', shapTop10: 0.1683, cohenD: -0.336, permRoc: 0.01875, top3Freq: 40.7, top10Avg: '1.58일', restAvg: '1.98일' },
      { name: '관리자 면담 (면담 부족)', shapTop10: 0.1569, cohenD: -0.407, permRoc: 0.00777, top3Freq: 16.0, top10Avg: '0.99회', restAvg: '2.31회' },
      { name: '근속 개월 (단기 근속)', shapTop10: 0.1386, cohenD: -0.272, permRoc: 0.03187, top3Freq: 17.0, top10Avg: '11.4개월', restAvg: '16.7개월' }
    ],

    whatIfScenarios: [
      { label: '현행 기준선', change: '유지', allRate: 27.53, top10Rate: 69.90, deltaAll: 0, deltaTop10: 0 },
      { label: '야간비중 -10%p', change: '최소 0.01', allRate: 26.03, top10Rate: 67.93, deltaAll: -1.51, deltaTop10: -1.97 },
      { label: '경로난이도 -1.5점', change: '최소 1.0점', allRate: 25.35, top10Rate: 66.86, deltaAll: -2.18, deltaTop10: -3.04 },
      { label: '관리자 면담 +2회', change: '최대 10회', allRate: 23.54, top10Rate: 64.35, deltaAll: -4.00, deltaTop10: -5.56 },
      { label: '근무시간 -1시간', change: '최소 7.0h', allRate: 22.19, top10Rate: 62.23, deltaAll: -5.34, deltaTop10: -7.67 },
      { label: '주당 휴무 +1일', change: '최대 3일', allRate: 21.49, top10Rate: 59.93, deltaAll: -6.04, deltaTop10: -9.97 },
      { label: '복합 (휴무+근무+면담)', change: '동시 적용(참고)', allRate: 14.03, top10Rate: 45.33, deltaAll: -13.51, deltaTop10: -24.57 }
    ],

    budgetOptimization: [
      {
        label: '초긴축 (10% 상한)',
        cost: 4395,
        prevented: 34.68,
        netDirect: 3234.6,
        netTotal: 12945.0,
        roiTotal: 294.5,
        roiDirect: 73.6,
        mix: 'P4(283), P7(3)'
      },
      {
        label: '저예산 (30% 상한)',
        cost: 13195,
        prevented: 59.73,
        netDirect: -54.2,
        netTotal: 16670.4,
        roiTotal: 126.3,
        roiDirect: -0.4,
        mix: 'P4(283), P3(150), P7(44)'
      },
      {
        label: '경제적 최적점 (MILP)',
        cost: 15550,
        prevented: 65.79,
        netDirect: -1075.2,
        netTotal: 17347.3,
        roiTotal: 111.6,
        roiDirect: -6.9,
        mix: 'P4(284), P3(202), P7(44)',
        highlight: true
      },
      {
        label: '중예산 (방지극대화)',
        cost: 26395,
        prevented: 79.63,
        netDirect: -8876.9,
        netTotal: 13418.8,
        roiTotal: 50.8,
        roiDirect: -33.6,
        mix: 'P4(262), P3(219), P1(86), P7(44)+'
      },
      {
        label: '전액 집행 (100%)',
        cost: 44005,
        prevented: 92.17,
        netDirect: -23727.3,
        netTotal: 2080.6,
        roiTotal: 4.7,
        roiDirect: -53.9,
        mix: 'P1(260), P3(215), P6(47), P4(44)+'
      }
    ],

    policies: [
      {
        id: 'P4',
        name: '관리자 1:1 면담 강화',
        condition: '6개월 면담 3회 이하',
        cost: '15만원 / 6개월',
        successMid: '12% (7~18%)',
        roiTotal: '+300.0%',
        roiDirect: '+76.0%',
        priority: '1단계 즉시 착수',
        desc: '상위 위험군의 평균 면담은 0.99회(나머지 2.31회). 가장 낮은 비용으로 고충 조기 포착 및 이탈 완화 지원.'
      },
      {
        id: 'P7',
        name: '신입 온보딩·멘토링 강화',
        condition: '근속 3개월 이하 신입 전용',
        cost: '50만원 / 6개월',
        successMid: '24% (15~33%)',
        roiTotal: '+140.0%',
        roiDirect: '+5.6%',
        priority: '1단계 즉시 착수',
        desc: '위탁 신입 이탈률 51.80% 차단. 초기 1~3개월 단계적 물량·노선 적응(난이도 5.0 이하 권고) 및 2·4·8·12주차 체크인.'
      },
      {
        id: 'P3',
        name: '경로 난이도 조정·재배치',
        condition: '경로 난이도 5.5점 이상',
        cost: '45만원 / 6개월',
        successMid: '18% (10~25%)',
        roiTotal: '+100.0%',
        roiDirect: '-12.0%',
        priority: '2단계 최적 확장',
        desc: '신입 이탈자의 경로 난이도는 6.09점(재직 4.73점). 고난도 노선 편중을 완화해 부상과 피로도를 낮춤.'
      },
      {
        id: 'P5',
        name: '야간 근무 비중 조정',
        condition: '야간 근무 비중 0.35 이상',
        cost: '60만원 / 6개월',
        successMid: '15% (9~22%)',
        roiTotal: '+25.0%',
        roiDirect: '-45.0%',
        priority: '고효과 시나리오 확장',
        desc: '야간 피로 누적 및 건강 위험군 대상 교대·주간 전환 지원.'
      },
      {
        id: 'P1',
        name: '주당 휴무 확대',
        condition: '주당 휴무일 2일 이하 (P2와 동시 배정 금지)',
        cost: '90만원 / 6개월',
        successMid: '20% (12~28%)',
        roiTotal: '+11.1%',
        roiDirect: '-51.1%',
        priority: '3단계 파일럿 검증',
        desc: '단일 민감도 1위(-6.04%p). 대체 인력 비용이 커 산재·부상 다발자 중심 파일럿 검증 권장.'
      },
      {
        id: 'P6',
        name: '보상 구조 안정화 지원',
        condition: '성과급 ≥0.35 또는 월소득 ≤340만 또는 위탁',
        cost: '90만원 / 6개월',
        successMid: '18% (10~26%)',
        roiTotal: '0.0%',
        roiDirect: '-56.0%',
        priority: '3단계 파일럿 검증',
        desc: '동일 고용형태 내부에서는 저소득일수록 이탈 위험 상승(심슨의 역설). 소득 변동성 완화 파일럿.'
      },
      {
        id: 'P2',
        name: '일평균 근무시간 단축',
        condition: '일 근무시간 9.5시간 이상 (P1과 동시 배정 금지)',
        cost: '120만원 / 6개월',
        successMid: '22% (14~30%)',
        roiTotal: '-8.3%',
        roiDirect: '-59.7%',
        priority: '3단계 파일럿 검증',
        desc: '상위 위험군 평균 10.53시간 근무. 비용이 가장 높아 최상위 과부하 집단에 선별 파일럿 적용.'
      }
    ],

    modelsComparison: [
      { name: "LogReg (balanced) ★선정", set: 'CV (n=2,400)', p10: '70.00%', lift: '2.54', roc: '0.7613', pr: '0.5532', f1: '0.5634' },
      { name: "LogReg (balanced) ★선정", set: 'Test (n=600)', p10: '78.33%', lift: '2.85', roc: '0.7830', pr: '0.6264', f1: '0.5799', highlight: true },
      { name: 'LogReg (default)', set: 'CV (n=2,400)', p10: '68.75%', lift: '2.50', roc: '0.7621', pr: '0.5531', f1: '0.4462' },
      { name: 'LogReg (default)', set: 'Test (n=600)', p10: '78.33%', lift: '2.85', roc: '0.7835', pr: '0.6267', f1: '0.5038' },
      { name: 'GBDT (sklearn, d=2)', set: 'CV (n=2,400)', p10: '65.83%', lift: '2.39', roc: '0.7429', pr: '0.5275', f1: '0.3638' },
      { name: 'GBDT (sklearn, d=2)', set: 'Test (n=600)', p10: '78.33%', lift: '2.85', roc: '0.7801', pr: '0.6236', f1: '0.4398' },
      { name: 'DecisionTree (d=5)', set: 'CV (n=2,400)', p10: '57.92%', lift: '2.10', roc: '0.6909', pr: '0.4422', f1: '0.3436' },
      { name: 'DecisionTree (d=5)', set: 'Test (n=600)', p10: '58.33%', lift: '2.12', roc: '0.7097', pr: '0.4703', f1: '0.3937' }
    ],

    topDriversSample: [
      { rank: 1, id: 'CF21973', type: '위탁', tenure: 13, score: '0.976', prob: '0.940', factors: '낮은 직무만족도(+1.24), 장시간 근무(+0.55), 긴 통근(+0.54)', rec: '근무시간 단축 + 관리자 1:1 면담', cost: '135만' },
      { rank: 2, id: 'CF21188', type: '위탁', tenure: 13, score: '0.961', prob: '0.896', factors: '낮은 직무만족도(+1.06), 최근 산재·부상(+0.64), 장시간 근무(+0.57)', rec: '근무시간 단축 + 경로 난이도 조정', cost: '165만' },
      { rank: 3, id: 'CF21340', type: '위탁', tenure: 16, score: '0.961', prob: '0.902', factors: '최근 산재·부상(+1.23), 낮은 직무만족도(+0.63), 높은 경로 난이도(+0.50)', rec: '경로 난이도 조정 + 근무시간 단축', cost: '165만' },
      { rank: 4, id: 'CF22654', type: '위탁', tenure: 11, score: '0.958', prob: '0.900', factors: '낮은 직무만족도(+0.89), 최근 산재·부상(+0.63), 긴 통근(+0.54)', rec: '근무시간 단축 + 경로 난이도 조정', cost: '165만' },
      { rank: 5, id: 'CF21917', type: '위탁', tenure: 18, score: '0.957', prob: '0.897', factors: '낮은 직무만족도(+1.00), 장시간 근무(+0.72), 최근 산재·부상(+0.63)', rec: '근무시간 단축 + 관리자 1:1 면담', cost: '135만' }
    ],

    datasetFields: [
      { field: 'driver_id', desc: '배송기사 식별자 (예측 모델 특성에서 제외)', type: 'ID' },
      { field: 'employment_type', desc: '고용 형태 (위탁 1,261명 / 직고용 1,739명)', type: '범주형' },
      { field: 'age', desc: '연령 (평균 39.14세, 22~63세)', type: '수치형' },
      { field: 'tenure_months', desc: '근속 개월 (평균 16.17개월, 1~83개월)', type: '수치형' },
      { field: 'region', desc: '근무 권역 (서울, 경기·인천, 충청, 영남, 호남, 강원·제주)', type: '범주형' },
      { field: 'avg_daily_deliveries', desc: '일평균 배송 건수 (평균 240.60건)', type: '수치형' },
      { field: 'avg_daily_work_hours', desc: '일평균 근무 시간 (평균 9.89시간)', type: '수치형' },
      { field: 'weekly_days_off', desc: '주당 휴무일 수 (평균 1.94일, 1~3일)', type: '수치형' },
      { field: 'route_difficulty', desc: '경로 난이도 (1~10점, 평균 5.49점)', type: '수치형' },
      { field: 'night_shift_ratio', desc: '야간 근무 비중 (0.01~0.95, 평균 0.40)', type: '수치형' },
      { field: 'monthly_income_10k_krw', desc: '월 소득 (평균 360.80만원)', type: '수치형' },
      { field: 'incentive_ratio', desc: '성과급 비중 (평균 0.28)', type: '수치형' },
      { field: 'injury_count_12m', desc: '최근 12개월 산재·부상 건수 (평균 0.44건)', type: '수치형' },
      { field: 'commute_minutes', desc: '통근 시간 (평균 36.13분)', type: '수치형' },
      { field: 'manager_1on1_count_6m', desc: '최근 6개월 관리자 면담 횟수 (평균 2.18회)', type: '수치형' },
      { field: 'job_satisfaction', desc: '직무 만족도 (1~5점, 평균 3.54점)', type: '수치형' },
      { field: 'attrition_6m', desc: '목표변수: 6개월 이내 이탈 여부 (1: 이탈 826명 / 0: 재직 2,174명)', type: '타깃' }
    ]
  };
})();
