# PROCESS — trip

> 최종 갱신: 2026-12-23 · 모노레포 이전과 Sharpening 전환(ADR-0042) 완료. 경로와 명령은 `apps/trip` 기준이고, 본문의 커밋 해시는 이전 레포 `B-HS/trip` 의 것이라 이 레포에는 없다.
> 기준 문서: 루트 `AGENTS.md`·`docs/HANDOFF.md`, 이 앱의 `docs/HANDOFF.md`(세션 진입점)·`docs/CONVENTIONS.md`·`docs/ARCHITECTURE.md`·`docs/acknowledge/README.md`

## 완료 — 초기 구축 (2026-09-09, Phase 1~3)

- [x] 0. 분석·합의 — 원본 HTML·DESIGN.md·Calendar 레포 분석, 질문 11건 확정(ADR-0001~0006)
- [x] 1. 스캐폴딩 — bun, Next 16, Tailwind 4, shadcn 4 전 컴포넌트, git(dev/prod), 자동 커밋
- [x] 2. 기반 — DESIGN §16 토큰(globals.css, `.surface-public`), 프로바이더·루트 레이아웃, env, bun test
- [x] 3. DB — drizzle mysql `trip_` 스키마 22 테이블, 마이그레이션 0000·0001 적용
- [x] 4. 인증 — better-auth 이메일·사용자명, proxy 게이팅, 로그인·회원가입
- [x] 5. 데이터 계층 — entities/trip·user-state, API 라우트, 서버 프리페치
- [x] 6. 공개 표면 — 인트로(지구본)·404·앱 셸
- [x] 7. 목록·생성·삭제 — `/trips`, `/trips/new`
- [x] 8. 편집기 — 탭형 구조화 폼, dnd-kit 정렬, Cmd+S
- [x] 9. 뷰어 — 원본 재현, 사용자별 체크·메모, 인쇄 트리, 날짜 탭 오버플로 UX
- [x] 10. 공유 — 멤버 초대, 공개 `/s/[slug]`
- [x] 11. 모션·3D — motion 전역, 실제 지리 지구본, 모션 줄이기 토글
- [x] 12. 모델 예시 템플릿 — 타이베이 모델 일정, 시드, 앱 내 생성
- [x] 13. Phase 3 — 목적지(나라)·즐겨찾기 레일·보더 없는 폼 컨트롤
- [x] 14. 검증 — typecheck·lint·182 tests·build 통과. 브라우저 확인 완료 항목: 인트로·회원가입·목록(별표·지구본)·새 트립(나라 콤보박스)·뷰어(체크·뷰 전환·날짜 탭·달력 점프·라이트/다크)·편집기(탭·목적지). 잔여는 `docs/quality-assurance/2026-09-09-viewer-editor-checklist.md`
- [x] 15. 문서 — ARCHITECTURE·data-model·ADR·history·feedback·QA·roadmap·HANDOFF

## 진행 — 세션 2 (2026-09-09)

- [x] 0. 컨텍스트 복원 — HANDOFF·ARCHITECTURE·ADR 16건·roadmap·QA 정독, HANDOFF 3번 코드 전수 대조(테이블 22개·고아 스켈레톤 2개·npm `cn` 미기록 발견)
- [x] 1. 문서 정정 — 테이블 수 22(HANDOFF·PROCESS·ARCHITECTURE), npm `cn` 기록(ARCHITECTURE §1·ADR-0012), 고아 `trip-create-skeleton`·`trip-list-skeleton` 삭제
- [x] 2. Vercel prod 확인 — `trip.gumyo.net` `/`·`/login`·`/signup` 200, `/trips` → `/login?next=` 307, 없는 slug 404
- [x] 3. QA 잔여 실측(라이트·다크) — `/s/[slug]`(공개 토글·404·태그 반영), 인쇄(미디어 규칙 주입 에뮬레이션), 편집기 저장·키보드 정렬·필수값 링 → 체크리스트 13건 체크. 발견·수정 6건은 `docs/bug/2026-09-09-editor-forms-and-print.md`(ADR-0018·0019). 모바일 Sheet 는 브라우저 창 고정으로 미실측
- [x] 4. ADR-0017 회원가입 "이름" 제거(ADR 작성 → Opus 에이전트 구현 → 검증) — `auth.validate`·`signup-form`·`signup-widget`·테스트, `name` 에 사용자명 저장, ARCHITECTURE §4·ADR-0003·roadmap 7 갱신
- [x] 5. 검증(typecheck → lint → prettier → test 183 → build) + 프로덕션 스모크(3001) + 브라우저 확인 + HANDOFF 갱신

## 진행 — 세션 2 후반: 로드맵 착수 (ADR-0022)

- [x] 1단계. 버그 B1(saveDay 하위 id)·B2(기본 정보 toast 1회)·B3(날짜 정렬 낙관적)·B6(JSON 가져오기, ADR-0021)·B8(체크리스트 문구) + 로드맵 9(몇박 며칠, ADR-0020) — Opus 에이전트 2건 병렬 구현 → 3-way 적용 → 마이그레이션 0002 적용 → 브라우저 실측(하위 id 유지, 30ms 낙관적 정렬, JSON 왕복, toast 1회, 7박 5일 표기). B4(shared/ui card·alert·input-group 보더)는 사용처가 없어 보류, 사용 시점에 제거
- [x] 2단계. 로드맵 8 셀형 UI(ADR-0023, `bc18131`) → 1 사이드바 링크·소개 문구(ADR-0024, 마이그레이션 0003, `fddab44`, 브라우저 실측: URL 검증·저장·탭 배지·공개 페이지 링크) → 5 일정 종류(ADR-0025, 마이그레이션 0004 데이터 이관, `ffb5aee`, 실측: 종류 추가·범례·일정 구분 변경·삭제 다이얼로그)
- [x] 3단계. 로드맵 2 서버 경유 R2 업로드 + 예매 첨부(ADR-0026, 마이그레이션 0005, `aab891f`, 실측: R2 미설정 시 업로드 비활성·안내, 링크 첨부 저장·뷰어 표시). R2 키 설정 후 이미지 업로드 실측 필요
- [x] 4단계. 로드맵 7 Tiptap·YouTube(ADR-0027) → 6 커뮤니티·프로필(대문·사진, ADR-0028)
    - [x] 4-0. 컨텍스트 복원·문서-코드 대조(불일치 4건 보고: 문서 헤더 stale·auto-push false·dev 서버 PID 교체·Vercel CLI 구버전) → 질문 4건 추천안 승인 → ADR-0031, `llm-rules.auto-push true`
    - [x] 4-1. 의존성 고정: `@tiptap/{core,react,starter-kit,pm,extension-youtube,extension-link,extension-image,html}@3.31.3` + `isomorphic-dompurify@4.2.0`, `happy-dom` 을 dependencies 로(`npx bun@1.3.14 install`)
    - [x] 4-2. Workflow(ADR-0031, run `wf_896d6110-973`, 에이전트 8·51분, 리뷰 17건 → 적용 14·오탐 1·범위 밖 2): API 사실 확인(Sonnet, node_modules 1차 출처) → `shared/lib` 확장 목록·서버 렌더·sanitize·문서 검증 + 테스트(Opus max) → `features/editor` 에디터 UI + 테스트(Opus max) → 리뷰 3렌즈 보안·컨벤션·FSD(Opus high) → 확정 지적 수정(Opus max)
    - [x] 4-3. 메인 검증(typecheck·lint·prettier·test 305·build 통과, 범위 밖 지적 2건은 메인이 처리: `UPLOAD_DISABLED_HINT` shared 승격·ARCHITECTURE §2·§12) → ADR-0027 구현 메모 → 문서 헤더 갱신 → 커밋 → push·prod 머지(화면 미연결, ADR-0031)
    - [x] 4-4. 로드맵 6(ADR-0028 + 구현 세부 ADR-0032)
        - [x] 4-4a. Workflow A(`wf_82e6e3fc-3bc`, 에이전트 5·49분, 리뷰 15건 → 적용 11·범위 밖 2·시그니처 유지 1) → 마이그레이션 0006 적용(이력 7행·테이블 32·게시판 3행) → `c152820`: 사실 확인(Sonnet) → 데이터 계층(스키마·마이그레이션 0006·entities·액션·쿼리·admin 플러그인·set-admin, Opus max) → 리뷰 2렌즈(Opus high) → 수정 → 메인: SQL 검토·`bun run db:migrate`·커밋
        - [x] 4-4b. Workflow B(`wf_4da023f7-876`, 3 에이전트 순차·52분, 워크트리 미사용) → `8640392`: UI-A(프레임·홈·인트로 섹션·탐색·`/s/[slug]` 이동·좋아요·셸·proxy, 메인 트리) ∥ UI-B(게시판·글·댓글·채택·에디터 연결·프로필, 워크트리) → 메인 patch 이식
        - [x] 4-4c-1. Workflow C(`wf_8d07ef83-242`, 리뷰 4렌즈 17건 + 메인 결정 10건: route group `(shell)` 통합·`aria-current`·`Route<T>` 제네릭·`React.cache`·`findLatestPostsByBoard`·작성자 조회수 제외 등) → 검증 통과 → 문서·커밋(`e0aa431` ADR-0033, `8640392` UI)
        - [x] 4-4c-2. 브라우저 실측 1차(`docs/quality-assurance/2026-09-10-community-editor-checklist.md`): 에디터·글 CRUD·댓글·좋아요·탐색·프로필·설정 확인, 버그 2건 수정(ProseMirror attrs `$T` 직렬화 → `toPlainDocument`, 다이얼로그 submit 버블링)
        - [x] 4-4c-3. 세션 4(2026-09-10) 마무리: 남은 실측(라이트 모드 상세·게시판·프로필, 질문 게시판 채택 +2/+10 원장, 댓글·글 삭제, 비로그인 인트로 하단·글 상세 라이트·다크) → 사용자 지적 댓글 UI 정리(`7adc2fa`) → 문서 정정 → push·prod 머지·배포 확인. QA 데이터는 전부 유지(사용자 결정, 나중에 일괄 삭제). 미실측: 공개 헤더 액션 셀(→ 4-4d 에서 확인), 관리자 삭제 UI(관리자 계정 없음, 역할 로직은 단위 테스트)
        - [x] 4-4c-4. prod 글 상세 500(jsdom `require(esm)`) → `isomorphic-dompurify` 대신 `dompurify` + `jsdom` 26.1 정확 고정(`0ce5c30`). happy-dom 창은 under-sanitize 로 기각. 원인·대안 비교는 `docs/bug/2026-09-10-post-detail-500-on-vercel.md`
        - [x] 4-4d. 세션 4 후반 UI 정정(ADR-0034): 레일 게시판 tree(`nav-sub-item`·`NavItemLink.children`·`isNavParentActive`, 활성 마커 1개 테스트 고정) · 편집기 행 셀형 정렬(`sortable-row` 셀 구조·`EDITOR_LABEL_LINE_CLASS`·날짜 탭 3열·여행 정보 섹션 헤더 셀 행·`DAY_TABLE_HINT`) · 트립 카드 배지 → 텍스트(`TRIP_STATUS_TEXT_CLASS`) · 모바일 1열(`grid-cols-1`·`min-w-0`·`break-keep`) · DESIGN §6-4·§10-11 개정. 브라우저 실측(A~F, 라이트·다크) 후 지적 4건 반영(`allowedDevOrigins`, 공개 헤더 셀 상시 렌더, 라이트 `--sidebar-border` 대비, 카드 `w-full`) → 재확인 통과. 검증 typecheck·lint·format·`bun test` 459
        - [x] 4-4e. 지구본 확장(ADR-0035, 대응 커밋 `8b9fbd5` — origin/dev·prod 동기화, prod 배포 `dpl_8P8LFrBSrpJrA7NQQqxW1eNQqvYz` Ready, `trip.gumyo.net` 스모크 통과): **마이그레이션 0007 적용**(`trip_trip.departure_airport_code varchar(3) NULL`, 추가 전용, 이력 8행) · `AIRPORT_CODES`·`asAirportCode` · 템플릿 JSON 선택 필드(ICN 모델 예시 포함) · `PUBLIC_TRIP_CACHE_VERSION='4'` · 편집기 기본 정보 탭 `AirportCombobox`(생성 폼 미노출) · `/trips` 지구본 드래그 회전(`dragRotate`, 정밀 포인터 한정 OrbitControls) · 선 hover DOM 툴팁(`globe-interaction.ts` 의 `placeGlobeTooltip`·`GLOBE_ARC_STYLE`) · 선 클릭 `?route=` 필터 + 해제 셀(`collectGlobeRoutes`·`findGlobeRoute`·`filterTripsByRoute`, `shared/lib/search-param.ts` 공용). 브라우저 실측(A~F, 라이트·다크) → 지적 2건 중 히트 반경(should)을 ADR §5 대로 글로우 튜브 핸들러로 되돌려 수정 → 재확인 통과. 검증 typecheck·lint·`format:check`·`bun test` 506
        - [x] 4-4f. 공개 게시판 메뉴·섹션 배경 계층·카드 그리드(ADR-0036): 비로그인 공개 헤더의 "게시판" 을 shadcn `DropdownMenu` 로(트리거 `Button variant='cell' size='cell'` + `ChevronDownIcon`, 항목 "게시판 전체" + `DEFAULT_BOARDS` 3개, 활성은 레일과 공유하는 `isNavItemActive` → `aria-current='page'`, `/boards` 인덱스는 포털 유지) · 섹션 배경 3단 규칙(페이지 `bg-background` → 섹션 헤더 스트립 `bg-muted` → 블록 `bg-card`)을 `SectionHeading`·커뮤니티 홈·게시판 인덱스·탐색·트립 목록 대문·프로필 탭 섹션에 적용하고 인트로 하단 두 섹션은 패널(`gap-px bg-border`) + 스트립(`bg-muted p-6`) 구조로 전환 · `features/community/board-cells.tsx` 신규(홈·인트로 최신 글 섹션에 게시판 3셀 + `bg-card` 채움 셀) · 공개 트립 그리드를 auto-fit(`minmax(min(100%,18rem),1fr)`, 카드 1개면 전체 폭)으로 · `docs/env.md` 신규(키 목록·발급 방법·`.env.example` 갱신 블록). 검증 typecheck·lint·`format:check`·`bun test` 528 통과, **별도 실측 단계 없음**(아래 진행 메모의 검증 규칙)
    - [x] 4-5. 로드맵 6 확장(ADR-0037, ADR-0033 §3) — 완료·배포:
        - [x] 4-5a. 데이터 계층(커밋 `d62de70` ADR → `1a3a5a2` 스키마·마이그레이션 0008 → `c807a7a` entities·액션 → `181ab9c` 테스트): 소프트 삭제(`trip_post`·`trip_comment` `deleted_at`, 목록·상세·카운터 SQL 제외, 답글 있는 삭제 댓글은 `projectComments` 로 `isDeleted` 자리 표시), 신고 `trip_report`(UNIQUE(reporter,kind,target), 중복은 VALIDATION_ERROR, admin hide/dismiss/ban(better-auth `banUser`)/unban), 차단 `trip_user_block`(단방향, 목록 SQL `notInArray` + 댓글 JS 필터, `findBlockedIdsForUser` React cache), 채택 변경·회수(`reason` enum +`revoked`, 재채택 -10/+10, 채택 댓글 삭제 -10+null — 4-4 KNOWN ISSUE 해소), 사용자명 변경(`changeUsernameAction`, `^[a-z0-9_.]+$` 3~30), 트립 첨부 소유자·공개만(`canAttachTrip`). 마이그레이션 0008 **DB 적용 완료**(사용자가 `.env` 발급 후 `bun run db:migrate` → `migrations applied`, 이력 9행·`trip_report`·`trip_user_block`·`trip_post`/`trip_comment`.`deleted_at`·`trip_point_ledger.reason` enum `revoked` 실DB 재확인)
        - [x] 4-5b. UI(커밋 `a297162` viewerId 스레딩 → `a6d0714` 소프트 삭제 문구·"삭제된 댓글" placeholder·채택 이동·신고/차단 셀 → `204176e` 프로필 차단/차단해제·차단 목록·사용자명 변경 폼·대문 `max-h-64` 상한 → `0a828f4` `/admin/reports` admin 전용 큐·hide/dismiss/ban/unban/복구·좁은 invalidation → `e3d9bba` dayjs 타임스탬프 포맷): `QUERY_KEY.REPORT.LIST(page)` 등록, admin 페이지 `isAdminRole`+`notFound` 게이팅·prefetch/HydrationBoundary
        - [x] 4-5c. 검증·DB: `bun run db:migrate` 적용 후 `trip___drizzle_migrations` 9행·`trip_report`·`trip_user_block` 실DB 확인 완료. 검증 사다리 green(`bun test` 573 pass / 0 fail)
- [x] 5단계. i18n ko·ja·en(ADR-0033 §4, ADR-0038) — 1차 골격과 2차 trip 도메인 완료:
    - [x] 5-1. 골격(커밋 `13cc729`·`f8697db`·`8357c52`·`7084333`): next-intl 4.14.4, `defineRouting` as-needed(ko 기본), proxy 합성(i18n 307 통과 → 로케일 제거 pathname 인증 → `next=` 프리픽스 보존), `app/[locale]/` 재구조화, i18n navigation 스윕(usePathname non-prefixed), 헤더 언어 전환기(NEXT_LOCALE 쿠키), typed routes 해제(`d664734`)
    - [x] 5-2. 도메인 카탈로그화(커밋 `2d2dc97`·`92ac2df`·`17a53b2`·`6de4134`): common·metadata·app 페이지, community 전역(게시판·글·댓글·신고·차단·admin), profile, auth 폼·위젯. entities·폼 문자열 → `validation.*`·`error.*`·`auth.errors.*`·`community.toast.*`·`profile.toast.*` 키 + `translateMessage` 표시 번역. `ja` 카탈로그 한국어 혼입 교정. memo 훅 제거(`bc78656`)
    - [x] 5-3. trip 도메인 2차(2026-09-12): intro/marketing·trips·trip-editor·trip-viewer·rich-editor·toast 카탈로그화, locale별 날짜·요일·기간·국가명, 새 여행 기본 일정 종류 locale 저장, 렌더 중 state 갱신 제거. 강제 유지 규칙은 `docs/CONVENTIONS.md`.
- [x] 6단계. 인증 확장(ADR-0033 §2, ADR-0039): 조건부 Naver·GitHub OAuth, Cloudflare Email Worker 이메일 인증, 가입 필수 약관·개인정보 동의 및 다국어 법적 페이지. 마이그레이션 0010 은 2026-09-12 에 적용했다. 운영 환경변수 주입과 실제 메일 발송 검증은 남아 있다.
- [x] 7단계. 로드맵 4 AI(ADR-0029·0040): 자기 키 AES-GCM, 공식 provider 모델 조회·캐시·멤버십 검증, 영속 대화/작업/usage, Vercel Queues callback + 로컬 결정적 fallback, polling UI, 승인형 일정 diff, 전역 capability가 꺼진 환경의 AI UI 숨김·`/settings/ai` 404. 운영 `APP_ENCRYPTION_KEY`·Queues 설정과 provider smoke는 사용자 작업.
- [x] 8단계. 로드맵 10 SEO·GEO·JSON-LD·Analytics·Speed Insights(ADR-0030, hreflang·locale 별 sitemap 포함). 운영 지표 확인은 배포 후 작업.
- [x] 9단계. 개발자 API: ADR-0041, bearer token lifecycle, `/api/v1` owner-scoped endpoints, OpenAPI JSON, docs, rate-limit and auth tests. Migration 0012 follows 0010 consent and 0011 AI.
- [x] 모노레포 이전(2026-12-23): 이전 레포의 018271f 를 커밋 이력 없이 `apps/trip` 으로 옮겼다. 락파일과 `packageManager` 는 루트에만 두고, 공통 버전은 catalog 를 쓴다. 상대 경로 import 를 `@/…` alias 로 바꿨다.
- [x] 10단계. Sharpening 전환(ADR-0042): shadcn 파일 52개 삭제, 머리줄·선·표 모양 목록으로 재구성, 정보 열 이동, 인쇄 문서는 이전 배치 유지. 원본에 있던 결함 세 가지도 함께 고쳤다: 회원가입의 비밀번호 보기 라벨과 댓글 차단 대화상자의 번역 누락, 좁은 화면의 공개 머리글 넘침. 전환하면서 가입·로그인 폼의 검증 문구가 키로 보이게 된 것은 `shared/ui/translated-field-error.tsx` 로 고쳤고, 이전부터 같은 문제가 있던 사용자명 변경 폼에도 적용했다. Tiptap 패키지는 모두 3.35.3 으로 맞췄다.

## 미착수

- [ ] 배포 전환: Vercel 프로젝트의 레포를 `B-HS/gumyo.net`, Root Directory 를 `apps/trip`, Production Branch 를 `main` 으로 바꾼다. 그전까지 운영은 이전 레포의 `prod` 에서 나간다. 순서와 락파일 확인은 루트 `docs/PROCESS.md` 4절에 있다. 바꾼 뒤 AI 큐와 5분 간격 cron(`vercel.json`)이 도는지 확인한다.
- [ ] QA 잔여: 모바일 Sheet 닫힘 포커스 복귀, 편집기 검증 오류 문구 한국어화(사용자가 직접 본 뒤 결정), 일정 종류 `key` 입력란 노출 여부, R2 설정 후 이미지 업로드
- [x] 로드맵 3 OSM 은 제거(ADR-0033 §1), 7 의 OAuth·이메일 인증·약관은 6단계로 착수(ADR-0033 §2)
- [ ] 사용자 작업: 환경변수는 **`docs/env.md` 가 정본**이다. R2·`APP_ENCRYPTION_KEY`와 함께 OAuth·Email Worker 키를 운영 환경에 주입하고, R2 커스텀 도메인을 연결한다. AI 는 `.env*`를 읽지 않는다.

### 진행 메모

- 배포: 작업은 `dev` 에 push 하고 배포는 `main` 에서 한다(전환 전, 위 "미착수" 참고). 환경변수는 `docs/env.md` 정본을 따른다. 의존성을 바꾸면 루트에서 `bun install` 을 실행한다. 두 앱 이상이 쓰는 버전은 루트 catalog 에서 바꾼다.
- DB: 공용 MySQL(로컬·prod 동일). 마이그레이션 **0000~0008 및 0010→0011→0012** 적용됨(이력 12행, 2026-09-12 메타데이터·hash 검증 완료). 0012는 MySQL FK 식별자 길이 제한을 수정한 뒤 누락 구간을 보완해 적용했다. 운영에서는 `drizzle-kit push`를 금지하고 `bun run db:generate`/`db:migrate`만 사용한다.
- 공개 페이지 캐시: `PublicTrip` 형태(컬럼·관계)가 바뀌면 `shared/constant/cache.ts` 의 `PUBLIC_TRIP_CACHE_VERSION` 을 올린다(현재 `'5'`, trip revision을 포함한 public DTO 변경으로 올렸다). 로컬 `updateTag` 는 prod 데이터 캐시를 비우지 못하고, Vercel 데이터 캐시는 배포를 넘어 유지된다.
- 검증 계정: tester@example.com / 사용자명 tester(오사카 예시 트립, 공개 slug `osaka-qa`), throwaway `qa_session2_204103@example.com`(세션 4 채택 실측으로 포인트 12).
- dev 서버(세션 4 결정): trip 은 **:7777**(`bun run dev -p 7777`, 루트에서는 `bun run --cwd apps/trip dev -p 7777`). :3000 은 다른 프로젝트(gumba)가 쓴다. `.env` 의 `BETTER_AUTH_URL`·`NEXT_PUBLIC_APP_URL` 도 7777 로 맞춰야 로그인·로그아웃·공개 헤더 `useSession` 이 동작한다(사용자 작업, AI 는 `.env` 접근 불가).
- QA 데이터(세션 4 결정): 공용 DB 의 QA 흔적(자유게시판 글 `050aa2f0`·댓글·좋아요, 질문 글 `ce90f6b2`·채택 댓글·원장 +2/+10, 오사카 트립 좋아요, tester 소개)은 전부 유지하고 나중에 한 번에 삭제한다.
- 브라우저 캡처(세션 4): 백그라운드 탭에서는 motion 의 페이지 fade·reveal 이 늦게 끝나 옅게 찍힌다 → 캡처 전 `[style*="opacity"]{opacity:1!important;transform:none!important}` 스타일을 주입한다(측정용, 코드 아님). 비로그인 표면은 `http://[::1]:7777`(쿠키 분리, 확장 권한 허용)로 본다. 127.0.0.1 은 확장 권한이 없다.
- 에이전트 운용(ADR-0031, 세션 3): `Agent` 도구 금지, 위임은 `Workflow` 의 `agent()` 로만. 구현 Opus max·리뷰 Opus high·리서치/사실 확인 Sonnet. 파일을 동시에 바꾸는 에이전트가 2개 이상일 때만 `isolation: 'worktree'`. 워크트리 결과는 `git -C <wt> diff HEAD` patch 를 `git apply --3way` 로 이식하고 신규 파일은 복사, 마이그레이션은 메인에서 `bun run db:generate` 로 다시 생성. 끝난 워크트리는 `git worktree remove --force`(push 와 같은 명령에 두면 가드 훅이 `-f`·"fast-forward" 문자열을 force push 로 오인해 차단하므로 분리).
- 에이전트 운용(세션 4 지시, ADR-0031 운용 메모 추기): **메인(Fable)은 사용자 대화와 Workflow 지시·취합 등 orchestration 만** 한다. 구현·리뷰·검증·브라우저 실측·문서 편집·커밋·push·마이그레이션 적용·배포 확인은 전부 Workflow 에이전트가 수행한다. 모델 배분과 `Agent` 도구 금지는 그대로.
- 게시판 목록 계약(ADR-0034): `shared/constant/community.ts` 의 `DEFAULT_BOARDS` 는 마이그레이션 0006 시드와 레일 하위 메뉴가 함께 참조한다. 게시판을 추가·변경하면 **두 곳을 같이** 고친다.
- dev 오리진(ADR-0034): `next.config.ts` 의 `allowedDevOrigins` 에 `localhost`·`127.0.0.1`·`[::1]` 을 둔다. 없으면 Next 16 의 크로스 사이트 dev 차단이 `[::1]` 오리진의 `/_next/*` 를 403 으로 막아 비로그인 검증용 루프백 호스트가 하이드레이션되지 않는다(프로덕션 빌드에는 영향 없음).
- 지구본 히트 테스트(ADR-0035): 포인터 핸들러는 **이미 그리는 글로우 튜브**에 붙인다. 별도의 보이지 않는 히트 mesh 를 겹치면 "보이는 선 ≠ 잡히는 선" 이 되어 이웃 호를 잡는다(실측으로 확인·되돌림). 호를 굵게 잡고 싶으면 `GLOBE_ARC_STYLE` 의 `radiusScale` 로 조절한다.
- 검증 횟수(사용자 지시 2026-09-10, ADR-0036 §6): **검증은 한 번만 한다.** 구현 에이전트가 typecheck·lint·prettier·`bun test`(필요하면 자체 브라우저 확인)까지 끝내면 별도의 리뷰·실측·재확인 단계를 두지 않고 문서 → 배포로 간다. 라이트·다크 전수 실측·리뷰 렌즈는 사용자가 따로 요청할 때만 넣는다. 4-4d·4-4e 처럼 "구현 → 리뷰 → 수정 → 실측 → 수정 → 재확인" 5단계로 도는 것은 과하다는 지적이다.
- 환경변수(ADR-0036 §5): 키 목록·용도·발급 방법·로컬/Vercel/빌드 타임 여부는 **`docs/env.md` 가 정본**이다(코드 정본은 `shared/lib/env.ts`·`next.config.ts`). `.env.example` 은 AI 가 읽지도 쓰지도 못하므로 붙여 넣을 블록을 그 문서 §2 에 둔다. 새 키가 생기면 이름만 문서와 `.env.example` 에 더한다.
- 화면 규칙(ADR-0042): 새 화면은 `PageBar` → `SubBar` → `SectionBar` → `bg-card` 내용 순서로 쌓고 선은 `gap-px bg-seam` 으로 만든다.
- 게시판 진입 경로(ADR-0036): 레일 tree · 공개 헤더 드롭다운 · `BoardCells`(홈·인트로) · `/boards` 인덱스 넷이 전부 `DEFAULT_BOARDS` 를 읽는다. 게시판을 추가하면 마이그레이션 시드와 이 상수만 고치면 넷이 따라온다.
