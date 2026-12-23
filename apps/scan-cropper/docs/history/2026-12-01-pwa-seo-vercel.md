# 2026-12-01 PWA·SEO·Vercel·UI 회귀 수정

## 범위

- UI: 히어로 좌측 패딩과 feature 카드 테두리 복원, 에디터 타이틀 세로 중앙 정렬, SCAN RESULT 이중 구분선 제거, PNG 품질 슬라이더 숨김, 1600px 이상 헤더 우측 flush.
- PWA: manifest, 아이콘, 스크린샷, 서비스 워커, 전체 자산 precache, 오프라인 스캔.
- SEO: `/`, `/ko`, `/ja` 로케일 경로, metadata, canonical, hreflang, OG/Twitter, JSON-LD, sitemap, robots, 보안 헤더, 500단어 이상 홈 콘텐츠.
- Vercel: Analytics, Speed Insights, OpenTelemetry 패키지와 `vercel.json`, `dev`/`prod` 브랜치 전략.

## 결과

### UI

- 히어로는 프레임 안쪽 `lg:px-8` 패딩을 유지한다. 헤더와 footer만 1600px 이상에서 `wide-flush-left`/`wide-flush-right`를 적용한다.
- 01/02/03 feature는 `mt-12`로 왼쪽 열 하단에 붙이고 상단 1px 선과 세로 구분선을 복원했다.
- 에디터 top bar는 `lg:grid-cols-[1fr_auto_1fr]` 3열 그리드로 바꿨다. 타이틀 블록이 행 높이를 결정하고 Reset/Scan은 오른쪽에서 세로 중앙에 놓인다.
- SCAN RESULT 레일의 `border-l`을 제거해 왼쪽 섹션 `border-r`과 겹치지 않게 했다.
- PNG에서는 품질 슬라이더를 렌더링하지 않고, JPG에서만 2열로 표시한다.
- 헤더 우측은 1600px 이상에서 padding-right 0으로 프레임 오른쪽 1760px에 맞춘다.

### PWA

- `src/app/manifest.ts`가 `/manifest.webmanifest`를 만든다.
- `bun run build`가 BUILD_ID 기반 `public/sw.js`와 `public/sw-assets.json`을 생성한다.
- 서비스 워커는 `.next/static` 전체, 아이콘, OG, 스크린샷, manifest와 세 로케일 HTML을 precache한다.
- navigation network-first, 정적 자산 cache-first, 이전 캐시 삭제, `clients.claim`.
- Playwright에서 오프라인 새로고침 후 PNG 스캔과 다운로드 버튼 활성화를 확인했다.

### SEO

- `/` EN, `/ko` KO, `/ja` JA. proxy가 `/`를 `/en`으로 rewrite하고 `/en`은 `/`로 redirect한다.
- 각 페이지는 self-canonical, hreflang(en/ko/ja/x-default), OG locale, 고유 title/description을 가진다.
- JSON-LD `@graph`: WebSite, WebPage, WebApplication, Person, ImageObject. 작성자 Hyunseok Byun, 이메일 hs@gumyo.net, 무료 WebApplication.
- FAQPage/HowTo는 Google retired 정책에 따라 넣지 않았다.
- sitemap 3 URL + alternates, robots host/sitemap, OG 1200×630 63KB, 3 PWA 아이콘.
- 홈 아래 500단어 이상의 사용 방법·개인정보·형식·보정 원리·팁 콘텐츠를 서버 렌더링했다.
- CSP, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy를 추가했다. HEIC 디코더의 eval 때문에 `unsafe-eval`을 허용했다.

### Vercel

- `@vercel/analytics`, `@vercel/speed-insights`, `@vercel/otel`를 설치했다.
- Vercel에서만 Analytics/Speed Insights와 instrumentation을 활성화한다.
- `vercel.json`에 Bun 설치·빌드 명령을 설정했다.
- GitHub `dev`는 통합, `prod`는 프로덕션 브랜치다. Vercel 프로젝트는 GitHub 저장소에 연결한다.

## 검증

- `bun test` 21 pass, typecheck·lint·format:check 통과.
- `bun run build` 성공, PWA 자산 27개.
- UI E2E: 브랜드 160, 히어로 193, 헤더 우측 1760, 타이틀 중심 960, feature 테두리 1px, 파일 메타 173, SCAN RESULT 1px/0px, PNG 슬라이더 0개, 모바일 12px.
- PWA/SEO E2E: title 49자, description 158자, JSON-LD 5타입, manifest 3아이콘, OG 63KB, 오프라인 스캔 성공, 콘솔·페이지 오류 0건.
- flagship E2E: HEIC 609×838, 저장 옵션 400×291 7.6KB, EN/KO/JA, 외부 요청 0건.
- 최종 프로덕션 스크린샷 `36-result.png`를 `docs/assets/photo-scanner-preview.png`로 교체했다.

## 관련 문서

- `docs/memory/seo.md`
- `docs/memory/pwa-offline.md`
- `docs/quality-assurance/scanframe.md`
- `docs/PROCESS.md`

## Git·배포

- `dev` 브랜치에 커밋하고 `B-HS/scan-cropper`에 push한다.
- `prod` 브랜치를 만들어 프로덕션 기준으로 사용한다.
- Vercel CLI로 GitHub 저장소를 연결하고 프로덕션 배포를 실행한다.
