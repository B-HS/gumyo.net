# 이름과 구조

사이트, 폴더, 파일의 이름과 여러 사이트에 걸친 규칙의 이유를 적는다. 결정은 [앱 하나로 병합](../../acknowledge/2026-12-25-single-app.md), 사이트마다의 규칙은 [사이트 문서](../sites), 할 일은 [PROCESS.md](../../PROCESS.md)에 있다. 이 문서와 결정 문서가 다르면 결정 문서를 따르고, 코드와 다르면 코드를 보고 이 문서를 고친다.

## 사이트 표

코드의 표는 `src/shared/constants/site.ts` 하나다. `proxy.ts` 와 메타데이터가 여기서 읽는다.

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
| `memo` | memo.gumyo.net | memo.localhost:3000 | `MEMO_` |
| `portfolio` | pf.hyns.dev | portfolio.localhost:3000 | `PORTFOLIO_` |
| `rbms` | bms.hyuns.uk | rbms.localhost:3000 | `RBMS_` |
| `resume` | resume.gumyo.net | resume.localhost:3000 | `RESUME_` |
| `rirekisyo` | rirekisyo.gumyo.net | rirekisyo.localhost:3000 | `RIREKISYO_` |
| `scan-cropper` | photo.hyns.dev | scan-cropper.localhost:3000 | `SCAN_` |
| `storage` | storage.gumyo.net | storage.localhost:3000 | `STORAGE_` |
| `trender` | trend.gumyo.net | trender.localhost:3000 | `TRENDER_` |
| `trip` | trip.gumyo.net | trip.localhost:3000 | `TRIP_` |

- 폴더 이름을 `iidx`, `keyboard`, `photo` 로 줄이지 않는다.
- `gumyo.net` 은 `gumyo` 하나다. admin, manage, policy 는 그 아래의 라우트로 나누고 사이트로 세지 않는다.
- 접두사는 폴더 이름의 첫 낱말이다.
- 브라우저에 보이는 값은 `NEXT_PUBLIC_` 이 앞에 온다. 예: `NEXT_PUBLIC_HUB_API_URL`.
- 코드의 표에는 이름, 기본 언어, 언어별 접두사 칸도 있다.
- mail 의 언어는 한국어와 영어 둘이고 주소는 늘 `/ko` 나 `/en` 으로 시작한다. portfolio 는 한국어와 일본어 둘이고 늘 `/ko` 나 `/ja` 로 시작한다. 두 사이트는 기본 언어도 주소에서 숨기지 않는다.
- 표에는 운영 주소만 상수로 두고, 환경변수로 주소를 덮어쓰는 일은 서버 전용 파일 `src/shared/server/site-origin.ts` 로 나눈다.
- 덮어쓰는 환경변수의 이름은 접두사에 `SITE_URL` 을 붙인다. 예: `GUMYO_SITE_URL`. 사이트 표의 `originOverride` 칸이 덮어쓰는 때를 정한다. hub 로그인을 쓰는 blog, calendar, gumyo, mail, memo, rbms, resume, rirekisyo, storage, trender 는 `always`, trip 은 `development`, 나머지는 `null` 이다. 공통 파일에 사이트 이름을 적지 않으려고 표의 칸으로 둔다.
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
| `vendor/b-tel/` | 관측 서버로 보내는 클라이언트의 묶음. `package.json` 이 파일로 가리킨다 |
| `scripts/` | 공통 스크립트. 사이트 것은 `scripts/<사이트>/` |
| `deploy/` | nginx 와 compose 예시, 컨테이너에서 쓰는 캐시 처리기. 이미지를 만드는 `Dockerfile` 은 레포 루트에, 검사와 배포의 워크플로는 `.github/workflows/` 의 `check.yml`, `deploy.yml` 에 둔다 |
| `tests/setup.ts` | 모든 테스트의 준비 파일 |
| `tests/<레이어>/<사이트 또는 공통 이름>/` | 테스트 |
| `tests/scripts/` | `scripts/` 의 시험 |
| `tests/app/<사이트>/` | 라우트와 메타데이터 시험 |
| `tests/fixtures/`, `tests/support/` | 시험 자료와 도우미. 사이트 것은 그 아래의 `<사이트>/`. `hub/limits.json` 은 b-hub 의 `contract/limits.json` 을 옮긴 것이고, 글자 수나 약관 날짜가 hub 와 어긋나면 시험이 실패한다. 값을 바꿀 때는 두 저장소의 파일을 함께 바꾼다 |
| `docs/utils/visual-qa/` | 화면 점검 도구 |
| `docs/utils/site-check/` | 띄운 서버의 사이트별 응답과 브라우저 오류 검사 |

- 사이트 하나만 다루는 명령을 만들면 뒤에 사이트 이름을 붙인다. 공통 명령은 `check:imports`, `check:env` 처럼 사이트 이름이 없다.
- 번역 모의 함수는 `tests/support/next-intl.ts` 에 둔다.
- 테스트는 `src/` 에 두지 않는다. Tailwind 탐색과 빌드의 타입 검사 범위에서 빼기 쉽다.
- 표본을 만드는 함수, 가짜 서버, 모의 설정은 시험 옆이 아니라 `tests/support/` 에 둔다. hub 를 부르는 서버 코드의 시험은 `tests/support/fake-hub.ts` 를 쓴다. 머리글을 바꿔 가며 시험하는 `tests/shared/api/hub-server-fetch.test.ts` 와 `tests/entities/auth/session.server.test.ts` 는 예외로 서버와 `next/headers` 모의를 따로 둔다. 조회 hook 의 시험은 `create-query-wrapper.tsx` 로 감싸고, 토스트는 `fake-toast.ts` 로 확인한다. `tests/fixtures/` 에는 원본 그대로 읽는 파일만 둔다. Prettier 대상에서 빠지는 폴더다.

## 레이어와 폴더 규칙

- 여러 사이트가 쓰면 레이어 바로 아래에 둔다. 예: `src/features/comment/comment-form.tsx`.
- 한 사이트만 쓰면 레이어 안의 사이트 폴더에 둔다. 예: `src/features/trip/day-list/day-list.tsx`.
- `features` 와 `widgets` 의 사이트 폴더에는 조각마다 폴더를 둔다. 파일이 하나뿐인 컴포넌트, hook, 함수도 같다. 사이트 폴더 바로 아래에는 파일을 두지 않는다. 예: `src/features/trip/form-field/trip-form-field.tsx`.
- 관리 화면이 다른 사이트와 함께 쓰는 것은 처음부터 레이어 바로 아래에 만든다. gumyo 가 다른 사이트 폴더를 가져오지 않게 하려는 것이다.
- 의존은 `app → widgets → features → entities → shared` 순서로 아래로만 향한다. 같은 레이어끼리는 가져올 수 있지만 순환은 만들지 않는다.
- 사이트 폴더끼리는 서로 가져오지 않는다. 레이어 바로 아래의 공통 코드도 사이트 폴더를 가져오지 않는다. 사이트마다 다른 값은 속성이나 인자로 받는다.
- `features` 는 데이터를 직접 읽지 않는다. 여러 `features` 가 함께 쓰는 표시 조각은 `src/shared/ui` 에 둔다. 아바타와 작성자 한 줄이 여기에 든다.
- alias 는 레이어마다 하나다: `@app/*`, `@widgets/*`, `@features/*`, `@entities/*`, `@shared/*`. 다른 alias 는 두지 않는다. 레이어 밖은 `@proxy`(`src/proxy.ts`), `@tests/*`, `@scripts/*` 셋이고 시험과 스크립트만 쓴다. `src` 에서 가져오면 `check:imports` 가 잡는다.
- 폴더를 묶어 다시 내보내는 `index.ts` 를 만들지 않는다. 파일 경로로 바로 가져온다.
- `src/shared` 안은 사이트, 종류 순서로 둔다. 예: `src/shared/trip/constants/legal.ts`, `src/shared/trip/server/db/`.
- 종류 이름은 `api`, `constants`, `hooks`, `i18n`, `lib`, `messages`, `providers`, `proxy`, `query`, `server`, `styles`, `ui` 로 정한다. `constant`, `hook`, `provider`, `util`, `config` 는 쓰지 않는다.
- `src/shared/ui` 의 컴포넌트는 폴더 없이 파일 하나로 둔다.
- `src/shared/api` 에는 hub 를 부르는 코드와 응답 규격을 둔다. `src/shared/server` 에는 이 앱의 서버가 응답할 때 쓰는 코드를 둔다.
- 서버에서만 쓰는 파일은 `post.ts` 처럼 접미사 없이 두거나 `.server.ts` 를 붙인다. 두 경우 모두 `server-only` 를 가져온다. `create-env.ts` 와 사이트의 `server/env.ts` 는 예외다. `scripts/` 가 Next 밖에서 가져온다. 브라우저 전용 파일은 `.client.ts` 를 붙인다.
- `'use server'` 는 `src/entities` 의 `*.action.ts` 에만 둔다.
- 사이트마다 반복되는 파일의 자리는 아래와 같다.

| 파일 | 자리 |
| --- | --- |
| 사이트 고유 상수 | `src/shared/<사이트>/constants/site.ts` |
| 환경변수 스키마 | `src/shared/<사이트>/server/env.ts` |
| 조회 키 | `src/shared/<사이트>/query/query-key.ts` |
| 번역 문구 | `src/shared/<사이트>/messages/{ko,ja,en}.json` |
| 사이트의 세션과 로그인 | `src/entities/<사이트>/auth/` |
| 사이트 고유 JSON-LD | `src/features/<사이트>/json-ld/` |
| 머리글 조립 | `src/widgets/<사이트>/site-header/` |
| 셸 조립 | `src/widgets/<사이트>/app-shell/` |
| 사이트 CSS | `src/app/sites/<사이트>/globals.css` |

## 공통 데이터 이름

badge, calendar, mail, resume, storage 는 사이트 이름이면서 데이터 이름이다. 레이어 바로 아래에서 사이트 이름은 사이트 폴더로만 쓴다. 여러 사이트가 쓰는 데이터에는 아래 이름을 쓴다. 이 규칙은 `check:imports` 가 검사한다.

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
| trend 의 기사와 북마크를 다른 사이트에서 읽기 | `src/entities/hub-article` | `trender`, `article` |
| 블로그 댓글 | `src/entities/post-comment` | `comment` |
| 카테고리 | `src/entities/category` | 없음 |
| 태그 | `src/entities/tag` | 없음 |
| 블로그 이미지 | `src/entities/blog-image` | `image` |
| 블로그 로그 | `src/entities/blog-message` | `message`, `log` |
| 블로그 설정과 링크 | `src/entities/site-settings` | `site-link` |
| 파일 올리기 | `src/entities/upload` | `shared/api/upload-prepared-file` |

- 메일 계정, 회원처럼 관리 화면만 쓰는 hub 데이터는 `src/entities/gumyo/<이름>` 에 둔다. 다른 사이트가 쓰게 되면 레이어 바로 아래로 올린다.
- trip 의 AI 데이터는 hub AI 와 모양과 주소가 다르다. `src/entities/trip/ai` 에 두고 함수와 조회 키 이름에 `trip` 을 붙인다.
- iidx-rank 와 trip 의 게시판, 댓글, 차단, 프로필 데이터는 hub 의 표와 응답이 달라 합치지 않는다. 화면 조각만 함께 쓴다.

## 공통 파일 이름표

여러 사이트가 쓰는 파일이다. 새로 만들기 전에 여기와 [대조표](./sharpening-table.md)에서 같은 일을 하는 파일을 찾는다. 화면 조각은 대조표에만 적고, 새 공통 파일을 만들면 둘 가운데 맞는 곳에 한 줄을 더한다. 중괄호는 여러 파일을 뜻한다. `post{,.action}.ts` 는 `post.ts` 와 `post.action.ts` 다. 쓰는 사이트는 적지 않는다. import 를 검색해 본다.

| 경로 | 하는 일 |
| --- | --- |
| `src/proxy.ts` | Host 로 사이트를 고르고 내부 경로로 바꾼다 |
| `src/instrumentation-client.ts` | 라우터보다 먼저 `popstate` 를 듣는다. 편집 중의 뒤로 가기를 막는 데 필요하므로 지우지 않는다 |
| `src/instrumentation.ts` | 서버가 뜰 때 `check-server-actions-key.ts` 를 부르고 관측을 켠다. 서버 오류는 `log-request-error.ts` 와 `telemetry.ts` 로 넘긴다 |
| `src/app/api/health/route.ts` | 컨테이너 상태 확인 |
| `src/app/global-error.tsx` | root layout 까지 실패했을 때의 최소 화면 |
| `src/app/global-fallback.css` | `global-error.tsx` 와 `global-not-found.tsx` 만 쓰는 CSS |
| `src/app/global-not-found.tsx` | 사이트를 알 수 없는 요청의 404 |
| `src/app/i18n/next-intl.d.ts` | 문구 파일이 있는 모든 사이트를 받는 문구 타입 |
| `src/app/i18n/request.ts` | 사이트별 문구와 시간대 선택 |
| `src/app/not-found.tsx` | root layout 이 부른 `notFound()` 의 404. `global-not-found.tsx` 를 그대로 쓴다 |
| `src/widgets/login/login-provider-param.constant.ts` | 실패한 로그인 제공자를 싣는 주소 값의 이름 |
| `src/widgets/post/post-admin-menu.client.tsx` | 글 관리 메뉴와 데이터 연결 |
| `src/widgets/post/post-delete-dialog.client.tsx` | 글 삭제 확인. 편집 화면과 관리 메뉴가 함께 쓴다 |
| `src/features/ai-chat/get-ai-model-fields.ts` | 제공자와 모델을 고르는 칸 만들기 |
| `src/features/ai-chat/use-ai-conversation.ts` | 캘린더와 이력서의 AI 대화 상태 |
| `src/features/app-shell/shell-sidebar-slot-context.ts` | 메뉴 아래에 화면의 패널을 넣을 자리. iidx-rank 와 rbms 의 셸이 넘긴다 |
| `src/features/app-shell/sidebar-cell-class.constant.ts` | 사이드바 바닥 칸의 클래스 |
| `src/features/auth/login-action-row-class.constant.ts` | 로그인 버튼 줄의 배치 클래스 |
| `src/features/auth/viewer-change-reload.tsx` | `use-reload-on-viewer-change.ts` 를 서버가 그린 화면에 붙이는 조각 |
| `src/features/article-picker/article-picker-dialog.client.tsx` | trend 북마크를 골라 제목, 요약, 주소를 받는 창 |
| `src/features/bookmark-card/bookmark-card.tsx` | 제목, 설명, 출처가 있는 링크 카드 |
| `src/features/caldav-profile-dialog/create-caldav-profile.ts` | CalDAV 프로필 파일의 내용 |
| `src/features/comment/comment-layout.constant.ts` | 댓글 폼 자리의 높이와 답글 들여쓰기 |
| `src/features/folder-picker/create-folder-picker-items.ts` | 폴더 목록을 고르기 창의 행으로 바꾸기 |
| `src/features/mail-account-form/` | 비밀번호로 메일 계정을 연결하는 폼과 서버 입력, 연결 확인의 결과. 문구는 `MailAccountFormLabels` 로 받는다. 시작은 `mail-connect-form.client.tsx` 다 |
| `src/features/markdown/` | 마크다운과 외부 HTML 본문의 변환, 정화, 표시. 시작은 `render-markdown.ts` 와 `render-html.ts` 다 |
| `src/features/og/fit-og-headline.ts` | OG 제목 크기 맞춤 |
| `src/features/og/measure-og-text.ts` | OG 글자 폭 계산 |
| `src/features/og/og-frame-layout.constant.ts` | OG 틀 치수 |
| `src/features/quota-bar/quota-bar.tsx` | 용량 막대 |
| `src/features/rich-text/` | Tiptap 편집기와 저장된 본문의 표시. 시작은 `rich-text-editor.tsx` 와 `rich-text-content.tsx` 다 |
| `src/features/site-settings-form/*.{ts,tsx}` | 블로그의 프로필과 링크를 고치는 폼. 관리 화면(`/admin/blog/links`)에서만 쓴다 |
| `src/features/sortable-rows/sortable-rows.tsx` | 끌거나 키보드로 순서를 바꾸는 목록 |
| `src/features/sortable-rows/use-sortable-row.ts`, `sortable-handle.tsx` | 그 목록의 줄 하나와 줄을 옮기는 손잡이 |
| `src/features/web-resume/*.{ts,tsx}` | 웹 이력서 화면과 편집 조각 |
| `src/entities/ai/ai.query-options.ts` | 서버와 브라우저가 함께 쓰는 AI 조회 옵션 |
| `src/entities/ai/ai-conversation.ts` | hub 에 보내는 AI 대화의 메시지 만들기 |
| `src/entities/ai/ai.{api,query,type}.ts` | hub AI 연결, 모델, 대화 |
| `src/entities/auth/auth-client.ts` | 현재 주소의 `/api/auth` 를 부르는 인증 클라이언트 |
| `src/entities/auth/auth-error.ts` | 인증 오류를 문구 키로 바꾸기 |
| `src/entities/auth/require-viewer.server.ts` | 로그인과 관리자 확인 |
| `src/entities/auth/session.query.ts` | 세션 조회와 useViewer |
| `src/entities/auth/session.schema.ts` | hub 세션 스키마 |
| `src/entities/auth/session.server.ts` | 서버의 hub 세션 조회. 사이트마다의 세션은 `createHubSessionReader` 로 만든다 |
| `src/entities/auth/use-reload-on-viewer-change.ts` | 다른 사용자로 로그인하면 문서를 다시 읽기 |
| `src/entities/auth/use-link-google.ts` | 로그인한 사용자에게 Google 계정 연결 |
| `src/entities/auth/hub-sign-in-path.ts` | hub 의 `/api/auth/start` 로 시작하는 로그인의 주소 |
| `src/entities/auth/use-hub-sign-in.ts` | 위의 주소를 확인하고 옮겨 가기 |
| `src/entities/auth/use-sign-out.ts` | 로그아웃과 캐시 정리 |
| `src/entities/auth/use-social-sign-in.ts` | 소셜 로그인 시작 |
| `src/entities/auth/create-google-link-messages.ts` | Google 연결 거절 코드마다 문장 잇기 |
| `src/shared/hooks/use-page-restore.ts` | 뒤로 가기로 되살아난 화면에서 대기 풀기 |
| `src/shared/query/hub-viewer-query-keys.constant.ts` | 로그아웃 때 지울 조회 |
| `src/shared/constants/hub-viewer.ts` | 화면이 그려진 뒤 로그인한 사람이 바뀌었는지 확인하는 머리글과 오류 코드 |
| `src/widgets/login/social-login-text.constant.ts` | 로그인 화면의 세 언어 문구. 사이트는 계정이 무엇에 쓰이는지만 넘긴다 |
| `src/entities/auth/sign-in-reason.ts` | 로그인하지 못하고 돌아온 이유의 세 언어 문장. hub 가 주소에 붙이는 `error` 값을 읽는다 |
| `src/entities/blog-image/blog-image-admin{,.schema}.ts` | 관리자용 이미지 목록 |
| `src/entities/blog-image/blog-image.{schema,api,query}.ts` | 블로그 이미지 자산 |
| `src/entities/blog-message/blog-message{,.schema,.action,.client,.constant}.ts` | 블로그 로그 |
| `src/entities/category/category{,.schema,.action}.ts` | 글 카테고리 |
| `src/entities/drive/drive.*.ts` | 파일 보관함의 파일과 폴더 |
| `src/entities/hub-article/hub-article.{schema,api,query}.ts` | trend 의 북마크 목록과 기사 하나 |
| `src/entities/hub-article/summarize-article.ts` | 기사 본문의 앞부분을 요약으로 줄이기 |
| `src/entities/hub-calendar/hub-calendar.{api,query,type,validate}.ts` | 일정, 그룹, 구독 |
| `src/entities/hub-calendar/recurrence-text.ts` | 반복 규칙을 한국어 문장으로 바꾸기 |
| `src/entities/hub-calendar/get-event-color.ts` | 일정의 색. 일정에 없으면 그룹의 색 |
| `src/entities/hub-calendar/event-default-time.constant.ts` | 종일이 아닌 일정의 처음 시각 |
| `src/entities/japanese-resume/japanese-resume-content.schema.ts` | 履歴書와 職務経歴書의 칸, 빈 내용, 저장된 문서를 읽는 규칙 |
| `src/entities/japanese-resume/japanese-resume.{schema,api,query}.ts` | 履歴書와 職務経歴書의 목록, 상세, 만들기, 고치기, 삭제 |
| `src/entities/japanese-resume/own-resume.schema.ts` | 내 이력서 기록(웹 이력서 포함)의 종류, 주소, 오류 코드, 응답 규격 |
| `src/entities/mailbox/*.ts` | 메일의 계정, 폴더, 글, 임시보관, 동기화 |
| `src/entities/mailbox/mailbox-{account,sync}.api.ts`, `mailbox-{connection,sync}.schema.ts` | 본인 메일 계정의 조회와 변경, 동기화. 메일과 관리 화면이 함께 쓴다 |
| `src/entities/mailbox/fetch-mailbox-history.ts` | 지난 메일을 끝까지 나눠 받기 |
| `src/entities/post-comment/post-comment{,.schema,.action,.client}.ts` | 블로그 댓글 |
| `src/entities/post/post-admin{,.schema}.ts` | 관리용 글 조회 |
| `src/entities/post/post-status.constant.ts` | 글 상태의 이름과 색, 발행에 필요한 칸 이름 |
| `src/entities/post/post{,.schema,.action,.client}.ts` | 블로그 글 |
| `src/entities/site-settings/site-link*.ts` | 블로그 외부 링크 |
| `src/entities/site-settings/site-settings{,.schema,.action,.client,.constant}.ts` | 블로그 사이트 설정 |
| `src/entities/tag/tag{,.schema,.action}.ts` | 글 태그 |
| `src/entities/upload/send-to-upload-server.ts` | hub 업로드 서버로 보내기 |
| `src/entities/upload/upload.api.ts` | 현재 주소의 `/api/uploads` 로 이미지 보내기 |
| `src/entities/web-resume/localized-text.ts` | 언어별 문자열 읽기와 바꾸기 |
| `src/entities/web-resume/web-resume.{api,query,server,type,action}.ts` | 웹 이력서 데이터 |
| `src/shared/api/action-result.ts` | Server Action 결과 타입 |
| `src/shared/api/api-envelope.ts` | 응답 봉투, 쪽 정보, ID 스키마 |
| `src/shared/api/api-error.ts` | API 오류 클래스와 공통 코드 |
| `src/shared/api/client-fetch.ts` | 브라우저에서 부르는 fetch 와 hub 조회 |
| `src/shared/api/create-request-init.ts` | 요청 본문과 머리글 만들기 |
| `src/shared/api/hub-cookie.ts` | hub 에 넘길 로그인 쿠키 고르기 |
| `src/shared/api/hub-server-fetch.ts` | 서버에서 부르는 hub fetch |
| `src/shared/api/hub-url.ts` | hub 주소와 쿼리 조립 |
| `src/shared/api/parse-api-response.ts` | 응답 해석과 스키마 검사 |
| `src/shared/api/retry-wait.ts` | hub 가 알려 준 기다릴 시간을 초, 분, 시간으로 읽기 |
| `src/shared/api/run-action.ts` | Server Action 실행 틀 |
| `src/shared/api/run-hub-action.ts` | hub 를 부르는 action 의 연결 |
| `src/shared/api/read-refused-fields.ts` | hub 가 거절한 칸 읽기 |
| `src/shared/lib/create-listeners.ts` | 바뀐 것을 듣는 쪽의 모음 |
| `src/shared/lib/create-sha256.ts` | 파일의 지문(SHA-256) |
| `src/shared/lib/get-local-time-zone.ts` | 기기의 시간대 이름 |
| `src/shared/lib/has-succeeded.ts` | 요청이 됐는지만 알려 주기. 실패는 이미 알림으로 보인 곳에서 쓴다 |
| `src/shared/constants/ai-connection-url.ts` | 콘솔에서 AI 연결을 관리하는 주소. 메일과 메모가 여기로 보낸다 |
| `src/shared/constants/ai-provider.ts` | AI 회사 이름. 모든 사이트가 같은 이름을 쓴다 |
| `src/shared/constants/auth.ts` | 제공자, 역할, 인증 상수 |
| `src/shared/constants/card-link-title.ts` | Markdown 의 인용을 카드로 읽게 하는 링크 제목 |
| `src/shared/constants/condition-bar-label.ts` | 조건 막대의 문구 |
| `src/shared/constants/event-color.ts` | 일정 색 목록과 해석 |
| `src/shared/constants/file-size.ts` | 바이트 단위 상수 |
| `src/shared/constants/http-status.ts` | HTTP 상태 상수 |
| `src/shared/constants/korean-theme-labels.ts` | 한국어만 쓰는 사이트의 테마 단추 문구 |
| `src/shared/constants/{save-bar,leave,page-nav}-text.ts` | 저장 막대, 나가기 확인, 페이지 이동의 세 언어 문구. 사이트의 문구 파일에 다시 적지 않는다 |
| `src/shared/constants/media-query.ts` | 화면 폭과 포인터 질의 |
| `src/shared/constants/prose-class-name.ts` | 본문 글 클래스 |
| `src/shared/constants/remote-image-hosts.ts` | 이미지 허용 호스트 가운데 상수로 두는 것 |
| `src/shared/constants/site-theme.ts` | 테마 설정의 타입과 기본값 |
| `src/shared/constants/site-track.ts` | 머리글과 막대의 칸 폭 |
| `src/shared/constants/site.ts` | 사이트 표 |
| `src/shared/constants/sitemap.ts` | sitemap 주기 |
| `src/shared/constants/touch-target.ts` | 터치 영역 클래스 |
| `src/shared/hooks/use-debounce.ts` | 입력 지연 |
| `src/shared/hooks/use-file-drop.ts` | 파일 끌어 놓기 |
| `src/shared/hooks/use-history-guard.ts` | 뒤로 가기와 앞으로 가기를 막고 묻기 |
| `src/shared/hooks/use-is-hydrated.ts` | hydration 완료 여부 |
| `src/shared/hooks/use-is-mac-platform.ts` | Mac 여부 |
| `src/shared/hooks/use-keyboard-shortcut.ts` | 전역 단축키 |
| `src/shared/hooks/use-save-shortcut.ts` | 폼의 Ctrl/Cmd+S 저장. 확인 창이 떠 있으면 저장하지 않는다 |
| `src/shared/hooks/use-load-more-sentinel.ts` | 화면 끝에서 다음 목록 요청 |
| `src/shared/hooks/use-media-query.ts` | useMediaQuery 와 useIsMobile |
| `src/shared/hooks/use-search-navigation.ts` | 필터 이동과 대기 상태 |
| `src/shared/hooks/use-service-worker.ts` | 서비스 워커 등록 |
| `src/shared/hooks/use-site-pathname.ts` | 공개 경로를 돌려주는 경로 hook |
| `src/shared/hooks/use-stored-value.ts` | 브라우저 저장소 구독 |
| `src/shared/hooks/use-theme-cycle.ts` | 테마 순환 |
| `src/shared/hooks/use-toast-mutation.ts` | 결과를 알리는 mutation |
| `src/shared/hooks/use-secret-mutation.ts` | 비밀번호나 키를 보내고 끝나면 바로 잊는 mutation |
| `src/shared/hooks/use-today.ts` | 오늘 날짜 |
| `src/shared/hooks/use-unsaved-changes-warning.ts` | 저장하지 않은 변경 경고 |
| `src/shared/i18n/client-locale-provider.tsx` | 화면에서 언어를 바꾸는 provider |
| `src/shared/i18n/common-messages.ts` | 공통 문구의 언어별 묶음 |
| `src/shared/i18n/get-request-locale.ts` | 주소에 언어가 없는 사이트의 언어 |
| `src/shared/i18n/locale.ts` | 언어 코드, 이름, Open Graph 표기 |
| `src/shared/i18n/navigation.ts` | next-intl 링크와 이동 |
| `src/shared/i18n/rewrite-locale.ts` | 주소로 정하는 언어 |
| `src/shared/i18n/routing.ts` | 사이트별 언어 경로 설정 |
| `src/shared/i18n/save-locale-cookie.ts` | 고른 언어를 쿠키에 저장 |
| `src/shared/i18n/sharpening-labels.ts` | Sharpening 컴포넌트의 언어별 문구 |
| `src/shared/i18n/use-set-locale.ts` | 화면 언어 변경 |
| `src/shared/i18n/use-switch-locale.ts` | 언어 주소로 이동 |
| `src/shared/i18n/use-theme-labels.ts` | 테마 단추의 문구 |
| `src/shared/lib/commit-focused-input.ts` | 단축키로 저장하기 전에 입력 중인 값을 확정하기 |
| `src/shared/lib/content-permission.ts` | 작성자와 관리자 권한 판정 |
| `src/shared/lib/copy-text.ts` | 클립보드 복사 |
| `src/shared/lib/create-manifest-response.ts` | 앱 설치 정보 응답 |
| `src/shared/lib/date-only.ts` | 날짜만 있는 값의 형식, 검증, 변환 |
| `src/shared/lib/date.ts` | 시각 형식 |
| `src/shared/lib/decode-html-entities.ts` | HTML 문자 참조 풀기 |
| `src/shared/lib/download-blob.ts` | 만든 파일 내려받기 |
| `src/shared/lib/download-in-frame.ts` | 숨긴 iframe 으로 내려받기 |
| `src/shared/lib/escape-markdown.ts` | Markdown 의 글과 주소에서 다른 뜻이 되는 글자 처리 |
| `src/shared/lib/escape-markup.ts` | XML 과 HTML 특수문자 처리 |
| `src/shared/lib/format-file-size.ts` | 파일 크기 표기 |
| `src/shared/lib/format-json.ts` | 사람이 읽을 JSON 으로 쓰기 |
| `src/shared/lib/format-link-host.ts` | 링크 주소 줄여 보이기 |
| `src/shared/lib/format-ordinal.ts` | 두 자리 순번 |
| `src/shared/lib/get-initials.ts` | 이름의 머리글자 |
| `src/shared/lib/hex-color.ts` | hex 색 검증과 정규화 |
| `src/shared/lib/history-gate.ts` | `popstate` 를 라우터보다 먼저 받는 곳. 위의 `instrumentation-client.ts` 가 켠다 |
| `src/shared/lib/idb-to-promise.ts` | IndexedDB 요청 기다리기 |
| `src/shared/lib/image-file.ts` | 이미지 형식 표와 실제 형식 판별 |
| `src/shared/lib/{fit,shrink}-image-file.ts` | 올리기 전에 사진을 검사하고, 너무 크면 브라우저에서 줄이기. 여행과 IIDX 가 쓰고 블로그는 원본을 올린다 |
| `src/shared/lib/image/get-image-source.ts` | 최적화 이미지 속성 만들기 |
| `src/shared/lib/image/is-optimizable-image-src.ts` | 최적화할 수 있는 주소 판정 |
| `src/shared/lib/is-admin-role.ts` | 관리자 역할 판정. 관리 화면의 권한에는 쓰지 않는다 |
| `src/shared/gumyo/hooks/use-console-list.ts` | 관리 화면 목록의 조회. 앞의 행을 남기고, 끝을 넘은 쪽을 옮기고, `ListFooter` 와 `ResourceTable` 에 넘길 값을 준다. 쪽이 있는 새 목록은 이것을 쓴다 |
| `src/shared/lib/is-mac-platform.ts` | Mac 판별 |
| `src/shared/lib/is-record.ts` | 이름이 있는 객체인지 판정 |
| `src/shared/lib/is-plain-left-click.ts` | 수정 키 없는 왼쪽 클릭 판정 |
| `src/shared/lib/is-safe-link-url.ts` | 링크로 열어도 되는 주소인지 검사 |
| `src/shared/lib/keyboard.ts` | 조합 중이 아닌 Enter 판정 |
| `src/shared/lib/login-path.ts` | 돌아올 주소 검사와 로그인 링크 |
| `src/shared/lib/list-empty-cells.ts` | 격자의 마지막 줄에 남는 빈칸 |
| `src/shared/lib/join-words.ts` | 글을 한 줄로 잇기 |
| `src/shared/lib/looks-like-html.ts` | trend 본문이 HTML 인지 마크다운인지 |
| `src/shared/lib/math.ts` | clamp 와 toPercent |
| `src/shared/lib/nav-active.ts` | 현재 메뉴 판정 |
| `src/shared/lib/og/create-og-image-response.ts` | OG 이미지 응답 |
| `src/shared/lib/og/og-fonts.ts` | OG 글꼴 읽기 |
| `src/shared/lib/og/og-image-size.constant.ts` | OG 크기 |
| `src/shared/lib/og/og-theme.constant.ts` | OG 색과 글꼴 이름 |
| `src/shared/lib/pagination.ts` | 쪽 계산과 번호 목록 |
| `src/shared/lib/parse-positive-int.ts` | 주소의 숫자 id 해석 |
| `src/shared/lib/parse-stored-json.ts` | 저장된 JSON 검사 |
| `src/shared/lib/profile-pathname.ts` | 프로필 주소 |
| `src/shared/lib/read-as-data-url.ts` | 파일을 data URL 로 읽기 |
| `src/shared/lib/read-card-quote.ts` | 카드로 쓴 인용에서 주소, 제목, 나머지 읽기 |
| `src/shared/lib/rich-text/*.ts` | Tiptap 문서 규칙과 추출 |
| `src/shared/lib/search-params.ts` | 주소 쿼리 읽기와 바꾸기 |
| `src/shared/lib/seo/create-llms-txt-response.ts` | llms.txt 응답 |
| `src/shared/lib/seo/create-page-metadata.ts` | 페이지 메타데이터 |
| `src/shared/lib/seo/create-robots-response.ts` | robots.txt 응답 |
| `src/shared/lib/seo/create-root-metadata.ts` | 루트 메타데이터 |
| `src/shared/lib/seo/create-sitemap-entries.ts` | sitemap 항목 |
| `src/shared/lib/seo/json-ld-nodes.ts` | JSON-LD 공통 노드 |
| `src/shared/lib/seo/localized-url.ts` | 절대 주소, 언어별 주소와 hreflang |
| `src/shared/lib/seo/root-viewport.constant.ts` | 휴대폰 주소창의 색. 늘 어둡게 시작하는 iidx-rank 와 rbms 는 `DARK_ROOT_VIEWPORT` 를 쓴다 |
| `src/shared/lib/seo/serialize-json-ld.ts` | JSON-LD 직렬화 |
| `src/shared/lib/sidebar-state-cookie.ts` | 사이드바 상태 쿠키 |
| `src/shared/lib/source-label.ts` | trend 소스의 이름과 배지 |
| `src/shared/lib/unwrap-escaped-html.ts` | 두 번 이스케이프된 HTML 풀기 |
| `src/shared/lib/to-hex.ts` | 바이트를 16진수로 적기 |
| `src/shared/lib/truncate-text.ts` | 글자 수로 자르기 |
| `src/shared/lib/write-browser-cookie.ts` | 브라우저 쿠키 쓰기 |
| `src/shared/lib/write-card-quote.ts` | 카드를 Markdown 의 인용으로 쓰기. `read-card-quote.ts` 가 다시 읽는다 |
| `src/shared/messages/common/{ko,ja,en}.json` | 뜻이 같은 공통 문구 |
| `src/shared/providers/site-providers.client.tsx` | 테마, 조회, 툴팁, 알림, 단축키 |
| `src/shared/providers/theme-hotkey.client.tsx` | 테마 단축키 d |
| `src/shared/proxy/locale-step.ts` | 쿠키로 정하는 언어 |
| `src/shared/proxy/security-headers.ts` | 보안 헤더 공통 묶음 |
| `src/shared/proxy/session-step.ts` | 세션 쿠키가 없을 때의 이동 |
| `src/shared/proxy/site-proxy-config.ts` | 사이트별 proxy 설정과 CSP |
| `src/shared/query/optimistic-mutation.ts` | 낙관적 갱신과 되돌리기 |
| `src/shared/query/query-client.ts` | QueryClient 기본값 |
| `src/shared/query/query-key.ts` | 공통 조회 키(세션과 레이어 바로 아래의 공통 데이터) |
| `src/shared/query/query-provider.tsx` | QueryClientProvider |
| `src/shared/query/use-request-errors.ts` | 화면에서 실패한 조회와 변경을 모두 듣기 |
| `src/shared/server/check-server-actions-key.ts` | 받은 Server Action 키가 이미지를 만든 키인지 확인 |
| `src/shared/server/create-env.ts` | 환경변수 읽기와 검사 |
| `src/shared/server/get-nonce.ts` | CSP 의 nonce 읽기 |
| `src/shared/server/log-request-error.ts` | 서버 오류가 난 호스트와 경로를 JSON 한 줄로 기록 |
| `src/shared/server/read-json-body.ts` | 크기를 제한한 JSON 본문 읽기 |
| `src/shared/server/revalidate-site-path.ts` | 내부 경로로 바꿔 재검증 |
| `src/shared/server/route-handler.ts` | route 의 오류를 응답으로 바꾸기 |
| `src/shared/server/telemetry.ts` | 서버의 요청, hub 호출, 오류를 관측 서버로 보내기. [관측](../telemetry.md) |
| `src/shared/server/site-origin.ts` | 환경변수로 덮어쓴 사이트 주소, Host 로 사이트 찾기 |
| `src/shared/styles/base.css` | 테마, reset, layout, components, 모바일 입력 |
| `src/shared/styles/fonts.css` | 본문 글꼴 |
| `src/shared/styles/mobile-input.css` | 좁은 화면의 입력창 글자 크기 |
| `src/shared/styles/prose.css` | 본문 글 스타일 |
| `src/shared/styles/shell.css` | 머리글을 뺀 화면 높이 |
| `src/shared/ui/bar-cell-class.constant.ts` | 막대 칸의 선, 상태, 스크롤 클래스 |
| `src/shared/ui/cell-focus.ts` | 키보드 초점 판별과 잘린 칸 보이기 |
| `src/shared/ui/fonts.ts` | 고정폭 글꼴 불러오기 |
| `src/shared/ui/find-near-control.ts` | 사라지는 줄의 버튼에서 가까운 버튼으로 초점 넘기기 |
| `src/shared/ui/format-count.ts` | 수의 천 단위 구분 |
| `src/shared/ui/hex-color-input.tsx` | hex 색 입력칸 |
| `src/shared/ui/join-ids.ts` | `aria-describedby` 에 넣을 id 묶기 |
| `src/shared/ui/get-form-control-props.ts` | 입력 칸을 이름표, 도움말, 오류와 잇는 속성 |
| `src/shared/ui/link-component.type.ts` | `linkComponent` 속성의 타입 |
| `src/shared/ui/list-near-controls.ts` | 같은 목록에서 가까운 버튼 찾기 |
| `src/shared/ui/list-row-height.constant.ts` | 목록 행의 높이 |
| `src/shared/ui/list-row-link.constant.ts` | 행 전체를 덮는 링크의 클래스 |
| `src/shared/ui/not-found-notice.tsx` | 404 화면의 안내 |
| `src/shared/ui/page-nav-item.client.tsx` | 쪽 이동 막대의 칸. 링크가 없어질 때 초점을 넘긴다 |
| `src/shared/ui/prevent-composing-enter.ts` | 한글을 조합하는 중의 Enter 가 폼을 제출하지 않게 막기 |
| `src/shared/ui/request-leave.ts` | 링크 없이 화면을 떠나는 동작 전에 저장하지 않은 입력을 묻기 |
| `src/shared/ui/submenu.constant.ts` | 하위 메뉴의 클래스와 자리 |
| `src/shared/ui/theme-mode.constant.ts` | 테마 세 단계의 순서 |
| `src/shared/ui/use-focus-handoff.ts` | 사라지는 요소의 초점 넘기기 |

### 고르는 기준

이름만으로 드러나지 않는 점과 고르는 기준이다.

- `site-providers.client.tsx` 는 테마, 조회, 툴팁, 알림, 단축키를 속성으로 켜고 끈다. 테마 저장 키와 기본값은 필수 속성이다. iidx-rank 는 `iidx-rank-theme` 와 dark, rbms 는 `rbms-theme` 와 dark, 나머지는 `theme` 와 system 이다. resume 과 scan-cropper 는 테마를 켜지 않는다.
- `page-nav.tsx` 는 Sharpening 의 `Pagination` 과 `PaginationLink` 로 만들고 문구와 링크 컴포넌트를 속성으로 받는다. Sharpening 의 `Paginator` 는 링크 컴포넌트와 왼쪽 칸을 받지 않는다. 전체 쪽 수가 0 이면 번호를 그리지 않는다. blog 처럼 `leading` 을 넘긴 곳은 그 칸만 남는다.
- 주소가 바뀌면 `bar-link.tsx` 와 `bar-link-group.tsx`, 상태만 바뀌면 `segmented-control.tsx`, 드롭다운 안에서는 `radio-menu-group.tsx` 를 쓴다. 거르기와 정렬은 채운 모양, 화면을 바꾸는 탭은 아래 선 모양이고 `bar-link-group.tsx` 의 `variant` 로 고른다.
- 선택 상자는 항목이 글자뿐이면 `option-select.tsx`(운영체제 목록), 색이 있으면 `swatch-select.tsx`, 검색이 필요하면 `option-combobox.tsx` 를 쓴다.
- 목록의 행은 넷이다. 글과 기사는 `ledger-row.tsx`, 홈과 옆 칸의 짧은 목록은 `list-row.tsx`, 사람은 `user-row.tsx`, 표는 `row-table.tsx` 를 쓴다. 틀은 `row-list.tsx` 가 맡는다.
- 막대 안의 버튼은 글자가 있으면 `bar-button.tsx`, 그림뿐이면 `bar-icon-button.tsx` 다. 폼, 대화상자, 댓글 안의 버튼은 Sharpening `Button` 28px 다.
- 저장은 `save-bar.tsx`, 글쓰기의 등록과 취소는 `bottom-bar.tsx` 에 `bar-button.tsx` 를 놓는다. 저장하지 않고 떠나는 것은 `unsaved-changes-guard.tsx` 가 묻는다.
- `timestamp.tsx` 는 한국 시각만 쓴다. 방문자의 시간대를 쓰는 storage 의 시각은 `src/features/storage` 에 둔다.
- `fact-list.tsx` 는 값에 배지나 버튼이 들어가거나, 두 열이거나, 긴 값을 줄바꿈해야 하는 곳에 쓴다. 한 열이고 값이 잘려도 되는 문자열이면 Sharpening 의 `LogInfoList` 를 바로 쓴다.
- `confirm-dialog.tsx` 의 확인 버튼은 기본이 위험 모양이다. 지우는 일이 아니면 `isDestructive` 로 끈다.
- 요청을 보내는 대화상자는 `submit-dialog.tsx` 와 `dialog-form.tsx` 로 만든다. 이름 입력, 폴더 고르기, CalDAV 프로필이 쓴다. 확인만 묻는 창은 `confirm-dialog.tsx` 다.
- `filter-bar.tsx` 와 `site-header.tsx` 의 스크롤 영역은 `bar-strip.tsx` 다. 넘치면 켜진 칸과 키보드로 간 칸이 보이게 옮긴다.
- `section.tsx` 는 설정 화면의 구획도 맡는다. 제목 옆의 배지는 `meta`, 머리 줄의 버튼은 `end`, 맺음 줄은 `foot`, 본문의 여백과 격자는 `contentClassName` 으로 넘긴다.
- `option-combobox.tsx` 는 새로 만들기, 선택 상한, 아래 줄을 선택 속성으로 받는다.
- `folder-picker.tsx` 는 폴더 목록과 고른 뒤의 동작을 속성으로 받고 조회는 `widgets` 가 맡는다.
- `account-menu.tsx` 는 여는 칸까지 그린다. 로그아웃 동작을 속성으로, 사이트별 항목을 자식으로 받는다. 테마와 언어는 넣지 않는다.
- `post-flags.tsx` 는 props 만 받는 화면 조각이고 `post-admin-menu.client.tsx` 는 그것에 데이터를 연결한다.
- `route-handler.ts` 는 오류 코드별 문구를 사이트에서 받는다. 상태 코드는 던진 오류의 값을 쓴다.
- `run-action.ts` 는 직렬화할 수 있는 객체를, `route-handler.ts` 는 `Response` 를 돌려준다. 봉투를 만드는 함수는 `api-envelope.ts` 에 하나만 둔다.
- `date.ts` 는 시각, `date-only.ts` 는 날짜만 있는 값을 다룬다. `formatDate` 라는 이름은 쓰지 않는다.
- `localized-url.ts` 는 언어가 하나인 사이트에서 hreflang 을 내지 않는다. resume 의 `/jp` 주소를 유지할 수 있게 경로 규칙을 인자로 받는다.
- `src/shared/lib/rich-text/` 의 파일은 `rich-text.constant.ts`, `rich-text-document.ts`, `rich-text-policy.ts`, `parse-rich-text-document.ts` 넷이다.
- 자르는 함수는 `truncate-text.ts` 하나다. 검색 설명문은 말줄임표를 인자로 넘긴다.
- 공통 조각이 링크 컴포넌트를 받는 `linkComponent` 속성의 타입은 `ElementType` 이 아니라 `link-component.type.ts` 의 `LinkComponentType` 이다. `ElementType` 은 three 의 타입과 부딪힌다.
- `routing.ts` 의 `createLocaleRouting` 은 `locales` 와 `localePrefix` 를 받는다. 언어나 접두사 규칙이 다른 사이트는 `navigation.ts` 의 `createSiteNavigation` 으로 링크와 이동을 따로 만든다. mail 이 `src/shared/mail/i18n/navigation.ts` 에서 쓴다.
- `webResumeInputSchema` 는 저장할 때만 쓴다.
- `prose.css` 는 `@layer components` 안에 둔다. 레이어 밖에 두면 마크다운 요소의 Tailwind 클래스를 덮는다.
- 클래스를 합치는 함수는 Sharpening 의 `@sharpening/core/lib/cn` 만 쓴다. 사이트마다 따로 만들지 않는다.
- 비슷한 조각이라도 데이터를 읽는 방법이나 뜻이 다르면 합치지 않는다. iidx-rank 의 `profile-lamp-summary` 와 `bar-count-list` 는 배치가 다르고, 두 사이트가 저장하는 일정 색의 값도 다르다.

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
- `/api/health` 는 앱이 답한다. API 를 모두 hub 로 넘기는 사이트의 Host 로 온 것만 hub 로 간다. 컨테이너의 상태 확인은 등록되지 않은 Host 로 부르므로 늘 앱이 답한다.
- `site-proxy-config.ts` 의 `hubApiPrefix` 는 사이트의 `/api/*` 를 모두 hub 의 그 경로로 넘긴다. 로그인과 상태 확인도 들어간다. 로컬 개발에서 쓰는 길이고, 운영에서는 nginx 가 앱보다 먼저 넘긴다. 예시는 `deploy/nginx/hub-api.example.conf` 다. 켠 사이트는 iidx-rank, rbms, trip 이다. nginx 의 `server` 블록은 그 사이트의 `/api` 가 앱에 하나도 남지 않았을 때 켠다. 블록은 `/api/` 를 모두 넘기므로 남은 주소가 404 가 된다. luck 은 켜지 않는다. 앱의 `/api/lotto` 와 `/api/episodes` 가 hub 의 답을 공개 API 의 모양으로 바꾼다. `/api` 밖에서 hub 가 답하는 주소는 `hubFilePattern` 에 적는다. 접두사 아래에 같은 경로로 넘긴다. rbms 의 `/tables/<이름>/header.json` 과 `data.json` 이 쓴다. `isHubAuthForwarded` 는 hub 로그인을 쓰는 사이트의 것이라 함께 켜지 않는다.
- 두 길은 두 곳이 다르다. nginx 는 경로의 `%2F` 를 `/` 로 풀고 `//` 를 하나로 합쳐 넘기지만 proxy 는 그대로 넘긴다. `/api/` 뒤의 값에 빗금이 든 id 를 쓰지 않는다. 끝 슬래시는 proxy 가 떼고 308 로 보내고 nginx 는 떼지 않는다. trip 의 공개 API 만 nginx 에도 같은 이동을 적는다. 쓰고 있는 프로그램이 있어서다.
- 없어진 화면과 API 주소는 `site-proxy-config.ts` 의 `movedPaths` 에 새 화면과 함께 적는다. 쿼리는 넘기지 않는다. 로그인 제공자가 붙인 코드가 새 화면의 주소에 남지 않게 한다. nginx 가 hub 로 넘기는 `/api/` 아래의 것은 nginx 에도 적는다.
- nginx 의 `location ^~ /api/` 는 `proxy_pass` 에 경로를 적어 앞부분을 바꾼다. `rewrite` 의 정규식은 줄바꿈이 든 주소에 맞지 않아 바꾸지 않은 주소가 hub 로 간다. 정규식 `location` 에서는 `$uri` 를 넘기지 않고 이름을 붙인 묶음으로 주소를 다시 만든다. 정규식의 `$` 는 끝의 줄바꿈을 허용한다.
- blog, calendar, gumyo, mail, memo, resume, storage, trender 는 `/api/auth/*` 를 hub 로 넘긴다. iidx-rank, rbms, trip 은 `/api/*` 가 모두 hub 로 가므로 여기에 들지 않는다.
- hub 로 넘기는 `/api/auth/*` 가운데 `admin` 은 사용자 관리 화면이 있는 gumyo 만 넘긴다(`hasHubUserAdmin`). `list-sessions` 는 쓰는 화면이 없어 어디에서도 넘기지 않는다. 나머지는 404 다. 관리 화면의 세션 목록은 `/api/admin/sessions` 를 쓴다.
- `/api` 와 `/og` 로 시작하는 주소는 모든 사이트에서 언어와 로그인 처리를 하지 않는다. 그 아래에 화면을 두지 않는다.
- 주소와 쿼리는 요청 머리글 `x-request-path` 에 싣는다. 방문자가 보낸 같은 이름의 값은 덮어쓴다.
- blog 는 `.md` 로 끝나는 주소를 마크다운 원문 라우트로 잇는다.
- hub 로 넘기는 일과 `.md` 연결은 모두 `proxy.ts` 에서 처리한다. `next.config` 의 rewrites 는 proxy 뒤에 실행돼 원래 주소와 맞지 않는다.
- 보안 헤더는 proxy 에서 붙인다. `next.config` 의 headers 는 proxy 보다 먼저 실행되고 사이트를 구분하지 않는다. 이동 응답에도 붙인다. 공통 묶음은 `security-headers.ts`, 사이트별 CSP 와 `sw.js` 의 캐시 헤더는 `site-proxy-config.ts` 에 둔다.
- HSTS 는 운영에서 모든 사이트에 켠다. `gumyo.net` 에서는 `includeSubDomains` 를 뺐다(`hasSubdomainsOutsideApp`). 모든 하위 도메인이 HTTPS 인지 확인한 뒤에 켠다.
- proxy 의 로그인 확인은 화면 이동을 위한 것이다. 권한은 화면, route, action 의 서버 코드에서 반드시 확인한다. hub 사이트에서는 쿠키가 있다는 이유만으로 로그인 화면에서 다른 곳으로 보내지 않는다.
- 화면 코드는 `use-site-pathname.ts` 를 쓴다. `usePathname` 은 정적 화면의 서버에서 내부 경로를 준다. next-intl 의 `usePathname` 도 언어만 떼므로 `navigation.ts` 에서 같은 처리를 거친다.
- `use-site-pathname.ts` 는 사이트 경로와 함께 주소에서 숨기는 기본 언어도 뗀다. 정적 화면의 서버 경로는 `/sites/scan-cropper/en/...` 이고 브라우저의 주소에는 `/en` 이 없다. 사이트 경로만 떼면 hydration 오류가 난다.
- 서버 코드는 `revalidate-site-path.ts` 를 쓴다. 언어 경로가 있는 사이트는 `/sites/trip/[locale]/(shell)/...` 같은 경로 형식과 `page` 를 넘겨 모든 언어를 함께 갱신한다. 괄호로 묶은 폴더 이름도 적는다. 빠뜨리면 오류 없이 갱신되지 않는다.
- `next/navigation` 의 `usePathname` 과 `next/cache` 의 `revalidatePath` 를 위 두 파일 밖에서 가져오면 ESLint 오류로 막는다.
- 없는 주소는 사이트의 `[...rest]/page.tsx` 가 `notFound()` 를 부르고 그 사이트의 `not-found.tsx` 가 그린다. 언어 경로가 있으면 `[locale]/[...rest]` 다. `[...rest]` 는 첫 화면을 받지 않으므로 첫 화면이 없는 gumyo 는 `page.tsx` 에서도 `notFound()` 를 부른다.
- CSP 에 nonce 를 쓰는 사이트(`hasNonce`: gumyo, memo, trender)에는 미리 만든 화면을 보내지 않는다. nonce 는 요청마다 다르고 빌드 때 만든 HTML 에는 넣을 수 없어 스크립트가 모두 막힌다. 인코딩이 깨진 주소, `/sites/*`, 닫아 둔 `/api/auth` 의 주소는 다른 사이트에서는 전역 404 이고, 이 세 사이트에서는 proxy 가 요청 머리글과 함께 자기 `[...rest]` 로 보낸다. `/` 에 `page.tsx` 가 없으면 전역 404 가 나온다. `check-sites.ts` 가 404 의 스크립트마다 nonce 가 있는지 본다.
- `notFound()` 로 나온 404 는 상태와 제목만 서버에서 오고 본문은 브라우저가 그린다. Next 의 동작이다. 브라우저가 그릴 때는 `not-found.tsx` 의 제목을 쓰지 않으므로 `[...rest]/page.tsx` 가 같은 메타데이터를 다시 내보낸다.
- root layout 이 부른 `notFound()` 는 사이트의 `not-found.tsx` 까지 오지 않고 `src/app/not-found.tsx` 가 그린다. 언어 처리를 건너뛰는 점이 있는 주소와 resume 의 모르는 언어가 여기에 든다. root layout 의 `generateMetadata` 에서는 `notFound()` 를 부르지 않는다. 부르면 이 404 의 제목이 빈다. 제목은 `check-sites.ts` 가 검사한다.
- 개발 서버의 404 에서는 콘솔에 script 태그 오류가 나온다. 운영 빌드에서는 나오지 않는다.
- `global-not-found.tsx` 는 `next.config` 의 `experimental.globalNotFound` 가 필요하다. `src/app` 바로 아래의 세 파일에는 특정 사이트의 이름, 문구, 테마를 넣지 않는다.
- 기본 언어를 주소에서 숨기는 사이트는 서버 주소와 여는 주소가 다르면 이동이 반복된 적이 있다. 브라우저 언어와 쿠키의 경우마다 `docs/utils/site-check/check-sites.ts` 가 검사한다.

## 메타데이터 파일과 정적 파일

- `src/app/sites` 아래에 `opengraph-image`, `twitter-image`, `icon`, `apple-icon`, `manifest`, `robots` 파일을 두지 않는다. Next 가 만든 주소에 내부 경로가 들어가거나 인식되지 않는다. `check:imports` 와 함께 검사한다.
- 공유 그림은 사이트의 `og/` 아래에 route handler 로 만들고 메타데이터에는 공개 주소를 적는다.
- robots 는 `robots.txt/route.ts`, mail 과 scan-cropper 의 manifest 는 `manifest.webmanifest/route.ts`, llms 는 `llms.txt/route.ts` 로 만든다. sitemap 은 사이트 폴더의 `sitemap.ts` 다.
- favicon 은 `public/sites/<사이트>/favicon.ico` 에 둔다. iidx-rank 와 scan-cropper 는 같은 폴더의 `icon.svg` 를 메타데이터에 적는다. rbms 는 `icon.png` 와 `apple-icon.png` 도 적는다.
- 사이트의 정적 파일은 모두 `public/sites/<사이트>` 에 둔다. 공개 주소는 proxy 가 이어 준다. 예: scan-cropper 의 `/icons` 는 `public/sites/scan-cropper/icons` 다.
- calendar 의 공유 그림은 사이트 이름과 설명을 `og-frame.tsx` 에 그린 한 장이다. 라우트는 `src/app/sites/calendar/og/route.tsx` 다.
- scan-cropper 의 서비스 워커는 자기 라우트의 코드와 동적으로 불러오는 HEIC, TIFF 해석 코드만 미리 저장한다. 목록은 `bun run build` 의 끝에 `scripts/scan-cropper/build-pwa.ts` 가 만든다. 만드는 방법은 [scan-cropper 문서](../sites/scan-cropper.md)에 있다. 캐시 버전은 전체 빌드 번호가 아니라 저장 목록과 파일 내용의 해시로 만든다. `/sw.js`, `/sw-assets.json`, `/manifest.webmanifest` 의 주소를 바꾸지 않는다. 이미 설치한 앱이 부른다.

## 언어와 문구

- 공통 코드의 언어 코드는 `ko`, `ja`, `en` 이다.
- storage 는 쿠키 `storage-locale` 의 `jp` 를 읽으면 `ja` 로 바꾼다. resume 은 주소 `/jp` 와 hub 에 저장된 데이터의 `jp` 를 유지하고 화면에 넣을 때만 `ja` 로 바꾼다.
- 문구는 사이트별 파일로 나누고 최상위 모양을 유지한다. iidx-rank 와 trip 은 `common`, `auth`, `profile` 같은 최상위 이름이 겹치므로 얕게 병합하지 않는다. 사이트 이름을 한 겹 더 씌우지도 않는다. 이름 없이 부르는 번역 함수가 많고, trip 은 전체 키를 문자열로 넘긴다.
- 뜻이 같은 문구만 `src/shared/messages/common` 에 두고 `ui` 이름 아래에 넣는다.
- 로그인 오류 문구는 사이트 문구에 남기고 키 접두사 `auth.errors.` 를 유지한다. 공통 `auth-error.ts` 는 오류를 키로 바꾸는 일만 한다.
- 공통 컴포넌트는 번역 함수를 부르지 않고 문구를 속성으로 받는다. 한국어만 쓰는 사이트끼리 함께 쓰는 `features` 와 `entities` 는 문구를 그 폴더에 한국어로 둔다. calendar 와 gumyo 의 일정, blog 와 trender 의 마크다운이 여기에 든다. `src/shared/ui` 에는 이 예외가 없다.
- next-intl 의 요청 설정은 앱에 하나다. proxy 가 사이트 이름을 요청 머리글 `x-site` 에 넣고 `src/app/i18n/request.ts` 가 그 값으로 문구와 시간대를 고른다. 머리글 이름은 `src/shared/constants/site.ts` 의 `SITE_REQUEST_HEADER` 하나를 함께 쓴다. 언어도 proxy 가 `x-locale`(`src/shared/i18n/locale.ts` 의 `LOCALE_REQUEST_HEADER`)에 넣는다. 언어를 proxy 에서 정하는 사이트가 모두 같은 이름을 쓴다. 이 설정으로 문구를 고르는 사이트는 iidx-rank, mail, portfolio, rbms, trip 이다. mail 에는 한국어와 영어, portfolio 에는 한국어와 일본어만 있다. 브라우저가 보낸 같은 이름의 머리글은 proxy 가 덮어쓰거나 지운다. 시간대는 iidx-rank 가 Asia/Tokyo, mail, portfolio, rbms 가 Asia/Seoul, trip 이 UTC 다.
- 요청 머리글을 읽으면 그 화면은 정적으로 만들어지지 않는다. `next/root-params` 는 Route Handler 와 Server Action 에서 쓸 수 없다.
- 전역 문구 타입은 iidx-rank, mail, memo, portfolio, rbms, scan-cropper, storage, trip 을 모두 받는다.

## CSS, 글꼴, 아이콘

- `base.css` 는 Sharpening 의 theme, reset, layout, components 와 `prose.css`, `mobile-input.css` 를 묶는다. 사이트의 `globals.css` 가 이것을 가져온다. CSS 의 `@import` 와 `@source` 는 alias 를 모르므로 상대 경로로 적는다.
- 사이트에만 있는 규칙은 그 사이트의 `globals.css` 에 둔다. iidx-rank 의 스크롤바 숨김과 trip 의 dark 변형처럼 전역에 걸리는 규칙도 같다. trip 의 인쇄 CSS 는 인쇄 라우트에서만 가져온다.
- trip 은 reset 을 쓰지 않으므로 `base.css` 대신 필요한 파일을 따로 가져온다. resume 은 `@sharpening/core/theme` 과 `@sharpening/css/components` 를 가져오고 reset 은 가져오지 않는다.
- 사이트의 `globals.css` 는 Tailwind 의 자동 탐색을 끄고(`source(none)`) 공통 레이어와 자기 사이트 폴더만 `@source` 로 읽는다. 뺄 사이트는 `@source not` 에 하나씩 적는다. 공통 파일 하나에 모든 사이트를 빼 두고 자기 폴더를 다시 넣는 방법은 `@source not` 이 이겨서 되지 않는다. `@source` 의 경로와 목록이 맞는지, 사이트의 CSS 와 공통 CSS 가 다른 사이트의 CSS 를 `@import` 하지 않는지는 `tests/app/site-files.test.ts` 가 검사한다.
- `global-fallback.css` 는 `base.css` 를 쓰지 않고 토큰과 필요한 색만 가져온다. Next 가 `global-error.tsx` 의 CSS 를 모든 화면에서 미리 받으므로 작게 둔다. 미리 받기만 하고 적용하지는 않는다. 브라우저 콘솔에 쓰지 않은 preload 경고가 하나 남는다.
- 본문 글꼴은 Pretendard, 고정폭 글꼴은 JetBrains Mono 다. Sharpening 토큰은 글꼴 이름만 정하고 파일을 불러오지 않는다. resume 을 뺀 모든 사이트가 `fonts.css` 와 `fonts.ts` 로 싣는다.
- resume 은 인쇄 배치 때문에 Noto Sans KR 을 쓴다. 빌드할 때 글꼴을 내려받으므로 외부 접속이 막힌 곳에서는 빌드가 실패한다.
- 아이콘은 `lucide-react` 만 쓴다. 상표 그림처럼 없는 것만 직접 그린다.

## Sharpening 대조

- `src/shared/ui` 와 `src/features` 에 새 컴포넌트를 만들면 가장 가까운 Sharpening 컴포넌트, 안에서 쓰는 것, 쓰지 못하는 속성을 [대조표](./sharpening-table.md)에 한 줄 적는다. 이유를 적을 수 없으면 Sharpening 의 것을 쓴다.
- 컴포넌트의 함정과 언어별 문구를 넘기는 방법은 [Sharpening 문서](../sharpening-components.md)에 있다.

## 캐시

그리기와 캐시를 비우는 방법은 [Next.js 문서](../nextjs.md)에 있다. 여기에는 저장하는 곳과 이유만 적는다.

- 조회 결과와 화면의 캐시는 메모리에만 둔다. 상한은 50MB 이고 넘으면 오래된 것부터 버린다. `deploy/container/cache-handler.mjs` 가 Next 의 파일 캐시에서 디스크 쓰기를 끈다. Next 는 비운 태그를 메모리에만 적으므로 디스크에 두면 다시 시작한 뒤 비운 값이 되살아난다.
- 빌드 때 만든 화면은 다시 시작하면 빌드 때의 값으로 돌아간다. 디스크 쓰기를 꺼도 Next 가 이미지에 든 빌드 결과를 읽기 때문이다. 태그를 비워 새로 만든 화면도 같고, 재검증 주기가 없으면 다음에 태그를 비울 때까지 그대로다. 메모리가 모자라 저절로 다시 떠도 오류 없이 일어난다. 그래서 태그나 `revalidateSitePath` 로 갱신하는 데이터를 읽는 화면은 `connection()` 을 먼저 기다려 요청 때 그린다. 고친 뒤에는 빌드 출력에서 정적 화면(`○`, `●`)의 목록을 본다.
- `unstable_cache` 에는 만료 시간이 없다. 오래 비어 있던 목록이 첫 방문자에게 이전 값을 줄 수 있다. 만료가 필요한 함수는 결과에 시각을 넣어 검사하거나 재검증 주기를 줄인다.
- 관리 화면에서 블로그 글, 로그, 설정을 고치면 blog 가 쓰는 태그를 비운다. 같은 앱이므로 `src/entities` 의 같은 action 을 쓴다.
- hub 를 부르는 공개 조회의 재검증 주기는 `hub-server-fetch.ts` 의 인자로 받고 기본값을 하나만 둔다.

## 서버 코드의 경계

- 공통 fetch 는 `server-only` 파일이다. `'use server'` 파일에서 경로나 요청 설정을 인자로 받는 함수를 내보내지 않는다.
- Next 앱이 하나면 Server Action 도 한 묶음이다. 모든 action 은 `run-action.ts` 를 거쳐 세션, 권한, 입력을 스스로 확인한다.
- route 는 `route-handler.ts` 를 거친다. 로그인한 사람의 자료를 바꾸는 route 는 이 앱에 없고, 그런 요청의 출처와 권한은 hub 가 확인한다.
- hub 와 외부 응답은 모두 Zod 로 검사한 뒤 쓴다.
- 외부에서 온 본문 HTML 은 정화한 결과만 화면에 넣는다. 변환은 `src/features/markdown/render-html.ts` 한 곳에서 한다.
- 비밀 값이 필요한 기능은 값이 없으면 동작하지 않고 거절한다.

## 환경변수

이름, 쓰임, 비웠을 때의 동작은 [환경변수 문서](../environment.md)에 있다. 여기에는 그 문서에 없는 이유만 적는다.

- `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` 가 이미지마다 바뀌면 열어 둔 화면의 저장 요청이 배포 뒤에 실패한다. BuildKit 은 secret 의 값이 바뀌어도 캐시를 다시 써서, `SERVER_ACTIONS_FINGERPRINT` 를 함께 넘기지 않으면 이전 키로 만든 이미지가 나온다.
- 이미지의 지문은 `docker inspect` 의 `Env` 에서 본다. 키를 바꾸면 이전 키를 되돌릴 이미지가 남아 있는 동안 보관한다. 이전 이미지로 되돌릴 때 이전 키도 함께 넣는다.
- 스키마는 사이트마다 두고 그 사이트의 코드가 처음 쓸 때 검사한다. 한 사이트의 누락이 전체를 막지 않게 한다.

## DB

이 앱에는 DB 가 없다. iidx-rank, luck, rbms, trender, trip 의 표는 hub 가 가지고, 구조 변경은 hub 의 마이그레이션이 한다.

## 빌드와 컨테이너

- 결과물은 `output: 'standalone'` 이다. sharp 의 네이티브 파일은 저절로 들어간다. `process.cwd()` 로 읽는 OG 글꼴과 `vendor/keyboard-studio` 는 `next.config.ts` 의 `outputFileTracingIncludes` 에 경로를 적어야 들어간다. 그런 파일을 더하면 함께 적는다. 격리 설치의 심볼릭 링크 때문에 글꼴이 빠진 적이 있다.
- 빌드는 hub 를 부르지 않는다. 데이터를 읽는 화면은 `connection()` 을 먼저 기다리고 조회 결과만 저장한다. `connection()` 없이 `fetch` 하면 빌드 때 화면이 만들어져 hub 가 꺼져 있을 때 빌드가 실패한다. 저장된 결과가 없을 때 hub 가 꺼져 있으면 그 화면은 500 이다.
- 화면에 `generateStaticParams` 를 두면 빌드 때 만들지 않은 값의 응답도 저장된다. 404 도 주소마다 저장돼 다른 캐시를 밀어내므로 값이 정해져 있으면 `dynamicParams = false` 를 함께 둔다. scan-cropper 의 layout 이 그렇다.
- 볼륨에는 최적화한 그림(`.next/cache/images`)만 두고 배포할 때 비우지 않는다. 상한은 512MB 다. `.next/cache` 전체를 볼륨에 두지 않는다. 이유는 아래 "컨테이너" 에 있다.
- 그림 캐시의 키에는 배포 값이 없다. 같은 주소의 그림은 배포하거나 되돌린 뒤에도 만료(4시간)까지 이전 것이 나가고, 그 응답을 받은 브라우저도 4시간 저장한다. 로컬 그림은 import 하고, 문자열 경로를 쓰면 바꿀 때 파일 이름도 바꾼다.
- 시간대는 `TZ=UTC` 로 고정한다. 이미지는 서버와 같은 CPU 종류로 만든다.
- 번들러는 Turbopack 하나다. `next build` 를 그대로 쓰고 `--webpack` 과 `turbopack.rules` 는 쓰지 않는다. 이유는 아래 "번들러" 에 있다.
- `images` 와 `htmlLimitedBots` 는 모든 사이트에 함께 걸린다. 이미지 허용 주소는 호스트를 하나씩 적고 `**` 를 쓰지 않는다. hub 의 공개 파일의 호스트는 `remote-image-hosts.ts` 의 `PUBLIC_FILE_HOSTS` 이고, trip 의 호스트는 `next.config.ts` 가 빌드할 때 `TRIP_R2_PUBLIC_BASE_URL` 에서 읽는다. 최적화한 그림의 보관 시간은 Next 의 기본값 4시간이다. 길게 두면 trip 에서 지운 그림이 그만큼 남는다.
- `experimental.proxyClientMaxBodySize` 는 설정하지 않는다. proxy 를 거친 본문은 기본 10MB 까지만 전달되고 나머지는 오류 없이 잘린다. 10MB 를 넘는 본문은 KiCad 변환에만 있는데 서버에 설치하지 않는다.

### 컨테이너

측정값과 방법은 [점검 기록](../../quality-assurance/2026-12-25-container.md)에 있다.

| 항목 | 정한 것 | 이유 |
| --- | --- | --- |
| 이미지 | `node:26.15.1-trixie-slim`. 코드는 root 소유, 실행은 권한 없는 `node` 사용자 | 읽기 전용 파일 시스템에서도 동작한다. 쓰는 곳은 그림 캐시와 `/tmp` 뿐이다 |
| 바탕 이미지의 버전 | 태그 뒤에 다이제스트를 붙인다. `Dockerfile` 의 세 곳과 `deploy.yml` 의 두 곳(Bun, cosign)이고, 버전을 올릴 때 함께 바꾼다. cosign 은 서버의 버전에 맞춘다 | 키를 다루는 이미지다. 태그만 적으면 내용이 바뀌어도 그대로 받는다 |
| 데이터 캐시 | 메모리에만 | 기본값으로 두면 비운 값이 다시 시작한 뒤에 돌아오고 디스크 사용량에 상한이 없다 |
| 그림 캐시 | 볼륨, 512MB | 다시 시작해도 다시 줄이지 않는다. 넘으면 오래된 것부터 지운다 |
| Server Action 키 | 만들 때 BuildKit secret, 실행할 때 환경변수. `scripts/strip-build-key.ts` 가 결과물에서 지운다 | Next 는 만들 때의 키를 결과물에 적는다. action 의 id 도 키에서 나오므로 만들 때 빼면 배포마다 id 가 바뀐다 |
| 최적화할 그림의 크기 | 1,250만 픽셀까지. 넘으면 줄이지 않고 원본을 보낸다 | 기본값(약 2억 6,800만)에서는 282KB 인 48MP progressive JPEG 하나로, 2,500만에서는 897바이트인 25MP AVIF 하나로 컨테이너가 끝났다. 12MP 사진은 줄인다 |
| 한꺼번에 줄이는 그림 | 두 장. `UV_THREADPOOL_SIZE=2` | 12MP 한 장에 최대 약 340MiB 를 쓴다. 파일 읽기와 DNS 조회도 이 스레드를 쓰므로 그림이 밀리면 앱이 보내는 정적 파일도 몇 초씩 기다린다 |
| 그림에 쓴 메모리 | `MALLOC_MMAP_THRESHOLD_=131072`, `imgOptOperationCache: false` | 둘 다 없으면 12MP AVIF 48개에서 다시 시작했다. 앞의 것만 넣으면 최대 1,006MiB, 둘 다 넣으면 754MiB 다 |
| 메모리 상한 | 1GB 로 시작한다. 모든 사이트를 넣은 이미지로 다시 재서 정한다 | 화면 일부만 넣은 이미지가 12MP 그림을 형식을 바꿔 가며 한꺼번에 줄일 때 최대 1,017MiB 를 썼다 |
| 본문과 동시 요청 | nginx 가 본문은 2MB, 동시에 열린 요청은 IP 마다 32개로 막는다. 파일을 받는 경로만 10MB, 8개다. 주소를 인코딩해 이 제한을 지나가는 요청은 404 다 | 앱은 본문을 요청마다 메모리에 올린다. 제한이 없으면 한 사람이 쌓아 둔 본문으로 1GB 를 채운다 |
| `MALLOC_ARENA_MAX=2` | 켠다 | 같은 부하에서 최대 메모리가 737MB 에서 535MB 로 줄었고 응답은 느려지지 않았다 |
| 압축 | nginx 가 한다. `compress: false` | 한 번만 압축한다 |
| 상태 확인 | `/api/health` | 멈춘 서버를 도커가 다시 띄우지는 않는다. 프로세스가 끝났을 때만 다시 띄운다 |
| 종료 | 기다리는 시간 30초 | 보내던 응답과 `after()` 를 마친 뒤 끝난다 |
| 오류 기록 | `src/instrumentation.ts` 가 시각, 호스트, 메서드, 쿼리를 뺀 경로, 라우트, digest 를 JSON 한 줄로 남긴다 | Next 의 기본 출력에는 어느 사이트인지 없다 |
| 접속 기록 | nginx 가 시각, 호스트, IP, 메서드, 쿼리를 뺀 경로, 상태, 앱이 보낸 상태, 걸린 시간을 JSON 한 줄로 남긴다 | 앱은 접속 기록을 남기지 않는다. nginx 의 기본 형식에는 호스트가 없고 로그인 code 와 메일 인증 token 이 남는다. 오류 기록에도 쿼리와 Referer 가 남아 `crit` 만 적는다 |

- 메모리가 모자라 강제 종료된 일은 앱의 기록에 남지 않는다. 다시 뜬 뒤에는 `docker inspect` 의 `OOMKilled` 도 `false` 다. `RestartCount` 가 늘었는지 보고, 이유는 `docker events` 의 `oom` 과 `die`(137)로 확인한다.
- 컨테이너를 지우면 그 기록도 없어진다. 배포할 때 옛 컨테이너는 멈추기만 하고 다음 배포까지 둔다.
- 그림 캐시에 전용 볼륨을 붙이면 최상위 폴더를 uid 1000, gid 1000 소유로 만든다. 새로 포맷한 볼륨은 root 소유이고 `lost+found` 가 있어 도커가 소유자를 바꾸지 않는다. 그대로 붙이면 응답은 200 이지만 캐시가 저장되지 않아 요청마다 그림을 다시 줄인다. 로그에 `EACCES` 가 나온다.
- Next 는 draft mode 키 세 개를 빌드마다 만들어 `prerender-manifest.json` 에 적는다. 이 값을 아는 사람은 캐시를 건너뛸 수 있다. draft mode 를 쓰지 않으므로 nginx 가 그 쿠키와 머리글을 막고, 이미지는 비공개로 둔다.
- 이미지는 레지스트리에 올리지 않고 GitHub Actions 에서 서버로 바로 보낸다. 순서는 [구조](../../ARCHITECTURE.md)의 "배포" 에 있다. draft mode 키가 들어 있으므로 artifact 나 공개 패키지로도 두지 않는다. 한 번 공개한 패키지는 비공개로 되돌릴 수 없다.
- 새 이미지로 바꾸면 이전 배포의 `_next/static` 이 사라진다. 그 전에 열어 둔 화면이 나중에 `import()` 로 코드를 부르면 404 가 나고 화면 전체가 오류 화면으로 바뀌어 입력하던 내용이 없어진다. `NEXT_DEPLOYMENT_ID` 는 이것을 막지 못한다. keyboard-studio 의 3D 보기와 scan-cropper 의 HEIC, TIFF 해석이 이렇게 코드를 부른다. 배포할 때 새 이미지의 `.next/static` 을 서버의 누적 폴더에 더하고 30일이 지난 파일을 지운다. nginx 는 그 폴더를 먼저 보고 없으면 앱으로 넘긴다. 설정은 `deploy/nginx/app-locations.example.conf` 에 있고, 더하고 지우는 순서는 [배포 연습](../../utils/deploy-check/README.md)에서 확인했다.
- 배포할 때는 새 컨테이너를 옆에 띄우고 nginx 를 바꾼 뒤 옛 것을 멈춘다. nginx 의 옛 worker 가 모두 끝나기 전에 멈추면 502 가 난다. 두 컨테이너가 잠시 함께 돌고 그림 캐시의 볼륨을 같이 쓴다.
- 그림 캐시의 디스크가 가득 차면 잘린 그림이 정상 캐시로 저장된다. 공간이 다시 생겨도 만료(4시간)까지 깨진 그림이 나간다. 로그에 `ENOSPC` 가 나오면 공간을 만들고 `image-cache` 볼륨을 비운 뒤 다시 시작한다. ETag 가 정상 그림과 같아서, 깨진 그림을 이미 받은 브라우저는 304 를 받는다. 그 브라우저는 캐시를 지워야 한다. 512MB 상한은 캐시의 크기만 막고 서버의 디스크가 차는 것은 막지 못한다.
- `x-nextjs-rewritten-path` 에는 `/sites/<사이트>/...` 가 들어 있지만 지우지 않는다. 브라우저의 라우터가 이 값으로 경로의 변수를 읽는다.

### 번들러

Turbopack 과 webpack 을 Next 16.4.6 의 standalone 빌드로 견주어 Turbopack 으로 정했다.

- Turbopack 이 두세 배 빠르고 첫 화면의 스크립트가 작다. webpack 의 결과물에는 그때 쓰던 패키지의 네이티브 파일이 빠졌다. webpack 으로 바꿔야 하면 sharp 의 파일이 들어 있는지 먼저 본다.
- 이미지를 만들 때는 `experimental.turbopackFileSystemCacheForBuild` 를 `false` 로 둔다. `.next/cache` 를 보존하지 않으면 쓸 일이 없고, 켠 채로는 메모리 3.8GB 제한에서 세 번 모두 모자랐다.
- 메모리가 가장 많이 드는 때는 번들러가 떠 있는 채로 타입 검사를 하는 때다. 빌드하는 곳에 6GB 넘는 여유가 필요하므로 운영 서버에서는 빌드하지 않는다.
- Turbopack 은 `import()` 로 부르는 HEIC 와 TIFF 해석 코드를 화면별 `react-loadable-manifest.json` 에 적지 않는다. 파일 이름은 그 화면의 코드 파일 안에 `static/chunks/` 로 시작하는 문자열로 있다. 서비스 워커의 저장 목록은 이것으로 만든다.
- 앱이 나뉘어 있을 때 trip 의 Turbopack 빌드가 멈춘 기록이 있다. 다시 나오지 않았고 원인은 찾지 않았다.

## 오래 걸리는 작업

- keyboard-studio 의 KiCad 변환은 외부 프로그램을 최대 120초 실행한다. 운영 서버에는 설치하지 않는다. 주소는 503 이고 화면이 안내한다.
- trip 의 AI 작업과 정리는 hub 가 맡는다.
- luck 의 분당 60회 제한은 nginx 가 맡는다. trip 공개 API 의 제한은 응답 머리글까지 약속돼 있어 hub 의 코드가 센다.

## 루트 설정과 패키지

- 버전은 루트 `package.json` 에 바로 적는다. TipTap 은 모든 패키지를 같은 버전으로 고정하고, `@next/third-parties` 와 `eslint-config-next` 는 `next` 와 같은 버전으로 둔다.
- `tsconfig.json` 은 `baseUrl` 없이 `paths` 만 쓴다. `typedRoutes` 는 내부 경로 기준이라 쓰지 않는다.
- 타입 검사, ESLint, 시험의 대상은 `src`, `tests`, `scripts` 다.
- Tailwind 는 `@tailwindcss/postcss` 하나로 처리한다.
- `check:imports` 는 레이어 방향, 사이트끼리의 import, 공통 코드의 사이트 import, 순환, 상대 경로, 사이트 이름과 같은 공통 폴더, `'use server'` 의 위치를 검사한다. 없는 파일을 가리키는 경로, 조합한 동적 import, `index` 파일, 사이트 폴더 바로 아래의 파일, 쓸 수 없는 메타데이터 파일, 요청 머리글로 문구를 고르는 사이트의 `generateStaticParams` 도 잡는다.
- `class-variance-authority`, `clsx`, `lucide-react`, `radix-ui`, `sonner`, `tailwind-merge` 는 Sharpening 이 요구하는 패키지라 코드에서 쓰지 않아 보여도 남긴다.
- 외부 코드를 고쳐서 넣으면 루트의 `THIRD-PARTY-NOTICES.md` 에 파일 경로, 출처, 라이선스를 적는다. README 와 화면에는 적지 않는다.

## 테스트

- 러너는 `bun test` 하나다. 설정은 `bunfig.toml` 에 있다.
- `tests/setup.ts` 는 주소 환경변수 지우기, happy-dom 등록, `server-only` 대체, 시험마다 화면을 지우는 `afterEach(cleanup)` 만 한다. Bun 은 시험에서도 `.env` 를 읽으므로 hub 주소와 시험 호스트를 지우지 않으면 개발자의 `.env` 에 따라 결과가 달라진다.
- happy-dom 을 등록하면 `Request` 에서 `Host` 와 `Cookie` 가 사라진다. 요청을 다루는 시험은 `tests/support/without-dom.ts` 의 `withoutDom()` 을 먼저 부르고 대상을 나중에 가져온다.
- DOM 요소를 `toBeNull` 이나 `toBe` 로 바로 비교하지 않고 `expect(요소 === null).toBe(true)` 로 적는다. `waitFor` 안에서 특히 그렇다. 실패할 때마다 Bun 이 요소에 이어진 React 자료까지 글로 풀어 시험 하나가 메모리 5.6GB 를 썼다.
- `mock.module` 이 다른 파일에 번지지 않게 `--parallel` 로 실행한다. 파일마다 격리된다. 여러 작업을 함께 돌릴 때는 `--parallel=4` 처럼 수를 줄인다.

## 저장된 설정과 개인정보처리방침

- 공통 셸과 provider 는 쿠키와 저장 키 이름을 사이트에서 받는다. `sidebar_state`(iidx-rank, gumyo, rbms), `trip_sidebar_state`(trip), `iidx-rank-theme`, `rbms-theme`, `storage-locale` 을 바꾸지 않는다. 바꾸면 방문자의 설정이 사라진다. 쿠키는 도메인마다 나뉘므로 이름이 같아도 겹치지 않는다.
- iidx-rank 의 방침은 쿠키와 저장 키 이름을 표로 공개한다. 이름을 바꾸면 방침도 고친다.
- 방침에 적힌 호스팅과 통계 문구, 시행일은 도메인을 옮기는 날에 맞춰 고친다.

## 남은 결정

| 정할 것 | 추천 |
| --- | --- |
| 이미지를 받을 레지스트리 | ghcr.io 의 비공개 패키지. 사용자가 먼저 비공개로 만들고 이 레포에 쓰기 권한을 준다 |