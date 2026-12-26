# 로그인

사이트는 세 가지 방식으로 로그인한다. 한 사이트의 로그인은 다른 방식의 사이트에 이어지지 않는다.

| 방식 | 사이트 | `/api/auth/*` 가 가는 곳 | 계정이 있는 곳 |
| --- | --- | --- | --- |
| hub 세션 | blog, calendar, gumyo, mail, resume, rirekisyo, storage, trender | proxy 가 hub 로 넘긴다 | hub |
| hub 의 사이트 세션 | rbms | `/api/*` 를 모두 hub 의 `/api/rbms/*` 로 넘긴다 | hub 사용자와 게임 계정. [규칙](./sites/rbms.md) |
| 자체 better-auth | iidx-rank, trip | 이 앱의 route | 사이트의 DB |
| 없음 | badge, keyboard-studio, luck, portfolio, scan-cropper | 없음 | 없음 |

공통 코드는 `src/entities/auth` 와 `src/shared/server` 에 있다. 자체 인증은 `src/entities/iidx-rank/auth` 와 `src/entities/trip/auth` 에 있다. 사이트에서 누가 무엇을 할 수 있는지는 사이트 문서에 적는다.

## 지킬 것

- **권한은 서버에서 확인한다**: proxy 는 쿠키가 있는지만 보고 로그인 화면으로 보낸다. 화면, route, Server Action 이 저마다 세션과 역할을 확인한다. layout 과 page 는 함께 그려지므로 layout 의 확인을 믿지 않는다.
- **약관 동의**: 약관이 있는 사이트는 모든 가입 경로에서 동의를 확인하고 문서의 버전과 함께 적는다. 쿠키나 화면의 상태에만 두지 않는다.
- **로그인 뒤 돌아갈 주소**: 같은 출처의 경로만 받는다. `src/shared/lib/login-path.ts` 의 `resolveNextPath` 가 주소로 해석해 비교한다. 글자의 앞부분만 보면 제어 문자나 역슬래시로 다른 사이트에 보낼 수 있다.
- **허용 출처**: 사이트 표에 있는 주소를 하나씩 적는다. 와일드카드를 쓰지 않고 요청의 `Host` 를 그대로 허용하지 않는다. 인증과 다른 쓰기 요청이 같은 목록을 쓴다.
- **로그인한 사람을 돌려보내기**: 로그인 화면과 가입 화면에서 다른 곳으로 보내는 일은 화면의 서버 코드가 세션을 확인하고 한다. proxy 에서 쿠키만 보고 보내면 만료된 쿠키를 가진 사람이 로그인 화면을 열 수 없다.
- **외부 로그인의 돌아올 주소**: `callbackURL` 과 `errorCallbackURL` 은 `toSameOriginUrl` 로 절대 주소를 만들어 넘긴다. 상대 주소는 hub 의 도메인으로 풀린다.
- **언어가 든 돌아갈 주소**: 이미 언어 접두사가 있으므로 `next/navigation` 의 `useRouter` 로 옮긴다. next-intl 의 것은 접두사를 한 번 더 붙인다.
- **better-auth 클라이언트**: `signOut` 과 `updateUser` 는 실패해도 던지지 않고 `error` 를 돌려준다. 확인하지 않으면 실패를 성공으로 알린다. 클라이언트는 `better-auth/react` 에서 만들고 주소를 넘기지 않는다.
- **오류 안내**: 오류의 종류마다 다른 문구를 보인다. 한 문구로 합쳤을 때 출처 설정이 빠진 것을 계정 문제로 보고 오래 헤맨 적이 있다. 문구 키는 `src/entities/auth/auth-error.ts` 가 고른다.
- **캐시**: 인증 응답은 `private, no-store` 다. 세션은 캐시 밖에서 읽는다.
- **기록**: 실패한 DB 조회를 그대로 남기면 이메일과 토큰이 로그에 들어간다. `toLoggableError` 를 거친다. better-auth 에는 `onAPIError: { throw: true }` 와 이 함수를 쓰는 `logger` 를 함께 넣는다. 없으면 better-auth 가 직접 콘솔에 적는다.

## 세션 읽기

- 화면을 그릴 때 읽는 세션은 연장하지 않는다. 화면의 응답에는 새 쿠키를 실을 수 없어, 서버에서 연장하면 브라우저의 쿠키가 먼저 끝난다. 로그인한 사람의 화면은 브라우저에서도 세션을 한 번 읽어야 한다.
- 한 번 그리는 동안 여러 곳에서 불러도 조회는 한 번이다.
- hub 세션은 `getHubSession` 이 읽지 못한 것을 비로그인으로 다루고, `readHubSession` 은 오류를 던진다. 관리 화면처럼 둘을 구분해야 하는 곳은 뒤의 것을 쓴다.
- hub 에는 그 사이트의 로그인 쿠키만 넘긴다. `requestAsViewer`, `fetchAsViewer`, proxy 의 `session` 은 세션 쿠키의 이름을 `sessionCookieName` 으로 받는다. 기본값은 `better-auth.session_token` 이다. 점 앞이 같은 쿠키를 함께 넘기고, `__Secure-` 와 `__Host-` 는 떼고 견준다. 예: `iidx.session` 은 `__Host-iidx.session` 도 찾는다.
- 쿠키는 `cookies()` 가 아니라 `Cookie` 머리글에서 고른다. 도메인이 다른 쿠키는 이름이 같아도 함께 오는데 `cookies()` 는 마지막 하나만 남긴다. 어느 것이 맞는지는 서명을 확인하는 hub 만 알므로 모두 순서대로 넘긴다.
- 자기 계정이 hub 에 있는 사이트는 `createHubSessionReader` 에 세션 주소, 세션 쿠키의 이름, 스키마를 넘겨 조회 함수를 만든다.
- 브라우저에서는 hub 사이트가 `useViewer` 를 쓴다. 첫 응답이 올 때까지 `pending` 이다. 이때 로그인 버튼을 보이면 로그인한 사람에게 잠깐 나타난다.
- 로그아웃은 `useSignOut` 이 맡는다. 세션과 보는 사람별 조회를 모두 지운다. 요청이 실패하면 캐시를 그대로 둔다.
- hub 의 세션이 끝난 것은 오류 코드 `UNAUTHORIZED` 로 판단한다. 상태 401 만 보면 메일 계정이나 AI 연결의 실패까지 로그아웃으로 본다.

hub 세션의 응답 모양과 권한은 [hub API 문서](./hub-api.md)에 있다.

## 자체 better-auth

| | iidx-rank | trip |
| --- | --- | --- |
| 로그인 | 이메일과 비밀번호, GitHub, 네이버 | 이메일이나 사용자명과 비밀번호, GitHub, 네이버 |
| 공개 이름 | 가입할 때 임시 핸들을 만들고 설정에서 바꾼다 | 가입할 때 사용자명을 정한다. 외부 로그인으로 가입하면 비어 있다 |
| 이메일 확인 | 절차가 없다 | 메일 Worker 의 값 셋이 모두 있을 때 켠다 |
| 쿠키 이름 | 기본값 | 접두사 `trip` |
| 자세한 규칙 | [계정](./sites/iidx-rank.md) | [로그인](./sites/trip.md) |

- 쿠키 이름과 비밀 값을 바꾸면 모두 로그아웃된다.
- better-auth 의 기본 주소는 그 사이트의 `BETTER_AUTH_URL` 이다. 실제로 여는 주소와 다르면 가입과 로그인이 `INVALID_ORIGIN` 으로 거절된다. 짧은 비밀번호로 시험했을 때 비밀번호 오류가 아니라 403 이 나오면 출처 문제다.
- trip 은 `/update-user` 와 `/sign-up/email` 을 막는다. 앞의 것은 이름과 사진을 검사 없이 바꾸고, 뒤의 것은 약관 동의를 건너뛴다. 이름과 사진은 값을 검사하는 Server Action 으로, 가입은 `/api/auth/sign-up` 으로만 한다. 새 기능이 better-auth 의 주소를 열면 이 목록을 다시 본다.
- trip 에서 사용자명이 없는 계정은 프로필 주소가 없다. 글에는 링크 없이 이름만 나오고 사이트맵에서도 빠진다. 프로필 설정에서 사용자명을 정하면 생긴다. 이메일이나 이름으로 사용자명을 저절로 만들지 않는다.
- `auth.api` 로 직접 부르면 better-auth 의 요청 제한이 걸리지 않는다. 직접 부르는 route 는 스스로 센다.
- 이미 있는 이메일로 가입하면 better-auth 가 가짜 사용자로 답할 수 있다. 가입한 주소를 알아내지 못하게 하는 동작이다. 가입한 뒤에 할 일은 그 사용자가 DB 에 있는지 확인하고 한다.
- iidx-rank 에 출처가 둘일 때 로그인을 넘기던 `oAuthProxy` 설정이 남아 있다. 지금은 출처가 하나라 거치지 않는다. `vercel.app` 주소는 허용하지 않는다.

## 외부 로그인

- 제공자의 ID 와 비밀 값이 모두 있을 때만 켜고 그 버튼만 보인다. 값 없이 등록하면 돌아올 때 오류가 난다.
- 콜백 주소는 `BETTER_AUTH_URL` 하나에서 나온다. 제공자의 콘솔에 아래를 등록한다.

| 제공자 | 콜백 주소 | 함께 확인할 것 |
| --- | --- | --- |
| GitHub | `<BETTER_AUTH_URL>/api/auth/callback/github` | 앱마다 콜백이 하나라 사이트마다 앱을 만든다 |
| 네이버 | `<BETTER_AUTH_URL>/api/auth/callback/naver` | 제공 정보에 이메일을 넣는다 |

- 환경변수의 이름은 [환경변수 문서](./environment.md)에 있다. 비밀 값의 이름이 iidx-rank 는 `SECRET_KEY`, trip 은 `CLIENT_SECRET` 으로 끝나 서로 다르다.
- better-auth 의 옛 안내에 있는 `/oauth2/callback/<이름>` 은 쓰지 않는다. 지금 버전은 네이버도 위의 주소로 돌아온다.
- 네이버의 응답은 사용자 정보가 `response` 안에 한 겹 들어 있다. 이름이 없을 수 있어 trip 은 이메일, iidx-rank 는 이메일의 앞부분을 이름으로 쓴다.
- 네이버는 이메일을 확인했는지 알려 주지 않으므로 확인되지 않은 것으로 다룬다.
- 이메일로 가입한 계정은 같은 이메일의 외부 로그인과 저절로 이어지지 않는다. 의도한 동작이다. 남의 이메일로 먼저 가입해 둔 사람이 나중에 그 계정을 얻는 것을 막는다. 화면은 연결할 수 없다고 알린다.
- iidx-rank 는 제공자가 준 토큰을 암호화해 저장한다(`account.encryptOAuthTokens`). 새로 만드는 인증도 켠다.
- hub 를 쓰는 사이트의 제공자 설정과 콜백은 hub 에 있다. 이 앱에서 바꾸지 않는다.
- hub 사용자에게 Google 로그인을 더하는 일은 로그인한 상태에서 `useLinkGoogle` 로 한다. mail 의 설정과, gumyo 에서 자기 사용자 상세를 열었을 때 버튼이 있다. 실패하면 돌아온 주소의 `error` 에 이유가 온다. 이메일이 다르면 `email_doesn't_match` 로, 가운데에 작은따옴표가 있다.

## 확인 메일

trip 만 쓴다. 앱이 메일 Worker 를 부르고 Worker 가 보낸다. 설정과 배포는 [Worker 의 README](../../cloudflare/trip-mail-worker/README.md)에 있다.

- 주소, 토큰, 보내는 주소가 모두 있을 때만 확인을 요구한다. 하나라도 없으면 확인 없이 가입된다.
- 가입할 때와, 확인하지 않은 계정으로 로그인할 때 보낸다. 링크는 한 시간 동안 열린다. 확인이 끝나면 기다리던 초대를 받는다.
- 링크는 better-auth 가 완성해서 준다. 앱에서 주소를 조립하지 않는다. 돌아올 주소에 오류가 있으면 `error` 쿼리가 붙는다.
- 메일의 이름과 링크는 이스케이프한다. 오류에는 코드만 남기고 주소와 링크를 적지 않는다.

## 실제 계정으로 확인할 것

- [ ] iidx-rank 와 trip 에서 GitHub 와 네이버로 로그인하고 돌아온다
- [ ] 이메일로 가입한 계정과 같은 이메일로 외부 로그인하면 연결할 수 없다고 나온다
- [ ] trip 의 확인 메일이 오고, 링크를 열면 확인이 끝난다
