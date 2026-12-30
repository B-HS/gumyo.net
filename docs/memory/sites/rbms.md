# rbms

리듬 게임 R-BMS 의 점수 서버를 보는 화면이다. 주소는 `https://bms.hyuns.uk` 하나다. 서버는 hub 의 `/api/rbms` 이고 이 앱에는 route 도 DB 도 없다. 원본은 R-BMS 레포의 `web` 이다.

지금은 등록, 셸, 문구, 스키마와 조회 함수, 화면이 함께 쓰는 조각까지 있다. 화면은 아래의 표대로 나눠 옮긴다. 도메인은 아직 옮기지 않았다.

## 게임과의 약속

이미 배포된 게임이 부르는 주소라 바꾸지 못한다.

| 주소 | 답하는 곳 |
| --- | --- |
| `/api/*` | hub. 로그인(`/api/auth/*`)과 `/api/health` 도 그렇다. 다른 사이트의 같은 주소와 뜻이 다르다 |
| `/tables/<이름>/header.json`, `/tables/<이름>/data.json` | hub. 앱에 route 를 만들지 않는다 |
| `/tables/<이름>` | 이 앱의 화면. 언어 접두사 없이 200 이고 `<meta name="bmstable" content="/tables/<이름>/header.json">` 이 있어야 한다 |

- 난이도표의 이름은 `insane1`, `stella-sl`, `stella-st`, `blocked` 다. 게임에 `/tables/insane1` 이 박혀 있다. 주소 복사와 `bmstable` 에 언어 접두사를 붙이지 않는다. 게임은 같은 표인지 주소로 판단한다.
- 네 표와 관리자가 등록한 표는 라우트 하나(`tables/[tableId]`)가 답한다. 같은 이름이면 네 표가 먼저다. 서버가 새 표를 기본으로 주면 page 의 `SNAPSHOT_TABLE_IDS` 에도 넣는다. 빠지면 `bmstable` 이 없어 게임이 읽지 못한다.
- 난이도표의 레벨로 잇는 `#` 주소는 `src/shared/rbms/lib/level-anchor-id.ts` 로 만든다. 표 안에서 레벨을 옮길 때는 `jumpToLevel` 을 쓴다. 평범한 `#` 링크를 누르면 Next 가 모르는 이력이 생겨 그 뒤의 뒤로 가기가 거르기 조건을 되돌리지 못한다.
- 등록한 표의 id 에는 한글과 기호가 올 수 있고 `params` 는 주소에서 바뀐 글자 그대로 온다. page 가 `decodeURIComponent` 한 뒤 쓴다.
- 표는 바로 보이고 세션과 내 기록은 `Suspense` 안(`table-snapshot-session.tsx`)에서 읽는다. 표가 있는지는 그 앞에서 확인해 404 와 `bmstable` 을 지킨다.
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
- `/login` 은 게임의 아이디와 비밀번호가 먼저 나오고 GitHub 와 Google 은 그 아래에 있다. 둘 다 없는 사람이 많다. 이름과 비밀번호의 길이, 서버가 받지 않는 아이디(`guest`. 대소문자를 가리지 않는다)는 `src/features/rbms/auth/account-limit.constant.ts` 와 공통 상수에 있다.
- `/connect` 는 GitHub 나 Google 로 처음 들어온 사람이 게임 계정을 잇거나 만드는 화면이다. hub 가 `?next=` 를 붙여 보낸다. 비로그인은 `/login` 으로, 게임 비밀번호로 들어온 사람은 `/settings` 로, 이미 이은 사람은 `next` 로 보낸다. `next` 가 없으면 이어진 계정을 보인다.
- 로그인, 가입, 잇기, 만들기가 끝나면 다음 화면을 문서로 연다. 앞의 사람으로 그린 화면과 미리 받아 둔 이동을 남기지 않기 위해서다. 가입한 뒤의 알림은 이름을 `localStorage` 에 잠깐 적어 두고 다음 화면의 셸(`SignedUpNotice`)이 띄운다.
- 잇기와 만들기는 보내기 직전에 `requireSameUser` 로 세션을 다시 읽는다. 다른 창에서 사람이 바뀌었거나 로그인이 끝났으면 보내지 않고 알린 뒤 화면을 다시 읽는다.
- `/connect` 의 401 은 틀린 비밀번호일 수도, 세션이 끝난 것일 수도 있다. 게임 비밀번호로 들어온 세션은 403 이다. 401, 403, 409 뒤에는 화면을 서버에서 다시 읽어 맞는 곳으로 보낸다. 확인한 직후에 사람이 바뀌어 hub 가 409 `VIEWER_CHANGED` 를 주면 세션도 다시 읽는다(`useSendAsShownUser`). 화면만 다시 읽으면 앞사람의 세션과 견주어 내용이 빈다.
- 로그인하지 못한 이유의 문장은 `useSignInErrorMessage` 가 고른다. 403 을 정지로 읽는 것은 로그인(`getSignInMessage`)뿐이다. 주소의 모르는 `error` 값은 그대로 보이지 않는다.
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
- 다른 탭에서 사람이 바뀌면 세션을 다시 읽을 때(`sessionQueryOptions`) 앞사람의 조회 결과를 지운다. 이미 그려진 내용은 남으므로 로그인해야 하는 화면(`/folders`, `/settings`, `/admin`, `/ai`)과 홈의 내 자료는 `useIsSameViewer` 가 거짓이면 그리지 않는다. page 가 `requireUser` 로 읽은 사용자의 id 를 넘기고, 그 자료를 읽는 컴포넌트 바깥에서 거른다. 안에서 거르면 조회가 살아 있어 앞사람의 자료가 남는다. 세션을 아직 읽지 못했거나 첫 조회가 실패했으면 참이다. 조회 실패로 화면과 고치던 내용을 거두지 않는다.
- 같은 사람이 다른 탭에서 게임 계정을 끊거나 바꿔도 앞 계정의 조회 결과를 지운다. 게임 계정의 자료를 그리는 화면은 `useIsSameViewer` 에 `loginId` 도 넘긴다. 계정을 바꾸는 `/connect` 와 관리 화면은 id 만 넘기고, 설정은 `SettingsGate` 가 스스로 견준다.
- 셸이 없는 404 에서도 세션을 지켜보도록 `SessionWatcher` 를 `[locale]/layout.tsx` 에 둔다. 셸 안으로 옮기면 404 에 있는 동안 로그아웃한 것을 몰라 뒤로 갔을 때 앞사람의 자료가 보인다.

## 문구와 색

- 문구의 최상위 묶음은 `common`, `ai`, `settings`, `browse`, `pages`, `server` 이고 이름은 원본과 같다. 원본에서 코드에 박혀 있던 한국어는 `pages.ai` 의 `hubTab`, `query*`, `recommendKind`, `offsetDirection`, `greenDirection`, `gaugeOutcome`, `runEnd`, `compareReason`, `providerNote` 와 `pages.folder.error` 로 옮겼다.
- 셸이 대신하는 `common.localeSwitcher`, `pages.sidebar`, `pages.toaster`, `pages.globalError` 는 지웠다. 복사 버튼의 문구(`pages.copyButton`)는 `CopyButton` 의 `messages` 로 넘긴다.
- 램프, 판정, FAST 와 SLOW, 난이도의 색은 `globals.css` 의 `--rbms-*` 다. 게임의 색과 같아서 테마에 따라 바꾸지 않는다. 램프의 이름과 순서는 `src/shared/rbms/constants/clear-lamp.ts` 에 있다.
- 처음 테마는 어두운 색이고 저장 키는 `rbms-theme` 다.

## 설정과 관리

- 설정의 첫 탭은 프로필과 게임 계정이고, 나머지 다섯은 게임 계정의 자료다. 게임 계정이 없는 사람에게는 그 자료를 읽지 않고 `/connect` 로 가는 안내를 보인다. 설정 화면 자체를 `/connect` 로 돌리지 않는다. 관리 화면으로 가는 링크와 로그아웃이 여기에 있다.
- 프로필의 표시 이름은 게임 계정의 이름이다. 순위에 나오는 이름과 같아야 한다. hub 로 들어온 세션의 `name` 은 GitHub 나 Google 의 이름이라 게임 계정이 없을 때만 쓴다.
- 비밀번호 바꾸기와 연결 끊기는 hub 로 들어온 사람에게만 보인다. 403 `SESSION_NOT_FRESH` 면 GitHub 와 Google 로 다시 로그인하는 창을 열고, 돌아온 뒤 사람이 한 번 더 누른다. 비밀번호가 없는 계정은 끊지 못하므로 버튼을 두지 않는다.
- 비밀번호를 바꿀 때 "다른 로그인도 끊기" 가 기본이다. 켜면 API 토큰도 모두 폐기되어 게임에서 다시 로그인해야 한다.
- 연결을 끊어도 hub 의 사용자는 그대로라 세션의 사용자가 바뀌지 않는다. 그래서 `useUnlinkAccount` 가 그 게임 계정의 조회 결과를 직접 지운다.
- 설정은 `SettingsGate` 안에 둔다. 서버가 읽은 자료(`HydrationBoundary`)도 안에 있어야 뒤로 가기에서 앞사람의 자료가 캐시로 돌아오지 않는다. 사람이나 게임 계정이 바뀌면 설정을 치우고 화면과 세션을 다시 읽는다. 로그아웃했으면 제목만 남긴다.
- 누른 버튼이 사라지면 초점을 옮긴다. 조회 실패는 `SettingsLoadError` 가 탭의 본문으로, 연결 끊기는 `SettingsGate` 로 보낸다.
- 두 번 누르면 안 되는 요청은 `useSingleFlight`(`src/shared/rbms/hooks/use-single-flight.ts`)로 보낸다. `isPending` 은 다음 렌더부터 막아서 잇달아 누른 두 번째를 놓친다.
- 비밀번호, 키, 토큰을 주고받는 요청에는 `gcTime: 0` 을 주고 끝나면 `reset()` 을 부른다. 아니면 캐시에 5분 남는다.
- 라이벌은 목록을 통째로 저장한다. 목록을 읽기 전에는 더하지 못하게 막는다. AI 설정의 폼도 등록한 키의 목록을 읽은 뒤에만 그린다. 둘 다 풀면 저장할 때 있던 값이 지워진다. 서버가 아이디의 대소문자를 가리지 않으므로 화면도 가리지 않고 견준다.
- 관리 화면은 page 가 `requireAdmin` 으로 막고 `AdminGate` 가 다른 탭에서 사람이 바뀐 것을 거른다. 게임 비밀번호로 들어온 사람은 이어진 hub 사용자가 관리자여도 들어오지 못한다.
- 어느 AI 키가 쓰이는지는 `selectActiveAiCredential`(`src/entities/rbms/ai/select-active-ai-credential.ts`)로 고른다. AI 화면도 이것을 쓴다.
- AI 키는 hub 가 gumyo.net 계정에 회사마다 하나씩 저장하고 콘솔, 메일, 메모, 여행과 함께 쓴다(사용자 결정 2026-12-30). 모델은 게임 계정마다 고른다. 게임 계정에 이은 gumyo.net 계정이 없으면 등록이 409 `HUB_ACCOUNT_REQUIRED` 로 거절된다.
- 로컬 확인 도구에서는 AI 키를 등록할 수 있다. 부르는 공급자는 가짜다. 쓰는 법은 아래 "로그인한 화면 보기" 에 있다.

## 화면을 나눠 옮기기

원본의 배치는 두고 부품만 공통 조각과 Sharpening 으로 바꾼다. 줄마다 아래의 폴더만 만든다. 라우트는 `src/app/sites/rbms/[locale]/(shell)` 아래이고, `widgets` 와 `features` 는 `rbms` 아래의 폴더 이름이다.

| 줄 | 화면 | 라우트 | `widgets` | `features` | 고치는 문구 |
| --- | --- | --- | --- | --- | --- |
| 0. 함께 쓰는 조각(끝남) | 없음 | 없음 | `add-to-folder-menu` 의 자리 | 아래 "함께 쓰는 조각" 의 폴더 | `pages.shared`, `pages.scratchAuto`, `pages.lamp`, `pages.dan` |
| 1. 난이도표(끝남) | `/tables`, `/tables/<이름>` | `tables` | `table` | `table` | `browse.table`, `pages.table` |
| 2. 차트와 순위(끝남) | `/search`, `/charts/<해시>`, `/leaderboards`, `/replays/<id>` | `search`, `charts`, `leaderboards`, `replays` | 같은 이름 | `replay-waterfall` | `browse.{search,chart,leaderboard,replay}` |
| 3. 플레이어와 코스(끝남) | `/players/<아이디>`, `/courses`, `/courses/<해시>` | `players`, `courses` | `player`, `course` | `rating`, `course` | `browse.{player,course}`, `pages.course` |
| 4. 로그인과 안내(끝남) | `/login`, `/signup`, `/connect`, `/guide` | 같은 이름 | `auth`, `guide` | `auth` | `browse.{auth,guide}`, `pages.auth` |
| 5. 폴더(끝남) | `/folders`, `/folders/<id>` | `folders` | `folder` | `folder` | `browse.folder`, `pages.folder` |
| 6. 설정과 관리(끝남) | `/settings`, `/admin/builds`, `/admin/ai` | `settings`, `admin` | `settings`, `admin` | `ai-settings` | `settings`, `browse.admin` |
| 7. 홈(끝남) | `/` | `page.tsx` | `home` | `dashboard` | `browse.home`, `pages.dashboard` |
| 8. AI(끝남) | `/ai`, `/ai/plays/<id>`, `/ai/training/<id>` | `ai` | `ai` | `ai` | `ai`, `pages.ai` |

- 0 은 끝났다. 두 줄 이상이 쓰는 조각이 더 나오면 새로 만들기 전에 아래의 표와 다른 줄의 폴더를 찾는다. 여러 줄이 따로 만들면 합칠 때 같은 조각이 둘이 된다.
- 여덟 줄은 나란히 할 수 있다. 홈이 쓰는 약점 목록도 0 에서 만들었다.
- 화면의 제목과 설명은 `pages.route.<화면>` 에 이미 있다. 문구 파일은 세 언어에 하나씩이라 여러 줄이 함께 고친다. 자기 묶음만 고치면 겹치지 않는다. 전체를 다시 정렬하지 않는다.
- `src/shared/rbms` 와 `src/entities/rbms` 를 고쳐야 하면 그 줄이 쓰는 파일만 고치고 알린다.
- 원본의 `shell-page`, `shell-page-loading`, `panel-card`, `empty-state`, `load-error-state`, `not-found-notice`, `confirm-action`, `form-dialog`, `pager`, `filter-bar` 는 옮기지 않는다. `PageFrame`, `Section`, `EmptyState`, `LoadError`, `NotFoundNotice`, `ConfirmDialog`, `SubmitDialog`, `PageNav`, `FilterBar` 를 쓴다.
- 사이드바의 메뉴 아래에 넣는 패널(표 정보, 폴더 안내, 가이드 목차)은 `src/features/app-shell/shell-sidebar-portal.tsx` 로 그린다.
- 상세 화면의 page 는 중심이 되는 자료를 `src/shared/rbms/query/fetch-query-or-not-found.ts` 로 읽는다. 없으면 404 이고, 다른 실패는 조회를 비워 두어 브라우저가 다시 묻고 화면이 오류와 다시 시도를 보인다. 나머지 자료는 함께 `prefetchQuery` 로 읽되 기다리지 않고 `Suspense` 안의 `src/shared/rbms/query/hydrated-queries.tsx` 에 넘긴다. 늦는 조회가 있어도 `src/features/rbms/page-loading` 의 제목과 뼈대가 먼저 보인다. 없는 자료의 문구는 라우트 폴더의 `not-found.tsx` 에 둔다.
- 플레이어의 실력 수치 목록은 원본에서 384px 안을 따로 스크롤했다. 세로 스크롤을 화면에 하나만 두려고 30곡을 모두 펼친다.

홈:

- 게임 계정이 있는 사람은 대시보드를, 비로그인이거나 게임 계정이 없거나 세션을 읽지 못한 사람은 공개 홈을 본다. 게임 계정을 잇는 것은 선택이므로 `/connect` 로 보내지 않는다.
- 서버가 읽은 자료(`HydrationBoundary`)도 `ViewerGate` 안에 둔다. 밖에 두면 사람이 바뀌어 지운 자료가 뒤로 가기에서 되살아난다. 사람이나 게임 계정이 바뀌면 이 경계가 칸을 치우고 `router.refresh()` 로 지금 사람의 홈을 다시 읽는다.
- 칸의 폭은 3열과 4열에서 빈자리가 없게 맞춰져 있다. 칸을 더하거나 폭을 바꾸면 `tests/widgets/rbms/home/member-dashboard.test.tsx` 로 확인한다.
- 칸의 조회 상태는 `dashboard/dashboard-query-state` 가 그린다. hub 에 없는 주소(`NOT_FOUND`)는 `pages.dashboard.notReady`, 나머지 실패는 오류와 다시 시도다. 칸의 조회에는 모두 `DASHBOARD_QUERY_OPTIONS` 를 펼쳐 넣는다. 없는 주소를 다시 묻지 않고, 실패한 칸이 탭으로 돌아올 때마다 깜빡이지 않게 한다.
- 원본은 최근 플레이, 라이벌, 표의 레벨을 칸 안에서 스크롤했다. 여기서는 "세로 스크롤은 화면에 하나" 를 따라 모두 펼친다. 그래서 넓은 화면에서 옆 칸 아래가 빈다.

2 를 옮기며 정한 것:

- 차트 화면의 "수록된 난이도표" 는 `/fe/charts/{해시}/leaderboard` 의 `tables` 다. 원본처럼 `insane1` 만 나온다. 레벨의 닻은 `src/shared/rbms/lib/level-anchor-id.ts` 의 `getLevelAnchorId(level, level_index)` 이고 난이도표의 화면도 같은 함수를 쓴다.
- 차트, 리플레이, 검색, 순위의 경로는 `route.ts` 에 있다. 차트의 링크에는 sha256 을 쓴다.
- 없는 자료의 404 는 `src/shared/rbms/query/fetch-query-or-not-found.ts` 로 한다. 읽지 못한 것은 서버에서 넘기고 브라우저가 다시 읽어 `RbmsLoadError` 를 보인다. 브라우저가 404 를 받으면(`isNotFoundError`) `not-found.tsx` 와 같은 조각을 그린다.
- 404 때문에 `loading.tsx` 를 쓰지 못한다. 대신 `PageFrame` 의 내용을 `PageContent` 로 감싸고 줄의 링크에 `RowLink` 를 쓴다. 다음 화면을 기다리는 동안 내용이 흐려진다.
- 검색의 답을 기다리는 동안 다른 조건이나 열을 바꾸면 앞에서 고른 조건이 사라진다. 원본과 같아서 고치지 않았다.
- 검색과 순위의 주소에는 기본값을 쓰지 않는다. 틀린 값은 기본값으로 읽는다. 순위의 전 정렬 이름(`total_plays`, `rank_points`)은 지금 이름으로 바꿔 읽는다. 검색의 `cols` 는 서버에 다시 묻지 않고 주소만 바꾼다.

## 함께 쓰는 조각

두 줄 이상이 쓰는 조각은 `src/features/rbms` 에 있다. 고쳐야 하면 쓰는 줄 모두에 걸리므로 알리고 고친다.

| 하는 일 | 조각 | 쓰는 방법 |
| --- | --- | --- |
| 램프의 색과 이름 | `lamp/lamp-label`, `lamp-swatch`, `lamp-strip` | 이름까지 보이면 `LampLabel`, 카드나 줄의 왼쪽 띠는 `LampStrip` 이다. `LampStrip` 에는 읽는 이름이 없으므로 같은 줄에 `lampLabel()` 을 적는다 |
| 램프마다의 수 | `lamp/lamp-distribution`, `lamp-stack-bar` | 막대만 필요하면 `LampStackBar` 다. `lamps` 는 0 인 것도 넘긴다 |
| 램프로 시작하는 줄 | `lamp/lamp-row` | `RowList` 안에 넣는다. 줄 전체가 링크이고 `leading`, `description`, `trailing` 안의 링크는 따로 눌린다. 실력 수치의 줄과 리플레이의 줄은 이것으로 만든다 |
| 점수 한 줄 | `score/score-row` | 최근 기록, 홈의 활동, 라이벌이 쓴다. 다른 것을 보여야 하면 `LampRow` 를 쓴다 |
| DJ 등급 | `score/dj-rank-text` | EX 와 노트 수를 넘긴다 |
| SCRATCH AUTO | `scratch-auto/scratch-auto-badge`, `scratch-auto-toggle` | 스위치의 `placement` 는 `FilterBar` 안이면 `filter`, `Section` 의 `end` 면 `section` 이다. 주소의 값은 `scratch-auto-param.ts` 로 읽고 쓴다 |
| 표 | `data-table/data-table`, `deferred-data-table` | 아래 |
| 가까워지면 그리기 | `deferred-mount/deferred-mount` | 아래 |
| 단위 | `dan/dan-badge-list`, `dan-badge` | 플레이어의 단위는 `readDisplayedDans(extra)` 로 읽는다. 자리가 좁으면 배지 안에서 줄을 바꾼다 |
| 날마다의 플레이 시간 | `play-days/play-day-chart` | 이름과 날짜 문구는 부르는 쪽이 넘긴다. 날짜별 표는 `DataTable` 로 만든다 |
| 시각 | `epoch-time/epoch-time` | 서버의 정수 밀리초를 그대로 넘긴다. 모양은 `Timestamp` 와 같다 |
| AI 사용량 | `ai-usage/ai-usage-meter`, `ai-token-usage-line` | 한도가 없으면 `limit={null}` 이다 |
| AI 의 약점 목록 | `ai-weakness/ai-weakness-list`, `ai-sample-badge` | 링크를 보이려면 `getFolderHref`, `getTrainingHref` 를 넘긴다. 밀도 한계의 최근 30일 변화는 원본(`0.30000000000000004 NPS`)과 달리 부호를 붙여 소수 한 자리(`+0.3 NPS`)로 쓴다 |
| AI 에 물을 자료가 모자람 | `ai-data-notice/ai-data-notice` | 답의 `notice.need` 를 넘긴다 |
| 구역 아래의 설명 | `section-footnote/section-footnote` | 글과 링크를 `children` 으로 넘긴다. 위의 선은 조각이 그린다 |
| 조회 실패 | `load-error/rbms-load-error` | 공통 `LoadError` 에 다시 시도의 문구와 요청이 실패했다는 설명을 넣은 것이다. 화면 전체면 `variant='page'` 다. `nextFocusRef` 에 `PageContent` 의 ref 를 넘기면 다시 시도한 뒤에도 키보드의 초점이 남는다 |
| 화면의 내용 | `page-content/page-content` | `PageFrame` 의 내용 전체를 감싼다. 같은 화면의 링크나 쪽 이동이 답을 기다리면 흐려진다 |
| 줄 안의 링크 | `row-link/row-link` | 표와 목록의 줄에서 다른 화면으로 가는 링크다. 미리 요청하지 않는다. 미리 요청하면 보이는 줄마다 hub 를 읽는다 |
| 쪽 이동의 문구 | `page-nav/use-page-nav-labels` | `PageNav` 의 `labels` 에 넘긴다. `linkComponent` 에는 `@shared/i18n/navigation` 의 `Link` 를 준다 |

원본의 이름으로 찾을 때:

| 원본 | 여기 |
| --- | --- |
| `DashboardPanel` | `Section`. 격자의 칸은 `className` 에 폭을 준다. 본문의 여백은 `contentClassName='p-3.5'` 로 주고, 줄 목록과 표는 여백 없이 넣는다 |
| `DashboardPanelEmpty`, `DashboardPanelError`, `DashboardPanelLoading` | `EmptyState size='section'`, `RbmsLoadError`, `LoadingRegion` 안의 `Skeleton` |
| `StatTile`, `StatTileGrid` | `FactTiles size='value'`. 값 아래의 설명은 `hint`, 목록의 이름은 `label` 에 넘긴다. 열의 수는 `className` 에 `grid-cols-2 @md:grid-cols-4` 처럼 주고, `Section` 에는 `contentClassName='@container'` 를 준다 |
| `PanelFootnote` | `SectionFootnote`. 구역의 것은 `Section` 의 `foot` 에, 화면 전체의 것은 마지막 구역 뒤에 넣는다. 표 대신 쓴 것(단위를 얻지 못했을 때)은 `EmptyState size='section'` 이다 |
| `SortSelect` | `OptionSelect variant='bar'` |
| `Pager` | `PageNav`. 화면 끝이면 `PageFrame` 의 `bottom`, 구역 안이면 `Section` 의 `foot` 에 `placement='section'` 으로 넣는다 |
| `MetaBadge` | Sharpening 의 `Badge` |
| `TableExternalLink` | `ExternalAnchor` |
| `TableSkeleton` | `rows={undefined}` 인 `DataTable` |
| `TableDeferredMount` | `DeferredMount` |

`Section` 안의 `RowList` 에는 `hasClosingLine={false}` 를 준다. 그대로 두면 구역의 아래 선과 겹쳐 2px 이 된다.

### 길어지는 표

- **세로 스크롤은 화면에 하나다.** 768px 이상에서는 `PageFrame` 의 `VirtualScroll`, 휴대폰에서는 문서가 스크롤한다. 표와 구역에 따로 `VirtualScroll` 이나 높이를 주지 않는다. `DataTable` 은 줄 수만큼 높고 가로로만 스크롤한다. 그래서 머리 줄을 위에 붙일 수 없고 원본도 붙이지 않았다.
- `VirtualScroll` 은 스크롤 막대를 그리는 틀이다. 보이는 줄만 그려 주지 않는다. 서버가 쪽을 나누는 목록(검색, 순위, 최근 기록)과 수가 정해진 목록(코스 순위, 차트 순위)은 `DataTable` 에 그대로 넣는다.
- 한 화면에 표가 여럿이고 줄이 많은 것(등록한 난이도표의 폴더)은 `DeferredDataTable` 을 쓴다. 가까워지기 전에는 같은 높이의 빈 자리만 있어 `#` 주소와 스크롤 막대가 어긋나지 않는다. 처음 보이는 표에는 `isInitiallyMounted` 를 준다. 나머지는 서버의 HTML 에 없다.
- 난이도표의 카드 격자는 `DeferredMount` 로 감싸고 격자의 높이를 `className` 이나 `style` 로 준다. 폭마다 칸 수가 다르므로 원본처럼 폭마다의 높이를 CSS 변수로 넘긴다.
- 안쪽 영역이 스크롤되면 `IntersectionObserver` 의 여백(`rootMargin`)은 그 영역을 `root` 로 줘야 듣는다. `useInView` 와 `DeferredMount` 는 `findScrollRoot` 로 찾는다. 새로 만들 때도 쓴다.

```tsx
const columns: DataTableColumn<Row>[] = [
    { key: 'rank', label: t('columns.rank'), width: 56, align: 'end', isMono: true, renderCell: (_row, index) => index + 1 },
    { key: 'player', label: t('columns.player'), isFlexible: true, renderCell: (row) => <RowLink href={getPlayerPath(row.player.id)}>{row.player_name}</RowLink> },
    { key: 'played_at', label: t('columns.playedAt'), width: 144, align: 'end', hideBelow: 'md', renderCell: (row) => <EpochTime value={row.played_at} /> },
]

<DataTable label={data ? t('caption') : t('loading')} columns={columns} rows={data?.ranking} getRowKey={(row) => row.player.id} />
```

- 폭을 정하지 않는 열은 하나만 두고 `isFlexible` 을 준다. 수, 날짜, 해시는 `isMono` 다. 줄의 높이는 36px 로 고정이다. 단위 배지처럼 줄이 바뀌는 내용이 있으면 `density='auto'` 를 준다. `DeferredDataTable` 에는 쓰지 못한다.
- 줄이 하나도 없으면 표 대신 `EmptyState`, 받은 것 없이 실패했으면 `RbmsLoadError` 를 그린다.

### 폴더에 담기

- 메뉴는 `src/widgets/rbms/add-to-folder-menu/add-to-folder-menu.tsx` 의 `AddToFolderMenu` 다. 속성을 바꾸면 쓰는 화면 모두에 걸린다.
- 2번 줄은 차트 화면의 `PageFrame` 의 `end` 에 `placement='bar'` 로, 1번 줄은 난이도표의 상세 창에 `placement='button'` 으로 넣는다. `md5` 는 꼭 넘기고 나머지는 있으면 넘긴다.
- 비로그인이면 로그인 링크, 게임 계정이 없으면 `/connect` 링크, 세션을 읽는 동안에는 막힌 버튼, `md5` 가 해시가 아니면 아무것도 그리지 않는 것까지 메뉴가 맡는다. 부르는 쪽은 세션을 보지 않는다.
- 폴더 목록은 메뉴를 열 때 읽는다. 넣고 뺀 뒤에도 메뉴는 열려 있다.

### 폴더 화면

- 두 page 는 `requireGameUser`(`src/entities/rbms/auth/game-session.server.ts`)로 확인한다. 게임 계정이 없으면 `/connect?next=` 로 보낸다.
- 난이도표는 `insane1` 하나만 쓴다. 원본도 같다. 전체 자료는 크기 때문에 편집기를 열 때 보내지 않는다. 서버는 폴더에 든 곡의 레벨만 찾아 넘기고(`pickLevelLabels`), 브라우저는 "표에서 가져오기" 창을 열거나, 곡을 찾거나, 레벨을 모르는 곡이 있을 때 `/fe/tables/insane1` 을 읽는다.
- 고친 것이 없으면 화면은 조회 결과를 그대로 따르고, 고치기 시작하면 그때의 폴더를 `base` 로 잡아 둔다. 저장은 `base` 의 `updated_at` 을 함께 보내고, 409 면 서버의 폴더와 견준 차이를 보이고 고르게 한다. 고친 것은 고를 때까지 남는다.
- 충돌 안내는 화면의 맨 위에 있으므로, 나타나면 초점이 그리로 가서 휴대폰에서 목록을 내린 채 저장해도 보인다. 곡 추가 시트처럼 창이 열려 있으면 안내가 가려지므로 토스트로 알린다.
- 곡은 원본처럼 모두 한 번에 그린다. 한도인 2,000곡이면 HTML 이 13.3MB(gzip 396KB)이고 요소가 6만 개다. 한 줄 옮기기는 1440px 에서 0.16초, CPU 를 4배 느리게 한 390px 에서 0.8초 안팎이다. 나눠 그리려면 줄을 옮긴 뒤의 초점과 브라우저의 찾기가 그대로 되는지 확인한다.
- 저장하지 않고 링크, 뒤로 가기, 로그아웃으로 나가면 묻는다. 뒤로 가기는 원본이 묻지 않던 것이다.

### AI 화면

- 내 자료를 읽는 화면은 `requireGameUser`(`src/entities/rbms/auth/game-session.server.ts`)를 부른다. 비로그인은 로그인으로, 게임 계정이 없는 사람은 돌아올 주소(`next`)와 함께 `/connect` 로 간다.
- `/ai/training/<id>` 와 `/ai/plays/<id>` 는 서버가 먼저 읽어 없는 것을 404 로 연다. 다른 실패는 패널이 브라우저에서 다시 읽고 실패를 보인다. `/ai` 의 탭은 고를 때 브라우저가 읽는다.
- 다른 탭에서 로그아웃하거나 사람이 바뀌면 `ViewerGate` 가 내용을 거두고 `router.refresh()` 로 page 를 다시 읽는다. 비로그인이면 로그인 화면이 열린다.
- 고른 탭은 주소에만 있다. 탭을 고르면 `focus` 를 뺀다. 빈 `focus` 는 없는 것으로 본다.
- 훈련곡을 지우는 창은 열 때마다 개수를 새로 센다. 세는 동안과 세지 못했을 때는 앞의 개수를 보이지 않고 지우기를 막는다.
- 곡 제목이나 AI 의 문장이 `flex` 안에 들어가면 `min-w-0 wrap-anywhere` 를 준다. 띄어쓰기 없는 긴 글자가 휴대폰에서 문서를 넓힌다. 넘침은 `innerWidth` 가 아니라 정한 폭과 견준다. 문서가 넓어지면 `innerWidth` 도 커진다.
- 목표의 이름(`progress.label`)과 연습 폴더 이름의 앞부분(`AI 연습 · `)은 서버가 한국어로 만든다. 화면은 받은 대로 보인다.
- 해석의 언어는 hub 가 머리글 `X-Site-Language`, 쿠키 `NEXT_LOCALE`, `Accept-Language` 순서로 정하고, 저장된 해석이 지금 것인지(`is_current`)도 그 언어로 따진다. 쿠키는 마지막에 연 탭의 언어라 `fetchRbms` 와 `sendRbms` 가 이 탭의 주소에서 읽은 언어를 머리글에 적는다. 앱의 서버가 읽을 때는 쿠키를 넘기지 않으므로 `fetchRbmsAsViewer` 가 화면의 언어를 적는다. 머리글을 모르는 hub 에도 맞도록 `Accept-Language` 도 함께 적는다. 빠지면 일본어와 영어 화면에서 방금 만든 해석이 "기록이나 설정이 바뀜" 으로 보인다.
- 서버가 읽는 공개 자료와 세션에는 `X-Site-Language` 를 넣지 않는다. 답이 언어에 따라 달라지지 않고, 공개 자료는 머리글이 다르면 언어마다 따로 저장된다.
- 목표의 한 주를 폴더로 만들 때 AI 의 문장(300자까지)을 폴더 설명의 한도(255자)로 줄여 보낸다. hub 는 유니코드 문자로 세므로 `length` 로 자르지 않는다(`clipFolderDescription`).
- 자료가 모자란 실패(422 `AI_NOT_ENOUGH_DATA`)에는 무엇이 모자란지가 없다. `getAiDataNeed` 가 다른 실패와 나누고 `AiDataNotice` 가 일반 문장을 보인다. 이름이 있는 것은 조회의 `notice.need` 뿐이다.

### 로그인한 화면 보기

[로컬 확인 도구](../../utils/local-hub/README.md)로 연다. `HUB_DIR` 의 hub 는 rbms 의 주소를 모두 만든 판이어야 한다. 아니면 시작하지 않고 이유를 적는다. 그런 hub 를 다른 곳에 빌드했으면 그 실행 파일을 `HUB_BINARY` 로 준다. rbms 에는 옛 앱이 없지만 hub 의 소유자 id 를 옛 앱의 폴더에서 읽으므로 `APPS_REPO_DIR` 도 준다.

```sh
HUB_DIR=<hub 폴더> APPS_REPO_DIR=<옛 앱의 폴더> bun --no-env-file docs/utils/local-hub/stack.ts start rbms --slot <번호>
```

역할은 `openSession({ slot, app: 'new', role })` 로 고른다.

| 역할 | 누구 |
| --- | --- |
| `user` | hub 로 로그인했고 게임 계정 `local_user` 가 있다. 판, 리플레이, 단위, 폴더, 라이벌, 목표가 모두 있다 |
| `admin` | 관리자. 게임 계정은 `local_admin` 이다 |
| `editor` | hub 로 로그인했고 게임 계정이 없다. `/connect` 와 409 를 볼 때 쓴다 |
| `operator` | 게임 비밀번호로 로그인한 `player_1`. 이름이 아주 길다 |
| `guest` | 비로그인. `/login` 에는 `player_2` 같은 아이디와 `accounts.ts` 의 비밀번호를 넣는다 |

자료의 주소는 `/players/local_user`, `/tables/local-table`, `/replays/rp_local_1` 부터 3, 폴더 `/folders/uf_` 뒤에 0 이 29개이고 끝이 1 부터 3 이다. 끝이 4 인 것은 `local_admin` 의 폴더다. 순위에는 30명이 있어 두 쪽이다. 난이도표 `insane1` 의 앞쪽 120곡에 차트 정보가 있고, 그 가운데 앞쪽 80곡에 `local_user` 의 기록이 있다. 제목이 긴 곡과 빈 곡이 하나씩 있다.

판별 데이터는 `local_user` 에게만 있고, 기록이 있는 80곡 바로 뒤의 15곡을 친 판이다. hub 의 골든 파일에 있는 판이고 [seeds/rbms-analysis.ts](../../utils/local-hub/seeds/rbms-analysis.ts) 가 넣는다. 나머지 사람으로는 AI 의 자료 부족 안내를 본다.

| 주소 | 내용 |
| --- | --- |
| `/ai/plays/sc_local_trace_1` 부터 66 | 구간, 게이지, 약점이 있는 판. 21 은 분석하지 못한 판이다 |
| `/ai/plays/sc_local_compare` | 비교할 최고 판과 라이벌 셋이 있는 판. 구간까지 견주는 것은 `player_1` 뿐이다 |
| `/ai/training/tc_` 뒤에 a 32개 | 네 판을 친 훈련곡. 끝이 b 32개인 것은 `local_admin` 의 것이라 `local_user` 에게 404 다 |

AI 키는 처음에 없다. `/settings?tab=ai` 에서 여덟 자 이상의 아무 글자나 등록하고 모델을 고른다. 키에 `invalid`, `forbidden`, `no-money` 가 들어 있으면 그 이유로 거절된다. 답은 [rbms-ai-provider.ts](../../utils/local-hub/rbms-ai-provider.ts) 가 만든다.

| 모델 | 하는 일 |
| --- | --- |
| `mock-answer` | 형식에 맞는 답 |
| `mock-slow` | 같은 답을 70초 뒤에 준다. 앱의 proxy 는 30초에 끊으므로 앞에 nginx 를 두고 본다 |
| `mock-odd` | 방향을 바꾸는 글자, 태그, 띄어쓰기 없는 긴 글자, 깨진 글자가 든 답 |
| `mock-invalid`, `mock-busy`, `mock-failure` | 형식이 틀린 답, 429 와 기다릴 시간, 503 |
