# gumyo

`gumyo.net` 이다. hub 가 그리던 관리 화면과 정책 화면을 옮긴 곳이다. hub 는 API 만 맡는다. 화면은 한국어 하나다.

- `/admin` 은 모든 사용자의 자료를 다루는 관리 화면, `/manage` 는 로그인한 사람이 자기 자료를 다루는 화면, `/policy` 는 개인정보처리방침과 이용약관이다.
- 루트(`/`)는 비워 둔다. 404 다. 홈페이지는 따로 기획한다.
- 모양은 Sharpening 의 운영 관리 콘솔 예시를 따른다. 직접 만든 조각과 이유는 [대조표](../single-app/sharpening-table.md)의 "gumyo 관리 화면"에 있다.

## 코드

| 자리 | 내용 |
| --- | --- |
| `src/app/sites/gumyo/{admin,manage}/(console)/` | 화면마다 `withConsoleAccess({ section, path, permission }, render)` 하나 |
| `src/shared/gumyo/constants/console-menu.ts` | 메뉴, 탭, 탭마다의 권한 |
| `src/widgets/gumyo/` | 화면마다의 조회, 변경, 조립 |
| `src/features/gumyo/` | 속성만 받는 조각 |
| `src/entities/gumyo/` | 이 사이트만 쓰는 hub 자료 |
| `src/shared/gumyo/` | 주소의 조건, 기간, 오류 문구, 조회 키 |

- 블로그, 일정, 파일, AI, 웹 이력서의 자료는 다른 사이트와 함께 쓰는 `src/entities` 의 것을 쓴다. 블로그와 웹 이력서의 변경은 Server Action 이라야 blog 와 resume 의 캐시가 함께 비워진다.
- 그 밖의 자료는 서버가 `PrefetchQueries` 로 미리 읽고, 화면이 같은 조회 옵션으로 이어 쓴다. 변경은 브라우저가 hub 를 바로 부른다.
- 목록의 조건, 정렬, 쪽은 주소에만 있다. 상세의 주소는 목록의 조건을 `list` 하나에 싣는다. 돌아가기와 이전, 다음이 이것을 읽는다.
- 본인용과 관리자용은 자료의 모양이 달라 화면 파일을 나누고 조각을 함께 쓴다.

## 권한

| 사람 | `/admin` | `/manage` |
| --- | --- | --- |
| 비로그인 | 로그인 화면. 원래 주소와 쿼리로 돌아온다 | 로그인 화면. 위와 같다 |
| 사용자 | 로그인 화면이 이메일과 이유를 보인다 | 모두 |
| 편집자 | 현황, 블로그, 메시지 | 모두 |
| 운영자 | 현황, 날씨, 로그, 수집 토큰 | 모두 |
| 관리자 | 모두 | 모두 |

- 권한은 hub 의 세션이 준다. 화면은 역할 이름을 보지 않고 `post:read` 같은 권한만 본다. 두 역할을 함께 가진 사람은 둘을 합친 화면을 본다.
- 볼 수 있는 탭이 하나도 없는 메뉴는 나오지 않는다. 주소로 바로 열면 메뉴를 남긴 채 권한이 없다고 알린다. 현황을 볼 수 있는 사람을 로그인 화면으로 보내면 두 화면을 끝없이 오간다.
- 버튼을 숨기는 것은 안내일 뿐이다. 변경의 권한은 hub 가 다시 확인한다.
- 새 화면을 더하면 메뉴와 `page.tsx` 의 권한을 함께 적는다. `tests/app/gumyo/page-access.test.ts` 가 주소, 메뉴, 권한이 어긋나면 실패한다.

## 주소와 옛 경로

옛 경로는 GET 과 POST 를 합쳐 168개다. 모두 `tests/fixtures/gumyo/hub-routes.json` 에 갈 곳을 적었고 `tests/app/gumyo/hub-route-map.test.ts` 가 확인한다. 아래는 화면의 주소다. 폼을 받던 POST 주소는 새 화면의 버튼이 대신하고 주소를 만들지 않는다.

| 새 주소 | 권한 | 달라진 옛 주소 |
| --- | --- | --- |
| `/admin` | `dashboard:read` | 같음 |
| `/admin/ai/prompts` | `ai:read` | 같음 |
| `/admin/ai/providers` | `ai:read` | 같음 |
| `/admin/ai/sessions` | `ai:read` | 같음 |
| `/admin/api-tokens` | `api-token:read` | `/admin/api/tokens` |
| `/admin/api-tokens/limits` | `api-token:read` | 없음(새 화면) |
| `/admin/blog/comments` | `comment:read` | 같음 |
| `/admin/blog/images` | `image:read` | 같음 |
| `/admin/blog/links` | `site:read` | `/admin/blog/tools` |
| `/admin/blog/links/[linkId]` | `site:read` | `/admin/blog/tools/{id}/edit` |
| `/admin/blog/posts` | `post:read` | 같음 |
| `/admin/blog/taxonomy` | `taxonomy:read` | `/admin/blog/categories`, `/admin/blog/tags` |
| `/admin/calendar/deleted` | `calendar:read` | 같음 |
| `/admin/calendar/events` | `calendar:read` | 같음 |
| `/admin/calendar/groups` | `calendar:read` | 같음 |
| `/admin/calendar/subscriptions` | `calendar:read` | 같음 |
| `/admin/drive/addresses` | `drive:read` | 없음(새 화면) |
| `/admin/drive/assets` | `drive:read` | 같음 |
| `/admin/drive/folders` | `drive:read` | 같음 |
| `/admin/drive/lifecycle-logs` | `drive:read` | 같음 |
| `/admin/login` | 공개 | `/admin/login/logout`, `/admin/login/social/{provider}` |
| `/admin/logs` | `log:read` | 같음 |
| `/admin/logs/[eventId]` | `log:read` | 없음(새 화면) |
| `/admin/logs/requests` | `log:read` | `/admin/api/logs` |
| `/admin/mail/accounts` | `mail:read` | 같음 |
| `/admin/mail/accounts/[accountId]` | `mail:read` | 없음(새 화면) |
| `/admin/mail/sync` | `mail:read` | `/admin/mail/sync-logs`, `/admin/mail/sync-sessions` |
| `/admin/mail/uploads` | `mail:read` | 같음 |
| `/admin/messages` | `message:read` | 같음 |
| `/admin/messages/[messageId]` | `message:read` | 같음 |
| `/admin/messages/follows` | `message:read` | 같음 |
| `/admin/metrics/devices` | `metrics:read` | 없음(새 화면) |
| `/admin/metrics/logs` | `metrics:read` | 없음(새 화면) |
| `/admin/metrics/tokens` | `metrics:read` | 같음 |
| `/admin/resumes` | `resume:read` | 같음 |
| `/admin/resumes/[resumeId]` | `resume:read` | 같음 |
| `/admin/sessions` | `session:list` | 같음 |
| `/admin/spotify/accounts` | `spotify:read` | 같음 |
| `/admin/spotify/keys` | `spotify:read` | 같음 |
| `/admin/spotify/widget-tokens` | `spotify:read` | 같음 |
| `/admin/users` | `user:list` | 같음 |
| `/admin/users/[userId]` | `user:get` | 같음 |
| `/admin/weather/cache` | `weather:read` | 같음 |
| `/admin/weather/keys` | `weather:read` | 같음 |
| `/admin/weather/logs` | `weather:read` | 같음 |
| `/manage` | 로그인 | 같음 |
| `/manage/api-tokens` | 로그인 | `/manage/tokens` |
| `/manage/calendar/events` | 로그인 | 같음 |
| `/manage/calendar/events/[uid]` | 로그인 | 같음 |
| `/manage/calendar/groups` | 로그인 | 같음 |
| `/manage/calendar/subscription` | 로그인 | 같음 |
| `/manage/connections/ai` | 로그인 | `/manage/ai/providers` |
| `/manage/connections/spotify` | 로그인 | `/manage/spotify/accounts` |
| `/manage/drive/assets` | 로그인 | 같음 |
| `/manage/drive/assets/[assetId]` | 로그인 | 같음 |
| `/manage/drive/folders` | 로그인 | 같음 |
| `/manage/keys` | 로그인 | `/manage/spotify/keys`, `/manage/spotify/widget-tokens`, `/manage/weather/keys` |
| `/manage/login` | 공개 | `/manage/login/logout`, `/manage/login/social/{provider}` |
| `/manage/mail/accounts` | 로그인 | 같음 |
| `/manage/mail/accounts/[accountId]` | 로그인 | 없음(새 화면) |
| `/manage/mail/uploads` | 로그인 | 없음(새 화면) |
| `/manage/mail/sync` | 로그인 | 같음 |
| `/manage/resume` | 로그인 | 같음 |
| `/manage/resume/[resumeId]` | 로그인 | 같음 |
| `/manage/resume/new` | 로그인 | 없음(새 화면) |
| `/policy` | 공개 | 같음 |

- 이력서의 새로 만들기(`/manage/resume/new`)는 목록의 폼이 하던 일이다.
- hub 에 남은 주소는 배지와 위젯이 쓰는 `/icon/{name}` 과 달력 앱의 요청이다.

### 옮기지 않은 화면

| 옛 주소 | 상태 |
| --- | --- |
| `/admin/mail/messages` | 두지 않는다. 다른 사용자의 메일 제목과 보낸 사람은 개인정보다. 계정 상세의 폴더별 건수로 대신한다 |
| `/manage/mail/messages` 와 상세, 답장, 전달, 보내기 | 두지 않는다. 메일은 계정과 동기화 기록만 다룬다 |
| `/admin/theme`, `/manage/theme` | 사이드바 바닥의 테마 버튼이 대신한다 |
| `/admin/login/logout`, `/manage/login/logout` | 계정 메뉴의 버튼이 대신한다. 링크를 여는 것만으로 로그아웃되지 않게 주소를 없앴다 |

## 입력과 화면의 규칙

옛 관리 화면에서 찾은 문제를 요구사항으로 바꾼 것이다. 화면을 고칠 때 되돌리지 않는다.

- 용량은 빈 값, 음수, 숫자가 아닌 값을 거절한다. 빈 칸을 0 으로 저장하지 않는다. 규칙은 `src/features/gumyo/quota-input/quota-value.ts` 에 있다.
- 끝이 시작보다 빠른 일정은 저장하지 않는다. calendar 와 같은 검사(`src/entities/hub-calendar/hub-calendar.validate.ts`)를 쓴다.
- 태그와 카테고리의 이름은 1~255자다. 이미 있는 이름이면 입력 칸에서 알린다.
- 틀린 값은 그 칸 아래에 이유를 보이고, 저장이 실패해도 입력을 남긴다.
- 로그인에 실패하면 로그인 화면에 정해 둔 문구로 이유를 보인다. hub 가 준 코드를 그대로 보이지 않는다.
- 휴대폰 폭에서도 메뉴를 열 수 있고 로그아웃 버튼이 있다.
- 블로그의 링크는 소개와 도구 두 구역이고 한 구역에 30개까지다. 순서는 같은 구역 안에서만 바꾼다. 구역을 바꾸면 새 구역의 맨 뒤로 간다.
- 블로그의 프로필과 링크는 한 번에 저장한다. 읽은 뒤 다른 곳에서 바뀌었으면 hub 가 409 `BLOG_SITE_LINK_CONFLICT` 로 거절한다.
- 나란히 놓인 목록은 머리, 행, 바닥의 높이를 같게 한다. 눈으로 보지 않고 브라우저에서 잰다. 이유는 [디자인 규칙 지적](../../feedback/2026-12-25-read-design-rules-to-the-end.md)에 있다.

## 함정

- **올린 첨부**: `/admin/mail/uploads` 는 이름, 크기, 올린 사람, 시각과 삭제만 보인다. 메일 내용과 파일을 여는 주소는 두지 않는다. 작성 중인 메일이 쓰는 첨부도 지울 수 있어 확인 창에서 알린다. `/manage/mail/uploads` 는 자기가 올린 것만 보이고 파일을 열 수 있다.
- **수집 기록**: `/admin/metrics/logs` 의 추이는 기기 하나를 골랐을 때만 나온다. 고를 수 있는 값은 마지막 기록의 내용에서 숫자인 것을 찾아 만든다. 기록은 7일이 지나면 저장소로 옮겨져 이 화면에서 보이지 않는다.
- **목록의 막대**: 768px 보다 좁으면 검색 칸이 거르기 위의 줄로 간다. 거르기는 켜진 조건이 보이도록 옆으로 밀리므로 한 줄에 두면 검색 칸이 가려진다.
- **시각**: 화면의 시각은 한국 시각이다. hub 는 시각이 없는 날짜를 UTC 하루로 읽으므로 기간은 `toKstRange` 로 바꿔 보낸다. 일정의 시작과 끝만 예외다. 주인의 시계 값이라 바꾸지 않고 `EventPeriod` 로 보인다.
- **일정의 끝**: 종일 일정의 끝은 조회 함수가 이미 마지막 날로 바꿔 준다. 화면에서 하루를 더 빼지 않는다.
- **파일의 조회 수**: 상세를 읽을 때 `isTracked: false` 를 넘긴다. 넘기지 않으면 관리 화면을 여는 것만으로 조회 수가 올라 저장 위치가 바뀐다.
- **`/api/auth` 의 오류**: 역할, 차단, 세션의 응답은 다른 API 와 모양이 다르다. `authClient.$fetch` 로 부르고 `toAuthApiError` 로 바꾼다. 그냥 부르면 `LAST_ADMIN` 같은 이유를 잃는다.
- **세션이 끝났을 때**: 셸이 조회와 변경의 오류 코드 `UNAUTHORIZED` 를 보고 로그인으로 보낸다. 상태 401 로 판단하지 않는다. AI 자격증명이 틀려도 401 이다. 오류를 삼키거나 코드를 바꾸면 로그인으로 가지 않는다.
- **hub 가 답하지 않을 때**: 관리 화면은 `readHubSession` 을 쓴다. 세션을 읽지 못한 것을 비로그인으로 다루지 않고 오류와 다시 시도를 보인다.
- **요청 한도**: 화면을 한 번 열 때마다 서버가 세션을 읽는다. 앱이 방문자의 주소를 hub 에 넘기지 않으면 모든 사람이 한도 하나를 나눠 쓰고, 넘치면 화면이 오류로 바뀐다. 화면을 자동으로 여러 개 여는 시험은 간격을 둔다.
- **비밀 값**: 발급한 키와 입력한 비밀번호는 창이 닫히면 사라져야 한다. `useSecretMutation` 을 쓴다. 보통의 변경은 결과를 캐시에 남긴다.
- **API 토큰의 권한**: 고를 수 있는 권한과 주소는 hub 의 `GET /api/auth/token/permissions` 가 역할에 맞춰 준다. 화면에 목록을 두지 않는다. 우리말 이름만 `src/features/gumyo/api-permission/api-permission-label.ts` 에 있고, 없는 이름은 hub 가 준 대로 보인다. hub 에 자원이나 동작을 더하면 이 파일에도 더한다. 새 동작은 `api-permission-picker.tsx` 의 `ACTIONS` 에도 더해야 칸이 나온다. 규칙은 b-hub 의 `docs/memory/api-tokens.md` 에 있다.
- **댓글 숨김**: 관리자의 숨김(`isModerated`)과 작성자의 비밀(`isSecret`)은 다른 값이다. 숨김을 풀어도 비밀은 남는다.
- **차단**: hub 는 기간이 지난 차단도 `banned: true` 로 준다. `banExpires` 를 함께 봐야 한다.
- **요청 기록의 사용자와 IP**: `user:get` 이 있는 사람에게만 보인다. 열과 빠른 보기를 고칠 때 둘 다 확인한다.
- **편집 중의 뒤로 가기**: `UnsavedChangesGuard` 에 `isHistoryGuarded` 를 넘겨야 뒤로 가기에도 묻는다. 브라우저는 `window` 의 `popstate` 를 등록한 순서대로 부르고 capture 도 먼저 부르지 않는다. 그래서 `src/instrumentation-client.ts` 가 라우터보다 먼저 듣는다. 이 파일을 지우면 시험은 통과해도 실제 화면에서는 묻지 않는다.
- **스크립트**: CSP 가 요청마다 다른 nonce 를 쓴다. 외부 스크립트나 nonce 가 없는 인라인 스크립트는 실행되지 않고, 화면을 미리 만들어 둘 수 없다. 비워 둔 `/` 의 404 도 그래서 `page.tsx` 가 요청 때 그린다. 홈페이지를 만들면 이 파일을 바꾼다.
- **운영 빌드로 볼 것**: 개발 서버는 캐시를 비우지 않아도 바뀌어 보인다. 글과 이력서를 고친 뒤 blog 와 resume 이 바뀌는지, 응답의 `Cache-Control` 이 `private, no-store` 인지는 운영 빌드로 확인한다.

## 확인

2026-12-25 에 로컬 hub 로 확인했다.

- [x] 주소 60개를 관리자와 일반 사용자로 1440, 390 폭과 두 테마에서 개발 서버와 운영 빌드로 열었다. 가로 넘침이 없고 제목 막대와 하단 바는 40px, 거르기 막대는 36px, 표의 행은 36px 다
- [x] 첨부 화면을 뺀 59개는 여섯 역할로 바로 열었고 768, 2560 폭도 쟀다. 권한 표와 같다
- [x] 콘솔 오류가 없다. 수집 토큰의 기기 수(로컬에 수집 저장소가 없어 500)와 시험 자료의 가짜 앨범 그림(404)만 남는다
- [x] 운영 빌드: hub 가 꺼진 채 빌드가 끝나고, 관리 화면의 `Cache-Control` 이 `private, no-store` 이고, 숨은 틀로 파일을 내려받아도 CSP 위반이 없다
- [x] 운영 빌드: hub 를 끄면 오류 화면과 다시 시도가 나오고, 다시 켠 뒤 누르면 이어진다
- [x] 운영 빌드: 세션이 끊긴 뒤 변경을 누르면 로그인으로 가고, 로그인하면 조건까지 같은 화면으로 돌아온다
- [ ] 글과 이력서를 고친 뒤 blog 와 resume 에 바로 보이는지. 세 사이트를 합친 빌드로 본다
- [ ] Google 과 Spotify 의 실제 연결, 실제 메일 서버의 동기화
