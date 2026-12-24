# 진행 상황

최종 갱신: 2026-12-25. 이어서 작업할 때는 [HANDOFF.md](./HANDOFF.md) 를 먼저 읽는다. 지난 일은 [history](./history/2026-12-23-monorepo-migration.md) 에 있다.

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
- [ ] keyboard-studio, scan-cropper, trender 를 이전 화면과 기능별로 비교. badge 와 luck 은 새로 디자인하므로 뺀다

## 3. b-hub Rust 버전과 연동

- [x] 로컬에서 Rust hub 와 네 앱을 함께 띄우는 [스크립트](./utils/local-hub/README.md)
- [x] 네 앱과 hub 화면을 직접 조작해 [점검](./quality-assurance/2026-12-23-local-hub-integration.md). 문제 67건을 찾았고 이전부터 있던 것으로 판정했다
- [ ] 점검에서 찾은 문제 처리. 무엇부터 고칠지 사용자와 정한다
- [x] b-hub 의 MySQL 접속 문제([bug 기록](./bug/2026-12-23-hub-mysql-auth.md))
- [x] CalDAV 로 오갈 때 반복 일정의 종료 시각이 밀리는 문제(calendar-07). b-hub 에서 수정

b-hub 의 `tools/compare` 는 blog, calendar, storage, resume 를 이 레포에서 읽는다. 이 레포를 b-hub 원본 폴더의 옆에 `gumyo.net` 이름으로 두고 `bun install` 을 해 두어야 한다.

- [x] `tools/compare` 의 네 앱 경로를 이 레포로 변경
- [x] 이 레포의 앱으로 b-hub 의 연동 검사와 브라우저 시험 통과

## 4. 앱 하나로 병합 (계획 확정, 구현 전)

앱 11개를 Next.js 앱 하나로 합치고 Vercel 대신 서버 한 대에서 실행한다. 결정과 구현 방침은 [2026-12-25-single-app.md](./acknowledge/2026-12-25-single-app.md) 에 있다. 전에 세운 앱별 Vercel 전환 계획은 쓰지 않는다. 운영은 아직 원본 레포에서 배포되고, 도메인을 옮기기 전까지 그대로 둔다.

### 순서

- [ ] 1단계. 루트에 단일 앱의 뼈대를 만들고 keyboard-studio 로 확인: `proxy.ts`, 공용 경로 hook, alias, import 검사
- [ ] 2단계. badge 와 luck 의 새 시안을 만들어 확인받기. 다른 단계와 함께 진행할 수 있다
- [ ] 3단계. 아래 표의 순서대로 사이트를 하나씩 옮기기
- [ ] 4단계. `apps/`, `packages/`, workspace 설정, `vercel.json` 을 지우고 `AGENTS.md` 와 문서 갱신
- [ ] 5단계. 컨테이너 이미지, nginx 설정, 이미지를 만드는 GitHub Actions, 서버 cron
- [ ] 6단계. 병합한 앱의 메모리를 다시 재고 상한 정하기
- [ ] 7단계. 도메인을 하나씩 전환하고 원본 레포 보관. 사용자 확인을 받고 한다

사이트를 옮길 때마다 빌드와 화면을 확인하고 커밋한다. 옮기지 않은 앱은 `apps/` 에 그대로 두어 언제든 멈출 수 있게 한다.

### 사이트별 확인할 점

| 순서 | 사이트 | 확인할 점 |
| --- | --- | --- |
| 1 | keyboard-studio | 환경변수와 로그인이 없다. 뼈대를 확인하는 용도 |
| 2 | resume | robots, sitemap, 경로 hook 을 처음 쓴다. 배치를 바꾸지 않는다 |
| 3 | scan-cropper | manifest 와 service worker. 미리 저장하는 파일에 다른 사이트의 산출물이 섞이지 않는지. CSP 헤더. `src/shared/seo/site.ts` 의 소스 링크 |
| 4 | calendar | 로그인 확인과 쿠키. 보안 헤더 |
| 5 | storage | 업로드 서버 주소. CSP 헤더. 언어 쿠키 |
| 6 | blog | 주기적 재생성, OG 이미지의 글꼴 파일, `/api/auth` 와 `.md` 주소 연결 |
| 7 | trender | webhook 수신으로 교체, Workflow 삭제. 외부에서 온 본문 HTML 의 정화 |
| 8 | iidx-rank | `'use cache'` 교체, 언어 설정 합치기. 빌드할 때 돌던 DB 마이그레이션을 배포 단계로 분리. `src/shared/constants/site.ts` 의 이슈 주소 |
| 9 | trip | 언어 설정 합치기, AI 대기열, `revalidatePath` 10곳. `typedRoutes` 는 내부 경로 기준이라 끈다 |
| 10 | badge | 새 시안으로 재작성. `/api/image` 의 주소와 파라미터 유지 |
| 11 | luck | 새 시안으로 재작성. `/api` 와 `/og` 주소, 분당 60회 요청 제한 유지 |

### 확인되지 않은 점

- trender 의 외부 수집기를 어디에서 실행할지. 지금 수집 코드는 `apps/trender/lib/crawl` 과 `entities/source/providers` 에 있다. 7번 사이트를 옮기기 전에 정한다.
- iidx-rank 의 곡 목록 동기화도 외부로 옮길지. 정하기 전에는 서버 cron 으로 부른다.
- 원본 레포에 `chore/cve-deps-<날짜>` 브랜치로 올라오던 의존성 보안 갱신. 이 레포에는 아직 없다. 만드는 쪽의 대상을 바꿔야 한다.

## 5. 나중에 정할 것

- trender 홈의 키워드와 리포트 칸. 키워드 추출과 리포트 생성이 2026-07 부터 꺼져 있어 새 내용이 나오지 않는다. 그때 숨긴 리포트 메뉴도 새 화면에 다시 있다. 다시 켤지, 칸과 메뉴를 뺄지 정한다
- 점검에서 찾은 앱 문제 47건의 처리 범위
- Sharpening 에 언어별 문구를 받는 속성 추가(닫기 버튼, `Combobox`, `Calendar`). 지금은 한국어로 고정돼 trip 이 직접 만든 컴포넌트를 쓴다
- Sharpening 소스를 이 레포로 옮길지 여부
