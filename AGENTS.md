# gumyo.net 모노레포

Bun workspace 하나에 앱 11개(`apps/*`)와 공용 패키지(`packages/*`)를 둔다. 앱마다 Vercel 프로젝트가 따로 있다. 작업은 `dev` 에 push 하고 배포는 `main` 에서 한다. 이어서 작업할 때는 `docs/HANDOFF.md` 를 먼저 읽는다. 할 일은 `docs/PROCESS.md`, 구조와 명령은 `docs/ARCHITECTURE.md` 에 있다.

## import

- 앱 안에서는 상대 경로 대신 그 앱의 `tsconfig.json` `paths` 에 있는 alias 를 쓴다. alias 하나가 폴더(레이어) 하나를 가리킨다. 새 폴더를 만들면 alias 도 추가한다.
- 앱 밖의 코드는 `@gumyo/*` 패키지로만 가져온다. 쓰는 앱의 `package.json` 에 `"@gumyo/<이름>": "workspace:*"` 를 선언한다. Vercel 이 이 선언을 보고 다시 배포할 앱을 고르므로, `tsconfig` `paths` 나 상대 경로로 다른 workspace 를 가리키지 않는다.
- 앱끼리는 서로 가져오지 않는다. 두 앱이 함께 쓰게 되면 `packages/` 로 옮긴다.
- 패키지 안에서는 `tsconfig` `paths` 를 쓰지 않는다. 가져다 쓰는 앱의 설정으로 해석돼 깨진다. 폴더가 나뉘면 `package.json` 의 `imports`(`#이름/*`)를 쓴다.
- 설정 파일(`*.config.ts`)은 도구가 alias 를 모를 수 있어 예외로 둔다.
- `bun run check:imports` 가 위 규칙을 검사한다.

## 의존성

- 두 앱 이상이 쓰는 버전은 루트 `package.json` 의 `workspaces.catalog` 에서 정하고 앱에서는 `catalog:` 로 쓴다.
- 코드에서 가져오는 패키지는 그 앱의 `package.json` 에 모두 선언한다. 격리 설치라서 선언하지 않으면 찾지 못한다.

## 디자인

- Sharpening(`@sharpening/core`, `@sharpening/css`)을 쓴다. resume 은 제출용 이력서라 레이아웃을 유지하고 토큰만 쓴다.
