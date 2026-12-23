# storage 시각 QA 하네스 (2026-12-14 작성, 2026-12-15 재디자인 뒤 · 리뷰 수정 뒤 갱신)

Sharpening 재디자인 전후의 storage 화면을 모의 API + Next 개발 서버 + Playwright(헤드리스 Chromium)로 실제로 그려 찍고 재는 도구 모음이다. 구조와 측정 방식은 mail 저장소의 `docs/utils/sharpening-visual-qa` 를 따랐고, 화면 · API 는 storage 코드를 읽고 새로 썼다. 2026-12-15 에 재디자인(5b2a4ff) 뒤 DOM 에 맞춰 선택자 · 화면 목록 · 측정 기대값을 바꿨고, 같은 날 리뷰 수정 36건(묶음 G1 ~ G4, `review/fix-G*.json`) 뒤 한 번 더 바꿨다(아래 "리뷰 수정 뒤 바뀐 기대값").

- 2026-12-23 에 앱을 모노레포 `gumyo.net` 의 `apps/storage` 로 옮겼다. 이 문서의 "저장소"는 이 앱 폴더를 뜻한다. 옮긴 뒤에 이 도구를 다시 돌린 기록은 없다.
- 저장소의 `docs/utils/sharpening-visual-qa` 는 작업 폴더에서 옮긴 보관본이다(2026-12-15, 리뷰 수정 뒤 상태). 저장소 안에서 실행하지 않고 모노레포 밖 폴더로 복사해 쓴다. `mock-api.ts` 는 저장소 `tsconfig.json` 이 `**/*.ts` 를 타입체크 대상으로 잡아 `.txt` 를 붙여 보관했다(복사한 뒤 `mv mock-api.ts.txt mock-api.ts`). 결과 파일 · 캡처 · `node_modules` · pid · 로그 · `review/` · `verify/` 의 결과 폴더는 보관하지 않았다(`verify/probe-a.mjs` · `probe-b.mjs` 만 보관). 아래에서 말하는 결과 경로는 작업 폴더 기준이다.
- 이 폴더는 저장소 밖 작업 폴더다. storage 저장소 안에는 아무것도 쓰지 않는다. `next dev` 가 스스로 만드는 `.next/` · `next-env.d.ts` · `AGENTS.md` 는 예외로 그대로 둔다(커밋 대상 아님).
- 재디자인 전 기준선: `shots-before/`(81장), `before.json` · `before-lines.txt` · `before-summary.txt`, 굵은 포인터 `shots-before-coarse/`(41장) · `before-coarse*`. 옛 선택자로 찍었으므로 지금 `screens.mjs` 로는 다시 만들 수 없다.
- 재디자인 뒤(리뷰 전) 결과: `shots-after/` · `after*`, `shots-after-coarse/` · `after-coarse*`, `shots-after-wide/` · `after-wide*`, 픽셀 겹선 `after-linescan.json` · `after-linescan-coarse-wide.json`, 기능 점검 `checks-features.json` · `checks-features-lines.txt`. 도구를 만들며 찍은 시험 결과는 `trial/` · `shots-smoke*/` 에 있다(기준선 아님).
- 리뷰 수정 뒤 결과(현재 기준선): `shots-after2/` · `after2*`, `shots-after2-coarse/` · `after2-coarse*`, `shots-after2-wide/` · `after2-wide*`, `after2-linescan.json` · `after2-linescan-coarse-wide.json`, 기능 점검 `checks-features2*`(1280 · 380) · `checks-features2-mid*`(768 · 1024), 확인 스크립트 결과 `verify/final/`(probe-a · probe-b · dblclick). 묶음별 확인 결과는 `verify/G1` ~ `verify/G4`, 리뷰 원문과 분류는 `review/`.

## 전제와 안전 규칙

- 포트: 개발 서버 `3977`, 모의 API `3978`. 둘 다 `localhost` 에만 붙는다.
- 개발 서버의 API 주소는 명령 줄 환경 변수(`NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_UPLOAD_SERVER_URL`)로만 준다. `.env` 계열 파일은 읽지도 쓰지도 않는다.
- 브라우저 컨텍스트(`lib.mjs` 의 `openContext`)는 `localhost` 밖 요청을 전부 끊고(`blockedbyclient`) `context.qa.blocked` 에 기록한다. 새 스크립트도 반드시 `openContext` 를 쓴다.
- 서비스 워커는 막는다(`serviceWorkers: 'block'`). Next 개발 표시(`nextjs-portal`, "Cache disabled" 배지 포함)는 CSS 로 숨긴다.
- Playwright `1.65.2`, 캐시된 Chromium(`~/Library/Caches/ms-playwright`). 사용자의 Chrome 은 쓰지 않는다.
- 끝내기는 `stop-servers.sh` 로만 한다. pid 파일에 적힌 자기 프로세스와 그 자손만 끝낸다. 다른 세션이 띄운 서버면 끝내지 않는다.

## 준비 · 서버

```bash
cp -R <gumyo.net>/apps/storage/docs/utils/sharpening-visual-qa <작업 폴더>/storage-qa
cd <작업 폴더>/storage-qa
mv mock-api.ts.txt mock-api.ts
export STORAGE_REPO=<gumyo.net>/apps/storage
PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 bun install   # Chromium 이 캐시에 없으면 변수 없이 설치
sh start-servers.sh      # 모의 API + 개발 서버. 이미 떠 있으면 건너뛴다. mock.pid / dev.pid, mock.log / dev.log
sh restart-mock.sh       # 모의 API 만 다시 띄운다(메모리 상태 초기화)
sh stop-servers.sh       # 두 pid 와 그 자손만 끝낸다. 인자 mock | dev 로 하나만
```

- 실제 실행 명령(시작 스크립트 안): 모의 API `MOCK_PORT=3978 nohup bun mock-api.ts`, 개발 서버 `cd <STORAGE_REPO> && NEXT_PUBLIC_API_BASE_URL=http://localhost:3978 NEXT_PUBLIC_UPLOAD_SERVER_URL=http://localhost:3978 NEXT_TELEMETRY_DISABLED=1 nohup node_modules/.bin/next dev --turbopack -p 3977 -H localhost`. `STORAGE_REPO` 에는 앱 폴더의 절대 경로를 준다. 스크립트의 기본값은 옛 레포의 경로라서, 주지 않으면 개발 서버가 뜨지 않는다. 모노레포 루트에서 `bun install` 을 먼저 한다.
- `next dev` 와 `next build` 를 같은 저장소에서 동시에 돌리지 않는다(`.next` 를 같이 쓴다).
- 준비 확인: `curl -s http://localhost:3978/__mock/health`, `grep 'Ready in' dev.log`, `curl -s -o /dev/null -w '%{http_code}\n' -H 'Cookie: mock_session=user' http://localhost:3977/storage` → `200`. 포트 점유: `lsof -iTCP:3977 -iTCP:3978 -sTCP:LISTEN -P -n`.
- 쿠키 없이 `/storage` 도 HTTP 는 `200` 이다(`redirect('/login')` 이 Suspense 안에서 일어남). 화면 `storage-anon` 이 최종 경로를 단언한다.
- CSP: `proxy.ts` 가 강제 CSP 를 붙인다. `connect-src` 에 위 두 주소가 들어가 `3978` 호출은 통과하고, `img-src` 에는 `http://localhost:3978` 이 없다(아래 `mock_url`).

## 모의 API (`mock-api.ts`, 포트 3978)

봉투는 앱과 같다: `{ success: true, data }` / `{ success: true, data, pagination }` / `{ success: false, error: { code, message } }`. 업로드 서버(`POST /upload`)만 `{ success, error?: string }` 이다.

- 브라우저가 직접 부르는 것: `GET /api/auth/get-session` 등 better-auth, `POST /api/drive/assets/prepare`, `GET /api/drive/assets/:id`, 다운로드, `POST /upload`(쿠키 없음). 나머지 `/api/drive/*` 는 Next 서버(서버 액션 · SSR)가 브라우저 쿠키를 `Cookie` 헤더로 전달해 부른다(`shared/api/fetch.ts`). 그래서 아래 쿠키 스위치가 서버 경유 호출에도 통한다.
- CORS 는 출처 `http://localhost:3977` 만 허용한다(`MOCK_APP_ORIGINS=a,b` 로 바꿈).

| 메서드 · 경로 | 동작 | 조회 이름(스위치용) |
| --- | --- | --- |
| `GET /api/auth/get-session` | `mock_session=user` 또는 `expired` 면 `{ session, user }`, 아니면 `null` | `session` |
| `POST /api/auth/sign-out` · `/sign-in/social` · `/update-user` | 로그아웃 · 로그인 쿠키 · 이름 변경 | `auth` |
| `GET /api/drive/folders[?parentId=]` | 부모별 하위 폴더 | `folders` |
| `POST /api/drive/folders` · `PATCH|DELETE /api/drive/folders/:id` | 생성(같은 이름 409) · 이름 변경 · 이동(순환 400) · 삭제 | `folder-write` |
| `GET /api/drive/folders/:id` | 상세 + `breadcrumb` | `folder` |
| `GET /api/drive/assets?folderId=&page=&limit=&sort=&order=&mimeType=` | 목록(`sort` = `created` · `name` · `size`, `mimeType` 앞부분 일치) | `assets` |
| `GET /api/drive/assets/:id` | 상세 | `asset` |
| `PATCH|DELETE /api/drive/assets/:id` | 수정 · 이동 · 삭제 | `asset-write` |
| `POST /api/drive/assets/prepare` · `POST /upload` | 업로드 준비 · 업로드 | `prepare` · `upload` |
| `GET /api/drive/assets/:id/download` · `GET /api/drive/quota` · `GET /files/...` | 다운로드 · 용량 · 파일 바이트 | `download` · `quota` · `file` |

쿠키 스위치:

| 쿠키 | 값 | 동작 |
| --- | --- | --- |
| `mock_session` | `user` \| `expired` | 로그인 / 세션은 통과하고 드라이브 API 401. 없으면 비로그인 |
| `mock_delay` · `mock_delay_on` | `<ms>` · 조회 이름들 | 응답 지연(세션 제외, `mock_delay_on` 으로 고름) |
| `mock_fail` | 조회 이름들 | 해당 조회를 500 `MOCK_FAIL` 로 |
| `mock_empty` | `folders`, `assets` | 빈 목록 |
| `mock_quota` | `0`~`100` | 사용률 고정 |
| `mock_url` | `stream` \| `http` | 상세 `url` 형태(`http` 는 CSP 에 막힘) |
| `mock_scope` | 문자열 | 상태 격리 키. `openContext` 가 컨텍스트마다 새 UUID 를 넣는다 |

업로드 파일 이름 키워드: `dup` → `prepare` 409, `fail` → `/upload` 500, `slow` → 초당 1 MiB 로 천천히 받음.
보조: `GET /__mock/health`, `GET|DELETE /__mock/requests`, `POST /__mock/reset[?scope=]`, `GET /__mock/state?scope=`.
시드: 사용자 "QA 사용자"(아바타 "Q"), 폴더 10개(루트 6, 3단 중첩 프로젝트 → 2026 리디자인 → 시안 v3 (최종)), 에셋 49건(루트 30건, 20건 단위 2쪽). 시각은 모의 API 시작 시각 기준 상대값이다.

## 명령

모두 이 폴더에서 실행한다.

| 명령 | 내용 |
| --- | --- |
| `node matrix.mjs [--screens a,b] [--widths 380,768,1024,1280,1920] [--themes dark,light] [--out matrix] [--shots shots] [--concurrency 3] [--coarse]` | 화면 x 폭 x 테마 캡처와 측정. `<out>.json`(결과 + 원측정값), `<out>-lines.txt`(PASS / FAIL / INFO), `<out>-summary.txt`(FAIL 유형별 묶음), `<shots>/<화면>-<폭>-<테마>.png`. 기본 폭은 5개, `2560` · `3840` 도 받는다(뷰포트 2560x1440 · 3840x2160) |
| `node shot.mjs <화면\|/경로> <폭> <dark\|light> [이름] [--full] [--coarse] [--no-prepare] [--measure] [--session user\|expired\|-] [--cookie k=v]... [--storage k=v]... [--wait css] [--click css] [--scale 2] [--out 폴더]` | 한 장 + 최종 URL · 콘솔 오류 · 끊긴 요청(`--measure` 면 측정값) |
| `uv run --quiet linescan.py 'shots-after/*.png' 'x/none.png'` | 픽셀에서 테두리 색 2px 이상 겹선 탐지. 인자가 하나면 부드러운 선까지 다 출력 |
| `uv run --quiet crop.py <입력> <출력> x y w h` | 부분 잘라 보기 |
| `node probe-dblclick.mjs [폭...]` | 카드 더블클릭(Playwright 더블클릭 / 사람 간격 120ms)으로 폴더 · 미리보기가 열리는지 폭별로 확인 |
| `node checks-features.mjs [--widths 1280,380] [--only 정규식] [--concurrency 2] [--out checks-features] [--shots shots-checks]` | 기능 동작 점검(`feature-inventory.md` 의 F-ID 기준). 쓰기 결과는 모의 API 요청 기록으로 확인. `<out>.json` · `<out>-lines.txt`, 실패 캡처는 `shots-checks/` |
| `node verify/probe-a.mjs` · `node verify/probe-b.mjs` | 리뷰 수정 확인 값 묶음. a: 1280 서브 바 셀 · 용량 윗선 · 폴더 격자 오른쪽 끝 · 이름 변경 첫 포커스 · 트리 Sheet 리사이즈 · 380 브레드크럼 스크롤. b: 트리 파일 선택 표시 · 미리보기 닫힘 깜빡임 · 폴더 생성 취소 · 쪽 이동 중 표시 · 마이페이지 568x320 · 빈 이름 저장 비활성 |
| `node probe-radius.mjs <화면> <폭> <테마>` | 반경 · 그림자 · 굵기 500 초과 요소를 모두 나열(측정 분류를 눈으로 검증할 때) |
| `node p0-check.mjs` | P0 단계 확인(테마 우선순위, 창 VirtualScroll · GoToTop, 토스트 3종) |

한 벌 돌리기(matrix 약 8분 + 기능 점검 약 6분):

```bash
node matrix.mjs --widths 380,768,1024,1280,1920 --themes dark,light --out after2 --shots shots-after2 --concurrency 4
node matrix.mjs --widths 380,768 --themes dark,light --coarse --out after2-coarse --shots shots-after2-coarse --concurrency 4
node matrix.mjs --screens landing,login,storage-root,storage-detail,mypage --widths 2560,3840 --themes dark --out after2-wide --shots shots-after2-wide
uv run --quiet linescan.py 'shots-after2/*.png' 'x/none.png' > after2-linescan.json
uv run --quiet linescan.py 'shots-after2-coarse/*.png' 'shots-after2-wide/*.png' > after2-linescan-coarse-wide.json
node checks-features.mjs --widths 1280,380 --concurrency 2 --out checks-features2
node checks-features.mjs --widths 768,1024 --concurrency 2 --out checks-features2-mid
grep -v '^PASS' after2-lines.txt | grep -v -E ' (body-font|shadow-on-floating) '
```

## matrix 단언 (재디자인 기준)

| 검사 | 기준 |
| --- | --- |
| `http` · `final-path` · `ready` · `prepare` | 기대 상태(기본 200, `not-found` 404), 기대 최종 경로(`storage-anon` → `/login`), 준비 조건, 조작 성공 |
| `state:*` | 화면별 상태 단언(`screens.mjs` 의 `assert`). 아래 화면 표 참고 |
| `console-errors` | 콘솔 error + pageerror 0. 화면이 일부러 내는 상태(업로드 409 · 500, `mock_fail` 500, 404)는 제외. `warning` 은 INFO. Next 개발 서버의 `Failed to execute 'measure' on 'Performance': ... negative time stamp`(서버 컴포넌트 성능 트랙, 개발 모드 전용)도 무시한다(`IGNORED_CONSOLE`) |
| `doc-overflow-x` | `documentElement.scrollWidth - clientWidth <= 0` |
| `panel-overflow-x` | header · main · main 안 aside · nav · `section[aria-label]` 의 `scrollWidth - clientWidth <= 1`, 오른쪽 끝이 뷰포트 안. `overflow-x: auto/scroll` 인 가로 스크롤러(브레드크럼)는 INFO `scroll-x-containers` |
| `theme-applied` | `html[data-theme]` 와 class 가 요청한 테마 |
| `header-height` | `header[data-sticky-chrome=header]` 높이 40px(767 이하) / 44px |
| `vline-x256` | 768 이상, 헤더가 있는 화면: 브랜드 셀 오른쪽 끝 = 256px + `border-e` 1px, `/storage` 는 트리 `aside` 오른쪽 끝도 256px + 1px(layout-spec 0-5 · 11-4) |
| `workbench-no-doc-scroll` | `/storage` 문서 세로 스크롤 0(D-4 뷰포트 고정) |
| `hline-y84` | `/storage` 헤더 바로 아래 `.h-sub-bar`(서브 바 · 트리 머리 · 상세 레일 머리)의 아래 끝이 모두 헤더 + 40px(md 이상 84, 미만 80)이고 `border-b` 1px. 기대 개수 = 서브 바 1 + 트리 머리(768 이상) + 레일 머리(열렸을 때) |
| `rail-line` | 상세 레일이 열리면 왼쪽 끝 = 뷰포트 - 320px, 폭 320px, `border-s` 1px |
| `scroll-viewports` | `/storage` 의 `VirtualScroll` 뷰포트 높이가 부모 높이와 같음(`h-full` 이 높이를 얻는지, layout-spec 2-1) |
| `radius` | 계산 반경을 `data-slot` 으로 분류(쇼케이스 `e2e/support/radius.ts` 의 `RADIUS_TOKEN_BY_SLOT` + 패키지 소스에서 반경 토큰을 쓰는 메뉴 항목 · 닫기 등 슬롯): 컨트롤 2px 이하, 썸(`switch-thumb` · `virtual-scroll-thumb-*`) 1px 이하, 바 셀(`data-size` `bar*`, `data-variant=flush`) 0, 원시 `button` · `input` · 체크박스류 · 토스트 2px 이하, 그 밖의 구조 0. 오버레이 안도 같은 기준 |
| `weight>600` | 글자를 가진 요소의 굵기 600 초과 0 |
| `shadow-elevation` | 높이 그림자(오프셋 또는 흐림이 있는 것)는 떠 있는 표면(`dialog` · `alert-dialog` · `sheet` · `drawer` · `popover` · `hover-card` · `dropdown-menu` · `context-menu` · `menubar` · `select` · `navigation-menu` 의 content, `tooltip-content`)과 `GoToTop` 에만. 토스트는 허용 밖(RULES 4). 허용된 것은 INFO `shadow-on-floating` |
| `ring-1px` | 선 그림자(오프셋 · 흐림 0, spread 만 있는 ring)는 1px 이하. 목록은 INFO `ring-lines` |
| `double-border` | 같은 층에서 이웃 두 요소의 테두리(또는 1px 선 요소)가 맞닿아 2px 이 되는 곳 0. 오버레이 안도 잰다. 두 선 중 하나만 "끝까지 내리지 않은 세로(가로) 스크롤 영역" 안에 있으면 스크롤 위치에 따른 우연한 맞닿음이라 INFO `scroll-coincident-borders` 로 따로 적는다(스크롤을 끝까지 내린 상태의 맞닿음, 예: `storage-list-end` 는 계속 FAIL) |
| `touch-target>=44` · `touch-centers>=44`(`--coarse`) | 28px 이하 버튼의 중심 히트 + 가로 · 세로 히트 런 44px 이상, 작은 버튼끼리 중심 거리 44px 이상(RULES 108 ~ 112). 뷰포트 안 버튼만 |
| `api-only-localhost` | `/api/` 요청이 외부 호스트로 나가지 않음 |
| INFO | `scroll-coincident-borders`, `unnamed-controls`, `row-control-heights`, `inner-overflow-hidden`, `bright-surface-in-dark` / `dark-surface-in-light`(반전 primary 버튼 · 진행 막대가 잡힘), `short-text-truncated`, `body-font`, `blocked-external`, `console-warnings`, `header-present` |

캡처 전 처리(`openScreen`): 조작 뒤 포인터를 헤더 가운데 위쪽 끝(빈 칸)으로 옮겨 1.5초 기다리고(`VirtualScroll` 막대가 hover · 스크롤 뒤 `hideDelayMs` 1.2초 보임), 창을 맨 위로 되돌린 뒤, 보이는 `VirtualScroll` 트랙이 없어질 때까지 최대 3초 기다린다. 왼쪽 아래 구석은 재디자인 뒤 트리 `aside` 위라 쓰지 않는다.

## 화면 목록 (`screens.mjs`, 32개)

앱 기준(리뷰 수정 뒤): `useIsMobile` = `(max-width: 767px)`(767 이하 한 번 탭으로 폴더 열기, 한 번 탭으로 파일 상세). 768 이상에서 카드 · 행을 한 번 클릭하면 선택은 즉시, 상세는 `DOUBLE_CLICK_GAP_MS`(250ms) 뒤에 열리고, 그 사이 두 번째 클릭이 오면 상세 없이 폴더 이동 · 미리보기만 한다(R-1). 간격 안에 선택이 바뀌거나(Esc · Ctrl+A · 다른 항목) 삭제 · 이름 변경 · 미리보기가 열리면 늦은 상세는 열리지 않는다. 트리 = 768 이상 `aside`(256px) / 미만 왼쪽 Sheet(서브 바 첫 셀 "폴더 목록 열기"), 상세 = 1024 이상 오른쪽 레일(320px) / 미만 오른쪽 Sheet(모달), 내용 열 672px 미만이고 선택이 있으면 선택 셀이 보기 셀을 대신한다(`@2xl/content`).

| 이름 | 경로 · 상태 | 도달 조작 | 폭 | 상태 단언 |
| --- | --- | --- | --- | --- |
| `landing` | `/`, 비로그인 | 끝까지 한 번 스크롤 후 맨 위로 | 전부 | |
| `landing-auth` | `/`, 로그인 | 헤더 아바타 대기 | 전부 | |
| `login` | `/login` | 없음 | 전부 | |
| `locale-menu` | `/`, 비로그인 | 헤더 "언어" 셀 → 로케일 메뉴 | 전부 | `menu-open` |
| `storage-root` | `/storage` 루트 격자 | 없음 | 전부 | |
| `storage-list` | 목록 보기 | "목록 보기"(ToggleGroup 라디오) | 전부 | |
| `storage-folder` | 프로젝트 → 2026 리디자인 | 767 이하 카드 탭, 768 이상 카드 더블클릭 | 전부 | `current-crumb-visible`(브레드크럼이 끝으로 스크롤돼 현재 크럼이 50% 이상 보임) |
| `storage-dblclick-folder` | 카드 더블클릭으로 폴더 열기 | "프로젝트" 카드를 사람처럼 두 번 클릭(120ms) | 768 이상 | `card-dblclick-opens-folder`(현재 크럼 = 프로젝트, 열린 대화상자 0, 상세 레일 없음) |
| `storage-empty` | 빈 폴더 | 위 열기 조작 | 전부 | `current-crumb-visible` |
| `storage-detail` | 이미지 상세 | `hero-banner.png` 카드 클릭(768 이상은 250ms 뒤 상세) | 전부(1024 미만 Sheet 는 뷰포트만) | `detail-form`(레일 / Sheet) |
| `storage-selected` | 격자 전체 선택 | Ctrl+A | 전부 | `selection-replaces-view-cells` |
| `storage-list-selected` | 목록 3행 선택 | 목록 → 문서 · hero-banner.png · invoice-2026-11.pdf 체크 | 전부 | `selection-replaces-view-cells` |
| `storage-list-end` | 목록 끝 | 목록 → 내용 스크롤 끝까지 | 전부 | `list-scrolled-to-end` |
| `storage-selection-narrow` | 선택 + 상세 레일 | 목록 → hero-banner.png 행 클릭(레일) → invoice 체크 | 1024 이상 | `selection-replaces-view-cells`(1024 는 내용 448px) |
| `storage-context` | 컨텍스트 메뉴 | 이미지 카드 우클릭 | 전부 | |
| `storage-rename` | 이름 변경 Dialog | 우클릭 → 이름 변경 | 전부 | |
| `storage-delete` | 삭제 AlertDialog | 우클릭 → 삭제 | 전부 | |
| `storage-create-folder` | 폴더 생성 Dialog | 트리 머리 "새 폴더"(768 미만은 트리 Sheet 먼저) | 전부 | |
| `storage-preview` | 이미지 미리보기 | 768 이상 카드 더블클릭, 미만 우클릭 → 미리보기 | 전부 | |
| `storage-sort-menu` | 정렬 메뉴 | 서브 바 "정렬" | 전부 | |
| `storage-filter-menu` | 필터 메뉴(이미지 선택 상태) | "필터" → 이미지 → 다시 열기 | 전부 | `filter-active` |
| `storage-uploading` | 전송 띠(업로드) + 토스트 | 파일 입력에 5개 주입, 첫 토스트 뒤 1.2초(포인터 그대로) | 전부 | `toasts-clear-of-transfer-band`, `toasts-clear-of-pagination` |
| `storage-transfer-delete` | 전송 띠(삭제 진행) | 쿠키 `mock_delay=2500` + `mock_delay_on=asset-write,folder-write`, 목록 3행 체크 → "삭제" → 확인, 약 3.2초 뒤 | 전부 | `delete-band` |
| `storage-loading` | 라우트 로딩 | 쿠키 `mock_delay=20000`, `waitUntil: 'commit'` | 전부 | |
| `storage-error` | 내용 조회 실패 | 쿠키 `mock_fail=assets` → 쿠키 지우고 768 이상은 트리 "다시 시도" | 전부 | `content-error-only` |
| `storage-tree-error` | 트리 조회 실패 | 쿠키 `mock_fail=assets` → 쿠키 지우고 내용 "다시 시도", 768 미만은 트리 Sheet 열기 | 전부 | `tree-error-only` |
| `storage-deep-jp` | jp, 브레드크럼 깊이 6 | 진입 전 모의 API 로 3단 폴더 추가 → 6단 진입 | 전부 | `sub-bar-one-line`, `current-crumb-visible` |
| `storage-tree-mobile` | 트리 Sheet | "폴더 목록 열기" → "프로젝트" 펼침 | 767 이하 | |
| `user-menu` | 사용자 메뉴 | 헤더 "계정 메뉴" | 전부 | |
| `mypage` | `/mypage` | 없음 | 전부 | |
| `not-found` | `/qa-not-found-page`(404) | 없음 | 전부 | |
| `storage-anon` | 쿠키 없이 `/storage` | 최종 경로 `/login` | 전부 | |

- 오버레이 화면(메뉴 · 대화상자 · 미리보기 · Sheet)은 뷰포트만 찍는다. 나머지는 전체 페이지(`/storage` 는 문서가 스크롤되지 않아 뷰포트와 같다).
- 화면 항목 필드: `setup(context)`(진입 전, 예: `mockApi` 로 데이터 추가), `prepare(page, context)`, `assert(page, { width })`, `locale`, `keepPointer`, `keepScroll` 등은 `screens.mjs` 머리 주석 참고.

### 선택자

모든 선택자와 조작은 `screens.mjs` 에 있다. 접근 가능한 이름(`shared/i18n/ko.ts`) → `data-slot` → 구조 순으로 찾는다.

- 이름(`NAMES`): 격자 보기 · 목록 보기(라디오), 폴더 목록 열기, 계정 메뉴, 언어, 정렬, 필터(`필터: 이미지` 처럼 상태가 붙음), 삭제. 문구(`TEXT`): 새 폴더 · 폴더 생성 · 이름 변경 · 삭제 · 미리보기 · 상세 정보 · 다시 시도 · 불러오지 못했습니다.
- 영역(`SELECTOR`, 로케일과 무관): 트리 = `main aside[aria-label]:not([aria-labelledby])`, 상세 레일 = `main aside[aria-labelledby]`, 내용 열 = `main section[aria-label]`.
- 항목은 글자로 찾는다(`markText`): `main` 안에서 자기 글자가 파일 · 폴더 이름과 같고 `aside, nav, header, [role=dialog], [role=menu], ...` 밖에 있는 첫 보이는 요소(카드 · 행 이름 `span`). 트리 노드는 `within` 을 트리 `aside` 로 준다.
- 현재 폴더 확인은 `nav [aria-current="page"]` 의 글자다(브레드크럼 마지막 항목, `BreadcrumbPage`).
- 로딩 준비 조건은 `main [aria-busy=true]`(`StorageLoading` 루트)다.

## `lib.mjs` API

- `launch()`, `openContext(browser, { width, height, theme, coarse, locale, cookies, session='user', storage, scope, ... })` — `context.qa = { scope, blocked, apiRequests, coarse }`.
- `openScreen(page, screen)`(`setup` → 이동 → 준비 대기 → `prepare` → 포인터 치우기 → 맨 위로 → 스크롤 막대 숨김 대기), `contextOptionsFor(screen, { width, theme, coarse, extraCookies })`, `gotoApp`, `waitForApp`, `anyVisibleMatch`, `settle`, `scrollToTop`, `parkPointer`, `waitScrollTracksHidden`, `shotsDir`.
- `attachConsole(page, { allowStatus })` + `consoleErrors(messages)`.
- 측정: `measure(page)`(위 표의 모든 값 + `lines`: 헤더 아래 끝 · 브랜드 · 트리 · 레일 · 바 목록), `touchTargets(page)`, `topBars(page)`, `heightOf`, `rectOf`. 기준값 상수: `RADIUS_POLICY`, `SHADOW_OWNER_SELECTOR`, `MAX_FONT_WEIGHT`, `SUB_BAR_HEIGHT`, `RAIL_WIDTH`, `CONTEXT_PANEL_WIDTH`.
- `createRecorder()`, `mockRequests(query)`, `mockApi(context, path, { method, body })`(그 컨텍스트 scope 의 로그인 사용자로 모의 API 직접 호출).

## 알아 둘 점

- 리뷰 수정(R-1) 뒤 768 이상 모든 폭에서 카드 더블클릭으로 폴더 · 미리보기가 열린다. 예전의 "768 ~ 1023 은 트리 노드 더블클릭, 1024 이상은 클릭 후 다시 찾아 더블클릭" 우회는 지웠다. 상세는 한 번 클릭 뒤 250ms 에 열리므로, 클릭 직후 상세를 닫는 조작(`checks-features.mjs` 의 `closeDetailSheet`)은 Sheet 가 뜰 때까지 최대 1.2초 기다린다. 768 ~ 1023 의 상세 Sheet 는 모달이라 열려 있으면 뒤 화면이 접근성 트리에서 빠진다(뒤 요소를 역할로 찾을 때는 `includeHidden`).
- `/storage` 내용 열 `section[aria-label]` 의 첫 자식은 이제 `h1.sr-only`(F1-11)다. 서브 바는 `section > .h-sub-bar` 로 찾는다(`firstElementChild` 를 쓰지 않는다).
- 토스트는 아래 여백이 서브 바 높이 + 16px(R-3)라 페이지 이동 바 위에 뜬다. `storage-uploading` 의 `toasts-clear-of-pagination` 이 이것을 잰다.
- 격자 선택 표시는 1px `border-signal`(R-2)이다. 칸은 사방 테두리를 1px 겹치고(`-ms-px -mt-px`), 선택 칸은 `z-1` 로 이웃 선 위에 얹힌다. 예전 안쪽 링(`ring-signal`) 때문에 생기던 2 ~ 3px 띠는 없어졌다.
- 목록 보기에서 체크박스를 누르면 포커스 이동으로 내용 스크롤이 끝까지 내려가는 경우가 있다(`storage-list-selected` · `storage-selection-narrow` 캡처가 목록 끝을 보임).
- 내용 열의 `VirtualScroll` 막대는 이미지 카드를 눌러 레일을 연 직후 계속 보일 수 있다(패키지 `virtual-scroll.tsx` 의 의존성 없는 effect 가 렌더마다 숨김 타이머를 지움). 이때 `waitScrollTracksHidden` 은 3초 뒤 포기하고 막대가 찍힌다.
- `linescan.py` 는 대화상자 · Sheet 테두리 옆의 그림자 그라데이션, 메뉴 가장자리와 격자 선이 우연히 맞닿은 곳, 스크롤 중간에 걸린 행 · 칸 경계와 페이지 이동 바 윗선, 보이는 `VirtualScroll` 썸도 겹선으로 잡는다. 원인은 `crop.py` 와 픽셀 값으로 확인한다. 리뷰 수정 뒤 남은 17장(after2)은 모두 이 종류다.
- `storage-uploading` 은 파일 입력에 직접 넣는다(끌어 놓기 경로는 재지 않음). 컨텍스트가 닫히면 업로드 XHR 이 끊겨 요청 기록에 `499` 로 남는다.
- `storage-loading` 은 서버 prefetch 가 20초 멈춘 상태를 찍는다. 그동안 개발 서버에 요청이 걸려 있다.
- 토스트는 4초 뒤 사라진다. 토스트를 찍을 화면은 `keepPointer: true` 로 포인터 대기를 건너뛴다.

## 리뷰 수정 뒤 바뀐 기대값 (2026-12-15)

도구에서 바꾼 것:

- `screens.mjs`: `openFolder` 는 768 이상에서 카드 더블클릭 하나로 연다(트리 노드 더블클릭 · 클릭 후 재탐색 우회 삭제). `storage-preview` 는 768 이상 카드 더블클릭. `storage-dblclick-folder` 는 열린 대화상자 0 · 상세 레일 없음까지 단언한다.
- `lib.mjs`: 겹선 중 스크롤 중간 위치에서 생긴 맞닿음을 `scrollCoincidentBorders`(INFO `scroll-coincident-borders`)로 분리했다. Next 개발 모드의 `Performance.measure` 음수 시각 pageerror 를 무시한다(pageerror 에도 `IGNORED_CONSOLE` 적용).
- `checks-features.mjs`: `openFolderCard` · 미리보기 · 로딩 점검이 더블클릭만 쓴다. `storage-card-select` 에 `detail-deferred-past-double-click-gap`(클릭 직후 상세가 아직 없음)을 더했다. `closeDetailSheet` 는 늦게 뜨는 Sheet 를 최대 1.2초 기다린다. 목록 행 클릭 뒤 체크 상태는 `includeHidden` 으로 읽는다(768 ~ 1023 의 모달 Sheet 가 뒤 화면을 숨김).
- `verify/probe-a.mjs`: 서브 바를 `section > .h-sub-bar` 로 찾는다.

최종 결과(같은 코드로 한 번에 돌림):

| 묶음 | 결과 |
| --- | --- |
| `after2`(5폭 x 2테마, 306작업) | 검사 5946, PASS 5310, FAIL 0, INFO 636(`scroll-coincident-borders` 4: 목록 380 · 1024 의 첫 화면에서 스크롤 중간 행 경계가 페이지 이동 바 윗선에 닿음) |
| `after2-coarse`(380 · 768, 120작업) | 검사 2536, PASS 2280, FAIL 0 |
| `after2-wide`(2560 · 3840, 10작업) | 검사 176, PASS 156, FAIL 0 |
| `after2-linescan*` | 겹선 후보 17장 + 5장. 전부 대화상자 · Sheet 가장자리 그림자, 스크롤 중간 행 · 칸 경계, 상세 레일 옆 `VirtualScroll` 썸(미룬 항목) |
| `checks-features2`(1280 · 380) | 63건 중 PASS 60, FAIL 3 |
| `checks-features2-mid`(768 · 1024) | 64건 중 PASS 60, FAIL 4 |

남은 기능 FAIL 7건은 모두 리뷰에서 미룬 항목이다: `storage-create-folder` 의 `duplicate-error-toast`(서버 액션 오류가 일반 오류 문구로 옴) 4폭, `storage-drag-move` 의 `drop-target-under-pointer`(DragOverlay 기준 rectIntersection) 768 · 1024 · 1280.
