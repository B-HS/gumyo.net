# 2026-12-01 UI 정리·README·확장자 후속

## 범위

- SCAN RESULT 헤더 높이를 에디터 top bar와 동일하게 맞춤.
- 사이트 footer 제거, 헤더 GitHub 저장소 아이콘 링크 추가.
- README를 R-BMS·raw-viewer와 같은 짧은 형식으로 재작성하고 reference/attribution 제거.
- SVG·SVGZ·TGA·PNM·QOI·HDR 지원과 JXL/JP2 네이티브 경로 추가.

## 결과

### UI

- 에디터 top bar와 SCAN RESULT 헤더는 `lg:h-14 xl:h-16`을 공유한다. 1920px에서 둘 다 64px이고 하단 1px 선이 같은 높이에 놓인다.
- 타이틀 블록은 `leading-none`/`leading-tight`로 줄여 64px 안에서 위아래 여백을 확보했다.
- 사이트 footer를 제거했다. 페이지는 main에서 끝나고, 로컬 처리 문구는 저장 패널과 SEO 콘텐츠에 남는다.
- 헤더 우측에 GitHub 저장소 아이콘 링크를 추가했다. `https://github.com/B-HS/scan-cropper`를 새 탭으로 열고 `rel='noopener noreferrer'`를 쓴다. lucide 1.84에 brand 아이콘이 없어 inline SVG를 썼다.

### README

- centered icon/title/tagline, app/source 링크, screenshot, Features, Formats, Development만 남겼다.
- reference·third-party attribution·license 문구를 넣지 않았다.
- 포맷 표는 네이티브/번들/네이티브 지원 시 세 가지로 나눴다.

### 확장자

- SVG: `<img>` 래스터화. 스크립트는 실행되지 않고, 외부 리소스로 캔버스가 taint되면 로드 오류가 난다.
- SVGZ: `DecompressionStream('gzip')`으로 최대 8MB까지 풀고 SVG 경로를 탄다.
- TGA: color-mapped/true-color/grayscale, 15/16/24/32비트, RLE, 상하·좌우 원점 비트.
- PNM: P1/P2/P3/P4/P5/P6/P7(PAM), 1비트/8비트/16비트, gray/gray+alpha/RGB/RGBA.
- QOI: INDEX/RGB/RGBA/DIFF/LUMA/RUN과 64-entry 인덱스.
- HDR: flat/RLE Radiance RGBE, Reinhard tone mapping + gamma 2.2.
- JXL/JP2: 브라우저 네이티브 지원 시에만 열고, 실패하면 전용 오류를 보여 준다.
- `IMAGE_FILE_ACCEPT`에 30개 이상의 확장자를 추가하고, EN/KO/JA 오류 문구를 확장했다.

## 검증

- Playwright UI: SCAN RESULT 헤더 64px, footer 0, GitHub 링크, 헤더 우측 1760, 모바일 브랜드 12px.
- Playwright formats: SVG·SVGZ·TGA·PPM·QOI·HDR 64×64 로드, TGA 스캔, 콘솔·페이지 오류 0건.
- `bun test` 35 pass, typecheck·lint·format:check 통과.
- `test-pwa-seo.ts`: JSON-LD 5타입, 오프라인 스캔, OG 63KB, 오류 0건.
- `test-flagship.ts`: HEIC 609×838, 저장 옵션 400×291 7.6KB, EN/KO/JA, 오류·외부 요청 0건.
- `bun run build`: 성공, PWA 자산 32개.
- Vercel: `/`, `/sw.js` 4082B, manifest 1214B, sitemap·robots·OG·icons 200. CSP `upgrade-insecure-requests`, HSTS, X-Frame-Options 적용. Analytics/Speed Insights 스크립트 200.

## 관련 문서

- `docs/memory/image-decoding.md`
- `docs/memory/edge-design.md`
- `docs/quality-assurance/scanframe.md`
- `docs/PROCESS.md`

## Git·배포

- `dev` 후속 커밋을 `prod`로 fast-forward하고 두 브랜치를 push한다.
- Vercel `scan-cropper` 프로젝트는 GitHub 저장소에 연결되어 있다. 커스텀 도메인 연결은 사용자가 처리한다.
