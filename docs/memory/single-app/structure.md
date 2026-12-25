# 단일 앱의 이름과 구조

기준일: 2026-12-25. 앱 11개를 Next.js 앱 하나로 합치고 `gumyo.net`, mail, rirekisyo 를 더해 사이트는 14개다. 여기에 쓰는 폴더 이름, 파일 이름, 공통 규칙, 작업 순서를 고정한다. 결정은 `docs/acknowledge/2026-12-25-single-app.md`, 할 일은 `docs/PROCESS.md` 4절에 있다. 이 문서와 결정 문서가 다르면 결정 문서를 따른다.

앱 전체를 조사한 결과에서 겹치는 이름을 하나로 정한 것이다. 코드로 확인할 수 있는 내용은 레포에서 확인했다. 빌드와 화면은 실행하지 않았으므로 실행해서 정할 것은 그렇게 적었다.

## 사이트 표

이 표는 `src/shared/constants/site.ts` 하나에만 코드로 둔다. `proxy.ts`, 메타데이터, 요청 출처 검사, 개발 설정이 모두 여기서 읽는다.

| 폴더 이름 | 운영 호스트 | 개발 호스트 | 환경변수 접두사 |
| --- | --- | --- | --- |
| `badge` | badge.hyns.dev | badge.localhost:3000 | `BADGE_` |
| `blog` | blog.gumyo.net | blog.localhost:3000 | `BLOG_` |
| `calendar` | calendar.gumyo.net | calendar.localhost:3000 | `CALENDAR_` |
| `gumyo` | gumyo.net | gumyo.localhost:3000 | `GUMYO_` |
| `iidx-rank` | iidx.hyns.dev | iidx-rank.localhost:3000 | `IIDX_` |
| `keyboard-studio` | keyboard.gumyo.net | keyboard-studio.localhost:3000 | `KEYBOARD_` |
| `luck` | luck.gumyo.net | luck.localhost:3000 | `LUCK_` |
| `mail` | mail.gumyo.net | mail.localhost:3000 | `MAIL_` |
| `resume` | resume.gumyo.net | resume.localhost:3000 | `RESUME_` |
| `rirekisyo` | rirekisyo.gumyo.net | rirekisyo.localhost:3000 | `RIREKISYO_` |
| `scan-cropper` | photo.hyns.dev | scan-cropper.localhost:3000 | `SCAN_` |
| `storage` | storage.gumyo.net | storage.localhost:3000 | `STORAGE_` |
| `trender` | trend.gumyo.net | trender.localhost:3000 | `TRENDER_` |
| `trip` | trip.gumyo.net | trip.localhost:3000 | `TRIP_` |

- 폴더 이름은 `apps/` 의 이름을 그대로 쓴다. `iidx`, `keyboard`, `photo` 로 줄이지 않는다.
- `gumyo.net` 은 `gumyo` 하나다. admin, manage, policy 는 그 아래의 라우트로 나누고 사이트로 세지 않는다.
- 접두사는 폴더 이름의 첫 낱말이다. `IIDX_` 와 `TRIP_` 은 결정 문서에 이미 적혀 있다.
- 브라우저에 보이는 값은 `NEXT_PUBLIC_` 이 앞에 온다. 예: `NEXT_PUBLIC_HUB_API_URL`.
- 코드의 표에는 이름, 기본 언어, 언어별 접두사 칸도 있다.
- mail 의 언어는 한국어와 영어 둘이고 주소는 늘 `/ko` 나 `/en` 으로 시작한다. 다른 사이트와 달리 기본 언어도 주소에서 숨기지 않는다.
- 표에는 운영 주소만 상수로 두고, 환경변수로 주소를 덮어쓰는 일은 서버 전용 파일 `src/shared/server/site-origin.ts` 로 나눈다.
- 덮어쓰는 환경변수의 이름은 접두사에 `SITE_URL` 을 붙인다. 예: `GUMYO_SITE_URL`. 사이트 표의 `originOverride` 칸이 덮어쓰는 때를 정한다. hub 로그인을 쓰는 blog, calendar, gumyo, mail, resume, rirekisyo, storage, trender 는 `always`, trip 은 `development`, 나머지는 `null` 이다. 공통 파일에 사이트 이름을 적지 않으려고 표의 칸으로 둔다.
- hub 로그인을 시험하는 사이트는 운영 주소와 겹치지 않는 시험 호스트를 쓴다. 시험 호스트는 위 환경변수로 넣는다. 시험 호스트와 쿠키 범위는 문서와 사이트 표에 적지 않는다.

## 루트 폴더

| 경로 | 내용 |
| --- | --- |
| `src/app/sites/<사이트>/` | 사이트의 라우트와 root layout, `globals.css` |
| `src/app/i18n/` | next-intl 요청 설정과 타입 |
| `src/instrumentation-client.ts` | 라우터보다 먼저 `popstate` 를 듣는다. 편집 중의 뒤로 가기를 막는 데 필요하므로 지우지 않는다 |
| `src/widgets/` | 데이터를 읽고 조각을 조립한 화면 |
| `src/features/` | props 만 받는 화면 조각 |
| `src/entities/` | 데이터 조회, 변경, 타입 |
| `src/shared/` | 공통 UI, 함수, 상수, 서버 코드 |
| `public/sites/<사이트>/` | 사이트의 정적 파일 |
| `assets/fonts/` | 화면의 고정폭 글꼴과 라이선스 |
| `assets/og/` | OG 이미지용 글꼴과 라이선스 |
| `vendor/keyboard-studio/` | 기판 도형과 3D 모델 원본 |
| `cloudflare/trip-mail-worker/` | 따로 배포하는 메일 Worker |
| `drizzle/<사이트>/` | 마이그레이션과 `drizzle.config.ts` |
| `scripts/` | 공통 스크립트. 사이트 것은 `scripts/<사이트>/` |
| `deploy/` | 서버 cron 일정, nginx 와 compose 예시, 컨테이너에서 쓰는 캐시 처리기. 이미지를 만드는 `Dockerfile` 은 레포 루트에, 워크플로는 `.github/workflows/image.yml` 에 둔다 |
| `tests/setup.ts` | 모든 테스트의 준비 파일 |
| `tests/<레이어>/<사이트 또는 공통 이름>/` | 테스트 |
| `tests/scripts/` | `scripts/` 의 시험 |
| `tests/app/<사이트>/` | 라우트와 메타데이터 시험 |
| `tests/fixtures/`, `tests/support/` | 시험 자료와 도우미. 사이트 것은 그 아래의 `<사이트>/` |
| `docs/assets/` | README 에 넣는 그림 |
| `docs/utils/visual-qa/` | 화면 점검 도구 |
| `docs/utils/site-check/` | 띄운 서버의 사이트별 응답과 브라우저 오류 검사 |

- 사이트 하나만 다루는 명령은 뒤에 사이트 이름을 붙인다. 예: `db:migrate:trip`. 공통 명령은 `check:imports`, `check:env`, `prepare:deploy` 처럼 사이트 이름이 없다.
- 번역 모의 함수는 `tests/support/next-intl.ts` 에 둔다.
- 테스트는 `src/` 에 두지 않는다. 소스 옆의 테스트와 `__tests__` 폴더도 `tests/` 로 옮긴다. Tailwind 탐색과 빌드의 타입 검사 범위에서 빼기 쉽다.
- 표본을 만드는 함수, 가짜 서버, 모의 설정은 시험 옆이 아니라 `tests/support/` 에 둔다. hub 를 부르는 서버 코드의 시험은 `tests/support/fake-hub.ts` 를 쓴다. 쿠키를 바꿔 가며 시험하는 `tests/shared/api/hub-server-fetch.test.ts` 와 `tests/entities/auth/session.server.test.ts` 는 예외로 서버와 `next/headers` 모의를 따로 둔다. 조회 hook 의 시험은 `create-query-wrapper.tsx` 로 감싸고, 토스트는 `fake-toast.ts` 로 확인한다. `tests/fixtures/` 에는 원본 그대로 읽는 파일만 둔다. Prettier 대상에서 빠지는 폴더다.
- iidx-rank 의 HTML 시험 자료는 `tests/fixtures/` 로 옮기고 Prettier 대상에서 뺀다.

## 레이어와 폴더 규칙

- 여러 사이트가 쓰면 레이어 바로 아래에 둔다. 예: `src/features/comment/comment-form.tsx`.
- 한 사이트만 쓰면 레이어 안의 사이트 폴더에 둔다. 예: `src/features/trip/day-list/day-list.tsx`.
- `features` 와 `widgets` 의 사이트 폴더에는 조각마다 폴더를 둔다. 파일이 하나뿐인 컴포넌트, hook, 함수도 같다. 사이트 폴더 바로 아래에는 파일을 두지 않는다. 예: `src/features/trip/page-bar/page-bar.tsx`.
- 관리 화면이 다른 사이트와 함께 쓰는 것은 처음부터 레이어 바로 아래에 만든다. gumyo 가 다른 사이트 폴더를 가져오지 않게 하려는 것이다.
- 의존은 `app → widgets → features → entities → shared` 순서로 아래로만 향한다. 같은 레이어끼리는 가져올 수 있지만 순환은 만들지 않는다.
- 사이트 폴더끼리는 서로 가져오지 않는다. 레이어 바로 아래의 공통 코드도 사이트 폴더를 가져오지 않는다. 사이트마다 다른 값은 속성이나 인자로 받는다.
- `features` 는 데이터를 직접 읽지 않는다. 여러 `features` 가 함께 쓰는 표시 조각은 `src/shared/ui` 에 둔다. 아바타와 작성자 한 줄이 여기에 든다.
- alias 는 레이어마다 하나다: `@app/*`, `@widgets/*`, `@features/*`, `@entities/*`, `@shared/*`. `@/*`, `@lib/*`, `@ui/*` 는 없앤다. 레이어 밖은 `@proxy`(`src/proxy.ts`), `@tests/*`, `@scripts/*` 셋이고 시험과 스크립트만 쓴다. `src` 에서 가져오면 `check:imports` 가 잡는다.
- 폴더를 묶어 다시 내보내는 `index.ts` 를 만들지 않는다. 파일 경로로 바로 가져온다.
- `src/shared` 안은 사이트, 종류 순서로 둔다. 예: `src/shared/trip/constants/legal.ts`, `src/shared/iidx-rank/server/db/`.
- 종류 이름은 `api`, `constants`, `hooks`, `i18n`, `lib`, `messages`, `providers`, `proxy`, `query`, `server`, `styles`, `ui` 로 정한다. `constant`, `hook`, `provider`, `util`, `config` 는 쓰지 않는다.
- `src/shared/ui` 의 컴포넌트는 폴더 없이 파일 하나로 둔다.
- `src/shared/api` 에는 hub 를 부르는 코드와 응답 규격을 둔다. `src/shared/server` 에는 이 앱의 서버가 응답할 때 쓰는 코드를 둔다.
- 서버에서만 쓰는 파일은 `post.ts` 처럼 접미사 없이 두거나 `.server.ts` 를 붙인다. 두 경우 모두 `server-only` 를 가져온다. `create-env.ts`, `create-libsql-db.ts`, 사이트의 `server/env.ts` 와 `server/db/` 는 예외다. `drizzle.config.ts` 와 `scripts/` 가 Next 밖에서 가져온다. 브라우저 전용 파일은 `.client.ts` 를 붙인다.
- `'use server'` 는 `src/entities` 의 `*.action.ts` 에만 둔다.
- 사이트마다 반복되는 파일의 자리는 아래와 같다.

| 파일 | 자리 |
| --- | --- |
| 사이트 고유 상수 | `src/shared/<사이트>/constants/site.ts` |
| 환경변수 스키마 | `src/shared/<사이트>/server/env.ts` |
| DB 연결과 스키마 | `src/shared/<사이트>/server/db/` |
| 파일 저장소 설정 | `src/shared/<사이트>/server/storage.ts` |
| 조회 키 | `src/shared/<사이트>/query/query-key.ts` |
| 번역 문구 | `src/shared/<사이트>/messages/{ko,ja,en}.json` |
| 자체 인증 | `src/entities/<사이트>/auth/` |
| 사이트 고유 JSON-LD | `src/features/<사이트>/json-ld/` |
| 머리글 조립 | `src/widgets/<사이트>/site-header/` |
| 셸 조립 | `src/widgets/<사이트>/app-shell/` |
| 사이트 CSS | `src/app/sites/<사이트>/globals.css` |

## 공통 데이터 이름

badge, calendar, mail, resume, storage 는 사이트 이름이면서 데이터 이름이다. 레이어 바로 아래에서 사이트 이름 14개는 사이트 폴더로만 쓴다. 여러 사이트가 쓰는 데이터에는 아래 이름을 쓴다. 이 규칙은 `check:imports` 가 검사한다.

| 데이터 | 폴더 | 쓰지 않는 이름 |
| --- | --- | --- |
| hub 세션 | `src/entities/auth` | `session` |
| 일정, 그룹, 구독 | `src/entities/hub-calendar` | `calendar` |
| 보관함의 파일과 폴더 | `src/entities/drive` | `storage` |
| 메일함 | `src/entities/mailbox` | `mail` |
| 웹 이력서 | `src/entities/web-resume` | `resume` |
| 履歴書와 職務経歴書, 이력서 기록의 공통 규격 | `src/entities/japanese-resume` | `rirekisyo`, `resume` |
| hub AI | `src/entities/ai` | `calendar/ai` |
| 블로그 글 | `src/entities/post` | `article` |
| 블로그 댓글 | `src/entities/post-comment` | `comment` |
| 카테고리 | `src/entities/category` | 없음 |
| 태그 | `src/entities/tag` | 없음 |
| 블로그 이미지 | `src/entities/blog-image` | `image` |
| 블로그 로그 | `src/entities/blog-message` | `message`, `log` |
| 블로그 설정과 링크 | `src/entities/site-settings` | `site-link` |
| 파일 올리기 | `src/entities/upload` | `shared/api/upload-prepared-file` |

- 메일 계정, Spotify, 날씨, 회원처럼 관리 화면만 쓰는 hub 데이터는 `src/entities/gumyo/<이름>` 에 둔다. 다른 사이트가 쓰게 되면 레이어 바로 아래로 올린다.
- trip 의 AI 데이터는 hub AI 와 모양과 저장소가 다르다. `src/entities/trip/ai` 에 두고 함수와 조회 키 이름에 `trip` 을 붙인다.
- iidx-rank 와 trip 의 게시판, 댓글, 차단, 프로필 데이터는 DB 가 달라 합치지 않는다. 화면 조각만 함께 쓴다.

## 공통 파일 이름표

공통 파일은 이 이름으로만 만든다. 새 공통 파일이 필요하면 이 표에 먼저 적는다. 중괄호는 여러 파일을 뜻한다. `post{,.action}.ts` 는 `post.ts` 와 `post.action.ts` 다.

- 화면 조각의 줄은 2026-12-25 에 승인한 [화면 조각의 기준](./ui-spec.md)에 맞춰 고쳤다.
- 쓰는 사이트는 조사에서 확인한 곳이다. 다른 공통 파일이 안에서만 쓰는 경우는 빠져 있을 수 있다. 사이트를 옮기면서 고친다.
- gumyo 는 쓰임이 확인된 곳에만 적었다. 관리 화면의 시안이 승인되면 다시 맞춘다.

| 경로 | 하는 일 | 쓰는 사이트 |
| --- | --- | --- |
| `src/proxy.ts` | Host 로 사이트를 고르고 내부 경로로 바꾼다 | 모두 |
| `src/instrumentation-client.ts` | 라우터보다 먼저 `popstate` 를 듣는다. 편집 중의 뒤로 가기를 막는 데 필요하므로 지우지 않는다 | 모두 |
| `src/instrumentation.ts` | 서버가 뜰 때 `check-server-actions-key.ts` 를 부르고, 서버 오류를 `log-request-error.ts` 로 넘긴다 | 모두 |
| `src/app/global-not-found.tsx` | 사이트를 알 수 없는 요청의 404 | 모두 |
| `src/app/not-found.tsx` | root layout 이 부른 `notFound()` 의 404. 위 화면을 그대로 쓴다 | 모두 |
| `src/app/global-error.tsx` | root layout 까지 실패했을 때의 최소 화면 | 모두 |
| `src/app/global-fallback.css` | 위 두 화면만 쓰는 CSS | 모두 |
| `src/app/api/health/route.ts` | 컨테이너 상태 확인 | 모두 |
| `src/app/i18n/request.ts` | 사이트별 문구와 시간대 선택 | iidx-rank, mail, trip |
| `src/app/i18n/next-intl.d.ts` | 다섯 사이트를 모두 받는 문구 타입 | iidx-rank, mail, scan-cropper, storage, trip |
| `src/widgets/login/login-provider-param.constant.ts` | 실패한 로그인 제공자를 싣는 주소 값의 이름 | blog, calendar, gumyo, storage, trender |
| `src/widgets/login/social-login-panel.tsx` | hub 계정 소셜 로그인 화면 | blog, calendar, gumyo, storage, trender |
| `src/widgets/post/post-admin-menu.client.tsx` | 글 관리 메뉴와 데이터 연결 | blog, gumyo |
| `src/features/account-menu/account-menu.tsx` | 계정 메뉴 | blog, gumyo, iidx-rank, storage, trip |
| `src/features/account-menu/account-summary.tsx` | 계정 메뉴 맨 위의 사용자 요약 | blog, gumyo, iidx-rank, storage, trip |
| `src/features/ai-chat/ai-chat-cancel-button.tsx` | 답변을 멈추는 칸 | calendar, rirekisyo, trip |
| `src/features/ai-chat/ai-chat-input.tsx` | 질문 입력창 | calendar, rirekisyo, trip |
| `src/features/ai-chat/ai-chat-message-list.tsx` | 대화 목록 | calendar, rirekisyo, trip |
| `src/features/ai-chat/ai-chat-message.tsx` | 말풍선 하나 | calendar, rirekisyo, trip |
| `src/features/ai-chat/ai-chat-model-bar.tsx` | 제공자, 모델, 추론 강도를 고르는 막대 | calendar, rirekisyo, trip |
| `src/features/app-shell/app-shell.tsx` | 접히는 사이드바와 본문 틀 | gumyo, iidx-rank, rirekisyo, trip |
| `src/features/app-shell/app-sidebar-trigger.tsx` | 사이드바 여닫기 버튼 | gumyo, iidx-rank, rirekisyo, trip |
| `src/features/app-shell/page-frame-bar.tsx` | 셸 안에서만 위에 붙는 제목 막대 | gumyo, iidx-rank, rirekisyo, trip |
| `src/features/app-shell/page-frame.tsx` | 제목 막대와 스크롤 본문 | gumyo, iidx-rank, trip |
| `src/features/app-shell/sidebar-cell-class.constant.ts` | 사이드바 바닥 칸의 클래스 | gumyo, iidx-rank, rirekisyo, trip |
| `src/features/app-shell/sidebar-footer.tsx` | 사이드바 바닥의 테마, 언어, 계정 칸 | gumyo, iidx-rank, trip |
| `src/features/app-shell/sidebar-nav-link.tsx` | 사이드바 메뉴 한 줄 | gumyo, iidx-rank, rirekisyo, trip |
| `src/features/app-shell/sidebar-nav.tsx` | 사이드바 메뉴 | gumyo, iidx-rank, trip |
| `src/features/app-shell/use-app-sidebar.tsx` | 사이드바 상태 | gumyo, iidx-rank, rirekisyo, trip |
| `src/features/attachment-images/attachment-images.tsx` | 작은 그림 묶음과 크게 보기 | blog, gumyo, trip |
| `src/features/auth/google-icon.tsx` | Google 아이콘 | calendar, gumyo, rirekisyo, storage |
| `src/features/auth/login-action-row-class.constant.ts` | 로그인 버튼 줄의 배치 클래스 | blog, calendar, gumyo, iidx-rank, storage, trender, trip |
| `src/features/auth/login-feature-list.tsx` | 로그인 화면 오른쪽의 사이트 소개 | calendar, gumyo, storage, trender, trip |
| `src/features/auth/login-form.tsx` | 아이디와 비밀번호 로그인 폼 | iidx-rank, trip |
| `src/features/auth/login-layout.tsx` | 로그인과 가입 화면의 두 칸 배치 | blog, calendar, gumyo, storage, trender, trip |
| `src/features/auth/naver-icon.tsx` | 네이버 아이콘 | iidx-rank, trip |
| `src/features/auth/social-sign-in-buttons.tsx` | 소셜 로그인 버튼 묶음 | blog, calendar, gumyo, iidx-rank, storage, trender, trip |
| `src/features/blocked-user-list/blocked-user-list.tsx` | 차단한 사용자 목록 | iidx-rank, trip |
| `src/features/board/post-form.tsx` | 게시글 작성 폼 | iidx-rank, trip |
| `src/features/board/post-header.tsx` | 게시글 머리글 | blog, iidx-rank, trender, trip |
| `src/features/board/post-option-field.tsx` | 글 종류와 연결할 여행 고르기 | iidx-rank, trip |
| `src/features/board/post-row.tsx` | 게시판의 글 행. `ledger-row.tsx` 를 쓴다 | iidx-rank, trip |
| `src/features/caldav-profile-dialog/caldav-profile-dialog.tsx` | CalDAV 연결 정보 대화상자 | calendar, gumyo |
| `src/features/caldav-profile-dialog/caldav-profile-form.tsx` | CalDAV 연결 정보의 입력과 복사 | calendar, gumyo |
| `src/features/caldav-profile-dialog/create-caldav-profile.ts` | CalDAV 프로필 파일의 내용 | calendar, gumyo |
| `src/features/calendar-event-form/calendar-color-field.tsx` | 색 고르기 필드 | calendar, gumyo |
| `src/features/calendar-event-form/calendar-event-date-row.tsx` | 시작이나 끝의 날짜와 시각 한 줄 | calendar, gumyo |
| `src/features/calendar-event-form/calendar-event-fields.tsx` | 일정 입력 필드 | calendar, gumyo |
| `src/features/calendar-event-form/calendar-text-field.tsx` | 한 줄 입력 필드 | calendar, gumyo |
| `src/features/calendar-group-form/calendar-group-fields.tsx` | 일정 그룹의 이름과 색 필드 | calendar, gumyo |
| `src/features/comment/comment-form.tsx` | 댓글 입력 폼 | blog, iidx-rank, trip |
| `src/features/comment/comment-item.tsx` | 댓글 한 줄 | blog, iidx-rank, trip |
| `src/features/comment/comment-layout.constant.ts` | 댓글 폼 자리의 높이와 답글 들여쓰기 | blog, iidx-rank, trip |
| `src/features/comment/comment-manage-menu.client.tsx` | 댓글 숨김과 삭제 메뉴 | blog, gumyo |
| `src/features/comment/comment-section.tsx` | 댓글 구역의 머리, 폼, 목록, 상태 | blog, iidx-rank, trip |
| `src/features/comment/comment-sign-in-prompt.tsx` | 댓글 로그인 안내 | blog, iidx-rank, trip |
| `src/features/folder-picker/create-folder-picker-items.ts` | 폴더 목록을 고르기 창의 행으로 바꾸기 | gumyo, storage |
| `src/features/folder-picker/folder-picker-form.tsx` | 폴더 목록과 고르기 | gumyo, storage |
| `src/features/folder-picker/folder-picker-skeleton.tsx` | 폴더 목록의 로딩 뼈대 | gumyo, storage |
| `src/features/folder-picker/folder-picker.tsx` | 옮길 폴더 고르기 | gumyo, storage |
| `src/features/image-field/image-field.tsx` | 설정 화면의 사진 행 | iidx-rank, trip |
| `src/features/image-tile/image-tile.tsx` | 이미지 라이브러리 타일 | blog, gumyo |
| `src/features/issued-secret/issued-secret.tsx` | 발급한 비밀 값 한 번 보이기 | gumyo, trip |
| `src/features/landing/feature-cell.tsx` | 기능 설명 칸 | calendar, scan-cropper, storage, trip |
| `src/features/landing/feature-grid.tsx` | 기능 설명 격자 | calendar, scan-cropper, storage, trip |
| `src/features/landing/landing-cta.tsx` | 소개 화면 끝의 시작 유도 | calendar, storage, trip |
| `src/features/landing/landing-hero.tsx` | 소개 화면 첫 구역 | calendar, scan-cropper, storage, trip |
| `src/features/landing/landing-split.tsx` | 왼쪽 글 칸과 오른쪽 내용으로 나누는 구역 | calendar, scan-cropper, storage, trip |
| `src/features/landing/lead-text.tsx` | 구역 막대 아래의 첫 문장과 설명 | calendar, scan-cropper, storage, trip |
| `src/features/landing/step-list.tsx` | 번호가 있는 단계 목록 | scan-cropper, trip |
| `src/features/legal-document/legal-document.tsx` | 약관과 방침의 본문 틀 | gumyo, iidx-rank, trip |
| `src/features/legal-document/legal-list.tsx` | 약관 글머리 목록 | gumyo, iidx-rank |
| `src/features/legal-document/legal-section.tsx` | 약관 절 | gumyo, iidx-rank |
| `src/features/markdown/create-anchor-mover.ts` | 없어지는 요소의 id 를 남는 요소로 옮기기 | blog, trender |
| `src/features/markdown/hast-block.ts` | 블록 요소인지 판별 | blog, trender |
| `src/features/markdown/heading-tag-pattern.constant.ts` | 제목 태그를 찾는 정규식 | blog, trender |
| `src/features/markdown/markdown-*.tsx` | 마크다운 요소별 표시 | blog, trender |
| `src/features/markdown/markdown-class-name.constant.ts` | 변환 단계와 화면이 함께 쓰는 클래스 이름 | blog, trender |
| `src/features/markdown/markdown-image-sizes.ts` | 본문 그림의 크기 계산 | blog, trender |
| `src/features/markdown/markdown-sanitize-schema.constant.ts` | 정화 목록 | blog, trender |
| `src/features/markdown/markdown.type.ts` | 문구와 그림 정보의 타입 | blog, trender |
| `src/features/markdown/read-hash-link-target.ts` | 본문 안 링크가 가리키는 id 읽기 | blog, trender |
| `src/features/markdown/rehype-*.ts` | 본문 변환과 정화 단계 | blog, trender |
| `src/features/markdown/render-html.ts` | 외부 HTML 본문 렌더링 | trender |
| `src/features/markdown/render-markdown.ts` | 마크다운 본문 렌더링 | blog, trender |
| `src/features/markdown/toc.type.ts` | 목차 타입 | blog, trender |
| `src/features/markdown/wrap-lines.ts` | 블록 안의 글을 줄마다 감싸기 | blog, trender |
| `src/features/name-dialog/name-dialog.tsx` | 이름 입력 대화상자 | gumyo, storage |
| `src/features/name-dialog/name-form.tsx` | 이름 입력 폼 | gumyo, storage |
| `src/features/og/fit-og-headline.ts` | OG 제목 크기 맞춤 | blog, calendar, trip |
| `src/features/og/measure-og-text.ts` | OG 글자 폭 계산 | badge, blog, calendar, trip |
| `src/features/og/og-fact.tsx` | OG 정보 칸 | blog, calendar, trip |
| `src/features/og/og-frame-layout.constant.ts` | OG 틀 치수 | blog, calendar, trip |
| `src/features/og/og-frame.tsx` | OG 이미지 틀 | blog, calendar, trip |
| `src/features/option-combobox/option-combobox.tsx` | 검색해서 고르는 상자 | blog, gumyo, trip |
| `src/features/option-combobox/option-row.tsx` | 검색 목록의 한 줄 | blog, gumyo, trip |
| `src/features/post-flags/post-flags.tsx` | 글 공개, 고정 같은 상태 전환 | blog, gumyo |
| `src/features/profile-header/profile-header.tsx` | 공개 프로필의 64px 띠 | iidx-rank, trip |
| `src/features/quota-bar/quota-bar.tsx` | 용량 막대 | gumyo, storage |
| `src/features/reaction-toggle/reaction-toggle.tsx` | 좋아요와 북마크 버튼 | trender, trip |
| `src/features/rich-text/create-event-channel.ts` | 편집기 안의 이벤트 전달 | iidx-rank, trip |
| `src/features/rich-text/get-rich-text-heading.ts` | 저장된 제목 단계에 맞는 태그와 `data-level` | iidx-rank, trip |
| `src/features/rich-text/get-youtube-embed-source.ts` | 유튜브 주소를 재생기 주소로 바꾸기 | iidx-rank, trip |
| `src/features/rich-text/move-cursor-after-block.ts` | 넣은 그림이나 영상 다음 문단으로 커서 옮기기 | iidx-rank, trip |
| `src/features/rich-text/pasted-html.ts` | 붙여넣은 HTML 정리 | iidx-rank, trip |
| `src/features/rich-text/rich-text-content.tsx` | Tiptap 본문 출력 | iidx-rank, trip |
| `src/features/rich-text/rich-text-editor.tsx` | Tiptap 편집기 | iidx-rank, trip |
| `src/features/rich-text/rich-text-editor.type.ts` | 편집기 파일들이 함께 쓰는 타입 | iidx-rank, trip |
| `src/features/rich-text/rich-text-heading-view.ts` | 편집기 제목 표시 | iidx-rank, trip |
| `src/features/rich-text/rich-text-image-alt-popover.tsx` | 이미지 설명 입력 | iidx-rank, trip |
| `src/features/rich-text/rich-text-popover-field.tsx` | 도구 줄의 작은 창에 넣는 입력 하나 | iidx-rank, trip |
| `src/features/rich-text/rich-text-status-bar.tsx` | 편집기 아래의 글자 수와 그림 수 | iidx-rank, trip |
| `src/features/rich-text/rich-text-toggle-action.constant.ts` | 켜고 끄는 서식의 표 | iidx-rank, trip |
| `src/features/rich-text/rich-text-toolbar.tsx` | 편집기 도구 줄 | iidx-rank, trip |
| `src/features/rich-text/rich-text-url-popover.tsx` | 링크 주소 입력 | iidx-rank, trip |
| `src/features/site-footer/site-footer-link-section.tsx` | 바닥글의 링크 묶음 | blog |
| `src/features/site-footer/site-footer.tsx` | 바닥글 | blog, calendar, storage, trip |
| `src/features/site-header/login-cell.tsx` | 머리글과 사이드바의 로그인 칸 | blog, calendar, iidx-rank, storage, trender, trip |
| `src/features/site-header/site-nav.client.tsx` | 머리글 메뉴 | blog, calendar, trender, trip |
| `src/features/site-settings-form/*.{ts,tsx}` | 블로그 사이트 설정 폼 | blog, gumyo |
| `src/features/web-resume/*.{ts,tsx}` | 웹 이력서 화면과 편집 조각 | gumyo, resume |
| `src/features/sortable-rows/reorder.ts` | 옮긴 행의 자리 계산 | rirekisyo, trip |
| `src/features/sortable-rows/sortable-rows.tsx` | 끌거나 키보드로 순서를 바꾸는 목록 | rirekisyo, trip |
| `src/entities/ai/ai.{api,query,type}.ts` | hub AI 연결, 모델, 대화 | calendar, gumyo, mail, rirekisyo |
| `src/entities/ai/ai.query-options.ts` | 서버와 브라우저가 함께 쓰는 AI 조회 옵션 | calendar, gumyo, mail, rirekisyo |
| `src/entities/auth/auth-client.ts` | 현재 주소의 `/api/auth` 를 부르는 인증 클라이언트 | blog, calendar, gumyo, iidx-rank, mail, rirekisyo, storage, trender |
| `src/entities/auth/auth-error.ts` | 인증 오류를 문구 키로 바꾸기 | iidx-rank, rirekisyo, trip |
| `src/entities/auth/require-viewer.server.ts` | 로그인과 관리자 확인 | blog, calendar, gumyo, storage, trender |
| `src/entities/auth/session.query.ts` | 세션 조회와 useViewer | blog, calendar, gumyo, mail, resume, storage, trender |
| `src/entities/auth/session.schema.ts` | hub 세션 스키마 | blog, calendar, gumyo, resume, storage, trender |
| `src/entities/auth/session.server.ts` | 서버의 hub 세션 조회 | blog, calendar, gumyo, mail, storage, trender |
| `src/entities/auth/use-sign-out.ts` | 로그아웃과 캐시 정리 | blog, calendar, gumyo, iidx-rank, mail, storage, trender, trip |
| `src/entities/auth/use-social-sign-in.ts` | 소셜 로그인 시작 | blog, calendar, gumyo, iidx-rank, mail, rirekisyo, storage, trip |
| `src/entities/blog-image/blog-image-admin{,.schema}.ts` | 관리자용 이미지 목록 | gumyo |
| `src/entities/blog-image/blog-image.{schema,api,query}.ts` | 블로그 이미지 자산 | blog, gumyo |
| `src/entities/blog-message/blog-message{,.schema,.action,.client,.constant}.ts` | 블로그 로그 | blog, gumyo |
| `src/entities/category/category{,.schema,.action}.ts` | 글 카테고리 | blog, gumyo |
| `src/entities/drive/drive.*.ts` | 파일 보관함의 파일과 폴더 | gumyo, storage |
| `src/entities/hub-calendar/hub-calendar.{api,query,type,validate}.ts` | 일정, 그룹, 구독 | calendar, gumyo |
| `src/entities/japanese-resume/japanese-resume-content.schema.ts` | 履歴書와 職務経歴書의 칸, 빈 내용, 저장된 문서를 읽는 규칙 | gumyo, rirekisyo |
| `src/entities/japanese-resume/japanese-resume.{schema,api,query}.ts` | 履歴書와 職務経歴書의 목록, 상세, 만들기, 고치기, 삭제 | rirekisyo |
| `src/entities/japanese-resume/own-resume.schema.ts` | 내 이력서 기록(웹 이력서 포함)의 종류, 주소, 오류 코드, 응답 규격 | gumyo, rirekisyo |
| `src/entities/mailbox/*.ts` | 메일의 계정, 폴더, 글, 임시보관, 동기화 | mail |
| `src/entities/post-comment/post-comment{,.schema,.action,.client}.ts` | 블로그 댓글 | blog, gumyo |
| `src/entities/post/post-admin{,.schema}.ts` | 관리용 글 조회 | blog, gumyo |
| `src/entities/post/post{,.schema,.action,.client}.ts` | 블로그 글 | blog, gumyo |
| `src/entities/site-settings/site-link*.ts` | 블로그 외부 링크 | blog, gumyo |
| `src/entities/site-settings/site-settings{,.schema,.action,.client,.constant}.ts` | 블로그 사이트 설정 | blog, gumyo |
| `src/entities/tag/tag{,.schema,.action}.ts` | 글 태그 | blog, gumyo |
| `src/entities/upload/send-to-upload-server.ts` | hub 업로드 서버로 보내기 | blog, gumyo, storage |
| `src/entities/upload/store-uploaded-image.server.ts` | 자체 저장소에 이미지 저장 | iidx-rank, trip |
| `src/entities/upload/upload.api.ts` | 자체 업로드 API 로 보내기 | iidx-rank, trip |
| `src/entities/web-resume/localized-text.ts` | 언어별 문자열 읽기와 바꾸기 | gumyo, resume |
| `src/entities/web-resume/web-resume.{api,query,server,type,action}.ts` | 웹 이력서 데이터 | gumyo, resume |
| `src/shared/api/action-result.ts` | Server Action 결과 타입 | blog, gumyo, trip |
| `src/shared/api/api-envelope.ts` | 응답 봉투, 쪽 정보, ID 스키마 | blog, calendar, gumyo, iidx-rank, keyboard-studio, mail, resume, rirekisyo, storage, trender, trip |
| `src/shared/api/api-error.ts` | API 오류 클래스와 공통 코드 | blog, calendar, gumyo, iidx-rank, keyboard-studio, mail, resume, rirekisyo, storage, trender, trip |
| `src/shared/api/client-fetch.ts` | 브라우저에서 부르는 fetch 와 hub 조회 | blog, calendar, gumyo, iidx-rank, keyboard-studio, mail, resume, rirekisyo, storage, trender, trip |
| `src/shared/api/create-request-init.ts` | 요청 본문과 머리글 만들기 | blog, calendar, gumyo, iidx-rank, keyboard-studio, mail, resume, rirekisyo, storage, trender, trip |
| `src/shared/api/hub-server-fetch.ts` | 서버에서 부르는 hub fetch | blog, calendar, gumyo, resume, storage, trender |
| `src/shared/api/hub-url.ts` | hub 주소와 쿼리 조립 | badge, blog, calendar, gumyo, mail, resume, rirekisyo, storage, trender |
| `src/shared/api/parse-api-response.ts` | 응답 해석과 스키마 검사 | blog, calendar, gumyo, iidx-rank, keyboard-studio, mail, resume, rirekisyo, storage, trender, trip |
| `src/shared/api/run-action.ts` | Server Action 실행 틀 | blog, gumyo, trip |
| `src/shared/api/run-hub-action.ts` | hub 를 부르는 action 의 연결 | blog, gumyo |
| `src/shared/constants/auth.ts` | 제공자, 역할, 인증 상수 | blog, calendar, gumyo, iidx-rank, rirekisyo, storage, trip |
| `src/shared/constants/event-color.ts` | 일정 색 목록과 해석 | calendar, gumyo |
| `src/shared/constants/file-size.ts` | 바이트 단위 상수 | blog, iidx-rank, keyboard-studio, scan-cropper, storage, trip |
| `src/shared/constants/http-status.ts` | HTTP 상태 상수 | blog, calendar, gumyo, iidx-rank, keyboard-studio, mail, resume, rirekisyo, storage, trender, trip |
| `src/shared/constants/media-query.ts` | 화면 폭과 포인터 질의 | blog, calendar, iidx-rank, keyboard-studio, storage, trender, trip |
| `src/shared/constants/prose-class-name.ts` | 본문 글 클래스 | blog, iidx-rank, trender, trip |
| `src/shared/constants/remote-image-hosts.ts` | 이미지 허용 호스트 가운데 상수로 두는 것 | blog, gumyo |
| `src/shared/constants/site-track.ts` | 머리글과 막대의 칸 폭 | blog, calendar, storage, trip |
| `src/shared/constants/site-theme.ts` | 테마 설정의 타입과 기본값 | 모두 |
| `src/shared/constants/site.ts` | 사이트 표 | 모두 |
| `src/shared/constants/sitemap.ts` | sitemap 상한과 주기 | blog, iidx-rank, resume, scan-cropper, storage, trip |
| `src/shared/constants/touch-target.ts` | 터치 영역 클래스 | blog, mail, trender |
| `src/shared/hooks/use-debounce.ts` | 입력 지연 | badge, calendar, gumyo, keyboard-studio |
| `src/shared/hooks/use-file-drop.ts` | 파일 끌어 놓기 | gumyo, scan-cropper, storage |
| `src/shared/hooks/use-history-guard.ts` | 뒤로 가기와 앞으로 가기를 막고 묻기 | gumyo |
| `src/shared/hooks/use-is-hydrated.ts` | hydration 완료 여부 | blog, iidx-rank, mail, storage, trip |
| `src/shared/hooks/use-is-mac-platform.ts` | Mac 여부 | blog, iidx-rank, trip |
| `src/shared/hooks/use-keyboard-shortcut.ts` | 전역 단축키 | calendar, iidx-rank, keyboard-studio, storage, trip |
| `src/shared/hooks/use-load-more-sentinel.ts` | 화면 끝에서 다음 목록 요청 | blog, trender |
| `src/shared/hooks/use-media-query.ts` | useMediaQuery 와 useIsMobile | blog, calendar, iidx-rank, keyboard-studio, mail, storage, trender, trip |
| `src/shared/hooks/use-search-navigation.ts` | 필터 이동과 대기 상태 | blog, trender |
| `src/shared/hooks/use-site-pathname.ts` | 공개 경로를 돌려주는 경로 hook | blog, iidx-rank, mail, resume, trender, trip |
| `src/shared/hooks/use-stored-value.ts` | 브라우저 저장소 구독 | badge, blog, iidx-rank, luck, mail, scan-cropper, storage, trip |
| `src/shared/hooks/use-theme-cycle.ts` | 테마 순환 | blog, keyboard-studio, mail, storage, trender, trip |
| `src/shared/hooks/use-toast-mutation.ts` | 결과를 알리는 mutation | blog, iidx-rank, rirekisyo, trip |
| `src/shared/hooks/use-today.ts` | 오늘 날짜 | calendar, trip |
| `src/shared/hooks/use-unsaved-changes-warning.ts` | 저장하지 않은 변경 경고 | blog, gumyo, iidx-rank, trip |
| `src/shared/i18n/client-locale-provider.tsx` | 화면에서 언어를 바꾸는 provider | scan-cropper, storage |
| `src/shared/i18n/common-messages.ts` | 공통 문구의 언어별 묶음 | iidx-rank, mail, scan-cropper, storage, trip |
| `src/shared/i18n/locale.ts` | 언어 코드, 이름, Open Graph 표기 | iidx-rank, mail, resume, scan-cropper, storage, trip |
| `src/shared/i18n/navigation.ts` | next-intl 링크와 이동 | iidx-rank, mail, trip |
| `src/shared/i18n/rewrite-locale.ts` | 주소로 정하는 언어 | iidx-rank, mail, scan-cropper, trip |
| `src/shared/i18n/routing.ts` | 사이트별 언어 경로 설정 | iidx-rank, mail, scan-cropper, trip |
| `src/shared/i18n/sharpening-labels.ts` | Sharpening 컴포넌트의 언어별 문구 | badge, gumyo, iidx-rank, keyboard-studio, mail, rirekisyo, scan-cropper, storage, trender, trip |
| `src/shared/i18n/use-set-locale.ts` | 화면 언어 변경 | scan-cropper, storage |
| `src/shared/i18n/use-switch-locale.ts` | 언어 주소로 이동 | iidx-rank, trip |
| `src/shared/lib/commit-focused-input.ts` | 단축키로 저장하기 전에 입력 중인 값을 확정하기 | trip |
| `src/shared/lib/content-permission.ts` | 작성자와 관리자 권한 판정 | iidx-rank, trip |
| `src/shared/lib/copy-text.ts` | 클립보드 복사 | badge, blog, gumyo, keyboard-studio, trip |
| `src/shared/lib/date-only.ts` | 날짜만 있는 값의 형식, 검증, 변환 | blog, calendar, iidx-rank, trip |
| `src/shared/lib/date.ts` | 시각 형식 | blog, calendar, iidx-rank, storage, trender, trip |
| `src/shared/lib/decode-html-entities.ts` | HTML 문자 참조 풀기 | keyboard-studio, mail, trender |
| `src/shared/lib/download-blob.ts` | 만든 파일 내려받기 | badge, calendar, gumyo, keyboard-studio, mail, scan-cropper, storage, trip |
| `src/shared/lib/download-in-frame.ts` | 숨긴 iframe 으로 내려받기 | gumyo, storage |
| `src/shared/lib/escape-markup.ts` | XML 과 HTML 특수문자 처리 | blog, calendar, mail, trip |
| `src/shared/lib/format-file-size.ts` | 파일 크기 표기 | gumyo, mail, scan-cropper, storage |
| `src/shared/lib/format-link-host.ts` | 링크 주소 줄여 보이기 | blog, calendar, storage, trip |
| `src/shared/lib/get-initials.ts` | 이름의 머리글자 | blog, gumyo, iidx-rank, storage, trip |
| `src/shared/lib/hex-color.ts` | hex 색 검증과 정규화 | keyboard-studio, trip |
| `src/shared/lib/history-gate.ts` | `popstate` 를 라우터보다 먼저 받는 곳. 위의 `instrumentation-client.ts` 가 켠다 | 모두 |
| `src/shared/lib/image-file.ts` | 이미지 형식 표와 실제 형식 판별 | blog, iidx-rank, trip |
| `src/shared/lib/image/get-image-source.ts` | 최적화 이미지 속성 만들기 | blog, gumyo |
| `src/shared/lib/image/is-optimizable-image-src.ts` | 최적화할 수 있는 주소 판정 | blog, gumyo |
| `src/shared/lib/is-admin-role.ts` | 관리자 역할 판정. 관리 화면의 권한에는 쓰지 않는다 | blog, iidx-rank, resume, trip |
| `src/shared/lib/is-mac-platform.ts` | Mac 판별 | blog, iidx-rank, trip |
| `src/shared/lib/is-plain-left-click.ts` | 수정 키 없는 왼쪽 클릭 판정 | blog, trender |
| `src/shared/lib/keyboard.ts` | 조합 중이 아닌 Enter 판정 | blog, calendar, iidx-rank, mail, storage |
| `src/shared/lib/login-path.ts` | 돌아올 주소 검사와 로그인 링크 | blog, calendar, gumyo, storage, trip |
| `src/shared/lib/math.ts` | clamp 와 toPercent | calendar, iidx-rank, keyboard-studio, luck, scan-cropper, storage, trip |
| `src/shared/lib/nav-active.ts` | 현재 메뉴 판정 | blog, gumyo, iidx-rank, trender, trip |
| `src/shared/lib/og/create-og-image-response.ts` | OG 이미지 응답 | blog, calendar, luck, resume, trip |
| `src/shared/lib/og/og-fonts.ts` | OG 글꼴 읽기 | blog, calendar, luck, resume, trip |
| `src/shared/lib/og/og-image-size.constant.ts` | OG 크기 | blog, calendar, luck, resume, trip |
| `src/shared/lib/og/og-theme.constant.ts` | OG 색과 글꼴 이름 | blog, calendar, luck, resume, trip |
| `src/shared/lib/pagination.ts` | 쪽 계산과 번호 목록 | blog, iidx-rank, storage, trip |
| `src/shared/lib/parse-positive-int.ts` | 주소의 숫자 id 해석 | blog, mail, trender, trip |
| `src/shared/lib/parse-stored-json.ts` | 저장된 JSON 검사 | badge, blog, iidx-rank, luck, mail, trip |
| `src/shared/lib/profile-pathname.ts` | 프로필 주소 | iidx-rank, trip |
| `src/shared/lib/rich-text/*.ts` | Tiptap 문서 규칙과 추출 | iidx-rank, trip |
| `src/shared/lib/search-params.ts` | 주소 쿼리 읽기와 바꾸기 | blog, iidx-rank, mail, trender, trip |
| `src/shared/lib/seo/create-llms-txt-response.ts` | llms.txt 응답 | blog, trip |
| `src/shared/lib/seo/create-page-metadata.ts` | 페이지 메타데이터 | blog, calendar, iidx-rank, luck, resume, scan-cropper, trip |
| `src/shared/lib/seo/create-robots-response.ts` | robots.txt 응답 | blog, gumyo, iidx-rank, mail, resume, rirekisyo, scan-cropper, storage, trender, trip |
| `src/shared/lib/seo/create-root-metadata.ts` | 루트 메타데이터 | blog, calendar, iidx-rank, keyboard-studio, mail, resume, rirekisyo, scan-cropper, storage, trender, trip |
| `src/shared/lib/seo/create-sitemap-entries.ts` | sitemap 항목 | blog, iidx-rank, resume, scan-cropper, storage, trip |
| `src/shared/lib/seo/json-ld-nodes.ts` | JSON-LD 공통 노드 | blog, iidx-rank, keyboard-studio, resume, scan-cropper, trip |
| `src/shared/lib/seo/localized-url.ts` | 절대 주소, 언어별 주소와 hreflang | blog, iidx-rank, luck, mail, resume, scan-cropper, storage, trip |
| `src/shared/lib/seo/root-viewport.constant.ts` | 기본 viewport | blog, calendar, keyboard-studio, mail, rirekisyo, storage, trender, trip |
| `src/shared/lib/seo/serialize-json-ld.ts` | JSON-LD 직렬화 | blog, iidx-rank, keyboard-studio, resume, scan-cropper, trip |
| `src/shared/lib/sidebar-state-cookie.ts` | 사이드바 상태 쿠키 | gumyo, iidx-rank, trip |
| `src/shared/lib/truncate-text.ts` | 글자 수로 자르기 | blog, iidx-rank, trip |
| `src/shared/lib/write-browser-cookie.ts` | 브라우저 쿠키 쓰기 | iidx-rank, storage, trip |
| `src/shared/messages/common/{ko,ja,en}.json` | 뜻이 같은 공통 문구 | iidx-rank, scan-cropper, storage, trip |
| `src/shared/providers/site-providers.client.tsx` | 테마, 조회, 툴팁, 알림, 단축키 | 모두 |
| `src/shared/providers/theme-hotkey.client.tsx` | 테마 단축키 d | calendar, trip |
| `src/shared/proxy/locale-step.ts` | 쿠키로 정하는 언어 | storage |
| `src/shared/proxy/security-headers.ts` | 보안 헤더 공통 묶음 | 모두 |
| `src/shared/proxy/session-step.ts` | 세션 쿠키가 없을 때의 이동 | calendar, rirekisyo, trip |
| `src/shared/proxy/site-proxy-config.ts` | 사이트별 proxy 설정과 CSP | 모두 |
| `src/shared/query/optimistic-mutation.ts` | 낙관적 갱신과 되돌리기 | calendar, trender, trip |
| `src/shared/query/query-client.ts` | QueryClient 기본값 | blog, calendar, gumyo, iidx-rank, resume, rirekisyo, storage, trender, trip |
| `src/shared/query/query-key.ts` | 공통 조회 키(세션과 레이어 바로 아래의 공통 데이터) | blog, calendar, gumyo, mail, resume, rirekisyo, storage, trender |
| `src/shared/query/query-provider.tsx` | QueryClientProvider | blog, calendar, gumyo, iidx-rank, resume, rirekisyo, storage, trender, trip |
| `src/shared/server/check-server-actions-key.ts` | 받은 Server Action 키가 이미지를 만든 키인지 확인 | 모두 |
| `src/shared/server/create-auth-route.ts` | 자체 인증 route 틀 | iidx-rank, trip |
| `src/shared/server/create-env.ts` | 환경변수 읽기와 검사 | 모두 |
| `src/shared/server/create-session-reader.ts` | 자체 세션 읽기 | iidx-rank, trip |
| `src/shared/server/cron-auth.ts` | cron 요청 확인 | iidx-rank, trip |
| `src/shared/server/db/create-libsql-db.ts` | libSQL 연결 | iidx-rank, luck |
| `src/shared/server/get-nonce.ts` | CSP 의 nonce 읽기 | gumyo, trender |
| `src/shared/server/log-request-error.ts` | 서버 오류가 난 호스트와 경로를 JSON 한 줄로 기록 | 모두 |
| `src/shared/server/object-storage.ts` | 파일 저장소 클라이언트 | iidx-rank, trip |
| `src/shared/server/pick-social-credentials.ts` | 소셜 제공자 설정 고르기 | iidx-rank, trip |
| `src/shared/server/read-json-body.ts` | 크기를 제한한 JSON 본문 읽기 | iidx-rank, trip |
| `src/shared/server/revalidate-site-path.ts` | 내부 경로로 바꿔 재검증 | trender, trip |
| `src/shared/server/route-handler.ts` | route 의 오류를 응답으로 바꾸기 | iidx-rank, keyboard-studio, trip |
| `src/shared/server/site-origin.ts` | 환경변수로 덮어쓴 사이트 주소, 쓰기 요청을 받을 출처 목록, Host 로 사이트 찾기 | 모두 |
| `src/shared/server/trusted-origin.ts` | 요청 출처 검사 | iidx-rank, trip |
| `src/shared/server/with-session.ts` | route 의 세션 확인 HOF | iidx-rank, trip |
| `src/shared/styles/base.css` | 테마, reset, layout, components, 모바일 입력 | badge, blog, calendar, gumyo, iidx-rank, keyboard-studio, luck, mail, rirekisyo, scan-cropper, storage, trender |
| `src/shared/styles/fonts.css` | 본문 글꼴 | badge, blog, calendar, gumyo, iidx-rank, keyboard-studio, luck, mail, rirekisyo, scan-cropper, storage, trender, trip |
| `src/shared/styles/mobile-input.css` | 좁은 화면의 입력창 글자 크기 | badge, blog, calendar, gumyo, iidx-rank, keyboard-studio, luck, mail, rirekisyo, scan-cropper, storage, trender, trip |
| `src/shared/styles/prose.css` | 본문 글 스타일 | blog, iidx-rank, trender, trip |
| `src/shared/styles/shell.css` | 머리글을 뺀 화면 높이 | blog, mail, scan-cropper, storage, trip |
| `src/shared/ui/action-alert.tsx` | 제목과 버튼이 있는 알림 | blog, calendar, gumyo, iidx-rank, rirekisyo, trender |
| `src/shared/ui/action-menu.tsx` | 더보기 메뉴 | blog, gumyo, iidx-rank, trip |
| `src/shared/ui/author-chip.tsx` | 24px 아바타와 이름 한 줄 | trip |
| `src/shared/ui/banner-frame.tsx` | 대문 띠 128px 과 자르기 | iidx-rank, trip |
| `src/shared/ui/bar-button.tsx` | 막대를 채우는 글자 칸 | blog, calendar, gumyo, iidx-rank, keyboard-studio, rirekisyo, scan-cropper, storage, trender, trip |
| `src/shared/ui/bar-cell-class.constant.ts` | 막대 칸의 선, 상태, 스크롤 클래스 | blog, calendar, gumyo, iidx-rank, keyboard-studio, mail, scan-cropper, storage, trender, trip |
| `src/shared/ui/bar-icon-button.tsx` | 막대의 그림 칸과 툴팁 | blog, calendar, gumyo, iidx-rank, keyboard-studio, mail, rirekisyo, scan-cropper, storage, trender, trip |
| `src/shared/ui/bar-link-group.tsx` | 주소로 고르는 링크 묶음 | trender, trip |
| `src/shared/ui/bar-link.tsx` | 막대 안의 링크 한 칸 | blog, trender, trip |
| `src/shared/ui/bar-sheet.tsx` | 제목 막대가 있는 시트 | calendar, gumyo, iidx-rank, rirekisyo, storage, trip |
| `src/shared/ui/bar-strip.tsx` | 가로로 스크롤되고 켜진 칸을 보이게 하는 묶음 | blog, calendar, gumyo, iidx-rank, keyboard-studio, scan-cropper, storage, trender, trip |
| `src/shared/ui/bottom-bar.tsx` | 화면 아래 막대 틀 | blog, gumyo, iidx-rank, storage, trip |
| `src/shared/ui/brand-link.tsx` | 사이트 이름 링크 | blog, calendar, gumyo, iidx-rank, keyboard-studio, scan-cropper, storage, trender, trip |
| `src/shared/ui/busy-button.tsx` | 처리 중을 보이는 버튼 | blog, calendar, iidx-rank, keyboard-studio, mail, resume, rirekisyo, scan-cropper, storage, trender, trip |
| `src/shared/ui/cell-focus.ts` | 키보드 초점 판별과 잘린 칸 보이기 | blog, calendar, gumyo, iidx-rank, keyboard-studio, scan-cropper, storage, trender, trip |
| `src/shared/ui/character-count.tsx` | 글자 수 표시 | blog, calendar, iidx-rank, trip |
| `src/shared/ui/checkbox-field.tsx` | 라벨이 있는 체크박스 | blog, calendar, iidx-rank, trip |
| `src/shared/ui/close-bar-button.tsx` | 머리 줄의 닫기 칸 | calendar, gumyo, iidx-rank, rirekisyo, storage, trip |
| `src/shared/ui/color-picker.tsx` | 정해진 색 고르기 | calendar, gumyo |
| `src/shared/ui/color-swatch.tsx` | 장식용 색 견본 | calendar, gumyo, iidx-rank, keyboard-studio, scan-cropper, trip |
| `src/shared/ui/condition-bar.tsx` | 켜진 거르기 조건 줄 | blog, gumyo, iidx-rank, trender, trip |
| `src/shared/ui/confirm-dialog.tsx` | 확인 대화상자 | blog, calendar, gumyo, iidx-rank, mail, resume, scan-cropper, storage, trip |
| `src/shared/ui/copy-button.tsx` | 복사하고 결과를 알리는 버튼 | calendar, gumyo, storage, trip |
| `src/shared/ui/count-text.tsx` | 개수 표시 | blog, iidx-rank, luck, trender, trip |
| `src/shared/ui/date-input.tsx` | 날짜 입력 | blog, calendar, gumyo, trip |
| `src/shared/ui/dialog-form.tsx` | 취소와 제출이 있는 대화상자의 폼 | calendar, gumyo, storage |
| `src/shared/ui/editor-toolbar-button.tsx` | 편집기 도구 줄의 칸 | blog, iidx-rank, trip |
| `src/shared/ui/editor-toolbar.tsx` | 편집기 도구 줄 틀 | blog, iidx-rank, trip |
| `src/shared/ui/empty-state.tsx` | 빈 화면 | blog, gumyo, iidx-rank, keyboard-studio, mail, rirekisyo, scan-cropper, storage, trender, trip |
| `src/shared/ui/external-anchor.tsx` | 새 탭으로 여는 링크 | iidx-rank, resume, trip |
| `src/shared/ui/fact-list.tsx` | 이름 왼쪽, 값 오른쪽 목록 | blog, gumyo, iidx-rank, storage, trip |
| `src/shared/ui/fact-tiles.tsx` | 이름 위, 값 아래 칸 | blog, iidx-rank, keyboard-studio, scan-cropper, trender, trip |
| `src/shared/ui/file-drop-overlay.tsx` | 파일을 끄는 동안 덮는 안내 | gumyo, scan-cropper, storage |
| `src/shared/ui/file-picker-input.tsx` | 숨긴 파일 선택 입력 | blog, iidx-rank, keyboard-studio, mail, scan-cropper, storage, trip |
| `src/shared/ui/filter-bar.tsx` | 거르기 막대 틀 | blog, gumyo, iidx-rank, storage, trender, trip |
| `src/shared/ui/fonts.ts` | 고정폭 글꼴 불러오기 | badge, blog, calendar, gumyo, iidx-rank, keyboard-studio, luck, mail, rirekisyo, scan-cropper, storage, trender, trip |
| `src/shared/ui/form-field.tsx` | 라벨, 도움말, 오류가 있는 필드 | badge, blog, calendar, gumyo, iidx-rank, keyboard-studio, mail, storage, trip |
| `src/shared/ui/format-count.ts` | 수의 천 단위 구분 | blog, iidx-rank, luck, trender, trip |
| `src/shared/ui/github-icon.ts` | GitHub 아이콘 | blog, calendar, iidx-rank, mail, rirekisyo, scan-cropper, storage, trip |
| `src/shared/ui/hex-color-input.tsx` | hex 색 입력칸 | badge, keyboard-studio |
| `src/shared/ui/icon-count.tsx` | 그림과 수 | blog, iidx-rank, trip |
| `src/shared/ui/infinite-list-end.tsx` | 이어 불러오는 목록의 끝 | blog, calendar, trender |
| `src/shared/ui/join-ids.ts` | `aria-describedby` 에 넣을 id 묶기 | badge, gumyo, iidx-rank, trip |
| `src/shared/ui/json-ld-script.tsx` | JSON-LD script 태그 | blog, iidx-rank, keyboard-studio, resume, scan-cropper, trip |
| `src/shared/ui/labeled-progress.tsx` | 이름과 백분율이 있는 진행 막대 | iidx-rank, storage, trip |
| `src/shared/ui/labeled-slider.tsx` | 이름과 값이 있는 슬라이더 | iidx-rank, scan-cropper |
| `src/shared/ui/ledger-row.tsx` | 글과 기사 목록의 행 | blog, iidx-rank, trender, trip |
| `src/shared/ui/line-clip-frame.tsx` | 겹친 선을 잘라 내는 틀 | blog, calendar, luck, storage, trender, trip |
| `src/shared/ui/line-grid.tsx` | 선으로 나눈 격자 | blog, calendar, scan-cropper, storage, trip |
| `src/shared/ui/link-component.type.ts` | `linkComponent` 속성의 타입 | badge, blog, calendar, gumyo, iidx-rank, keyboard-studio, luck, mail, scan-cropper, storage, trender, trip |
| `src/shared/ui/link-pending.tsx` | 이동 대기 표시 | blog, trender |
| `src/shared/ui/list-near-controls.ts` | 같은 목록에서 가까운 버튼 찾기 | gumyo, trip |
| `src/shared/ui/list-row-height.constant.ts` | 목록 행의 높이 | blog, calendar, gumyo, iidx-rank, storage, trender, trip |
| `src/shared/ui/list-row-link.constant.ts` | 행 전체를 덮는 링크의 클래스 | blog, calendar, gumyo, iidx-rank, storage, trender, trip |
| `src/shared/ui/list-row.tsx` | 홈과 옆 칸의 짧은 행 | blog, calendar, gumyo, iidx-rank, storage, trip |
| `src/shared/ui/list-skeleton.tsx` | 목록 로딩 뼈대 | gumyo, iidx-rank, trender, trip |
| `src/shared/ui/load-error.tsx` | 조회 실패 안내 | blog, calendar, gumyo, iidx-rank, keyboard-studio, mail, resume, rirekisyo, storage, trender, trip |
| `src/shared/ui/loading-region.tsx` | 이름이 있는 로딩 구역 | calendar, iidx-rank, mail, storage, trender, trip |
| `src/shared/ui/locale-dropdown.tsx` | 언어 칸과 메뉴 | iidx-rank, scan-cropper, storage, trip |
| `src/shared/ui/not-found-notice.tsx` | 404 화면의 안내 | 모두 |
| `src/shared/ui/option-select.tsx` | 글자뿐인 선택 상자 | calendar, gumyo, iidx-rank, keyboard-studio, trender, trip |
| `src/shared/ui/overlay-bar.tsx` | 시트와 옆 패널의 머리 줄 | calendar, gumyo, iidx-rank, rirekisyo, storage, trip |
| `src/shared/ui/page-bar-back.tsx` | 목록으로 돌아가는 첫 칸 | blog, gumyo, iidx-rank, trender, trip |
| `src/shared/ui/page-bar-trail.tsx` | 제목 막대의 위치 표시 | blog, gumyo, iidx-rank, trender, trip |
| `src/shared/ui/page-bar.tsx` | 화면 제목 막대 | blog, gumyo, iidx-rank, storage, trender, trip |
| `src/shared/ui/page-nav-item.client.tsx` | 쪽 이동 막대의 칸. 링크가 없어질 때 초점을 넘긴다 | blog, gumyo, iidx-rank, storage, trip |
| `src/shared/ui/page-nav-link.tsx` | 쪽 이동 막대의 링크나 버튼 한 칸 | blog, gumyo, iidx-rank, storage, trip |
| `src/shared/ui/page-nav.tsx` | 쪽 이동 막대 | blog, gumyo, iidx-rank, storage, trip |
| `src/shared/ui/page-notice.tsx` | 오류와 404 의 전체 안내 | 모두 |
| `src/shared/ui/page-scroll-tools.tsx` | 스크롤 표시와 맨 위로 | blog, calendar, iidx-rank, resume, scan-cropper, storage, trender, trip |
| `src/shared/ui/password-input.tsx` | 비밀번호 입력 | iidx-rank, trip |
| `src/shared/ui/percent-text.tsx` | 백분율 표시 | iidx-rank, storage, trip |
| `src/shared/ui/plain-text.tsx` | 사용자가 쓴 평문 출력 | blog, calendar, iidx-rank, trip |
| `src/shared/ui/prevent-composing-enter.ts` | 한글을 조합하는 중의 Enter 가 폼을 제출하지 않게 막기 | calendar, gumyo, iidx-rank, keyboard-studio, trip |
| `src/shared/ui/prose.tsx` | 본문 글 틀 | blog, iidx-rank, trender, trip |
| `src/shared/ui/radio-menu-group.tsx` | 드롭다운 안의 하나 고르기 | blog, iidx-rank, mail, scan-cropper, storage, trip |
| `src/shared/ui/ratio-text.tsx` | 몇 중 몇 표시 | blog, iidx-rank, keyboard-studio, storage, trip |
| `src/shared/ui/refresh-region.tsx` | 다시 불러오는 동안 이전 결과를 흐리게 두는 구역 | blog, calendar, gumyo, iidx-rank, storage, trender, trip |
| `src/shared/ui/request-leave.ts` | 링크 없이 화면을 떠나는 동작 전에 저장하지 않은 입력을 묻기 | gumyo, trip |
| `src/shared/ui/retry-button.tsx` | 다시 시도 버튼 | blog, calendar, gumyo, iidx-rank, keyboard-studio, resume, storage, trender, trip |
| `src/shared/ui/row-list.tsx` | 행 목록의 틀과 맺음선 | blog, calendar, gumyo, iidx-rank, storage, trender, trip |
| `src/shared/ui/row-table.tsx` | 행 높이를 고정한 표 | gumyo, iidx-rank, keyboard-studio, trip |
| `src/shared/ui/save-bar.tsx` | 저장 상태와 되돌리기, 저장 | blog, gumyo, iidx-rank, storage, trip |
| `src/shared/ui/search-form.tsx` | 목록 검색 폼 | blog, gumyo, trender, trip |
| `src/shared/ui/section-bar.tsx` | 구역 제목 막대 | badge, blog, calendar, gumyo, iidx-rank, keyboard-studio, luck, scan-cropper, storage, trender, trip |
| `src/shared/ui/section-more-link.tsx` | 구역의 더 보기 링크 | blog, iidx-rank, trender, trip |
| `src/shared/ui/section.tsx` | 제목 막대가 있는 구역 | badge, blog, calendar, gumyo, iidx-rank, keyboard-studio, luck, scan-cropper, storage, trender, trip |
| `src/shared/ui/segmented-control.tsx` | 펼친 하나 고르기 | blog, iidx-rank, keyboard-studio, scan-cropper, storage, trip |
| `src/shared/ui/settings-row.tsx` | 설정 화면의 행 | blog, gumyo, iidx-rank, storage, trip |
| `src/shared/ui/shortcut-kbd.tsx` | 단축키 표기 | blog, iidx-rank, storage, trip |
| `src/shared/ui/site-document.tsx` | html 과 body 틀 | 모두 |
| `src/shared/ui/site-header.tsx` | 사이트 머리글 틀 | badge, blog, calendar, keyboard-studio, luck, scan-cropper, storage, trender, trip |
| `src/shared/ui/site-main.tsx` | 공개 화면 본문 틀 | blog, storage, trip |
| `src/shared/ui/submit-dialog.tsx` | 요청이 끝날 때까지 닫히지 않는 대화상자 | calendar, gumyo, storage |
| `src/shared/ui/swatch-radio-item.tsx` | 누르는 색 견본 | badge, calendar, gumyo |
| `src/shared/ui/swatch-select.tsx` | 색 견본이 있는 선택 상자 | calendar, gumyo, trip |
| `src/shared/ui/switch-field.tsx` | 라벨이 있는 스위치 | blog, iidx-rank, keyboard-studio, mail, trip |
| `src/shared/ui/tag-badges.tsx` | 본문 끝의 태그 묶음 | blog, trender |
| `src/shared/ui/theme-button.tsx` | 테마 칸 | blog, calendar, gumyo, iidx-rank, keyboard-studio, storage, trender, trip |
| `src/shared/ui/theme-mode.constant.ts` | 테마 세 단계의 순서 | blog, calendar, gumyo, iidx-rank, keyboard-studio, mail, storage, trender, trip |
| `src/shared/ui/time-select.tsx` | 시와 분 고르기 | blog, calendar, gumyo |
| `src/shared/ui/timestamp.tsx` | time 요소로 한국 시각 표시 | blog, calendar, gumyo, iidx-rank, trender, trip |
| `src/shared/ui/unsaved-changes-guard.tsx` | 저장하지 않고 떠날 때 묻기 | blog, gumyo, iidx-rank, resume, storage, trip |
| `src/shared/ui/use-focus-handoff.ts` | 사라지는 요소의 초점 넘기기 | blog, gumyo, iidx-rank, luck, storage, trender, trip |
| `src/shared/ui/user-avatar.tsx` | 사용자 아바타 | blog, gumyo, iidx-rank, storage, trip |
| `src/shared/ui/user-identity.tsx` | 아바타와 두 줄 | blog, gumyo, iidx-rank, storage, trip |
| `src/shared/ui/user-row.tsx` | 사용자 행 | gumyo, iidx-rank, trip |

이름만으로 드러나지 않는 점은 다음과 같다.

- `site-providers.client.tsx` 는 테마, 조회, 툴팁, 알림, 단축키를 속성으로 켜고 끈다. 테마 저장 키와 기본값은 필수 속성이다. iidx-rank 는 `iidx-rank-theme` 와 dark, 나머지는 `theme` 와 system 이다. resume 과 scan-cropper 는 테마를 켜지 않는다.
- `page-nav.tsx` 는 Sharpening 의 `Pagination` 과 `PaginationLink` 로 만들고 문구와 링크 컴포넌트를 속성으로 받는다. Sharpening 의 `Paginator` 는 링크 컴포넌트와 왼쪽 칸을 받지 않는다. 전체 쪽 수가 0 이면 번호를 그리지 않는다. blog 처럼 `leading` 을 넘긴 곳은 그 칸만 남는다.
- 주소가 바뀌면 `bar-link.tsx` 와 `bar-link-group.tsx`, 상태만 바뀌면 `segmented-control.tsx`, 드롭다운 안에서는 `radio-menu-group.tsx` 를 쓴다. 거르기와 정렬은 채운 모양, 화면을 바꾸는 탭은 아래 선 모양이고 `bar-link-group.tsx` 의 `variant` 로 고른다.
- 선택 상자는 항목이 글자뿐이면 `option-select.tsx`(운영체제 목록), 색이 있으면 `swatch-select.tsx`, 검색이 필요하면 `option-combobox.tsx` 를 쓴다.
- 목록의 행은 넷이다. 글과 기사는 `ledger-row.tsx`, 홈과 옆 칸의 짧은 목록은 `list-row.tsx`, 사람은 `user-row.tsx`, 표는 `row-table.tsx` 를 쓴다. 틀은 `row-list.tsx` 가 맡는다.
- 막대 안의 버튼은 글자가 있으면 `bar-button.tsx`, 그림뿐이면 `bar-icon-button.tsx` 다. trip 의 `CellButton` 은 옮기지 않는다. 폼, 대화상자, 댓글 안에 있던 것은 Sharpening `Button` 28px 로 바꾼다.
- 저장은 `save-bar.tsx`, 글쓰기의 등록과 취소는 `bottom-bar.tsx` 에 `bar-button.tsx` 를 놓는다. 저장하지 않고 떠나는 것은 `unsaved-changes-guard.tsx` 가 묻는다.
- `timestamp.tsx` 는 한국 시각만 쓴다. 방문자의 시간대를 쓰는 storage 의 시각은 `src/features/storage` 에 둔다.
- `fact-list.tsx` 는 값에 배지나 버튼이 들어가거나, 두 열이거나, 긴 값을 줄바꿈해야 하는 곳에 쓴다. 한 열이고 값이 잘려도 되는 문자열이면 Sharpening 의 `LogInfoList` 를 바로 쓴다.
- `confirm-dialog.tsx` 는 scan-cropper 에 있는 같은 이름의 파일을 바탕으로 하고 처리 중 상태를 더한다. Sharpening 의 확인 버튼은 기본이 위험 모양이다. 지우는 일이 아니면 `isDestructive` 로 끈다.
- 요청을 보내는 대화상자는 `submit-dialog.tsx` 와 `dialog-form.tsx` 로 만든다. 이름 입력, 폴더 고르기, CalDAV 프로필이 쓴다. 확인만 묻는 창은 `confirm-dialog.tsx` 다.
- `filter-bar.tsx` 와 `site-header.tsx` 의 스크롤 영역은 `bar-strip.tsx` 다. 넘치면 켜진 칸과 키보드로 간 칸이 보이게 옮긴다.
- `section.tsx` 는 설정 화면의 구획도 맡는다. 제목 옆의 배지는 `meta`, 머리 줄의 버튼은 `end`, 맺음 줄은 `foot`, 본문의 여백과 격자는 `contentClassName` 으로 넘긴다.
- `option-combobox.tsx` 는 blog 의 태그와 카테고리 선택 상자, trip 의 나라와 공항 상자를 합친 것이다. 새로 만들기, 선택 상한, 아래 줄을 선택 속성으로 받는다.
- `folder-picker.tsx` 는 옮길 원본이 없는 새 파일이다. 폴더 목록과 고른 뒤의 동작을 속성으로 받고 조회는 `widgets` 가 맡는다. storage 는 지금 끌어서만 옮긴다. 점검 목록의 `storage-04` 를 고치면서 메뉴에 이동을 넣을 때 쓴다.
- `account-menu.tsx` 는 여는 칸까지 그린다. 로그아웃 동작을 속성으로, 사이트별 항목을 자식으로 받는다. 테마와 언어는 넣지 않는다.
- `post-flags.tsx` 는 props 만 받는 화면 조각이고 `post-admin-menu.client.tsx` 는 그것에 데이터를 연결한다.
- `route-handler.ts` 는 오류 코드별 문구를 사이트에서 받는다. 상태 코드는 던진 오류의 값을 쓴다.
- `run-action.ts` 는 직렬화할 수 있는 객체를, `route-handler.ts` 는 `Response` 를 돌려준다. 봉투를 만드는 함수는 `api-envelope.ts` 에 하나만 둔다.
- `date.ts` 는 시각, `date-only.ts` 는 날짜만 있는 값을 다룬다. 앱마다 뜻이 다른 `formatDate` 라는 이름은 쓰지 않는다.
- `localized-url.ts` 는 언어가 하나인 사이트에서 hreflang 을 내지 않는다. resume 의 `/jp` 주소를 유지할 수 있게 경로 규칙을 인자로 받는다.
- iidx-rank 의 쓰기 요청 검사는 공통으로 올리지 않는다. `trusted-origin.ts` 와 `with-session.ts` 를 조립해 `src/entities/iidx-rank/auth/require-writer.ts` 에 둔다. 세션 조회가 프로필 데이터를 읽어 `shared` 에 둘 수 없다.
- trip 의 제목 막대는 화면 위에 붙고 인쇄에서 빠진다. `src/features/trip/page-bar/page-bar.tsx` 가 공통 `page-bar.tsx` 를 감싼다.
- `src/shared/lib/rich-text/` 의 파일은 `rich-text.constant.ts`, `rich-text-document.ts`, `rich-text-policy.ts`, `parse-rich-text-document.ts` 넷이다.
- 자르는 함수는 `truncate-text.ts` 하나다. 검색 설명문은 말줄임표를 인자로 넘긴다.
- 공통 조각이 링크 컴포넌트를 받는 `linkComponent` 속성의 타입은 `ElementType` 이 아니라 `link-component.type.ts` 의 `LinkComponentType` 이다. `ElementType` 은 three 의 타입과 부딪힌다.
- `routing.ts` 의 `createLocaleRouting` 은 `locales` 와 `localePrefix` 를 받는다. 언어나 접두사 규칙이 다른 사이트는 `navigation.ts` 의 `createSiteNavigation` 으로 링크와 이동을 따로 만든다. mail 이 `src/shared/mail/i18n/navigation.ts` 에서 쓴다.
- `webResumeInputSchema` 는 저장할 때만 쓴다.
- `prose.css` 는 `@layer components` 안에 둔다. 레이어 밖에 두면 마크다운 요소의 Tailwind 클래스를 덮는다.

## 만들지 않는 이름

조사에서 같은 일에 여러 이름이 나왔다. 왼쪽 이름은 만들지 않는다.

| 만들지 않는 이름 | 대신 쓰는 파일 |
| --- | --- |
| `shared/api/route-response.ts` | `shared/server/route-handler.ts` |
| `shared/lib/api-error.ts` | `shared/api/api-error.ts` |
| `shared/constants/hub-api-url.ts` | `shared/api/hub-url.ts` |
| `shared/server/hub-fetch.ts` | `shared/api/hub-server-fetch.ts` |
| `shared/api/upload-prepared-file.ts` | `entities/upload/send-to-upload-server.ts` |
| `shared/server/is-cron-authorized.ts` | `shared/server/cron-auth.ts` |
| `shared/server/is-trusted-origin.ts` | `shared/server/trusted-origin.ts` |
| `shared/server/create-with-session.ts` | `shared/server/with-session.ts` |
| `shared/server/r2.ts` | `shared/server/object-storage.ts` |
| `shared/config/security-headers.ts` | `shared/proxy/security-headers.ts` |
| `shared/provider/app-providers.tsx` | `shared/providers/site-providers.client.tsx` |
| `shared/providers/app-ui-provider.tsx` | `shared/providers/site-providers.client.tsx` |
| `shared/providers/theme-provider.tsx` | `shared/providers/site-providers.client.tsx` |
| `shared/ui/theme-hotkey.tsx` | `shared/providers/theme-hotkey.client.tsx` |
| `shared/query/snapshot-queries.ts` | `shared/query/optimistic-mutation.ts` |
| `shared/lib/optimistic-mutation.ts` | `shared/query/optimistic-mutation.ts` |
| `shared/lib/browser-storage.ts` | `shared/hooks/use-stored-value.ts` |
| `shared/hooks/use-unsaved-changes.ts` | `shared/hooks/use-unsaved-changes-warning.ts` |
| `shared/lib/download.ts` | `shared/lib/download-blob.ts` |
| `shared/lib/copy-to-clipboard.ts` | `shared/lib/copy-text.ts` |
| `shared/lib/update-search-params.ts` | `shared/lib/search-params.ts` |
| `shared/lib/date-value.ts` | `shared/lib/date-only.ts` |
| `shared/constants/date.ts` | `shared/lib/date-only.ts` |
| `shared/lib/image-signature.ts` | `shared/lib/image-file.ts` |
| `shared/lib/seo/truncate-seo-text.ts` | `shared/lib/truncate-text.ts` |
| `shared/i18n/locale-alternates.ts` | `shared/lib/seo/localized-url.ts` |
| `shared/ui/page-navigation.tsx` | `shared/ui/page-nav.tsx` |
| `shared/ui/panel-section.tsx` | `shared/ui/section.tsx` |
| `shared/ui/link-tabs.tsx` | `shared/ui/bar-link-group.tsx` |
| `shared/ui/locale-radio-group.tsx` | `shared/ui/radio-menu-group.tsx` |
| `shared/ui/swatch.tsx` | `shared/ui/color-swatch.tsx` |
| `shared/ui/fact-rows.tsx` | `shared/ui/fact-list.tsx` |
| `shared/ui/stat-tile.tsx` | `shared/ui/fact-tiles.tsx` |
| `shared/ui/file-picker-button.tsx` | `shared/ui/file-picker-input.tsx` 와 `Button` |
| `shared/ui/site-brand.tsx` | `shared/ui/brand-link.tsx` |
| `shared/ui/brand-mark.tsx` | `shared/ui/brand-link.tsx` |
| `shared/ui/cell-button.tsx` | `shared/ui/bar-button.tsx`, `shared/ui/bar-icon-button.tsx`, `Button` |
| `shared/ui/filter-select.tsx` | `shared/ui/option-select.tsx` |
| `shared/ui/localized-dialog-content.tsx` | Sharpening 의 `LocaleProvider` |
| `features/user-avatar/` | `shared/ui/user-avatar.tsx` |
| `features/user-identity/` | `shared/ui/user-identity.tsx` |
| `features/author-chip/` | `shared/ui/author-chip.tsx` |
| `features/account-menu/account-menu-content.tsx` | `features/account-menu/account-menu.tsx` |
| `features/auth/account-summary.tsx` | `features/account-menu/account-menu.tsx` |
| `features/auth/auth-card.tsx` | `features/auth/login-layout.tsx` |
| `features/board/post-line.tsx` | `shared/ui/list-row.tsx` |
| `features/landing/section-heading.tsx` | `shared/ui/section-bar.tsx` 와 `features/landing/lead-text.tsx` |
| `features/profile-image-field/` | `features/image-field/image-field.tsx` |
| `features/ai-chat-message/` | `features/ai-chat/ai-chat-message.tsx` |
| `features/name-dialog/submit-dialog.tsx` | `shared/ui/submit-dialog.tsx` |
| `features/name-dialog/dialog-form.tsx` | `shared/ui/dialog-form.tsx` |
| `features/confirm-dialog/` | `shared/ui/confirm-dialog.tsx` |
| `features/rename-dialog/` | `features/name-dialog/name-dialog.tsx` |
| `features/login/` | `features/auth/` |
| `entities/session/` | `entities/auth/` |
| `app/styles/shell.css` | `shared/styles/shell.css` |
| `[...unmatched]/page.tsx` | `[...rest]/page.tsx` |
| 사이트의 `cn` 유틸 | `@sharpening/core/lib/cn` |

## 정해질 때까지 사이트 폴더에 두는 것

두 번째로 쓸 사이트가 아직 정해지지 않은 것이다. 먼저 사이트 폴더에 만들고, 조건이 맞으면 오른쪽 자리로 올린다.

| 파일 | 처음 두는 사이트 | 올리는 조건 | 올릴 자리 |
| --- | --- | --- | --- |
| `bar-count-list.tsx` | iidx-rank | trender 의 키워드 칸을 유지한다 | `src/shared/ui/` |
| `create-cached-query.ts` | iidx-rank | 다른 사이트가 쓴다 | `src/shared/server/` |

- iidx-rank 의 `profile-lamp-summary` 는 두 줄 모양이라 `bar-count-list.tsx` 와 합치지 않는다.

## 주소와 proxy

- `proxy.ts` 의 matcher 는 `_next/static` 과 `_next/image` 만 뺀다. 점이 있는 파일 주소와 `/api` 도 사이트를 골라야 하므로 proxy 를 거친다.
- 점이 있는 주소는 파일로 보고 언어와 로그인 처리를 건너뛴다. trip 은 사용자 이름에 점을 쓸 수 있어 `/u/<이름>` 만 화면으로 다룬다. 이런 주소는 `site-proxy-config.ts` 의 `dottedPagePattern` 에 적는다.
- 등록된 Host 는 `/sites/<폴더>` 를 앞에 붙여 다시 쓴다. 대소문자와 포트는 보지 않는다. 환경변수로 넣은 시험 호스트도 등록된 Host 로 다룬다. 등록되지 않은 Host, 브라우저가 직접 부른 `/sites/*`, `/100%` 처럼 인코딩이 깨진 주소는 라우트가 없는 `/sites` 로 다시 써서 전역 404 를 보낸다.
- nginx 는 등록된 도메인의 요청만 앱으로 넘기고 `Host` 를 그대로 전달한다. `X-Forwarded-Host` 는 `Host` 와 같은 값으로 덮어쓴다. next-intl 의 `Link` 머리글과 Server Action 의 출처 검사가 이 값을 먼저 읽는다. 응답에서는 hub 의 내부 주소가 든 `x-middleware-rewrite` 와 `x-nextjs-rewrite` 를 지우고, 쓰지 않는 `/_next/data/` 는 404 로 막는다.
- nginx 는 인코딩을 풀고 `..` 을 정리한 경로로 location 을 고르지만 앱에는 받은 주소를 그대로 넘긴다. 그래서 `/a/..%2f_next/static/x` 와 `/%5fnext/static/x` 는 nginx 에는 제한이 없는 정적 파일이고 앱에는 `proxy.ts` 를 거치는 주소다. 제한이 느슨한 location 은 `$request_uri` 가 그 경로 그대로일 때만 받고 아니면 404 로 답한다. 이런 location 을 더할 때도 같은 검사를 넣는다.
- 서버의 `HOSTNAME` 은 `0.0.0.0` 이나 `localhost` 로 둔다. `127.0.0.1` 이면 Next 가 다시 쓴 주소를 다른 서버로 보고 자기 자신을 계속 불러 모든 화면이 멈춘다.
- 끝 슬래시는 proxy 가 떼고 308 로 보낸다. `//` 와 역슬래시가 든 주소는 Next 가 proxy 보다 먼저 정리해 보내므로 그 응답에는 보안 헤더가 없다.
- `next/image` 가 로컬 파일을 읽을 때는 앱이 자기 자신에게 머리글 없는 요청을 보낸다. Host 가 없는 요청은 점이 있는 파일 주소일 때만 다시 쓰지 않고 통과시킨다. 나머지는 404 다. `next/image` 는 svg 를 최적화하지 않고 주소를 그대로 내보내므로 svg 에는 공개 주소를 쓴다.
- `next/image` 에 넘기는 로컬 그림은 alias 로 import 한다. 주소에 내용의 해시가 들어가므로 그림을 바꿔 배포하면 바로 바뀐다. 파일 이름은 kebab-case 로 쓴다. 한글이나 빈칸이 들어가 주소가 인코딩되면 nginx 가 404 로 막는다. 경로를 문자열로 써야 하면 `/sites/iidx-rank/iidx-logo/...` 처럼 실제 파일 경로를 쓰고, 그림을 바꿀 때 파일 이름도 바꾼다. 같은 이름으로 바꾸면 새 배포도 최대 4시간 동안 이전 그림을 보낸다. 이유는 "빌드와 컨테이너" 에 있다.
- `/api/health` 는 Host 와 관계없이 답한다. badge 가 쓰던 같은 주소도 이 응답으로 유지한다.
- blog, calendar, gumyo, mail, resume, rirekisyo, storage, trender 는 `/api/auth/*` 를 hub 로 넘긴다. iidx-rank 와 trip 은 자기 route 가 답한다.
- `/api` 와 `/og` 로 시작하는 주소는 모든 사이트에서 언어와 로그인 처리를 하지 않는다. 그 아래에 화면을 두지 않는다.
- 지금 주소와 쿼리는 요청 머리글 `x-request-path` 에 싣는다. 방문자가 보낸 같은 이름의 값은 덮어쓴다.
- blog 는 `.md` 로 끝나는 주소를 마크다운 원문 라우트로 잇는다.
- 이 두 연결은 모두 `proxy.ts` 에서 처리한다. `next.config` 의 rewrites 는 proxy 뒤에 실행돼 원래 주소와 맞지 않는다.
- 보안 헤더는 proxy 에서 붙인다. `next.config` 의 headers 는 proxy 보다 먼저 실행되고 사이트를 구분하지 않는다. 이동 응답에도 붙인다. 공통 묶음은 `security-headers.ts`, 사이트별 CSP 와 `sw.js` 의 캐시 헤더는 `site-proxy-config.ts` 에 둔다.
- HSTS 는 운영에서 모든 사이트에 켠다. `gumyo.net` 에서는 `includeSubDomains` 를 빼고 시작하고, 모든 하위 도메인이 HTTPS 인지 확인한 뒤 켠다.
- proxy 의 로그인 확인은 화면 이동을 위한 것이다. 권한은 화면, route, action 의 서버 코드에서 반드시 확인한다. hub 사이트에서는 쿠키가 있다는 이유만으로 로그인 화면에서 다른 곳으로 보내지 않는다.
- 화면 코드는 `use-site-pathname.ts` 를 쓴다. 바꿀 곳은 `usePathname` 이 나오는 18개 파일이고 그 가운데 2개는 trip 의 테스트다. next-intl 의 `usePathname` 도 언어만 떼므로 `navigation.ts` 에서 같은 처리를 거친다.
- `use-site-pathname.ts` 는 사이트 경로와 함께 주소에서 숨기는 기본 언어도 뗀다. 정적 화면의 서버 경로는 `/sites/scan-cropper/en/...` 이고 브라우저의 주소에는 `/en` 이 없다. 사이트 경로만 떼면 hydration 오류가 난다.
- 서버 코드는 `revalidate-site-path.ts` 를 쓴다. 언어 경로가 있는 사이트는 `/sites/trip/[locale]/(shell)/...` 같은 경로 형식과 `page` 를 넘겨 모든 언어를 함께 갱신한다. 괄호로 묶은 폴더 이름도 적는다. 빠뜨리면 오류 없이 갱신되지 않는다. 바꿀 곳은 trip 10곳, trender 1곳이다.
- `next/navigation` 의 `usePathname` 과 `next/cache` 의 `revalidatePath` 를 위 두 파일 밖에서 가져오면 ESLint 오류로 막는다.
- 없는 주소는 사이트의 `[...rest]/page.tsx` 가 `notFound()` 를 부르고 그 사이트의 `not-found.tsx` 가 그린다. 언어 경로가 있으면 `[locale]/[...rest]` 다. `[...rest]` 는 첫 화면을 받지 않으므로 첫 화면이 없는 사이트의 `/` 는 전역 404 다.
- `notFound()` 로 나온 404 는 상태와 제목만 서버에서 오고 본문은 브라우저가 그린다. Next 의 동작이다. 브라우저가 그릴 때는 `not-found.tsx` 의 제목을 쓰지 않으므로 `[...rest]/page.tsx` 가 같은 메타데이터를 다시 내보낸다.
- root layout 이 부른 `notFound()` 는 사이트의 `not-found.tsx` 까지 오지 않고 `src/app/not-found.tsx` 가 그린다. 언어 처리를 건너뛰는 점이 있는 주소와 resume 의 모르는 언어가 여기에 든다. root layout 의 `generateMetadata` 에서는 `notFound()` 를 부르지 않는다. 부르면 이 404 의 제목이 빈다. 제목은 `check-sites.ts` 가 검사한다.
- 개발 서버의 404 에서는 콘솔에 script 태그 오류가 나온다. 운영 빌드에서는 나오지 않는다.
- `global-not-found.tsx` 는 `next.config` 의 `experimental.globalNotFound` 가 필요하다. `src/app` 바로 아래의 세 파일에는 특정 사이트의 이름, 문구, 테마를 넣지 않는다.
- 기본 언어를 주소에서 숨기는 사이트는 서버 주소와 여는 주소가 다르면 이동이 반복된 적이 있다. `<사이트>.localhost` 로 열어 세 사이트 모두 반복되지 않는 것을 확인했다. 브라우저 언어 세 가지와 쿠키가 있고 없는 경우를 `check-sites.ts` 가 검사한다.

## 메타데이터 파일과 정적 파일

- `src/app/sites` 아래에 `opengraph-image`, `twitter-image`, `icon`, `apple-icon`, `manifest`, `robots` 파일을 두지 않는다. Next 가 만든 주소에 내부 경로가 들어가거나 인식되지 않는다. `check:imports` 와 함께 검사한다.
- trip 의 `s/[slug]` 에 있는 `opengraph-image.tsx` 와 `twitter-image.tsx`, resume 의 `[lang]/opengraph-image.tsx` 는 route handler 로 바꾼다. 메타데이터에는 공개 주소를 적는다.
- robots 는 `robots.txt/route.ts`, mail 과 scan-cropper 의 manifest 는 `manifest.webmanifest/route.ts`, llms 는 `llms.txt/route.ts` 로 만든다. sitemap 은 사이트 폴더의 `sitemap.ts` 를 그대로 쓴다.
- favicon 은 `public/sites/<사이트>/favicon.ico` 에 둔다. iidx-rank 와 scan-cropper 는 같은 폴더의 `icon.svg` 를 메타데이터에 적는다.
- 사이트의 정적 파일은 모두 `public/sites/<사이트>` 로 옮긴다. 검색 엔진 확인 파일, iidx-rank 의 로고, scan-cropper 의 `/icons`, `/og`, `/screenshots` 가 여기에 든다. 공개 주소는 proxy 가 이어 준다.
- iidx-rank 와 trip 의 `file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg` 10개는 쓰지 않으므로 옮기지 않는다.
- calendar 가 공유 이미지로 favicon 을 쓰는 것은 공통 OG 이미지로 바꾼다. 사이트 이름과 설명을 `og-frame.tsx` 에 그린 한 장이고 라우트는 `src/app/sites/calendar/og/route.tsx` 다.
- scan-cropper 의 서비스 워커는 자기 라우트의 코드와 동적으로 불러오는 HEIC, TIFF 해석 코드만 미리 저장한다. 목록은 `bun run build` 의 끝에 `scripts/scan-cropper/build-pwa.ts` 가 만든다. 만드는 방법은 [scan-cropper 문서](../sites/scan-cropper.md)에 있다. 캐시 버전은 전체 빌드 번호가 아니라 저장 목록과 파일 내용의 해시로 만든다. `/sw.js`, `/sw-assets.json`, `/manifest.webmanifest` 주소는 유지한다.

## 언어와 문구

- 공통 코드의 언어 코드는 `ko`, `ja`, `en` 이다.
- storage 는 쿠키 `storage-locale` 의 `jp` 를 읽으면 `ja` 로 바꾼다. resume 은 주소 `/jp` 와 hub 에 저장된 데이터의 `jp` 를 유지하고 화면에 넣을 때만 `ja` 로 바꾼다.
- 문구는 사이트별 파일로 나누고 최상위 모양을 유지한다. iidx-rank 와 trip 은 `common`, `auth`, `profile` 같은 최상위 이름이 겹치므로 얕게 병합하지 않는다. 사이트 이름을 한 겹 더 씌우지도 않는다. 이름 없이 부르는 번역 함수가 두 사이트에 140곳쯤 있고, trip 은 전체 키를 문자열로 넘긴다.
- 뜻이 같은 문구만 `src/shared/messages/common` 에 두고 `ui` 이름 아래에 넣는다.
- 로그인 오류 문구는 사이트 문구에 남기고 키 접두사 `auth.errors.` 를 유지한다. 공통 `auth-error.ts` 는 오류를 키로 바꾸는 일만 한다.
- 공통 컴포넌트는 번역 함수를 부르지 않고 문구를 속성으로 받는다. 한국어만 쓰는 사이트끼리 함께 쓰는 `features` 와 `entities` 는 문구를 그 폴더에 한국어로 둔다. calendar 와 gumyo 의 일정, blog 와 trender 의 마크다운이 여기에 든다. `src/shared/ui` 에는 이 예외가 없다.
- next-intl 의 요청 설정은 앱에 하나다. proxy 가 사이트 이름을 요청 머리글 `x-site` 에 넣고 `src/app/i18n/request.ts` 가 그 값으로 문구와 시간대를 고른다. 머리글 이름은 `src/shared/constants/site.ts` 의 `SITE_REQUEST_HEADER` 하나를 함께 쓴다. 언어도 proxy 가 `x-locale`(`src/shared/i18n/locale.ts` 의 `LOCALE_REQUEST_HEADER`)에 넣는다. 언어를 proxy 에서 정하는 사이트가 모두 같은 이름을 쓴다. 이 설정으로 문구를 고르는 사이트는 iidx-rank, mail, trip 이고 mail 에는 한국어와 영어만 있다. 브라우저가 보낸 같은 이름의 머리글은 proxy 가 덮어쓰거나 지운다. 시간대는 iidx-rank 가 Asia/Tokyo, mail 이 Asia/Seoul, trip 이 UTC 다.
- 요청 머리글을 읽으면 그 화면은 정적으로 만들어지지 않는다. 약관처럼 정적으로 둘 화면은 뼈대의 빌드 결과를 보고 정한다. `next/root-params` 는 Route Handler 와 Server Action 에서 쓸 수 없다.
- 전역 문구 타입은 iidx-rank, mail, scan-cropper, storage, trip 을 모두 받는다.

## CSS, 글꼴, 아이콘

- `base.css` 는 Sharpening 의 theme, reset, layout, components 와 `mobile-input.css` 를 묶는다. 사이트의 `globals.css` 가 이것을 가져온다. CSS 의 `@import` 와 `@source` 는 alias 를 모르므로 상대 경로로 적는다.
- 지금 `globals.css` 에는 공통 묶음과 `@source` 만 있다. [사이트별 주의점](./site-notes.md)의 표에 적은 사이트 고유 규칙은 그 사이트를 옮길 때 더한다. resume 은 공통 묶음을 쓰지 않아 규칙을 모두 옮겼다.
- trip 은 reset 을 쓰지 않으므로 `base.css` 대신 필요한 파일을 따로 가져온다. resume 은 `@sharpening/core/theme` 과 `@sharpening/css/components` 를 가져오고 reset 은 가져오지 않는다.
- 사이트의 `globals.css` 는 Tailwind 의 자동 탐색을 끄고(`source(none)`) 공통 레이어와 자기 사이트 폴더만 `@source` 로 읽는다. 뺄 사이트는 `@source not` 에 하나씩 적는다. 공통 파일 하나에 모든 사이트를 빼 두고 자기 폴더를 다시 넣는 방법은 `@source not` 이 이겨서 되지 않는다. `@source` 의 경로와 목록이 맞는지, 사이트의 CSS 와 공통 CSS 가 다른 사이트의 CSS 를 `@import` 하지 않는지는 `tests/app/site-files.test.ts` 가 검사한다.
- `global-fallback.css` 는 `base.css` 를 쓰지 않고 토큰과 필요한 색만 가져온다. Next 가 `global-error.tsx` 의 CSS 를 모든 화면에서 미리 받으므로 작게 둔다. 미리 받기만 하고 적용하지는 않는다. 브라우저 콘솔에 쓰지 않은 preload 경고가 하나 남는다.
- iidx-rank 와 scan-cropper 는 layout 과 components CSS 를 새로 받고, badge, blog, calendar, luck, scan-cropper, storage 는 모바일 입력 규칙을 새로 받는다. 옮길 때 390px 화면을 확인한다.
- trip 의 인쇄 CSS 는 인쇄 라우트에서만 가져온다. iidx-rank 의 스크롤바 숨김과 trip 의 dark 변형처럼 전역에 걸리는 규칙은 그 사이트의 `globals.css` 에만 둔다.
- 본문 글꼴은 Pretendard, 고정폭 글꼴은 JetBrains Mono 다. Sharpening 토큰은 글꼴 이름만 정하고 파일을 불러오지 않는다. `fonts.css` 와 `fonts.ts` 로 옮겨 resume 을 뺀 모든 사이트가 쓴다. 글자 폭이 바뀌므로 사이트마다 줄바꿈을 확인한다.
- resume 은 인쇄 배치 때문에 Noto Sans KR 을 유지한다. 빌드할 때 글꼴을 내려받으므로 빌드 환경의 외부 접속을 확인한다.
- 아이콘은 `lucide-react` 로 통일한다. storage 의 `@phosphor-icons/react`(23개 파일)와 calendar 의 `@hugeicons`(11개 파일)는 사이트를 옮길 때 바꾼다. storage 의 파일 종류 아이콘은 대응표를 먼저 만들고 크기와 굵기를 화면으로 확인한다.

## Sharpening 대조

- `src/shared/ui` 와 `src/features` 에 새 컴포넌트를 만들 때마다 가장 가까운 Sharpening 컴포넌트, 안에서 쓰는지, 쓰지 못하는 속성을 [대조표](./sharpening-table.md)에 한 줄씩 적는다. 이 표가 `docs/PROCESS.md` U7 의 완료 근거다.
- 지금 앱에서 한 번도 가져오지 않은 컴포넌트는 특히 먼저 본다: `attachment`, `calendar`, `chart`, `combobox`, `command`, `comment-thread`, `data-table`, `message`, `message-scroller`, `post-card`, `resizable`, `sidebar`.
- 사이드바는 `Sidebar` 와 `SidebarNavItem` 을 바탕으로 만든다. 말풍선은 `Bubble` 을 쓴다.
- `resizable` 은 두 칸만 나누므로 keyboard-studio 의 여러 칸 패널은 직접 만든 것을 유지한다. `comment-thread` 는 관리와 답글 동작을 받지 않아 댓글에는 쓰지 못한다.
- 닫기, 쪽 이동, 불러오는 중 같은 문구가 한국어로 고정된 컴포넌트가 많다. 여러 언어를 쓰는 iidx-rank, scan-cropper, storage, trip 에 걸린다. 문구 속성을 Sharpening 에 추가할지는 공통 UI 를 만들기 전에 정한다. 추가하지 않으면 문구를 받는 감싸개를 `src/shared/ui` 에 두고 제약으로 기록한다.

## 캐시

- iidx-rank 의 `'use cache'` 7곳은 `unstable_cache` 로 바꾼다. 태그 이름은 유지한다.
- 이미 있는 태그는 사이트끼리 겹치지 않는다. 새로 만드는 태그는 사이트 이름을 앞에 붙인다. `unstable_cache` 의 키에는 항상 사이트 이름을 넣는다.
- `unstable_cache` 에는 만료 시간이 없다. 오래 비어 있던 목록이 첫 방문자에게 이전 값을 줄 수 있다. 만료가 필요한 함수는 결과에 시각을 넣어 검사하거나 재검증 주기를 줄인다.
- 조회 결과와 화면의 캐시는 메모리에만 둔다. 상한은 50MB 이고 넘으면 오래된 것부터 버린다. `deploy/container/cache-handler.mjs` 가 Next 의 파일 캐시에서 디스크 쓰기를 끈다. Next 는 비운 태그를 메모리에만 적으므로 디스크에 두면 다시 시작한 뒤 비운 값이 되살아난다. 다시 시작하면 조회 결과는 비어 있어 hub 를 다시 부른다.
- 빌드 때 만든 화면은 다시 시작하면 빌드 때의 값으로 돌아간다. 디스크 쓰기를 꺼도 Next 가 이미지에 든 빌드 결과를 읽기 때문이다. 태그를 비워 새로 만든 화면도 같고, 재검증 주기가 없으면 다음에 태그를 비울 때까지 그대로다. 메모리가 모자라 저절로 다시 떠도 오류 없이 일어난다.
- 그래서 태그나 `revalidateSitePath` 로 갱신하는 데이터를 읽는 화면은 빌드 때 만들지 않는다. 화면에서 `connection()` 을 먼저 기다린다.
- 기록 저장, 가져오기, 곡 목록 동기화 뒤에 화면이 바로 바뀌는지 확인한다.
- 관리 화면에서 블로그 글, 로그, 설정을 고치면 blog 가 쓰는 태그를 비운다. 같은 앱이므로 `src/entities` 의 같은 action 을 쓴다.
- hub 를 부르는 공개 조회의 재검증 주기는 `hub-server-fetch.ts` 의 인자로 받고 기본값을 하나만 둔다.

## 서버 코드의 경계

- 공통 fetch 는 `server-only` 파일이다. `'use server'` 파일에서 경로나 요청 설정을 인자로 받는 함수를 내보내지 않는다.
- Next 앱이 하나면 Server Action 도 한 묶음이다. 모든 action 은 `run-action.ts` 를 거쳐 세션, 권한, 입력을 스스로 확인한다.
- route 는 `route-handler.ts` 를 거치고, 세션이 필요하면 `with-session.ts` 로 감싼다. 쓰기 요청은 `trusted-origin.ts` 로 사이트 표에 있는 출처인지 확인한다.
- hub 와 외부 응답은 모두 Zod 로 검사한 뒤 쓴다.
- 외부에서 온 본문 HTML 은 정화한 결과만 화면에 넣는다. 변환은 `src/features/markdown/render-html.ts` 한 곳에서 한다.
- cron 이 부르는 주소는 비밀 값을 확인한다. 비교는 걸리는 시간으로 값을 짐작할 수 없는 방식으로 한다.
- 비밀 값이 필요한 기능은 값이 없으면 동작하지 않고 거절한다.

## 환경변수

이름, 쓰임, 비웠을 때의 동작과 옛 이름은 [환경변수 문서](../environment.md)에 있다. 여기에는 이유와 규칙만 적는다.

- `IMAGE_DEV_ORIGIN` 은 앱 전체의 이미지 설정이 읽으므로 접두사를 붙이지 않는다.
- `BLOG_ANALYTICS_ENABLED` 는 실행할 때 `1` 로 넣는다. blog 의 화면은 모두 서버가 뜬 뒤에 그리므로 이미지를 만들 때는 필요 없다. 빠지면 통계가 오류 없이 꺼지고, 선택 값이라 `check:env` 도 알리지 않는다.
- `TRIP_R2_PUBLIC_BASE_URL` 은 빌드할 때도 필요하다. `next.config.ts` 가 이미지 허용 주소를 여기서 읽는다.
- 사이트 주소를 덮어쓰는 이름은 `BLOG_SITE_URL`, `CALENDAR_SITE_URL`, `GUMYO_SITE_URL`, `MAIL_SITE_URL`, `RESUME_SITE_URL`, `STORAGE_SITE_URL`, `TRENDER_SITE_URL`, `TRIP_SITE_URL` 여덟 개다. proxy 는 서버를 띄울 때 한 번 읽는다. robots 처럼 빌드할 때 만드는 응답에는 빌드할 때의 값이 들어간다.
- hub 주소는 모든 사이트가 같은 값을 쓰므로 사이트 접두사를 붙이지 않는다. 서버는 `HUB_API_URL` 을 먼저 읽고 없으면 공개 주소를 쓴다.
- `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` 는 이미지를 만들 때와 실행할 때 같은 값을 넣는다. 값이 이미지마다 바뀌면 열어 둔 화면의 저장 요청이 배포 뒤에 실패한다. `NEXT_DEPLOYMENT_ID` 는 만들 때만 넣고 배포마다 다르게 한다. 만들 때는 키의 SHA-256 앞 12자리를 `SERVER_ACTIONS_FINGERPRINT` 로 함께 넘긴다. BuildKit 은 secret 의 값이 바뀌어도 캐시를 다시 써서, 이것이 없으면 이전 키로 만든 이미지가 나온다.
- `SERVER_ACTIONS_FINGERPRINT` 는 이미지에 환경변수로 남는다. 서버가 뜰 때 받은 키의 지문과 다르면 이유를 기록하고 `/api/health` 를 포함한 모든 요청이 500 이다. 키를 바꾼 뒤 이전 이미지로 되돌리면 이전 키도 함께 넣는다. 이미지의 지문은 `docker inspect` 의 `Env` 에서 본다. 그래서 키를 바꾸면 이전 키를 되돌릴 이미지가 남아 있는 동안 보관한다.
- better-auth 는 `BETTER_AUTH_URL` 과 `BETTER_AUTH_SECRET` 을 스스로 읽는다. 접두사 없는 이름을 두지 않고 사이트마다 설정에 직접 넘긴다.
- 운영에서 hub 주소가 없으면 그 주소를 쓰는 요청만 이유를 기록하고 500 이 된다. CSP 에 hub 주소를 넣는 gumyo, mail, storage, trender 의 모든 주소와 hub 로 넘기는 `/api/auth` 다. 다른 사이트는 동작한다. 이미지를 만드는 워크플로는 이 값이 없으면 멈춘다. `check:env` 는 이 값을 보지 않는다. 개발 기본값은 `http://localhost:9999` 다.
- `NEXT_PUBLIC_` 값은 빌드할 때 코드에 들어간다. 시험용 hub 를 쓰는 이미지는 따로 만든다.
- `VERCEL` 로 갈리는 조건은 모두 찾아 사이트 환경변수나 `NODE_ENV` 로 바꾼다. badge, blog, luck, scan-cropper, trip 에 있다. 조건이 거짓이 되면 오류 없이 꺼지는 기능이 있으므로 blog 의 통계와 scan-cropper 의 보안 헤더를 옮긴 뒤 확인한다.
- 스키마는 사이트마다 두고 그 사이트의 코드가 처음 쓸 때 검사한다. 한 사이트의 누락이 전체를 막지 않게 한다. 배포 전에 모두 검사하는 `bun run check:env` 를 둔다.
- DB 를 쓰는 사이트는 운영에서 DB 주소가 없으면 실패하게 한다. 로컬 파일 DB 는 개발에서만 쓴다.

## DB 와 배포 전 작업

- `drizzle.config.ts` 와 마이그레이션은 `drizzle/<사이트>` 로 나눈다. 대상은 iidx-rank, luck, trip 이다. trender 것은 옮기지 않는다.
- 이미 적용한 마이그레이션의 기록 테이블 이름과 journal 의 `when` 값은 바꾸지 않는다.
- trip 의 journal 은 마지막 파일 번호가 0012 인데 `idx` 는 11 이다. 그대로 새로 만들면 `0012_snapshot.json` 을 덮어쓴다. 옮기기 전에 `migrations.prefix` 를 `timestamp` 로 바꾼다.
- luck 에는 마이그레이션 파일이 없다. 지금 스키마를 기준 마이그레이션으로 만들고 운영에는 적용된 것으로 기록하는 절차를 사용자에게 확인받는다.
- 마이그레이션과 관리자 지정은 빌드에서 빼고 서버를 띄우기 전에 한 번 도는 배포 단계로 옮긴다. 실행 이미지에는 `scripts` 와 `drizzle` 이 들어가지 않으므로 별도 이미지나 별도 명령으로 실행한다.
- 운영 DB 의 스키마 변경과 데이터 이전은 사용자 확인을 받고 한다.

## 빌드와 컨테이너

- 결과물은 `output: 'standalone'` 이다. libsql 과 sharp 의 네이티브 파일은 저절로 들어간다. OG 글꼴과 `vendor/keyboard-studio` 는 `outputFileTracingIncludes` 에 새 경로를 적으면 들어가는 것을 시험 이미지에서 확인했다. 사이트를 옮길 때 적는다. 격리 설치의 심볼릭 링크 때문에 글꼴이 빠진 적이 있다.
- 글꼴과 원본 파일을 `process.cwd()` 로 읽는 코드는 새 경로로 고친다.
- 빌드 중에 hub 나 DB 를 부르는 화면을 목록으로 만든다. blog 홈, resume 의 세 언어 화면, trender 홈이 해당한다. 화면에서 `connection()` 을 먼저 기다리고 조회 결과만 `fetch` 의 `revalidate` 로 저장한다. 세 자리에 이 모양의 시험 화면을 넣으니 hub 를 끈 채 빌드가 끝났고 빌드 중에 hub 를 부르지 않았다. `connection()` 없이 `fetch` 하면 blog 와 trender 의 홈은 빌드 때 만들어지므로 hub 가 꺼져 있으면 빌드가 실패한다. 저장된 결과가 없을 때 hub 가 꺼져 있으면 그 화면은 500 이다.
- 화면에 `generateStaticParams` 를 두면 빌드 때 만들지 않은 값의 응답도 저장된다. 404 도 주소마다 저장돼 다른 캐시를 밀어내므로 값이 정해져 있으면 `dynamicParams = false` 를 함께 둔다. scan-cropper 의 layout 이 그렇다.
- 볼륨에는 최적화한 그림(`.next/cache/images`)만 두고 배포할 때 비우지 않는다. 상한은 512MB 다. `.next/cache` 전체를 볼륨에 두지 않는다. 이유는 아래 "컨테이너" 에 있다.
- 그림 캐시의 키에는 배포 값이 없다. 같은 주소의 그림은 배포하거나 되돌린 뒤에도 만료(4시간)까지 이전 것이 나가고, 그 응답을 받은 브라우저도 4시간 저장한다. 로컬 그림은 import 하고, 문자열 경로를 쓰면 바꿀 때 파일 이름도 바꾼다.
- 시간대는 `TZ=UTC` 로 고정한다. 이미지는 서버와 같은 CPU 종류로 만든다.
- 번들러는 Turbopack 하나다. `next build` 를 그대로 쓰고 `--webpack` 과 `turbopack.rules` 는 쓰지 않는다. 이유는 아래 "번들러 비교" 에 있다.
- `images` 와 `htmlLimitedBots` 는 모든 사이트에 함께 걸린다. 이미지 허용 주소는 호스트를 하나씩 적고 `**` 를 쓰지 않는다. blog 의 호스트는 `remote-image-hosts.ts` 의 상수이고, trip 의 호스트는 `next.config.ts` 가 빌드할 때 `TRIP_R2_PUBLIC_BASE_URL` 에서 읽는다. 최적화한 그림의 보관 시간은 Next 의 기본값 4시간이다. blog 의 31일을 쓰면 trip 에서 지운 그림이 그만큼 남는다.
- `experimental.proxyClientMaxBodySize` 는 설정하지 않는다. proxy 를 거친 본문은 기본 10MB 까지만 전달되고 나머지는 오류 없이 잘린다. 10MB 를 넘는 본문은 KiCad 변환에만 있는데 서버에 설치하지 않는다.

### 컨테이너

2026-12-25 에 만들어 확인했다. 측정값과 방법은 [점검 기록](../../quality-assurance/2026-12-25-container.md)에 있다.

| 항목 | 정한 것 | 이유 |
| --- | --- | --- |
| 이미지 | `node:26.15.1-trixie-slim`. 코드는 root 소유, 실행은 권한 없는 `node` 사용자 | 읽기 전용 파일 시스템에서도 동작한다. 쓰는 곳은 그림 캐시와 `/tmp` 뿐이다 |
| 바탕 이미지의 버전 | 태그 뒤에 다이제스트를 붙인다. `Dockerfile` 의 세 곳과 `image.yml` 의 한 곳이고, 버전을 올릴 때 함께 바꾼다 | 키를 다루는 이미지다. 태그만 적으면 내용이 바뀌어도 그대로 받는다 |
| 데이터 캐시 | 메모리에만 | 기본값으로 두면 비운 값이 다시 시작한 뒤에 돌아오고 디스크 사용량에 상한이 없다 |
| 그림 캐시 | 볼륨, 512MB | 다시 시작해도 다시 줄이지 않는다. 넘으면 오래된 것부터 지운다 |
| Server Action 키 | 만들 때 BuildKit secret, 실행할 때 환경변수. `scripts/strip-build-key.ts` 가 결과물에서 지운다 | Next 는 만들 때의 키를 결과물에 적는다. action 의 id 도 키에서 나오므로 만들 때 빼면 배포마다 id 가 바뀐다 |
| 최적화할 그림의 크기 | 1,250만 픽셀까지. 넘으면 줄이지 않고 원본을 보낸다 | 기본값(약 2억 6,800만)에서는 282KB 인 48MP progressive JPEG 하나로, 2,500만에서는 897바이트인 25MP AVIF 하나로 컨테이너가 끝났다. 12MP 사진은 줄인다 |
| 한꺼번에 줄이는 그림 | 두 장. `UV_THREADPOOL_SIZE=2` | 12MP 한 장에 최대 약 340MiB 를 쓴다. 파일 읽기와 DNS 조회도 이 스레드를 쓰므로 그림이 밀리면 앱이 보내는 정적 파일도 몇 초씩 기다린다 |
| 그림에 쓴 메모리 | `MALLOC_MMAP_THRESHOLD_=131072`, `imgOptOperationCache: false` | 둘 다 없으면 12MP AVIF 48개에서 다시 시작했다. 앞의 것만 넣으면 최대 1,006MiB, 둘 다 넣으면 754MiB 다 |
| 메모리 상한 | 1GB 로 시작하고 15단계에서 정한다 | 무거운 화면 일부를 넣은 이미지가 부하 중 최대 535MiB 를 썼다. 뼈대에 시험 화면 세 개만 넣은 이미지가 12MP 그림을 형식을 바꿔 가며 한꺼번에 줄일 때는 최대 1,017MiB 였다. 사이트를 옮기면 넘을 수 있다 |
| 본문과 동시 요청 | nginx 가 본문은 2MB, 동시에 열린 요청은 IP 마다 32개로 막는다. 파일을 받는 경로만 10MB, 8개다. 주소를 인코딩해 이 제한을 지나가는 요청은 404 다 | 앱은 본문을 요청마다 메모리에 올린다. 제한이 없으면 한 사람이 쌓아 둔 본문으로 1GB 를 채운다 |
| `MALLOC_ARENA_MAX=2` | 켠다 | 같은 부하에서 최대 메모리가 737MB 에서 535MB 로 줄었고 응답은 느려지지 않았다 |
| 압축 | nginx 가 한다. `compress: false` | 한 번만 압축한다 |
| 상태 확인 | `/api/health` | 멈춘 서버를 도커가 다시 띄우지는 않는다. 프로세스가 끝났을 때만 다시 띄운다 |
| 종료 | 기다리는 시간 30초 | 보내던 응답과 `after()` 를 마친 뒤 끝난다 |
| 오류 기록 | `src/instrumentation.ts` 가 시각, 호스트, 메서드, 쿼리를 뺀 경로, 라우트, digest 를 JSON 한 줄로 남긴다 | Next 의 기본 출력에는 어느 사이트인지 없다 |
| 접속 기록 | nginx 가 시각, 호스트, IP, 메서드, 쿼리를 뺀 경로, 상태, 앱이 보낸 상태, 걸린 시간을 JSON 한 줄로 남긴다 | 앱은 접속 기록을 남기지 않는다. nginx 의 기본 형식에는 호스트가 없고 로그인 code 와 메일 인증 token 이 남는다 |

- 메모리가 모자라 강제 종료된 일은 앱의 기록에 남지 않는다. 다시 뜬 뒤에는 `docker inspect` 의 `OOMKilled` 도 `false` 다. `RestartCount` 가 늘었는지 보고, 이유는 `docker events` 의 `oom` 과 `die`(137)로 확인한다.
- 컨테이너를 새로 만들면 이전 컨테이너의 기록이 없어진다. 배포할 때 바꾸기 전에 `docker logs --timestamps` 를 파일로 남긴다. 배포 단계를 만드는 14단계에서 넣는다.
- 그림 캐시에 전용 볼륨을 붙이면 최상위 폴더를 uid 1000, gid 1000 소유로 만든다. 새로 포맷한 볼륨은 root 소유이고 `lost+found` 가 있어 도커가 소유자를 바꾸지 않는다. 그대로 붙이면 응답은 200 이지만 캐시가 저장되지 않아 요청마다 그림을 다시 줄인다. 로그에 `EACCES` 가 나온다.
- Next 는 draft mode 키 세 개를 빌드마다 만들어 `prerender-manifest.json` 에 적는다. 이 값을 아는 사람은 캐시를 건너뛸 수 있다. draft mode 를 쓰지 않으므로 nginx 가 그 쿠키와 머리글을 막고, 이미지는 비공개로 둔다.
- 워크플로는 이미지를 만들고 검사만 한다. 올리는 단계는 받을 곳을 정한 뒤 14단계에서 만든다. GitHub 의 문서는 `GITHUB_TOKEN` 으로 만든 패키지가 레포의 공개 범위를 따른다고도 하고 처음에는 비공개라고도 한다. 한 번 공개한 패키지는 비공개로 되돌릴 수 없다.
- 새 이미지로 바꾸면 이전 배포의 `_next/static` 이 사라진다. 그 전에 열어 둔 화면이 나중에 `import()` 로 코드를 부르면 404 가 나고 화면 전체가 오류 화면으로 바뀌어 입력하던 내용이 없어진다. `NEXT_DEPLOYMENT_ID` 는 이것을 막지 못한다. keyboard-studio 의 3D 보기와 scan-cropper 의 HEIC, TIFF 해석이 이렇게 코드를 부른다. 배포할 때 새 이미지의 `.next/static` 을 서버의 누적 폴더에 더하고 30일이 지난 파일을 지운다. nginx 는 그 폴더를 먼저 보고 없으면 앱으로 넘긴다. 이 방법은 [점검 기록](../../quality-assurance/2026-12-25-container.md)의 설정으로 확인했다. 배포 단계를 만드는 14단계에서 넣는다.
- 그림 캐시의 디스크가 가득 차면 잘린 그림이 정상 캐시로 저장된다. 공간이 다시 생겨도 만료(4시간)까지 깨진 그림이 나간다. 로그에 `ENOSPC` 가 나오면 공간을 만들고 `image-cache` 볼륨을 비운 뒤 다시 시작한다. ETag 가 정상 그림과 같아서, 깨진 그림을 이미 받은 브라우저는 304 를 받는다. 그 브라우저는 캐시를 지워야 한다. 512MB 상한은 캐시의 크기만 막고 서버의 디스크가 차는 것은 막지 못한다.
- `x-nextjs-rewritten-path` 에는 `/sites/<사이트>/...` 가 들어 있지만 지우지 않는다. 브라우저의 라우터가 이 값으로 경로의 변수를 읽는다.

### 번들러 비교

2026-12-25 에 Next 16.4.6 으로 쟀다. 임시 복사본에 trip 의 지구본과 본문 편집기와 여행 편집기, scan-cropper, keyboard-studio 의 3D, blog 의 OG 이미지, sharp, libsql, mysql2 를 넣고 standalone 으로 빌드했다. 옮기지 않은 화면이 많으므로 숫자는 두 번들러를 견주는 데만 쓴다.

| 항목 | Turbopack | webpack |
| --- | --- | --- |
| 빌드 시간. Linux 4코어, 메모리 3.8GB 제한 | 20~26초 | 60~78초 |
| 위 조건에서 메모리가 모자라 끝난 횟수 | 4번 중 1번 | 4번 중 2번 |
| 빌드 시간. macOS, 제한 없음, 3번 | 11~13초 | 39~41초 |
| 최대 메모리. macOS, 프로세스 합계 | 5.7~6.0GB | 4.7~4.9GB |
| 결과물 크기 | 98MB | 108MB |
| 첫 화면의 스크립트. trip, scan-cropper, keyboard-studio | 557, 254, 513KB | 622, 317, 561KB |
| libsql 조회 | 된다 | 500. 네이티브 파일이 결과물에 없다 |

- 두 번들러 모두 화면이 뜨고 하이드레이션 오류가 없다. 지구본, 3D 판, 편집기 입력, HEIC 와 TIFF 변환을 Chrome 으로 확인했다. OG 이미지, sharp, mysql2 조회도 둘 다 된다.
- trip 의 Turbopack 빌드가 멈추던 일은 다시 나오지 않았다. macOS 에서 원본 trip 을 6번 빌드해 모두 끝났다. 멈춤은 2026-09-12 의 기록이고 원인은 찾지 않았다. 다시 멈추면 webpack 으로 바꾸고, 그때는 libsql 의 네이티브 파일을 `outputFileTracingIncludes` 에 적는다.
- scan-cropper 는 `turbopack.rules` 없이 `@tailwindcss/postcss` 로 빌드하고 화면이 나온다.
- 이미지를 만들 때는 `experimental.turbopackFileSystemCacheForBuild` 를 `false` 로 둔다. 기본값은 켜짐인데 `.next/cache` 를 보존하지 않으면 쓸 일이 없다. 켠 채로는 3.8GB 제한에서 3번 모두 메모리가 모자랐다. 표의 Turbopack 숫자는 끄고 잰 것이고 결과물 크기와 스크립트만 켜고 쟀다.
- 메모리가 가장 많이 드는 때는 번들러가 떠 있는 채로 타입 검사를 하는 때다. 빌드하는 곳에 6GB 넘는 여유가 필요하므로 운영 서버에서는 빌드하지 않는다.
- Turbopack 은 `import()` 로 부르는 HEIC 와 TIFF 해석 코드를 화면별 `react-loadable-manifest.json` 에 적지 않는다. 파일 이름은 그 화면의 코드 파일 안에 `static/chunks/` 로 시작하는 문자열로 있다. 서비스 워커의 저장 목록은 7단계에서 이것으로 만든다.

## 오래 걸리는 작업

- keyboard-studio 의 KiCad 변환은 외부 프로그램을 최대 120초 실행한다. 운영 서버에는 설치하지 않는다. 503 응답과 화면의 안내를 확인한다.
- trip 의 AI 작업은 `trip_ai_dispatch` 로 서버 안에서 처리하고 끝난 뒤에 완료로 기록한다. 다른 실행이 잡고 있어 건너뛴 작업을 완료로 기록하지 않는다.
- 임대 시간이 지난 작업은 cron 이 다시 실행한다. 재시도 상한에 닿은 작업은 실패로 바꾼다. 제공자 호출에는 시간 제한을 둔다.
- 종료 신호를 받으면 새 작업을 받지 않는다. cron 주소는 작업이 끝나기를 기다리지 않고 응답한다.
- 서버 cron 은 사이트의 Host 와 그 사이트의 비밀 값으로 주소를 부른다. iidx-rank 의 곡 목록은 지금처럼 매일 UTC 18:00, trip 의 AI 작업은 1분마다다.
- luck 의 분당 60회 제한은 nginx 로 옮긴다. trip 공개 API 의 제한은 응답 머리글까지 약속돼 있으므로 trip 에 남긴다.

## 루트 설정과 패키지

- TypeScript 는 5.9.3 하나로 맞춘다. resume 은 7, trender 는 6 을 쓰고 있다. `baseUrl` 없이 `paths` 만 쓴다. `typedRoutes` 는 내부 경로 기준이라 끈다.
- Tailwind 는 `@tailwindcss/postcss` 하나로 처리한다.
- ESLint 는 trip 의 메모 금지 규칙을 전체에 적용한다. lint 를 하지 않던 badge, blog, keyboard-studio, luck, resume, trender 의 오류는 사이트를 옮길 때 고친다.
- `check:imports` 는 레이어 방향, 사이트끼리의 import, 공통 코드의 사이트 import, 순환, 상대 경로, 사이트 이름과 같은 공통 폴더, `'use server'` 의 위치를 검사한다. 없는 파일을 가리키는 경로, 조합한 동적 import, `index` 파일, 사이트 폴더 바로 아래의 파일, 쓸 수 없는 메타데이터 파일, iidx-rank, mail, trip 의 `generateStaticParams` 도 잡는다. 검사 대상은 `src`, `tests`, `scripts` 다.
- `.gitignore` 는 필요한 줄만 옮긴다. luck 의 `api/` 와 keyboard-studio 의 `/docs` 는 옮기지 않는다.
- 버전이 갈린 것은 높은 쪽으로 맞추고 폼, 3D, 편집기를 확인한다: `@hookform/resolvers` 7, `@libsql/client` 0.18, `three` 0.186, TipTap 3.35.3. TipTap 은 모든 패키지를 같은 버전으로 고정한다. 4단계에서 catalog 의 TipTap 을 3.35.3 으로 고정하고 `@libsql/client` 0.18 을 루트에 넣었다. `@next/third-parties` 는 `next` 와 같은 버전으로 둔다.
- trip 의 `jsdom` 26.1.0 고정은 Vercel 실행 환경 때문이다. 컨테이너에서 최신판이 동작하는지 확인한 뒤 푼다.
- 지울 것: `@vercel/*`, `workflow`, `hono`, `@hono/node-server`, `tw-to-css`, `tsx`, `bun-types`, `autoprefixer`, `vitest`, `msw`, `cn`, `@tailwindcss/cli`, `@tailwindcss/turbopack`, `@phosphor-icons/react`, `@hugeicons/*`.
- 외부 코드를 고쳐서 넣으면 루트의 `THIRD-PARTY-NOTICES.md` 에 파일 경로, 출처, 라이선스를 적는다. README 와 화면에는 적지 않는다.
- `class-variance-authority`, `clsx`, `lucide-react`, `radix-ui`, `sonner`, `tailwind-merge` 는 Sharpening 이 요구하는 패키지라 코드에서 쓰지 않아 보여도 남긴다.

## 테스트

- 러너는 `bun test` 하나다. keyboard-studio 의 vitest 파일은 import 를 `bun:test` 로 바꾼다.
- 루트 preload 는 주소 환경변수 지우기, happy-dom 등록, `server-only` 대체, 시험마다 화면을 지우는 `afterEach(cleanup)` 만 한다. Bun 은 시험에서도 `.env` 를 읽으므로 hub 주소와 시험 호스트를 지우지 않으면 개발자의 `.env` 에 따라 결과가 달라진다. 앱의 preload 를 이어 붙여 두 번 등록하면 실패한다.
- happy-dom 을 등록하면 `Request` 에서 `Host` 와 `Cookie` 가 사라진다. 요청을 다루는 시험은 `tests/support/without-dom.ts` 의 `withoutDom()` 을 먼저 부르고 대상을 나중에 가져온다.
- 번역 모의는 `tests/support` 의 함수로 옮기고 필요한 파일이 부른다. 치환은 실제 next-intl 의 번역 함수로 한다.
- `mock.module` 을 쓰는 파일이 30개가 넘는다. `bun test --parallel` 로 실행한다. 파일마다 격리된다. 여러 작업을 함께 돌릴 때는 `--parallel=4` 처럼 수를 줄인다. 모의 대상의 경로 문자열도 새 alias 로 바꾼다.
- DOM 이 필요 없는 테스트를 따로 실행할지는 첫 통합 실행의 시간과 결과를 보고 정한다.

## gumyo.net

- 루트에는 `page.tsx` 를 만들지 않는다. `gumyo.net/` 은 404 다.
- 관리 화면과 정책 화면의 라우트는 `src/app/sites/gumyo/{admin,manage,policy}` 다.
- robots 는 `/admin` 과 `/manage` 를 막고 두 레이아웃에 noindex 를 넣는다. `/policy` 는 열어 둔다. 언어는 한국어 하나다.
- 로그인 화면은 `/admin/login` 과 `/manage/login` 이다. 둘 다 공통 `social-login-panel.tsx` 를 쓴다.
- `/policy` 는 로그인 화면과 사용자 메뉴에서 연결한다. 루트에 홈페이지가 생기면 거기에도 둔다.
- 로그인과 역할은 각 화면의 서버 코드에서 확인한다. 메뉴를 숨기는 것으로 대신하지 않는다.
- hub 의 인증은 `https://gumyo.net` 을 신뢰하는 출처와 로그인 뒤 돌아갈 주소로 받아야 한다. hub 의 CORS 허용 목록과는 다른 설정이므로 따로 확인한다.
- 화면 틀, 목록, 상세, 표, 상태 배지는 `src/widgets/gumyo` 와 `src/features/gumyo` 에 둔다. admin 과 manage 는 같은 사이트이므로 함께 쓴다.

## 저장된 설정과 개인정보처리방침

- 공통 셸과 provider 는 쿠키와 저장 키 이름을 사이트에서 받는다. `sidebar_state`(iidx-rank), `trip_sidebar_state`(trip), `iidx-rank-theme`, `storage-locale` 을 유지한다. gumyo 의 사이드바 쿠키도 `sidebar_state` 다. 쿠키는 도메인마다 나뉘므로 겹치지 않는다.
- iidx-rank 의 방침은 쿠키와 저장 키 이름을 표로 공개한다. 이름을 바꾸면 방침이 틀리고 방문자의 설정이 사라진다.
- iidx-rank 의 인증 쿠키 이름은 바꾸지 않는다. 바꾸면 로그인이 모두 풀린다. 시험용 blog 와 iidx-rank 는 쿠키 이름이 같으므로 같은 브라우저로 함께 열지 않는다.
- 방침에 적힌 호스팅과 통계 문구, 시행일은 도메인을 옮기는 날에 맞춰 고친다.

## 옮기는 동안의 규칙

- 루트 앱의 타입 검사, `@source`, ESLint, 테스트 대상은 `src`, `tests`, `scripts` 로 제한한다. `apps/` 까지 읽지 않게 한다.
- 옮긴 사이트의 `apps/<앱>` 은 비교가 끝날 때까지 남기고 고치지 않는다. 운영은 원본 레포에서 나가므로 배포에 영향이 없다.
- 원본 레포에 수정이 생기면 옮긴 쪽에 반영할 목록을 `docs/PROCESS.md` 에 적는다.
- 파일을 옮기는 커밋과 포맷만 바꾸는 커밋을 나눈다.
- hub 저장소의 `tools/compare` 와 이 레포의 `docs/utils/local-hub/stack.ts` 는 blog, calendar, resume, storage 를 `apps/` 경로로 읽는다. 루트에 `src/proxy.ts` 가 있는 동안에는 커밋 `3ceb6e3` 을 따로 받은 폴더를 읽게 한다. `apps/` 를 지우기 전에 앱 하나와 Host 기준으로 바꾼다. hub 쪽은 별도 worktree 에서 고친다.
- 사이트를 옮길 때마다 빌드 출력에서 정적 화면(`○`, `●`)의 목록을 본다. 태그나 `revalidateSitePath` 로 갱신하는 데이터를 읽는 화면이 있으면 안 된다. 이유는 "캐시" 에 있다.
- 개발 주소가 바뀌므로 `allowedDevOrigins`, better-auth 주소, storage 와 calendar 의 화면 점검 도구, `local-hub` 의 허용 주소를 함께 바꾼다.

## 구현 순서

순서는 의존 관계로 정했다. trender 는 hub 의 테이블과 API 가 있어야 하므로 iidx-rank 와 trip 뒤인 11단계에 둔다. `docs/PROCESS.md` 의 사이트 표도 이 순서를 따른다. 앞 단계의 완료 기준을 확인한 뒤 다음 단계로 간다.

## 0단계. 이름과 기준선

- 이 문서의 표를 확정하고 아래 "남은 결정" 을 필요한 단계 전에 묻는다.
- 앱 11개의 테스트 결과와 주요 화면을 저장한다. 로그인 전후, 밝고 어두운 테마, 390px 폭을 포함한다.

완료 기준:

- [ ] 공통 파일 이름이 겹치지 않는다
- [ ] 비교에 쓸 테스트 결과와 화면이 앱마다 있다
- [ ] 답을 받지 못한 결정에 막히는 단계가 적혀 있다

## 1단계. 루트 설정과 검사

- 단일 `package.json`, `tsconfig.json`, `next.config.ts`, ESLint, Prettier, PostCSS, `.gitignore`, `bunfig.toml`, 다시 쓴 `check:imports`, 갱신한 `AGENTS.md` 를 만든다. PROCESS 의 C1 이다.
- 검사기가 읽는 `src/shared/constants/site.ts` 도 이때 만든다. 이름과 언어 칸은 2단계에서 더한다.
- `typecheck` 는 `tsc --noEmit` 만 돌린다. `app` 폴더가 없으면 `next typegen` 이 실패하므로 2단계에서 앞에 붙인다. `check:env` 는 환경변수 스키마가 처음 생길 때 만든다.

완료 기준:

- [x] 화면이 없는 `src` 에서 타입 검사, lint, 테스트 명령이 돈다
- [x] 일부러 넣은 역방향 import, 다른 사이트 import, 순환 import 를 `check:imports` 가 잡는다
- [x] `apps/` 는 이 명령의 대상이 아니다

## 2단계. 주소와 화면 뼈대

- 사이트 표, `proxy.ts`, 경로 hook, 재검증 함수, next-intl 요청 설정, 공통 CSS 와 글꼴, `site-document.tsx`, `site-providers.client.tsx`, 전역 404 와 오류 화면을 만든다.
- 환경변수의 이름만 적은 `.env.example` 을 루트에 만든다. 사이트를 옮길 때 그 사이트의 이름을 더한다.
- 시험용 화면은 레포에 넣지 않았다. 임시 복사본에 keyboard-studio 첫 화면, trip 의 개발자 안내와 방침, iidx-rank 의 방침과 로고를 넣어 운영 빌드로 확인했다. [점검 기록](../../quality-assurance/2026-12-25-single-app-skeleton.md) 사이트를 옮기기 전까지 첫 화면은 전역 404, 나머지 주소는 그 사이트의 404 다.
- 사이트의 문구 파일에는 404 화면과 메타데이터가 쓰는 키만 있다. 키 이름과 글자는 원본과 같으므로 사이트를 옮길 때 원본 전체로 바꾼다.

완료 기준:

- [x] `<사이트>.localhost` 마다 맞는 화면과 404 가 나온다
- [x] `/sites/*` 직접 요청과 등록되지 않은 Host 는 404 다
- [x] `robots.txt`, `favicon.ico`, `icon.svg`, `next/image` 로컬 파일이 사이트별로 나온다
- [x] trip 과 iidx-rank 의 문구가 섞이지 않는다
- [x] 사이트 CSS 에 다른 사이트의 클래스가 없다
- [x] 보안 헤더가 사이트별로 맞고 이동 응답에도 있다

## 3단계. 컨테이너 빌드 시험

- 뼈대에 trip 의 지구본과 편집기, scan-cropper 를 임시로 넣어 Turbopack 과 webpack 을 시험한다.
- standalone 이미지, 캐시 볼륨, 암호화 키, 시간대, 파일 추적을 확인한다.

완료 기준:

- [x] 번들러가 하나로 정해지고 이유가 기록돼 있다
- [x] 만든 이미지에서 OG 이미지, sharp, libsql 조회가 동작한다
- [x] hub 를 끈 상태에서도 빌드가 끝난다
- [x] 빌드와 실행의 최대 메모리가 기록돼 있다. [점검 기록](../../quality-assurance/2026-12-25-container.md)

## 4단계. 화면이 없는 공통 코드

- `src/shared` 의 `api`, `server`, `query`, `lib`, `hooks`, `i18n` 을 만들고 기존 테스트를 함께 옮긴다. PROCESS 의 C2 가 여기서 시작한다.

완료 기준:

- [x] 원래 앱의 테스트가 옮겨져 통과한다. 사이트 폴더로 갈 코드의 테스트(iidx-rank 의 `board-error.test.ts` 등)는 그 사이트를 옮길 때 옮긴다
- [x] 사이트 이름이나 주소를 직접 적은 공통 파일이 `site.ts` 와 proxy 설정 밖에 없다. 이미지 호스트 상수 `remote-image-hosts.ts` 만 예외다
- [x] `cn` 은 Sharpening 것만 쓴다

## 5단계. 공통 UI 와 Sharpening 대조표

- 문구 속성을 추가하기로 했으면 Sharpening 을 먼저 고친다.
- `src/shared/ui` 를 만들고 컴포넌트마다 대조표를 채운다.

완료 기준:

- [x] 공통 UI 의 모든 문구를 속성으로 받는다. `src/shared/ui` 와 `src/widgets` 에는 고정된 문구가 없다. `src/features` 에는 이력서의 언어별 새 탭 안내(`new-tab-hint.constant.ts`) 하나만 있다
- [x] 견본 화면에서 두 테마와 390px 을 확인했다. Chromium 으로만 봤다
- [x] 대조표에 이유 없이 직접 만든 것이 0개다

## 6단계. 로그인과 hub 데이터

- `src/entities/auth`, `src/features/auth`, `src/widgets/login` 과 "공통 데이터 이름" 의 폴더를 만든다.
- `src/entities` 의 공통 데이터는 4단계와 함께 만들었다. 가짜 hub 와 임시 화면을 넣은 운영 빌드에서 세션 확인, 조회, 저장 뒤의 캐시 비우기, 업로드 거절을 확인했다. 실제 hub 로는 확인하지 않았다.

완료 기준:

- [ ] 로컬 hub 로 로그인, 로그아웃, 원래 주소로 돌아가기가 blog, calendar, storage 에서 동작한다
- [ ] resume 이 hub 세션을 읽는다
- [x] `src/entities` 의 hub 응답이 모두 Zod 검사를 거친다
- [x] `'use server'` 는 `*.action.ts` 에만 있다

## 7단계. keyboard-studio, resume, scan-cropper

- 서버 데이터가 적은 사이트부터 옮긴다. PROCESS 의 C3 이 여기서 시작한다.
- keyboard-studio 의 `vendor` 경로와 생성 스크립트, resume 의 인쇄 배치와 OG 라우트, scan-cropper 의 서비스 워커와 CSP 를 함께 옮긴다.

완료 기준:

- [ ] keyboard-studio 의 테스트가 `bun test` 로 0단계와 같은 수만큼 통과한다
- [ ] resume 의 화면과 인쇄 PDF 가 이전과 같다
- [ ] scan-cropper 를 오프라인으로 열어 HEIC 와 TIFF 를 변환했다
- [ ] 이전 버전을 설치한 브라우저에서 scan-cropper 가 갱신된다
- [ ] 미리 저장하는 목록에 다른 사이트의 파일이 없다

## 8단계. calendar, storage, blog

- `app-shell`, `comment`, `markdown`, `calendar-event-form`, `ai-chat` 을 여기서 만든다.
- 아이콘을 바꾸고, storage 의 언어 쿠키를 변환하고, blog 의 `.md` 주소, 피드, OG, 통계 조건을 옮긴다.

완료 기준:

- [ ] 화면 점검 도구가 새 주소로 통과한다
- [ ] 글, 댓글, 일정, 업로드의 hub 연동 시험이 통과한다
- [ ] 다른 도메인의 응답에 blog 의 통계 코드가 없다
- [ ] `@phosphor-icons/react` 와 `@hugeicons/*` 가 `package.json` 에 없다

## 9단계. iidx-rank, trip

- 게시판, 프로필, 리치 텍스트, 업로드의 공통 조각을 두 사이트를 함께 보며 만든다.
- 캐시 함수, 마이그레이션 폴더와 배포 단계, AI 작업, cron, 번역 파일을 옮긴다.
- trip 의 업로드 route 는 용량(3MB)과 함께 픽셀 수도 검사해 5천만을 넘는 그림을 거절한다. 용량만으로는 막지 못한다. 25MP AVIF 가 897바이트일 수 있다. `next.config.ts` 의 상한(1,250만)과 5천만 사이의 그림은 받지만 줄이지 않은 원본이 나간다.

완료 기준:

- [ ] 로컬 DB 복사본에서 마이그레이션이 추가로 실행되지 않는다
- [ ] 두 사이트의 기존 글이 모두 열린다
- [ ] 크롬 확장 프로그램으로 iidx-rank 기록을 가져올 수 있다
- [ ] AI 작업 도중 프로세스를 끊어도 다시 실행된다
- [ ] `'use cache'` 와 `@vercel/*` 패키지가 0개다

## 10단계. hub 준비

- 4단계부터 나란히 진행한다. trender 테이블과 조회 API, 수신 webhook, 배지 이미지, 관리 화면용 API 를 만든다. PROCESS 의 C5 와 C6 이다.
- 별도 worktree 에서 작업하고 운영 DB 변경은 사용자 확인을 받는다.

완료 기준:

- [ ] API 마다 권한 시험이 있다
- [ ] 서명한 요청으로 넣은 기사가 조회된다
- [ ] badge 의 기존 주소 표본을 새 응답과 비교했다
- [ ] `https://gumyo.net` 에서 로그인과 로그아웃이 된다

## 11단계. trender

- 화면을 hub API 로 바꾼다. 수집, 리포트 생성, Workflow, DB 코드는 옮기지 않는다. 10단계와 로그인 결정이 먼저다.

완료 기준:

- [ ] 목록, 상세, 기업, 저장 목록이 hub 데이터로 나온다
- [ ] `src` 에 DB 를 직접 읽는 trender 코드가 없다
- [ ] 이미지 허용 주소에 `**` 가 없다

## 12단계. badge 와 luck

- 승인받은 시안으로 다시 만든다. PROCESS 의 C4 다.
- luck 은 유지할 API, OG 주소, 요청 제한의 테스트를 먼저 쓴다. badge 의 `/api/image` 는 hub 로 넘긴다.

완료 기준:

- [ ] 시안 승인 기록이 있다
- [ ] badge 의 `/api/image`, `/static/icon` 과 luck 의 `/api/lotto`, `/api/episodes`, `/og` 가 이전 표본과 같은 형식으로 답한다
- [ ] `hono` 와 `@resvg/resvg-wasm`, `satori` 가 `package.json` 에 없다

## 13단계. gumyo.net

- 승인받은 시안으로 admin 과 manage 를 만든다. policy 는 hub 의 문서를 공통 `legal-document.tsx` 로 옮기는 것이라 시안을 따로 만들지 않는다. PROCESS 의 C7 이다. 앞 단계의 `entities` 와 `features` 를 쓰고 루트는 만들지 않는다.

완료 기준:

- [ ] hub 화면의 경로마다 대응하는 화면이 있다
- [ ] 역할마다 열리지 않아야 할 화면과 API 가 막힌다
- [ ] `gumyo.net/` 은 404 다
- [ ] 다른 사이트 폴더를 가져오는 곳이 없다

## 14단계. 정리와 운영 설정

- hub 의 비교 도구와 `local-hub` 를 새 구조로 바꾼 뒤 `apps/`, `packages/`, `vercel.json`, 쓰지 않는 자산과 패키지를 지운다.
- 앱 문서를 합치고 nginx 설정, 이미지를 만드는 GitHub Actions, 서버 cron, 배포 전 작업을 만든다. PROCESS 의 C9, C10, C11 이다. nginx 예시와 이미지를 만드는 워크플로는 3단계에서 만들었다. 실제 도메인을 넣고 배포 단계를 더한다.
- 배포 단계는 컨테이너를 바꾸기 전에 이전 컨테이너의 `docker logs --timestamps` 를 파일로 남긴다. 컨테이너 밖에 보관하는 로그 드라이버를 써도 된다.
- nginx 의 접속 기록과 `error_log`, 파일로 남긴 앱 기록의 보관 기간과 읽는 권한을 정한다. `error_log` 의 형식은 바꿀 수 없어 로그인 code 가 든 쿼리가 남을 수 있다.
- 이미지를 레지스트리에 올리는 단계는 받을 곳을 정한 뒤 만든다. GitHub 의 패키지를 쓰면 사용자가 비공개 패키지를 먼저 만들고 이 레포에 쓰기 권한을 준다. 워크플로는 올리기 전에 패키지가 있고 비공개인지 확인하고, 아니거나 확인하지 못하면 실패한다. 패키지 조회 API 의 문서에는 `GITHUB_TOKEN` 이 적혀 있지 않으므로 되는지 먼저 시험한다.

완료 기준:

- [ ] 새로 받은 저장소에서 설치, 검사, 테스트, 이미지 빌드가 끝난다
- [ ] hub 의 연동 검사가 통과한다
- [ ] 공통 파일 이름표와 Sharpening 대조표에 빈칸이 없다
- [ ] 서버 cron 이 사이트별 Host 와 비밀 값으로 주소를 불러 성공한다
- [ ] nginx 를 거친 응답에 `x-middleware-rewrite` 와 `x-nextjs-rewrite` 가 없고 `/_next/data/` 는 404 다
- [ ] 배포한 뒤에도 이전 컨테이너의 앱 기록을 볼 수 있다
- [ ] 이미지를 받는 곳이 비공개다. 공개로 바꾸면 워크플로가 올리지 않고 실패한다
- [ ] 배포 전에 열어 둔 화면에서 keyboard-studio 의 3D 보기를 처음 열어도 동작하고, 입력하던 내용이 남아 있다

## 15단계. 비교와 전환

- 0단계의 화면과 비교하고 부하를 주어 메모리 상한을 정한다. 부하에는 12MP 그림 48~60개를 한꺼번에 최적화하는 경우를 넣는다. 형식은 3MB 에 가까운 progressive JPEG, 투명한 AVIF 4:4:4, 투명한 16비트 interlaced PNG 다. 한 컨테이너에 이어서 세 번 보낸다.
- 디스크 여유가 줄거나 컨테이너의 재시작 횟수(`RestartCount`)가 늘면 알린다. 이전 이미지를 정리한다.
- 그림 캐시를 크기가 고정된 전용 볼륨(512MB 보다 넉넉하게)에 둔다. 최상위 폴더를 uid 1000, gid 1000 소유로 만들고, 붙인 뒤 같은 그림을 두 번 요청해 두 번째의 `x-nextjs-cache` 가 HIT 인지 확인한다.
- 사용자 확인을 받아 도메인을 하나씩 옮긴다. badge 의 예전 `vercel.app` 주소를 쓰는 README 를 먼저 바꾼다.
- 관리 화면이 운영에서 동작한 뒤 hub 의 화면 코드를 지운다. PROCESS 의 C8 이다.

완료 기준:

- [ ] 사이트마다 비교 표가 채워졌고 차이마다 의도한 것인지 적혀 있다
- [ ] 재시작과 되돌리기를 한 번씩 해 봤다. 키를 바꾼 뒤라면 이전 키도 함께 되돌린다
- [ ] 모든 도메인이 새 서버에서 나오고 Vercel 프로젝트로 오는 요청이 없다

## 정한 것

2026-12-25 에 사용자가 정했다. [결정 기록](../../acknowledge/2026-12-25-single-app.md)

| 정한 것 | 결정 | 쓰는 단계 |
| --- | --- | --- |
| Sharpening 의 문구 속성 | 추가한다 | 5단계 |
| 합치면서 모양이 달라지는 조각 | blog 의 모양으로 맞춘다. 달라지는 곳은 시안으로 먼저 보여 준다 | 5, 8, 9단계 |
| resume 의 떠 있는 버튼 | 본문은 토큰만 쓰고 버튼만 Sharpening 컴포넌트로 바꾼다 | 7단계 |
| 이전부터 있던 문제 | 모두 고친다. 옮기는 사이트의 것을 함께 고친다 | 7, 8, 9단계 |
| calendar | 한국어만, BCalendar, 소개 화면만 검색에 노출 | 8단계 |
| 공통 화면 조각의 모양 | 시안 승인. 값은 [화면 조각의 기준](./ui-spec.md)에 있다 | 5, 7, 8, 9단계 |
| badge, luck 시안 | 승인 | 12단계 |
| 관리 화면 | Sharpening 의 운영 관리 콘솔 예시를 따른다 | 13단계 |
| trender 의 로그인 | hub 로그인 | 11단계 |
| trender 의 기존 북마크 | 주인과 연결하지 않은 채로 옮기고, 나중에 하나씩 연결하는 도구를 둔다 | 11단계 |
| trender 의 키워드와 리포트 칸 | 뺀다 | 11단계 |
| trender 의 화면 갱신 | 목록 캐시 60초 | 11단계 |
| trender 의 외부 수집기 | GitHub Actions 에서 한 시간마다 | 11단계 |
| KiCad | 운영 서버에 설치하지 않는다. 그림 주소는 503 이고 화면이 안내한다 | 3, 7단계 |

## 남은 결정

답을 받기 전에는 추천을 기준으로 준비한다.

| 정할 것 | 추천 | 막히는 단계 |
| --- | --- | --- |
| 이미지를 받을 레지스트리 | ghcr.io 의 비공개 패키지. 사용자가 먼저 비공개로 만든다 | 14단계 |
| luck 의 기준 마이그레이션을 운영에 기록하는 절차 | 구조가 같은지 확인하고 기록만 넣는다 | 12단계 |
| iidx-rank 의 곡 목록 동기화를 외부로 옮길지 | 서버 cron 을 유지 | 없음 |
