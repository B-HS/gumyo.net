# mail 화면 점검

가짜 API 와 개발 서버를 띄우고 Playwright 로 mail 의 화면을 찍고 재는 도구다. 지연, 실패, 빈 목록을 쿠키로 만들 수 있다. 실제 hub 나 메일 서버에는 접속하지 않는다.

## 준비

브라우저 도구는 [local-hub](../../local-hub/README.md) 의 것을 함께 쓴다. 작업 폴더마다 한 번 설치한다.

```sh
cd docs/utils/local-hub && bun install --no-save
```

레포의 루트에서 서버 둘을 따로 띄운다.

```sh
bun --no-env-file docs/utils/visual-qa/mail/mock-api.ts
NEXT_PUBLIC_HUB_API_URL=http://mail.localhost:3968 HUB_API_URL=http://localhost:3968 MAIL_SITE_URL=http://mail.localhost:3000 bun run dev
```

- 앱은 `http://mail.localhost:3000` 으로 연다. 브라우저가 부르는 API 의 호스트도 `mail.localhost` 여야 세션 쿠키가 실린다. 쿠키는 포트를 가리지 않는다.
- 확인은 `curl -s http://localhost:3968/__mock/health` 로 한다.

| 환경변수 | 쓰임 | 기본값 |
| --- | --- | --- |
| `MOCK_PORT` | 가짜 API 의 포트 | `3968` |
| `MOCK_FILLER_COUNT` | Gmail 받은편지함을 채우는 메일의 수. 긴 목록을 볼 때 늘린다. 30통을 넘는 것 가운데 일부는 미리보기가 없어 줄의 높이가 다르다 | `30` |
| `QA_BASE` | 점검할 앱의 주소 | `http://mail.localhost:3000` |
| `QA_MOCK` | 가짜 API 의 주소. 앱과 호스트가 같아야 한다 | `http://mail.localhost:3968` |
| `QA_OUT` | 결과와 그림을 둘 폴더 | 임시 폴더의 `mail-visual-qa` |

## 명령

이 폴더에서 실행한다. 검사 이름을 주면 그 묶음만 돈다. `FAIL` 이 있으면 1 로 끝난다. `matrix.mjs` 는 늘 0 이라 요약을 읽는다.

| 명령 | 하는 일 |
| --- | --- |
| `node matrix.mjs [--screens a,b] [--widths 380,1280] [--themes dark] [--out 이름] [--concurrency 4] [--focus]` | 화면, 폭, 테마의 조합을 모두 찍고 잰다. 결과는 `<이름>.json`, `<이름>-lines.txt`, `<이름>-summary.txt`, `shots/<화면>-<폭>-<테마>.png` |
| `node checks-shell.mjs [검사...] [--tag 이름]` | 머리말, 사이드바, 계정 순서, 칸 나누기, 로그아웃 |
| `node checks-list.mjs [검사...] [--widths ...] [--themes ...] [--tag 이름]` | 목록, 선택, 동기화 띠, 검색, 손짓 |
| `node checks-detail.mjs [검사...] [--widths ...] [--themes ...] [--tag 이름]` | 상세, 대화, 첨부, 답장, 작성, 임시보관 |
| `node checks-ai-settings.mjs [검사...] [--tag 이름]` | AI 대화, 설정, 로그인, 영어 화면 |
| `sh run-area-checks.sh [이름]` | 위의 네 검사를 차례로 돌린다. 한 시간쯤 걸린다. 진행은 `area-<이름>-progress.log` |
| `node selftest.mjs` | 일부러 넣은 겹선, 그림자, 반경, 굵기, 넘침을 재는 함수가 찾는지 본다 |
| `node example-check.mjs [검사...]` | 새 검사를 쓸 때 복사하는 본보기 |

`matrix.mjs` 가 보는 것: 응답 상태, 콘솔 오류, 가로 넘침, 테마, 머리말의 높이(768 미만 40px, 이상 44px), 첫 줄 막대의 아래 끝, 2px 를 넘는 반경, 700 이상의 굵기, 떠 있는 창 밖의 그림자, 겹선, 밖으로 나간 API 요청. `--focus` 는 Tab 으로 옮긴 포커스의 선이 한 줄인지도 본다. `INFO` 는 사람이 보고 정할 것이다.

## 쿠키

| 이름 | 값 | 동작 |
| --- | --- | --- |
| `better-auth.session_token` | `user` | 로그인. 없으면 비로그인이다 |
| | `expired` | 세션 조회는 되지만 메일과 AI 의 API 가 401 이다 |
| `mock_scope` | 문자열 | 자료를 나누는 이름. 값마다 처음 자료를 따로 갖는다. `openContext` 가 늘 새 값을 넣는다 |
| `mock_delay` | 밀리초 | 응답을 늦춘다. 세션 조회는 `mock_delay_on` 에 적을 때만 늦춘다 |
| `mock_delay_on` | 이름들 | 늦출 요청만 고른다 |
| `mock_fail` | 이름들 | 500 을 준다. `ai-stream` 은 시작 전에, `ai-stream-mid` 는 답변 도중에 실패한다 |
| `mock_empty` | 이름들 | 빈 목록을 준다. `accounts`, `folders`, `messages`, `search`, `thread`, `senders`, `ai-providers`, `ai-models`, `ai-sessions`, `ai-messages` 만 된다 |
| `mock_accounts` | `0` | 계정이 하나도 없다 |
| `mock_google` | `none`, `limited` | 로그인에 Google 이 연결되어 있지 않다. 뒤의 것은 연결은 됐지만 Gmail 권한이 없다 |
| `mock_link_error` | hub 의 오류 코드 | Google 연결이 그 코드로 실패해 돌아온다. 없으면 바로 성공한 주소로 돌아온다 |

이름은 쉼표로 나눈다. 쓸 수 있는 이름: `session`, `list-accounts`, `accounts`, `order`, `folders`, `messages`, `message`, `message-write`, `thread`, `search`, `senders`, `attachment`, `send`, `drafts`, `sync-status`, `sync`, `uploads`, `ai-providers`, `ai-models`, `ai-sessions`, `ai-messages`, `ai-stream`.

## 가짜 API

- 이름과 주소는 모두 지어낸 것이다. 자료를 더할 때도 `.example` 주소만 쓴다.
- 쓰기 요청은 그 `mock_scope` 의 메모리만 바꾼다. 상세를 읽으면 실제 hub 처럼 읽음이 된다(`markRead=false` 는 빼고).
- 시각은 서버를 띄운 때를 기준으로 한 상대값이다. 오래 띄워 두면 날짜와 `after:` 검색의 결과가 달라지므로 다시 띄운다.
- 응답의 모양은 실제 hub 와 다를 수 있다. 기준은 `src/entities/mailbox/mailbox.schema.ts` 다.

| 주소 | 하는 일 |
| --- | --- |
| `GET /__mock/requests?path=&method=&scope=&limit=` | 받은 요청의 기록. `DELETE` 로 비운다 |
| `POST /__mock/reset?scope=` | 자료를 처음으로 되돌린다. `scope` 가 없으면 전부다 |
| `GET /__mock/state?scope=`, `GET /__mock/health` | 자료의 수, 상태 |

계정은 셋이다: `11` Gmail, `12` Naver(동기화 오류), `13` IMAP(긴 주소, 표시 이름 없음). 폴더의 id 는 계정 id x 100 + 1~8 이다.

| 메일 | 내용 |
| --- | --- |
| `1001` | 다섯 통이 묶인 대화의 최신 글 |
| `1002` | 긴 제목과 긴 보낸 사람 |
| `1003` | 표, 본문 그림, 인용, 첨부가 있는 HTML |
| `1004` | 폭 960px 의 뉴스레터. 밖의 그림이 하나 있다 |
| `1005` | 글자만 있는 메일 |
| `1006` | 제목과 보낸 사람 이름이 없다 |
| `1300`, `1301` | 임시보관. 뒤의 것은 제목이 없다 |

## 새 검사를 쓸 때

1. 화면의 상태는 `screens.mjs` 의 `SCREENS` 에 더한다. `matrix.mjs` 와 `example-check.mjs` 가 그 이름을 쓴다.
2. `example-check.mjs` 를 복사해 `CHECKS` 에 함수를 더한다. 브라우저는 반드시 `openContext` 로 연다. 이 컴퓨터 밖으로 가는 요청을 끊고 `context.qa.blocked` 에 적는다. 서비스 워커도 막는다.
3. 보낸 요청은 `context.qa.scope` 로 걸러 그 창의 것만 본다.

검사는 한국어 접근성 이름과 `data-slot`, 일부 클래스로 요소를 찾는다. 문구나 클래스를 바꾸면 선택자도 고친다. 이름이 어긋나면 `FAIL` 이 아니라 `INFO` 로 건너뛰는 검사도 있다.
