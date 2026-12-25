# 개발하면서 막혔던 점

설치하고, 띄우고, DB 를 쓰고, 브라우저로 확인하다가 실제로 막혔던 것이다. 원인을 찾는 데 시간이 든 것만 적는다. 명령은 [구조 문서](../ARCHITECTURE.md), 의존성의 규칙은 루트 [AGENTS.md](../../AGENTS.md)에 있다. 서버와 컨테이너의 이유는 [단일 앱의 구조](./single-app/structure.md)의 "빌드와 컨테이너" 에 있다.

## 설치

- **잠금 파일**: Bun 이 `bun.lock` 의 형식보다 오래되면 경고 한 줄만 남기고 잠금 파일을 무시한다. 의존성이 다른 버전으로 설치돼 빌드가 엉뚱한 곳에서 깨진다. CI 와 이미지는 루트 `package.json` 의 `packageManager` 와 같은 버전을 쓰고 `bun install --frozen-lockfile` 로 설치한다.
- **Sharpening 이 요구하는 패키지**: `@sharpening/core` 는 `@sharpening/css`, `@sharpening/scrollbar-toc`, `class-variance-authority`, `clsx`, `lucide-react`, `radix-ui`, `sonner`, `tailwind-merge` 를 함께 설치해야 한다. 코드에서 쓰지 않아 보여도 지우지 않는다.
- **배포 폴더로 복사할 때**: 격리 설치의 `node_modules` 는 심볼릭 링크다. 파일을 모을 때는 실제 파일로 바꾼다. 글꼴과 wasm 이 이 문제로 빠진 적이 있다.
- **hub 를 직접 빌드할 때**: Homebrew 의 `rustup` 은 `cargo` 를 PATH 에 넣지 않는다. `export PATH="$(brew --prefix rustup)/bin:$PATH"` 를 먼저 실행한다.

## 실행

- **여는 주소**: `http://<사이트>.localhost:<포트>` 로 연다. 사이트 이름이 없는 `http://localhost:<포트>` 는 404 다.
- **`HOSTNAME`**: 서버를 `127.0.0.1` 로 띄우지 않는다. 오류 없이 모든 화면이 멈춘다. Next 가 proxy 안에서 이 주소를 `localhost` 로 바꿔 읽어 자기 자신을 계속 부른다. `0.0.0.0` 과 `localhost` 는 된다.
- **로컬 화면이 반응하지 않을 때**: 개발 서버는 모르는 출처가 부르는 `/_next/*` 를 403 으로 막는다. 화면은 나오는데 버튼이 듣지 않으면 이 응답을 먼저 본다. 허용할 주소는 `next.config.ts` 의 `allowedDevOrigins` 에 있다.
- **고친 CSS 가 보이지 않을 때**: 개발 서버가 옛 CSS 를 계속 내보낸 적이 있다. 다시 띄워도 같으면 `.next` 를 비운다.
- **빌드를 겹치지 않는다**: 한 폴더에서 `next build` 를 둘 돌리면 같은 `.next` 를 써서 실패한다. `next dev` 도 한 폴더에 하나만 뜬다.
- **서버를 끌 때**: `next start` 의 프로세스 이름은 `next-server` 다. 명령 이름으로 찾으면 꺼지지 않는다. 포트로 찾아 끈다.
- **hub 주소**: 값이 없으면 개발에서는 `http://localhost:9999` 를 부른다. 운영 주소를 넣고 띄우면 쓰기도 운영에 간다. 쓰기를 시험할 때는 [local-hub](../utils/local-hub/README.md)를 쓴다.

## DB

- **`drizzle-kit push` 를 쓰지 않는다**: 컬럼의 길이를 늘리는 변경에 테이블을 비우자고 한 적이 있다. 물음에 그대로 답하면 자료가 사라진다. 마이그레이션 파일을 만들어 사이트의 명령으로 적용한다.
- **적용한 기록이 없는 DB**: `push` 로만 만든 DB 에 마이그레이션을 실행하면 처음부터 다시 적용하려다 멈춘다. 먼저 지금 상태를 적용한 것으로 기록한다.
- **로컬 DB**: 임시 컨테이너를 쓰고 마이그레이션을 먼저 적용한다. 운영에서 쓰던 환경 파일을 그대로 가져오면 운영 DB 에 연결된다. 띄우기 전에 주소를 확인한다.
- **연결 수**: 여러 스크립트를 함께 돌리면 저마다 만든 연결이 더해져 끊긴다. 스크립트의 연결 수를 줄인다.
- **시간대**: 시간대가 없는 날짜는 실행한 컴퓨터의 시간대로 해석된다. 한국 시각의 컴퓨터에서는 맞고 UTC 서버에서만 9시간 틀렸다. 날짜를 다루는 코드는 `TZ=UTC` 로도 돌려 본다. [버그 기록](../bug/2026-07-01-trender-published-at-timezone.md)

## 시험과 자료

- 요청을 다루는 시험은 `withoutDom()` 을 부른 뒤에 대상을 동적으로 가져온다. 먼저 가져오면 `Host` 와 `Cookie` 머리글이 사라진다.
- `mockNextIntl` 은 import 문 다음, 그 파일의 `mock.module` 과 `await import` 앞에서 부른다. 뒤에서 부르면 그 파일의 모의를 덮는다.
- trip 의 움직이는 화면을 시험하는 파일은 `MotionGlobalConfig.skipAnimations` 를 스스로 켠다. 다른 파일이 켠 값에 기대면 따로 돌릴 때 실패한다.
- 루트의 타입 검사는 `tests` 도 본다. 화면의 속성을 바꾸면 시험도 함께 고친다.
- 시험용 자료로 본 뒤 실제 자료를 읽기만 하면서 한 번 더 빌드해 본다. 폭 없는 공백(U+200B)과 구분선이 든 글은 시험 자료에 없어 요약과 공유 그림이 깨진 것을 나중에 알았다.
- 편집기의 값처럼 라이브러리가 만든 객체는 일반 객체로 흉내 내면 문제가 드러나지 않는다. 실제 편집기에서 나온 값으로 한 번 저장해 본다.

## 브라우저로 볼 때

- **가려진 탭**: 화면에 보이지 않는 탭은 애니메이션이 멈춘다. 옅게 찍히거나, 사라졌어야 할 항목이 남거나, 숫자가 0 에서 멈춘 것은 앱의 문제가 아닐 수 있다. 탭을 앞에 두고 다시 본다.
- **좁은 화면**: Chrome 의 창은 500px 보다 좁아지지 않는다. 크기를 바꿨다고 나와도 `innerWidth` 를 확인한다. 390px 은 기기 흉내나 [화면 점검 도구](../utils/visual-qa/README.md)로 본다.
- **로그인 전후를 함께 볼 때**: 쿠키는 호스트마다 나뉜다. 로그인하지 않은 화면은 다른 브라우저 프로필이나 비공개 창으로 연다. 사이트의 주소가 정해져 있어 `[::1]` 같은 다른 주소로는 열리지 않는다.
- **1px 선**: 큰 창을 줄여 찍은 그림에서는 선이 사라진다. 줄이지 않은 그림으로 본다.
- **테마**: 저장소의 값을 바꾼 뒤에는 화면을 새로 연다.
- **3D 화면**: 가려진 탭에서는 회전이 한 번에 크게 뛴다. 좌표를 재는 시험은 회전을 멈추고 한다.

무엇을 어디까지 볼지는 [검증 문서](../quality-assurance/verification.md)에 있다.

## 옛 앱을 띄울 때

합치기 전의 앱은 작업 폴더에 없다. 비교할 때 앱이 남아 있던 커밋을 다른 폴더에 받아 띄운다. 비교가 끝나면 이 절을 지운다.

```sh
git worktree add --detach ../gumyo.net-apps 3ceb6e3
cd ../gumyo.net-apps
bun install --frozen-lockfile
```

- 이보다 뒤의 커밋을 받지 않는다. 루트에 `src/proxy.ts` 와 PostCSS 설정이 생긴 뒤에는 Turbopack 이 위로 올라가며 찾아 앱에 걸린다. blog, keyboard-studio, resume, trender 는 모든 주소가 500 이다.
- 기본 언어를 주소에서 숨기는 옛 앱(iidx-rank, scan-cropper, trip)은 `next start --hostname localhost` 로 띄우고 `http://localhost:<포트>` 로 연다. `127.0.0.1` 이면 자기 주소로 계속 이동한다.
- 옛 blog 와 resume 은 환경변수가 없으면 운영 API 를 읽는다. 쓰기를 시험할 때는 `NEXT_PUBLIC_API_URL` 을 꼭 넣는다.
