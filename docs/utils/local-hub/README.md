# b-hub 와 앱을 로컬에서 함께 띄우기

b-hub `rust-migration` 브랜치의 Rust 서버와 합치기 전의 blog, calendar, storage, resume 를 한 번에 띄운다. 운영 서버와 운영 데이터는 쓰지 않는다.

## 준비

- Docker 와 Rust(`rustup`)
- b-hub 를 `~/personal-repo/b-hub` 에 `rust-migration` 브랜치로 받는다. 다른 위치면 `HUB_DIR` 로 알린다.
- 이 레포의 커밋 `3ceb6e3` 을 옆 폴더 `gumyo.net-apps` 에 따로 받는다. 다른 위치면 `APPS_REPO_DIR` 로 알린다. 작업 폴더의 `apps/` 에서는 루트의 `src/proxy.ts` 가 걸려 blog 와 resume 이 뜨지 않는다. [이유](../../memory/workspace-pitfalls.md)

```sh
git worktree add --detach ../gumyo.net-apps 3ceb6e3
cd ../gumyo.net-apps && bun install --frozen-lockfile
```

처음 한 번, 그리고 b-hub 코드가 바뀔 때 서버를 빌드한다. SQL 을 컴파일할 때 확인하므로 DB 가 먼저 떠 있어야 한다. Homebrew 로 `rustup` 을 설치했다면 `export PATH="$(brew --prefix rustup)/bin:$PATH"` 를 먼저 실행한다.

```sh
cd ~/personal-repo/b-hub
docker compose up -d --wait mysql mongo-rust
cargo build --locked
cd tools/compare && bun install --frozen-lockfile
```

## 실행

```sh
bun --no-env-file docs/utils/local-hub/stack.ts
```

| 대상 | 주소 |
| --- | --- |
| blog | http://localhost:4101 |
| calendar | http://localhost:4102 |
| storage | http://localhost:4103 |
| resume | http://localhost:4104 |
| hub(중계) | http://localhost:9999 |

로그인 버튼을 누르면 GitHub 대신 계정을 고르는 화면이 나온다. 관리자는 블로그 소유자이기도 하다. 쿠키가 `localhost` 에 저장돼 네 앱이 로그인을 함께 쓴다.

준비가 끝나면 기록 파일의 위치를 알려 준다. `Ctrl+C` 로 앱과 서버를 끈다. 컨테이너는 b-hub 에서 `docker compose down` 으로 끈다. DB 는 시작할 때마다 시험 데이터로 다시 만든다.

## 중계가 하는 일

- hub 는 `gumyo.net` 과 `hyns.dev` 에서 온 브라우저 요청만 허용한다. 중계가 네 앱의 주소에 CORS 헤더를 붙인다.
- GitHub 와 Google 로그인 화면을 계정 선택 화면으로 바꾼다. 토큰과 프로필은 b-hub `tools/compare` 의 가짜 서버가 답한다.
- 업로드한 파일은 메모리에만 있고 끄면 사라진다.

## 운영과 다른 점

- storage 의 사진 미리보기는 나오지 않는다. 앱의 CSP 가 운영 이미지 주소만 허용한다.
- 메일, Spotify, 날씨, 실제 AI 는 연결하지 않았다. AI 답변은 정해진 문장이다.
