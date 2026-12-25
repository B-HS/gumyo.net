# 모노레포에서 작업할 때 주의할 점

## 대상 파일

- 루트 `package.json`, `bun.lock`, 앱의 `package.json` 과 빌드 스크립트

## 리포트

앱을 옮기고 실행하면서 실제로 막혔던 것을 모았다. 원인을 찾는 데 시간이 든 것만 적는다.

## 상세

### 설치와 의존성

- 선언하지 않은 패키지는 격리 설치에서 찾지 못한다. 원본에서는 다른 패키지에 딸려 와 동작하던 것도 마찬가지다.
- `@sharpening/core` 는 `class-variance-authority`, `clsx`, `radix-ui`, `tailwind-merge`, `sonner`, `lucide-react` 를 peer 로 요구한다. 앱 코드에서 쓰지 않아 보여도 지우지 않는다.
- 두 앱 이상이 쓰던 패키지를 마지막 앱이 그만 쓰면 catalog 에서도 지운다.
- 파일을 복사해 배포 산출물을 만들 때는 심볼릭 링크를 실제 파일로 바꾼다(`dereference`). badge 의 글꼴과 wasm 이 이 문제로 빠졌다.

### 실행

- 기본 언어를 주소에서 숨기는 앱(scan-cropper, iidx-rank, trip)은 `next start --hostname localhost` 로 띄우고 `http://localhost:<포트>` 로 연다. `127.0.0.1` 로 띄우면 자기 주소로 계속 이동한다.
- 합친 앱의 standalone 서버도 `HOSTNAME=127.0.0.1` 로 띄우지 않는다. Next 가 proxy 안에서 이 주소를 `localhost` 로 바꿔 읽어, 다시 쓴 주소를 다른 서버로 보고 자기 자신을 계속 부른다. 오류 없이 모든 화면이 멈춘다. `0.0.0.0` 과 `localhost` 는 된다.
- 합친 앱은 `http://<사이트>.localhost:<포트>` 로 연다. 사이트 이름이 없는 `http://localhost:<포트>` 는 404 다.
- blog 와 resume 는 환경변수가 없으면 운영 API 를 읽는다. 쓰기 동작을 시험할 때는 반드시 `NEXT_PUBLIC_API_URL` 을 지정한다.
- 같은 앱의 `next build` 를 두 개 동시에 돌리지 않는다. 같은 `.next` 를 써서 실패한다.
- trip 의 `next build` 는 테스트 파일의 타입까지 검사한다. 화면을 바꾸면 테스트도 함께 고쳐야 빌드된다.

### 루트 앱과 `apps/` 가 함께 있는 동안

- Turbopack 은 앱 폴더에 PostCSS 설정이나 `proxy.ts` 가 없으면 위로 올라가며 찾는다. 루트의 파일이 `apps/` 에 걸린다.
- 루트 `postcss.config.mjs` 는 자기 설정이 없는 scan-cropper 에 걸린다. 루트에 `@tailwindcss/postcss` 를 선언하지 않으면 빌드가 실패한다. 선언한 뒤에는 빌드되고 CSS 가 전과 같다. 그래서 `apps/` 를 지울 때까지 루트에서 이 패키지를 빼지 않는다.
- 루트 `src/proxy.ts` 는 자기 proxy 가 없는 blog, keyboard-studio, resume, trender 에 걸린다. `@shared` 를 찾지 못해 네 앱 모두 개발 서버의 모든 주소가 500 이고, keyboard-studio 는 빌드도 실패한다. 나머지 셋의 빌드는 해 보지 않았다. 이 앱들은 `src/proxy.ts` 가 생기기 전의 커밋을 따로 받아 띄운다. `git worktree add --detach ../gumyo.net-apps 3ceb6e3` 으로 받고 그 폴더에서 `bun install --frozen-lockfile` 을 한다.
- 루트에 패키지를 더하면 `bun.lock` 에서 `globals`, `resolve` 같은 간접 의존성의 자리가 바뀐다. 설치되는 버전의 목록은 같다.

### 검사

- 화면을 바꾼 뒤에는 로그인한 상태와 안 한 상태, 밝은 테마와 어두운 테마, 390px 폭을 모두 본다. 타입 검사와 빌드로는 드러나지 않는 차이가 대부분이다.
- 요청을 다루는 시험은 `withoutDom()` 을 부른 뒤에 `next/server` 와 `next/experimental/testing/server` 를 동적으로 가져온다. 먼저 가져오면 `Host` 머리글이 사라진다.
- 로컬 DB 가 필요한 앱은 임시 컨테이너를 쓴다. trip 은 MySQL 에 `bun run db:migrate` 를 실행한 뒤 띄운다.

### b-hub

- Homebrew 로 설치한 `rustup` 은 `cargo` 를 PATH 에 넣지 않는다. `export PATH="$(brew --prefix rustup)/bin:$PATH"` 를 먼저 실행한다.
