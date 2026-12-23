# PWA와 오프라인

## 대상 파일

- `src/app/manifest.ts`
- `src/shared/ui/pwa-registration.tsx`
- `scripts/generate-assets.ts`
- `scripts/build-pwa.ts`
- `scripts/sw-template.js`
- `src/app/[locale]/layout.tsx`
- `src/instrumentation.ts`
- `next.config.ts`
- `vercel.json`
- `public/icons/*`
- `public/apple-touch-icon.png`
- `public/screenshots/*`

## Manifest

- `src/app/manifest.ts`가 `/manifest.webmanifest`를 만든다.
- `name: Photo Scanner & Cropper`, `short_name: Photo Scanner`, `start_url: /`, `scope: /`, `display: standalone`, `display_override: [standalone, minimal-ui]`, `orientation: any`.
- 아이콘: 192×192 any, 512×512 any, 512×512 maskable, apple-touch-icon 180×180.
- 스크린샷: `home-wide.png` 1200×630(wide), `home-mobile.png` 390×844(narrow).
- shortcut: `Scan a photo` → `/`, `Install guide` → `/pwa`.
- `theme_color`/`background_color`는 warm paper `#f4f2ec`.

## PWA 안내 페이지

- `/pwa`, `/ko/pwa`, `/ja/pwa`가 EN/KO/JA 설치 안내를 서버 렌더링한다.
- iOS Safari의 Share → Add to Home Screen, Android Chrome의 Install app, 데스크톱 Chrome/Edge의 주소창 설치를 구분한다.
- 각 페이지는 self-canonical, hreflang(en/ko/ja/x-default), 고유 title/description을 가진다. sitemap에는 6 URL이 들어간다.
- 홈 히어로의 `Install app` 링크와 PWA 페이지의 `Open the scanner`/`Back to the scanner` 링크로 연결한다. 사이트 footer는 만들지 않는다.
- PWA 페이지는 `screenshots/home-mobile.png`를 사용하고, `next/image`에 `unoptimized`를 줘서 SW가 직접 캐시한 원본을 쓴다.
- PWA 페이지 하단에 `Saving to Photos` 섹션을 두어 모바일 저장이 시스템 공유 시트를 거친다는 점을 설명한다.
- 서비스 워커 `CORE_PAGES`에 `/pwa`, `/ko/pwa`, `/ja/pwa`를 포함해 오프라인에서도 안내 페이지가 열린다.

## 자산 생성

`bun run assets`가 `scripts/generate-assets.ts`를 실행한다.

- `src/app/icon.svg`와 `public/icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `public/apple-touch-icon.png`를 만든다.
- `public/og/photo-scanner-og.png` 1200×630을 만든다.
- 아이콘은 dark ink 배경, warm frame, vermilion center rect 디자인이다.
- OG 이미지는 sharp로 SVG를 PNG로 렌더링한다. 폰트는 Helvetica Neue/Arial 계열이다.
- `public/screenshots/home-wide.png`와 `home-mobile.png`는 Playwright E2E에서 실제 화면을 캡처해 커밋한다.

## 서비스 워커

`bun run build`는 `next build` 뒤 `scripts/build-pwa.ts`를 실행한다.

1. `.next/BUILD_ID`를 읽는다.
2. `.next/static` 아래 모든 파일을 `/_next/static/...` 경로로 수집한다.
3. `public/icons`, `apple-touch-icon`, OG, 스크린샷, `/icon.svg`, `/manifest.webmanifest`를 추가한다.
4. `public/sw-assets.json`에 `{ version, assets }`를 쓴다.
5. `scripts/sw-template.js`의 `__BUILD_ID__`를 BUILD_ID로 바꿔 `public/sw.js`를 쓴다.

`public/sw.js`와 `public/sw-assets.json`은 빌드 산출물이라 Git에 커밋하지 않는다. Vercel은 `bun run build` 중에 이 파일을 만들고 `public/`에서 서빙한다.

## 캐시 전략

- 캐시 이름: `photo-scanner-static-${BUILD_ID}`, `photo-scanner-html-${BUILD_ID}`.
- install: `sw-assets.json`의 모든 자산을 static 캐시에 넣고 `/`, `/ko`, `/ja`, `/pwa`, `/ko/pwa`, `/ja/pwa` HTML을 html 캐시에 넣는다. `skipWaiting`으로 즉시 활성화한다.
- install 자산 fetch는 8초 timeout과 6 concurrency를 쓴다. non-ok 응답은 body를 `cancel`해 404가 연결을 점유하지 않게 한다. 이 처리가 없으면 로컬의 `/_next/static/immutable/...` 404가 연결 풀을 막아 install이 끝나지 않았다.
- Vercel은 `/_next/static/immutable/...` 경로를 쓰므로 `sw-assets.json`의 원본 경로와 immutable 변형을 모두 시도하고, 각 HTML에서 실제 `/_next/static/` URL을 추출해 캐시한다.
- activate: 이전 `photo-scanner-*` 캐시를 삭제하고 `clients.claim`으로 현재 페이지를 제어한다.
- navigation: network-first. 성공 응답은 html 캐시에 갱신하고, 실패하면 `ignoreSearch`로 요청 URL을 찾고 없으면 `/`를 반환한다.
- `/_next/static/`, `/icons/`, `/og/`, `/screenshots/`, `/icon.svg`, `/manifest.webmanifest`, `/apple-touch-icon.png`: cache-first, 없으면 네트워크 요청 후 캐시.
- `/_vercel/` 요청은 가로채지 않는다. Vercel Analytics/Speed Insights는 온라인에서만 동작한다.
- 새 배포는 BUILD_ID가 바뀌어 `sw.js`가 갱신되고, 다음 온라인 방문에서 새 자산을 precache한다.

## 등록과 오프라인 범위

- `PwaRegistration`은 production에서만 `navigator.serviceWorker.register('/sw.js', { scope: '/' })`를 호출한다. dev HMR과 충돌하지 않게 하기 위해서다.
- 첫 방문에서 `navigator.serviceWorker.ready`가 끝난 뒤부터 오프라인 reload와 스캔이 가능하다.
- HEIC/TIFF 디코더 청크도 `.next/static` 전체 precache에 포함되므로 오프라인에서도 HEIC/TIFF 입력을 처리할 수 있다.
- 오프라인 스캔은 PNG 샘플로 E2E 검증했다. 업로드·워프·보정·인코딩은 모두 브라우저 안에서 실행되고 네트워크를 쓰지 않는다.

## Vercel 분석·관측성

- 설치 패키지: `@vercel/analytics@2.0.1`, `@vercel/speed-insights@2.1.1`, `@vercel/otel@2.3.0`.
- `src/app/[locale]/layout.tsx`는 `process.env.VERCEL === '1'`일 때 `<Analytics />`와 `<SpeedInsights />`를 렌더링한다.
- `src/instrumentation.ts`는 Vercel에서만 `registerOTel({ serviceName: 'photo-scanner' })`를 실행한다.
- 로컬 프로덕션 E2E에서는 Vercel 스크립트가 없어 `/_vercel/...` 404와 불필요한 콘솔 오류가 생기지 않는다.
- `vercel.json`은 `framework: nextjs`, `installCommand: bun install`, `buildCommand: bun run build`를 지정한다. 모노레포에서는 Vercel 프로젝트의 Root Directory가 `apps/scan-cropper`여야 이 파일을 읽는다. 2026-12-23 기준 프로젝트는 아직 이전 저장소에 연결돼 있다.

## 배포 확인 (2026-12-01, 이전 저장소)

- Vercel 프로덕션 URL은 `https://photo.hyns.dev`다. 커스텀 도메인이 연결되어 있고, preview alias `scan-cropper-zeta.vercel.app`는 SSO protection으로 보호된다.
- `/`, `/ko`, `/ja`, `/pwa`, `/ko/pwa`, `/ja/pwa`, `/sw.js`, `/manifest.webmanifest`, `/sitemap.xml`, `/robots.txt`, OG, 아이콘, 스크린샷이 200이다.
- CSP에 `upgrade-insecure-requests`, HSTS `max-age=31536000; includeSubDomains`, X-Frame-Options DENY, X-Content-Type-Options nosniff가 포함된다.
- `/_vercel/insights/script.js`와 `/_vercel/speed-insights/script.js`가 200이다.
- `public/sw.js`는 Vercel 빌드 산출물에 포함되어 정상 서빙된다. Vercel의 `immutable` 경로는 SW가 HTML에서 추출해 캐시한다.

## 검증

- `test-pwa-seo.ts`가 manifest, 3개 아이콘, OG 63KB, 스크린샷 200, `sw.js`/`sw-assets.json` 200을 확인한다.
- 같은 테스트가 `navigator.serviceWorker.ready`와 controller를 기다린 뒤 `context.setOffline(true)`로 새로고침하고, PNG 업로드·스캔·다운로드 버튼 활성화까지 확인한다.
- 오프라인에서 `/pwa`로 이동해 안내 페이지 h1과 모바일 스크린샷이 렌더링되는지 확인했다.
- 로컬 서비스 워커 install 완료 후 static 캐시 34개, html 캐시 6개(`/`, `/ko`, `/ja`, `/pwa`, `/ko/pwa`, `/ja/pwa`)를 확인했다.
- `test-pwa-guide.ts`가 `/pwa`, `/ko/pwa`, `/ja/pwa`, sitemap 6 URL, install card 3개, 모바일 가로 오버플로 없음, 언어 전환을 확인했다.
- 라이브 `https://photo.hyns.dev`에서 `test-pwa-seo-live`로 오프라인 홈 PNG 스캔과 오프라인 `/pwa` 렌더를 확인했다. `test-pwa-guide-live`로 sitemap 6·install card 3·모바일 overflow 없음·desktop 1671ms·mobile 1513ms를 확인했고, `test-flagship-live`로 HEIC 스캔과 저장 옵션을 확인했다.
- 콘솔·페이지 오류 0건.

## 남은 위험

- 서비스 워커 업데이트는 다음 온라인 방문에서 적용된다. 즉시 강제 업데이트 UI는 아직 없다.
- Safari/iOS의 standalone 설치와 SW 동작은 실제 기기에서 추가 QA가 필요하다.
- `sw-assets.json`은 모든 청크를 precache하므로 첫 설치 네트워크 사용량이 증가한다. 현재 앱은 작아서 허용 범위다.
- Vercel preview alias는 SSO protection으로 보호된다. 커스텀 도메인 연결 후 `/sw.js`·manifest·offline을 다시 확인한다.
