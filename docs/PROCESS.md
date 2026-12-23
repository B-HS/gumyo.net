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

## 2. 나머지 10개

- [ ] b-hub 를 쓰지 않는 앱: keyboard-studio, trip, trender, iidx-rank, badge, luck
- [ ] b-hub 를 쓰는 앱: blog, calendar, storage, resume

## 3. b-hub Rust 버전과 연동 테스트

b-hub `rust-migration` 브랜치의 `tools/compare` 를 쓴다. 원본(`--origin`)과 Rust 에 같은 시나리오를 돌려 앱 이전 문제와 서버 문제를 구분한다.

- [ ] `browser/apps.ts`: 네 앱의 `directory` 와 `workspace` 를 이 레포로 변경
- [ ] `browser/frontends.ts`: `node_modules` 탐색이 `app/*` 로 고정돼 있어 `apps/*` 추가. 복사본과 `.built-from` 이 `directory` 단위라 앱마다 분리
- [ ] `browser/environment.ts`: `../bblog/lib/constants.ts` 경로 변경
- [ ] `consumers/scenarios`: blog, calendar, storage 의 `directory` 변경
- [ ] 실행할 컴퓨터에 Rust 와 b-hub 원본(`ORIGIN_DIR`) 준비
