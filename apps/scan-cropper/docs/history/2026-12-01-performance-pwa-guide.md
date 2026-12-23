# 2026-12-01 모바일 성능·PWA 안내 페이지

## 범위

- iPhone Safari에서 3× 루페 드래그가 느린 문제를 두 캔버스 레이어와 rAF 코얼레싱으로 수정.
- `/pwa`, `/ko/pwa`, `/ja/pwa` 설치 안내 페이지와 홈 링크·sitemap·manifest·SW 캐시 추가.
- 서비스 워커 install이 3개 자산에서 멈추던 문제를 non-ok body cancel·timeout·concurrency로 수정.

## 결과

### 성능

- 코너 에디터는 배경 캔버스와 투명 오버레이 캔버스로 분리했다. 배경은 표시 크기 × DPR로 한 번만 그리고, 오버레이는 dimming·폴리곤·핸들·루페만 다시 그린다.
- `handlePointerMove`는 좌표를 rAF로 코얼레싱하고 pointer end에서 flush한다. 포인터 이벤트마다 부모 상태를 갱신하지 않는다.
- 3× 루페는 `imageSmoothingEnabled = false`로 원본 픽셀을 그대로 보여 준다. 고품질 보간 비용을 없앴다.
- DPR 상한 2, 에디터 높이 680px/뷰포트 62% 제한은 유지했다.

### PWA 안내 페이지

- `/pwa`, `/ko/pwa`, `/ja/pwa`가 EN/KO/JA로 설치 방법을 안내한다.
- iOS Safari: Share → Add to Home Screen. Android Chrome: three-dot → Install app. Desktop: address-bar install icon.
- 오프라인·업데이트·프라이버시 설명과 모바일 홈 스크린샷을 포함한다.
- 홈 히어로의 `Install app` 링크, PWA 페이지의 `Open the scanner`/`Back to the scanner` 링크로 연결한다. 사이트 footer는 만들지 않았다.
- 각 페이지는 self-canonical, hreflang, 고유 metadata를 가진다. sitemap 6 URL, manifest `Install guide` shortcut, SW `CORE_PAGES`에 포함했다.

### 서비스 워커

- install 자산 fetch는 8초 timeout, 6 concurrency를 쓴다. non-ok 응답은 body를 cancel해 404가 연결 풀을 점유하지 않게 했다. 이 수정 전에는 로컬 `/_next/static/immutable/...` 404 때문에 install이 3개 자산에서 멈췄다.
- `sw-assets.json`의 원본 경로와 Vercel `immutable` 변형을 모두 시도하고, 각 HTML에서 실제 `/_next/static/` URL을 추출해 캐시한다.
- 로컬 install 완료 후 static 캐시 34개, html 캐시 6개를 확인했다.

## 검증

- `test-pwa-guide.ts`: `/pwa`, `/ko/pwa`, `/ja/pwa`, sitemap 6 URL, install card 3개, 모바일 가로 오버플로 없음, KO 전환.
- 성능: 1440×1000 배경 캔버스 826px, 80-step 드래그 1720ms. 390×844 80-step 드래그 1524ms, 드래그 중 루페 스크린샷.
- `test-pwa-seo.ts`: 오프라인 홈 PNG 스캔 + 오프라인 `/pwa` 렌더, 콘솔·페이지 오류 0건.
- `bun test` 35 pass, typecheck·lint·format:check 통과.
- `bun run build`: PWA 자산 34개, `/pwa` 정적 라우트.
- 라이브 `photo.hyns.dev`: 오프라인 홈 스캔·오프라인 PWA guide, sitemap 6, install card 3, desktop 1671ms, mobile 1513ms, HEIC·저장 회귀, 오류 0건.

## 관련 문서

- `docs/memory/mobile-performance.md`
- `docs/memory/pwa-offline.md`
- `docs/quality-assurance/scanframe.md`
- `docs/PROCESS.md`

## Git·배포

- `dev`에 성능·PWA 안내 커밋 `f698bac`을 만들고 `prod`로 fast-forward한 뒤 push했다.
- `photo.hyns.dev` 프로덕션에 반영했고(배포 `dpl_ERxpxqNvewezkPNHRm8vVSQgqBao`), 라이브 PWA/SEO·guide·flagship E2E를 통과했다.
