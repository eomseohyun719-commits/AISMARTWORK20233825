# 배송기사 이탈 예측 및 맞춤형 리텐션 전략 보고서 — 웹 전자책

정적 웹사이트(백엔드·로그인 없음)입니다. Netlify/GitHub Pages 등에 폴더 그대로 올리면 동작합니다.

## 1. 프로젝트 구성
```
ebook-project/
├── index.html                 화면 구조
├── netlify.toml               Netlify 헤더/리다이렉트 설정
├── assets/
│   ├── css/style.css          디자인(네이비·블루 + 오렌지 포인트)
│   ├── js/
│   │   ├── main.js            시작 순서, 버튼·단축키·전체 화면·북마크 UI
│   │   ├── ebook.js           PDF 렌더링, 책장 넘김, 확대/축소, 한국어 단일판
│   │   ├── search.js          PDF 텍스트 검색·하이라이트
│   │   ├── bookmark.js        localStorage 저장(북마크·읽던 위치)
│   │   ├── language.js        한국어 UI 문구
│   │   └── toc-data.js        목차(제목→페이지 번호) 데이터
│   ├── images/cover.png       표지(원본 그대로)
│   └── pdf/original.pdf       한국어 본문 PDF(24쪽)
└── libraries/                 pdf.js 3.11.174, StPageFlip 2.0.7 (CDN 미사용)
```

## 2. 로컬 실행
브라우저가 `file://`로는 PDF를 읽지 못하므로 간단한 서버가 필요합니다.
```
cd ebook-project
python3 -m http.server 8000      # 또는: npx serve .
```
브라우저에서 http://localhost:8000 접속.

## 3. Netlify 배포
- 가장 간단: Netlify → Add new site → **Deploy manually** → `ebook-project` 폴더를 끌어다 놓기.
- Build command 없음, Publish directory는 `.`(루트). `netlify.toml`에 이미 설정되어 있습니다.

## 4. GitHub 연동
1. 이 폴더 내용을 GitHub 저장소 루트에 업로드(`git init && git add . && git commit && git push`).
2. Netlify → Add new site → Import from Git → 저장소 선택 → Publish directory `.` → Deploy.
3. 이후 `main` 브랜치에 push하면 자동 배포됩니다.

## 5. 파일 교체
- **표지**: `assets/images/cover.png` 교체(파일명 유지).
- **본문**: `assets/pdf/original.pdf`(한국어) 교체. 영문판 및 언어 전환 기능은 제거되어 있습니다. 쪽수가 바뀌면 자동 반영됩니다.
- **목차 연결**: 목차 제목·페이지는 `assets/js/toc-data.js`의 `window.EB_TOC`에 있습니다. 본문을 바꾸면 각 항목의 `p`(PDF 쪽 번호)를 수정하세요.
- 제목 문구는 `language.js`의 `title`, 색상은 `style.css` 상단 `:root` 변수.

## 6. 사용법 요약
| 동작 | 방법 |
|---|---|
| 넘기기 | 버튼, 마우스 드래그(모서리), ←/→, PageUp/Down, 모바일 스와이프 |
| 이동 | 하단 쪽 번호 입력 후 Enter, 목차/썸네일 클릭, 진행률 바 클릭, Home/End |
| 확대 | +/− 버튼, 마우스 휠, 더블클릭, 핀치, 키 `+ - 0`, 확대 후 드래그 이동 |
| 검색 | 돋보기 또는 `/`, Enter(다음), Shift+Enter(이전) |
| 북마크 | 리본 아이콘 또는 `b` |
| 전체 화면 | 아이콘 또는 `f`, 종료 `Esc` (메뉴는 2.6초 후 자동 숨김, 마우스 이동 시 표시) |

읽던 위치와 북마크는 브라우저 localStorage에 저장됩니다.

## 7. 오류가 날 때
- **"PDF 파일을 불러오지 못했습니다"**: `assets/pdf/` 경로·파일명 확인, 서버로 실행 중인지 확인 후 '다시 시도'.
- **빈 화면/흰 페이지**: 브라우저 캐시 삭제 후 새로고침. 개발자 도구(F12) 콘솔 확인.
- **북마크가 저장되지 않음**: 시크릿 모드/저장소 차단 시 현재 탭에서만 유지됩니다(안내 메시지 표시).
- **검색 결과 없음**: 그림(차트) 속 글자는 이미지라 검색되지 않습니다. 스캔 PDF라면 OCR이 필요합니다.

## 8. 공개·다운로드 정책에 대한 안내
UI에는 다운로드·인쇄 버튼이 없고 우클릭 저장을 막아 두었지만, 이는 일반 사용자를 위한 최소한의 장치일 뿐입니다.
PDF가 정적 파일로 배포되므로 브라우저 개발자 도구, 화면 캡처, 파일 직접 접근 등으로 복제하는 것까지 **완전히 차단할 수는 없습니다.**

## 9. 알려진 제한
- 본문 PDF의 쪽수에 따라 `assets/js/toc-data.js`의 목차 페이지 번호를 함께 수정해야 합니다.
