# rbms

리듬 게임 R-BMS 의 점수 서버를 보는 화면이다. 주소는 `https://bms.hyuns.uk` 하나다. 서버는 hub 의 `/api/rbms` 이고 이 앱에는 route 도 DB 도 없다. 원본은 R-BMS 레포의 `web` 이다.

지금은 등록, 셸, 문구, 스키마와 조회 함수까지 있다. 첫 화면은 빈 자리이고 나머지 화면은 아래의 표대로 나눠 옮긴다. 도메인은 아직 옮기지 않았다.

## 게임과의 약속

이미 배포된 게임이 부르는 주소라 바꾸지 못한다.

| 주소 | 답하는 곳 |
| --- | --- |
| `/api/*` | hub. 로그인(`/api/auth/*`)과 `/api/health` 도 그렇다. 다른 사이트의 같은 주소와 뜻이 다르다 |
| `/tables/<이름>/header.json`, `/tables/<이름>/data.json` | hub. 앱에 route 를 만들지 않는다 |
| `/tables/<이름>` | 이 앱의 화면. 언어 접두사 없이 200 이고 `<meta name="bmstable" content="/tables/<이름>/header.json">` 이 있어야 한다 |

- 난이도표의 이름은 `insane1`, `stella-sl`, `stella-st`, `blocked` 다. 게임에 `/tables/insane1` 이 박혀 있다. 주소 복사와 `bmstable` 에 언어 접두사를 붙이지 않는다. 게임은 같은 표인지 주소로 판단한다.
- 운영에서는 nginx 가 위의 둘을 앱보다 먼저 hub 로 넘긴다([예시](../../../deploy/nginx/hub-api.example.conf)). 로컬에서는 proxy 의 `hubApiPrefix` 와 `hubFilePattern` 이 대신한다. proxy 로 넘기는 요청은 30초에 끊기므로 AI 요청은 nginx 를 거쳐 시험한다.

## 주소와 언어

- 한국어는 접두사가 없고 `/ja`, `/en` 이 붙는다. 원본은 쿠키로만 언어를 정했다. 쿠키 이름(`NEXT_LOCALE`)이 같아 전에 고른 언어가 이어진다.
- 링크는 모두 `@shared/i18n/navigation` 의 것을 쓴다. 경로는 `src/shared/rbms/constants/route.ts` 와 `src/shared/rbms/lib/ai-path.ts` 에 있다.
- `/settings`, `/admin`, `/folders`, `/ai` 는 세션 쿠키가 없으면 proxy 가 로그인으로 보내고 robots 도 막는다. 목록은 `PROTECTED_PATHS` 와 `site-proxy-config.ts` 두 곳에 있다. 공통 코드가 사이트 폴더를 가져올 수 없어서다.
- `?tab=` 의 값(설정의 `dans`, `ai`, `rivals`, AI 의 아홉 개)은 다른 화면이 거는 링크라 바꾸지 않는다.
- 색인하지 않는 화면은 로그인해야 하는 화면, `/replays/*`, `/connect`, 위의 난이도표 넷이다. 난이도표는 `NO_INDEX_FOLLOW_ROBOTS`, 나머지는 `NO_INDEX_ROBOTS` 를 쓴다.
- 없는 차트, 플레이어, 코스, 리플레이, 등록된 표는 404 다. page 의 맨 위에서 자료를 기다리고 `notFound()` 를 부른다. `Suspense` 나 `loading.tsx` 아래로 옮기면 200 이 된다. hub 를 읽지 못한 것은 404 로 바꾸지 않는다.

## 로그인

- 세션 쿠키는 `__Host-rbms.session` 하나이고 들어오는 길은 둘이다. 게임의 아이디와 비밀번호(`useSignIn`, `useSignUp`)와, hub 의 GitHub 와 Google(`createHubSignInPath`)이다.
- hub 로 들어온 사람에게는 게임 계정이 없을 수 있다. 세션의 `loginId` 가 `null` 이다. 이때 내 자료를 읽으면 409 `GAME_ACCOUNT_REQUIRED` 이므로 먼저 `/connect` 로 보낸다.
- 관리자는 hub 로 들어왔을 때만 된다. 화면은 page 마다 `requireUser` 나 `requireAdmin`(`src/entities/rbms/auth/session.server.ts`)을 부른다. layout 의 확인을 믿지 않는다.
- hub 로그인의 실패는 `/login?error=<코드>` 로 온다. 틀린 비밀번호는 401 이고 `pages.auth.signInFailed` 를 보인다. 정지된 사람은 403, 너무 많이 틀리면 429 와 `details.reason` 의 `account_attempts` 다.
- 비밀번호 바꾸기와 연결 끊기는 하루 안에 hub 로 로그인했을 때만 된다. 아니면 403 `SESSION_NOT_FRESH` 이고 `createHubSignInPath` 의 `isFresh` 로 다시 로그인하게 한다.

## 데이터

- 스키마는 `<이름>.schema.ts`, 조회는 `<이름>.query-options.ts`, 바꾸는 요청과 규칙이 있는 조회는 `<이름>.query.ts` 다. 화면은 `useQuery(...QueryOptions())` 를 바로 쓴다. 조회 하나를 감싸기만 하는 hook 은 만들지 않는다.
- 게임도 부르는 주소의 답에는 봉투가 없고 `/fe` 와 `/admin` 아래에는 있다. 시각은 정수 밀리초다. `Timestamp` 에는 ISO 로 바꿔 넘긴다.
- 조회 옵션의 마지막 인자는 부르는 함수다. 브라우저는 기본값을 쓰고, 서버는 `src/shared/rbms/api/rbms-server-request.ts` 의 것을 넘긴다.

| 함수 | 쓰는 자료 | 저장 |
| --- | --- | --- |
| `fetchRbmsCatalog` | 코스, 난이도표 | 한 시간 |
| `fetchRbmsRecords` | 순위, 검색, 플레이어, 최근 활동, 통계 | 1분 |
| `fetchRbmsReplay` | 리플레이. 4MB 까지다 | 하지 않는다 |
| `fetchRbmsAsViewer` | 로그인한 사람의 자료 | 하지 않는다 |

- 게임은 점수를 hub 로 바로 보내므로 앱은 태그로 비울 때를 알지 못한다. 그래서 시간으로만 저장한다. 방금 친 점수가 1분까지 늦게 보인다.
- 데이터를 읽는 화면은 `connection()` 을 먼저 기다린다. 빌드가 hub 를 부르지 않게 한다.
- 바꾸는 요청의 실패는 두 가지다. 화면에 자리가 없는 것은 hook 이 토스트를 띄우고, 폼이나 패널이 보이는 것은 띄우지 않는다. 뒤의 것은 hook 의 설명에 "Shows no toast" 라고 적혀 있다. 부르는 쪽이 꼭 보여야 한다.
- 서버의 오류 문장은 한국어뿐이다. 그대로 보이지 않고 `useApiErrorMessage` 로 바꾼다. 폴더는 `useFolderErrorMessage`, AI 의 기다릴 시간과 설정 링크는 `readAiFailure` 다.
- 내 자료의 조회 키를 더하면 `VIEWER_QUERY_KEYS` 에 드는지 본다. 빠지면 다음에 로그인한 사람에게 보인다.
- 다른 탭에서 사람이 바뀌면 세션을 다시 읽을 때(`sessionQueryOptions`) 앞사람의 조회 결과를 지운다. 이미 그려진 내용은 남으므로 로그인해야 하는 화면(`/folders`, `/settings`, `/admin`, `/ai`)과 홈의 내 자료는 `useIsSameViewer` 가 거짓이면 그리지 않는다. page 가 `requireUser` 로 읽은 사용자의 id 를 넘기고, 그 자료를 읽는 컴포넌트 바깥에서 거른다. 안에서 거르면 조회가 살아 있어 앞사람의 자료가 남는다.

## 문구와 색

- 문구의 최상위 묶음은 `common`, `ai`, `settings`, `browse`, `pages`, `server` 이고 이름은 원본과 같다. 원본에서 코드에 박혀 있던 한국어는 `pages.ai` 의 `hubTab`, `query*`, `recommendKind`, `offsetDirection`, `greenDirection`, `gaugeOutcome`, `runEnd`, `compareReason`, `providerNote` 와 `pages.folder.error` 로 옮겼다.
- 셸이 대신하는 `common.localeSwitcher`, `pages.sidebar`, `pages.toaster`, `pages.globalError` 는 지웠다. 쪽 이동과 복사 버튼의 문구는 화면을 옮길 때 쓰지 않게 되면 지운다.
- 램프, 판정, FAST 와 SLOW, 난이도의 색은 `globals.css` 의 `--rbms-*` 다. 게임의 색과 같아서 테마에 따라 바꾸지 않는다. 램프의 이름과 순서는 `src/shared/rbms/constants/clear-lamp.ts` 에 있다.
- 처음 테마는 어두운 색이고 저장 키는 `rbms-theme` 다.

## 화면을 나눠 옮기기

원본의 배치는 두고 부품만 공통 조각과 Sharpening 으로 바꾼다. 줄마다 아래의 폴더만 만든다. 라우트는 `src/app/sites/rbms/[locale]/(shell)` 아래이고, `widgets` 와 `features` 는 `rbms` 아래의 폴더 이름이다.

| 줄 | 화면 | 라우트 | `widgets` | `features` | 고치는 문구 |
| --- | --- | --- | --- | --- | --- |
| 0. 함께 쓰는 조각 | 없음 | 없음 | 없음 | `lamp`, `score`, `scratch-auto`, `data-table`, `dan`, `play-days`, `ai-usage` | `pages.shared`, `pages.scratchAuto`, `pages.lamp`, `pages.dan` |
| 1. 난이도표 | `/tables`, `/tables/<이름>` | `tables` | `table` | `table` | `browse.table`, `pages.table` |
| 2. 차트와 순위 | `/search`, `/charts/<해시>`, `/leaderboards`, `/replays/<id>` | `search`, `charts`, `leaderboards`, `replays` | 같은 이름 | `replay-waterfall` | `browse.{search,chart,leaderboard,replay}` |
| 3. 플레이어와 코스 | `/players/<아이디>`, `/courses`, `/courses/<해시>` | `players`, `courses` | `player`, `course` | `rating`, `course` | `browse.{player,course}`, `pages.course` |
| 4. 로그인과 안내 | `/login`, `/signup`, `/connect`, `/guide` | 같은 이름 | `auth`, `guide` | `auth` | `browse.{auth,guide}`, `pages.auth` |
| 5. 폴더 | `/folders`, `/folders/<id>` | `folders` | `folder` | `folder` | `browse.folder`, `pages.folder` |
| 6. 설정과 관리 | `/settings`, `/admin/builds`, `/admin/ai` | `settings`, `admin` | `settings`, `admin` | `ai-settings` | `settings`, `browse.admin` |
| 7. 홈 | `/` | `page.tsx` | `home` | `dashboard` | `browse.home`, `pages.dashboard` |
| 8. AI | `/ai`, `/ai/plays/<id>`, `/ai/training/<id>` | `ai` | `ai` | `ai` | `ai`, `pages.ai` |

- 0 을 먼저 끝낸다. 램프의 이름과 색, 점수 한 줄, 표의 열, 단위 배지, 플레이 시간 그래프, AI 사용량은 두 줄 이상이 쓴다. 여러 줄이 따로 만들면 합칠 때 같은 조각이 둘이 된다.
- 1 부터 5 는 0 이 끝나면 나란히 할 수 있다. 차트와 난이도표가 쓰는 "폴더에 담기" 메뉴는 5 가 `src/widgets/rbms/add-to-folder-menu` 에 만들고 1 과 2 는 자리만 둔다. 6 은 4 뒤에, 7 은 3 과 8 의 약점 목록 뒤에 한다.
- 화면의 제목과 설명은 `pages.route.<화면>` 에 이미 있다. 문구 파일은 세 언어에 하나씩이라 여러 줄이 함께 고친다. 자기 묶음만 고치면 겹치지 않는다. 전체를 다시 정렬하지 않는다.
- `src/shared/rbms` 와 `src/entities/rbms` 를 고쳐야 하면 그 줄이 쓰는 파일만 고치고 알린다.
- 원본의 `shell-page`, `shell-page-loading`, `panel-card`, `empty-state`, `load-error-state`, `not-found-notice`, `confirm-action`, `form-dialog`, `pager`, `filter-bar` 는 옮기지 않는다. `PageFrame`, `Section`, `EmptyState`, `LoadError`, `NotFoundNotice`, `ConfirmDialog`, `SubmitDialog`, `PageNav`, `FilterBar` 를 쓴다.
- 사이드바의 메뉴 아래에 넣는 패널(표 정보, 폴더 안내, 가이드 목차)은 `src/features/app-shell/shell-sidebar-portal.tsx` 로 그린다.

화면을 옮기며 정할 것과 서버를 기다리는 것:

- 차트 화면의 "수록된 난이도표" 는 `/fe/charts/{해시}/leaderboard` 의 답에 더하기로 했다. 서버에 생기면 `chart.schema.ts` 에 넣는다.
- 표의 카드를 보일 때 그리는 조각은 스크롤 영역을 `data-slot` 으로 찾는다. `VirtualScroll` 에 맞게 고친다.
