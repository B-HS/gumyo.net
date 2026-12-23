# PWA·OG 자산 생성

## 명령

`apps/scan-cropper`에서 실행한다.

```bash
bun run assets
bun run build
```

## `bun run assets`

`scripts/generate-assets.ts`가 다음을 생성한다.

- `src/app/icon.svg`
- `public/icons/icon-192.png`
- `public/icons/icon-512.png`
- `public/icons/icon-maskable-512.png`
- `public/apple-touch-icon.png`
- `public/og/photo-scanner-og.png` (1200×630)

아이콘 디자인을 바꾸려면 `scripts/generate-assets.ts`의 `regularIcon`/`maskableIcon` SVG를 수정하고 `bun run assets`를 다시 실행한다. `src/app/icon.svg`는 생성 결과이므로 직접 수정하지 않는다.

## `bun run build`

`scripts/build-pwa.ts`가 `.next/BUILD_ID`와 `.next/static` 목록으로 다음을 생성한다.

- `public/sw.js`
- `public/sw-assets.json`

두 파일은 `.gitignore`에 포함된 빌드 산출물이다. 배포 빌드에서 자동 생성된다.

## PWA 스크린샷

`public/screenshots/home-wide.png`(1200×630)와 `home-mobile.png`(390×844)는 Playwright E2E에서 실제 화면을 캡처해 커밋한다. UI를 크게 바꾸면 두 파일을 다시 캡처하고 manifest의 `sizes`와 일치하는지 확인한다. 현재 두 파일은 2026-12-23 Sharpening 교체 전 화면이다.

## 확인

```bash
curl -s http://localhost:3000/manifest.webmanifest | bunx json
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:3000/sw.js
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:3000/sw-assets.json
```
