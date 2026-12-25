# hub 에 추가할 API

기준일: 2026-12-25. 사이트와 관리 화면에 필요한 hub API 를 적는다. `docs/PROCESS.md` 의 C6 이 이 일이다. 결정은 `docs/acknowledge/2026-12-25-single-app.md`, 새 앱의 이름과 단계는 [단일 앱의 이름과 구조](./structure.md) 에 있다.

- 사이트를 바꾸면서 나온 제안과 관리 화면에서 나온 제안을 하나로 합친 것이다. 같은 경로를 다르게 적은 곳은 "합치면서 정한 것" 에 고른 쪽과 이유가 있다.
- "고칠 파일" 의 경로는 hub 저장소 기준이다. 새 앱의 경로가 아니다.
- `blog-01`, `hub-05` 같은 번호는 `docs/quality-assurance/2026-12-23-local-hub-integration.md` 의 점검 번호다.
- 구현한 항목의 입력과 출력은 hub 의 코드와 맞췄다. 구현하지 않은 항목은 계획할 때의 내용이다. 화면의 이름은 시안이 승인되면 다시 맞춘다.
- 표의 "구현됨" 은 hub 의 작업 브랜치에 코드와 그 API 의 시험이 있다는 뜻이다. 운영 hub 에 배포했다는 뜻이 아니다.
- 원본 비교와 앱 연동 시험은 아직 돌리지 않았다. "시험할 것" 의 체크는 영역을 모두 합쳐 시험한 뒤에 한다.
- trender 의 테이블, 조회 API, 수신 webhook(C5)과 배지 이미지(`docs/quality-assurance/2026-12-25-badge-rendering.md`)는 여기에 없다.
- 새 API 는 Rust 로 옮긴 hub 에만 만든다. 운영 hub 를 전환한 뒤에 쓸 수 있다.
- 원본 앱은 도메인을 옮길 때까지 같은 hub 를 쓴다. 있는 주소, 필드, 상태 코드는 바꾸지 않고 더하기만 한다. 바꾸는 곳은 그 항목에 따로 적었다.

## 우선순위

| 순위 | 뜻 | 항목 | 구현됨 | 쓰는 단계 |
| --- | --- | --- | --- | --- |
| 1순위 | 사이트를 옮길 때 필요하거나 지금 결과를 바로잡는 것 | 19 | 19 | 7, 8, 13단계 |
| 2순위 | 관리 화면에 반드시 필요한 것 | 27 | 27 | 13단계 |
| 3순위 | 있으면 화면이 나아지는 것 | 21 | 20 | 8, 13단계 |
| 4순위 | 시안, 결정, 다른 항목을 기다리거나 나중에 해도 되는 것 | 13 | 10 | 정해진 뒤 |

구현하지 않은 것은 넷이다. "업로드 서버의 오류 코드" 는 hub 의 다른 브랜치에서 고친다. "블로그 로그 한 건" 은 시안을 기다리고, "내 세션" 과 "메일 제목 목록" 은 "먼저 정할 것" 이 정해진 뒤에 한다.

새로 만드는 주소는 90개이고 그 가운데 86개를 만들었다. 고치는 주소는 99개다. 여러 항목에 나온 주소는 한 번만 셌다. 로그인, 검증 오류, 요청 한도, 업로드 서버처럼 주소를 하나씩 적지 않은 항목은 세지 않았다. 단계 번호는 구조 문서의 구현 순서다. hub 작업은 10단계이고 4단계부터 나란히 한다. 사이트 제안의 순위와 관리 화면 제안의 순위가 다르면 높은 쪽을 따랐다.

## 합치면서 정한 것

- **세션과 권한**: `GET /api/me` 를 만들지 않고 `GET /api/auth/get-session` 에 권한과 시간대를 더한다. 모든 화면이 세션 조회를 이미 부른다. 대리 로그인 여부도 그 응답의 `session.impersonatedBy` 에 있다.
- **검증 오류**: 틀린 칸은 `error.fields` 로 준다. 문장을 담는 `details` 는 만들지 않는다. 사이트마다 언어가 달라 문장보다 이유의 이름이 필요하다.
- **같은 이름의 태그와 카테고리**: 다시 만들면 409 가 아니라 있는 항목을 200 으로 준다. blog 편집기는 만든 항목을 바로 고르므로 거절보다 그 항목이 필요하다. 이름을 바꿔 겹칠 때만 409 다.
- **그룹 삭제**: `events=ungroup` 대신 `moveTo` 하나로 받는다. `moveTo=none` 이 같은 뜻이고 다른 그룹으로도 옮길 수 있다.
- **그룹 순서**: 본문의 이름은 `ids` 가 아니라 `groupIds` 다. 메일 계정 순서의 `accountIds` 와 맞춘다.
- **일정 검색**: `/events/all` 과 `/events/search` 는 같은 일이라 `/events/search` 하나로 한다.
- **폴더 전체**: `/folders/tree` 대신 있는 `GET /api/drive/folders` 에 `scope=all` 을 더한다.
- **여러 파일 처리**: `/assets/bulk` 대신 `/items/delete`, `/items/move`, `/items/visibility` 로 나눈다. storage 는 폴더와 파일을 함께 고른다.
- **블로그 이미지**: 목록과 삭제를 `/api/blog/admin/images` 로 모은다. 기본 동작은 쓰는 곳이 있으면 거절하는 것이고 `force` 로만 지운다. `onlyUnused` 는 만들지 않는다. 관리용 상세 조회도 만들지 않고 목록의 `usedBy` 를 쓴다. 올린 직후의 확인만 `GET /api/blog/images/{id}` 로 한다.
- **이력서 충돌**: 수정 시각을 비교하는 값 대신 `revision` 을 쓴다. 웹 이력서와 일반 이력서가 같은 방식이 된다.
- **이력서의 수정 시각**: `data` 를 보낸 때만 바꾼다. 제목을 바꾼 때도 갱신하자는 제안이 있었지만, 사이트에 나오는 이력서를 이 시각으로 고르므로 제목만으로 바뀌면 안 된다.
- **블로그 링크**: 화면이 프로필과 링크를 한 번에 저장하므로 `site-links` 가 아니라 `site-settings` 를 고친다.
- **본인용과 관리자용의 필드 이름**: 본인용에 맞춘다. `title`, `todayUsage`, 문자열 `storageTiers` 가 여기에 든다. 이력서의 표시 여부는 두 곳 모두 `isShownOnSite` 다.
- **메일 동기화 상태와 연결 확인**: 외부 앱이 읽는 모양을 남기고 더한다. 배열은 `accountId` 가 없을 때만 준다.

## 공통 규칙

주소와 권한:

- 관리 API 는 도메인이 있으면 `/api/<도메인>/admin`, 없으면 `/api/admin` 아래에 둔다. 로그인한 본인의 요약은 `/api/me` 아래에 둔다. 실패 기록이 경로의 둘째 조각으로 서비스를 나누므로 이 순서를 지킨다.
- `/api/calendar` 바로 아래에 새 경로를 더하면 `src/middleware/log_capture.rs` 의 일정 경로 목록에도 넣는다. 넣지 않으면 기록에서 이 경로가 구독 주소처럼 가려진다. `admin` 은 넣었다.
- 권한은 `src/access.rs` 의 자원과 동작으로 적는다. 핸들러의 `Permitted` 로 확인한다. 이 문서의 `post:read` 는 자원 `post` 의 `read` 다.
- "로그인한 본인" 은 SQL 의 소유자 조건으로 지킨다. 본인 것이 아니면 없는 것과 같이 404 다.

| 역할 | 관리 기능에서 쓰는 자원 |
| --- | --- |
| admin | 모두 |
| editor | dashboard, post, comment, taxonomy, image, site, message |
| operator | dashboard, log, device-key, metrics, weather |

목록:

- 입력은 `page`(1부터), `limit`, `q`, `sort`, `order`(`asc`, `desc`)다. `limit` 은 1~100 이고 기본은 20 이다. 기록과 블로그 로그는 1~200 이고 기본은 30 이다. 다른 값을 쓰는 목록은 항목에 적었다. 있는 API 의 입력 이름(`keyword`, `offset`)은 바꾸지 않는다.
- 이 문서의 "쪽 목록 `{ ... }`" 은 `{ success, data: [{ ... }], pagination: { page, limit, total, totalPages } }` 이고 괄호 안은 항목 하나다. 나머지 출력은 `data` 의 모양이다. `/api/auth/get-session` 처럼 better-auth 와 맞춘 경로에는 봉투가 없다.
- 정렬에는 항상 `id` 를 덧붙여 순서를 고정한다.
- `q` 는 `%`, `_`, 역슬래시를 글자로 찾는다. `to` 에 날짜만 오면 그날 끝까지 포함한다. 목록의 조건, 정렬, 쪽 나누기는 `src/listing.rs` 에 있고 새 API 와 hub 의 옛 화면이 함께 쓴다.
- 날짜는 UTC 로 0~9999년만 받는다. 벗어나면 400 `VALIDATION_ERROR` 이고 이유는 `invalid_format` 이다. 일정을 고칠 때의 날짜는 `out_of_range` 다.
- 관리자용 항목은 본인용의 필드에 `userId` 와 `userEmail` 을 더한 모양이다.

변경:

- 뒤집기 대신 원하는 값을 받는다. 대상이 없으면 404 다.
- 비밀 값은 만들 때의 응답에서 한 번만 준다. 토큰, 해시, 자격증명은 조회에 싣지 않는다. 본인의 캘린더 구독 주소만 예외다.

개인정보와 캐시:

- 로그인 쿠키가 있는 요청, 쿠키를 주는 응답, 관리 경로의 응답은 `private, no-store` 다. 그림과 ICS 처럼 스스로 값을 정한 응답은 그대로다.
- 날씨 호출 기록의 `userEmail` 과 `ip`, 요청 기록의 `userEmail` 과 `userAgent`, 팔로우 목록의 두 이메일은 요청한 사람에게 `user:get` 이 있을 때만 채운다. 없으면 `null` 이다.

출처:

- 쿠키 세션과 권한으로 여는 관리 기능은 `https://gumyo.net` 과 `CONSOLE_URL` 에 적은 시험 주소에서 온 브라우저 요청만 받는다. `/api/admin/*`, `/api/<도메인>/admin/*`, `/api/auth/admin/*`, 세션으로 여는 `/api/metrics/*`, `/api/logs` 의 조회와 해결과 기기 키, 날씨 키의 한도 변경이 여기에 든다. 읽기와 쓰기에 같은 규칙을 적용한다.
- 다른 사이트가 직접 부르는 관리 기능에는 그 사이트의 출처를 더한다. `https://blog.gumyo.net` 은 `/api/blog/admin/*`, `/api/blog/images`, 글과 카테고리와 태그와 로그의 쓰기를 부를 수 있다. `https://resume.gumyo.net` 은 `PATCH /api/resume/web` 을 부를 수 있다. `/api/blog/admin/users` 는 사용자를 다루므로 blog 에서도 받지 않는다.
- 블로그의 공개 경로를 읽는 요청은 출처를 보고 거절하지 않는다. blog 와 `gumyo.net` 이 아닌 출처에는 로그인한 편집자에게도 방문자용 응답을 준다. 초안, 숨긴 글, 남의 비밀 댓글이 빠지고 본인의 비밀 댓글은 보인다. 신뢰하는 다른 사이트에서 댓글을 쓸 때도 편집자는 방문자와 같은 규칙을 따른다.
- 쿠키가 붙은 쓰기 요청에 `Origin` 이 있으면 신뢰하는 출처인지 확인한다. 새 앱과 원본 앱의 서버가 보내는 요청에는 `Origin` 이 없으므로 그대로 받는다. `/api/auth/*` 는 다르다. 쿠키로 쓰는 요청에 `Origin` 이 없으면 거절하므로 새 앱의 서버가 이 경로에 쓸 때는 `Origin` 을 넣는다.
- 쿠키가 있는 요청의 JSON 본문은 `application/json` 만 받는다. 아니면 400 `VALIDATION_ERROR` 이고, `/api/auth/*` 는 415 `UNSUPPORTED_MEDIA_TYPE` 다. 본문이 없는 요청, 쿠키가 없는 기기와 수집기의 요청, 파일 업로드에는 적용하지 않는다.
- 토큰이나 키로 부르는 기기와 수집기는 출처 규칙의 대상이 아니다.

요청 제한:

- 외부 서버를 부르는 API 에는 사용자마다 요청 제한을 둔다. 메일의 연결 확인, 연결 변경, 동기화, 관리자용 동기화는 각각 분당 20회, 지난 메일 받기는 분당 120회다. AI 연결과 모델 갱신은 각각 분당 30회다.

시험:

- `tools/compare` 의 권한 시험과 소유 시험은 원본 서버의 경로 목록을 읽는다. 원본에 없는 경로와 기대하는 역할은 `tools/compare/src/endpoints/<영역>.ts` 에 적는다. 로그인한 본인이 쓰는 경로에는 남의 것을 부르는 요청도 적는다.
- 원본에 없는 API 는 원본 없이 도는 시험(`tools/compare/src/api`, `bun run api`)으로 확인한다. 이 시험이 위 목록으로 권한과 소유를 확인하고, 라우터에 있는 경로가 목록에 없으면 실패한다.
- 늘어난 응답 필드는 `additions`, 의도한 차이는 `intended`, 늘어난 SQL 은 `extraStatements` 에 이유와 함께 적는다. 앱 함수의 결과를 비교하는 `consumers.ts` 에도 늘어난 필드를 적을 수 있다.
- 항목마다 적은 시험은 그 항목에만 있는 것이다. 아래는 모든 항목에 공통이다.
    - [ ] 비로그인, 만료된 세션, user, editor, operator, admin 의 결과가 적은 권한과 같다
    - [ ] 관리 기능이 허용한 출처에서만 열린다. 권한 시험은 `https://gumyo.net` 을 출처로 쓴다
    - [ ] 남의 자원을 읽거나 바꾸지 못한다
    - [ ] 있는 API 를 고친 뒤 외부 앱과 원본 앱의 연동 시험이 통과한다
    - [ ] `docs/memory/endpoint-permissions.md` 를 다시 만들었다

## 새 오류 코드

`src/error.rs` 의 `AppError` 에 있다. 변형의 이름이 그대로 응답의 코드가 된다. `LAST_ADMIN` 은 `/api/auth/admin/*` 가 쓰는 `src/auth/admin.rs` 에도 있다. 업로드 서버의 세 코드는 업로드 서버에 두며 아직 없다.

| 코드 | 상태 | 쓰는 곳 |
| --- | --- | --- |
| `RESUME_CONFLICT` | 409 | 이력서 저장 |
| `RESUME_SHOWN_ON_SITE` | 409 | 이력서 관리자 삭제 |
| `BLOG_CATEGORY_DUPLICATE` | 409 | 카테고리 이름 변경 |
| `BLOG_CATEGORY_HAS_POSTS` | 409 | 카테고리 삭제 |
| `BLOG_TAG_DUPLICATE` | 409 | 태그 이름 변경 |
| `BLOG_IMAGE_IN_USE` | 409 | 이미지 삭제 |
| `MAIL_ACCOUNT_INACTIVE` | 409 | 꺼진 계정의 동기화와 발송 |
| `AI_PROVIDER_NEEDS_REAUTH` | 409 | AI 연결 켜기 |
| `LAST_ADMIN` | 409 | 역할 변경, 차단, 사용자 삭제 |
| `CREDENTIAL_LIMIT_EXCEEDED` | 400 | 토큰과 키 발급 |
| `BLOG_IMAGE_TOO_LARGE` | 413 | 업로드 서버 |
| `BLOG_IMAGE_INVALID_TYPE` | 422 | 업로드 서버 |
| `UPLOAD_TOKEN_EXPIRED` | 401 | 업로드 서버 |

`RESUME_SHOWN_ON_SITE`, `BLOG_CATEGORY_HAS_POSTS`, `MAIL_ACCOUNT_INACTIVE`, `AI_PROVIDER_NEEDS_REAUTH`, `LAST_ADMIN`, `CREDENTIAL_LIMIT_EXCEEDED` 는 제안에 코드가 없어 있는 이름의 방식에 맞춰 정했다.

## 1순위. 옮길 때 필요하고 지금 결과를 바로잡는 것

사이트를 옮기는 7, 8단계 전에 hub 에 있어야 한다. 관리 화면도 같은 응답을 쓴다.

| 항목 | 쓰는 사이트 | 스키마 변경 | 상태 |
| --- | --- | --- | --- |
| 세션과 권한 | blog, calendar, gumyo, resume | 없음 | 구현됨 |
| 로그인과 연결 뒤 돌아가기 | gumyo | 없음 | 구현됨 |
| 검증 오류의 위치 | blog, calendar, gumyo, storage | 없음 | 구현됨 |
| 요청 한도의 안내 | blog, calendar | 없음 | 구현됨 |
| 이력서 관리 | gumyo | 없음 | 구현됨 |
| 사이트에 표시하는 이력서 | resume | 없음 | 구현됨 |
| 내 이력서 한 건 | gumyo | 없음 | 구현됨 |
| 분류 관리 | blog, gumyo | 없음 | 구현됨 |
| 블로그 사이트 설정 | blog, gumyo | 없음 | 구현됨 |
| 댓글의 수정 시각 | blog | 없음 | 구현됨 |
| 기간별 일정 조회 | calendar | 없음 | 구현됨 |
| 반복 일정의 일부만 수정하고 삭제 | calendar, gumyo | 없음 | 구현됨 |
| 일정의 시작과 끝 검사 | calendar, gumyo | 없음 | 구현됨 |
| 일정이 든 그룹 삭제 | calendar, gumyo | 없음 | 구현됨 |
| CalDAV 로 고친 일정의 색 | calendar | 없음 | 구현됨 |
| AI 연결 직후의 모델 목록 | calendar, gumyo | 없음 | 구현됨 |
| 파일 내려받기 주소 | gumyo, storage | 없음 | 구현됨 |
| 파일의 수정 시각 | storage | 없음 | 구현됨 |
| 끊긴 업로드 정리와 사용량 | gumyo, storage | 없음 | 구현됨 |

### 세션과 권한

- 고치는 주소: `GET /api/auth/get-session`
- 권한: 공개. 로그인하지 않았으면 지금처럼 200 과 `null` 이다
- 입력: 그대로. `disableRefresh` 도 그대로 둔다
- 출력: 지금의 `{ session, user }` 옆에 `permissions` 와 `timezone` 을 더한다. `permissions` 는 `{ post: ["read", "write", "delete"] }` 모양이고 권한이 없는 자원은 뺀다. 일반 사용자는 `{}` 다. `timezone` 은 `user.timezone` 값이다. 봉투로 감싸지 않는다
- 스키마 변경: 없음
- 쓰는 화면: blog 의 글쓰기, 편집기, 설정, 댓글 관리. resume 의 편집 버튼. calendar 의 "오늘"(`calendar-06`). `gumyo.net/admin` 과 `/manage` 의 레이아웃, 메뉴, 버튼
- 고칠 파일: `src/access.rs`, `src/auth/session.rs`, `src/auth/router.rs`, `tools/compare/src/cases/auth.ts`, `tools/compare/src/consumers.ts`
- 구현할 때:
    - `permissions` 는 `src/access.rs` 의 역할 정의로 만든다. 자원과 동작의 이름은 hub 가 쓰는 표기(`api-token`, `set-role`)를 그대로 쓴다.
    - `SessionWithUser` 를 바꾸면 대리 로그인의 응답도 바뀐다. `show_session` 에서만 덧붙인다.
    - 세션 연장과 쿠키 재발급은 이 API 에서만 한다. 다른 API 가 세션을 먼저 연장하면 브라우저의 쿠키가 새로 나가지 않는다. 원본과 다른 동작이다.
    - 관리 화면의 레이아웃은 서버에서 `disableRefresh=true` 로 부른다. 쿠키를 연장하려고 브라우저에서도 화면을 열 때 한 번 부른다.
    - 세션의 `updatedAt` 은 연장할 때만 바뀌므로 하루 단위로만 달라진다. 관리 화면의 "최근 접속" 도 같다.
- 시험할 것:
    - [ ] 역할마다 `permissions` 가 `src/access.rs` 와 같다. 역할이 여러 개인 경우(`admin,editor`)와 모르는 역할도 확인한다
    - [ ] 로그인하지 않았으면 `null` 이다
    - [ ] 연장할 때가 된 세션으로 다른 API 를 먼저 불러도 이 API 가 쿠키를 다시 준다
    - [ ] `disableRefresh=true` 면 연장하지 않는다
    - [ ] 대리 로그인 응답의 모양이 그대로다

### 로그인과 연결 뒤 돌아가기

- 고치는 주소: `POST /api/auth/sign-in/social` 과 `/api/auth/*` 의 쓰기, `GET /api/auth/error`, `GET /api/mail/accounts/connect/google`, `GET /api/mail/accounts/connect/google/callback`, `GET /api/spotify/accounts/connect`, `GET /api/spotify/accounts/connect/callback`
- 권한: 그대로
- 입력: `callbackURL` 과 `errorCallbackURL` 에 `https://gumyo.net/...` 절대 주소를 받는다
- 출력: 그대로. 돌아갈 주소가 없으면 `gumyo.net` 의 화면으로 보낸다. 허용하지 않는 주소는 로그인에서는 거절하고, 연결에서는 없는 것으로 본다. 로그인은 `/manage`, 로그인 실패는 `/manage/login?error=`, 메일 연결은 `/manage/mail/accounts`, Spotify 연결은 `/manage/connections/spotify` 다. 연결의 결과는 주소에 `success=true` 나 `error=` 로 붙는다
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/admin/login`, `/manage/login`, `/manage/mail/accounts`, `/manage/connections/spotify`
- 고칠 파일: 새 파일 `src/console.rs`, `src/routes/connection.rs`. `src/auth/origin.rs`, `src/auth/oauth.rs`, `src/auth/router.rs`, `src/mail/connect.rs`, `src/spotify/connect.rs`, `src/config.rs`
- 구현할 때:
    - 신뢰하는 출처와 돌아갈 주소에 루트 도메인 `gumyo.net` 을 넣는다. CORS 의 허용 목록과는 다른 설정이다.
    - 화면 주소의 앞부분은 새 환경변수 `CONSOLE_URL` 로 받는다. 비우면 모든 주소가 전과 같고, 로그인이 끊긴 연결도 401 그대로다.
    - 연결을 시작하거나 마칠 때 로그인이 끊겨 있으면 JSON 대신 `/manage/login` 으로 보낸다. 돌아갈 곳이 `/admin` 이나 `/manage` 자신 또는 그 아래일 때만 `next` 가 있다. 돌아갈 곳이 다른 사이트면 그 주소에 `error=UNAUTHORIZED` 를 붙여 보낸다.
    - 관리 화면으로 돌아가는 주소에는 `email` 과 `spotifyUserId` 가 없다. 다른 사이트로 돌아갈 때는 전처럼 있다. 외부 앱이 연결한 이메일을 알림에 쓴다.
    - 취소하면 `error=oauth_denied` 다. 메일은 `MAIL_OAUTH_STATE_INVALID`, `MAIL_OAUTH_EXCHANGE_FAILED` 와 `MAIL_ACCOUNT_LIMIT_EXCEEDED` 같은 hub 의 코드, Spotify 는 `SPOTIFY_OAUTH_STATE_INVALID`, `SPOTIFY_OAUTH_EXCHANGE_FAILED`, `unknown` 도 온다.
    - OAuth 제공자에 등록한 콜백 주소는 hub 에 그대로 남으므로 바꾸지 않는다.
- 시험할 것:
    - [ ] `https://gumyo.net` 에서 로그인, 로그아웃, 역할 변경, 차단이 된다
    - [ ] 신뢰하지 않는 출처와 돌아갈 주소는 거절한다
    - [ ] 로그인을 취소하면 `/manage/login` 에 이유가 나온다
    - [ ] Gmail 과 Spotify 연결을 성공, 취소, 세션 만료로 끝냈을 때 모두 `gumyo.net` 의 화면이 열린다

### 검증 오류의 위치

- 고치는 주소: 모든 경로의 400 응답. `/api/auth/*` 는 봉투가 없어 빠진다
- 권한: 각 경로의 권한 그대로
- 입력: 그대로
- 출력: `{ success: false, error: { code: "VALIDATION_ERROR", message, fields?: [{ path, reason, limit? }] } }`. `path` 는 `profile.email`, `tools[3].label` 처럼 적는다. `reason` 은 `required`, `too_short`, `too_long`, `out_of_range`, `invalid_format`, `invalid_type`, `invalid_value`, `before_start` 중 하나다. `limit` 은 길이나 범위의 한도다
- 스키마 변경: 없음
- 쓰는 화면: calendar 일정 양식, storage 의 이름과 폴더 창, blog 편집기와 사이트 설정, `gumyo.net` 관리 화면의 모든 양식
- 고칠 파일: 새 파일 `src/extract/reason.rs`. `src/error.rs`, `src/extract/valid.rs`, `src/blog/edit.rs`, `src/blog/site.rs`, `src/routes/calendar/events.rs`, `src/resume/mod.rs`, `Cargo.toml`
- 구현할 때:
    - 입력값과 내부 문구는 넣지 않는다. `code`, `message`, 상태 400 은 그대로 둔다.
    - hub 는 문구를 만들지 않는다. 화면이 `reason` 을 자기 언어의 문구로 바꾼다.
    - garde 의 오류에는 문구만 있으므로 문구를 만드는 trait 을 바꿔 `reason` 을 얻는다. serde 오류의 경로는 `serde_path_to_error` 로 얻는다.
    - `flatten` 과 `tag` 를 쓴 형(이력서 본문, 글 작업본)은 경로를 잃는다. 종류를 먼저 읽고 본문을 따로 해석한다.
    - 새 앱의 `ApiError` 는 오류의 추가 정보를 `details` 에 담는다. `parse-api-response.ts` 가 `error` 에서 `code` 와 `message` 를 뺀 나머지(`fields`, `existing`)를 `details` 로 옮긴다.
    - JSON 의 문법이 틀렸거나 어느 칸인지 알 수 없으면 `fields` 가 없다. 화면은 칸이 없는 오류도 알려야 한다. `fields` 는 100개까지다.
- 시험할 것:
    - [ ] 누락, 길이, 종류, 중첩 배열의 경로가 맞다
    - [ ] 응답에 입력값이 없다
    - [ ] `code` 와 `message` 만 읽는 외부 앱이 그대로 동작한다

### 요청 한도의 안내

- 고치는 주소: 한도가 있는 모든 경로의 429 응답. 먼저 필요한 곳은 `GET /api/blog/posts?keyword=`, `POST /api/blog/comments`, `PATCH /api/blog/comments/{id}`, `POST /api/ai/completions/stream` 이다
- 권한: 각 경로의 권한 그대로
- 입력: 그대로
- 출력: 429 에 `Retry-After`(초)를 붙인다. 브라우저가 `Retry-After` 와 `x-ratelimit-limit`, `x-ratelimit-remaining`, `x-ratelimit-reset` 을 읽을 수 있게 CORS 의 공개 머리글에 넣는다. 본문은 그대로다. 최근 24시간을 세는 날씨 키, 기기 키, metrics 토큰의 429 에는 `Retry-After` 가 없다. 풀리는 시각이 정해져 있지 않다
- 스키마 변경: 없음
- 쓰는 화면: blog 글 검색(`blog-01`)과 댓글 작성, calendar AI 패널
- 고칠 파일: `src/rate_limit.rs`, `src/middleware/cors.rs`, `src/auth/error.rs`
- 구현할 때:
    - 새 앱의 서버가 hub 를 부를 때 방문자의 주소를 `X-Forwarded-For` 로 넘긴다. 넘기지 않으면 모든 방문자가 한도 하나를 나눠 쓴다. hub 의 공개 주소로 부르면 넘긴 값이 앱 서버의 주소로 바뀌므로 내부 주소(`HUB_API_URL`)로 부른다.
    - 방문자마다 캐시가 갈라지지 않도록 검색 요청만 캐시 없이 보낸다.
    - 사전 요청이 반복되지 않게 CORS 의 `max_age` 를 10분으로 둔다.
    - 댓글의 분당 한도와 하루 한도를 모두 넘기면 더 오래 기다리는 쪽의 머리글을 준다.
- 시험할 것:
    - [ ] 방문자가 다르면 따로 센다
    - [ ] 429 에만 `Retry-After` 가 있다. 댓글의 하루 한도는 남은 초가 나온다
    - [ ] 브라우저의 코드에서 머리글을 읽을 수 있다

### 이력서 관리

- 새로 만드는 주소: `GET /api/resume/admin`, `GET /api/resume/admin/{id}`, `PATCH /api/resume/admin/{id}`, `DELETE /api/resume/admin/{id}`
- 권한: `resume:read`, `resume:write`, `resume:delete` (admin)
- 입력: 목록은 `q`(제목), `type`, `isPublic`, `userId`, `page`, `limit`. 수정은 `{ isPublic }`. 삭제는 쿼리 `force`(선택)
- 출력: 목록은 쪽 목록 `{ id, userId, userEmail, type, title, isPublic, isShownOnSite, createdAt, updatedAt }`. 상세는 여기에 `data` 를 더한다. 수정은 바뀐 항목, 삭제는 `{ id }`. 없으면 404 `RESUME_NOT_FOUND`. 사이트에 표시 중인 이력서를 `force` 없이 지우면 409 `RESUME_SHOWN_ON_SITE`
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/admin/resumes`, `/admin/resumes/[resumeId]`
- 고칠 파일: 새 파일 `src/resume/admin.rs`. `src/routes/resume.rs`, `src/resume/mod.rs`
- 구현할 때:
    - 공개 여부는 뒤집지 않고 받은 값으로 정한다. 공개 여부만 바뀌면 `updated_at` 을 그대로 둔다. 사이트가 가장 최근에 바뀐 이력서를 고르기 때문이다.
    - `isShownOnSite` 는 "사이트에 표시하는 이력서" 와 같은 고르기 규칙을 쓴다.
    - 수정의 응답에는 `data` 가 없다. 목록은 만든 시각의 역순이고, 정렬을 고르는 입력은 없다.
- 시험할 것:
    - [ ] editor 와 operator 는 403 이다
    - [ ] 특수 문자가 든 제목을 검색할 수 있다
    - [ ] 공개 여부를 바꾸는 것만으로 사이트에 나오는 이력서가 다른 것으로 바뀌지 않는다
    - [ ] 표시 중인 이력서의 삭제는 `force` 가 있어야 된다

### 사이트에 표시하는 이력서

- 고치는 주소: `GET /api/resume/public/web`, `PATCH /api/resume/web`
- 권한: 조회는 공개, 저장은 `resume:write` (admin)
- 입력: 저장 본문은 지금의 이력서에 `revision` 과 `force` 를 더한다. 둘 다 선택이고, `revision` 이 없으면 지금처럼 저장한다
- 출력: 조회는 `{ webResume, updatedAt, revision }`. 저장은 `{ success: true, webResume, updatedAt, revision }`. `revision` 이 다르고 `force` 가 아니면 409 `RESUME_CONFLICT`. 표시할 이력서가 없으면 둘 다 404 `RESUME_NOT_FOUND`
- 스키마 변경: 없음. `revision` 은 id 와 `updated_at` 의 밀리초로 만든다
- 쓰는 화면: resume 의 편집과 저장(`resume-01`, `resume-06`)
- 고칠 파일: 새 파일 `src/resume/web.rs`, `src/resume/revision.rs`. `src/resume/mod.rs`, `src/resume/content.rs`, `src/routes/resume.rs`, `src/error.rs`, `tools/compare/src/cases/resume.ts`
- 구현할 때:
    - 관리자가 가진 web 이력서만 고른다. 역할이 여러 개여도 admin 이 들어 있으면 관리자다. 내용을 가장 나중에 고친 것이고, 시각이 같으면 id 가 큰 것이다.
    - 저장은 트랜잭션에서 행을 잠그고 `revision` 을 비교한다.
    - 배포하기 전에 관리자가 가진 web 이력서가 운영 DB 에 있는지 확인한다. 없으면 404 가 되어 resume 화면을 만들지 못한다.
    - 이력서를 고르는 조회는 잠그지 않고 고른 행만 id 로 잠근다. 고르는 조회에 `FOR UPDATE` 를 걸면 색인을 먼저 잠가 본인용 수정과 교착이 난다. 잠근 뒤에 다시 골라 보고, 행이 없어졌거나 다른 이력서가 표시되고 있으면 새 트랜잭션에서 처음부터 다시 고른다.
- 시험할 것:
    - [ ] `revision` 이 없는 옛 요청이 저장된다
    - [ ] 옛 `revision` 은 409, `force` 면 저장된다
    - [ ] 다른 역할의 사용자가 더 최근에 만든 web 이력서가 뽑히지 않는다
    - [ ] 역할이 `admin,editor` 인 사용자의 이력서가 뽑힌다
    - [ ] 잠금을 기다리는 사이에 다른 이력서가 표시되면 옛 `revision` 은 409 다
    - [ ] 잠금을 기다리는 사이에 표시하던 이력서가 지워지면 다음 이력서에 저장한다

### 내 이력서 한 건

- 고치는 주소: `GET /api/resume/{id}`, `PATCH /api/resume/{id}`
- 권한: 로그인한 본인
- 입력: 수정은 `{ title?, data?, isPublic?, revision?, force? }`. `data` 는 저장된 `type` 의 모양으로 먼저 읽고, 맞지 않으면 다른 두 종류로도 읽는다
- 출력: 조회에 `revision` 과 `isShownOnSite` 를 더한다. 수정은 `{ success: true, updatedAt, revision }`. `data` 가 어느 종류에도 맞지 않으면 400 이고 `fields` 는 저장된 `type` 에서 틀린 칸을 `data.` 로 시작하는 경로로 가리킨다. `revision` 이 다르면 409 `RESUME_CONFLICT`. 없거나 남의 이력서는 `data` 가 틀려도 404 다
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/manage/resume/[resumeId]`
- 고칠 파일: `src/resume/mod.rs`, `src/resume/content.rs`, `src/routes/resume.rs`, `tools/compare/src/cases/resume.ts`
- 구현할 때:
    - `updated_at` 은 `data` 를 보낸 때만 바꾼다. 제목이나 공개 여부만 고친 옛 이력서가 사이트에 나오지 않게 하려는 것이다. 화면은 공개 여부만 바꿀 때 `data` 를 보내지 않는다.
    - 제목만 고친 요청의 DB 결과가 원본과 달라진다. 비교 도구에 의도한 차이로 적는다.
    - 종류가 다른 바른 내용을 받는 것은 전과 같다. 계속 받을지는 "먼저 정할 것" 에 있다.
    - `isShownOnSite` 는 "사이트에 표시하는 이력서" 와 같은 고르기 규칙을 쓴다. 본인용 삭제는 표시 중이어도 409 를 주지 않으므로, 화면이 이 값을 보고 지우기 전에 알린다.
    - `revision` 은 내용이 바뀔 때만 달라진다. 다른 곳에서 제목이나 공개 여부만 바꾼 것은 충돌로 알리지 않는다. 내용을 저장할 때마다 `updated_at` 이 적어도 1ms 늘어나므로 같은 값이 두 번 나오지 않는다.
- 시험할 것:
    - [ ] 종류마다 바른 `data` 가 저장된다
    - [ ] 어느 종류에도 맞지 않는 `data` 는 400 이고 `fields` 에 저장된 종류의 안쪽 경로가 있다
    - [ ] 다른 종류의 바른 `data` 는 전처럼 저장된다
    - [ ] 제목이나 공개 여부만 고쳐도 사이트에 나오는 이력서가 그대로다
    - [ ] 남의 이력서는 404 다
    - [ ] 이력서를 쓰는 외부 앱의 저장이 그대로 된다

### 분류 관리

- 새로 만드는 주소: `GET /api/blog/admin/categories`, `PATCH /api/blog/admin/categories/{id}`, `DELETE /api/blog/admin/tags/{id}`
- 권한: `taxonomy:read`, `taxonomy:write`, `taxonomy:delete` (admin, editor)
- 입력: 수정은 `{ category?, isHide? }`
- 출력: 목록은 `{ categories: [{ categoryId, category, isHide, postCount, totalPostCount }] }`. `postCount` 는 공개된 글, `totalPostCount` 는 모든 글이다. 수정은 `{ categoryId, category, isHide }`. 태그 삭제는 `{ tagId, removedFromPosts }`. 없는 카테고리는 404 `BLOG_CATEGORY_NOT_FOUND`, 없는 태그는 404 `NOT_FOUND`. 이미 있는 이름으로 바꾸면 409 `BLOG_CATEGORY_DUPLICATE`
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/admin/blog/taxonomy`, blog 편집기의 카테고리 선택과 미리보기
- 고칠 파일: `src/routes/blog/admin/taxonomy.rs`, `src/routes/blog/categories.rs`, `src/routes/blog/tags.rs`
- 구현할 때:
    - 공개 목록 `GET /api/blog/categories` 는 바꾸지 않는다. blog 가 `isHide` 를 `false` 로만 받는다.
    - 태그 목록은 새로 만들지 않는다. `GET /api/blog/tags` 가 권한이 있는 사람에게 모든 태그를 준다.
    - 이름은 앞뒤 공백을 지운 뒤 비교한다. 같은 이름인지는 "태그와 카테고리 만들기" 와 같은 규칙으로 본다. 자기 이름의 대소문자만 바꾸는 것은 된다.
- 시험할 것:
    - [ ] 숨긴 카테고리가 목록에 있다
    - [ ] 초안과 예약 글은 `totalPostCount` 에만 들어간다
    - [ ] 태그를 지우면 글과의 연결도 지워진다
    - [ ] 작업본에 지운 태그의 id 가 남아 있어도 저장된다

### 블로그 사이트 설정

- 고치는 주소: `GET /api/blog/admin/site-settings`, `PUT /api/blog/admin/site-settings`
- 권한: `site:read`, `site:write` (admin, editor). 링크를 지우는 저장은 `site:delete` 도 확인한다
- 입력: 저장 본문에 `force` 와 `removeInvalidIds`(id 배열, 100개까지)를 더한다. 둘 다 선택이다
- 출력: 조회에 `invalid: [{ id, slug, section, label, href, icon, sortOrder, isHide, reason }]` 을 더한다. 구역, 주소, 아이콘이 지금 규칙에 맞지 않는 링크다. `reason` 은 `section`, `href`, `icon` 가운데 처음 틀린 칸이다. 저장 응답의 모양은 그대로다. 충돌은 409 `BLOG_SITE_LINK_CONFLICT` 그대로다. 권한 없이 링크를 지우는 저장은 403 이다
- 스키마 변경: 없음
- 쓰는 화면: blog 사이트 설정의 "내 내용으로 덮어쓰기", `gumyo.net/admin/blog/links`
- 고칠 파일: `src/blog/site.rs`, `src/routes/blog/admin/site.rs`
- 구현할 때:
    - `force` 면 `version` 을 비교하지 않는다. DB 에 없는 링크 id 는 새 링크로 넣는다.
    - 저장은 `invalid` 에 있던 행을 지우지 않는다. `removeInvalidIds` 에 적은 것만 지운다.
    - `/api/blog/admin/site-links` 는 새로 쓰지 않는다. 응답은 그대로이고, 저장할 때 규칙 밖의 링크를 남기고 `site:delete` 를 확인하는 것은 같다.
    - 규칙 밖의 링크를 고치려면 그 id 를 `about` 이나 `tools` 에 넣고 `isHide` 를 받은 값대로 보낸다. 같은 id 를 `removeInvalidIds` 에도 적으면 400 이다.
- 시험할 것:
    - [ ] 다른 탭에서 링크를 지운 뒤 `force` 로 저장된다. `force` 가 없으면 409 다
    - [ ] 두 구역에 같은 id 를 보내면 400 이다
    - [ ] 규칙에 맞지 않는 링크가 저장한 뒤에도 남고, `removeInvalidIds` 로 지워진다
    - [ ] `site-links` 의 응답과 `version` 이 그대로다

### 댓글의 수정 시각

- 고치는 주소: `PATCH /api/blog/comments/{id}`, `PATCH /api/blog/admin/comments/{id}`
- 권한: 작성자 본인, `comment:write` (admin, editor)
- 입력: 그대로
- 출력: 그대로. `updated_at` 은 본문이 실제로 바뀐 때만 바꾼다. 관리자가 숨기거나 다시 보여도 그대로다
- 스키마 변경: 없음
- 쓰는 화면: blog 댓글의 "수정됨" 표시(`blog-04`)
- 고칠 파일: `src/routes/blog/comments.rs`, `src/routes/blog/admin/comments.rs`, `tools/compare/src/cases/blog-posts.ts`
- 구현할 때:
    - MySQL 은 `SET` 을 왼쪽부터 계산한다. `updated_at` 의 비교를 `comment` 대입보다 앞에 둔다. 대소문자만 바뀐 것도 알아보도록 이진 비교를 쓴다.
- 시험할 것:
    - [ ] 비밀 여부만 바꾸면 "수정됨" 이 붙지 않는다
    - [ ] 같은 본문을 저장하면 시각이 그대로다
    - [ ] 대소문자만 바꿔도 시각이 바뀐다

### 기간별 일정 조회

- 고치는 주소: `GET /api/calendar/events/range`, `GET /api/calendar/events`
- 권한: 로그인한 본인
- 입력: 그대로
- 출력: 항목마다 `occurrenceId`(`{uid}:{occurrenceDate}`)와 `occurrenceDate`(그 회차의 원래 시작일)를 더한다. `id` 와 `uid` 는 그대로다. 제외한 회차는 주지 않고, 기간 전에 시작해 기간 안으로 이어지는 회차를 포함한다
- 스키마 변경: 없음
- 쓰는 화면: calendar 월 화면의 막대와 목록(`calendar-03`). 회차별 수정과 삭제가 이 값을 쓴다
- 고칠 파일: 새 파일 `src/calendar/occurrence.rs`. `src/calendar/event.rs`, `src/calendar/recurrence.rs`, `src/calendar/ics.rs`, `src/routes/calendar/events.rs`, `tools/compare/src/cases/calendar.ts`
- 구현할 때:
    - `exdate` 의 값은 세 모양이다. 사용자 시계 값(`20260507T090000`), 날짜(`20260511`), `Z` 로 끝나는 UTC 시각이다. 종일 일정은 날짜로 비교하고, `Z` 값은 `user.timezone` 으로 바꿔 비교한다.
    - 기간 시작에서 일정 길이만큼 앞당겨 펼친 뒤 끝을 비교한다.
    - 기간보다 먼저 시작한 회차는 끝이 기간의 시작보다 뒤일 때만 준다. 같으면 주지 않는다. 일정이 반복 간격보다 길어 그런 회차가 많으면 일정마다 가까운 31개만 준다. 응답 전체의 개수에는 상한이 없다.
    - 반복이 없는 일정의 조건은 바꾸지 않았고 `exdate` 도 보지 않는다.
- 시험할 것:
    - [ ] 세 모양의 `exdate` 가 모두 빠진다
    - [ ] 3일짜리 주간 반복이 첫 주로 이어진다
    - [ ] 366일 상한이 그대로다
    - [ ] 반복이 없는 일정의 결과가 그대로다

### 반복 일정의 일부만 수정하고 삭제

- 고치는 주소: `PATCH /api/calendar/events/{uid}`, `DELETE /api/calendar/events/{uid}`
- 권한: 로그인한 본인
- 입력: `scope`(`one`, `following`, `all`)와 `occurrenceDate`(그 회차의 원래 시작일). 수정은 본문, 삭제는 쿼리로 받는다. `scope` 를 보내면 `occurrenceDate` 도 보낸다. `scope` 가 없으면 지금과 같다. 반복이 없는 일정에 `scope` 를 보내면 그 일정 전체를 고치거나 지운다
- 출력: 수정은 바뀌거나 새로 만든 일정. 삭제는 본문 없는 204 그대로다. 일정이 없으면 수정은 404, 삭제는 204 다. 400 은 아래 표와 같다
- 스키마 변경: 없음. 있는 `exdate` 와 `rrule` 열을 쓴다
- 쓰는 화면: calendar 의 끌어 옮기기, 편집 창, 삭제 창(`calendar-02`), `gumyo.net/manage/calendar/events/[uid]`
- 고칠 파일: 새 파일 `src/calendar/change.rs`, `src/calendar/occurrence.rs`. `src/calendar/event.rs`, `src/calendar/recurrence.rs`, `src/routes/calendar/events.rs`
- 구현할 때:
    - "기간별 일정 조회" 를 먼저 고친다. 그래야 지운 회차가 화면에서 빠진다.
    - `one` 은 원본의 `exdate` 에 회차를 넣고 새 uid 의 단독 일정을 만든다. `following` 은 원본의 끝을 그 앞으로 당기고 새 반복을 만든다. `all` 은 회차를 옮긴 만큼 원본을 옮긴다.
    - 한 트랜잭션에서 `updated_at` 과 동기화 값(`ctag`)도 바꾼다. 그래야 휴대폰에 반영된다.
    - `one` 으로 남는 회차가 없어지면 원본을 지우고 삭제 기록을 남긴다.
    - 날짜를 옮기면 위치가 없는 요일(`MO`)은 옮긴 날수만큼 함께 돌린다. `following` 과 `all` 에 지금과 다른 `rrule` 을 보내면 횟수와 끝 날짜를 계산하지 않고 보낸 규칙을 그대로 쓴다.
    - 옮긴 반복의 끝이 9999년을 넘으면 9999-12-31T23:59:59 로 맞춘다.
- 시험할 것:
    - [ ] 횟수가 정해진 반복을 나눌 때 남은 횟수가 맞다
    - [ ] 첫 회차에 `following` 을 쓰면 비게 된 원본이 지워진다
    - [ ] 종일 일정의 `exdate` 모양이 맞다
    - [ ] `all` 로 옮기면 `exdate` 도 옮긴 만큼 이동한다
    - [ ] 이미 제외한 회차는 400 이다
    - [ ] `scope` 가 없는 옛 요청의 결과가 그대로다
    - [ ] CalDAV 로 다시 읽은 결과가 같다

| 400 이 되는 경우 | `path` | `reason` |
| --- | --- | --- |
| `scope` 만 있다 | `occurrenceDate` | `required` |
| 회차가 아니거나 이미 제외한 날이다 | `occurrenceDate` | `invalid_value` |
| `one` 에 지금과 다른 반복 규칙을 보냈다 | `rrule` | `invalid_value` |
| `following` 과 `all` 로 다른 날로 옮기는데 규칙을 함께 옮길 수 없다 | `scope` | `invalid_value` |
| 옮긴 첫 회차가 0년보다 앞이다 | `scope` | `invalid_value` |
| 끝이 9999년을 넘는다 | `endDate` | `out_of_range` |

규칙을 함께 옮길 수 없는 반복은 `1MO` 같은 요일, `byMonth`, `byMonthDay` 가 있는 것, 옮긴 날이 없는 달이 있어 회차가 어긋나는 매달과 매년 반복, 간격이 있어 요일을 돌리면 주가 갈라지는 것이다.

### 일정의 시작과 끝 검사

- 고치는 주소: `PATCH /api/calendar/events/{uid}`, `PUT /api/calendar/events/{uid}`
- 권한: 로그인한 본인
- 입력: 그대로
- 출력: 날짜, 시각, 종일 여부를 하나라도 보냈고 합친 결과의 끝이 시작보다 앞서면 400 `VALIDATION_ERROR` 와 `fields: [{ path: "endDate", reason: "before_start" }]`. `PUT` 에는 `endDate` 가 없으므로 `path` 가 `dtend` 다
- 스키마 변경: 없음
- 쓰는 화면: calendar 막대의 양끝 조절과 편집 창, `gumyo.net/manage/calendar/events/[uid]`
- 고칠 파일: `src/routes/calendar/events.rs`
- 구현할 때:
    - 제목만 바꾼 요청에는 검사하지 않는다. 끝이 시작보다 앞선 채로 저장된 옛 일정(`hub-05`)도 고칠 수 있어야 한다.
    - 종일 일정에 끝 날짜만 보내면 시작과 같은 날까지 받는다.
- 시험할 것:
    - [ ] 22:00 에 시작해 다음 날 06:00 에 끝나는 일정의 끝을 하루 당기면 400 이다
    - [ ] 시각만 바꿔도 검사한다
    - [ ] 순서가 뒤집힌 옛 일정의 제목을 고칠 수 있다
    - [ ] `PUT` 에 한쪽 값만 보내도 검사한다

### 일정이 든 그룹 삭제

- 고치는 주소: `DELETE /api/calendar/groups/{id}`
- 권한: 로그인한 본인. 두 그룹 모두 본인 것이어야 한다
- 입력: 쿼리 `moveTo`(선택). 다른 그룹의 id 또는 `none`(그룹 없음)이다
- 출력: 204. `moveTo` 가 없고 일정이 있으면 지금처럼 409 `CALENDAR_GROUP_HAS_EVENTS`
- 스키마 변경: 없음
- 쓰는 화면: calendar 그룹 삭제 창(`calendar-01`), `gumyo.net/manage/calendar/groups`
- 고칠 파일: `src/calendar/group.rs`, `src/calendar/change.rs`, `src/routes/calendar/groups.rs`
- 구현할 때:
    - 일정을 옮기고 그룹을 지우는 일을 한 트랜잭션에서 한다. 옮긴 일정의 `updated_at` 과 동기화 값도 바꾼다.
    - 앱도 응답을 확인하고 거절을 실패로 알려야 한다.
- 시험할 것:
    - [ ] `none` 이면 일정이 그룹 없이 남는다
    - [ ] 다른 그룹으로 옮겨진다
    - [ ] 남의 그룹과 없는 그룹은 404, 지울 그룹 자신으로 옮기면 400 이다
    - [ ] `moveTo` 없이 부르면 409 그대로다

### CalDAV 로 고친 일정의 색

- 고치는 주소: `PUT /caldav/{token}/{uid}`, `PUT /caldav/{token}/default/{uid}`
- 권한: 구독 토큰
- 입력: 그대로
- 출력: 그대로. 고칠 때 색도 그룹처럼 저장된 값을 유지한다
- 스키마 변경: 없음
- 쓰는 화면: 휴대폰 캘린더 동기화, calendar 의 일정 색(`calendar-12`)
- 고칠 파일: `src/calendar/change.rs`, `tools/compare/src/cases/calendar.ts`
- 구현할 때:
    - 원본은 색을 지운다. 의도한 차이다.
- 시험할 것:
    - [ ] 색이 있는 일정의 제목만 고친 뒤 색과 그룹이 남아 있다
    - [ ] 새 일정은 색이 없다

### AI 연결 직후의 모델 목록

- 고치는 주소: `POST /api/ai/providers`, `POST /api/ai/{provider}/models/refresh`
- 권한: 로그인한 본인. 각각 분당 30회까지
- 입력: 그대로
- 출력: 모양은 그대로이고 `modelsFetchedAt` 이 채워진다. 이어서 부르는 `GET /api/ai/{provider}/models` 가 목록을 준다
- 스키마 변경: 없음
- 쓰는 화면: calendar AI 패널(`calendar-15`), `gumyo.net/manage/connections/ai`, 외부 앱의 AI 패널
- 고칠 파일: `src/ai/connection.rs`, `src/ai/model.rs`, `tools/compare/src/cases/ai.ts`
- 구현할 때:
    - 연결을 확인할 때 받은 모델 목록을 연결과 한 트랜잭션에서 저장한다. 저장하는 부분은 모델 갱신 코드에서 함수로 뺀다.
    - 비교 도구에는 `ai_models` 행과 `modelsFetchedAt` 을 의도한 차이로 적는다.
    - id 가 100자를 넘거나 겹치는 모델은 저장하지 않는다.
    - 모델 목록을 받아 오는 사이에 다시 연결했으면 늦게 온 결과를 저장하지 않는다. 그사이 연결을 지웠으면 모델 갱신은 404 다.
- 시험할 것:
    - [ ] 새로 연결한 직후 모델이 나온다
    - [ ] 다른 자격증명으로 다시 연결하면 목록이 바뀐다
    - [ ] 모델이 0개여도 연결된다
    - [ ] 자격증명이 거절되면 아무것도 저장하지 않는다

### 파일 내려받기 주소

- 새로 만드는 주소: `GET /api/drive/assets/{id}/download-url`
- 고치는 주소: `GET /api/drive/assets/{id}/download`
- 권한: 로그인한 본인
- 입력: 없음
- 출력: `{ url, name, expiresAt }`. `url` 은 절대 주소다. 파일이 R2 에 있으면 내려받기용 머리글을 넣어 서명한 5분짜리 주소, Google Drive 에만 있으면 `/download` 주소이고 `expiresAt` 은 `null` 이다. 실패는 404 `DRIVE_ASSET_NOT_FOUND`, 502 `DRIVE_L3_DOWNLOAD_FAILED`, 500 `DRIVE_ALL_TIERS_FAILED`(저장된 곳이 없는 파일)
- 스키마 변경: 없음
- 쓰는 화면: storage 의 다운로드(`storage-01`, `storage-16`), `gumyo.net/manage/drive/assets/[assetId]`
- 고칠 파일: `src/storage.rs`, `src/drive/asset.rs`, `src/drive/google_drive.rs`, `src/filename.rs`, `src/routes/drive/assets.rs`, `src/routes/drive/mod.rs`, `tools/compare/src/cases/drive.ts`
- 구현할 때:
    - `/download` 는 R2 를 먼저 읽고, 없거나 실패하면 Google Drive 를 읽는다. 파일 이름은 `filename*` 로도 준다. 원본과의 차이다.
    - R2 의 주소를 줄 때 조회 기록을 남긴다. 상세 조회는 `track=false` 로 기록을 뺄 수 있기 때문이다("파일 목록과 상세" 참고). Google Drive 에만 있으면 이어서 부르는 `/download` 가 기록하므로 여기서는 남기지 않는다.
    - 502 는 Google Drive 의 접근 토큰을 갱신하지 못했을 때다. 파일이 실제로 있는지는 `/download` 에서만 알 수 있다.
    - R2 가 내려받기용 머리글의 덮어쓰기를 지원하는지 문서에서 확인하지 못했다. 배포하기 전에 실제 R2 로 시험하고, 안 되면 `/download` 주소를 준다.
    - 상세 응답의 `url` 규칙은 원본 storage 가 쓰므로 바꾸지 않는다.
- 시험할 것:
    - [ ] 한글, 공백, 따옴표가 든 이름으로 저장된다
    - [ ] 텍스트와 이미지가 화면에 열리지 않고 저장된다
    - [ ] Google Drive 에만 있는 파일을 받을 수 있다
    - [ ] 저장된 곳이 없는 파일과 남의 파일은 정해진 오류를 준다

### 파일의 수정 시각

- 고치는 주소: `GET /api/drive/assets/{id}`, `GET /api/drive/assets/{id}/download`, `POST /api/drive/lifecycle/evict-r2`, `POST /api/drive/lifecycle/auto-promote`
- 권한: 그대로
- 입력: 그대로
- 출력: 그대로. 조회와 보관 위치 이동은 `updated_at` 을 바꾸지 않는다
- 스키마 변경: 없음
- 쓰는 화면: storage 의 수정일 표시(`storage-17`)와 수정일 정렬
- 고칠 파일: `src/drive/asset.rs`, `src/drive/lifecycle.rs`, `tools/compare/src/cases/drive.ts`
- 시험할 것:
    - [ ] 상세를 열면 마지막 조회 시각과 조회 수만 바뀐다
    - [ ] 이름을 바꾸면 `updated_at` 이 바뀐다
    - [ ] 보관 위치를 옮긴 뒤 `updated_at` 이 그대로다

### 끊긴 업로드 정리와 사용량

- 새로 만드는 주소: `GET /api/drive/lifecycle/clean-uploads`, `POST /api/drive/lifecycle/clean-uploads`
- 고치는 주소: `GET /api/drive/quota`, `POST /api/drive/assets/prepare`
- 권한: 정리는 정기 작업용 비밀 값, 나머지는 로그인한 본인
- 입력: 없음
- 출력: 정리는 `{ cleaned }`. 사용량에서 실패한 행과 24시간이 지난 준비 중, 올리는 중 행을 뺀다. 24시간이 지난 올리는 중 행은 목록에서 숨기고 같은 파일을 다시 올릴 수 있게 한다. 정리는 24시간이 지난 실패, 준비 중, 올리는 중 행을 한 번에 500개까지 지운다
- 스키마 변경: 없음
- 쓰는 화면: storage 의 용량 막대, 끊긴 파일 다시 올리기(`storage-10`), `gumyo.net/manage/drive/assets` 의 사용량
- 고칠 파일: 새 파일 `src/drive/status.rs`, `src/drive/usage.rs`. `src/drive/upload.rs`, `src/drive/lifecycle.rs`, `src/routes/drive/lifecycle.rs`, `src/routes/drive/mod.rs`
- 구현할 때:
    - 목록에서 숨기는 10분을 삭제 기준으로 쓰지 않는다. 큰 파일은 전송하는 내내 준비 중 상태다.
    - 목록, 사용량, 정리의 조건은 `src/drive/status.rs` 한 곳에 있다.
    - 지울 업로드는 토큰을 먼저 지워 그 뒤에 끝낼 수 없게 한다. 저장소에서 지우지 못한 행은 남기고 다음에 다시 지운다.
    - 올리는 중에 지운 업로드는 `upload_status` 가 `deleted` 이고, 저장이 끝나거나 하루가 지나면 파일과 함께 지운다. 이 값은 어느 응답에도 나오지 않는다. 화면에서는 지운 파일과 같은 404 다.
    - 정기 작업에 이 주소를 하루에 한 번 부르도록 더한다.
- 시험할 것:
    - [ ] 상태와 시각을 바꾼 행마다 합계가 맞다
    - [ ] 20분째 전송 중인 행이 지워지지 않는다
    - [ ] 정리할 때 R2 의 파일도 지운다
    - [ ] 비밀 값이 없으면 401 이다

## 2순위. 관리 화면에 반드시 필요한 것

hub 의 화면을 대신하려면 있어야 한다. SQL 은 대부분 `src/pages/admin` 에 있으므로 도메인 코드로 옮겨 쓴다.

| 항목 | 쓰는 사이트 | 스키마 변경 | 상태 |
| --- | --- | --- | --- |
| 내 현황 | gumyo | 없음 | 구현됨 |
| 관리 현황 | gumyo | 없음 | 구현됨 |
| 사용자 관리 | gumyo | 없음 | 구현됨 |
| 역할 변경 | gumyo | 없음 | 구현됨 |
| 세션 관리 | gumyo | 없음 | 구현됨 |
| API 토큰 관리 | gumyo | 없음 | 구현됨 |
| 내 토큰과 키의 폐기 | gumyo | 없음 | 구현됨 |
| 이벤트 로그 | gumyo | 없음 | 구현됨 |
| 이벤트 로그 집계 | gumyo | 없음 | 구현됨 |
| metrics 관리 | gumyo | 없음 | 구현됨 |
| 글 목록의 정렬과 revision | gumyo | 없음 | 구현됨 |
| 댓글 관리 | gumyo | 없음 | 구현됨 |
| 블로그 이미지 관리 | blog, gumyo | 없음 | 구현됨 |
| 블로그 로그 관리 | gumyo | 없음 | 구현됨 |
| 일정 검색 | calendar, gumyo | 없음 | 구현됨 |
| 캘린더 구독 | calendar, gumyo | 없음 | 구현됨 |
| 캘린더 관리 | gumyo | 없음 | 구현됨 |
| 폴더 전체 조회 | gumyo, storage | 없음 | 구현됨 |
| 드라이브 관리 | gumyo | 없음 | 구현됨 |
| 메일 계정 관리 | gumyo | 없음 | 구현됨 |
| 메일 동기화 기록 관리 | gumyo | 없음 | 구현됨 |
| 올린 첨부 관리 | gumyo | 없음 | 구현됨 |
| 내가 올린 첨부 | gumyo | 없음 | 구현됨 |
| 내 메일 동기화 상태와 기록 | gumyo | 없음 | 구현됨 |
| Spotify 관리 | gumyo | 없음 | 구현됨 |
| 날씨 키와 호출 기록 관리 | gumyo | 없음 | 구현됨 |
| AI 관리 | gumyo | 없음 | 구현됨 |

### 내 현황

- 새로 만드는 주소: `GET /api/me/overview`
- 권한: 로그인한 본인
- 입력: 없음
- 출력: `{ services: { ai, spotify, googleMail }, ai: [{ id, provider, status, statusDetail }], mail: [{ id, email, isActive, lastSyncAt, lastSyncStatus }], drive: { used, total }, counts: { apiTokens, weatherKeys, spotifyKeys, widgetTokens, spotifyAccounts, events, calendarGroups, folders, assets, resumes }, expiring: [{ kind, id, name, expiresAt }] }`. `services` 의 값은 `{ isConfigured }` 다. `expiring` 의 `kind` 는 `apiToken`, `weatherKey`, `spotifyKey` 다
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/manage`, `/manage/connections/ai`, `/manage/connections/spotify` 의 설정 안내
- 고칠 파일: `src/routes/me.rs`. 구성 여부는 `Ai::is_configured`, `Spotify::is_configured`, `Mail::is_google_configured` 를 쓴다
- 구현할 때:
    - 이름, 역할, 시간대는 넣지 않는다. 세션 조회가 준다.
    - 다시 인증해야 하는 AI 연결을 정상으로 세지 않는다.
    - `expiring` 은 앞으로 14일 안에 끝나는 것이고 이미 끝난 것은 넣지 않는다. 날짜는 상수다.
- 시험할 것:
    - [ ] 연결이 하나도 없는 사용자도 200 이다
    - [ ] AI 가 구성되지 않은 hub 에서 `isConfigured` 가 `false` 다
    - [ ] 만료가 가까운 키만 `expiring` 에 있다
    - [ ] 남의 데이터가 섞이지 않는다

### 관리 현황

- 새로 만드는 주소: `GET /api/admin/dashboard`
- 권한: `dashboard:read` (admin, editor, operator). 항목은 자원별 권한으로 거른다
- 입력: 없음
- 출력: `{ counts: { users, posts, comments, messages, mailAccounts, spotifyAccounts, events, resumes, apiTokens }, todo: [{ kind, count }], sessions: { active }, drive: { assets, bytes }, weather: { requests24h, failed24h }, logs: { events24h, errors24h, unresolved }, requestsByHour?: [{ hour, count, errorCount }] }`. `kind` 는 `unresolvedErrors`(미해결 오류), `failedMailSyncs`(실패한 메일 동기화), `aiReauth`(다시 인증할 AI 연결), `weatherKeysNearLimit`(한도에 가까운 날씨 키), `scheduledPosts`(예약 글)다
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/admin`
- 고칠 파일: 새 파일 `src/routes/admin/dashboard.rs`, `src/logs/request.rs`. SQL 은 `src/pages/admin/dashboard.rs` 에서 옮긴다
- 구현할 때:
    - 볼 권한이 없는 항목은 응답에서 뺀다. `counts` 와 `todo` 에는 볼 수 있는 것만 있고, `sessions`, `drive`, `weather`, `logs` 도 통째로 빠질 수 있다. `todo` 는 0건인 항목도 준다.
    - 세션은 살아 있는 것만 센다.
    - `requestsByHour` 는 요청 기록에서 읽고 `log:read` 가 있는 사람에게만 준다. `hour` 는 `2026-01-01T15:00:00.000Z` 모양의 시작 시각이다. 지금 시간까지 24시간이고 요청이 없는 시간은 빠진다.
    - `unresolvedErrors` 는 ERROR 이상인 미해결 기록, `failedMailSyncs` 는 마지막 동기화가 실패한 켜진 계정, `weatherKeysNearLimit` 는 최근 24시간에 한도의 80% 이상을 쓴 유효한 키의 수다.
    - `scheduledPosts` 는 `GET /api/blog/posts?status=scheduled` 의 전체 수와 같다. 숨긴 글은 빼고, 공개로 표시했지만 공개 시각이 없는 글은 넣는다.
    - 최근 가입한 사용자와 최근 오류는 "사용자 관리" 와 "이벤트 로그" 의 목록을 쓴다.
- 시험할 것:
    - [ ] 역할마다 받은 항목이 권한과 같다
    - [ ] 만료된 세션이 수에 들어가지 않는다
    - [ ] 기간의 경계에 있는 기록을 두 번 세지 않는다

### 사용자 관리

- 새로 만드는 주소: `GET /api/admin/users`, `GET /api/admin/users/{id}`, `PATCH /api/admin/users/{id}`
- 권한: `user:list`, `user:get`, `user:update` (admin)
- 입력: 목록은 `q`(이메일과 이름), `role`, `banned`, `page`, `limit`, `sort`(`createdAt`, `email`, `name`, `storageUsed`), `order`. 수정은 `{ storageQuotaBytes }`(0 이상 정수)
- 출력: 목록은 쪽 목록 `{ id, email, name, image, roles, banned, banReason, banExpires, timezone, storageQuotaBytes, storageUsedBytes, lastSessionAt, createdAt }`. 상세는 `{ user, accounts, usage }`. `user` 는 목록의 필드에 `emailVerified` 와 `updatedAt` 을 더한다. `accounts` 는 `[{ id, providerId, accountId, createdAt }]`, `usage` 는 `{ storageUsedBytes, mailAccounts, events, assets, comments }` 다. 수정은 상세의 `user` 와 같은 모양. 없으면 404
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/admin/users`, `/admin/users/[userId]`
- 고칠 파일: 새 파일 `src/routes/admin/users.rs`. SQL 은 `src/pages/admin/identity.rs` 에서 옮긴다
- 구현할 때:
    - `/api/auth/admin/list-users` 는 better-auth 와 맞춘 주소라 바꾸지 않는다. `/api/blog/admin/users` 는 이 레포에 쓰는 곳이 없고 `gumyo.net` 에서만 열린다. 외부 앱까지 확인한 뒤 지울지 정한다.
    - 세션은 "세션 관리" 를 `userId` 로 불러 따로 읽는다.
    - 시간대는 보여 주기만 한다. 바꾸는 입력을 받지 않는 이유는 "받아들이지 않은 제안" 에 있다.
    - 차단, 해제, 세션 모두 끊기는 있는 `/api/auth/admin/*` 를 쓴다.
    - `lastSessionAt` 은 관리자가 대신 본 세션을 뺀 마지막 접속이다. 역할이 없는 사용자의 `roles` 는 `["user"]` 이고 `role=user` 로 찾아진다.
- 시험할 것:
    - [ ] 빈 값, 음수, 숫자가 아닌 한도는 400 이고 한도가 0 으로 바뀌지 않는다(`hub-11`)
    - [ ] 쓴 용량이 "끊긴 업로드 정리와 사용량" 과 같은 조건으로 계산된다
    - [ ] 역할이 여러 개인 사용자가 `role` 조건에 걸린다
    - [ ] 연결 계정의 토큰이 응답에 없다

### 역할 변경

- 고치는 주소: `POST /api/auth/admin/set-role`, `POST /api/auth/admin/update-user`, `POST /api/auth/admin/ban-user`, `POST /api/auth/admin/remove-user`, `DELETE /api/blog/admin/users/{id}`
- 권한: `user:set-role`, `user:update`, `user:ban`, `user:delete` (admin)
- 입력: 그대로
- 출력: 그대로. 마지막 admin 의 역할을 빼거나, 차단하거나, 지우는 요청은 409 `LAST_ADMIN` 이다. `DELETE /api/blog/admin/users/{id}` 는 자기 자신이면 400(`id`, `invalid_value`)이고, 없는 사용자는 전처럼 200 이다
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/admin/users/[userId]`
- 고칠 파일: `src/auth/admin.rs`, `src/routes/blog/admin/users.rs`, `src/error.rs`
- 구현할 때:
    - `/api/auth/admin/*` 의 오류는 봉투 없이 `{ message, code }` 다. blog 의 경로에는 봉투가 있다.
    - 차단된 관리자는 남은 관리자로 세지 않는다. 기간이 끝난 차단은 차단으로 보지 않는다.
- 시험할 것:
    - [ ] admin 이 한 명이면 거절되고 두 명이면 된다
    - [ ] 동시에 두 admin 의 역할을 빼도 한 명은 남는다
    - [ ] 여러 역할을 한 번에 저장한다

### 세션 관리

- 새로 만드는 주소: `GET /api/admin/sessions`, `DELETE /api/admin/sessions/{id}`
- 권한: `session:list`, `session:revoke` (admin)
- 입력: `q`(이메일), `userId`, `state`(`active`, `expired`, `all`. 기본 `active`), `page`, `limit`, `sort`(`createdAt`, `updatedAt`, `expiresAt`), `order`
- 출력: 쪽 목록 `{ id, userId, userEmail, ipAddress, userAgent, impersonatedBy, createdAt, updatedAt, expiresAt, isCurrent }`. 끊기는 `{ id, userId }`. 없으면 404
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/admin/sessions`, `/admin/users/[userId]`
- 고칠 파일: 새 파일 `src/routes/admin/sessions.rs`. SQL 은 `src/pages/admin/identity.rs` 에서 옮긴다
- 구현할 때:
    - 응답에 세션 토큰을 싣지 않고, 끊을 때는 세션의 `id` 를 쓴다.
    - 같은 세션을 동시에 끊으면 한 요청만 200 이고 나머지는 404 다.
- 시험할 것:
    - [ ] 기본 목록에 만료된 세션이 없다
    - [ ] 지금 쓰는 세션에 `isCurrent` 가 있다
    - [ ] 끊은 세션으로 부르면 401 이다
    - [ ] 응답에 토큰이 없다

### API 토큰 관리

- 새로 만드는 주소: `GET /api/admin/api-tokens`, `DELETE /api/admin/api-tokens/{id}`
- 권한: `api-token:read`, `api-token:delete` (admin)
- 입력: `q`(이메일과 이름), `userId`, `state`(`active`, `expired`), `page`, `limit`
- 출력: 쪽 목록 `{ id, userId, userEmail, name, expiresAt, lastUsedAt, createdAt }`. 폐기는 `{ id }`. 없으면 404
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/admin/api-tokens`
- 고칠 파일: 새 파일 `src/routes/admin/api_tokens.rs`
- 시험할 것:
    - [ ] 다른 사용자의 토큰을 폐기하면 그 사용자의 목록에서 사라진다
    - [ ] 응답에 토큰과 해시가 없다

### 내 토큰과 키의 폐기

- 새로 만드는 주소: `DELETE /api/auth/token/{id}`
- 고치는 주소: `GET /api/auth/token`, `DELETE /api/weather/keys/{id}`, `PATCH /api/weather/keys/{id}/limit`, `DELETE /api/spotify/keys/{id}`, `DELETE /api/spotify/widget-tokens/{id}`, `PATCH /api/spotify/widget-tokens/{id}/active`
- 권한: 로그인한 본인. 날씨 키의 한도 변경은 `weather:write` (admin, operator)
- 입력: 그대로
- 출력: 토큰 목록에 `expiresAt` 을 더한다. 토큰 폐기는 `{ deleted: true }`. 나머지 응답은 그대로이고, 대상이 없거나 본인 것이 아니면 404 다
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/manage/keys`, `/admin/weather/keys`
- 고칠 파일: `src/routes/api_tokens.rs`, `src/api_token.rs`, `src/weather/key.rs`, `src/routes/weather/mod.rs`, `src/spotify/key.rs`
- 구현할 때:
    - 토큰 원문으로 폐기하는 지금의 `DELETE /api/auth/token` 은 남긴다.
    - 날씨 키와 Spotify 키의 404 는 `NOT_FOUND` 로, 위젯 토큰은 있는 코드 `SPOTIFY_WIDGET_TOKEN_NOT_FOUND` 로 답한다.
- 시험할 것:
    - [ ] 같은 것을 두 번 폐기하면 두 번째는 404 다
    - [ ] 남의 id 는 404 이고 그대로 남아 있다
    - [ ] 만료가 없는 토큰의 `expiresAt` 은 `null` 이다

### 이벤트 로그

- 새로 만드는 주소: `GET /api/logs/{id}`
- 고치는 주소: `GET /api/logs`
- 권한: `log:read` (admin, operator)
- 입력: 지금 조건에 `state`(`resolved`, `unresolved`), `source`, `path`, `userId` 를 더한다. `limit`(1~500)과 `offset` 은 그대로다
- 출력: 목록은 그대로. 한 건은 목록의 항목과 같은 모양이다. 없으면 404 `LOG_EVENT_NOT_FOUND`
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/admin/logs`, `/admin/logs/[eventId]`, `/admin/users/[userId]` 의 실패한 요청
- 고칠 파일: `src/routes/logs.rs`, `src/logs/event.rs`, `src/middleware/log_capture.rs`
- 구현할 때:
    - 실패한 요청을 기록할 때 `details` 에 `userId` 를 남긴다. `path` 와 `userId` 조건은 `details` 를 읽는다. 색인이 없으므로 두 조건에는 `from` 이 필수이고 없으면 400(`from`, `required`)이다.
    - `path` 는 경로의 일부로도 찾는다. `userId` 는 이 기능을 배포한 뒤에 생긴 기록에만 있고, `/api/auth/*` 의 기록에는 없다.
    - `to` 에 날짜만 오면 그날 끝까지 찾는다.
    - 있는 조건 `unresolved` 는 남긴다.
- 시험할 것:
    - [ ] 해결된 것만 볼 수 있다
    - [ ] `to` 로 고른 날의 기록이 들어 있다
    - [ ] 기간 없이 `path` 만 보내면 400 이다
    - [ ] 상세에서 본 상관 ID 로 이어진 기록을 찾는다

### 이벤트 로그 집계

- 새로 만드는 주소: `GET /api/logs/stats`
- 권한: `log:read` (admin, operator)
- 입력: `groupBy`(`hour`, `service`, `errorCode`. 필수), `from`, `to`(선택)
- 출력: `[{ key, count, errorCount, firstAt, lastAt }]`
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/admin` 의 시간별 오류, `/admin/logs` 의 같은 오류 묶어 보기와 서비스 선택지
- 고칠 파일: `src/routes/logs.rs`, `src/logs/event.rs`
- 구현할 때:
    - `hour` 의 `key` 는 `2026-01-01T15:00:00.000Z` 모양의 시작 시각이고 시간 순서로 준다. 나머지는 많은 것부터 준다.
    - UTC 의 정시로 묶는다. 30분 단위로 어긋나는 시간대에서는 경계가 맞지 않는다.
- 시험할 것:
    - [ ] 묶은 수의 합이 같은 기간의 목록 전체 수와 같다
    - [ ] 시간의 경계가 화면의 시간대와 맞는다
    - [ ] 기록이 없는 기간은 빈 배열이다

### metrics 관리

- 고치는 주소: `GET /api/metrics/tokens`, `POST /api/metrics/tokens`, `DELETE /api/metrics/tokens/{id}`, `GET /api/metrics/devices`, `GET /api/metrics/logs`, `GET /api/metrics/series`
- 권한: admin 범위의 metrics 토큰, 또는 로그인한 사용자의 `metrics:read`, `metrics:write`, `metrics:delete` (admin, operator)
- 입력: 그대로
- 출력: 그대로
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/admin/metrics/tokens`
- 고칠 파일: `src/routes/metrics.rs`
- 구현할 때:
    - 토큰을 보내면 로그인과 관계없이 토큰으로 판단한다. 토큰 머리글이 없으면 로그인한 사용자의 권한을 보고, 권한이 없으면 403 `FORBIDDEN`, 끝난 세션이면 401 `UNAUTHORIZED` 다. 토큰도 로그인 쿠키도 없으면 전처럼 401 `METRICS_TOKEN_INVALID` 다.
    - 세션으로 여는 요청은 "공통 규칙" 의 출처 규칙을 따른다. 토큰으로 부르는 수집기는 그대로 통과한다.
    - 발급한 토큰의 원문은 발급 응답에서 한 번만 준다.
- 시험할 것:
    - [ ] 세션으로 admin 과 operator 는 되고 editor 는 403 이다
    - [ ] 허용하지 않은 출처의 요청은 거절된다
    - [ ] 토큰으로 부르는 수집기가 그대로 동작한다
    - [ ] 수집 저장소가 구성되지 않았으면 503 이고 화면이 안내한다

### 글 목록의 정렬과 revision

- 고치는 주소: `GET /api/blog/posts`
- 권한: 공개. 관리용 결과는 `post:read` (admin, editor)
- 입력: 지금 조건에 `sort`(`createdAt`, `publishedAt`, `updatedAt`, `views`)와 `order`(기본 `desc`)를 더한다. `status` 와 `isHide` 를 함께 적용한다
- 출력: `post:read` 가 있는 사람에게만 항목에 `revision` 을 더한다. 편집기가 받는 값과 같은 문자열이다
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/admin/blog/posts`
- 고칠 파일: `src/blog/post.rs`, `src/routes/blog/posts.rs`
- 구현할 때:
    - `sort` 가 없으면 `order` 를 무시하고 지금의 순서를 유지한다. 발행 시각이 없는 글은 `sort=publishedAt` 의 내림차순에서 맨 뒤, 오름차순에서 맨 앞에 온다.
    - 원본은 `status` 가 있으면 `isHide` 를 무시한다. 의도한 차이다.
    - 공개, 숨김, 고정, 댓글 받기, 삭제는 있는 API 로 충분하다.
    - 상태별 개수는 있는 `GET /api/blog/admin/posts/counts` 를 쓴다.
- 시험할 것:
    - [ ] 초안이 만든 날짜 순서에 맞게 나온다
    - [ ] 방문자의 응답과 기본 정렬이 그대로다
    - [ ] 옛 `revision` 으로 저장하면 409 다

### 댓글 관리

- 고치는 주소: `GET /api/blog/admin/comments`
- 권한: `comment:read` (admin, editor)
- 입력: `page`, `limit`, `q`(본문), `postId`, `userId`, `isHide`. `page` 가 있을 때만 쪽 목록을 준다
- 출력: 쪽 목록 `{ commentId, postId, postTitle, userId, userName, userEmail, comment, isHide, isModerated, isSecret, createdAt, updatedAt }`. `postTitle` 과 `userEmail` 은 글이나 사용자가 없으면 `null` 이다. `page` 없이 부르면 전의 `{ comments }` 를 주고, `page` 없이 다른 조건만 보내면 400(`page`, `required`)이다
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/admin/blog/comments`
- 고칠 파일: `src/routes/blog/admin/comments.rs`, `tools/compare/src/cases/blog-posts.ts`
- 구현할 때:
    - `isModerated` 는 관리자의 숨김, `isSecret` 은 작성자의 비밀 설정이다. `isHide` 는 둘 중 하나라도 참이면 참이고, 입력의 `isHide` 도 같은 뜻으로 거른다.
    - 숨김과 삭제는 있는 API 를 쓴다. `isSecret` 이 참이면 관리자가 다시 보여도 공개되지 않으므로 화면이 그렇게 알린다.
- 시험할 것:
    - [ ] 조건마다 전체 수가 맞다
    - [ ] 작성자가 탈퇴한 댓글과 글이 지워진 댓글도 오류 없이 나온다

### 블로그 이미지 관리

- 새로 만드는 주소: `GET /api/blog/admin/images`, `DELETE /api/blog/admin/images/{id}`, `GET /api/blog/images/{id}`
- 권한: `image:read`, `image:delete` (admin, editor)
- 입력: 목록은 `q`(키), `usage`(`all`, `post`, `message`, `unused`), `page`, `limit`. 삭제는 쿼리 `force`(선택)
- 출력: 목록은 쪽 목록 `{ id, r2Key, url, bucket, mimeType, sizeBytes, width, height, uploadedBy, usedBy: { posts: [{ postId, title, isDraft }], messageCount }, createdAt }`. `uploadedBy` 는 `{ id, email }` 또는 `null` 이고, 사용자가 없으면 `email` 이 `null` 이다. 삭제는 `{ id }`. 쓰는 곳이 있고 `force` 가 없으면 409 `BLOG_IMAGE_IN_USE`. 한 건 조회는 있는 `GET /api/blog/images` 의 항목과 같은 모양이고, 없으면 404 `NOT_FOUND`
- 스키마 변경: 없음. 글이 늘어 느려지면 글과 이미지를 잇는 테이블을 검토한다
- 쓰는 화면: `gumyo.net/admin/blog/images`. blog 편집기의 그림 격자와 삭제 창. 편집기와 로그 작성기는 올린 직후 한 건 조회로 확인한다
- 고칠 파일: `src/routes/blog/images.rs`, `src/routes/blog/admin/images.rs`, `src/error.rs`, `src/listing.rs`
- 구현할 때:
    - 있는 `GET /api/blog/images` 와 `DELETE /api/blog/images/{id}` 는 원본 blog 가 쓰므로 바꾸지 않는다. 새 앱의 목록과 삭제는 관리용 경로만 쓴다.
    - 관리자는 예전 형식의 키를 가진 그림도 지울 수 있다. 저장소에서 지우지 못하면 행을 남긴다.
    - 사용처는 한 쪽의 키를 공개본과 작업본의 본문에서 한 번에 찾는다. 상세 조회를 따로 만들지 않고 목록의 `usedBy` 를 쓴다.
    - 한 건 조회는 업로드한 뒤 목록을 다시 받아 확인하던 일을 대신한다.
    - `isDraft` 는 그림이 작업본에만 있다는 뜻이다. 공개본과 작업본에 모두 있으면 `false` 이고 글 하나는 한 번만 나온다. `title` 은 공개본의 제목이다.
    - `messageCount` 는 되돌릴 수 있는 지운 로그도 센다. 그래서 그런 그림의 삭제도 409 다.
    - 키에 공백, 한글, `%` 같은 글자가 있으면 주소에 인코딩되어 들어간 것도 찾는다.
- 시험할 것:
    - [ ] 공개본만, 작업본만, 블로그 로그만 쓰는 그림의 사용처가 맞다
    - [ ] `unused` 로 볼 때 쪽수가 맞다
    - [ ] 확인과 삭제 사이에 글에 넣은 그림은 409 다
    - [ ] 예전 키의 그림이 지워진다
    - [ ] 방금 올린 그림과 로그에 붙은 그림을 한 건 조회로 읽는다

### 블로그 로그 관리

- 새로 만드는 주소: `GET /api/blog/admin/messages`, `GET /api/blog/admin/messages/{id}`, `DELETE /api/blog/admin/messages/{id}`, `POST /api/blog/admin/messages/{id}/restore`
- 권한: `message:read`, `message:delete`, `message:write` (admin, editor)
- 입력: 목록은 `q`(본문), `userId`, `deleted`(`exclude`, `include`, `only`), `kind`(`post`, `reply`, `retweet`), `page`, `limit`
- 출력: 목록은 쪽 목록 `{ id, userId, userName, userEmail, body, replyToId, retweetOfId, likeCount, bookmarkCount, imageCount, createdAt, updatedAt, deletedAt }`. 상세는 `images`, `likes`, `bookmarks`, `original` 을 더한다. `likes` 와 `bookmarks` 는 `{ userId, userName, userEmail, createdAt }` 의 최근 100개까지다. `original` 은 원글 `{ id, userId, userName, body, createdAt, deletedAt }` 이고, 원글이 없거나 완전히 지워졌으면 `null` 이다. 삭제는 `{ id, deletedAt }`, 되돌리기는 `{ id, deletedAt: null }`. 없으면 404
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/admin/messages`, `/admin/messages/[messageId]`
- 고칠 파일: `src/routes/blog/admin/messages.rs`, `src/routes/blog/messages.rs`. SQL 은 `src/pages/admin/messages.rs` 에서 옮긴다
- 구현할 때:
    - `kind` 는 답글과 다시 올림의 원글 id 로 정한다. 답글이면서 다시 올림이면 `reply` 다.
    - 삭제는 표시만 하고 되돌릴 수 있다. 지우지 않은 로그를 되돌리면 200 이다. 영구 삭제는 "지운 블로그 로그의 영구 삭제" 에 있다.
- 시험할 것:
    - [ ] 지운 로그를 다시 지우면 404 다
    - [ ] 되돌린 로그가 공개 목록에 다시 나온다
    - [ ] 원글이 지워진 답글의 상세가 열린다
    - [ ] 세 `kind` 의 수를 더하면 전체와 같다

### 일정 검색

- 새로 만드는 주소: `GET /api/calendar/events/search`
- 권한: 로그인한 본인
- 입력: `q`(제목, 설명, 장소. 최대 100자), `groupId`(`none` 허용), `from`, `to`, `isRecurring`, `sort`(`start`, `created`, `updated`. 기본 `start`), `order`(기본 `desc`), `page`, `limit`(1~500, 기본 20). 기간의 상한이 없다
- 출력: 쪽 목록. 항목은 일정 조회의 필드에 `nextOccurrence`(`YYYY-MM-DD` 또는 `null`), `createdAt`, `updatedAt` 을 더한다. 반복 일정은 펼치지 않고 원본 한 줄로 준다. `from` 이 `to` 보다 뒤면 400 `CALENDAR_INVALID_DATE_RANGE`
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/manage/calendar/events`, calendar 일정 검색, calendar AI 패널의 일정 문맥(`calendar-05`)
- 고칠 파일: 새 파일 `src/calendar/search.rs`. `src/routes/calendar/events.rs`, `src/routes/calendar/mod.rs`
- 구현할 때:
    - 기간이 있으면 SQL 로 후보를 좁힌 뒤, 반복 일정은 회차가 기간 안에 있는지 확인하고 쪽을 나눈다.
    - `limit` 의 상한이 큰 것은 AI 패널이 많은 일정을 한 번에 받기 때문이다.
    - `from` 과 `to` 는 저장된 시계 값과 비교한다. 화면은 시간대를 붙이지 않고 날짜만(`YYYY-MM-DD`) 보낸다. `to` 는 그날 끝까지 포함한다.
    - `nextOccurrence` 는 사용자의 시계로 지금부터 시작하는 첫 회차의 날짜다. 이미 시작한 일정은 세지 않고, 종일 일정은 그날까지 센다.
- 시험할 것:
    - [ ] 기간 밖에서 시작한 반복이 기간 안의 회차로 찾아진다
    - [ ] 끝난 반복과 모든 회차를 제외한 반복은 기간 검색에 나오지 않는다
    - [ ] 남의 그룹은 404 다
    - [ ] 쪽수와 전체 수가 맞다

### 캘린더 구독

- 새로 만드는 주소: `PATCH /api/calendar/subscription`
- 고치는 주소: `GET /api/calendar/subscription`, `POST /api/calendar/subscription`, `POST /api/calendar/subscription/regenerate`, `POST /api/calendar/subscription/regenerate-ics`
- 권한: 로그인한 본인
- 입력: 수정은 `{ name }`(1~255자). 나머지는 그대로. `POST` 의 이름도 255자를 넘으면 400(`name`, `too_long`)이다
- 출력: 모두 `{ token, icsToken, name, caldavUrl, icsUrl, isActive, lastAccessedAt, createdAt }` 를 준다. 구독이 없으면 404 `CALENDAR_SUBSCRIPTION_NOT_FOUND`
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/manage/calendar/subscription`, calendar 의 내보내기와 CalDAV 프로필 창
- 고칠 파일: `src/calendar/subscription.rs`, `src/routes/calendar/subscription.rs`, `src/config.rs`, `src/public_url.rs`
- 구현할 때:
    - `caldavUrl` 의 앞부분은 새 환경변수 `CALDAV_PUBLIC_URL` 에서 읽고, 없으면 `BASE_URL` 을 쓴다. `icsUrl` 은 항상 `BASE_URL` 이다.
    - 이미 설치된 기기의 프로필이 쓰는 CalDAV 주소는 계속 열어 둔다.
    - 관리자가 끈 구독은 다시 발급해도 켜지지 않는다. `isActive` 로 알리기만 한다.
    - 이름을 바꾸면 동기화 값(`ctag`)도 바꾼다.
- 시험할 것:
    - [ ] 환경변수가 있을 때와 없을 때 주소가 맞다
    - [ ] 끈 구독을 다시 발급하면 `isActive` 가 `false` 그대로다
    - [ ] 이름을 바꾸면 ICS 와 CalDAV 의 이름이 바뀐다
    - [ ] 원본 calendar 가 다시 발급한 응답을 읽는다

### 캘린더 관리

- 새로 만드는 주소: `GET /api/calendar/admin/events`, `GET /api/calendar/admin/groups`, `GET /api/calendar/admin/subscriptions`, `GET /api/calendar/admin/deleted-events`, `PATCH /api/calendar/admin/subscriptions/{id}`
- 권한: `calendar:read`, `calendar:write` (admin)
- 입력: 목록은 `q`, `userId`, `page`, `limit`, `order` 에 일정은 `groupId`, `status`, `from`, `to`, 구독은 `isActive`, 삭제 기록은 `from`, `to` 를 더한다. 삭제 기록의 `limit` 은 1~200 이고 기본은 30 이다. 수정은 `{ isActive }`
- 출력: 일정 `{ uid, userId, userEmail, timezone, title, startDate, endDate, startTime?, endTime?, isAllDay, status, isRecurring, groupId, groupName, groupColor, createdAt, updatedAt }`. 그룹 `{ id, userId, userEmail, name, color, sortOrder, isVisible, eventCount, createdAt, updatedAt }`. 구독 `{ id, userId, userEmail, name, isActive, lastAccessedAt, createdAt, updatedAt }`. 삭제 기록 `{ uid, userId, userEmail, deletedAt }`. 모두 쪽 목록이다. 수정은 `{ id, isActive }`. 없으면 404 `CALENDAR_SUBSCRIPTION_NOT_FOUND`
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/admin/calendar/events`, `groups`, `subscriptions`, `deleted`
- 고칠 파일: 새 파일 `src/calendar/admin.rs`, `src/routes/calendar/admin.rs`. SQL 은 `src/pages/admin/calendar.rs` 에서 옮긴다
- 구현할 때:
    - 날짜와 시각은 저장된 시계 값을 나눠 준다. 화면은 시간대를 바꾸지 않고 사용자의 시간대를 함께 적는다.
    - 설명과 장소, 구독 토큰은 싣지 않는다.
    - 꺼진 구독을 켜면 토큰 두 개를 새로 만든다. 이미 켜진 구독을 켜는 요청은 토큰을 바꾸지 않는다.
    - `q` 는 일정은 제목, 그룹은 이름, 구독은 이름과 이메일, 삭제 기록은 `uid` 에서 찾는다.
    - 일정의 `status` 는 일정 조회처럼 소문자로 주고, 거르는 입력은 다른 입력처럼 대문자(`CONFIRMED`)로 받는다.
    - 일정의 `from`, `to` 는 저장된 시계 값과 비교한다. 화면은 시간대를 붙이지 않고 날짜만(`YYYY-MM-DD`) 보낸다. 삭제 기록의 `from`, `to` 는 실제 시각이므로 한국 시각의 하루 시작과 끝을 계산해 보낸다.
- 시험할 것:
    - [ ] 시간대가 다른 사용자의 일정 시각이 저장된 값 그대로다
    - [ ] 종일 일정에 시각이 없다
    - [ ] 껐다 켠 구독의 예전 주소로는 열리지 않는다
    - [ ] 실패 기록에 이 경로가 가려지지 않고 남는다

### 폴더 전체 조회

- 고치는 주소: `GET /api/drive/folders?scope=all`
- 권한: 로그인한 본인
- 입력: `scope=all`(선택). 없으면 지금의 `parentId` 조회다
- 출력: `[{ id, userId, parentId, name, createdAt, updatedAt, assetCount, sizeBytes }]`. 개수와 용량은 바로 아래 파일만 센다
- 스키마 변경: 없음
- 쓰는 화면: storage 폴더 트리, 경로 표시, 이동할 폴더 고르기, 폴더 삭제 안내(`storage-18`), `gumyo.net/manage/drive/folders`
- 고칠 파일: `src/drive/folder.rs`, `src/routes/drive/folders.rs`
- 구현할 때:
    - 하위까지 더한 수는 화면이 `parentId` 로 계산한다.
    - 파일 개수에는 파일 목록과 같은 숨김 조건을 쓴다.
    - 이름 순서로 준다.
- 시험할 것:
    - [ ] 5단 폴더의 관계가 맞다
    - [ ] 빈 폴더는 0 이다
    - [ ] `scope` 와 `parentId` 를 함께 보내면 400 이다
    - [ ] 기존 조회의 응답이 그대로다

### 드라이브 관리

- 새로 만드는 주소: `GET /api/drive/admin/assets`, `GET /api/drive/admin/folders`, `GET /api/drive/admin/lifecycle-logs`, `DELETE /api/drive/admin/assets/{id}`
- 권한: `drive:read`, `drive:delete` (admin)
- 입력: 파일은 `q`(이름), `userId`, `folderId`(`root` 허용), `tier`(`L1`, `L3`), `status`, `mimeType`, `sort`(`createdAt`, `name`, `size`, `accessCount`, `lastViewedAt`), `order`. 폴더는 `q`, `userId`, `parentId`. 이동 기록은 `assetId`, `userId`, `action`, `from`, `to`. 모두 `page`, `limit` 을 받고, 이동 기록의 `limit` 은 1~200, 기본 30 이다. `from` 과 `to` 는 기간이다
- 출력: 파일 `{ id, userId, userEmail, originalName, mimeType, kind, sizeBytes, folderId, folderName, storageTiers, uploadStatus, isPublic, accessCount, lastViewedAt, createdAt }`. 폴더 `{ id, userId, userEmail, name, parentId, path: [{ id, name }], assetCount, totalBytes, createdAt }`. 이동 기록 `{ id, assetId, originalName, userId, userEmail, action, fromTier, toTier, reason, createdAt }`. 모두 쪽 목록이다. 삭제는 `{ id }`. 없으면 404 `DRIVE_ASSET_NOT_FOUND`
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/admin/drive/assets`, `folders`, `lifecycle-logs`
- 고칠 파일: 새 파일 `src/drive/admin.rs`, `src/routes/drive/admin.rs`. `src/drive/asset.rs`. SQL 은 `src/pages/admin/drive.rs` 에서 옮긴다
- 구현할 때:
    - `storageTiers` 는 본인용과 같은 문자열(`L1,L3`)이다. `tier` 조건은 두 곳에 있는 파일도 찾는다.
    - 미리 보기와 내려받기 주소는 주지 않는다.
    - 삭제는 있는 `Drive::delete_asset_of_anyone` 을 쓴다. 공개 파일을 저장소에서 지우지 못하면 본인용 삭제처럼 500 이고 파일이 남는다.
    - `kind` 는 본인용 목록과 같은 규칙으로 정한다. 폴더의 `path` 는 그 폴더 자신으로 끝나고, 폴더마다 조회하지 않고 한 번에 구한다.
    - 파일 목록에는 끝나지 않은 업로드도 모두 나온다. 폴더의 개수와 용량도 그것을 센다. 그래서 본인이 보는 수보다 클 수 있다.
- 시험할 것:
    - [ ] 두 곳에 있는 파일이 `L1` 과 `L3` 조건에 모두 나온다
    - [ ] 폴더에서 파일 목록으로 넘어간 결과가 그 폴더의 파일과 같다
    - [ ] 삭제하면 저장소의 파일과 이동 기록도 지워진다
    - [ ] 없는 파일의 삭제는 404 다

### 메일 계정 관리

- 새로 만드는 주소: `GET /api/mail/admin/accounts`, `GET /api/mail/admin/accounts/{id}`, `PATCH /api/mail/admin/accounts/{id}`, `POST /api/mail/admin/accounts/{id}/sync`
- 권한: `mail:read`, `mail:write` (admin)
- 입력: 목록은 `q`(사용자와 계정의 이메일), `userId`, `provider`, `isActive`, `lastSyncStatus`(`pending`, `running`, `success`, `error`), `page`, `limit`. 수정은 `{ isActive }`
- 출력: 목록은 쪽 목록 `{ id, userId, userEmail, provider, email, isActive, lastSyncAt, lastSyncStatus, lastError, folderCount, messageCount, createdAt }`. 상세는 `folders: [{ id, name, type, messageCount, unreadCount, lastReceivedAt }]` 를 더한다. 수정은 `{ id, isActive }`. 동기화는 202 와 `{ accountId, state }` 이고 `state` 는 `started` 또는 `already-running` 이다. 없으면 404 `MAIL_ACCOUNT_NOT_FOUND`
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/admin/mail/accounts`, `/admin/mail/accounts/[accountId]`
- 고칠 파일: 새 파일 `src/mail/admin.rs`, `src/routes/mail/admin.rs`. `src/mail/account.rs`, `src/mail/sync.rs`, `src/mail/sending.rs`. SQL 은 `src/pages/admin/mail.rs` 에서 옮긴다
- 구현할 때:
    - 자격증명, 서버 주소, 서명은 싣지 않는다. `lastError` 는 최근 동기화 기록에서 읽고 서버 주소를 가린다.
    - 꺼진 계정은 동기화, 지난 메일 받기, 보내기, 답장, 전달을 하지 않고 409 `MAIL_ACCOUNT_INACTIVE` 로 답한다. 관리자와 본인의 요청 모두 같다. 읽음 표시, 이동, 삭제, 첨부 받기는 된다.
    - 동기화는 끝나기를 기다리지 않는다. 결과는 "메일 동기화 기록 관리" 로 확인한다.
    - 동기화는 관리자마다 분당 20회까지다.
- 시험할 것:
    - [ ] 꺼진 계정의 동기화와 발송이 거절된다
    - [ ] 동기화 중에 다시 부르면 `already-running` 이다
    - [ ] 폴더별 건수가 메일 목록의 전체 수와 같다
    - [ ] 오류 문장에 서버 주소가 없다

### 메일 동기화 기록 관리

- 새로 만드는 주소: `GET /api/mail/admin/sync-logs`, `GET /api/mail/admin/sync-sessions`
- 권한: `mail:read` (admin)
- 입력: `accountId`, `userId`, `status`(기록은 `running`, `success`, `error`, 지난 메일 받기는 `running`, `paused`, `completed`, `error`), `syncType`(`incremental`, `folder`, `historical`), `from`, `to`, `page`, `limit`(1~200, 기본 30)
- 출력: 기록 `{ id, accountId, accountEmail, userId, userEmail, folderId, folderName, syncType, status, messagesAdded, messagesUpdated, messagesDeleted, durationMs, errorMessage, startedAt, completedAt, createdAt }`. 지난 메일 받기 `{ id, accountId, accountEmail, userId, userEmail, folderId, folderName, syncType, status, isStalled, syncedCount, totalEstimate, startedAt, lastBatchAt, completedAt }`. 모두 쪽 목록이다
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/admin/mail/sync`, `/admin/mail/accounts/[accountId]`
- 고칠 파일: 새 파일 `src/mail/admin.rs`, `src/mail/sync_log.rs`, `src/routes/mail/admin.rs`. `src/mail/sync.rs`, `src/mail/text.rs`
- 구현할 때:
    - `errorMessage` 에서는 IP 주소와 서버의 이름처럼 보이는 것을 모두 가린다. 본인용 기록에서는 내부 서버의 주소와 이름만 가린다. DB 오류는 관리자와 본인 모두에게 `the messages could not be stored` 로만 보인다.
    - 실패한 기록의 `messagesAdded`, `messagesUpdated`, `messagesDeleted` 도 실제로 저장한 수다. `folderName` 은 그 계정의 폴더일 때만 나온다.
    - `isStalled` 는 끝나지 않은 작업의 마지막 처리 뒤 30분이 지났는지다. 조회할 때 상태를 바꾸지 않는다.
- 시험할 것:
    - [ ] 조회만 해도 멈춘 작업의 상태가 바뀌지 않는다
    - [ ] 30분을 막 넘긴 작업에 `isStalled` 가 있다
    - [ ] 오류 문장에 서버 주소가 없다

### 올린 첨부 관리

- 새로 만드는 주소: `GET /api/mail/admin/uploads`, `GET /api/mail/admin/uploads/summary`, `DELETE /api/mail/admin/uploads/{id}`
- 권한: `mail:read`, `mail:delete` (admin)
- 입력: `q`(파일 이름), `userId`, `olderThanDays`(1~3650), `page`, `limit`, `sort`(`createdAt`, `size`), `order`. 합계는 앞의 세 조건만 받는다
- 출력: 쪽 목록 `{ id, userId, userEmail, filename, mimeType, sizeBytes, isInline, createdAt }`. 합계 `{ count, totalBytes }`. 삭제는 `{ id }`. 없으면 404 `MAIL_UPLOAD_NOT_FOUND`
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/admin/mail/uploads`
- 고칠 파일: 새 파일 `src/mail/admin.rs`, `src/routes/mail/admin.rs`. `src/mail/upload.rs`
- 구현할 때:
    - 합계 용량은 쪽 목록의 봉투에 담을 곳이 없어 따로 준다.
    - 저장소의 키는 싣지 않는다.
    - 저장소에서 지우지 못하면 행이 남는다.
- 시험할 것:
    - [ ] 합계가 같은 조건의 목록 전체와 같다
    - [ ] 삭제하면 저장소의 파일도 지워진다

### 내가 올린 첨부

- 새로 만드는 주소: `GET /api/mail/uploads`
- 권한: 로그인한 본인
- 입력: `page`, `limit`
- 출력: 쪽 목록 `{ id, url, filename, mimeType, sizeBytes, isInline, createdAt }`
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/manage/mail/accounts` 의 올린 첨부 정리
- 고칠 파일: `src/routes/mail/uploads.rs`, `src/mail/upload.rs`
- 구현할 때:
    - 삭제는 있는 `DELETE /api/mail/uploads/{id}` 를 쓴다.
- 시험할 것:
    - [ ] 남의 첨부가 섞이지 않는다
    - [ ] 지운 첨부가 목록에서 사라진다

### 내 메일 동기화 상태와 기록

- 새로 만드는 주소: `GET /api/mail/sync/logs`
- 고치는 주소: `GET /api/mail/sync/status`
- 권한: 로그인한 본인
- 입력: 상태는 `accountId`(선택). 기록은 `accountId`(선택), `status`, `page`, `limit`
- 출력: 상태는 `accountId` 가 있으면 지금의 객체 하나에 `errorMessage`, `folderId`, `lastBatchAt`, `hasMore` 를 더해 준다. 없으면 같은 모양의 배열을 준다. 기록은 관리자용과 같은 항목에서 `userId` 와 `userEmail` 을 뺀 쪽 목록이다
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/manage/mail/sync`, `/manage/mail/accounts`
- 고칠 파일: 새 파일 `src/mail/sync_log.rs`. `src/routes/mail/sync.rs`, `src/mail/sync.rs`
- 구현할 때:
    - 외부 앱이 `accountId` 를 넣어 부르고 객체의 `historicalSync` 를 읽는다. 이 경우의 모양은 바꾸지 않는다.
    - 멈춘(`paused`) 작업은 조회만으로 실패로 바꾸지 않는다. 바꾸면 이어받을 위치를 잃는다.
    - `errorMessage` 는 가장 최근 동기화가 실패한 이유이고 성공했으면 `null` 이다.
    - `folderId`, `lastBatchAt` 은 아직 끝나지 않은 지난 메일 작업의 값이다. `hasMore` 는 그 작업을 이어받을 수 있으면 참이다.
    - `historicalSync` 에는 30분 안에 진행한 작업만 보인다. 외부 앱이 이 값이 있으면 받기를 스스로 이어 가기 때문이다. 더 오래 멈춘 작업은 위의 세 필드로 안다.
- 시험할 것:
    - [ ] 외부 앱의 요청에 `historicalSync` 가 그대로 있다
    - [ ] 30분 넘게 멈춘 작업을 조회한 뒤 이어받을 수 있다
    - [ ] 남의 계정은 404 다

### Spotify 관리

- 새로 만드는 주소: `GET /api/spotify/admin/accounts`, `GET /api/spotify/admin/keys`, `GET /api/spotify/admin/widget-tokens`, `DELETE /api/spotify/admin/keys/{id}`, `PATCH /api/spotify/admin/widget-tokens/{id}`
- 권한: `spotify:read`, `spotify:delete`, `spotify:write` (admin)
- 입력: `q`(이메일과 이름), `userId`, `page`, `limit`. 계정은 `isActive`, 키는 `accountId`, 위젯 토큰은 `accountId` 와 `isActive` 도 받는다. 수정은 `{ isActive }`
- 출력: 계정 `{ id, userId, userEmail, spotifyUserId, displayName, email, isActive, isLinked, keyCount, widgetTokenCount, createdAt, updatedAt }`. 키 `{ id, userId, userEmail, spotifyAccountId, accountName, name, expiresAt, lastUsedAt, createdAt }`. 위젯 토큰 `{ id, userId, userEmail, spotifyAccountId, accountName, name, isActive, createdAt, updatedAt }`. 모두 쪽 목록이다. 폐기는 `{ id }`, 수정은 `{ id, isActive }`. 없는 키는 404 `NOT_FOUND`, 없는 위젯은 404 `SPOTIFY_WIDGET_TOKEN_NOT_FOUND`
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/admin/spotify/accounts`, `keys`, `widget-tokens`
- 고칠 파일: 새 파일 `src/spotify/admin.rs`, `src/routes/spotify/admin.rs`. SQL 은 `src/pages/admin/spotify.rs` 에서 옮긴다
- 구현할 때:
    - 계정의 `q` 는 사용자 이메일, Spotify 이메일, 표시 이름을 찾는다. 키와 위젯의 `q` 는 사용자 이메일과 그 이름을 찾는다.
    - `accountName` 은 표시 이름이고, 없으면 `spotifyUserId` 다. `isLinked` 는 "Spotify 계정 목록" 과 같다.
- 시험할 것:
    - [ ] 같은 값으로 두 번 수정해도 결과가 같다
    - [ ] 끈 위젯의 그림 주소가 403 이다
    - [ ] 응답에 키와 토큰이 없다

### 날씨 키와 호출 기록 관리

- 새로 만드는 주소: `GET /api/weather/admin/keys`, `DELETE /api/weather/admin/keys/{id}`, `GET /api/weather/admin/logs`
- 고치는 주소: `GET /api/weather/current`, `GET /api/weather/ultra-short`, `GET /api/weather/short-term`. 호출 기록에 격자를 남기고 응답은 그대로다
- 권한: `weather:read`, `weather:delete` (admin, operator)
- 입력: 키는 `q`(이메일과 이름), `userId`, `page`, `limit`, `sort`(`createdAt`, `lastUsedAt`, `usage`), `order`. 기록은 `q`(주소), `status`, `failedOnly`, `keyId`, `userId`, `from`, `to`, `page`, `limit`
- 출력: 키 `{ id, userId, userEmail, name, dailyLimit, todayUsage, expiresAt, lastUsedAt, createdAt }`. 기록 `{ id, keyId, keyName, userId, userEmail, endpoint, nx, ny, statusCode, durationMs, errorCode, ip, createdAt }`. 모두 쪽 목록이다. 폐기는 `{ id }`. 없으면 404
- 스키마 변경: 없음. `nx` 와 `ny` 열은 이미 있다
- 쓰는 화면: `gumyo.net/admin/weather/keys`, `/admin/weather/logs`
- 고칠 파일: 새 파일 `src/weather/admin.rs`, `src/routes/weather/admin.rs`. `src/routes/weather/mod.rs`, `src/weather/key.rs`. SQL 은 `src/pages/admin/weather.rs` 에서 옮긴다
- 구현할 때:
    - `todayUsage` 는 본인용과 같은 이름이고 최근 24시간의 수다.
    - 예보를 부를 때 쓴 격자를 호출 기록에 남긴다. 예보 핸들러가 정한 격자를 응답에 붙여 두고 키를 확인하는 미들웨어가 기록한다. 예보를 받지 못한 요청에도 격자가 있고, 고치기 전의 기록에는 없다.
    - 기록의 `userEmail` 과 `ip` 는 `user:get` 이 있는 사람에게만 채운다.
    - 한도 변경은 있는 `PATCH /api/weather/keys/{id}/limit` 를 쓴다.
- 시험할 것:
    - [ ] operator 가 받은 기록의 `userEmail` 과 `ip` 가 `null` 이다
    - [ ] 좌표로 부른 요청과 지명으로 부른 요청 모두 격자가 남는다
    - [ ] 폐기한 키로 부르면 401 이다

### AI 관리

- 새로 만드는 주소: `GET /api/ai/admin/providers`, `GET /api/ai/admin/sessions`, `GET /api/ai/admin/prompts`, `PATCH /api/ai/admin/providers/{id}`, `DELETE /api/ai/admin/providers/{id}`
- 권한: `ai:read`, `ai:write`, `ai:delete` (admin)
- 입력: `q`, `userId`, `page`, `limit`. 연결은 `provider` 와 `status`, 대화는 `provider` 와 `featureKey`, 프롬프트는 `stage`, `featureKey`, `isActive` 도 받는다. 수정은 `{ status }` 이고 `active` 또는 `disabled` 다
- 출력: 연결 `{ id, userId, userEmail, provider, authType, status, statusDetail, displayName, lastUsedAt, lastRefreshedAt, modelsFetchedAt, createdAt, updatedAt }`. 대화 `{ id, userId, userEmail, provider, modelId, title, featureKey, messageCount, lastMessageAt, createdAt }`. 프롬프트 `{ id, userId, userEmail, name, description, stage, featureKey, sortOrder, isActive, createdAt, updatedAt }`. 모두 쪽 목록이다. 수정은 바뀐 연결, 삭제는 `{ deleted: true }`. 없으면 404 `AI_PROVIDER_NOT_FOUND`
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/admin/ai/providers`, `sessions`, `prompts`
- 고칠 파일: 새 파일 `src/ai/admin.rs`, `src/routes/ai/admin.rs`. `src/ai/connection.rs`. SQL 은 `src/pages/admin/ai.rs` 에서 옮긴다
- 구현할 때:
    - 자격증명, 대화 내용, 프롬프트 내용은 싣지 않는다.
    - 다시 인증해야 하는 연결을 `active` 로 바꾸면 409 `AI_PROVIDER_NEEDS_REAUTH` 로 거절한다. 이런 연결도 끌 수는 있다. 끌 때 `statusDetail` 에 이유가 남고, 이유가 남아 있으면 다시 켤 때도 409 다.
    - `q` 는 연결에서 이메일과 표시 이름, 대화에서 이메일과 제목, 프롬프트에서 이메일과 이름을 찾는다. 표시 이름이 없으면 제공자 이름을 준다.
- 시험할 것:
    - [ ] 다시 인증해야 하는 연결의 상태가 바뀌지 않는다
    - [ ] 끈 연결로 대화하면 거절된다
    - [ ] 제공자 연결이 지워진 대화도 목록에 나온다

## 3순위. 있으면 나아지는 것

없어도 화면은 동작한다. 여러 번 부르던 일을 줄이거나 안내를 정확하게 한다.

| 항목 | 쓰는 사이트 | 스키마 변경 | 상태 |
| --- | --- | --- | --- |
| 조건별 글 수 | blog | 없음 | 구현됨 |
| 태그와 카테고리 만들기 | blog, gumyo | 필요 | 구현됨 |
| 태그 이름 변경과 카테고리 삭제 | gumyo | 없음 | 구현됨 |
| 블로그 로그 목록 | blog | 느려지면 색인 | 구현됨 |
| 편집기용 글 | blog | 없음 | 구현됨 |
| 댓글의 표시와 작성 결과 | blog | 없음 | 구현됨 |
| 파일 목록과 상세 | gumyo, storage | 없음 | 구현됨 |
| 여러 파일과 폴더 처리 | gumyo, storage | 없음 | 구현됨 |
| 업로드 준비와 한도 | storage | 없음 | 구현됨 |
| 업로드 서버의 오류 코드 | blog, storage | 없음 | 남음 |
| 이름 변경과 이동의 결과 | storage | 없음 | 구현됨 |
| 공개 링크 | gumyo, storage | 없음 | 구현됨 |
| 그룹의 일정 수와 순서 | calendar, gumyo | 없음 | 구현됨 |
| 이력서 목록 요약 | gumyo | 없음 | 구현됨 |
| 메일 계정의 연결 정보 | gumyo | 없음 | 구현됨 |
| 지금 동기화의 결과 | gumyo | 없음 | 구현됨 |
| 메일 보내기, 답장, 전달 | gumyo | 없음 | 구현됨 |
| 메일 여러 건 처리의 결과 | gumyo | 없음 | 구현됨 |
| 토큰과 키 발급 | gumyo | 없음 | 구현됨 |
| Spotify 계정 목록 | gumyo | 없음 | 구현됨 |
| 이벤트 로그의 해결 처리 | gumyo | 없음 | 구현됨 |

### 조건별 글 수

- 새로 만드는 주소: `GET /api/blog/posts/facets`
- 권한: 공개. `status` 는 `post:read` 가 있을 때만 적용한다
- 입력: 글 목록과 같은 조건(`status`, `isPublished`, `isHide`, `categoryId`, `tagIds`, `tagMatch`, `keyword`, `isNotice`). `page` 와 `limit` 은 결과에 쓰지 않는다. 다만 목록과 같은 규칙으로 읽으므로 범위를 벗어나면 400 이다
- 출력: `{ scopeTotal, categories: [{ categoryId, category, isHide, count }], tags: [{ tagId, tag, count }] }`. `scopeTotal` 은 `status` 만 적용한 글 수다. 카테고리 수는 카테고리 조건을 빼고 센다. 태그 수는 `tagMatch=all` 이면 고른 태그에 더했을 때, `any` 면 그 태그만 골랐을 때의 글 수다
- 스키마 변경: 없음
- 쓰는 화면: blog 글 목록의 필터와 로그인 화면의 글 수, 관리자의 초안, 예약, 숨김 목록
- 고칠 파일: 새 파일 `src/blog/facets.rs`. `src/blog/post.rs`, `src/blog/mod.rs`, `src/routes/blog/posts.rs`
- 구현할 때:
    - 글 목록의 조건 함수를 다시 써서 결과를 맞춘다. `status` 대신 `isPublished` 를 보내면 그것이 `scopeTotal` 의 범위가 된다.
    - `tags` 에는 `status` 에 맞는 글에 붙은 태그만 있고, 다른 조건 때문에 0 이 된 것도 남는다. `categories` 에는 글이 없는 카테고리도 0 으로 있다.
    - 숨긴 카테고리는 권한이 있는 사람에게만 준다.
    - 검색 한도는 목록과 다른 키로 센다. 같은 키를 쓰면 한 번 검색할 때 두 번 센다.
- 시험할 것:
    - [ ] 각 수가 그 조건으로 목록을 부른 전체 수와 같다
    - [ ] 초안에만 있는 태그가 방문자에게 보이지 않는다
    - [ ] 공개 글이 0편이어도 된다
    - [ ] 태그를 10개 골라도 된다

### 태그와 카테고리 만들기

- 고치는 주소: `POST /api/blog/tags`, `POST /api/blog/categories`
- 권한: `taxonomy:write` (admin, editor)
- 입력: 그대로. 앞뒤 공백을 지우고, 비면 400 이다
- 출력: 모양은 그대로. 같은 이름이 있으면 새로 만들지 않고 있는 항목을 200 으로 준다. 숨긴 카테고리면 `isHide` 가 `true` 다
- 스키마 변경: 필요. `tags.tag` 와 `categories.category` 의 조합 규칙과 유일 제약. "스키마 변경" 참고
- 쓰는 화면: blog 편집기의 태그와 카테고리 추가, `gumyo.net/admin/blog/taxonomy`(`hub-10`)
- 고칠 파일: `src/routes/blog/tags.rs`, `src/routes/blog/categories.rs`, `database/schema.sql`
- 구현할 때:
    - 같은 이름인지는 `utf8mb4_0900_as_ci` 로 본다. 대소문자만 다르면 같은 이름이다. `cafe` 와 `café`, `バス` 와 `パス` 처럼 악센트나 탁점이 다르면 다른 이름이다. 히라가나와 가타카나, `①` 과 `1` 은 같은 이름이다.
    - 조회한 뒤 없으면 넣고, 유일 제약에 걸리면 다시 조회한다. 그래서 제약이 없는 DB 에서도 동작한다. 동시에 온 두 요청까지 막는 것은 유일 제약이다.
    - 관리 화면은 목록을 이미 가지고 있으므로 돌아온 id 로 "이미 있는 이름" 을 알린다.
    - blog 의 응답 스키마가 `isHide` 를 `false` 로만 받는다. 새 앱의 스키마를 넓힌다.
- 시험할 것:
    - [ ] 같은 이름을 두 번 만들면 같은 id 가 온다
    - [ ] 앞뒤 공백만 다른 이름이 같은 항목으로 온다
    - [ ] 대소문자만 다른 이름의 처리가 정한 조합 규칙과 같다
    - [ ] 숨긴 카테고리와 같은 이름이면 `isHide` 가 `true` 로 온다
    - [ ] 동시에 온 두 요청이 하나만 만든다

### 태그 이름 변경과 카테고리 삭제

- 새로 만드는 주소: `PATCH /api/blog/admin/tags/{id}`, `DELETE /api/blog/admin/categories/{id}`
- 권한: `taxonomy:write`, `taxonomy:delete` (admin, editor)
- 입력: 이름 변경은 `{ tag }`. 삭제는 쿼리 `moveTo`(다른 카테고리의 id, 선택)
- 출력: 이름 변경은 바뀐 태그 `{ tagId, tag }`. 이미 있는 이름이면 409 `BLOG_TAG_DUPLICATE`. 삭제는 `{ categoryId }`. 글이 있고 `moveTo` 가 없으면 409 `BLOG_CATEGORY_HAS_POSTS`
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/admin/blog/taxonomy`
- 고칠 파일: `src/routes/blog/admin/taxonomy.rs`, `src/routes/blog/tags.rs`, `src/routes/blog/categories.rs`
- 구현할 때:
    - 글을 옮기고 카테고리를 지우는 일을 한 트랜잭션에서 한다. 작업본의 카테고리도 옮긴다.
    - 작업본에만 쓰인 카테고리도 `moveTo` 가 없으면 409 다. 이때 `totalPostCount` 는 0 일 수 있다.
    - 옮긴 글의 `revision` 과 수정 시각은 그대로다. 열려 있던 편집기로 이어서 저장할 수 있다. 지운 카테고리로 저장하면 404 `BLOG_CATEGORY_NOT_FOUND` 다.
    - 카테고리와 태그를 지우는 동안 글 저장은 기다린다.
- 시험할 것:
    - [ ] 글이 있는 카테고리는 `moveTo` 가 없으면 409, 있으면 글이 옮겨진 뒤 지워진다
    - [ ] 작업본에만 쓰인 카테고리도 옮겨진다
    - [ ] 없는 `moveTo` 는 404, 자기 자신은 400 이다
    - [ ] 있는 이름으로 태그를 바꾸면 409 다

### 블로그 로그 목록

- 새로 만드는 주소: `GET /api/blog/messages`
- 권한: 공개
- 입력: `cursor`(선택), `limit`(1~100, 기본 20)
- 출력: `{ content: [로그], nextCursor, totalElements }`. 로그의 모양은 지금과 같다. 만든 시각과 id 의 내림차순이고 지운 로그는 뺀다. 더 없으면 `nextCursor` 가 `null` 이다
- 스키마 변경: 처음에는 없음. 느려지면 색인을 더한다. "스키마 변경" 참고
- 쓰는 화면: blog 로그의 더 보기, 홈의 최근 로그, 로그인 화면의 로그 수
- 고칠 파일: `src/routes/blog/messages.rs`
- 구현할 때:
    - 앱이 글쓴이의 id 를 코드에 적지 않아도 된다.
    - `message:write` 권한이 있는 역할의 글만 준다. 예전 구조의 테이블이라 다른 사용자의 옛 글이 있을 수 있다.
    - 검색 엔진이 쓰는 쪽 번호 주소와 `GET /api/blog/messages/user/{id}` 는 유지한다.
    - `cursor` 는 받은 `nextCursor` 를 그대로 보낸다. 형식이 틀리거나 시각의 해가 0~9999 를 벗어나면 400 이다.
- 시험할 것:
    - [ ] 읽는 중에 로그가 생기거나 지워져도 빠지거나 겹치지 않는다
    - [ ] 같은 초에 쓴 로그의 순서가 고정된다
    - [ ] 깨진 `cursor` 는 400 이다

### 편집기용 글

- 고치는 주소: `GET /api/blog/admin/posts/{id}`
- 권한: `post:read` (admin, editor)
- 입력: 없음
- 출력: `draft` 에 `categoryName`, `tags: [{ tagId, tag }]`, `images: [{ url, width, height }]`, `readingMinutes` 를 더한다. 있는 필드는 유지한다
- 스키마 변경: 없음
- 쓰는 화면: blog 미리보기와 편집기
- 고칠 파일: `src/blog/post.rs`, `tools/compare/src/cases/blog-posts.ts`
- 구현할 때:
    - 공개본에 쓰는 이미지 크기 조회와 읽는 시간 계산을 작업본에도 쓴다. `images` 에는 크기를 아는 그림만 있다.
    - `tags` 는 글의 태그처럼 id 순서이고 지운 태그가 빠진다. `tagIds` 는 저장한 순서 그대로이고 지운 태그의 id 도 남는다.
    - 작업본에 저장된 그림의 주소가 있을 때만 SQL 이 하나 늘어난다. 비교 도구의 글에는 그런 작업본이 없어 `extraStatements` 를 적지 않는다.
- 시험할 것:
    - [ ] 새로 넣은 그림의 크기가 있다
    - [ ] 숨긴 카테고리의 이름이 있다
    - [ ] `tags` 에 지운 태그가 없다
    - [ ] 작업본이 없으면 `draft` 가 `null` 이다

### 댓글의 표시와 작성 결과

- 고치는 주소: `GET /api/blog/comments`, `POST /api/blog/comments`, `PATCH /api/blog/comments/{id}`
- 권한: 조회는 공개, 나머지는 로그인
- 입력: 그대로
- 출력: 항목에 `isMasked`(보는 사람에게 가려졌는지)와 `isAuthor`(글을 쓸 권한이 있는 계정인지), `isModerated`(관리자가 숨겼는지), `isSecret`(작성자의 비밀 설정)을 더한다. 작성은 `{ commentId, comment, commentCount }`, 수정은 `{ success, postId, comment }` 이고 `comment` 는 목록의 항목과 같다
- 스키마 변경: 없음
- 쓰는 화면: blog 댓글 목록과 작성
- 고칠 파일: `src/routes/blog/comments.rs`, `tools/compare/src/cases/blog-posts.ts`
- 구현할 때:
    - 가려진 댓글의 본문은 계속 빈 문자열로 준다. 원본 blog 가 이것으로 판정한다.
    - 역할 자체는 응답에 넣지 않는다.
    - `isSecret` 은 댓글을 쓴 본인과 `comment:read` 가 있는 사람에게만 주고, 다른 사람의 응답에는 이 필드가 없다.
    - `commentCount` 는 글 목록의 댓글 수와 같이 그 글의 모든 댓글을 센다.
- 시험할 것:
    - [ ] 비로그인, 작성자, 관리자의 `isMasked` 가 맞다
    - [ ] editor 의 댓글에 `isAuthor` 가 있다
    - [ ] 탈퇴한 사용자의 댓글이 나온다
    - [ ] 쿠키 없이 받은 공개 화면의 값이 방문자의 것이다

### 파일 목록과 상세

- 고치는 주소: `GET /api/drive/assets`, `GET /api/drive/assets/{id}`
- 권한: 로그인한 본인
- 입력: 목록에 `kind`(`image`, `document`, `video`, `audio`, `archive`, `other`), `sort=updated`, `q`(이름, 최대 100자), `uploadStatus`, `isPublic`, `thumbnail=false` 를 더한다. 상세에 `track=false` 를 더한다. 모두 선택이다
- 출력: 목록의 항목에 `kind` 를 더한다. `q` 가 있으면 `folderPath: [{ id, name }]` 도 준다. `thumbnail=false` 면 썸네일을 읽지 않고 `null` 로 준다. 상세에 `kind` 와 `accessCount` 를 더한다. `track=false` 면 조회 기록을 남기지 않는다
- 스키마 변경: 없음
- 쓰는 화면: storage 종류 필터(`storage-19`), 수정일 정렬, 상단 검색(`storage-20`), 트리. `gumyo.net/manage/drive/assets` 와 상세
- 고칠 파일: 새 파일 `src/drive/kind.rs`. `src/drive/asset.rs`, `src/routes/drive/assets.rs`, `src/filename.rs`
- 구현할 때:
    - `kind` 는 MIME 으로 정하고, 종류를 알 수 없는 MIME 이면 확장자로 정한다. 응답과 SQL 조건이 같은 규칙표를 쓴다.
    - `sort=updated` 는 "파일의 수정 시각" 을 고친 뒤에 의미가 있다.
    - `folderId` 가 없으면 전체 폴더에서 찾는다. `folderPath` 는 맨 위 폴더부터이고, 폴더 밖의 파일은 빈 배열이다.
    - 파일 이름의 자모로 나뉜 한글은 합쳐서 저장한다. `q` 는 전에 나뉜 채로 저장된 이름도 찾는다. 이런 이름에서는 받침이 다른 글자도 함께 나올 수 있다. `휴가` 로 `휴강` 이 나오는 경우다.
    - 원본 storage 가 읽는 필드와 썸네일 기본값은 유지한다.
- 시험할 것:
    - [ ] txt, md, csv, hwp 는 `document`, zip 은 `archive` 다
    - [ ] 종류마다 받은 수를 더하면 전체와 같다
    - [ ] 특수 문자가 든 이름을 찾는다
    - [ ] `track=false` 로 열면 조회 수가 그대로다

### 여러 파일과 폴더 처리

- 새로 만드는 주소: `POST /api/drive/items/delete`, `POST /api/drive/items/move`, `POST /api/drive/items/visibility`
- 권한: 로그인한 본인
- 입력: 삭제는 `{ assetIds, folderIds }`(합쳐서 1~100개). 이동은 여기에 `targetFolderId`(`null` 이면 홈, 필수)를 더한다. 공개 전환은 `{ assetIds, isPublic }`(1~100개)
- 출력: 200 `{ done: [{ kind, id }], failed: [{ kind, id, code }] }`. 옮길 폴더가 없으면 전체가 404 `DRIVE_FOLDER_NOT_FOUND`
- 스키마 변경: 없음
- 쓰는 화면: storage 의 선택 삭제, 이동 메뉴, 여러 항목 끌어 옮기기(`storage-04`), `gumyo.net/manage/drive/assets` 의 여러 건 처리
- 고칠 파일: 새 파일 `src/drive/item.rs`, `src/routes/drive/items.rs`. `src/drive/asset.rs`, `src/drive/folder.rs`, `src/drive/visibility.rs`
- 구현할 때:
    - 폴더를 함께 다룰 수 있게 `assets` 가 아니라 `items` 아래에 둔다.
    - 저장소 삭제의 동시 실행 수는 폴더 삭제의 값을 다시 쓴다.
    - 순환 이동과 이름 중복은 항목마다 검사한다.
    - 공개 전환은 "공개 링크" 의 규칙을 항목마다 적용한다. 파일을 복사할 수 있으므로 그 항목을 먼저 만든다.
    - `targetFolderId` 를 빼면 400 이다. 빠뜨린 값이 홈으로 옮기라는 뜻이 되지 않게 하려는 것이다.
    - 함께 고른 폴더 안의 항목은 그 폴더에 남아 함께 옮겨지거나 지워지고 `done` 에 있다.
    - 공개 전환은 4분이 지나면 남은 파일을 `DRIVE_L3_DOWNLOAD_FAILED` 로 알린다. 응답이 늦어 요청이 끊기기 전에 결과를 주려는 것이다.
    - 삭제와 공개 전환은 요청이 끊겨도 끝까지 처리한다.
- 시험할 것:
    - [ ] 일부가 실패해도 나머지가 처리되고 이유가 온다
    - [ ] 상위 폴더와 그 하위 폴더를 함께 골라도 된다
    - [ ] 폴더를 자기 하위로 옮기면 그 항목만 실패한다
    - [ ] 이름이 같은 폴더 둘을 한 곳으로 옮기면 나중 것이 실패한다
    - [ ] 남의 항목은 `failed` 에 404 코드로 온다
    - [ ] 101개는 400 이다
    - [ ] Google Drive 에만 있는 파일 여러 개를 공개해도 제한 시간 안에 끝난다

### 업로드 준비와 한도

- 고치는 주소: `POST /api/drive/assets/prepare`, `GET /api/drive/quota`, `POST /api/drive/assets`, `POST /api/drive/assets/{id}/complete`
- 권한: 로그인한 본인. 업로드 완료는 업로드 서버의 비밀 값과 업로드 토큰
- 입력: 준비 요청의 `mimeType` 이 비어도 받는다. 확장자로 정하고, 모르면 `application/octet-stream` 으로 저장한다
- 출력: 한도 조회는 `{ used, total, remaining, limits: { maxFileBytes, blockedExtensions } }`. 준비는 지금 응답에 `uploadUrl` 을 더한다. 업로드 서버가 구성되지 않았으면 `uploadUrl` 이 `null` 이다. 크기를 넘으면 413 `DRIVE_FILE_TOO_LARGE`, 같은 파일이 있으면 409 `DRIVE_DUPLICATE_FILE` 에 `error.existing: { assetId, originalName, folderId }` 를 더한다
- 스키마 변경: 없음
- 쓰는 화면: storage 의 업로드 전 검사와 안내, 중복 파일의 "위치 보기"(`storage-02`)
- 고칠 파일: `src/drive/upload.rs`, `src/drive/usage.rs`, `src/drive/kind.rs`, `src/config.rs`, `src/error.rs`, `src/state.rs`
- 구현할 때:
    - 크기 상한은 업로드 서버와 같은 이름의 환경변수 `MAX_UPLOAD_SIZE_BYTES`(기본 10GiB)로 받는다. Google Drive 가 연결되지 않았으면 100MB 로 낮춘다.
    - 받지 않는 확장자의 목록을 storage 의 목록과 하나로 맞췄다. 17개이고 `POST /api/drive/assets` 도 같다. 화면은 이 응답의 목록을 쓴다.
    - 비어 있는 형식을 확장자로 정하면 `html`, `htm`, `xhtml` 은 `text/html` 이 되어 422 다.
    - 업로드를 끝낼 때 저장소의 형식을 준비한 형식에 맞춘다. 맞추지 못하면 실패로 기록하고 500 을 준다. 같은 파일을 바로 다시 올릴 수 있다. SVG 와 XML 은 화면에 열리지 않고 저장된다.
    - 같은 업로드를 시작하거나 끝내는 요청이 겹치면 하나만 성공한다. 같은 파일을 두 번 끝내면 409 에 `error.existing` 이 있다.
    - `uploadUrl` 은 [업로드와 미디어](./shared/upload-media.md) 문서의 요구다. 이 값이 생기면 새 앱의 업로드 주소 환경변수를 없앤다.
- 시험할 것:
    - [ ] 종류가 빈 hwp, log, toml 이 올라간다
    - [ ] 상한과 같은 크기는 되고 1바이트 크면 413 이다
    - [ ] `existing` 이 본인의 파일만 가리킨다
    - [ ] 해시 없이 준비해도 된다

### 업로드 서버의 오류 코드

- 고치는 주소: 업로드 서버의 `POST /upload`, `POST /upload-blog-image`
- 권한: 업로드 토큰
- 입력: 그대로
- 출력: 실패는 `{ success: false, error: "문구", code: "DRIVE_QUOTA_EXCEEDED" }`. `error` 는 문자열로 두고 최상위에 `code` 를 더한다. 파일 보관함은 hub 가 준 코드를 전달한다. 블로그 그림은 413 `BLOG_IMAGE_TOO_LARGE`, 422 `BLOG_IMAGE_INVALID_TYPE`, 토큰 만료는 401 `UPLOAD_TOKEN_EXPIRED` 다. 성공 응답은 그대로다
- 스키마 변경: 없음
- 쓰는 화면: storage 의 전송 표시와 알림, blog 편집기와 로그 작성기의 그림 업로드
- 고칠 파일: hub 저장소 `dev` 브랜치의 `deploy/upload-server/index.ts`, `upload-handler.ts`, `blog-image-handler.ts`
- 구현할 때:
    - Rust 브랜치에는 이 서버가 없다. `dev` 브랜치에서 갈라 낸 worktree 에서 10단계에 고친다. 컨테이너의 배포는 사용자 확인을 받고 따로 한다.
    - 원본 storage 가 `error` 를 문구로 그대로 보이므로 객체로 바꾸지 않는다.
- 시험할 것:
    - [ ] SVG 와 10MB 를 넘는 그림에 맞는 코드가 온다
    - [ ] 만료된 토큰에 `UPLOAD_TOKEN_EXPIRED` 가 온다
    - [ ] 용량을 넘거나 저장이 모두 실패하면 hub 의 코드가 온다
    - [ ] 원본 storage 의 알림이 문구로 나온다

### 이름 변경과 이동의 결과

- 고치는 주소: `PATCH /api/drive/assets/{id}`, `PATCH /api/drive/folders/{id}`, `POST /api/drive/folders`
- 권한: 로그인한 본인
- 입력: 그대로. 공백뿐인 이름과 `..` 은 400 이고 폴더 이름의 앞뒤 공백을 지운다
- 출력: 바뀐 파일 전체(목록의 항목과 같은 모양), 바뀌거나 만든 폴더 전체
- 스키마 변경: 없음
- 쓰는 화면: storage 의 이름 변경, 이동, 새 폴더 뒤의 상세 패널(`storage-13`, `storage-14`)
- 고칠 파일: `src/drive/asset.rs`, `src/drive/folder.rs`, `src/filename.rs`, `src/routes/drive/assets.rs`, `src/routes/drive/folders.rs`
- 구현할 때:
    - 빈 이름을 `file` 로 바꾸는 동작은 업로드에서만 유지한다.
    - 폴더 만들기의 상태 201 은 그대로다.
- 시험할 것:
    - [ ] 공백뿐인 이름과 `..` 은 400 이다
    - [ ] 폴더 이름의 앞뒤 공백이 지워진다
    - [ ] 폴더 이름이 겹치면 409 다
    - [ ] 받은 값이 목록을 다시 조회한 값과 같다

### 공개 링크

- 고치는 주소: `GET /api/drive/assets`, `GET /api/drive/assets/{id}`, `PATCH /api/drive/assets/{id}`, `DELETE /api/drive/assets/{id}`, `DELETE /api/drive/folders/{id}`
- 권한: 로그인한 본인
- 입력: 그대로
- 출력: `publicUrl` 을 더한다. 공개이고 R2 에 있으면 주소, 아니면 `null` 이다. 공개로 바꿀 때 R2 에 없으면 100MB 까지 복사하고, 넘으면 413 `DRIVE_FILE_TOO_LARGE`
- 스키마 변경: 없음. `cloud_assets.s3_key` 의 값만 바뀐다
- 쓰는 화면: storage 상세 패널의 공개 스위치와 링크 복사(`storage-09`), `gumyo.net/manage/drive/assets/[assetId]`
- 고칠 파일: 새 파일 `src/drive/visibility.rs`, `src/drive/tiers.rs`. `src/storage.rs`, `src/drive/asset.rs`, `src/drive/folder.rs`, `src/drive/lifecycle.rs`, `tools/compare/src/cases/drive.ts`
- 구현할 때:
    - 공개 주소의 경로를 조각마다 인코딩한다.
    - 공개 파일은 정기 작업이 R2 에서 빼지 않는다.
    - 비공개로 바꾸면 예전 공개 주소로 열리지 않아야 한다. 새 키로 복사하고, `s3_key` 를 바꾸고, 옛 파일을 지우는 순서로 한다. 실패하면 공개된 채로 두고 500 을 준다.
    - R2 의 복사 요청은 `PutObject` 에 복사 원본 머리글을 서명해 보낸다.
    - 이미 공개인 파일에 `isPublic: true` 를 보내면 복사하지 않는다. 양식이 다른 값과 함께 보내므로 이름 변경이 실패하지 않게 하려는 것이다.
    - 예전에 공개했지만 `publicUrl` 이 `null` 이거나 열리지 않는 파일은 Google Drive 에 있으면 껐다 켤 때 복사된다. 아직 저장된 곳이 없는 파일은 주소 없이 공개만 된다.
    - 공개할 때 저장소의 형식이 기록한 형식과 다르면 바꾼 뒤에 공개한다. 확인하거나 바꾸지 못하면 500 이고 비공개로 남는다.
    - 공개 파일을 저장소에서 지우지 못하면 삭제가 500 이고 파일이 남는다. 폴더를 지울 때도 같다. 폴더와 지우지 못한 공개 파일만 남고 나머지는 지워진다.
- 시험할 것:
    - [ ] `#`, 한글, 공백이 든 이름의 주소가 열린다
    - [ ] Google Drive 에만 있는 파일을 공개하면 주소가 열린다
    - [ ] 공개한 지 30일이 지난 파일이 남아 있다
    - [ ] 비공개로 바꾼 뒤 예전 주소가 404 다. CDN 에 저장된 응답도 확인한다

### 그룹의 일정 수와 순서

- 새로 만드는 주소: `PUT /api/calendar/groups/order`
- 고치는 주소: `GET /api/calendar/groups`, `POST /api/calendar/groups`, `PATCH /api/calendar/groups/{id}`
- 권한: 로그인한 본인
- 입력: 순서는 `{ groupIds: [...] }` 이고 내 그룹을 모두 한 번씩 적는다. 만들기와 수정은 그대로
- 출력: 목록의 항목과 수정의 응답에 `eventCount` 를 더한다. 만들기는 마지막 순서로 만들고 그 `sortOrder` 를 준다. 만들기의 응답에는 `eventCount` 가 없다. 순서는 `{ updated: true }`. 빠지거나 겹친 id 는 400(`groupIds`, `invalid_value`), 남의 id 와 없는 id 는 404
- 스키마 변경: 없음
- 쓰는 화면: calendar 사이드바의 순서 바꾸기, 새 일정의 기본 그룹, 그룹 삭제 안내, `gumyo.net/manage/calendar/groups`
- 고칠 파일: `src/calendar/group.rs`, `src/routes/calendar/groups.rs`, `src/routes/calendar/mod.rs`
- 구현할 때:
    - `PUT /api/mail/accounts/order` 와 같은 방식이다. 본문의 이름도 그쪽의 `accountIds` 에 맞춰 `groupIds` 로 한다.
    - 순서가 모두 0 인 기존 그룹의 배치가 바뀌지 않도록 `sort_order` 다음에 `id` 로 정렬한다.
    - 만들기와 수정은 색을 검사한다. calendar 가 쓰는 9개 값을 받고, hub 의 옛 화면이 남아 있는 동안은 `#rrggbb` 도 받는다. 나머지는 400(`color`, `invalid_value`)이다. 이미 저장된 값은 바꾸지 않았고, 저장된 값과 같은 색은 규칙에 맞지 않아도 받는다.
- 시험할 것:
    - [ ] 저장한 순서대로 목록이 온다
    - [ ] 새 그룹이 맨 뒤에 있다
    - [ ] 다른 창에서 지운 그룹이 섞이면 거절한다
    - [ ] 원본 calendar 의 `sortOrder` 수정이 그대로 된다

### 이력서 목록 요약

- 고치는 주소: `GET /api/resume`
- 권한: 로그인한 본인
- 입력: `view=summary` 와 `q`(제목)를 더한다. 둘 다 선택이고, 없으면 지금과 같다
- 출력: `view=summary` 면 `data` 를 빼고 `isShownOnSite` 를 더한다. `limit` 의 상한 50 은 그대로다
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/manage/resume`
- 고칠 파일: `src/resume/mod.rs`, `src/routes/resume.rs`
- 구현할 때:
    - 외부 앱이 목록의 `data` 를 쓰므로 기본값은 바꾸지 않는다.
    - `isShownOnSite` 는 "사이트에 표시하는 이력서" 와 같은 고르기 규칙을 쓴다.
- 시험할 것:
    - [ ] 기본 조회에 `data` 가 있다
    - [ ] 관리자의 web 이력서 두 개 가운데 최신 하나만 참이다
    - [ ] 다른 역할의 사용자의 web 이력서는 거짓이다

### 메일 계정의 연결 정보

- 새로 만드는 주소: `POST /api/mail/accounts/test`, `GET /api/mail/providers`, `PATCH /api/mail/accounts/{id}/connection`
- 고치는 주소: `POST /api/mail/accounts/{id}/test`, `GET /api/mail/accounts/{id}`, `POST /api/mail/accounts`, `DELETE /api/mail/accounts/{id}`
- 권한: 로그인한 본인. 연결 확인(두 주소를 합쳐)과 연결 변경은 각각 분당 20회까지. 확인은 사용자마다 동시에 2개까지 하고 나머지는 기다린다
- 입력: 저장 전 확인은 계정 만들기와 같다. 연결 변경은 `{ credentials?: { username?, password }, imapHost?, imapPort?, imapTls?, smtpHost?, smtpPort?, smtpTls? }`. 계정 만들기의 입력은 그대로다. `username` 은 1~255자, `email` 은 255자까지다
- 출력: 확인은 `{ success, error?, imap: { success, error? }, smtp: { success, error? } }`. 제공자는 `[{ id, method, isAvailable, imap, smtp }]` 이고 `method` 는 `oauth` 또는 `password` 다. 제공자의 `imap` 과 `smtp` 는 `{ host, port, tls }` 이고 gmail 은 `null`, 직접 입력하는 제공자의 `host` 는 `null` 이다. 연결 변경은 `{ updated: true }`. 계정 조회에 `connection: { username, hasPassword, imapHost, imapPort, imapTls, smtpHost, smtpPort, smtpTls }` 를 더한다. 정하지 않은 값은 제공자의 기본값이고 gmail 은 `null` 이다
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/manage/mail/accounts`, `/manage/mail/accounts/[accountId]`
- 고칠 파일: `src/routes/mail/accounts.rs`, `src/mail/account.rs`, `src/mail/mailbox.rs`, `src/mail/server.rs`, `src/public_host.rs`
- 구현할 때:
    - 있는 연결 확인의 `success` 와 `error` 는 외부 앱이 읽으므로 전처럼 받기 서버의 결과다. 새 확인의 `success` 는 두 서버가 모두 될 때 참이다. 서버마다 20초에서 멈춘다.
    - 비밀번호가 바뀌어도 계정을 지우지 않고 고칠 수 있게 하는 것이다. 저장된 메일이 남는다.
    - 계정을 만들 때 gmail 은 비밀번호를 받지 않고 나머지 제공자는 비밀번호를 필수로 한다. 직접 입력하는 제공자(`imap`)는 서버 주소도 필수다.
    - 연결 변경과 저장 전 확인도 계정 만들기와 같은 서버 주소 검사를 거친다. 내부 주소와 내부 주소를 가리키는 이름은 400(`imapHost`, `smtpHost`)이고, 연결할 때마다 다시 확인한다.
    - 연결 변경에서 주소, 포트, `username` 에 `null` 을 보내면 기본값으로 돌아간다. `username` 을 빼고 비밀번호만 보내면 저장한 아이디를 유지한다. gmail 계정의 연결 변경과 저장 전 확인은 400 이다.
    - 서버의 주소나 포트를 바꾸거나 암호화를 끄려면 `credentials` 를 함께 보낸다. 없으면 400(`credentials`, `required`)이다. 저장된 비밀번호가 다른 곳으로 가지 않게 하기 위해서다.
    - 받는 서버의 주소, 포트, 아이디 중 하나라도 바뀌면 다른 메일함으로 보고 저장한 메일, 폴더, 지난 메일 작업을 비운다. hub 에만 있는 초안은 남는다. 그사이에 진행하던 동기화는 저장하지 않고 502 로 끝난다.
    - 계정을 지우면 저장한 메일과 첨부 파일도 함께 지운다. 메일 서버의 원본은 남는다. DB 의 연쇄 삭제에 맡기지 않고 `mail_messages`, `mail_folders`, `mail_accounts` 순서로 직접 지운다.
- 시험할 것:
    - [ ] IMAP 은 되고 SMTP 만 틀린 설정이 구분된다
    - [ ] 외부 앱의 연결 확인이 그대로 동작한다
    - [ ] 비밀번호만 바꾼 뒤 저장된 메일이 남아 있다
    - [ ] 계정을 지우면 그 계정의 첨부 파일이 저장소에서 지워진다. 다른 계정의 첨부는 남는다
    - [ ] 응답에 비밀번호가 없다
    - [ ] 설정되지 않은 제공자의 `isAvailable` 이 `false` 다

### 지금 동기화의 결과

- 고치는 주소: `POST /api/mail/sync`, `POST /api/mail/sync/historical`
- 권한: 로그인한 본인
- 입력: 그대로
- 출력: `POST /api/mail/sync` 에 `isSkipped` 를 더한다. 이미 동기화 중이라 건너뛰었으면 참이다
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/manage/mail/sync`, `/manage/mail/accounts/[accountId]`
- 고칠 파일: `src/routes/mail/mod.rs`, `src/routes/mail/sync.rs`, `src/mail/sync.rs`, `src/rate_limit.rs`
- 구현할 때:
    - 동기화는 분당 20회, 지난 메일 가져오기는 따로 분당 120회까지다. 외부 앱이 쉬지 않고 다음 묶음을 부르므로 같은 한도를 쓰면 중간에 끊긴다.
- 시험할 것:
    - [ ] 동시에 두 번 부르면 하나만 `isSkipped` 다
    - [ ] 새 메일이 없을 때는 `isSkipped` 가 거짓이다
    - [ ] 지난 메일을 이어서 받는 동안 제한에 걸리지 않는다

### 메일 보내기, 답장, 전달

- 고치는 주소: `POST /api/mail/messages/send`, `POST /api/mail/messages/{id}/reply`, `POST /api/mail/messages/{id}/forward`
- 권한: 로그인한 본인
- 입력: 전달에 `bodyText` 를 더한다
- 출력: 그대로. 새 메일은 제목, 본문, 첨부가 모두 비면 400, 답장은 본문과 첨부가 모두 비면 400 이다. 전달은 비어도 보낸다. 꺼진 계정은 409 `MAIL_ACCOUNT_INACTIVE` 다
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/manage/mail/compose`, `/manage/mail/messages/[messageId]`
- 고칠 파일: `src/mail/sending.rs`, `src/routes/mail/messages.rs`
- 구현할 때:
    - 전달의 `bodyText` 는 서버가 특수 문자와 줄바꿈을 바꿔 HTML 본문에 넣는다. `bodyHtml` 이 비어 있을 때만 쓴다.
    - 글이 없는 HTML 도 빈 것으로 보고, 그림이 있으면 비지 않은 것으로 본다.
    - 임시 저장한 메일은 화면이 있는 API 로 이어 쓴다. 보내기에 성공하면 화면이 `DELETE /api/mail/drafts/{id}` 를 부른다.
- 시험할 것:
    - [ ] 글 없이도 전달된다
    - [ ] 전달한 글의 줄바꿈이 남는다
    - [ ] 외부 앱의 HTML 본문 전달이 그대로 된다

### 메일 여러 건 처리의 결과

- 고치는 주소: `POST /api/mail/messages/delete`, `POST /api/mail/messages/move`, `POST /api/mail/messages/mark-read`, `POST /api/mail/messages/mark-unread`, `POST /api/mail/messages/star`, `POST /api/mail/messages/unstar`
- 권한: 로그인한 본인
- 입력: 그대로
- 출력: `updatedIds` 와 `remoteFailedIds` 를 더한다. `updatedIds` 는 hub 에서 바뀌거나 지워진 메일이고 `remoteFailedIds` 는 메일 서버가 하지 못한 메일이다. 메일 서버에서 지우지 못한 메일은 hub 에서도 지우지 않는다
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/manage/mail/messages`
- 고칠 파일: `src/mail/action.rs`, `src/routes/mail/messages.rs`
- 구현할 때:
    - 읽음과 별표, 지메일의 이동은 메일 서버가 실패해도 hub 에 남으므로 같은 번호가 `remoteFailedIds` 에도 있을 수 있다.
    - 지메일이 아닌 계정에서 옮기지 못한 메일은 원래 폴더에 남고 `remoteFailedIds` 에만 있다. hub 에만 있는 폴더로 옮기려 한 메일도 같다. 서버가 새 번호를 알려 주지 않으면 hub 에서 지우고 다음 동기화 때 다시 받는다.
    - 하나도 지우거나 옮기지 못해도 상태는 200 이고 `deleted` 와 `updated` 는 참이다. 화면은 두 배열을 보고 알린다.
    - hub 에만 있는 초안은 메일 서버에 보내지 않는다.
    - 검색어, 첨부, 기간 조건이 있으면 화면은 `GET /api/mail/messages/search` 를 부른다. 휴지통과 스팸에서는 `excludeJunk=false` 를 보낸다. `GET /api/mail/messages` 는 이 조건들을 쓰지 않는다.
- 시험할 것:
    - [ ] 메일 서버가 응답하지 않으면 지우려던 메일이 남고 `remoteFailedIds` 에 있다
    - [ ] 계정이 다른 메일을 함께 골라도 된다
    - [ ] 외부 앱의 삭제가 그대로 된다

### 토큰과 키 발급

- 고치는 주소: `POST /api/auth/token`, `POST /api/weather/keys`, `POST /api/spotify/keys`, `POST /api/spotify/widget-tokens`
- 권한: 로그인한 본인
- 입력: 앞의 세 경로에 `expiresInDays`(1~365, 선택)를 더한다
- 출력: 지금의 `token` 또는 `key` 옆에 `id`, `name`, `createdAt` 을 더한다. 앞의 세 경로는 `expiresAt`, 날씨 키는 `dailyLimit`, 위젯 토큰은 `urls: { image, widget, data }` 도 준다
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/manage/keys`
- 고칠 파일: `src/routes/api_tokens.rs`, `src/api_token.rs`, `src/routes/weather/mod.rs`, `src/weather/key.rs`, `src/spotify/key.rs`, `src/routes/spotify/keys.rs`, `src/routes/spotify/widget_tokens.rs`
- 구현할 때:
    - `expiresInDays` 가 없으면 지금의 기본값을 쓴다. API 토큰은 90일, 나머지는 만료 없음이다.
    - 위젯 토큰에는 만료일 열이 없다. 만료 대신 켜기와 끄기로 관리한다.
    - 원문은 이 응답에서만 준다. 응답을 캐시하지 않는다.
    - 종류마다 사용자당 20개까지 만든다. 넘으면 400 `CREDENTIAL_LIMIT_EXCEEDED` 다. 만료된 것도 폐기할 때까지 센다.
- 시험할 것:
    - [ ] 만료일이 지난 키가 거절된다
    - [ ] 0 과 366 은 400 이다
    - [ ] 21번째는 400 이고, 하나를 폐기하면 다시 만들 수 있다
    - [ ] 위젯 주소 세 개가 열린다
    - [ ] 이미 키를 쓰는 외부 앱의 발급이 그대로 된다

### Spotify 계정 목록

- 고치는 주소: `GET /api/spotify/accounts`, `GET /api/spotify/accounts/{id}`, `PATCH /api/spotify/accounts/{id}`, `DELETE /api/spotify/accounts/{id}`, `GET /api/spotify/accounts/connect/callback`
- 권한: 로그인한 본인
- 입력: 수정의 `displayName` 에 `null` 을 받는다. 빈 문자열과 공백도 이름을 비운다
- 출력: 목록과 한 건에 `isLinked`(로그인 연결이 살아 있는지), `keyCount`, `widgetTokenCount` 를 더한다
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/manage/connections/spotify`
- 고칠 파일: `src/spotify/player.rs`, `src/routes/spotify/accounts.rs`, `src/spotify/account.rs`, `src/spotify/connect.rs`
- 구현할 때:
    - `isLinked` 는 로그인 정보에 access token 이 남아 있을 때만 `true` 다. refresh token 이 없으면 access token 이 만료되기 전까지만 `true` 다. Spotify 가 access token 과 갱신을 모두 거절하면 `false` 가 된다.
    - 다시 연결해도 있는 이름을 바꾸지 않는다. 이름이 비어 있을 때만 Spotify 의 이름을 넣는다.
    - 삭제하면 키와 위젯 토큰, 연결에 쓴 로그인 정보도 함께 지운다. 다른 Spotify 계정이 같은 로그인 정보를 쓰면 남긴다. 화면은 지워질 키와 위젯의 수를 보여 준다.
- 시험할 것:
    - [ ] 이름을 정한 계정을 다시 연결해도 이름이 남는다
    - [ ] `null` 로 지운 이름은 `displayName: null` 로 온다. 화면은 `spotifyUserId` 를 보이고, 다시 연결하면 Spotify 의 이름이 들어간다
    - [ ] 로그인 연결이 끊긴 계정의 `isLinked` 가 `false` 다
    - [ ] 삭제한 뒤 저장된 로그인 정보가 남지 않는다

### 이벤트 로그의 해결 처리

- 새로 만드는 주소: `POST /api/logs/resolve`, `DELETE /api/logs/{id}/resolve`
- 권한: `log:write` (admin, operator)
- 입력: 여러 건은 `{ ids }`(1~200개) 또는 `{ service, errorCode, before }`(모두 필수). 두 모양을 섞으면 400 이다
- 출력: 여러 건은 `{ resolved: 개수 }`, 되돌리기는 `{ resolved: false }`. 없으면 404 `LOG_EVENT_NOT_FOUND`
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/admin/logs`, `/admin/logs/[eventId]`
- 고칠 파일: `src/routes/logs.rs`, `src/logs/event.rs`
- 구현할 때:
    - `before` 를 받는 것은 화면을 연 뒤에 생긴 오류까지 해결로 바꾸지 않으려는 것이다.
    - `before` 와 같은 시각의 기록까지 해결한다. 기록의 시각을 밀리초까지 저장하므로 그 뒤 같은 초에 생긴 기록은 남는다.
- 시험할 것:
    - [ ] 이미 해결된 것은 개수에 들어가지 않는다
    - [ ] `before` 뒤에 생긴 기록이 남는다
    - [ ] 되돌린 기록이 미해결 목록에 나온다

## 4순위. 다른 것을 기다리거나 나중에 해도 되는 것

"기다리는 것" 이 있으면 풀린 뒤에 만들거나 배포한다.

| 항목 | 쓰는 사이트 | 스키마 변경 | 상태 |
| --- | --- | --- | --- |
| 블로그 로그 한 건 | blog | 없음 | 시안을 기다림 |
| 관련 글 | blog | 없음 | 구현됨 |
| 검색어가 있는 위치 | blog | 없음 | 구현됨 |
| 관리자의 숨김과 비밀 댓글 나누기 | blog, gumyo | 필요 | 구현됨 |
| 같은 글을 두 번 만들지 않기 | blog | 필요 | 구현됨 |
| 조회수 | blog, gumyo | 없음 | 구현됨 |
| 지운 블로그 로그의 영구 삭제 | blog, gumyo | 없음 | 구현됨 |
| 파일 종류별 사용량 | storage | 없음 | 구현됨 |
| 요청 기록 | gumyo | 없음 | 구현됨 |
| 내 세션 | gumyo | 없음 | 정한 뒤 |
| 팔로우 목록 | gumyo | 없음 | 구현됨 |
| 메일 제목 목록 | gumyo | 없음 | 정한 뒤 |
| 날씨 예보 캐시 | gumyo | 없음 | 구현됨 |

### 블로그 로그 한 건

- 새로 만드는 주소: `GET /api/blog/messages/{id}`
- 권한: 공개
- 입력: 없음
- 출력: `{ message, prev, next }`. `prev` 와 `next` 는 `{ id, createdAt }` 또는 `null` 이다. 지운 로그는 404 `NOT_FOUND`
- 스키마 변경: 없음
- 쓰는 화면: blog 로그 상세 주소, 홈의 최근 로그, 로그의 JSON-LD 주소
- 기다리는 것: 새 화면이므로 시안 승인이 먼저다
- 고칠 파일: `src/routes/blog/messages.rs`, `src/routes/blog/mod.rs`
- 구현할 때:
    - 앞뒤 순서와 글쓴이 조건은 "블로그 로그 목록" 과 같다.
- 시험할 것:
    - [ ] 첫 로그와 마지막 로그는 `prev` 와 `next` 가운데 하나가 `null` 이다
    - [ ] 같은 초에 쓴 로그도 앞뒤 순서가 목록과 같다
    - [ ] 지운 로그와 형식이 틀린 id 는 404 다

### 관련 글

- 새로 만드는 주소: `GET /api/blog/posts/{id}/related`
- 권한: 공개. 공개가 아닌 글의 관련 글은 `post:read` 가 있을 때만 준다. 권하는 글은 누구에게나 공개한 글뿐이다
- 입력: `limit`(1~10, 기본 4)
- 출력: `{ posts: [글 요약] }`. 같은 태그 수, 같은 카테고리, 발행 시각 순이고 현재 글은 뺀다
- 스키마 변경: 없음
- 쓰는 화면: blog 글 상세의 관련 글
- 기다리는 것: 없음
- 고칠 파일: `src/blog/post.rs`, `src/routes/blog/posts.rs`
- 시험할 것:
    - [ ] 태그가 없는 글에도 목록이 나온다
    - [ ] 겹치는 태그가 있는 다른 카테고리의 글이 앞에 온다
    - [ ] 공개 글이 모자라면 있는 만큼만 준다
    - [ ] 공개가 아닌 글의 id 는 방문자에게 404 다
    - [ ] 조회수가 오르지 않는다

### 검색어가 있는 위치

- 고치는 주소: `GET /api/blog/posts?keyword=`
- 권한: 공개
- 입력: 그대로
- 출력: `keyword` 가 있을 때만 항목에 `match: { in, excerpt }` 를 더한다. `in` 은 `title`, `body`, `tag` 중 하나다. 있는 `excerpt` 는 그대로다
- 스키마 변경: 없음
- 쓰는 화면: blog 검색 결과의 요약
- 기다리는 것: 없음
- 고칠 파일: `src/blog/post.rs`, `src/blog/text.rs`
- 구현할 때:
    - `in` 은 제목, 본문, 태그 순서로 먼저 찾은 곳 하나다. `match.excerpt` 는 `in` 과 상관없이 마크다운 표시를 걷어낸 본문에서 검색어의 앞뒤를 자른 것이다. 코드 블록은 나머지 본문에 없을 때만 찾는다.
    - 링크 주소처럼 표시 속에만 있거나, 악센트처럼 DB 만 같은 글자로 보는 말이면 지금의 `excerpt` 와 같다.
    - 자르는 자리가 이모지, 국기, 분해된 한글처럼 여러 코드로 된 글자의 가운데면 그 글자를 통째로 뺀다. 그래서 200자보다 몇 자 짧을 수 있다. 있는 `excerpt` 는 지금처럼 200번째에서 자른다.
- 시험할 것:
    - [ ] 제목, 본문 뒤쪽, 태그, 코드 블록 안의 단어마다 `in` 과 앞뒤 문장이 맞다
    - [ ] 대소문자가 다른 단어도 찾는다
    - [ ] 이모지 옆에서 잘라도 글자가 깨지지 않는다

### 관리자의 숨김과 비밀 댓글 나누기

- 고치는 주소: `PATCH /api/blog/admin/comments/{id}`, `GET /api/blog/admin/comments`, `GET /api/blog/comments`, `PATCH /api/blog/comments/{id}`
- 권한: `comment:write`, `comment:read` (admin, editor), 공개
- 입력: 그대로 `{ isHide }`
- 출력: 관리자의 숨김을 작성자의 비밀 설정과 따로 저장한다. 목록에 `isModerated` 와 `isSecret` 을 더한다. 원본 앱을 위해 `isHide` 는 둘 중 하나라도 참이면 `true` 로 준다. 관리자용 수정의 응답은 `{ commentId, isHide, isModerated, postId }` 이고 `isHide` 는 바꾼 뒤에 실제로 가려지는지다
- 스키마 변경: 필요. `comments.moderated_at`. "스키마 변경" 참고
- 쓰는 화면: blog 댓글 관리 메뉴와 수정 폼, `gumyo.net/admin/blog/comments`
- 기다리는 것: 운영 DB 에 `comments.moderated_at` 을 넣는 것. 열이 없으면 댓글의 조회와 작성, 숨김이 실패하므로 배포보다 먼저 넣는다
- 고칠 파일: `src/routes/blog/admin/comments.rs`, `src/routes/blog/comments.rs`, `database/schema.sql`
- 구현할 때:
    - 관리자의 숨김은 관리자만 풀 수 있다.
    - 스키마를 바꾸기 전에 가려진 댓글은 그대로 둔다.
    - 관리자가 다시 보여도 작성자가 비밀로 쓴 댓글은 공개되지 않는다.
    - 관리자가 숨긴 동안 작성자가 본문과 함께 보낸 `isHide: true` 는 저장하지 않는다. 원본의 수정 폼이 가려진 상태를 본문과 함께 그대로 다시 보내므로 작성자의 뜻인지 알 수 없다. `isHide` 만 보내면 저장한다.
    - 새 앱의 수정 폼은 비밀 여부의 처음 값으로 `isSecret` 을 쓰고, 사용자가 바꾼 때만 `isHide` 를 보낸다. 관리자가 숨긴 댓글(`isModerated`)을 비밀로 바꿀 때는 본문과 따로 `isHide` 만 보내고 응답의 `isSecret` 으로 확인한다.
- 시험할 것:
    - [ ] 관리자가 숨긴 댓글은 작성자가 비밀 설정을 바꿔도 가려져 있다
    - [ ] 작성자의 비밀 설정이 남아 있다
    - [ ] 관리자가 다시 보이면 원래 설정대로 나온다

### 같은 글을 두 번 만들지 않기

- 고치는 주소: `POST /api/blog/posts`, `POST /api/blog/messages`
- 권한: `post:write`, `message:write` (admin, editor)
- 입력: 글은 `createKey`(uuid), 블로그 로그는 `id`(uuid). 둘 다 선택이고, 없으면 지금과 같다
- 출력: 모양은 그대로. 같은 값으로 다시 오면 처음 만든 글의 지금 상태와 `revision`, 또는 로그의 id 를 준다
- 스키마 변경: 글은 필요. `posts.create_key`. "스키마 변경" 참고. 블로그 로그는 없음
- 쓰는 화면: blog 편집기의 새 글 첫 저장, 로그 작성기의 다시 보내기
- 기다리는 것: 글은 운영 DB 에 `posts.create_key` 를 넣는 것. 열이 없으면 `createKey` 를 보내지 않아도 글을 만들지 못하므로 배포보다 먼저 넣는다. 블로그 로그는 없음
- 고칠 파일: `src/blog/edit.rs`, `src/routes/blog/messages.rs`, `database/schema.sql`
- 구현할 때:
    - 다시 온 요청의 본문이 달라도 덮어쓰지 않는다. 편집기가 받은 `revision` 으로 이어서 저장한다.
    - 검증에 실패한 요청은 키를 쓰지 않는다. 키로 만든 글을 지운 뒤에 같은 키로 다시 보내면 새 글을 만든다.
- 시험할 것:
    - [ ] 같은 키를 두 번, 동시에 두 번 보내도 글이 하나다
    - [ ] 다른 사람이 쓴 로그의 id 는 400 이다
    - [ ] 지운 로그의 id 로 다시 보내도 새로 만들거나 되돌리지 않는다
    - [ ] 그림이 붙은 로그에 그림이 한 번만 붙는다

### 조회수

- 새로 만드는 주소: `POST /api/blog/posts/{id}/view`
- 고치는 주소: `GET /api/blog/posts/{id}`
- 권한: 공개
- 입력: 알리는 주소에는 본문이 없다. 글 조회에 `track=false` 를 더한다. 보내면 조회수를 세지 않고, 보내지 않으면 지금처럼 매번 센다
- 출력: 알리는 주소는 204. 같은 방문자의 같은 글은 30분에 한 번만 센다. 공개가 아닌 글은 404. 글 조회의 출력은 그대로다
- 스키마 변경: 없음. 중복은 메모리에서 확인한다
- 쓰는 화면: blog 글 상세, `gumyo.net/admin/blog/posts` 의 조회수
- 고칠 파일: `src/blog/post.rs`, `src/blog/mod.rs`, `src/routes/blog/posts.rs`
- 구현할 때:
    - 지금은 글 조회가 세므로 앱이 캐시를 다시 받을 때만 오른다. 새 앱은 글 조회에 `track=false` 를 보내고 이 주소로만 센다.
    - 같은 방문자인지는 `X-Forwarded-For` 의 첫 주소로 정한다. 새 앱의 서버가 부르면 "요청 한도의 안내" 처럼 방문자의 주소를 넘긴다.
    - 관리자의 방문도 센다. 지금처럼 방문자를 가리지 않는다.
    - 원본 blog 를 전환하기 전에는 글 조회의 계산을 없애지 않는다. 먼저 없애면 조회수가 멈춘다. 도메인을 옮기면서 뺀다.
- 시험할 것:
    - [ ] 같은 방문자가 여러 번 열어도 30분에 한 번만 오른다
    - [ ] 다른 방문자는 따로 센다
    - [ ] 초안은 404 다
    - [ ] `track=false` 로 연 글은 조회수가 오르지 않는다

### 지운 블로그 로그의 영구 삭제

- 새로 만드는 주소: `GET /api/blog/lifecycle/purge-messages`, `POST /api/blog/lifecycle/purge-messages`
- 권한: 정기 작업용 비밀 값
- 입력: 없음. 보관 기간은 상수로 둔다
- 출력: `{ messagesDeleted, imagesDeleted }`
- 스키마 변경: 없음
- 쓰는 화면: blog 로그 삭제(`blog-02`), `gumyo.net/admin/messages` 의 되돌리기 기한
- 기다리는 것: 보관 기간의 확인. 권하는 안인 30일로 만들었다. 확인을 받기 전에는 정기 작업에 등록하지 않는다
- 고칠 파일: `src/routes/blog/lifecycle.rs`, `src/routes/blog/images.rs`
- 구현할 때:
    - 다른 로그, 글, 작업본이 쓰지 않는 그림만 지운다.
    - 그림 행을 먼저 지우면 연결도 사라진다. 로그, 저장소, 그림 행의 순서로 지운다.
    - 저장소에서 지우지 못한 그림은 다음 실행에서 다시 지우지 않는다. `GET /api/blog/admin/images?usage=unused` 에 나오므로 관리 화면에서 지운다.
- 시험할 것:
    - [ ] 기한이 지난 로그만 지워지고 하루 남은 로그는 남는다
    - [ ] 글에도 쓰인 그림이 남는다
    - [ ] 되돌린 로그가 남는다
    - [ ] 저장소 삭제가 실패하면 그림 행이 남는다
    - [ ] 비밀 값이 없으면 401 이다

### 파일 종류별 사용량

- 새로 만드는 주소: `GET /api/drive/usage`
- 권한: 로그인한 본인
- 입력: `folderId`(선택, `root` 허용)
- 출력: `[{ kind, count, sizeBytes }]`. `kind` 는 파일 목록과 같은 규칙이다. 용량이 큰 것부터 준다
- 스키마 변경: 없음
- 쓰는 화면: storage 종류 필터의 개수와 용량 막대의 종류별 보기
- 기다리는 것: 없음
- 고칠 파일: `src/drive/usage.rs`, `src/drive/kind.rs`, `src/routes/drive/assets.rs`, `src/routes/drive/mod.rs`
- 구현할 때:
    - `count` 는 목록에 보이는 파일, `sizeBytes` 는 사용량에 드는 파일로 센다. 준비한 지 10분이 지난 업로드는 목록에 없지만 하루 동안 용량을 차지하므로 `count` 가 0 이고 `sizeBytes` 가 있는 종류가 올 수 있다.
- 시험할 것:
    - [ ] 합계가 한도 조회의 `used` 와 같다
    - [ ] 폴더 하나의 개수가 목록의 전체 수와 같다
    - [ ] 남의 폴더는 404 다
    - [ ] 파일이 없으면 빈 배열이다

### 요청 기록

- 새로 만드는 주소: `GET /api/admin/requests`
- 고치는 주소: `GET /api/logs/purge`
- 권한: `log:read` (admin, operator)
- 입력: `path`(경로의 일부), `status`(100~599), `failedOnly`, `userId`, `from`, `to`, `page`, `limit`(1~200, 기본 30)
- 출력: 쪽 목록 `{ id, method, path, statusCode, userId, userEmail, ip, userAgent, durationMs, errorCode, createdAt }`. 정기 정리의 응답에는 `requestLogDeleted` 를 더한다
- 스키마 변경: 없음. `api_request_log` 테이블과 색인이 이미 있다
- 쓰는 화면: `gumyo.net/admin/logs/requests`, `/admin` 의 시간별 요청, `/admin/users/[userId]` 의 최근 요청
- 기다리는 것: 없음. 권하는 안대로 다시 쌓는다
- 고칠 파일: 새 파일 `src/routes/admin/requests.rs`, `src/middleware/request_log.rs`, `src/logs/request.rs`. `src/logs/purge.rs`
- 구현할 때:
    - 요청을 1초 또는 200건 단위로 묶어서 기록한다. 화면에는 그만큼 늦게 나온다. 상태 확인, 로그 수신, metrics 수신, Spotify 위젯 조회는 기록하지 않는다.
    - 경로에 든 토큰은 이벤트 로그와 같은 함수로 가리고, 쿼리는 저장하지 않는다.
    - `userEmail` 과 `userAgent` 는 `user:get` 이 있는 사람에게만 채운다.
    - 90일이 지난 기록은 정기 정리가 지운다.
    - `/api/auth/*` 의 기록에는 사용자가 없다.
- 시험할 것:
    - [ ] operator 가 받은 `userEmail` 과 `userAgent` 가 `null` 이다
    - [ ] 토큰이 든 경로가 가려져 있다
    - [ ] 기록하지 않기로 한 요청이 없다
    - [ ] 응답 시간이 눈에 띄게 늘지 않는다

### 내 세션

- 새로 만드는 주소: `GET /api/me/sessions`, `DELETE /api/me/sessions/{id}`
- 권한: 로그인한 본인
- 입력: 없음
- 출력: `[{ id, ipAddress, userAgent, createdAt, updatedAt, expiresAt, isCurrent }]`. 끊기는 `{ id }`. 없으면 404
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/manage` 의 내 세션(추가 후보)
- 기다리는 것: 시안에 이 화면을 넣을지 정한다
- 고칠 파일: 새 파일 `src/routes/me.rs`
- 구현할 때:
    - 응답에 세션 토큰을 싣지 않고 `id` 로 끊는다. better-auth 와 맞춘 세션 목록 API 는 로그인한 지 하루가 지나면 쓸 수 없어 이 화면에 맞지 않는다.
- 시험할 것:
    - [ ] 로그인한 지 하루가 지난 세션으로도 된다
    - [ ] 남의 세션 id 는 404 다
    - [ ] 응답에 토큰이 없다

### 팔로우 목록

- 새로 만드는 주소: `GET /api/blog/admin/follows`
- 권한: `message:read` (admin, editor)
- 입력: `userId`, `page`, `limit`
- 출력: 쪽 목록 `{ followerId, followerEmail, followingId, followingEmail, createdAt }`
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/admin/messages/follows`
- 기다리는 것: 없음. 화면을 남길지는 "먼저 정할 것" 에 있다
- 고칠 파일: `src/routes/blog/admin/follows.rs`
- 구현할 때:
    - 두 이메일은 `user:get` 이 있는 사람에게만 채운다.
- 시험할 것:
    - [ ] editor 가 받은 이메일이 `null` 이다
    - [ ] `userId` 가 양쪽 어디에 있어도 찾는다

### 메일 제목 목록

- 새로 만드는 주소: `GET /api/mail/admin/messages`
- 권한: `mail:read` (admin)
- 입력: `accountId`(필수), `folderId`, `q`, `isRead`, `hasAttachments`, `page`, `limit`
- 출력: 쪽 목록 `{ id, accountId, folderId, folderName, subject, fromAddress, isRead, hasAttachments, receivedAt }`
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/admin/mail/messages`
- 기다리는 것: 관리 화면에 메일 제목을 보일지 정한다. 권하는 안은 만들지 않는 것이다. 계정 상세의 폴더별 건수로 대신한다
- 고칠 파일: 새 파일 `src/routes/mail/admin.rs`
- 구현할 때:
    - 색인이 모두 계정으로 시작하므로 `accountId` 를 필수로 한다. 본문은 싣지 않는다.
- 시험할 것:
    - [ ] `accountId` 가 없으면 400 이다
    - [ ] 응답에 본문이 없다

### 날씨 예보 캐시

- 새로 만드는 주소: `GET /api/weather/admin/cache`, `DELETE /api/weather/admin/cache`
- 권한: `weather:read`, `weather:delete` (admin, operator)
- 입력: 비우기는 쿼리 `nx`, `ny`, `kind`(모두 선택)
- 출력: `{ capacity, entries: [{ kind, nx, ny, baseDate, baseTime, expiresAt, isNoData }] }`. 비우기는 `{ removed }`
- 스키마 변경: 없음
- 쓰는 화면: `gumyo.net/admin/weather/cache`
- 기다리는 것: 없음. 화면을 남길지는 "먼저 정할 것" 에 있다. 발표마다 키가 바뀌어 쓸 일이 드물다
- 고칠 파일: `src/weather/kma.rs`, `src/routes/weather/admin.rs`
- 구현할 때:
    - hub 의 옛 화면은 쓰지 않는 테이블을 읽는다. 이 API 는 실제로 쓰는 메모리의 캐시를 읽는다.
    - `kind` 는 `current`, `ultra-short`, `short-term` 이다. `capacity` 는 2000 이다. 발표 판(`/version`)의 캐시는 보이지도 비우지도 않는다.
- 시험할 것:
    - [ ] 비운 격자를 다시 조회하면 기상청을 부른다
    - [ ] 서버를 다시 켜면 비어 있다

## 스키마 변경

아래 것 말고는 지금 스키마로 된다. hub 의 `database/schema.sql` 은 색인을 빼고 모두 고쳤다. 운영 DB 에 반영하는 일은 하나씩 사용자 확인을 받는다.

| 바꿀 것 | 종류 | 쓰는 항목 | 순위 |
| --- | --- | --- | --- |
| `tags.tag` | 조합 규칙과 유일 제약 | 태그와 카테고리 만들기 | 3순위 |
| `categories.category` | 조합 규칙과 유일 제약 | 태그와 카테고리 만들기 | 3순위 |
| `comments.moderated_at` | 새 열 | 관리자의 숨김과 비밀 댓글 나누기 | 4순위 |
| `posts.create_key` | 새 열과 유일 제약 | 같은 글을 두 번 만들지 않기 | 4순위 |
| `messages` | 색인. 느려질 때만 | 블로그 로그 목록 | 3순위 |

```sql
ALTER TABLE comments ADD COLUMN moderated_at datetime NULL;
ALTER TABLE posts
    ADD COLUMN create_key varchar(36) NULL,
    ADD CONSTRAINT uq_posts_create_key UNIQUE (create_key);

ALTER TABLE tags MODIFY tag varchar(255) COLLATE utf8mb4_0900_as_ci NOT NULL;
ALTER TABLE categories MODIFY category varchar(255) COLLATE utf8mb4_0900_as_ci NOT NULL;
ALTER TABLE tags ADD CONSTRAINT uq_tags_tag UNIQUE (tag);
ALTER TABLE categories ADD CONSTRAINT uq_categories_category UNIQUE (category);

CREATE INDEX idx_messages_deleted_created ON messages (deleted_at, created_at);
```

반영하는 순서:

1. 시험 서버의 DB 에 적용하고 비교 도구를 다시 돌린다.
2. 운영 hub 를 전환하고 안정된 뒤에 운영에 적용한다. hub 의 전환 계획은 스키마가 같다는 것을 전제로 되돌리기를 정했다.
3. 새 열 두 개는 이 문서의 API 가 든 hub 보다 먼저 넣는다. 열이 없으면 글 만들기와 댓글이 실패한다.
4. 태그와 카테고리는 조합 규칙을 바꾼 뒤에 유일 제약을 건다. 순서가 바뀌면 악센트나 탁점만 다른 이름을 만들 때 실패한다. hub 는 유일 제약이 있는 DB 와 없는 DB 에서 모두 동작하므로 배포한 뒤에 걸어도 된다.
5. 적용하기 직전에 백업한다.

유일 제약을 걸기 전에 확인할 것:

- [ ] 새 조합 규칙으로 이름이 겹치는 행을 찾아 합쳤다. 합칠 때 `post_tags`, `posts`, `post_drafts` 의 연결도 옮겼다

```sql
SELECT tag COLLATE utf8mb4_0900_as_ci AS name, COUNT(*) AS total FROM tags GROUP BY name HAVING total > 1;
SELECT category COLLATE utf8mb4_0900_as_ci AS name, COUNT(*) AS total FROM categories GROUP BY name HAVING total > 1;
```

쓰기로 하면 스키마를 바꿔야 하지만 아직 정하지 않은 것도 있다. 정한 뒤에 DDL 을 쓴다.

- 관리자가 한 일을 남기는 기록 테이블
- 메일 임시 저장에 첨부를 잇는 테이블이나 열
- 글과 이미지를 잇는 테이블. "블로그 이미지 관리" 의 사용처 조회가 느릴 때만 검토한다

## 운영 데이터를 확인할 것

스키마는 그대로지만 배포하기 전에 운영 데이터를 봐야 하는 항목이다.

- [ ] 사이트에 표시하는 이력서: 관리자가 가진 web 이력서가 있다
- [ ] 끊긴 업로드 정리: 처음 돌릴 때 지워질 행의 수를 먼저 센다
- [ ] 블로그 로그 목록: `message:write` 권한이 없는 사용자의 옛 글이 몇 개인지, 빠져도 되는지 확인한다
- [ ] 블로그 사이트 설정: `invalid` 에 나올 링크가 있는지 본다
- [ ] 그룹의 색: `#rrggbb` 로 저장된 그룹이 있는지 본다
- [ ] 반복 일정: 반복의 끝이 9999년을 넘게 저장된 일정이 있는지 본다. 있으면 `9999-12-31T23:59:59.000Z` 로 바꾼다
- [ ] 토큰과 키: 종류마다 20개를 넘게 가진 사용자가 있는지 본다. 있으면 줄일 때까지 새로 발급하지 못한다
- [ ] 파일: 실제 R2 가 내려받기용 머리글과 복사 요청을 받는지 시험한다
- [ ] 정기 작업: 끊긴 업로드 정리와 영구 삭제를 서버 cron 에 더할 때 비밀 값이 설정돼 있다

## 먼저 정할 것

사용자가 정해야 만들 수 있거나 모양이 바뀌는 것이다. 권하는 안을 먼저 적었다. 답이 없어도 만들 수 있는 것은 권하는 안으로 만들었다.

| 정할 것 | 권하는 안 | 걸리는 항목 | 지금 |
| --- | --- | --- | --- |
| 요청 기록을 다시 쌓을지 | 쌓는다 | 요청 기록, 관리 현황 | 권하는 안으로 만들었다 |
| API 토큰으로 인증하는 기능을 만들지 | 만들 때까지 발급을 숨긴다 | 토큰과 키 발급 | 인증하는 기능은 만들지 않았다 |
| 관리 화면에 메일 제목을 보일지 | 폴더별 건수만 보인다 | 메일 제목 목록 | 건수는 계정 상세에 있다 |
| 팔로우와 예보 캐시 화면을 남길지 | 마지막에 만든다 | 팔로우 목록, 날씨 예보 캐시 | API 는 있다 |
| 이력서의 공개 여부 값이 무엇을 뜻하게 할지 | 운영 데이터를 본 뒤 정한다 | 사이트에 표시하는 이력서 | 전과 같다 |
| 저장된 종류와 다른 바른 내용의 이력서 저장을 받을지 | 거절한다 | 내 이력서 한 건 | 전처럼 받는다 |
| 관리자가 끈 구독을 사용자가 켤 수 있는지 | 켤 수 없다 | 캘린더 구독 | 권하는 안으로 만들었다 |
| 관리자가 끈 메일 계정과 AI 연결을 사용자가 켤 수 있는지 | 켤 수 없다. 구독과 같다 | 메일 계정 관리, AI 관리 | 전과 같다 |
| 지운 블로그 로그의 보관 기간 | 30일 | 지운 블로그 로그의 영구 삭제 | 30일로 만들었다. 정기 작업에는 없다 |
| `#rrggbb` 로 저장된 그룹 색을 9개 값으로 바꿀지 | 수를 센 뒤 가까운 색으로 한 번에 바꾼다 | 그룹의 일정 수와 순서 | 바꾸지 않았다 |
| `gumyo.net/manage` 에 내 세션을 넣을지 | 시안에서 정한다 | 내 세션 | 만들지 않았다 |

메일 계정과 AI 연결은 관리자가 끈 것과 본인이 끈 것을 나눠야 이 규칙을 지킬 수 있다. 나누는 방법은 답을 받은 뒤에 정한다.

## 만드는 순서

공통 규칙과 1순위부터 4순위까지 구현했다. 구현하지 않은 넷은 "우선순위" 에 있다. 남은 순서는 이렇다.

1. 영역별로 만든 것을 합치고 전체 시험, 원본 비교, 앱 연동 시험을 돌린다. hub 의 `docs/PROCESS.md` 에 원본과 다른 동작을, `docs/memory/endpoint-permissions.md` 에 새 경로를 적는다
2. 시험 서버에서 "스키마 변경" 과 실제 R2, 메일 서버를 확인한다
3. 운영에 "스키마 변경" 의 새 열을 넣고 배포한다
4. 끊긴 업로드 정리를 정기 작업에 더한다. 영구 삭제는 보관 기간을 확인받은 뒤에 더한다
5. 남은 항목은 기다리는 것이 풀리는 대로 한다

hub 의 화면 코드를 지울 때 `Ai::is_configured`, `Drive::delete_asset_of_anyone`, `ApiTokens::delete`, `Resource::viewing` 은 새 API 가 쓰므로 함께 지우지 않는다. `Mail::synchronize_for_owner` 는 화면만 쓰므로 함께 지운다.

## 받아들이지 않은 제안

합치면서 다른 모양으로 받아들인 것은 "합치면서 정한 것" 에 있다. 여기에는 만들지 않는 것만 적는다.

인증과 공통:

- **검색 한도를 위한 서버 사이의 비밀 머리글**: 새 앱의 서버가 방문자의 주소를 넘기면 방문자별로 셀 수 있다. `Retry-After` 만 더한다.
- **429 본문에 분당 한도인지 하루 한도인지 적기**: `x-ratelimit-limit` 값과 `Retry-After` 의 길이로 구분된다. 브라우저가 이 머리글을 읽게 여는 것으로 충분하다.
- **`GET /api/auth/permissions`**: 세션 조회의 `permissions` 로 합쳤다. 요청을 하나 더 만들 이유가 없다.
- **사용자의 시간대 변경**(본인용 `update-user` 와 관리자용 `PATCH /api/admin/users/{id}`): 일정은 시계 값으로 저장돼 있어 시간대를 바꾸면 모든 일정의 실제 시각이 바뀐다. 동기화 값은 일정의 수정 시각으로 정하므로 휴대폰은 바뀐 것을 모른다. "오늘" 문제는 시간대를 읽는 것으로 풀린다.

블로그:

- **사이트 설정 충돌의 코드 나누기**: 원본 blog 가 `BLOG_SITE_LINK_CONFLICT` 로 충돌 화면을 띄운다. 코드를 바꾸면 모르는 409 가 되어 저장 실패로만 나온다. `force` 만 받아들였다.
- **`GET /api/blog/stats`**: 글 수와 주제 수는 "조건별 글 수", 로그 수는 "블로그 로그 목록" 의 `totalElements` 로 채운다. 로그인 화면의 요청이 네 개에서 두 개로 준다.
- **있는 `GET /api/blog/images` 의 봉투와 삭제의 기본 동작 바꾸기**: 원본 blog 가 `data.images` 를 읽고 삭제를 조건 없이 부른다. 관리용 경로를 따로 둔다.
- **업로드 서버가 완료 응답을 그대로 전달하기**: 이미지 한 건 조회와 목적이 같다. hub 만 배포하면 되는 쪽을 골랐다.
- **업로드 서버의 `error` 를 객체로 바꾸기**: 원본 storage 가 문자열로 그린다. 최상위 `code` 를 더하는 방식으로 받아들였다.
- **블로그 로그 목록의 `canDelete`**: 공개 목록은 쿠키 없이 받아 캐시하므로 항상 거짓이 된다. 화면이 세션의 권한과 글쓴이로 정한다.

캘린더와 AI:

- **`GET /api/calendar/events/digest`**(AI 에게 줄 일정 글): 문구와 언어, 길이 줄이기는 앱이 할 일이다. "일정 검색" 이 펼치지 않은 일정을 기간 상한 없이 준다.
- **`CALENDAR_INVALID_EVENT_PERIOD` 코드**: 두 날짜를 보낼 때는 이미 `VALIDATION_ERROR` 다. 같은 잘못에 코드가 둘이 된다. `fields` 의 `before_start` 로 알린다.
- **AI 대화의 이전 쪽 조회와 중단된 답변 저장**: calendar 는 닫으면 대화가 사라지는 동작을 유지하기로 했다. 중단된 답변을 저장하면 외부 앱의 대화 기록도 바뀐다. 대화를 저장하기로 다시 정하면 검토한다.
- **그룹 색을 색 이름 9개로 바꾸고 데이터 옮기기**: 원본 calendar 는 `bg-red-500` 모양만 알아 `red` 같은 값은 회색으로 그린다. 저장하는 모양은 그대로 두고 새 앱이 토큰에 연결한다. `#rrggbb` 로 저장된 그룹을 이 모양으로 바꿀지는 "먼저 정할 것" 에 있다.
- **다시 발급하면 끈 구독이 켜지게 하기**: 관리자의 조치를 본인이 되돌리는 정책 변경이다. `isActive` 로 상태만 알린다.

드라이브:

- **`GET /api/drive/items`**(폴더와 파일을 합친 목록): 폴더 전체를 한 번에 받으므로 화면에서 정렬한다. 폴더를 첫 쪽에만 보이면 쪽마다 되풀이되는 문제도 없다.
- **`GET /api/drive/limits`**: 한도 조회의 `limits` 로 합쳤다. 업로드 화면이 이미 부른다.
- **썸네일 주소와 256px 재생성**: 응답 크기와 시간을 재지 않은 제안이다. 썸네일을 쓰지 않는 트리는 `thumbnail=false` 로 줄인다. 재생성은 업로드 서버와 hub 를 함께 바꾸고 원본을 모두 다시 읽어야 한다.
- **`GET /api/drive/archive`**(ZIP): 모든 파일이 hub 의 메모리를 지나고 의존성도 늘어난다. 여러 파일은 내려받기 주소로 차례로 받고, 폴더를 고르면 받을 수 없다고 알린다.

이력서:

- **web 이력서의 주소와 메일 형식 검사**: 운영 데이터가 통과하지 못하면 다른 항목의 저장까지 막힌다. 고치는 사람이 관리자뿐이므로 resume 편집 화면의 Zod 스키마에서 검사한다.
- **`POST /api/resume/validate`**: 화면의 Zod 스키마와 `error.fields` 로 충분하다.

관리 화면:

- **위젯 토큰의 만료일**: 저장할 열이 없다. 켜기와 끄기로 관리한다.
- **빈 전달 메일 거절**: 덧붙이는 글 없이 전달하는 것이 정상이다. 새 메일과 답장에만 적용한다.
- **시안에 쓰는 화면이 없는 것**: 태그 합치기, AI 사용량 집계, 날씨 키의 날짜별 사용량, 사용자별 저장 용량 목록, 보관 위치 이동을 손으로 실행하기, 메일 주기 동기화, 오래된 첨부 자동 정리가 조사에 있었다. 채택한 API 에는 쓰는 화면이 있어야 하므로 만들지 않는다. 시안에 들어가면 다시 검토한다.

사이트 제안을 검토할 때 관리 화면용 API 는 판정을 미뤘다. 그 판정은 2순위와 3순위에 반영했다.
