# QA — Photo Scanner & Cropper

## 실행한 검증

| 날짜       | 검증               | 명령 또는 도구                                | 결과                                                       |
| ---------- | ------------------ | --------------------------------------------- | ---------------------------------------------------------- |
| 2026-12-01 | 단위 테스트        | `bun test`                                    | 54 pass, 0 fail                                            |
| 2026-12-01 | 타입 검사          | `bun run typecheck`                           | 오류 없음                                                  |
| 2026-12-01 | 린트               | `bun run lint`                                | 오류·경고 없음                                             |
| 2026-12-01 | 포맷               | `bun run format:check`                        | 통과                                                       |
| 2026-12-01 | 프로덕션 빌드      | `bun run build`                               | build `S5IDcAOetvpZctClqW9BG`, PWA 자산 34개               |
| 2026-12-01 | 브라우저 E2E       | Playwright 1.65.1 + Chrome, 1440×1000         | 통과                                                       |
| 2026-12-01 | UI 회귀 E2E        | Playwright 1920×1080, 390×844                 | 통과                                                       |
| 2026-12-01 | PWA/SEO E2E        | Playwright + fetch                            | 통과                                                       |
| 2026-12-01 | PWA guide E2E      | Playwright `/pwa` 3개 로케일                  | 통과                                                       |
| 2026-12-01 | Adjustments E2E    | Playwright 1440×1000, 390×844                 | 8탭, curves·parametric·mixer·selective, overflow 없음      |
| 2026-12-01 | 라이브 Adjustments | Playwright `https://photo.hyns.dev`           | 8탭·parametric·selective, 44/44 헤더, 오류 0               |
| 2026-12-01 | 성능 E2E           | Playwright 드래그 80 step                     | desktop 1720ms, mobile 1524ms                              |
| 2026-12-01 | 색보정 벤치마크    | Bun 12MP 4000×3000                            | mixer 277–380ms, detail 151–155ms, selective 1.6–1.8s      |
| 2026-12-01 | 오프라인 E2E       | Playwright `context.setOffline(true)`         | PNG 스캔·PWA guide 렌더 성공                               |
| 2026-12-01 | 모바일 레이아웃    | Playwright 390×844                            | 가로 스크롤 없음                                           |
| 2026-12-01 | 라이브 E2E         | Playwright `https://photo.hyns.dev`           | 오프라인 scan+guide, HEIC·저장 유지                        |
| 2026-12-01 | Share E2E          | Playwright Web Share 모킹                     | 데스크톱 Share·모바일 Save to Photos, 다운로드 0건         |
| 2026-12-01 | 라이브 Share       | `test-share-live.ts` `https://photo.hyns.dev` | 데스크톱 Share·모바일 Save to Photos 2MB PNG, 다운로드 0건 |

### 브라우저 E2E 상세

- 기본 언어 EN 확인. KO/JA로 전환해 제목·드롭존·저장 패널 문구를 확인하고, 새로고침 후 선택 언어가 유지되는지 확인.
- HEIC 1600×1200을 업로드하고 네 꼭짓점을 문서 모서리로 드래그. TL 드래그 중 3배 확대경 스크린샷 확인.
- 스캔 결과 609×838 생성. 저장 패널 미리보기와 출력 크기 표시 확인.
- 해상도 50%: 305×420, 예상 용량이 262.4KB에서 84.2KB로 감소.
- JPG + 품질 60% + 90도 회전 + 좌우 반전 + 사용자 너비 400px: 출력 400×291, 예상 용량 7.6KB.
- 파일 이름 `test-scan`으로 JPG 다운로드. 실제 파일 400×291, 7.6KB. 예상 용량과 일치.
- KO/JA 전환 후 저장 패널의 `해상도`·`예상 용량`·`スキャン結果`·`解像度`·`推定サイズ` 확인.
- 헤더 워드마크 클릭 시 사진이 로드된 상태에서 `Leave this scan?` 모달이 뜨고, `Keep editing`은 편집을 유지하며 `Go home`은 홈으로 돌아가 사진·꼭짓점·스캔 결과를 초기화하는지 확인. KO에서는 `작업을 종료할까요?` 모달 확인.
- 1920×1080에서 브랜드·히어로·파일 메타의 x가 프레임 왼쪽 160px과 일치하고, 에디터 타이틀 블록 중심이 960px인지 확인. feature 행 border 0, 드롭존 포맷 안내가 버튼 아래에 위치.
- 사이트 footer에서 reference 링크가 제거됐는지 확인.
- 모바일 390×844에서 브랜드 x=12로 좌측 패딩을 유지하고 가로 오버플로가 없음을 확인.
- 잘못된 텍스트 파일 업로드 시 `Unsupported image format` 오류 토스트 확인.
- 콘솔 오류 0건, 페이지 오류 0건, 외부 네트워크 요청 0건.
- HEIC/TIFF 디코더 청크는 초기 페이지가 아니라 해당 파일을 열 때 로드됨.

### 2026-12-01 PWA·SEO·UI 회귀 상세

- 1920×1080: 브랜드 x=160, 헤더 우측 끝 x=1760, 히어로 h1 x=193, 파일 메타 x=173, 에디터 타이틀 중심 x=960.
- feature 행은 상단 1px 테두리와 세로 구분선을 가지며 왼쪽 열 하단에 위치한다.
- SCAN RESULT 레일 좌측은 왼쪽 섹션 `border-r` 1px만 남고 레일 `border-l`은 0px다.
- PNG 선택 시 `input[type=range]` 0개, JPG 선택 시 1개, PNG 재선택 시 0개.
- 홈 워드마크는 링크이며 편집 중 클릭하면 손실 확인 모달이 뜬다. EN/KO 문구, 취소 유지, Go home 초기화 확인.
- 모바일 390×844: 브랜드 x=12, 가로 오버플로 없음.
- SEO: title 49자(HTML escape 포함), description 158자, canonical/hreflang 4개, JSON-LD WebSite/WebPage/WebApplication/Person/ImageObject, WebApplication 무료 Offer, Person `mailto:hs@gumyo.net`, ImageObject 1200×630.
- Sitemap: `/`, `/ko`, `/ja` 3 URL과 x-default alternate. robots: `Host: photo.hyns.dev`, sitemap URL.
- Manifest: 3개 아이콘(192/512/maskable), wide/narrow 스크린샷 200. OG 1200×630 63,090 bytes.
- 오프라인: `navigator.serviceWorker.ready`와 controller 확인 후 오프라인 전환, 새로고침, PNG 업로드·스캔·다운로드 버튼 활성화 성공.
- 콘솔 오류 0건, 페이지 오류 0건, 외부 요청 0건.

### 2026-12-01 UI·확장자 후속 상세

- SCAN RESULT 헤더와 파일 메타 행이 1920px에서 모두 44px로 일치한다. Reset/Scan은 파일 메타 행의 MODE 탭 오른쪽에 있고, 에디터 CORNERS 타이틀은 sr-only다.
- 사이트 `<footer>`는 0개이고, 헤더의 GitHub 링크는 `https://github.com/B-HS/scan-cropper`를 새 탭으로 연다. 헤더 우측 끝은 1760px다.
- SVG·SVGZ·TGA·PPM·QOI·HDR 64×64 샘플을 차례로 업로드해 모두 편집 화면에 로드됐다. TGA 샘플은 스캔과 다운로드 버튼 활성화까지 확인했다.
- 단위 테스트: PNM(P3/P6/P4/P7), QOI(RGBA/RUN), TGA(bottom-left/RLE), HDR RGBE, 포맷 감지 별칭 35개.
- Vercel 배포: `vercel curl`(protection bypass)로 `/`, `/sw.js` 4082B, `/manifest.webmanifest` 1214B, `/sitemap.xml`, `/ko`, `/ja`, OG·아이콘 200 확인. CSP에 `upgrade-insecure-requests`, HSTS, X-Frame-Options DENY가 포함된다. `/_vercel/insights/script.js`와 `/_vercel/speed-insights/script.js`도 200이다.
- Vercel preview alias는 SSO protection(`all_except_custom_domains`)으로 보호되고, 커스텀 도메인은 공개된다.

### 2026-12-01 모바일 성능·PWA 안내 페이지

- 코너 에디터는 배경 캔버스와 오버레이 캔버스를 분리했다. 1440×1000에서 배경 캔버스 폭 826px, 80-step 드래그 1720ms.
- 390×844에서 80-step 드래그 1524ms, 드래그 중 3× 루페 스크린샷 확인. 두 캔버스·rAF·smoothing off 경로에서 콘솔·페이지 오류 0건.
- `/pwa`, `/ko/pwa`, `/ja/pwa` 200. sitemap 6 URL, install card 3개, 모바일 가로 오버플로 없음.
- 서비스 워커 install: static 34개, html 6개. non-ok body cancel·8초 timeout·6 concurrency로 404 연결 점유 문제를 해결했다.
- 오프라인에서 `/pwa` h1과 스크린샷이 렌더링되고, 오프라인 홈 PNG 스캔이 유지된다.
- Vercel `photo.hyns.dev`에서 `/`, `/ko`, `/ja`, `/pwa`, `/ko/pwa`, `/ja/pwa`, SW·manifest·sitemap·robots·OG·icons·analytics 스크립트 200.
- 라이브 `test-pwa-seo-live`: 오프라인 홈 스캔·오프라인 PWA guide·오류 0. 라이브 `test-pwa-guide-live`: sitemap 6·install card 3·모바일 overflow 없음·desktop 1671ms·mobile 1513ms. 라이브 `test-flagship-live`: HEIC 609×838·저장 400×291 7.6KB·EN/KO/JA·외부 요청 0.

### 2026-12-01 모바일 사진 앱 저장

- iOS의 `a[download]`는 파일 앱으로 내려가므로, Web Share API 파일 공유로 시스템 공유 시트를 띄운다.
- `test-share.ts`가 `navigator.canShare`/`navigator.share`를 모킹해 데스크톱 `Share`, 모바일 `Save to Photos`가 `sample-photo-scan.png`(image/png, 약 2MB)를 공유하는지 확인했다. 다운로드 이벤트는 0건.
- 모바일에서는 주 버튼 `Save to Photos`, 보조 `Download file`; 데스크톱은 주 `Download PNG` 유지 + 보조 `Share`.
- 공유 취소는 `AbortError`로 조용히 끝내고, 공유 실패만 토스트로 알린다. 공유 성공 토스트는 띄우지 않는다.
- PWA 안내 페이지에 `Saving to Photos` 섹션을 추가했다.
- 라이브 `photo.hyns.dev`에서 `test-share-live`로 데스크톱 Share·모바일 Save to Photos가 2MB PNG를 공유하고 다운로드 0건임을 확인했다.
- 실제 iOS 공유 시트와 `사진에 저장`은 실기기에서 확인해야 한다.

### 2026-12-01 색보정 8탭

- Advanced settings를 Light/Color/Curves/Mixer/Selective/Detail/Effects/Output 8탭, 4열 2행으로 나눴다. Light 8, Color 5, Detail 2, Effects 3, Output 4 컨트롤, Curves 4채널 + Parametric 4슬라이더, Mixer 8범위 × 3슬라이더, Selective 9범위 × 4슬라이더.
- `test-adjustments.ts`: 7탭, Light 8 슬라이더, Exposure -2로 미리보기 중심이 183,181,179 → 46,45,45로 어두워짐, Temperature +100으로 57,45,34, Reset all로 183,181,179 복귀, Output 탭의 custom width/rotation/flip/file name, 모바일 overflow 없음.
- Curves: 기본 5포인트, RGB Point 4를 올려 183 → 235, 그래프 클릭으로 6번째 포인트 추가, 드래그로 어둡게, 더블클릭으로 삭제, Reset tab 원복. Red 채널 포인트를 올리면 R만 183 → 235로 바뀐다.
- Parametric: Darks+Lights를 +100으로 올려 183 → 235, Reset tab 원복, Points로 전환하면 5포인트가 복귀한다.
- Mixer: 8개 범위 칩과 Hue/Saturation/Luminance, Orange Luminance +100으로 183 → 255, Reset tab 원복.
- Selective: 9개 범위, Cyan/Magenta/Yellow/Black, Relative/Absolute. 순수 red 220,30,30에 Absolute Cyan +100을 적용해 0,30,30, Relative에서는 변화 없음, Reset tab 원복.
- 색보정은 스캔 결과를 바꾸지 않고 미리보기·저장 Blob에만 적용한다. `exportKey`에 adjustments JSON을 포함한다.
- 톤은 256×256 LUT, WB/exposure는 채널 배율, saturation/vibrance/hue는 픽셀 루프, curves는 채널별 monotone cubic LUT, mixer는 hue 회전·luma 채도, selective는 CMYK 잉크, detail은 3×3 unsharp, effects는 vignette/grain/fade로 처리한다.
- Mixer는 HSL 왕복을 제거해 12MP에서 501–593ms → 277–380ms로 줄었고, Detail은 전체 배열 대신 3행 버퍼를 써 추가 메모리를 144MB → 약 192KB로 줄였다.
- `exportKey`에 adjustments·curves·mixer JSON을 모두 넣어 미리보기·예상 용량·Blob이 같은 설정을 쓴다.
- 54개 단위 테스트 통과. 로컬 프로덕션 서버와 라이브 `photo.hyns.dev`에서 curves/mixer/selective·44/44 헤더·HEIC·저장 회귀를 확인했다.
- 실제 iPhone Safari의 슬라이더 반응성과 12MP Detail 메모리는 실기기 확인이 필요하다.

### 성능 참고

Bun 1.4.5, 개발 기기에서 2400×3200 입력(7.68MP)을 2241×2920 결과로 변환했을 때의 측정값이다. 브라우저 JIT과 기기 성능에 따라 달라질 수 있다.

- 컬러 워프: 약 102ms
- 그레이스케일: 약 139ms
- 흑백(언샤프 + 적응형 임계값): 약 618ms

저장 패널의 미리보기와 예상 용량은 설정 변경 후 160ms 디바운스 뒤 메인 스레드에서 인코딩한다. 큰 결과의 PNG는 수백 밀리초가 걸릴 수 있다.

## 테스트 부채

| 항목                      | 재현 조건                                                   | 영향                                                    | 지금 생략한 이유                                                                  | 실행 시점                      |
| ------------------------- | ----------------------------------------------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------ |
| KO/JA 원어민 검토         | 한국어·일본어 UI 전체                                       | 어색한 표현이나 용어 불일치 가능                        | 직접 번역했고 원어민 리뷰를 거치지 않았다                                         | 배포 전                        |
| Vercel 배포 후 확인       | `prod` 배포, `photo.hyns.dev` 연결                          | SW·analytics·headers가 플랫폼에서 다르게 동작할 수 있다 | 로컬 프로덕션 빌드와 E2E만 검증했다                                               | 첫 배포 직후                   |
| CSP unsafe-eval           | HEIC/HEIF 업로드                                            | eval 허용 범위가 넓어진다                               | `heic2any`/libheif가 eval을 사용해 제거하면 HEIC가 깨진다                         | HEIC 디코더 교체 시            |
| 오프라인 SW 업데이트      | 새 배포 후 오프라인 사용                                    | 다음 온라인 방문까지 이전 캐시가 유지된다               | 즉시 업데이트 UI는 범위에서 제외했다                                              | 배포 자동화가 잦아질 때        |
| Search Console 소유 확인  | Google·Naver 인증 코드                                      | 색인 상태를 직접 모니터링할 수 없다                     | 도메인 연결 전이라 인증 코드가 없다                                               | 도메인 연결 직후               |
| KO/JA OG 이미지           | SNS 공유 언어별 카드                                        | 모든 언어가 영어 OG 이미지를 공유한다                   | 1200×630 영어 카드 하나로 시작했다                                                | 다국어 캠페인을 할 때          |
| 실제 모바일 터치·확대경   | iOS·Android에서 핸들 드래그                                 | 터치에서 확대경 위치·크기 차이 가능                     | 물리 터치를 자동화하지 못했다                                                     | 모바일 배포 전                 |
| iPhone Safari 성능        | 3000px 원본에서 3× 루페 드래그                              | 체감 렌즈 렉이 남을 수 있다                             | Chrome 모바일 뷰포트로 두 캔버스·rAF만 검증했다                                   | 배포 후 실기기 확인            |
| PWA 설치 프롬프트         | iOS·Android 실제 설치                                       | 브라우저·버전별 문구와 동작 차이                        | 안내 페이지 텍스트와 링크만 검증했다                                              | 배포 후 실기기 확인            |
| Vercel SW immutable       | Vercel 배포에서 오프라인 reload                             | immutable 경로 캐시 누락 가능                           | HTML 파싱과 immutable 변형 캐시로 보강했지만 라이브 오프라인 E2E는 배포 후 확인   | 배포 직후                      |
| PWA guide 번역            | KO/JA 설치 안내                                             | 원어민 표현·브라우저 용어 차이                          | 직접 번역했고 원어민 리뷰를 거치지 않았다                                         | 배포 전                        |
| PWA guide 스크린샷        | KO/JA PWA 페이지                                            | 영어 화면 스크린샷을 공유한다                           | 모바일 홈 한 장만 사용했다                                                        | 다국어 캠페인을 할 때          |
| 실제 모바일 색보정        | iPhone Safari에서 18개 슬라이더 조작                        | 슬라이더 반응·프리뷰 지연                               | Chrome 모바일 뷰포트에서만 확인했다                                               | 배포 후 실기기                 |
| Curves·Color Mixer        | Photoshop 전체 색보정이 필요한 경우                         | Curve/Selective Color가 없다                            | Camera Raw 계열 5탭을 우선 구현했다                                               | 요구가 구체화될 때             |
| 12MP Detail 메모리        | 12MP 출력에 Sharpen/Clarity 적용                            | 원본·blur·출력 배열로 메모리 사용 증가                  | 기본값 0, 2MB 샘플 중심으로 검증했다                                              | 대형 스캔 제보가 있을 때       |
| 미리보기/출력 디테일 차이 | Sharpen·Clarity·Grain을 미리보기와 전체 출력 비교           | 해상도 차이로 픽셀 결과가 완전히 같지 않다              | 미리보기 900px, 출력은 실제 해상도로 계산한다                                     | 정밀 비교가 필요할 때          |
| 실제 iOS 공유 시트        | iPhone Safari에서 Save to Photos                            | 공유 시트 항목·사진 저장 동작 차이                      | Web Share API를 모킹했다                                                          | 배포 후 실기기                 |
| Android 공유 대상         | Android Chrome에서 Save to Photos                           | Photos/Files 앱 선택 차이                               | 모바일 Chrome 뷰포트에서 모킹했다                                                 | 배포 후 실기기                 |
| PWA standalone 공유       | 홈 화면 앱에서 공유                                         | standalone 공유 시트 동작 차이                          | 브라우저 탭에서만 모킹했다                                                        | iOS PWA 설치 후                |
| 공유 파일 크기            | 매우 큰 PNG 공유                                            | 대상 앱의 파일 크기 제한                                | 약 2MB 샘플만 테스트했다                                                          | 큰 스캔 제보가 있을 때         |
| 대형 PNG 출력 인코딩      | 1200만 화소 결과를 PNG로 저장                               | 메인 스레드가 잠시 멈출 수 있다                         | Web Worker 인코딩은 초기 범위에서 제외했다                                        | 대형 스캔 지연 제보가 있을 때  |
| 저장 설정 영속화          | 새로고침 후 저장 옵션                                       | 해상도·회전 등이 초기화된다                             | 현재 세션 상태로 유지하도록 설계했다                                              | 사용자 요구가 있을 때          |
| 홈 이동 확인 기준         | 사진 로드 후 편집 없이 워드마크 클릭                        | 편집 내용이 없어도 손실 확인 모달이 뜬다                | 수정 사항을 꼭짓점·결과 변경으로 세분화하지 않고 로드된 사진 전체를 작업으로 본다 | 세분화 요구가 있을 때          |
| HEIC 변형                 | 10비트 HDR, 다중 이미지, 회전 메타데이터가 있는 iPhone HEIC | `heic2any`/libheif 버전에 따라 색·방향이 다를 수 있다   | 8비트 단일 이미지 샘플만 검증했다                                                 | iPhone 원본으로 QA할 때        |
| TIFF 변형                 | BigTIFF, Fax 4, JPEG 압축, 다중 페이지, 방향 태그 TIFF      | UTIF가 지원하지 않거나 첫 페이지만 나올 수 있다         | 1600×1200 무압축 TIFF만 검증했다                                                  | 스캐너 TIFF를 다룰 때          |
| AVIF 네이티브 지원        | AVIF를 지원하지 않는 구형 브라우저                          | AVIF 업로드가 실패한다                                  | AVIF 폴백 wasm은 약 8MB라 넣지 않았다                                             | 구형 브라우저 지원이 필요할 때 |
| ICO 디코딩                | ICO 업로드                                                  | 브라우저에 따라 실패 가능                               | 샘플 E2E에 포함하지 않았다                                                        | 아이콘 파일 요구가 생길 때     |
| JXL·JP2 네이티브 지원     | JXL/JP2 업로드                                              | 브라우저가 디코딩하지 못하면 오류                       | 전용 wasm 디코더를 넣지 않고 네이티브 경로만 시도한다                             | JXL/JP2 요구가 늘 때           |
| SVG 외부 리소스           | 외부 이미지·폰트를 참조하는 SVG                             | 캔버스 taint로 스캔이 실패할 수 있다                    | 기본 rect SVG만 E2E로 확인했다                                                    | SVG 입력이 많아질 때           |
| TGA 변형                  | 15/16비트, 컬러맵, RLE 조합                                 | 일부 TGA가 실패하거나 색이 다를 수 있다                 | 24비트 bottom-left와 RLE 24비트만 테스트했다                                      | TGA 요구가 늘 때               |
| HDR RLE                   | RLE scanline Radiance HDR                                   | RLE 파일이 실패할 수 있다                               | flat RGBE만 단위 테스트했다                                                       | HDR 요구가 늘 때               |
| PNM 16비트                | maxval > 255 P5/P6/P7                                       | 16비트 경로가 검증되지 않았다                           | 8비트 P3/P6/P4/P7만 테스트했다                                                    | PNM 요구가 늘 때               |
| RAW·PSD·PDF               | 해당 파일 업로드                                            | 전용 디코더가 없어 오류                                 | JXL/JP2는 네이티브 경로를 추가했지만 RAW/PSD/PDF는 범위 밖이다                    | 실제 요구가 있을 때            |
| WebKit·Firefox E2E        | Safari·Firefox에서 언어 전환·확대경·저장                    | 브라우저별 캔버스·다운로드·색상 차이                    | Chrome만 검증했다                                                                 | 배포 전                        |
| 시각 회귀 테스트          | UI 스타일 변경                                              | 레이아웃이 조용히 깨질 수 있다                          | 수동 스크린샷 검토만 한다                                                         | UI가 커질 때                   |

## 남은 위험

- 저장 패널은 설정 변경마다 실제 인코딩을 수행하므로 저사양 기기에서 큰 PNG를 반복 조정하면 느려질 수 있다.
- 사용자 너비는 원본 스캔 결과보다 클 수 없어 업스케일링이 불가능하다.
- TIFF 폴백은 첫 페이지와 방향 태그를 처리하지 않는다.
- `heic2any`는 2021년 배포된 0.0.4 버전이며, 내부 libheif의 LGPL 고지 정책은 배포 전에 확인해야 한다.
- 흑백 모드는 사진의 그레인과 대비에 따라 표의 가는 선이 점선처럼 끊길 수 있다. 참조 레포지토리의 적응형 임계값 특성이다.
- CSP의 `unsafe-eval`은 HEIC 디코더 때문에 필요하다. 외부 script 출처는 제한했지만 eval 허용 자체는 공격 표면을 넓힌다.
- 오프라인은 첫 방문의 서비스 워커 precache가 끝난 뒤부터 동작한다. 새 배포는 다음 온라인 방문에서 적용된다.
- 편집 중 언어를 바꾸면 UI 문구만 바뀌고 URL은 원래 로케일에 남는다. 사진을 잃지 않기 위한 선택이며, 복사한 URL을 새로 열면 원래 로케일로 시작한다.
- Vercel 프로덕션 브랜치가 `prod`인지 대시보드에서 확인해야 한다. `photo.hyns.dev`는 프로덕션 URL로 연결되어 있다.
- JPEG XL과 JPEG 2000은 브라우저 네이티브 지원에 의존한다. 지원하지 않는 브라우저에서는 전용 오류가 난다.
- SVG가 외부 리소스를 참조하면 캔버스가 taint되어 스캔이 실패할 수 있다. 로컬 rect SVG만 검증했다.
- TGA 15/16비트·컬러맵, HDR RLE, PNM 16비트 경로는 단위 테스트가 부족하다. 필요해지면 샘플을 추가한다.
- Vercel preview alias는 SSO protection으로 보호된다. `photo.hyns.dev` 커스텀 도메인은 공개되어 있다.
- iPhone Safari 실기기에서 3× 루페 체감 성능은 아직 자동 측정하지 못했다. 두 캔버스·rAF 구조로 전체 이미지 재그리기를 제거했지만 실제 기기 확인이 필요하다.
- PWA 설치 프롬프트와 홈 화면 아이콘 동작은 iOS·Android 브라우저 버전에 따라 다르다. 안내 페이지 문구와 실제 동작을 배포 후 확인해야 한다.
- Vercel의 `immutable` 경로는 SW가 HTML 파싱과 변형 URL로 보강했고, `photo.hyns.dev` 라이브 오프라인 reload E2E도 통과했다.
- 웹/PWA는 사진 라이브러리에 직접 쓸 수 없다. `Save to Photos`는 시스템 공유 시트를 열고 사용자가 `사진에 저장`을 선택해야 한다.
- 실제 iPhone Safari·홈 화면 앱과 Android의 공유 시트 항목 이름은 OS/브라우저 버전에 따라 다를 수 있다. 실기기 확인이 남아 있다.
- 공유 시트를 취소하면 아무 일도 일어나지 않으며, 공유 실패 시 `Download file`로 대체해야 한다.
- 색보정은 Camera Raw 계열 8탭이다. Curves는 채널별 1D 포인트 곡선 또는 4슬라이더 parametric 근사이고, Mixer와 Selective Color는 HSL/CMYK 근사다.
- 12MP 출력에 Sharpen/Clarity를 적용하면 blur 배열 때문에 메모리 사용량이 늘어난다. 기본값은 0이다.
- Mixer가 켜지면 픽셀마다 RGB→HSL→RGB 변환을 한다. 12MP 출력에서 슬라이더 반응이 느려질 수 있다.
- Curves 그래프의 포인터 드래그 감도는 실제 터치 기기에서 확인이 필요하다.
- Light 탭은 8개 슬라이더로 가장 길다. 저장 레일은 내부 스크롤되며, 필요하면 추가 분할할 수 있다.
