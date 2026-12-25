# 화면 점검 도구

새 앱을 모의 hub 와 함께 띄우고 헤드리스 Chromium 으로 화면을 열어 자리, 색, 초점, 키보드, 저장 요청을 확인한다. 옛 앱과 나란히 비교하는 일은 [local-hub](../local-hub/README.md) 가 한다. 여기서는 실제 hub 로 만들기 어려운 상태(실패, 지연, 빈 자료, 위험한 AI 답변)를 본다.

쓸 수 있는 사이트는 `calendar` 와 `storage` 다. mail 은 모의 응답과 검사가 따로여서 [mail 폴더](./mail/README.md)에 있다. 사이트를 더할 때는 `<사이트>/lib.mjs` 와 `<사이트>/screens.mjs` 를 만들어 `sites.mjs` 에 넣고, 모의 응답은 `mock-api/` 에 파일을 만들어 `server.ts` 의 `APIS` 에 넣는다. `start-servers.sh` 의 사이트 목록에도 더한다.

## 준비

루트와 `docs/utils/local-hub` 에서 `bun install` 을 한다. 브라우저는 local-hub 의 것을 쓴다.

## 띄우고 끄기

```sh
sh docs/utils/visual-qa/start-servers.sh calendar
sh docs/utils/visual-qa/start-servers.sh storage
sh docs/utils/visual-qa/stop-servers.sh
```

- 앱은 `http://<사이트>.localhost:3987`, 모의 hub 는 3988 번이다. 사이트를 바꾸려면 먼저 끈다. 포트가 쓰이고 있으면 아무것도 띄우지 않는다. `APP_PORT` 와 `MOCK_PORT` 로 바꾸고, 바꿨으면 아래 명령에도 같은 값을 준다.
- 한 폴더에서 `next dev` 는 하나만 뜬다. 이미 떠 있으면 폴더를 복사하고 `APP_DIR` 로 준다.
- 기록과 그림은 임시 폴더의 `gumyo-visual-qa` 에 쌓인다. `QA_RUN_DIR` 로 바꾼다.
- 모의 hub 는 코드를 고치면 스스로 다시 뜬다. 자료는 브라우저 컨텍스트마다 따로라 서로 섞이지 않는다.

## 명령

`docs/utils/visual-qa` 에서 실행한다. 실패한 확인이 있으면 1로 끝난다.

| 명령                                                                                                               | 내용                                                                                                                                                   |
| ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `bun --no-env-file smoke.mjs calendar [--widths 380,1280] [--themes dark] [--screens home,login]`                  | 화면마다 콘솔 오류, 실패한 요청, 가로 넘침을 본다                                                                                                      |
| `bun --no-env-file shot.mjs calendar <화면 또는 /주소> [폭] [테마] [파일 이름]`                                    | 한 장을 찍는다. `--full`, `--coarse`, `--measure`, `--signed-out`, `--click <선택자>`, `--cookie <이름>=<값>`                                          |
| `bun --no-env-file zoom.mjs calendar <화면> <폭> <테마> [x y 폭 높이]`                                             | 일부를 2배로 찍는다. `--selector`, `--scale`                                                                                                           |
| `bun --no-env-file calendar/checks-grid.mjs [확인 이름] [--widths] [--themes]`                                     | 격자, 막대, 끌기, 키보드, 만들기, 수정, 반복 범위                                                                                                      |
| `bun --no-env-file calendar/checks-shell.mjs`                                                                      | 머리말, 사이드바, 그룹, 내보내기, 검색, 불러오는 중, 오류                                                                                              |
| `bun --no-env-file calendar/checks-ai-marketing.mjs`                                                               | AI 패널, 소개, 로그인                                                                                                                                  |
| `bun --no-env-file calendar/final-shots.mjs`                                                                       | 대표 화면을 찍는다                                                                                                                                     |
| `bun --no-env-file calendar/selfcheck.mjs`                                                                         | 선택자가 지금 화면과 맞는지 본다. 화면을 바꾼 뒤에 먼저 돌린다                                                                                         |
| `bun --no-env-file checks-common.mjs <사이트> [확인 이름] [--path /주소]`                                          | 저장한 테마가 운영체제보다 앞서는지, 맨 위로 버튼이 나오고 움직이는지                                                                                  |
| `bun --no-env-file storage/matrix.mjs [--screens] [--widths] [--themes] [--coarse] [--concurrency 3] [--out 이름]` | 화면, 폭, 테마의 조합을 모두 찍고 잰다. `--coarse` 는 손가락 입력과 44px 영역까지 본다. 결과는 `<이름>.json`, `<이름>-lines.txt`, `<이름>-summary.txt` |
| `bun --no-env-file storage/checks-features.mjs [--widths 1280,380] [--only 정규식] [--out 이름]`                   | 트리, 고르기, 상세, 이름 변경, 삭제, 이동, 올리기, 단축키, 초점을 조작하고 보낸 요청을 본다                                                            |
| `bun --no-env-file storage/probe-radius.mjs <화면> <폭> <테마>`                                                    | 모서리, 그림자, 굵기가 있는 요소를 모두 적는다. `matrix` 의 기준을 눈으로 확인할 때 쓴다                                                               |
| `uv run --quiet linescan.py '<그림 묶음>' [...]`                                                                   | 찍은 그림에서 겹선 후보를 찾는다. 창 가장자리의 그림자와 스크롤 중간의 행도 나오므로 `crop.py` 로 잘라 본다                                            |
| `bun --no-env-file example-check.mjs`                                                                              | 새 확인을 만들 때 복사해 쓰는 본보기                                                                                                                   |

## 모의 hub 의 스위치

쿠키로 켠다. 앱의 서버가 hub 로 넘기는 쿠키는 이름에 `better-auth.` 가 있는 것뿐이라 스위치도 모두 이 말로 시작한다. `openContext` 의 `cookies` 와 `--cookie` 에는 이 말을 빼고 적는다.

| 이름                          | 값                                                                                                      |
| ----------------------------- | ------------------------------------------------------------------------------------------------------- |
| `mock_fail`, `mock_unauth`    | 500 이나 401 로 답할 조회의 이름들. `ai-stream-mid` 는 답변 도중에 끊는다                               |
| `mock_delay`, `mock_delay_on` | 늦출 시간(ms)과 조회의 이름들                                                                           |
| `mock_empty`                  | 빈 자료로 답할 것: `events`, `groups`, `subscription`, `ai-providers`, `ai-models`, `folders`, `assets` |
| `mock_subscription`           | `inactive`                                                                                              |
| `mock_quota`                  | 쓴 용량의 비율(%)                                                                                       |
| `mock_ai_status`              | `reauth_required`, `disabled`                                                                           |
| `mock_ai_reply`               | `html`. 스크립트, 그림, 위험한 주소가 섞인 답변                                                         |
| `mock_stream_delay`           | AI 답변 조각의 간격(ms)                                                                                 |

파일 이름으로도 켠다. 올리는 파일의 이름에 `slow` 가 있으면 천천히 받고, `fail` 은 올린 뒤에, `dup` 은 올리기 전에 실패한다. 이름에 `locked` 가 있는 항목은 지우거나 옮길 수 없다.

조회의 이름은 `mock-api/` 의 `routeNames` 에 있다. 받은 요청은 `GET /__mock/requests?scope=&path=&method=` 로 본다.

## 알아 둘 것

- 일정 자료는 한국 시각의 오늘에서 만든다. 오늘과 겹치는 날을 피하므로 어느 날 돌려도 확인에 쓰는 막대가 더보기 뒤로 숨지 않는다.
- 개발 서버의 404 화면에는 React 가 테마 스크립트를 두고 내는 경고가 있다. `not-found` 화면만 이것을 무시한다.
- **storage 의 도구는 옮긴 뒤 돌려 보지 않았다.** 옛 앱의 도구를 새 화면의 이름과 새 API 에 맞게 고치고 문법과 import 만 확인했다. 모의 API 의 `drive.ts` 도 같다. 처음 돌릴 때 나오는 실패는 앱보다 선택자를 먼저 의심하고, 다 돌린 뒤 이 줄을 지운다.
- 옛 도구에서 옮기지 않은 것은 날짜와 좌표를 적어 둔 일회용 확인이다. 두 번 눌러 여는 확인은 `storage-dblclick-folder` 화면과 `storage-double-click-real` 확인이 대신한다.
- storage 의 상세는 한 번 누르고 250ms 뒤에 열린다. 누른 직후에 상세가 없는 것은 정상이다.
- 알림은 위 가운데에 떠서 도구 막대와 올리기 목록을 덮는다. `storage-uploading` 은 이것을 실패로 세지 않고 적기만 한다.
