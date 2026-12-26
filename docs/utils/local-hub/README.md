# 옛 앱과 새 앱을 나란히 띄우고 비교하기

사이트 하나의 옛 앱(커밋 `3ceb6e3` 의 `apps/<앱>`)과 새 앱(작업 폴더의 루트 앱)을 같은 자료로 띄우고, 로그인한 상태로 화면을 찍어 비교한다. 자리 번호(slot)마다 포트, DB, 파일 저장소가 달라서 여러 작업자가 동시에 쓸 수 있다. 운영 서버와 운영 데이터는 쓰지 않는다.

## 준비

- 작업 폴더의 루트에서 `bun install --frozen-lockfile` 을 한다.
- Docker, Node.js, Bun
- hub 를 받은 폴더. 그 폴더에서 `cargo build --locked` 로 `target/debug/hub` 를 만들고 `tools/compare` 에서 `bun install --frozen-lockfile` 을 해 둔다. `hub migrate` 로 표를 만드는 판이어야 하고, iidx-rank 는 `/api/iidx`, rbms 는 `/api/rbms` 가 있어야 한다. keyboard-studio, portfolio, scan-cropper 만 띄울 때는 없어도 된다.
- 옛 앱의 폴더. 작업 폴더에는 옛 앱이 없으므로 따로 받는다. hub 의 소유자 id 를 여기서 읽으므로 hub 를 띄우는 사이트는 rbms 처럼 옛 앱이 없거나 `--old off` 여도 필요하다. [주의할 점](../../memory/development-pitfalls.md)

```sh
git worktree add --detach ../gumyo.net-apps 3ceb6e3
cd ../gumyo.net-apps && bun install --frozen-lockfile
```

- MySQL 컨테이너 `hub-admin-mysql`. 떠 있으면 그대로 쓴다. 도구는 `local_hub_<slot>` 으로 시작하는 DB 만 만들고 지운다.

```sh
docker run -d --name hub-admin-mysql -p 127.0.0.1:23326:3306 -e MYSQL_ROOT_PASSWORD=compare --tmpfs /var/lib/mysql mysql:9.7.4
```

- KiCad(`kicad-cli`). keyboard-studio 의 `Render with KiCad` 만 쓴다. 없으면 이 버튼은 503 과 오류 알림까지만 비교되고 그려진 결과는 확인하지 못한다.
- 비교 도구의 브라우저. 작업 폴더마다 한 번 `cd docs/utils/local-hub && bun install --no-save` 를 한다. Chromium 이 없다는 오류가 나면 같은 폴더에서 `bunx playwright-core install chromium-headless-shell` 을 실행한다.

| 환경변수 | 내용 | 비웠을 때 |
| --- | --- | --- |
| `HUB_DIR` | hub 를 받은 폴더 | hub 가 필요한 사이트는 시작하지 않는다 |
| `TRENDER_HUB_DIR` | trender API 가 있는 hub 폴더. trender 만 쓴다 | `HUB_DIR` |
| `BADGE_HUB_DIR` | 배지 그림을 고친 hub 폴더. badge 만 쓴다 | `HUB_DIR` |
| `APPS_REPO_DIR` | 옛 앱의 폴더 | `../gumyo.net-apps` |
| `HUB_BINARY` | 따로 만든 hub 실행 파일. 표와 시험 자료는 그대로 hub 폴더의 것을 쓰므로 같은 판이어야 한다 | hub 폴더의 `target/debug/hub` |
| `LOCAL_HUB_WORK_DIR` | 기록, 임시 자료, 비교 결과를 두는 폴더 | 임시 폴더의 `gumyo-local-hub` |

앞의 넷은 `--hub-dir`, `--trender-hub-dir`, `--badge-hub-dir`, `--old-dir` 로도 준다. `TRENDER_HUB_DIR` 과 `BADGE_HUB_DIR` 의 폴더에는 `target/debug/hub` 만 만들어 둔다. 시험 도구는 `HUB_DIR` 의 것을 쓰므로 `HUB_DIR` 도 함께 준다. `LOCAL_HUB_WORK_DIR` 을 바꿨으면 `stop` 과 `compare.ts` 에도 같은 값을 준다.

## 띄우고 끄기

명령은 자기 작업 폴더의 루트에서 실행한다.

```sh
bun --no-env-file docs/utils/local-hub/stack.ts start blog --slot 3
bun --no-env-file docs/utils/local-hub/stack.ts stop --slot 3
bun --no-env-file docs/utils/local-hub/stack.ts status
```

- slot 은 1부터 99까지다. 작업자마다 정해진 번호 하나를 쓴다.
- `--old` 와 `--new` 에 `dev`(기본값), `start`, `off` 를 준다. `dev` 는 `next dev`, `start` 는 운영 빌드다.
- `start` 는 처음에 빌드하느라 30초에서 90초가 걸린다. 다음부터는 4초 안팎이다. 환경변수, 새 앱의 소스, 시험 자료, 날짜가 바뀌었을 때만 다시 빌드한다. 파일을 옮기거나 지운 것도 알아챈다. 비교를 여러 번 하면 `--old start` 가 빠르다.
- `--new start` 는 빌드 결과를 slot 의 임시 자료로 복사해 띄운다. 띄운 채 같은 폴더에서 `bun run build` 를 해도 떠 있는 앱은 그대로다. 새로 빌드한 화면은 `stop` 하고 다시 `start` 해서 본다.
- 준비가 끝나면 명령이 끝나고 표준 출력에 JSON 한 줄이 나온다. 서버는 뒤에서 계속 돈다. 실패하면 이유를 적고 1로 끝난다. 그때까지 띄운 것은 스스로 정리한다.
- 한 번호를 두 번 함께 시작하면 뒤의 것은 실패한다. `start` 를 도중에 끊었으면 같은 번호로 `stop` 을 먼저 한다.

| JSON 의 칸 | 내용 |
| --- | --- |
| `old`, `new`, `hub` | 여는 주소. 새 앱은 `http://<사이트>.localhost:<포트>` 다. 쓰지 않는 것은 `null` |
| `mail` | 앱이 보낸 메일을 보는 주소. trip 에만 있다 |
| `status` | 두 앱의 `/` 응답 코드. 첫 화면이 없는 gumyo 는 404 가 정상이다 |
| `accounts` | 역할마다 로그인한 상태를 담은 파일 |
| `logs` | 기록 폴더. `old.log`, `new.log`, `hub.log`, `upload-server.log`, `supervisor.log`, 빌드 기록 |

`stop` 은 그 slot 의 프로세스, DB, 임시 자료만 지운다. 기록과 비교 결과는 남긴다. 자료를 처음 상태로 돌리려면 `stop` 하고 다시 `start` 한다. 시작할 때 Next 가 앱 폴더에 저장해 둔 조회 결과와 화면(`fetch-cache`, `route-cache`)도 비우므로 앞에서 쓴 글이 남지 않는다. [build.ts](./build.ts) 를 고치거나 Next 를 올리면 아래 검사로 확인한다. 옮긴 blog 는 `--side new` 로 본다.

```sh
bun --no-env-file docs/utils/local-hub/check-reset.ts --slot 3
```

| 사이트 | 함께 뜨는 것 | 자료 |
| --- | --- | --- |
| blog, gumyo, storage | hub, 중계, 업로드 서버 | hub 의 시험 자료 하나를 두 앱이 함께 쓴다 |
| calendar, resume, rirekisyo | hub, 중계 | 위와 같다 |
| rbms | hub, 중계 | hub 의 시험 자료와 [seeds/rbms.ts](./seeds/rbms.ts). hub 의 rbms 앱을 켜고 새 앱의 주소를 알린다. 주소를 덜 만든 hub 면 켜지지 않아 시작이 실패한다 |
| badge | hub, 중계 | 없음. 새 앱의 그림은 hub 가 그린다 |
| trender | hub, 중계 | 옛 앱의 DB 는 hub 의 trender 자료를 옮겨 따로 만든다 |
| trip | hub, 중계, 가짜 파일 저장소 | 옛 앱의 MySQL DB 를 채운 뒤 hub 에 옮겨 따로 쓴다. 옛 앱의 폴더는 `--old off` 여도 필요하다 |
| iidx-rank | hub, 중계 | 옛 앱의 libsql 파일을 hub 에 옮겨 따로 쓴다. 옛 앱의 폴더는 `--old off` 여도 필요하다 |
| luck | hub, 중계 | 옛 앱의 libsql 파일을 hub 에 옮겨 따로 쓴다 |
| keyboard-studio, portfolio, scan-cropper | 없음 | 없음 |

gumyo, mail, portfolio, rbms, rirekisyo 는 옛 앱이 없다. `old` 는 hub 가 직접 그리는 `/admin` 과 `/manage` 의 주소다.

## 로그인

역할은 `admin`, `editor`(편집자), `operator`(운영자), `staff`(편집자와 운영자를 함께 가진 사용자), `user`, `guest`(비로그인)다. `editor`, `operator`, `staff` 는 hub 의 사용자에만 있어 iidx-rank, 옛 trip, 옛 trender 에서는 쓰지 못한다. 새 trip 에서는 프로필이 없는 처음 온 사람이다. 역할마다 만든 파일은 Playwright 의 `storageState` 라 아래 도구가 그대로 읽는다.

- hub 사이트의 로그인 버튼을 누르면 계정을 고르는 화면이 나온다. GitHub 는 다섯 계정과 처음 온 사람, 정지된 사용자를, Google 은 관리자와 처음 온 사람을 고를 수 있다. 버튼을 누르지 않고 로그인하려면 `<hub 주소>/__sign-in-as/admin?to=<돌아갈 주소>` 를 연다.
- 로그인 버튼은 10초에 세 번까지만 된다. 두 앱을 합쳐 세고, 넘으면 hub 가 429 로 막는다. 반복하는 시험은 역할 파일이나 `__sign-in-as` 를 쓴다.
- rbms 의 `admin` 과 `user` 는 hub 로 로그인했고 게임 계정이 있다. `editor` 는 게임 계정이 없고, `operator` 는 게임 비밀번호로 로그인한 사람이다. `staff` 는 없다. `__sign-in-as` 는 hub 에만 로그인하므로 rbms 는 역할 파일로 연다. 시험 자료의 게임 계정은 [사이트 문서](../../memory/sites/rbms.md)에 있다.
- resume 에는 로그인 버튼이 없다. `__sign-in-as` 나 역할 파일을 쓴다.
- 옛 trender 는 hub 로그인을 쓰지 않고 자기 세션을 쓴다. 역할 파일로 열거나 로그인 창의 이름 칸에 `관리자` 또는 `일반 사용자` 를 넣는다. 다른 이름을 넣으면 빈 계정이 새로 생긴다. `__sign-in-as` 는 듣지 않는다.
- 옛 trip 에 가입하면 인증 메일이 `mail` 주소에 쌓인다. 그 화면의 링크를 열면 인증된다. 메일 다시 받기도 여기서 확인한다.
- iidx-rank 와 옛 trip 은 로그인 화면에 시험 계정을 넣는다. 이메일, 사용자 이름, 비밀번호는 [accounts.ts](./accounts.ts) 에 있다. 옛 앱의 GitHub 와 네이버 버튼은 모양만 나온다. 새 iidx-rank 는 GitHub 와 Google 의 대역으로도 들어온다. 관리자를 고르면 `admin` 이고, 나머지는 계정이 없어 `/connect` 가 먼저 나온다. 비밀번호로 들어오면 관리자가 아니다.
- 한 사이트의 `old`, `new`, `hub` 는 hub 의 세션 쿠키를 함께 쓴다. iidx-rank, 옛 trip, 옛 trender 는 앱마다 따로 로그인된다.
- 로그아웃은 `guest` 로 열어 로그인 화면으로 들어간 뒤에 시험한다. 역할 파일로 열어 로그아웃하면 그 역할의 세션이 지워져 `openSession` 과 `compare.ts` 가 오류로 끝난다. `stop` 하고 다시 `start` 하면 돌아온다.

## 화면 비교

```sh
bun --no-env-file docs/utils/local-hub/compare.ts --slot 3 --as admin / /article/6 /log
```

두 앱을 1440 과 390 폭, 밝고 어두운 테마로 찍는다. 왼쪽부터 옛 앱, 새 앱, 차이를 놓은 그림과 표(`report.md`, `report.json`)를 만들고 표와 폴더를 출력한다. 표에는 응답 코드, 이동한 주소, 픽셀 차이, 높이, 콘솔 오류, 실패한 요청, 막은 외부 요청, 가로로 넘친 폭이 있다. 요청한 주소에 그대로 머물렀으면 이동한 주소는 `-` 다. 두 앱의 값이 다르면 `옛 값 -> 새 값` 으로 적는다.

| 선택 | 내용 |
| --- | --- |
| `--as` | 역할. 기본값은 `guest` |
| `--width`, `--theme` | `1440,390` 과 `light,dark` 에서 고른다 |
| `--locale` | 브라우저 언어. 기본값은 `ko-KR` |
| `--viewport` | 전체가 아니라 첫 화면만 찍는다 |
| `--before` | 주소를 연 뒤 찍기 전에 두 앱에서 실행할 파일. [아래](#동작-비교) |
| `--name` | 결과 폴더의 이름. 같은 이름이면 덮어쓴다 |

- 문서가 아니라 화면 안쪽의 큰 영역이 스크롤되면 화면을 그 길이만큼 늘려 끝까지 찍는다. 높이도 안쪽을 합친 값이다.
- 스크롤할 때 나타나는 요소가 모두 보이도록 끝까지 내렸다가 올라와서 찍는다. 움직이는 화면은 연달아 찍은 두 장이 같아질 때까지 여섯 번까지 다시 찍는다.
- 두 앱의 주소가 다르면 `/옛-주소::/새-주소` 로 적는다.
- 한쪽 문서가 더 길면 남는 부분은 모두 차이로 센다. 높이부터 맞춘 뒤 픽셀 차이를 본다.
- 개발 서버의 표시와 조회 도구 버튼은 그림에서 뺀다. Vercel 통계 요청은 세지 않는다.

## 동작 비교

스크립트는 레포에 넣지 않을 폴더에 둔다. 탭을 누르거나 파일을 올린 뒤의 화면은 `--before` 로 비교한다. 파일은 함수 하나를 `export default` 한다. 받는 값은 `openSession` 이 돌려주는 것과 같고, 두 앱의 버튼이 다르면 `app` 으로 나눈다.

```ts
import type { Session } from '<작업 폴더>/docs/utils/local-hub/browser'

export default async ({ page }: Session) => {
    await page.getByText('PCB', { exact: true }).first().click()
}
```

```sh
bun --no-env-file docs/utils/local-hub/compare.ts --slot 3 --name pcb --before <파일> /
```

- 폭과 테마마다 한 번씩 실행한다. 자료를 바꾸는 파일은 `--width 1440 --theme light` 로 한 번만 돌리고, 다시 할 때는 `stop` 하고 `start` 한다.
- 실행한 뒤에도 끝까지 스크롤한다. 열어 둔 메뉴나 창이 닫히면 `--viewport` 를 함께 준다.

iidx-rank 의 `/import` 는 확장 프로그램이 보내는 기록을 기다리다 3초 뒤에 안내로 바뀐다. 그대로 찍으면 때에 따라 그림이 달라지므로 확장 프로그램 대신 기록을 보낸 뒤에 찍는다. `--as user --width 1440 --theme light` 로 연다.

```ts
import type { Session } from '<작업 폴더>/docs/utils/local-hub/browser'
import payload from '<작업 폴더>/docs/utils/local-hub/seeds/iidx-rank-import.json'

export default async ({ page }: Session) => {
    const message = { channel: 'iidx-rank-import', type: 'payload', handoffId: 'local-1', payload }
    await page.evaluate((data) => window.postMessage(data, location.origin), message)
    await page.getByRole('table').waitFor()
}
```

그림이 필요 없거나 여러 단계를 거치는 확인은 `openSession` 으로 쓴다.

```ts
import { openSession } from '<작업 폴더>/docs/utils/local-hub/browser'

for (const app of ['old', 'new'] as const) {
    const session = await openSession({ slot: 3, app, role: 'user', width: 390, theme: 'dark' })
    await session.page.goto('/article/1')
    await session.page.getByRole('textbox').first().fill('비교용 댓글')
    console.log(app, session.takeProblems())
    await session.close()
}
```

`takeProblems()` 는 그때까지 모인 콘솔 오류, 실패한 요청, 막은 외부 요청을 돌려주고 비운다. 화면은 꼭 이 브라우저로 연다. 이 컴퓨터 밖으로 나가는 요청을 막고, storage 의 원본 그림 주소를 가짜 저장소로 이어 주고, 앱의 버튼을 가리는 개발 도구 버튼을 숨긴다.

글처럼 저장한 뒤에 화면이 바뀌는 동작은 `--old start --new start` 로 확인한다. 개발 서버는 이 브라우저가 보낸 요청에 서버 캐시를 쓰지 않아서, 캐시를 비우는 코드를 빠뜨려도 드러나지 않는다.

이력서는 새 앱만 저장한 내용이 바로 나와야 한다. 옛 resume 은 조회를 60초 동안 저장하고 저장한 뒤에 비우지 않는다. 옛 앱은 60초가 지난 뒤 두 번 새로고침해서 본다.

## 시험 자료의 주소

번호는 시작할 때마다 같다. 일정, 최근 기사, 플레이 기록, 여행처럼 오늘이 필요한 자료는 시작한 날을 기준으로 넣는다.

| 사이트 | 주소 |
| --- | --- |
| blog | `/article/1`, `/article/6`(그림, 표, 코드가 있는 긴 글), `/article/38`(목차, 코드, 표, 그림이 있는 긴 글. `/edit/38`, `/preview/38` 도 같은 내용이다), `/article`(공개 글 35개, 2쪽), `/log`(14개), `/log/page/2`. 새로 쓰는 글은 39번부터다. 6번은 저장된 작업본이 비어 있어 편집과 미리보기 화면도 비어 있다 |
| calendar | `/calendar`. `user` 는 오늘 앞뒤의 일정 네 가지와 꺼 둔 그룹 하나, `admin` 은 오늘 일정이 6개라 `+3개 더보기` 가 나온다. 그룹의 색은 `user` 가 파랑과 빨강, `admin` 이 나머지 일곱 가지다. `admin` 의 `모르는 색` 그룹은 `#ff0000` 으로 저장돼 있고 대체 색인 회색으로 나오는 것이 정상이다 |
| resume | `/ko`, `/en`, `/jp`. A4 로 인쇄하면 3쪽이다. 편집은 `admin` |
| storage | `/storage`. `user` 의 `Photos/photo.png`(미리보기와 원본), `보고서 1.pdf`, 문서 폴더 |
| trender | `/`(최근 7일의 키워드 순위), `/article`(한국어 기사 33개), `/article/57`(코드, 표, 목록, 인용, 그림이 있는 긴 기사), `/report/6`(같은 구성에 인용 번호가 여러 개인 마크다운), `/article/1`, `/report/1` |
| luck | `/episode/1240`(결과 있음), `/episode/3`(결과 없음) |
| rbms | `/players/local_user`, `/tables/local-table`, `/tables/insane1`, `/replays/rp_local_1`, `/ai/plays/sc_local_trace_1`. 나머지와 AI 의 모델은 [사이트 문서](../../memory/sites/rbms.md)에 있다 |
| iidx-rank | `/board/00000000-0000-4000-8002-000000000003`(`user` 의 글, 댓글 34개), `/board/00000000-0000-4000-8002-000000000030`(`user` 가 차단한 사람의 글), `/u/local_user`(가져온 기록 있음), `/u/local_admin` |
| iidx-rank, 가져오기 | `/settings` 에서 [seeds/iidx-rank-import.json](./seeds/iidx-rank-import.json) 을 올린다. 8곡이 바뀌고 2곡은 일치하지 않는다. `/import` 로 보내는 방법은 [동작 비교](#동작-비교)에 있다 |
| trip | `/s/local-public`, `/s/local-current`(이번 주 여행), `/u/local_user`, `/admin/reports`(신고 3건, `admin`) |
| trip, 여행 편집 | `/trips/00000000-0000-4000-8010-00000000000<n>`. 1은 `user` 의 끝난 공개 여행, 2는 다음 달인 `admin` 의 여행이고 `user` 가 편집자, 3은 진행 중인 `user` 의 비공개 여행(즐겨찾기, 완료 표시, 메모 있음) |
| trip, 게시판 | `/boards/free/00000000-0000-4000-8020-000000000001`, `/boards/qna/00000000-0000-4000-8021-000000000001`(답변 5개) |

## 새 앱이 받는 환경변수

이름은 [환경변수 문서](../../memory/environment.md)를 따른다. 이름을 바꾸거나 더하면 [sites.ts](./sites.ts) 도 고친다.

- 모든 사이트: `NEXT_PUBLIC_HUB_API_URL`, `HUB_API_URL`, `NEXT_PUBLIC_HUB_UPLOAD_URL`, `IMAGE_DEV_ORIGIN`, `<접두사>SITE_URL`
- luck 은 `LUCK_ALLOWED_ORIGIN`, trip 은 `TRIP_R2_PUBLIC_BASE_URL` 하나다.

## 주의할 점

- 다른 slot 의 프로세스를 `kill` 하지 않는다. Next 의 오류 문구가 권해도 `stop` 만 쓴다.
- 한 폴더의 앱은 한 slot 에서만 띄운다. 이미 떠 있는 옛 앱은 `--old off` 로 뺀다.
- 앱의 서버도 이 컴퓨터 밖으로 요청하지 못한다. [outbound-guard.cjs](./outbound-guard.cjs) 가 Google 글꼴만 통과시키고 나머지는 가짜 외부 서버로 보낸다. 가짜 서버가 모르는 요청은 599 로 답하고, 가짜 서버가 없는 사이트에서는 요청이 오류로 끝난다.
- iidx-rank, luck, trip 의 자료는 앱마다 따로라 한쪽에 쓴 글이 다른 쪽에 보이지 않는다. trender 도 옛 앱의 북마크와 읽음은 옛 앱에만 남는다. 나머지 hub 사이트는 두 앱에 함께 보인다.
- hub 는 모든 네트워크 주소에서 듣고 시험용 관리자 세션 값이 이 레포에 있다. 믿을 수 있는 네트워크에서만 띄운다.
- 개발 서버는 화면을 여는 만큼 메모리가 늘어 앱 하나가 수 GB 를 쓰고, 그러다 도중에 끝날 수 있다. 비교를 반복할 때는 `--old start` 를 쓰고, 쓰지 않을 때는 `stop` 한다.
- 도중에 끝난 프로세스가 있으면 `status` 의 `phase` 가 `broken` 이 되고 `ended` 에 이름과 이유가 나온다. `compare.ts` 와 `openSession` 도 같은 이유로 멈춘다. 그 이름의 기록을 보고 `stop` 한 뒤 다시 `start` 한다.
- calendar 의 AI 대화는 `모델 목록 갱신` 을 먼저 눌러야 모델이 나온다. trip 의 AI 도우미는 OpenAI 키를 넣어 둔 `user` 로 연다. 새 trip 에는 [ai-provider.ts](./ai-provider.ts), rbms 에는 [rbms-ai-provider.ts](./rbms-ai-provider.ts) 가 답한다. `admin` 은 키가 없어 여행 화면을 열 때마다 `/api/ai/models` 가 403 이고 이것이 정상이다.
- 옛 luck 은 1분에 60번까지만 답한다. 도구가 요청마다 다른 방문자로 바꿔 막히지 않는다. 제한을 시험할 때는 `x-forwarded-for` 머리글에 같은 값을 넣어 보낸다.
- hub 의 메일 서버(IMAP, SMTP)와 MongoDB 는 연결하지 않았다. AI 답변은 정해진 문장이다. 올린 파일은 메모리에만 있다.
- trip 의 `/trips` 는 지구본이 움직여 같은 앱끼리 비교해도 픽셀이 조금 다르다.
- 새 badge 의 그림 주소는 `/api/image?width=250&height=50&icon=ts` 다. 아이콘 주소는 `https://hono.dev/favicon.ico` 와 `https://example.com/` 의 `icon.svg`, `http.svg`, `no-xmlns.svg`, `no-viewbox.svg`, `png-inside.ico` 만 그림을 준다. 옛 앱과의 비교는 [badge-compare](../badge-compare/README.md) 로 한다. 내장하지 않은 글꼴은 가짜 외부 서버에 없어서 hub 가 Inter 로 그린다. `HUB_DIR` 의 hub 가 배지를 고치기 전 것이면 `BADGE_HUB_DIR` 에 고친 hub 의 폴더를 준다.
- `*.localhost` 를 이 컴퓨터로 해석하지 않는 운영체제에서는 옛 blog 와 resume 의 서버가 hub 를 찾지 못한다. macOS 27 에서 확인했다.

## 옛 앱이 원래 내는 오류

도구의 고장이 아니다. 새 앱에서는 고쳐서 나오지 않아야 한다.

| 사이트 | 나오는 곳 | 오류 |
| --- | --- | --- |
| badge | `/api/image` 에 내장하지 않은 글꼴 가운데 Google 이 woff2 로 주는 것을 적을 때 | 500. woff2 를 읽지 못한다. JetBrains Mono 와 Roboto 는 200 이다 |
| calendar | AI 창을 열 때 | 500 두 번. 2년치 일정을 묻는데 hub 는 366일까지만 받는다. 옮길 때 기간을 확인한다 |
| iidx-rank | 로그인한 `/`, `/settings` | 운영 빌드에서 React 오류 #418. 서버와 브라우저가 그린 내용이 다르다 |
| resume | 저장한 뒤 새로고침할 때 | 개발 서버에서 hydration 오류. 서버는 60초 동안 옛 내용을 그린다 |
| trip | 첫 화면, 게시판, `/s/local-current`, `/settings/profile` | 404 GET `/u/local.other`, `/u/local.blocked`. 점이 든 사용자 이름의 프로필을 열지 못한다 |
| trip | `/boards/qna/00000000-0000-4000-8021-000000000001` | 운영 빌드에서 React 오류 #418 |
| trip | `/settings/profile` | 개발 서버에서 `value` 와 `defaultValue` 를 함께 준 입력창의 경고 |
| trip | 가입한 직후의 `/verify-email` | 인증하기 전인데 인증되었다고 나온다 |
