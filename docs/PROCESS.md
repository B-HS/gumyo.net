# 진행 상황

최종 갱신: 2026-12-23. 이어서 작업할 때는 [HANDOFF.md](./HANDOFF.md) 를 먼저 읽는다. 지난 일은 [history](./history/2026-12-23-monorepo-migration.md) 에 있다.

## 1. 앱 이전 (완료)

- [x] Bun workspace 와 catalog 구성
- [x] 앱 11개를 커밋 이력 없이 이전하고 빌드 확인
- [x] 상대 경로 import 를 alias 로 통일하고 `check:imports` 추가

## 2. Sharpening 적용 (기능 비교 남음)

- [x] badge, luck, trender, keyboard-studio, trip: 시안 확인 뒤 화면 개편
- [x] scan-cropper, iidx-rank: 배치를 유지하고 토큰과 컴포넌트 교체
- [x] resume: 배치를 유지하고 토큰만 교체
- [x] blog, calendar, storage: 원본에서 이미 적용됨
- [x] 바꾸면서 생긴 결함 여섯 건 수정. [목록](./quality-assurance/2026-12-23-migration-checks.md)
- [ ] keyboard-studio, luck, badge, scan-cropper, trender 를 이전 화면과 기능별로 비교

## 3. b-hub Rust 버전과 연동

- [x] 로컬에서 Rust hub 와 네 앱을 함께 띄우는 [스크립트](./utils/local-hub/README.md)
- [x] 네 앱과 hub 화면을 직접 조작해 [점검](./quality-assurance/2026-12-23-local-hub-integration.md). 문제 67건을 찾았고 이전부터 있던 것으로 판정했다
- [ ] 점검에서 찾은 문제 처리. 무엇부터 고칠지 사용자와 정한다
- [ ] b-hub 의 MySQL 접속 문제([bug 기록](./bug/2026-12-23-hub-mysql-auth.md)). b-hub 레포에서 처리한다

b-hub 의 `tools/compare` 로 원본과 Rust 를 비교하는 시험은 아직 원본 앱 레포를 가리킨다. 원본 앱 레포를 보관하기 전에 b-hub 에서 아래를 바꾼다.

- [ ] `browser/apps.ts`: 네 앱의 `directory` 와 `workspace` 를 이 레포로 변경
- [ ] `browser/frontends.ts`: `node_modules` 를 찾는 경로가 `app/*` 로 고정돼 있어 `apps/*` 추가. 복사본과 `.built-from` 이 `directory` 단위라 앱마다 분리
- [ ] `browser/environment.ts`: `../bblog/lib/constants.ts` 경로 변경
- [ ] `consumers/scenarios`: blog, calendar, storage 의 `directory` 변경

## 4. 배포 전환 (다음 작업, 사용자 확인 필요)

운영은 아직 원본 레포에서 배포된다. Vercel 프로젝트는 하나도 바꾸지 않았고, `main` 은 비어 있다.

### 순서

- [ ] `dev` 를 `main` 에 병합
- [ ] scan-cropper 하나를 먼저 전환해 확인. DB 와 외부 서버를 쓰지 않아 되돌리기 쉽다
- [ ] 나머지 앱 전환. DB 가 없는 앱(keyboard-studio, badge), 읽기 위주인 앱(resume, blog, luck), 나머지 순서를 제안한다
- [ ] 원본 레포 보관

### 앱마다 바꿀 것

1. Vercel 프로젝트의 Git 레포를 `B-HS/gumyo.net` 으로 바꾼다.
2. Root Directory 를 `apps/<앱>` 으로 지정한다.
3. Production Branch 를 `main` 으로 바꾼다. 아래 표는 원본의 기본 브랜치다.
4. 환경변수는 프로젝트에 그대로 남는다. 값을 옮길 필요는 없다.

| 앱 | 원본의 기본 브랜치 | 확인할 점 |
| --- | --- | --- |
| scan-cropper | `prod` | `src/shared/seo/site.ts` 의 소스 링크를 새 레포로 변경 |
| keyboard-studio | `prod` | |
| trip | `prod` | 큐와 5분 간격 작업이 계속 도는지 |
| trender | `vercel` | 매시간 수집이 계속 도는지 |
| iidx-rank | `main` | 빌드가 운영 DB 에 마이그레이션을 실행한다. `src/shared/constants/site.ts` 의 이슈 주소가 원본 레포를 가리킨다 |
| badge | `dev` | 글꼴과 wasm 이 배포 산출물에 들어가는지 |
| luck | `vercel` | |
| blog | `vercel` | |
| calendar | `vercel` | 로그인 쿠키가 하위 도메인끼리 나뉘는지 |
| storage | `vercel` | 업로드 서버 주소 |
| resume | `2026/resume` | 운영 커밋은 9c8f00c 다. 이 레포에 옮긴 것은 그 뒤의 커밋 두 개까지이고 차이는 lock 뿐이다 |

### 확인되지 않은 점

- Vercel 이 루트의 `packageManager`(`bun@1.4.5`)를 따르는지. 원본 trip 에서는 Vercel 의 Bun 1.3.14 가 지금과 같은 형식의 lock 을 읽지 못했다. 원본 iidx-rank 는 같은 형식의 lock 과 `bun@1.4.2` 지정으로 2026-12-22 에 배포에 성공했다. 실패하면 앱의 `vercel.json` 에 `installCommand` 로 `bunx bun@1.4.5 install` 을 지정한다. Vercel 문서가 안내하는 방법이다.
- 원본 레포에 `chore/cve-deps-<날짜>` 브랜치로 올라오던 의존성 보안 갱신. 이 레포에는 아직 없다. 만드는 쪽의 대상을 바꿔야 한다.

## 5. 나중에 정할 것

- trender 홈의 키워드와 리포트 칸. 키워드 추출과 리포트 생성이 2026-07 부터 꺼져 있어 새 내용이 나오지 않는다. 그때 숨긴 리포트 메뉴도 새 화면에 다시 있다. 다시 켤지, 칸과 메뉴를 뺄지 정한다
- 점검에서 찾은 앱 문제 47건의 처리 범위
- Sharpening 에 언어별 문구를 받는 속성 추가(닫기 버튼, `Combobox`, `Calendar`). 지금은 한국어로 고정돼 trip 이 직접 만든 컴포넌트를 쓴다
- Sharpening 소스를 이 레포로 옮길지 여부
