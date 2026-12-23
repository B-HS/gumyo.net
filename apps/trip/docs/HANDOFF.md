# HANDOFF — trip (2026-12-23)

> 모노레포 이전과 Sharpening 전환을 마쳤고 진행 중이던 코드는 없다. 레포 전체의 상태와 새 컴퓨터에서 시작하는 방법은 루트 `docs/HANDOFF.md` 에 있다. 경로와 명령은 `apps/trip` 기준이고, 본문의 커밋 해시는 아래 절의 것을 빼면 이전 레포 `B-HS/trip` 의 것이라 이 레포에는 없다.

## 모노레포 이전과 디자인 변경 (2026-12-23)

- 이전(`efd9420`): 이전 레포의 018271f 를 커밋 이력 없이 옮겼다. 락파일과 `packageManager`(`bun@1.4.5`)는 루트에만 있다. `bun install` 은 루트에서 한 번 실행하고, 두 앱 이상이 쓰는 버전은 루트 catalog 에서 바꾼다.
- import(`3b6b843`): 앱 안에서는 `@/…` alias 만 쓴다. 루트의 `bun run check:imports` 가 검사한다.
- 디자인(`b5906ac`, ADR-0042): shadcn 파일을 지우고 Sharpening 으로 바꿨다. 화면은 1px 선과 머리줄로 나눈다. 다른 제품의 문서였던 `docs/DESIGN.md` 는 지웠고, 화면 규칙은 ADR-0042 와 `docs/ARCHITECTURE.md` 8절이 대신한다.
- 배포: 작업은 `dev` 에 push 하고 배포는 `main` 에서 한다. Vercel 프로젝트는 아직 바꾸지 않아 운영(`trip.gumyo.net`)은 이전 레포의 `prod` 에서 나가고, Sharpening 화면은 배포되지 않았다.
- 검증: 2026-12-23 에 typecheck·lint·`bun test` 616개·`check:imports` 통과. 화면에서 확인한 범위와 남은 항목은 루트 `docs/quality-assurance/2026-12-23-migration-checks.md` 에 있다.

## Phase 9 developer API handoff

`/api/v1` owner-scoped trip API와 `/api/v1/openapi.json`, `/developers`, `/settings/api` 토큰 lifecycle UI가 구현되었다(ADR-0041). Personal access token 원문은 한 번만 반환하고 SHA-256 hash만 저장하며, `trips:read`·`trips:write`·`token:inspect` scope와 bearer-only parsing, token별 read/write durable fixed-window limit, mutation idempotency key를 적용한다. 검증된 도메인 서비스와 `tripTemplateSchema`를 재사용하므로 멤버 트립·공개 링크로 권한이 확장되지 않는다.

개발자 API discoverability도 완료했다. 공개 footer의 `/developers` 링크, 로그인 사용자 메뉴의 `/settings/api` 링크, 토큰 설정 화면의 API 문서 링크, 개발자 포털의 토큰 관리 링크를 모두 ko·en·ja locale-aware navigation으로 제공한다.

`0010_trip-consent.sql` → `0011_ai.sql` → `0012_developer-api-tokens.sql` 순서와 journal/snapshot을 확인한 뒤 2026-09-12 운영 DB에 적용했다(이력 12행). 최초 0012 실행에서 MySQL 식별자 길이 제한으로 중단되어 짧은 FK 이름으로 안전하게 누락 부분을 보완하고 migration hash를 검증한 뒤 `bun run db:migrate` 재실행을 완료했다. 0012에는 AI dispatch outbox·trip revision·idempotency retention index가 포함된다. 2026-12-23 에 운영의 `/api/v1/openapi.json`·`/developers` 가 200 인 것을 확인했다. 401/403/404/412/428/429 계약, 토큰 원문 로그 미노출, owner-only 결과를 smoke test한다.

## 1. 프로젝트 한 줄 정의

정적 오사카 일정 HTML(`docs/osaka-trip-interactive.html`)에서 시작한 로그인 기반 다중 트립 여행 노트 + 커뮤니티 앱(Next 16 + MySQL + better-auth + TanStack Query + motion + R3F 지구본 + Tiptap + next-intl)을 `trip.gumyo.net`(Vercel Pro)에 배포하는 프로젝트. 현재 앱의 새 모델 예시 생성·시드는 오사카 원본이 아닌 `model-example.ts`의 타이베이 5일 일정이다.

## 2. 현재 목표

5단계 i18n 2차, 6단계 인증 확장, 7단계 AI, 8단계 SEO, 9단계 개발자 API, 10단계 Sharpening 전환까지 코드 구현을 완료했다. 다음은 배포 전환과 운영 환경 설정·검증이다.

## 3. 완료 / 진행 중 / 미착수

### 4-5 커뮤니티 확장 (ADR-0037) — 완료·배포됨

- 데이터: `d62de70`(ADR) → `1a3a5a2`(마이그레이션 0008, 추가 전용) → `c807a7a`(entities·액션) → `181ab9c`(테스트) → `544a9a4`·`8134779`(docs·style). 마이그레이션 **DB 적용 완료**: 이력 9행, `trip_report`·`trip_user_block` 생성, `trip_post`·`trip_comment`.`deleted_at`, `trip_point_ledger.reason` enum `revoked` — 실DB 검증.
- UI: `a297162`(viewerId 스레딩) → `a6d0714`(소프트 삭제 문구·"삭제된 댓글"·채택 이동·신고/차단 셀) → `204176e`(프로필 차단/차단해제·차단 목록·닉네임 폼·대문 `max-h-64`) → `0a828f4`·`e3d9bba`(`/admin/reports` admin 큐 + dayjs 타임스탬프) → `befed3f`(PROCESS 4-5 완료).

### 5단계 i18n (ADR-0038) — 1·2차 완료

- `13cc729` next-intl 4.14.4·routing(as-needed ko 기본)·proxy 합성·`app/[locale]/` 재구조화
- `f8697db`·`8357c52` app-shell 내비·app 페이지 metadata/copy
- `7084333` 헤더 언어 전환기(`router.replace(pathname,{locale})` → NEXT_LOCALE 쿠키)
- `2d2dc97` community 전역, `92ac2df`·`17a53b2` profile + 카탈로그·테스트 목
- `d664734` typed routes 결합 해제(Route→string, Vercel 빌드 실패 원인 차단)
- `bc78656` 그때의 shadcn 파일에서 useMemo/useCallback 제거(React Compiler) — **전 프로젝트 훅 위반 0**
- `6de4134` 혼입 제거: entities/폼 문자열 → `auth.errors.*`·`validation.*`·`error.*`·`community.toast.*`·`profile.toast.*` 키 + `translateMessage` 표시 번역, `ja` 카탈로그 한국어 혼입(`대로`→`通りに`) 교정
- 2차: intro/marketing·trips·trip-editor·trip-viewer·rich-editor·trip/user-state toast를 ko/en/ja로 연결, 날짜·요일·기간·국가명 locale 포맷, 생성 locale별 기본 일정 종류, 로그인 사용자 메뉴 언어 전환, 렌더 중 state 갱신 제거.
- API/repository·업로드·리치 텍스트·템플릿 검증은 안정적인 `error.*`/`validation.*` 키만 반환하고, mutation toast·폼 오류 표시 경계에서 현재 locale로 번역한다. 서버의 한국어 원문이 en/ja 사용자 화면으로 누출되던 경로를 제거했다.
- `docs/CONVENTIONS.md`를 강제 규칙 정본으로 추가하고 ESLint가 `useMemo`·`useCallback`·`React.memo`를 오류로 차단한다. RHF `register()`의 `'use no memo'` 예외만 ADR-0018에 따라 유지한다.
- 자동 검증: 세 카탈로그 재귀 키 동등성 및 en/ja 한글 혼입 테스트를 추가했다.

### 6단계 인증 확장 (ADR-0039) — 코드 구현 완료, 운영 설정 대기

- `shared/lib/auth-capabilities.ts`가 OAuth와 이메일 Worker 설정을 모두 확인한다. GitHub·Naver는 ID와 secret이 모두 있을 때만 better-auth에 등록되고 로그인 화면에 노출된다.
- 이메일 Worker가 설정되면 better-auth가 가입·로그인 시 인증 메일을 발송하고 `/verify-email`에서 재발송할 수 있다. 설정이 없을 때는 기존 이메일 로그인 동작을 유지한다.
- `/api/auth/sign-up`이 가입 요청과 현재 약관 버전을 검증하고 `trip_user_consent`에 이용약관·개인정보 처리방침 동의를 기록한다. `/terms`, `/privacy`, `/verify-email`은 ko·en·ja 카탈로그를 사용한다.
- Cloudflare Worker 예시는 `cloudflare/mail-worker/`에 있으며 bearer 인증, 발신 주소 검증, `SEND_EMAIL` 바인딩을 포함한다. 법적 초안은 `docs/legal/`에 있다.

### 운영 후속

1. 운영 환경변수 주입(`CRON_SECRET` 포함), Cloudflare Email Service 실제 발송 및 OAuth 콜백 스모크.
2. Vercel queue/provider, SEO robots/sitemap/JSON-LD, developer API 401/403/404/429와 owner-only 결과 smoke.

## 4. 의사결정 요약 (상세·기각 대안은 `docs/acknowledge/`)

- ADR-0037: 소프트 삭제·신고 `trip_report`·차단 `trip_user_block`·채택 회수 `revoked`(-10)·닉네임 변경 — 전부 구현·배포됨.
- ADR-0038: next-intl as-needed ko 기본, proxy 합성 순서(i18n 307 통과 → 로케일 제거 pathname 으로 인증 → `next=` 프리픽스 보존), 메시지 키 체계(`validation.`/`error.`/`auth.errors.`/`*.toast.` + `translateMessage`), typed routes 해제, trip 도메인 2차 완료.
- ADR-0039: 설정이 있는 OAuth만 활성화하고, Email Worker가 있을 때만 이메일 인증을 요구하며, 가입 시 현재 법적 문서 버전을 동의 테이블에 기록한다.
- 사용자 결정(2026-09-11): i18n path prefix+proxy 합성 / dayjs 서버측 per-request / zod errorMap+키 / Email Service 수용(trip.gumyo.net) / OAuth 키 없음→비활성+안내.
- ADR-0040: Phase 7 구현은 Vercel Queues `send`/push callback, OpenAI·Anthropic·Ollama Cloud 공식 모델 API, AES-256-GCM 사용자 키, 10분 서버 캐시, 영속 AI 작업·usage, 승인형 `saveDay` diff 적용으로 고정했다. 유효한 `APP_ENCRYPTION_KEY`가 AI 전역 capability를 켜며, 없거나 잘못되면 AI 메뉴·트립 도우미를 숨기고 인증된 `/settings/ai`를 404 처리한다(비로그인 요청은 기존 보호 경계에서 로그인으로 이동). provider 키는 사용자 소유 DB 레코드이므로 process env에 넣지 않는다. 운영에서는 이 키와 Vercel Queues trigger/OIDC 또는 REST fallback 설정을 주입한다.
- ADR-0041: Phase 9는 `/api/v1` bearer-only owner-scoped API, SHA-256 PAT 저장·1회 반환, scope·rate-limit·idempotency, OpenAPI 3.1, migration 0012로 고정했다.
- ADR-0042: 디자인 시스템을 Sharpening 으로 교체. ADR-0011·0012·0023 을 대체한다.

## 5. 사용자 방향성 & 작업 규칙

- 구현·리팩터링 완료 조건은 `docs/CONVENTIONS.md`를 정본으로 삼는다. typecheck·lint·prettier·전체 테스트·프로덕션 빌드를 통과하고, i18n 변경은 ko/en/ja 카탈로그 정합성과 대표 경로 스모크를 확인한다.
- 커밋은 이 레포의 이력처럼 `type(trip): 한국어 설명` 형식의 Conventional Commits 로 쓰고, 검증이 끝나면 `dev` 에 push 한다. AI 트레일러, `git add -A`, force push 는 쓰지 않는다.
- `.env*` 는 읽지·쓰지 않는다. `.env` 는 레포에 없으므로 새 컴퓨터에서는 `docs/env.md` 의 목록으로 사용자가 `apps/trip/.env` 를 만든다.
- 공용 DB: 컬럼 추가 전용은 선행 적용, 컬럼 삭제는 적용 직후 push·배포. `PUBLIC_TRIP_CACHE_VERSION='5'` — trip revision을 포함한 `PublicTrip` 형태 변경으로 올렸고, 이후 형태 변경 시 다시 올린다.

## 6. 미해결 질문 / 사용자 확인 필요 항목

- 6단계 OAuth: 어떤 프로바이더를 먼저 붙일지(키 발급은 사용자 작업).
- 0011 AI/0012 API migration은 0010 다음 순서로 운영 DB에 적용 완료했다. idempotency/rate-limit은 0012 DB 트랜잭션 경계에 있으므로 별도 캐시 승격 작업은 없다.
- trip 도메인 ja·en 제품 문구는 구현·혼입 검사를 마쳤으며, 원어민 수준의 톤 리뷰는 제품 QA에서 선택적으로 수행한다.

## 7. 환경 & 전제

- Bun 1.4.5, Next 16.4.6(dev는 Turbopack, 프로덕션 빌드는 Webpack), next-intl 4.17, zod 4.6, drizzle mysql(`trip_` prefix), dev 서버 `:7777`(`bun run dev -p 7777`).
- 마이그레이션 상태: 0000~0008 및 0010 → 0011 → 0012 적용(이력 12행, 2026-09-12 메타데이터 검증 완료). 0012는 MySQL FK 식별자 길이 제한을 수정한 SQL hash로 기록되었다. `drizzle-kit push` 금지, `bun run db:generate`/`db:migrate`만.

## 8. 다음 세션 TODO (우선순위 순)

1. 배포 전환: 루트 `docs/PROCESS.md` 4절의 순서를 따른다. 사용자 확인을 받고 한다.
2. 운영자가 `docs/env.md` 의 OAuth·Email Worker·R2·AI 키를 주입한 뒤 콜백·실제 수신 메일·업로드·AI 를 스모크한다. 운영에 어떤 키가 들어 있는지는 이 문서로 확인되지 않는다.
3. developer API 의 401/403/404/412/428/429 와 owner-only 결과를 스모크한다.

## 9. 문서 지도

`docs/CONVENTIONS.md`(React Compiler·i18n·리팩터링 강제 규칙)·`docs/PROCESS.md`(작업 체크리스트)·`docs/ARCHITECTURE.md`(구조)·`docs/roadmap.md`(진행 표)·`docs/acknowledge/`(ADR 0001~0042)·`docs/memory/`(data-model·research 메모)·`docs/history/`(세션 로그)·`docs/bug/`·`docs/quality-assurance/`·`docs/developer-api.md`(API 안내)·`docs/acknowledge/0042-sharpening-design-system.md`(화면 규칙)·`docs/env.md`(env 발급). 레포 전체 문서는 루트 `docs/` 에 있다.

## 10. 전용 인쇄 문서 (2026-09-13)

- `(print)` route group의 `/trips/[tripId]/print`·`/s/[slug]/print`가 AppShell/PublicFrame 없이 서버 렌더되는 A4 portrait 문서를 제공한다. 문서 본문은 `features/trip-print/trip-print-document.tsx`의 `TripPrintDocument`가 담당하고, toolbar는 화면에서만 보인다.
- 상세 화면의 `전체 일정 인쇄`는 locale-aware 전용 경로를 새 탭으로 열며, owner-only 공개 설정 스위치는 바로 옆에 유지된다. 인쇄 문서는 overview → travel details(교통·숙소·참고 링크) → 각 날짜 → 조건부 예약/여행정보/푸터 부록 순서로 빈 페이지 없이 출력한다.
- 공개 문서는 사용자 진행·메모를 읽지 않고, 인증 문서는 멤버십 확인 뒤에만 해당 사용자의 상태를 읽는다. 기존 상세 loader와 `prefetchTripDetail`도 멤버십 확인 전 전체 트립 데이터가 hydrate되지 않도록 보강했다.
- `@page`와 page wrapper는 210mm × 297mm portrait를 사용하며, regular/compact/tight 밀도는 내용만 조절하고 극단적으로 긴 내용은 잘라내지 않는다. 대표 모델 트립 브라우저 PDF QA와 full test/build는 커밋 시점에 기록한다.
