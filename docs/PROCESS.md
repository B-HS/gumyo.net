# 진행 상황

최종 갱신: 2026-12-29. 이어서 작업할 때는 [HANDOFF.md](./HANDOFF.md) 를 먼저 읽는다. 고칠 문제는 [알려진 문제](./quality-assurance/known-issues.md), 배포 전후에 볼 것은 [검증 문서](./quality-assurance/verification.md)에 있다.

앱을 이 레포로 옮긴 일, Sharpening 적용, hub 와 로컬에서 연동한 일(1~3절)은 끝나서 [이력](./history/2026-12-23-monorepo-migration.md)으로 옮겼다. 남은 항목은 아래 "확인과 전환" 에 있다.

## 4. 앱 하나로 병합 (2026-12-27 운영 전환 완료)

앱 11개에 gumyo, mail, portfolio, rirekisyo 를 더해 Next.js 앱 하나로 합치고 Vercel 대신 서버 한 대에서 실행한다. 결정과 구현 방침은 [2026-12-25-single-app.md](./acknowledge/2026-12-25-single-app.md) 에 있다. 2026-12-27 에 도메인 18개를 모두 옮겼다. [기록](./history/2026-12-27-production-cutover.md)

### 사용자 지시와 완료 기준

지시마다 번호를 붙였다. 아래 작업 목록은 이 번호를 가리킨다. 완료 기준을 확인한 것만 체크한다.

- [x] U1. 앱 11개를 앱 하나로 합치고 Vercel 을 없앤다. 기준: 합치기 전의 앱 폴더와 `vercel.json` 이 없고, 컨테이너 하나로 모든 사이트가 뜬다. Vercel 프로젝트는 도메인을 옮긴 뒤에 지운다(D3)
- [x] U2. `cacheComponents` 를 없앤다. 기준: 설정과 `'use cache'` 가 없고 iidx-rank 의 캐시 갱신이 그대로 동작한다
- [x] U3. 주소는 nginx 와 `proxy.ts` 로 나눈다. 기준: 도메인마다 맞는 사이트가 나오고 다른 사이트의 내부 경로는 열리지 않는다
- [x] U4. trender 의 수집은 외부에서 하고 기사 데이터를 webhook 으로 보낸다. 기준: 서버에 수집 코드와 Workflow 가 없고, 서명한 요청으로 넣은 기사가 화면에 나온다. 로컬 hub 로 확인했다. 2026-12-27 에 hub 의 정기 작업이 직접 모으는 것으로 [바꿨다](./acknowledge/2026-12-27-production-cutover.md)
- [x] U5. badge 와 luck 을 Next.js 로 다시 작성하고 새로 디자인한다. 기준: 승인받은 새 시안대로이고 badge 의 `/api/image`, luck 의 `/episode/:id`, `/api`, `/og` 주소가 유지된다
- [x] U6. 화면만 옮기지 않고 `features` 와 `entities` 까지 합칠 수 있는 것은 모두 공통으로 만든다. 기준: 조사에서 합치기로 한 묶음이 모두 반영되고, 남긴 것은 이유가 적혀 있다
- [x] U7. Sharpening 을 전체에 적용한다. 기준: 조사에서 확인한 미적용 항목이 0개이거나 제약으로 기록돼 있다
- [x] U8. 모든 파일을 빠짐없이 읽고 파악한다. 기준: Git 의 텍스트 파일 목록과 읽은 목록이 같다
- [x] U9. trender 의 DB 를 hub 로 옮기는 스키마 스펙을 만든다. 기준: 백엔드가 문서만 보고 구현할 수 있다
- [x] U10. 앱별 `docs/` 를 하나의 프로젝트 문서로 합치고 다듬는다. 기준: 앱별 문서 폴더가 없고, 유지하기로 한 결정과 함정이 모두 남아 있다
- [x] U11. Sharpening 으로 바꾸면서 필요한 API 와 있으면 좋은 API 를 hub 에 구현한다. 기준: 채택한 API 마다 권한 시험과 쓰는 화면이 있다. 새 주소 84개를 구현했고 권한 시험이 있다. 화면이 없던 넷(관련 글, 파일 종류별 사용량, 수집 지표의 기록과 추이, 내 메일 첨부 목록)은 2026-12-27 에 만들었다
- [x] U12. hub 의 admin 과 manage 화면을 `gumyo.net/admin`, `gumyo.net/manage` 에 만든다. 기준: hub 화면의 모든 경로에 대응하는 화면이 있다. hub 가 그리는 `/policy`(개인정보처리방침과 약관)도 `gumyo.net/policy` 로 옮긴다
- [x] U13. hub 는 API 만 맡는다. 기준: hub 에 화면을 그리는 코드가 없고, 옮긴 화면이 운영에서 동작한 뒤에 지웠다
- [x] U14. `gumyo.net` 의 루트는 비워 둔다. 홈페이지는 사용자가 새로 기획한다. 기준: 루트에 임시 화면을 만들지 않았다
- [x] U15. 새로 만드는 화면은 시안을 아티팩트로 올려 보여 준다. 대상: admin, manage, badge, luck. 기준: 구현 전에 승인받았다
- [x] U16. badge 는 디자인만 옮기지 않고 이미지 생성의 정확도, 해상도, 속도, 외부 호출을 고친다. 기준: [점검 결과](./quality-assurance/2026-12-25-badge-rendering.md) 의 항목을 모두 확인했다. 받은 글꼴이 운영의 볼륨에 저장되는 것도 2026-12-27 에 봤다

서버에 함께 올릴 다른 서비스와 hub 의 배포는 이 작업의 범위가 아니다. 이 작업에서 바꾸지 않는다.

### 작업 목록

조사:

- [x] A1. Git 의 텍스트 파일 2,399개를 모두 읽고 분류 (U8). 코드 1,592개, 테스트와 CSS 와 설정 548개, 문서 259개. 이미지와 글꼴 65개, `.env.example` 2개, `bun.lock` 은 내용을 읽지 않는다
- [x] A2. 도메인별 공통화 대상 비교와 반박 검증 (U6). 379묶음 가운데 227묶음은 합치거나 Sharpening 컴포넌트로 바꾸고 152묶음은 따로 둔다. 쓸 때 주의할 점은 [공통 조각 문서](./memory/shared-code.md), 직접 만든 조각과 이유는 [대조표](./memory/single-app/sharpening-table.md)에 있다
- [x] A3. Sharpening 미적용 목록과 검증 (U7). 새로 만드는 badge 와 luck 을 빼고 786개를 모두 처리했다. 직접 만든 채로 둔 이유는 [컴포넌트 문서](./memory/sharpening-components.md)와 사이트 문서에 있다
- [x] A4. 문서 통합 계획과 검증 (U10)
- [x] A5. hub 화면의 경로, 권한, 동작 목록과 모자란 API (U12, U13). [관리 화면](./memory/single-app/admin.md)
- [x] A6. 추가할 hub API 목록 (U11). [hub API](./memory/single-app/hub-api.md)
- [x] A7. trender 스키마 스펙 (U9). [스펙](./memory/single-app/trender-hub-spec.md)의 SQL 을 시험용 DB 에서 합성 데이터로 처음부터 끝까지 실행했다. 운영 데이터로는 실행하지 않았다
- [x] A8. 읽은 기록을 Git 목록과 줄 단위로 대조 (U8). 구조만 확인한 3D 모델 파일 하나를 빼고 모두 읽었다
- [x] A9. 조사 결과를 [작업 문서](./memory/single-app)로 정리

시안:

- [x] B1. admin 과 manage 시안 승인받기 (U12, U15). hub 메뉴 53개(admin 37, manage 16)를 19개로 묶은 구성은 그대로 두고, [지적받은 점](./feedback/2026-12-25-read-design-rules-to-the-end.md)을 고친다. 2026-12-25 승인받은 구성과 예시대로 구현했다
    - [x] Sharpening 에 상세 화면 예시(운영 관리 콘솔: 개요, 목록, 레코드 상세, 나누어 보기, 편집 상세) 제작. 규칙 문서에 나란한 행의 높이, 사이드바 푸터와 하단 바, 상세 방식 선택을 더했다
    - [x] 사용자 확인 뒤 기준 이미지를 만들고 전체 E2E 4,028건을 통과시킨 다음 Sharpening 에 커밋
    - [x] hub 에 있던 상세 화면 8개(회원, 메시지, 이력서 2개, 블로그 도구, 일정, 파일, 메일)를 새 예시의 화면 종류에 대응시키고 제품에 적용
- [x] B2. badge 시안 (U5, U15). 2026-12-25 승인. README 위에서 배지 묶음을 편집하는 화면
- [x] B3. luck 시안 (U5, U15). 2026-12-25 승인. 당첨번호를 가장 크게 두고 그 아래에 로또 용지와 최근 20회 표를 잇는 화면

- [x] B4. 합치면서 모양이 달라지는 공통 조각을 blog 기준으로 맞추고, 달라지는 곳을 시안으로 보여 주기 (U6, U7, U15). 기준: 사이트마다 달라지는 곳이 지금과 바뀐 뒤로 모두 나와 있고 승인받았다. 2026-12-25 승인. [기준](./memory/single-app/ui-spec.md)
- [x] S5. 시안에 필요한 Sharpening 보강: `DatePicker` 직접 입력, `ImageLightbox` 의 불러오는 중과 실패, `MediaImage` 실패 문구, `SidebarNavItem` 오른쪽 값, `CodeBlock` 의 주소 색 결함 (U7). `1.1.0` 으로 게시했고 새 앱이 쓴다. 단축키로 저장하는 화면은 저장하기 전에 날짜 입력을 먼저 확정해야 한다

앱을 합치기 전에 끝낼 것:

- [x] S1. Sharpening 에 언어별 문구 속성 추가 (U7). `LocaleProvider` 와 `labels` 를 넣어 `1.0.0` 으로 게시했다. `^0.3.0` 범위로는 받지 못하므로 버전을 직접 바꾼다
- [x] S2. 운영 중인 trender 의 로그인 정리. 원본 레포에 배포했다. 이미 로그인한 세션과 저장한 북마크는 그대로다
- [x] S3. trender 의 기존 북마크를 hub 계정에 하나씩 연결하는 도구 (U9). 기준: 시험용 DB 에서 목록 보기, 연결, 되돌리기를 확인했다. hub 의 `feat/trender` 브랜치에 있다
- [x] S4. KiCad 의 설치 여부와 필요한 이유를 hub 레포의 문서에 기록

구현:

- [x] C1. 단일 앱의 뼈대: `proxy.ts`, 사이트 경로 hook, 레이어 alias, import 검사 (U1, U2, U3)
    - [x] 1단계. 루트 설정, 테스트 준비 파일, 사이트 표, 다시 쓴 `check:imports` 와 시험, `AGENTS.md`
    - [x] 2단계. 주소와 화면 뼈대. 사이트마다 root layout, 404, robots, 아이콘까지 있다. 첫 화면은 사이트를 옮길 때 만든다. badge, luck, gumyo 의 이름은 임시다. 시험 화면으로 [점검](./quality-assurance/2026-12-25-single-app-skeleton.md)해 결함 다섯 건을 고쳤다
    - [x] 3단계. 컨테이너 빌드 시험. 번들러는 Turbopack 으로 정했다. 시험 화면을 넣은 이미지로 [점검](./quality-assurance/2026-12-25-container.md)하고 검토를 두 번 받아 지적을 반영했다. 그림을 한꺼번에 줄일 때의 메모리 여유가 작아 모든 사이트를 넣은 이미지로 상한을 다시 정한다(D2). GitHub Actions 에서는 아직 실행하지 않았다
- [x] C2. 공통 `shared`, `entities`, `features`, `widgets` (U6, U7)
    - [x] 4단계. 화면이 없는 공통 코드와 원래 앱의 테스트
    - [x] 6단계 가운데 `src/entities` 의 hub 데이터. 가짜 hub 로 확인했다
    - [x] 5단계. 공통 UI
    - [x] 6단계의 로그인 화면과 나머지 `features`, `widgets`
- [x] C3. 사이트를 옮기기 (U1, U6, U7). 15개가 모두 `src/app/sites` 에 있다. 병합 전과의 비교는 D1 에서 한다
- [x] C4. badge 와 luck 재작성 (U5). badge 의 그림은 hub 가 그린다 (U16)
- [x] C5. hub: trender 테이블, 조회 API, 수집 webhook (U4, U9). 배포하기 전에 테이블을 먼저 만든다
- [x] C6. hub: 채택한 추가 API, 관리 화면용 API, 배지 이미지 개선 (U11, U12, U16). 2026-12-27 에 운영에 배포했다
- [x] C7. `gumyo.net/admin`, `gumyo.net/manage` 구현. 루트는 비워 두기 (U12, U14)
- [x] C8. hub 의 화면 코드 삭제 (U13). 2026-12-27 에 배포했다. 옛 주소는 `gumyo.net` 의 같은 화면으로 보낸다
- [x] C12. trip, iidx-rank, luck 의 서버 코드를 hub 로 옮기고 이 앱은 API 만 부른다. LazyEnvironment 와 R-BMS 웹의 서버도 hub 로 합치고 R-BMS 의 화면은 이 앱의 사이트로 더한다. 도메인을 옮기기 전에 끝낸다. [결정](./acknowledge/2026-12-26-servers-into-hub.md) 연결부(`hubApiPrefix`, 쿠키와 세션 주소의 인자, nginx 예시)와 메일 설정의 Google 계정 연결은 넣었다. 사이트마다 옮길 때 켠다
    - [x] luck 이 hub 를 읽는다. DB, 외부 호출, 마이그레이션, `LUCK_TURSO_*` 를 뺐다. 바꾸기 전과 후의 공개 응답 143개가 같다. hub 에 자료를 복사하고 `luck` 을 켠 뒤에 배포한다. 새 회차가 저장되는 것을 볼 때까지 원본 앱의 배포, 환경변수, DB 를 남긴다. [확인할 것](./memory/sites/luck.md#도메인을-옮기기-전에-확인할-것)
    - [x] iidx-rank 의 조회와 저장이 hub 를 부른다. route 23개, DB, 저장소, 자체 인증, 마이그레이션, `IIDX_*` 환경변수, `@libsql/client` 를 뺐다. 비로그인, 회원, 관리자의 화면 24개가 바꾸기 전과 같다. [확인할 것](./memory/sites/iidx-rank.md#도메인을-옮기기-전에-확인할-것)
    - [x] iidx-rank 의 로그인 화면: GitHub 와 Google 버튼, `/connect`, 설정의 로그인 수단, 고르지 않은 상태의 계정 칸, 새 실패 문구, 방침의 쿠키 이름과 제공자. 로컬 hub 와 가짜 제공자로 세 가지 사람의 흐름을 끝까지 했다. 실제 GitHub, Google, 배포된 확장으로는 도메인을 옮길 때 본다
    - [x] trip 의 여행과 일정. 조회, Server Action 26개, 그림 올리기가 hub 를 부른다. 공개 여행의 캐시와 태그를 없앴다. 바꾸기 전의 앱과 화면 32개를 두 폭에서 비교했다. [hub 를 쓰는 방법](./memory/sites/trip.md#hub)
    - [x] trip 의 홈, 게시판, 신고, 프로필, AI, 토큰, 관리자 화면. Server Action 25개와 조회, 세션 읽기가 hub 를 부른다. AI 의 실행과 쓰지 않는 그림의 정리는 hub 의 정기 작업이 맡는다. AI 패키지 넷과 `TRIP_APP_ENCRYPTION_KEY`, `TRIP_AI_PROVIDER_MOCK` 을 뺐다
    - [x] trip 의 로그인, 처음 온 사람의 화면(`/welcome`), 공개 API v1, 정기 작업. `/api/*` 를 모두 hub 가 답한다. 앱의 route 21개, DB, better-auth, 저장소, 메일, `drizzle/trip`, `scripts/trip`, 메일 Worker, `TRIP_*` 16개를 뺐다. [검증 목록](./quality-assurance/trip.md)을 실제 hub 로 확인했다
    - [x] trip 의 약관과 방침의 버전을 `2026-12-27` 로 올렸다. 다음에 바꿀 때도 `src/shared/trip/constants/legal.ts` 와 hub 의 같은 값을 함께 바꾼다. 다르면 아무도 프로필을 만들지 못한다
    - [x] 두 사이트가 함께 쓰던 서버 코드를 뺐다. 인증 서버, 저장소, 정기 작업, 출처 검사의 공통 파일과 시험, 네이버 로그인, DB 오류를 줄여 적던 함수, 패키지 다섯을 지웠다. `use-hub-sign-in.ts` 는 하나로 합쳤다. nginx 예시에서 hub 로 옮긴 주소의 본문 상한도 뺐다
    - [x] rbms 를 16번째 사이트로 등록. 셸, 문구 세 언어, 스키마와 조회 함수까지다
    - [x] rbms 의 화면이 함께 쓰는 조각과 로컬 확인 도구의 역할, 시험 자료
    - [x] rbms 의 화면. 나누는 방법과 순서는 [사이트 문서](./memory/sites/rbms.md)의 "화면을 나눠 옮기기" 에 있다
- [x] C9. 문서 통합 (U10). 옛 문서는 [커밋 `e6f6598`](./history/2026-12-23-monorepo-migration.md)에서 볼 수 있다
- [x] C10. 합치기 전의 앱 11개와 공용 패키지, workspace 설정, `vercel.json` 삭제, `AGENTS.md` 갱신 (U1)
- [x] C11. 컨테이너 이미지, nginx 설정, 검사와 배포의 GitHub Actions, 서버 cron (U1, U3). [배포하는 순서](./ARCHITECTURE.md#배포)와 [점검](./quality-assurance/2026-12-26-deploy.md)
    - [x] `Dockerfile`, nginx 예시. 옛 정적 파일, 닫아 둔 도메인, hub 로 넘기는 주소까지 있다
    - [x] PR 과 push 의 검사(`check.yml`), `prod` 의 배포(`deploy.yml`). GitHub 에서 검사와 첫 배포가 통과했다(2026-12-26)
    - [x] 이미지 두 개를 차례로 띄워 끊김과 옛 정적 파일을 보는 [연습](./utils/deploy-check/README.md)
    - [x] GitHub 의 `prod` environment 와 [값](./memory/environment.md). 브랜치 보호와 배포 승인은 쓰지 않는다 (사용자 결정 2026-12-26)
    - [x] 첫 배포와 운영 전환. `4901f115` 의 배포는 검사까지 534초가 걸렸다
    - [x] 서버의 정기 작업. iidx-rank 와 trip 의 작업이 hub 로 옮겨져 `deploy/crontab` 을 지웠다

확인과 전환:

- [x] D1. 사이트별 화면과 동작을 병합 전과 비교. 옛 앱과 같은 자료로 띄워 사이트마다 비교했고, 모두 합친 뒤 대표 화면을 한 번 더 봤다. 실제 기기와 운영에서 볼 것은 [검증 문서](./quality-assurance/verification.md)에 있다
- [x] 연동 점검에서 찾은 앱의 문제 47건이 새 앱에서 고쳐졌는지 코드와 시험으로 확인. [점검 결과](./quality-assurance/2026-12-23-local-hub-integration.md)
- [x] D2. 병합한 앱의 메모리를 재고 상한 정하기. 모든 사이트를 넣은 이미지는 쉴 때 약 100MB, 1분 동안 초당 284건을 받을 때 최대 362MB 였다. 상한은 1GB 로 둔다. 처리량과 화면마다의 비용은 [부하 시험](./quality-assurance/2026-12-26-load-test.md)에 있다
- [x] D3. 도메인 전환과 원본 레포 보관(2026-12-27). 도메인은 한 번에 옮겼고, 원본 레포는 GitHub 에서 읽기 전용으로 바꿨다

hub 작업은 `B-HS/b-hub` 의 `rust-migration` 브랜치에서 갈라 낸 별도 worktree 에서 한다. 운영 DB 의 스키마 변경과 데이터 이전은 사용자 확인을 받고 한다.

hub 의 `tools/compare` 는 blog, calendar, storage, resume 를 옛 앱 폴더에서 읽는다. 루트에 `src/proxy.ts` 가 있으면 blog 와 resume 이 뜨지 않으므로 커밋 `3ceb6e3` 을 따로 받아 `bun install` 한 폴더를 읽게 한다. 그 폴더의 이름은 hub 의 `tools/compare/src/browser/apps.ts` 에 있는 `MONOREPO` 에 적는다. [이유](./memory/development-pitfalls.md)

### 사이트에서 옮긴 할 일

옛 앱의 문서에 있던 것 가운데 아직 하지 않은 일이다. 범위를 바꾸는 것은 먼저 묻는다.

- [x] iidx-rank: 쓰이지 않는 그림의 정리 (2026-12-27)
- [x] iidx-rank: 개인정보처리방침에서 Vercel 과 방문 통계를 빼고 세 언어의 시행일을 함께 고치기 (2026-12-27)
- [x] blog: 목록의 링크가 한꺼번에 미리 받다가 429 가 나는 문제 (2026-12-27). [원인과 해결](./bug/2026-12-27-blog-link-prefetch-429.md)
- [x] scan-cropper: 실제 기기에서 잘 된다고 사용자가 확인했다(2026-12-27)
- [x] trip: 댓글 수정. 사용자가 받아들인 기능이다
- [x] trip: 약관이 바뀌었을 때의 재동의, 후기의 평점, 포인터 없이 지구본의 노선을 고르는 방법
- [x] trip: 휴대폰의 메뉴 시트를 닫은 뒤의 초점, 일정 종류의 `key` 입력란, 편집기의 검증 문구. 새 앱에는 남아 있지 않았다
- [x] trip: 시험 데이터 정리. 시험 계정 둘의 자료는 이전할 때 옮기지 않아 운영에 없다. 남은 여행 하나는 소유자의 것이라 지우지 않았다 (2026-12-27)
- [x] calendar: AI 답변의 표와 코드 블록이 말풍선 안에서 가로로 스크롤된다. 1440px 와 390px 에서 쟀다 (2026-12-27)
- [x] trender: 요약만 저장된 GeekNews 기사 다시 받기. 운영에서 돌려 8건을 채우고 접속 확인에 막혀 멈췄다. [기록](./bug/2026-09-11-trender-geeknews-410.md). 더 받지 않기로 했다(사용자 결정 2026-12-27)
- [x] trender: 옛 DB 의 기사, 리포트, 북마크를 hub 로 옮기기 (2026-12-27). [스펙](./memory/single-app/trender-hub-spec.md)

### 남은 문제와 기능 (2026-12-27 지시)

사용자가 남은 문제와 기능을 모두 하라고 했다. iidx-rank 의 React #418 은 고치지 않기로 했고, trip 은 두 사람이 같은 것을 함께 편집하지 않는다고 본다.

hub:

- [x] trip: 처리한 신고 보기와 되돌리기, 댓글 수정, 바뀐 약관의 재동의, 후기 평점, `GET /trips` 의 `offset`
- [x] iidx-rank: 쓰이지 않는 그림 정리, 바뀐 것이 없는 가져오기 기록
- [x] trender: 요약만 저장된 GeekNews 기사 다시 받기, 기사 응답의 언어

화면:

- [x] trip: 메모 저장, 위 hub 기능의 화면, 큰 그림 줄이기, 메뉴 시트의 초점, 일정 종류의 `key`, 편집기 검증 문구, 지구본 노선 고르기
- [x] 화면이 없던 API 넷: 관련 글, 파일 종류별 사용량, 수집 지표의 기록과 추이, 내 메일 첨부 목록 (U11)
- [x] 정책 문서: gumyo.net 의 GitHub 로그인, 외부 연결, 탈퇴 문구. 다른 사이트의 방침도 실제와 맞는지 확인
- [x] [알려진 문제](./quality-assurance/known-issues.md)의 나머지 작은 항목

마무리:

- [x] blog 홈의 소개 칸을 최근 글 첫 줄의 아래 선에 맞추기 (2026-12-27 추가 지시)
- [x] 새 화면을 1440px 와 390px 브라우저에서 확인, 문서 갱신
- [x] hub 와 이 앱의 운영 배포, 운영 확인, 서버의 정기 작업에 `iidx/purge-pictures` 추가 (2026-12-27)

### 도메인 전환 절차

사이트마다 하나씩 한다. 설정과 확인 항목은 [검증 문서](./quality-assurance/verification.md)의 "배포하기 전" 과 "배포한 뒤" 에 있다.

1. 이 레포로 옮긴 뒤 원본 레포에 들어간 변경이 있는지 [원본 커밋 표](./history/2026-12-23-monorepo-migration.md)로 확인하고 옮긴다.
2. hub 를 먼저 배포한다. 새 도메인이 hub 의 신뢰 출처와 로그인 뒤 돌아갈 주소에 있는지 본다.
3. iidx-rank 와 trip 은 hub 의 GitHub, Google 로그인을 쓴다. 제공자의 콘솔에는 hub 의 콜백 주소만 있으면 된다.
4. badge 는 옛 `vercel.app` 주소로 그림을 부르는 README 를 먼저 바꾼다. 하지 않은 채로 프로젝트를 지워 그림이 잠시 깨졌고, 같은 날 바꿨다.
5. iidx-rank 는 개인정보처리방침의 문구와 시행일을 같은 날 바꾼다.
6. 도메인을 옮기고 실제 로그인, 공유 카드, 검색 엔진 등록을 확인한다. 새 서버가 돌 때까지 멈춰 두고 한 번에 옮기기로 해서 되돌리는 준비는 하지 않는다.
7. blog 를 옮긴 뒤 hub 의 글 조회에서 조회수를 세는 동작을 뺀다. 옮기기 전에 빼면 옛 blog 의 조회수가 멈춘다. [조회수](./memory/single-app/hub-api.md#조회수)
8. 관리 화면이 운영에서 동작하면 hub 의 화면 코드를 지운다(C8). 원본 레포는 보관한다.

### 확인되지 않은 점

- 원본 레포에 `chore/cve-deps-<날짜>` 브랜치로 올라오던 의존성 보안 갱신. 이 레포에는 아직 없다. 원본 레포는 보관해서 이제 받지 않는다. 만드는 쪽의 대상을 바꿔야 한다.

## 5. 포트폴리오의 개인 프로젝트 재편 (2026-12-29 지시)

규칙과 결정은 [portfolio 문서](./memory/sites/portfolio.md)에 있다.

- [x] 합친 프로젝트 다섯(BBlog, Badge, trender, Calendar, scrollbar-toc)을 빼고 gumyo.net, Sharpening, TAIDE 추가
- [x] b-hub(Rust 전환), R-BMS(1.0.6), ESP32, kataru 의 글을 지금 상태로 갱신
- [x] 화면 그림을 지금의 화면으로 새로 찍고 b-hub 는 구성도로 교체
- [x] 옛 주소를 합친 프로젝트로 이동, 두 언어의 화면과 PDF 확인

## 6. memo (2026-12-29 시작)

계정마다 쓰는 메모장이다. 화면은 2026-12-29 에 승인받은 시안을 따르고, 순서는 hub 의 문서가 정한다. [사이트 문서](./memory/sites/memo.md)

- [x] W1. 사이트, 로그인, 틀, 사이드바, 목록, 폴더와 메모의 만들기와 옮기기, 기기 저장과 대기열
- [x] 도메인을 연다: DNS, 인증서, nginx 의 `server_name`(2026-12-29). 운영 점검이 이 주소도 보게 `SITES_NOT_OPEN` 에서 뺐다. 메모가 든 첫 운영 배포와 함께 나간다
- [ ] 첫 배포 뒤에 본다: 첫 화면이 `/app` 으로 가고 로그인되는지, 탭 두 개가 서로 바로 따라오는지, 관리자가 아닌 계정에 준비 중 화면이 나오는지
- [x] W2. 본문 편집기와 본문의 동기화, 글을 멈춘 뒤의 버전
- [ ] 휴대전화의 실제 기기에서 한글 조합과 키보드 위의 도구 막대를 본다. 본문은 14px 이라 iOS 가 화면을 키우는지도 본다
- [x] W3. 다른 기기의 변화, 저장 상태, 인터넷 없이 새로 열기
- [x] W5 의 앞. 찾기와 태그
- [x] W5 의 뒤. 스마트 폴더, 정렬과 묶기, 설정
- [x] W6. 편집 이력, 휴지통 비우기, 보관, Markdown 과 인쇄
- [x] W4. 사진, 파일, 손그림, 북마크, 첨부 모아 보기
- [x] W5 의 나머지. 줄 끝의 계산, 빠른 메모와 다른 앱의 공유 받기
- [x] W16. 웹에 배포, 배포한 메모의 목록, 보는 사람의 화면
- [x] W17. 웹훅의 설정과 보낸 기록
- [x] W20. 질문하기, 답을 쓰는 AI, 뜻으로 찾기의 설정
- [x] W7. 데이터베이스의 표, 행, 속성, 보기의 탭
- [x] W8 의 앞. 거르기, 정렬, 묶기, 계산, 조건 색, 보드, 리스트, 갤러리
- [x] W8 의 뒤. 캘린더와 타임라인
- [x] W9 의 앞. 관계, 롤업, 수식 편집기
- [x] W9 의 뒤. 동기화 블록
- [x] W10 의 앞. 템플릿, CSV
- [x] W10 의 뒤. 하위 항목, 의존 관계, 내 할 일
- [x] W9 의 나머지. 메모 안의 보기, 표와 목록을 데이터베이스로 바꾸기
- [x] W11 의 앞. 날짜의 리마인더, 받은 알림, 예정
- [x] W11 의 뒤. 브라우저의 알림과 기기 목록, 템플릿으로 행을 되풀이해 만들기
- [x] W12. 잠긴 메모: 잠그기와 열기, 복구 키, 비밀번호 바꾸기와 재설정, 저절로 잠그기
- [x] W13. 가져오기와 내보내기: Markdown, 텍스트, HTML, CSV, Evernote, Notion 의 ZIP 을 가져오고, 모든 메모나 폴더 하나를 Markdown 이나 HTML 로 내보내기
- [x] W14. 함께 보기: 사람과 링크로 초대하기, 역할, 받은 초대와 받은 폴더, 접근 요청, 나가기, 웹 배포를 공유 창으로 합치기
- [ ] 실제 브라우저에서 두 계정으로 함께 본다: 초대 받기, 역할 바꾸기, 거두기
- [ ] 실제 브라우저에서 진짜 Notion 과 Evernote 의 묶음을 가져와 본다: 큰 ZIP, 워커, 탭을 닫았다 이어서 하기
- [ ] 실제 브라우저에서 보드의 카드를 끌어 본다: 마우스, 손가락으로 길게 눌러 끌기, 키보드
- [ ] 실제 브라우저에서 표를 본다: 한글로 바로 고치기, 다른 스프레드시트와 복사하고 붙여넣기, 행이 많은 표의 넘김
- [ ] W16 의 나머지: 메시지에 보일 제목, 설명, 그림을 고르는 칸, 데이터베이스의 보기
- [ ] W4 의 나머지: 문서 스캔, PDF 의 쪽 고치기, 사진 위에 그리기, 녹음
- [ ] 실제 브라우저에서 첨부를 본다: 올리기, R2 의 내용을 브라우저가 읽는지(CORS), 큰 영상, 휴대전화의 사진 고르기와 손가락으로 그리기
- [ ] 목록의 체크 수, 첨부 표시, 첫 그림을 넣는다. hub 가 메모의 줄에 이 값을 준 뒤에 한다
- [ ] 실제 브라우저에서 인터넷을 끄고 앱을 새로 열어 본다. 운영의 nginx 가 실시간 알림을 모으지 않는지도 본다
- [ ] hub 의 `document` 알림에 `schemaVersion` 을 더한다. 본문 스키마 3을 만들기 전에 한다
- [ ] 1단계가 끝나면 관리자가 아닌 사람에게도 연다

## 7. 나중에 정할 것

- Sharpening 소스를 이 레포로 옮길지 여부
- TypeScript 의 `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, `noImplicitOverride` 를 켤지. 합치기 전에는 luck 만 켰고, 전체에 켜면 calendar, keyboard-studio, trip 에서 오류가 났다
