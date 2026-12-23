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
- blog 와 resume 는 환경변수가 없으면 운영 API 를 읽는다. 쓰기 동작을 시험할 때는 반드시 `NEXT_PUBLIC_API_URL` 을 지정한다.
- 같은 앱의 `next build` 를 두 개 동시에 돌리지 않는다. 같은 `.next` 를 써서 실패한다.
- trip 의 `next build` 는 테스트 파일의 타입까지 검사한다. 화면을 바꾸면 테스트도 함께 고쳐야 빌드된다.

### 검사

- 화면을 바꾼 뒤에는 로그인한 상태와 안 한 상태, 밝은 테마와 어두운 테마, 390px 폭을 모두 본다. 타입 검사와 빌드로는 드러나지 않는 차이가 대부분이다.
- 로컬 DB 가 필요한 앱은 임시 컨테이너를 쓴다. trip 은 MySQL 에 `bun run db:migrate` 를 실행한 뒤 띄운다.

### b-hub

- Homebrew 로 설치한 `rustup` 은 `cargo` 를 PATH 에 넣지 않는다. `export PATH="$(brew --prefix rustup)/bin:$PATH"` 를 먼저 실행한다.
- 새 MySQL 계정으로는 접속하지 못한다. [bug 기록](../bug/2026-12-23-hub-mysql-auth.md) 을 본다.
