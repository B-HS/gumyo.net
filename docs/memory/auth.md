# 로그인

사이트는 세 가지 방식으로 로그인한다. 한 사이트의 로그인은 다른 방식의 사이트에 이어지지 않는다.

| 방식 | 사이트 | `/api/auth/*` 가 가는 곳 | 계정이 있는 곳 |
| --- | --- | --- | --- |
| hub 세션 | blog, calendar, gumyo, mail, resume, rirekisyo, storage, trender | proxy 가 hub 로 넘긴다 | hub |
| hub 세션과 사이트의 프로필 | trip | `/api/*` 를 모두 hub 의 `/api/trip/*` 로 넘긴다 | hub. 프로필은 약관에 동의하면 생긴다. [규칙](./sites/trip.md) |
| hub 의 사이트 세션 | iidx-rank, rbms | `/api/*` 를 모두 hub 의 `/api/iidx/*`, `/api/rbms/*` 로 넘긴다 | hub 사용자와 그 사이트의 계정. [iidx-rank](./sites/iidx-rank.md#계정), [rbms](./sites/rbms.md) |
| 없음 | badge, keyboard-studio, luck, portfolio, scan-cropper | 없음 | 없음 |

이 앱에는 인증 서버가 없다. 공통 코드는 `src/entities/auth` 와 `src/shared/server` 에 있다. hub 의 `/api/auth/start` 로 시작하는 로그인은 `use-hub-sign-in.ts` 가 맡는다. 시작 주소를 먼저 물어보고 hub 가 답하면 문서째로 연다. 바로 열면 hub 가 멈췄을 때 오류 응답이 그대로 보인다. 사이트에서 누가 무엇을 할 수 있는지는 사이트 문서에 적는다.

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

## 외부 로그인

- 이메일로 가입한 계정은 같은 이메일의 외부 로그인과 저절로 이어지지 않는다. 의도한 동작이다. 남의 이메일로 먼저 가입해 둔 사람이 나중에 그 계정을 얻는 것을 막는다. 화면은 연결할 수 없다고 알린다.
- 제공자는 GitHub 와 Google 이고 설정과 콜백은 hub 에 있다. 이 앱에서 바꾸지 않는다.
- hub 의 `/api/auth/start` 로 시작하는 사이트(iidx-rank, rbms, trip)는 `/sign-in/social` 이 아니라 `createHubSignInPath` 의 주소를 문서로 연다. `isFresh` 는 로그인돼 있어도 제공자를 다시 거치게 한다.
- hub 사용자에게 Google 로그인을 더하는 일은 로그인한 상태에서 `useLinkGoogle` 로 한다. mail 의 설정과, gumyo 에서 자기 사용자 상세를 열었을 때 버튼이 있다. 실패하면 돌아온 주소의 `error` 에 이유가 온다. 이메일이 다르면 `email_doesn't_match` 로, 가운데에 작은따옴표가 있다.

## 실제 계정으로 확인할 것

- [ ] iidx-rank 에서 GitHub 와 Google 로 로그인하고 돌아온다. 처음 온 계정은 `/connect` 를 거친다
- [ ] trip 에서 GitHub 와 Google 로 로그인하고 돌아온다. 처음 온 계정은 `/welcome` 을 거친다
- [ ] 이메일로 가입한 계정과 같은 이메일로 외부 로그인하면 연결할 수 없다고 나온다
