# 모노레포 통합

범위와 결정은 [acknowledge/2026-12-23-monorepo-scope.md](./acknowledge/2026-12-23-monorepo-scope.md) 에 있다.

## 1. 뼈대와 scan-cropper (진행 중)

- [x] 루트 `package.json`(Bun workspace, catalog)과 `.gitignore`
- [x] scan-cropper 를 커밋 이력 없이 `apps/scan-cropper` 로 이전 (원본 `prod` d451e13)
- [x] 설치, 타입 검사, lint, 테스트 54개, 빌드, 실행 확인
- [x] GitHub `B-HS/gumyo.net` 재사용. 이전 포트폴리오 사이트는 `B-HS/BBlog` 의 `old-page` 브랜치(cb9c370)에 백업
- [ ] Vercel `scan-cropper` 프로젝트의 레포와 Root Directory 변경 (사용자 확인 후)
- [ ] `src/shared/seo/site.ts` 와 README 의 소스 링크를 새 레포로 변경

### 이전하면서 바꾼 것

- 패키지 이름을 `image-crop-scanner` 에서 `scan-cropper` 로 바꿨다. 폴더 이름과 맞춰 `--filter` 로 부르기 위해서다.
- `packageManager` 와 `trustedDependencies` 는 루트로 옮겼고 `ignoreScripts` 와 앱의 `bun.lock` 은 뺐다.
- 버전 범위는 그대로지만 lock 을 새로 만들어 6개가 올라갔다: lucide-react 1.84.0 → 1.95.0, radix-ui 1.8.1 → 1.9.1, tailwind-merge 3.7.2 → 3.7.3, @types/bun 1.4.5 → 1.5.0, @types/react 19.3.3 → 19.3.4, prettier 3.10.1 → 3.10.3

### 알아 둘 것

- `next start` 로 띄우면 `/` 와 `/pwa` 가 자기 주소로 308 을 반복한다. 원본 레포도 같고 운영(Vercel)은 200 이다.

## 2. 나머지 10개 이전 (완료)

디자인을 바꾸기 전에 원래 모습 그대로 옮겼다. 디자인 변경은 4절에서 앱마다 따로 커밋한다.

- [x] keyboard-studio, trip, trender, iidx-rank, badge, luck, blog, calendar, storage, resume
- [x] 앱마다 있는 타입 검사 · lint · 테스트와 빌드 통과. 빌드에 필요한 환경변수는 더미 값, DB 는 로컬 임시 DB 로 확인
- [ ] 앱마다 Vercel 프로젝트의 레포와 Root Directory 변경 (`main` 병합 뒤)

### 이전하면서 바꾼 것

- 공통 의존성을 루트 catalog 로 모으고 가장 높은 버전에 맞췄다. 앱의 `overrides` 는 루트로 옮겼다. trender 의 TypeScript 6 과 resume 의 TypeScript 7, 주 버전이 다른 `@hookform/resolvers` · `@libsql/client` · `three` 는 앱에 남겼다.
- 패키지 이름을 폴더 이름과 맞췄다.
- iidx-rank 에 `domhandler`, blog 에 `sharp` 를 추가했다. 선언하지 않고 쓰던 의존성이라 Bun workspace 의 격리 설치에서 찾지 못했다.
- trender 의 `prefetchInfiniteQuery` 두 곳에 `getNextPageParam` 을 추가했다. 새 TanStack Query 의 타입이 요구한다.
- badge 의 Vercel 산출물 복사에 `dereference` 를 켰다. 켜지 않으면 심볼릭 링크만 복사돼 글꼴과 wasm 이 빠진다. 고친 산출물을 Node 로 실행해 이미지 응답이 원본과 같은 크기인 것을 확인했다.
- 옮기지 않은 것: blog 의 `mockup/`(의존성이 따로인 시안 앱), luck 의 `scraper_log_*.txt`

### 원본부터 있던 문제

- badge 와 luck 은 `tsc` 오류가 각각 13개, 10개다. 원본과 같고 빌드에는 영향이 없다.

## 3. b-hub Rust 버전과 연동 테스트

b-hub `rust-migration` 브랜치의 `tools/compare` 를 쓴다. 원본(`--origin`)과 Rust 에 같은 시나리오를 돌려 앱 이전 문제와 서버 문제를 구분한다.

- [ ] `browser/apps.ts`: 네 앱의 `directory` 와 `workspace` 를 이 레포로 변경
- [ ] `browser/frontends.ts`: `node_modules` 탐색이 `app/*` 로 고정돼 있어 `apps/*` 추가. 복사본과 `.built-from` 이 `directory` 단위라 앱마다 분리
- [ ] `browser/environment.ts`: `../bblog/lib/constants.ts` 경로 변경
- [ ] `consumers/scenarios`: blog, calendar, storage 의 `directory` 변경
- [ ] 실행할 컴퓨터에 Rust 와 b-hub 원본(`ORIGIN_DIR`) 준비

## 4. Sharpening 적용

순서는 앱마다 분석 → 시안 확인 → 구현이다. 컴포넌트는 `@sharpening/core`, 스타일은 `@sharpening/css` 를 쓴다. React 가 아닌 badge 는 `.sp-*` 클래스를 쓴다.

이미 적용된 앱: blog, calendar, storage

| 앱 | 현재 화면 | 적용 방향 | 상태 |
| --- | --- | --- | --- |
| badge | 둥근 카드 두 개, 아이콘은 드롭다운 | 설정과 미리보기 분할, 아이콘 격자, 결과 주소 상시 표시 | 시안 확인 대기 |
| luck | 가운데 640px 카드 세 개 | 전체 폭 격자, 최근 회차 표와 번호별 출현 추가 | 시안 확인 대기 |
| trender | 언어별 카드 세 개씩 | 언어별 목록 세 열, 기업 · 리포트 · 키워드 추가 | 시안 확인 대기 |
| keyboard-studio | 떠 있는 카드와 도구 모음 | 선으로 나눈 작업 공간, 키 속성 상시 표시 | 시안 확인 대기 |
| resume | 인쇄용 문서 한 장 | 회사 정보와 프로젝트 두 열, 성과 수치 추가. A4 인쇄 유지 | 시안 확인 대기 |
| scan-cropper | 가는 선 격자, 밝은 바탕 | 배치는 그대로 두고 토큰과 컴포넌트만 교체 | 구현 전 |
| iidx-rank | 가는 선 격자, 사이드바 | 배치는 그대로 두고 토큰과 컴포넌트만 교체 | 구현 전 |
| trip | 화면이 가장 많고 자체 디자인 문서(`docs/DESIGN.md`)가 있음 | 대표 화면을 골라 따로 시안 작성 | 분석 필요 |

### 시안대로 만들 때 필요한 데이터

- luck: 여러 회차의 결과를 한 번에 주는 조회
- trender: 저장 중인 `keywords_extracted` 와 기업별 기사 수를 집계하는 조회
- resume: b-hub 이력서 데이터에 성과 수치 항목. Rust 버전에 추가하고 비교 · 권한 · 브라우저 시험도 함께 늘린다
