# 쿠팡 배송기사 이탈 예측 및 맞춤형 리텐션 전략 — 웹 보고 플랫폼

대학생 프로젝트 결과를 경영진 보고 플랫폼 형태로 시각화한 **무빌드(Zero-Build) 정적 웹사이트**입니다.  
GitHub에 업로드한 뒤 Netlify와 연동하거나 폴더를 Netlify에 직접 업로드하여 즉시 배포할 수 있습니다.

---

## 1. 프로젝트 구조

```text
coupang-retention-web/
├─ index.html                  # 메인 랜딩페이지 (Hero, 문제제기, 방법론, KPI·차트, 전략, 기대효과)
├─ analysis/index.html         # 상세 분석 결과 (인터랙티브 차트 4종, 모델 비교, SHAP Top5, MILP 최적화표)
├─ report/index.html           # 분석 보고서 E-BOOK (PDF.js + StPageFlip, 목차, 썸네일, 검색, 북마크, 한/영)
├─ motion/index.html           # 1분 Motion Effect 브리핑 (6장면 캔버스 + Web Audio + 한국어 TTS + 스크립트)
├─ about/index.html            # 프로젝트 안내, 데이터셋 17개 변수 명세, 출처·윤리 원칙
├─ assets/
│  ├─ audio/ambient-bg.wav     # 차분한 기업형 앰비언트 배경음악 (프로젝트 오리지널)
│  ├─ css/                     # tokens.css, global.css, charts.css
│  ├─ images/cover.png         # 보고서 표지 이미지
│  └─ js/                      # data.js, layout.js, audio-player.js, charts.js
├─ netlify.toml                # Netlify 빌드·헤더·리다이렉트 설정 (publish = ".")
└─ robots.txt
```

---

## 2. 로컬 실행 방법

PDF.js와 StPageFlip은 브라우저 보안 정책상 `file://`이 아닌 로컬 HTTP 서버에서 실행해야 합니다.

```bash
cd coupang-retention-web
python -m http.server 8000
```

브라우저에서 `http://localhost:8000`으로 접속하세요.

---

## 3. GitHub 업로드 및 Netlify 배포 가이드

### 방법 A: GitHub 연동 배포 (권장)
1. GitHub에서 새 저장소(예: `coupang-retention-web`)를 생성합니다.
2. `coupang-retention-web` 폴더 **내부 파일 전체**를 GitHub 저장소 루트에 업로드(웹 업로드 또는 `git push`)합니다.
3. [Netlify](https://app.netlify.com/)에 로그인 → **Add new site** → **Import an existing project** → GitHub 선택.
4. 방금 만든 저장소를 선택합니다.
5. 설정 확인 (`netlify.toml`이 자동 적용됩니다):
   - **Build command**: *(비워둠 — 빌드 과정 없음)*
   - **Publish directory**: `.`
6. **Deploy site**를 클릭하면 수십 초 내에 공개 URL이 생성됩니다.

### 방법 B: Netlify 수동 드래그 앤 드롭 (가장 빠름)
1. Netlify → **Add new site** → **Deploy manually** 선택.
2. `coupang-retention-web` 폴더를 화면에 끌어다 놓으면 즉시 배포됩니다.

---

## 4. 주요 기능 및 정책 안내

- **데이터 신뢰성**: 모든 수치(`3,000명`, `27.53%`, `위탁 37.51% vs 직고용 20.30%`, `위탁 신입 51.80%`, `Test 상위 10% 적중률 78.33%`, `MILP 최적 예산 1억 5,550만원 / ROI +111.6%`)는 `result.md` 및 `P3_driver_attrition.csv` 기준이며, **관측값 / 모델 예측 / 시뮬레이션 / 비용 가정**을 명확히 구분했습니다.
- **배경음악 정책**: 페이지 진입 시 자동 재생을 시도하며, 브라우저 정책으로 차단될 경우 우측 하단에 `배경음악 재생` 버튼을 표시합니다. 페이지 이동 시 재생 상태와 음량 설정이 유지되며, `/motion/`에서 프레젠테이션을 재생하면 전역 배경음악은 자동으로 일시 대기합니다.
