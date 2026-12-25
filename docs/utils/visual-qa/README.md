# 화면 점검 도구

새 앱을 모의 hub 와 함께 띄우고 헤드리스 Chromium 으로 화면을 열어 자리, 색, 초점, 키보드, 저장 요청을 확인한다. 옛 앱과 나란히 비교하는 일은 [local-hub](../local-hub/README.md) 가 한다. 여기서는 실제 hub 로 만들기 어려운 상태(실패, 지연, 빈 자료, 위험한 AI 답변)를 본다.

지금 쓸 수 있는 사이트는 `calendar` 다. 사이트를 더할 때는 `<사이트>/lib.mjs` 와 `<사이트>/screens.mjs` 를 만들어 `sites.mjs` 에 넣고, 모의 응답은 `mock-api/` 에 파일을 만들어 `server.ts` 의 `APIS` 에 넣는다. `start-servers.sh` 의 사이트 목록에도 더한다.

## 준비

루트와 `docs/utils/local-hub` 에서 `bun install` 을 한다. 브라우저는 local-hub 의 것을 쓴다.

## 띄우고 끄기

```sh
sh docs/utils/visual-qa/start-servers.sh calendar
sh docs/utils/visual-qa/stop-servers.sh
```

- 앱은 `http://calendar.localhost:3987`, 모의 hub 는 3988 번이다. 포트가 쓰이고 있으면 아무것도 띄우지 않는다. `APP_PORT` 와 `MOCK_PORT` 로 바꾸고, 바꿨으면 아래 명령에도 같은 값을 준다.
- 한 폴더에서 `next dev` 는 하나만 뜬다. 이미 떠 있으면 폴더를 복사하고 `APP_DIR` 로 준다.
- 기록과 그림은 임시 폴더의 `gumyo-visual-qa` 에 쌓인다. `QA_RUN_DIR` 로 바꾼다.
- 모의 hub 는 코드를 고치면 스스로 다시 뜬다. 자료는 브라우저 컨텍스트마다 따로라 서로 섞이지 않는다.

## 명령

`docs/utils/visual-qa` 에서 실행한다. 실패한 확인이 있으면 1로 끝난다.

| 명령                                                                                              | 내용                                                                                                          |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `bun --no-env-file smoke.mjs calendar [--widths 380,1280] [--themes dark] [--screens home,login]` | 화면마다 콘솔 오류, 실패한 요청, 가로 넘침을 본다                                                             |
| `bun --no-env-file shot.mjs calendar <화면 또는 /주소> [폭] [테마] [파일 이름]`                   | 한 장을 찍는다. `--full`, `--coarse`, `--measure`, `--signed-out`, `--click <선택자>`, `--cookie <이름>=<값>` |
| `bun --no-env-file zoom.mjs calendar <화면> <폭> <테마> [x y 폭 높이]`                            | 일부를 2배로 찍는다. `--selector`, `--scale`                                                                  |
| `bun --no-env-file calendar/checks-grid.mjs [확인 이름] [--widths] [--themes]`                    | 격자, 막대, 끌기, 키보드, 만들기, 수정, 반복 범위                                                             |
| `bun --no-env-file calendar/checks-shell.mjs`                                                     | 머리말, 사이드바, 그룹, 내보내기, 검색, 불러오는 중, 오류                                                     |
| `bun --no-env-file calendar/checks-ai-marketing.mjs`                                              | AI 패널, 소개, 로그인                                                                                         |
| `bun --no-env-file calendar/final-shots.mjs`                                                      | 대표 화면을 찍는다                                                                                            |
| `bun --no-env-file calendar/selfcheck.mjs`                                                        | 선택자가 지금 화면과 맞는지 본다. 화면을 바꾼 뒤에 먼저 돌린다                                                |
| `bun --no-env-file example-check.mjs`                                                             | 새 확인을 만들 때 복사해 쓰는 본보기                                                                          |

## 모의 hub 의 스위치

쿠키로 켠다. 앱의 서버가 hub 로 넘기는 쿠키는 이름에 `better-auth.` 가 있는 것뿐이라 스위치도 모두 이 말로 시작한다. `openContext` 의 `cookies` 와 `--cookie` 에는 이 말을 빼고 적는다.

| 이름                          | 값                                                                                 |
| ----------------------------- | ---------------------------------------------------------------------------------- |
| `mock_fail`, `mock_unauth`    | 500 이나 401 로 답할 조회의 이름들. `ai-stream-mid` 는 답변 도중에 끊는다          |
| `mock_delay`, `mock_delay_on` | 늦출 시간(ms)과 조회의 이름들                                                      |
| `mock_empty`                  | 빈 자료로 답할 것: `events`, `groups`, `subscription`, `ai-providers`, `ai-models` |
| `mock_subscription`           | `inactive`                                                                         |
| `mock_ai_status`              | `reauth_required`, `disabled`                                                      |
| `mock_ai_reply`               | `html`. 스크립트, 그림, 위험한 주소가 섞인 답변                                    |
| `mock_stream_delay`           | AI 답변 조각의 간격(ms)                                                            |

조회의 이름은 `mock-api/` 의 `routeNames` 에 있다. 받은 요청은 `GET /__mock/requests?scope=&path=&method=` 로 본다.

## 알아 둘 것

- 일정 자료는 한국 시각의 오늘에서 만든다. 오늘과 겹치는 날을 피하므로 어느 날 돌려도 확인에 쓰는 막대가 더보기 뒤로 숨지 않는다.
- 개발 서버의 404 화면에는 React 가 테마 스크립트를 두고 내는 경고가 있다. `not-found` 화면만 이것을 무시한다.
