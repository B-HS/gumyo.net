# 인계 문서

기록일: 2026-12-23. 다음 작업자는 이 문서를 먼저 읽는다. 세션이 바뀔 때마다 덮어쓴다.

## 1. 이 레포

개인 웹 앱 11개를 의존성과 디자인 시스템을 함께 관리하려고 한곳에 모은 Bun 모노레포다. 앱마다 도메인과 Vercel 프로젝트는 따로 둔다. 레포는 public 이다.

## 2. 지금 상태

- 전체 목표: 앱 11개를 모노레포로 옮기고, Sharpening 을 적용하고, 배포까지 전환한다.
- 이전과 Sharpening 적용은 끝났다. 로컬에서 b-hub Rust 서버와 함께 띄워 점검했다.
- **배포는 전환하지 않았다.** 운영은 모두 원본 레포에서 나간다. `main` 은 비어 있고 작업은 전부 `dev` 에 있다.

진행 중이던 코드는 없다.

## 3. 다음 작업

1. **배포 전환**: scan-cropper 부터 시작한다. 순서와 앱별 확인할 점은 [PROCESS.md 4절](./PROCESS.md) 에 있다. `main` 병합과 Vercel 변경은 사용자 확인을 받고 한다. 사용자가 2026-12-24 에 앱을 모두 Vercel 에서 다시 배포하기로 했다. b-hub 앱을 awsdev 에 컨테이너로 올리는 방법은 쓰지 않는다.
    - Rust hub 의 시험 서버 `https://api.hyns.dev` 가 떠 있다. 데이터는 운영 DB 의 복사본(2026-12-23)이고 파일 업로드와 metrics 는 꺼져 있다.
    - **운영 도메인의 앱은 계속 `https://api.gumyo.net` 을 쓴다.** 시험 서버를 연결하면 방문자가 쓴 글과 댓글이 복사본 DB 에만 남는다.
    - Rust hub 와 함께 시험할 앱은 `*.hyns.dev` 주소로 따로 배포한다. 로그인 쿠키가 `.hyns.dev` 용이라 `localhost` 와 `*.vercel.app` 에서는 로그인되지 않는다. blog 는 `NEXT_PUBLIC_API_URL=https://api.hyns.dev`, `SITE_URL=https://blog.hyns.dev` 만 주면 되고, 로컬 운영 빌드로 확인했다.
2. **점검에서 찾은 문제 처리**: [연동 점검 결과](./quality-assurance/2026-12-23-local-hub-integration.md) 의 "먼저 고칠 것" 부터 본다. resume 의 인쇄 문제(resume-03)가 가장 간단하고 효과가 크다. 어디까지 고칠지는 사용자가 정한다.
3. **기능 비교**: 디자인을 바꾼 앱 가운데 keyboard-studio, luck, badge, scan-cropper, trender 를 이전 화면과 비교한다. trip 과 iidx-rank 에서 빠진 동작이 나와 고친 적이 있다. [점검 기록](./quality-assurance/2026-12-23-migration-checks.md)

## 4. 사용자에게 물어볼 것

- `dev` 를 `main` 에 병합하고 scan-cropper 의 Vercel 프로젝트를 바꿔도 되는가
- 앱 문제 47건을 어디까지, 어떤 순서로 고칠 것인가
- trender 홈의 키워드와 리포트 칸을 둘 것인가. 내용을 만드는 작업이 꺼져 있다
- trender 의 로그인 방식을 바꿀 것인가

## 5. 결정

| 결정 | 기각한 방법과 이유 |
| --- | --- |
| 앱마다 Vercel 프로젝트와 도메인을 유지한다 | Next.js 앱 하나로 합치기: 도메인과 배포가 묶인다 |
| 커밋 이력은 옮기지 않는다 | 이력 보존: 사용자가 원하지 않았다. 원본 커밋 번호만 기록했다 |
| 작업은 `dev`, 배포는 `main` | |
| 앱 안에서는 alias, 앱 밖은 `@gumyo/*` 패키지로만 가져온다 | `tsconfig` 로 다른 workspace 를 가리키기: Vercel 이 다시 배포할 앱을 고르지 못한다 |
| 화면이 크게 바뀌는 앱은 시안을 먼저 확인받는다 | |
| resume 는 배치를 바꾸지 않는다 | 다른 앱처럼 개편: 제출용 문서라 맞지 않는다 |
| 로컬에서는 b-hub 앞에 중계를 둔다 | b-hub 가 `localhost` 를 허용하게 하기: 배포용과 동작이 갈라진다 |

자세한 내용은 [acknowledge](./acknowledge) 에 있다.

## 6. 작업 규칙

- 사용자의 개인 컨벤션(llm-rules)을 따른다. 이 레포에만 있는 규칙은 [AGENTS.md](../AGENTS.md) 에 있다.
- 기존 코드가 상대 경로를 쓰더라도 새 코드는 alias 를 쓴다. [지적 기록](./feedback/2026-12-23-import-alias.md)
- 커밋은 Conventional Commits, 한국어 명사형으로 쓴다. 파일을 지정해 스테이징하고 AI 서명을 넣지 않는다. 구현과 검증이 끝나면 `dev` 에 push 한다. force push 는 하지 않는다.
- 이전부터 있던 결함은 요청 없이 고치지 않고 문서에 적어 알린다. 이번 작업으로 생긴 결함은 바로 고친다.
- 앱 문서의 커밋과 배포 규칙이 이 문서와 다르면 이 문서를 따른다. 앱 문서에는 원본 레포 때의 규칙이 남아 있다.
- 레포가 public 이다. 비공개 레포의 이름과 내용, 개인정보, 서버 구성은 어떤 파일에도 적지 않는다.
- `.env` 와 `.env.*` 는 읽지도 쓰지도 않는다. 필요한 이름은 코드에서 확인한다.

## 7. 새 컴퓨터에서 시작하기

git 에 없는 것은 Docker, Bun, Rust, 그리고 `.env` 파일의 값이다. 화면을 보는 데는 `.env` 가 필요 없는 앱이 많다.

1. Bun 1.4.5 이상과 Docker 를 설치한다.
2. `git clone -b dev https://github.com/B-HS/gumyo.net` 으로 받고 `bun install` 을 실행한다.
3. `bun run check:imports` 가 통과하면 설치가 끝난 것이다.
4. 앱 하나만 볼 때는 `bun run --cwd apps/<앱> dev` 를 실행한다. blog 와 resume 는 환경변수가 없으면 운영 API 를 읽는다.
5. b-hub 와 함께 볼 때는 [local-hub](./utils/local-hub/README.md) 를 따른다. b-hub 는 `rust-migration` 브랜치로 받는다.

DB 를 쓰는 앱(trip, trender, iidx-rank, luck)에 필요한 환경변수 이름은 앱의 문서나 코드에 있다. 기존 `.env` 를 그대로 옮기면 운영 DB 에 연결될 수 있으므로 띄우기 전에 주소를 확인한다.

## 8. 문서 지도

| 문서 | 내용 |
| --- | --- |
| [PROCESS.md](./PROCESS.md) | 할 일과 진행 상태. 배포 전환 절차 |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | 앱, 패키지, b-hub 관계, 명령, 배포 설정 |
| [history](./history/2026-12-23-monorepo-migration.md) | 한 일과 원본 커밋 |
| [acknowledge](./acknowledge) | 사용자 결정과 기각한 방법 |
| [quality-assurance](./quality-assurance) | 점검 결과, 고칠 문제 67건, 확인하지 못한 것 |
| [bug](./bug/2026-12-23-hub-mysql-auth.md) | hub 의 MySQL 접속 문제 |
| [memory/workspace-pitfalls.md](./memory/workspace-pitfalls.md) | 모노레포에서 막혔던 점 |
| [memory/sharpening-migration.md](./memory/sharpening-migration.md) | shadcn 을 Sharpening 으로 바꿀 때 달라지는 점 |
| [feedback](./feedback/2026-12-23-import-alias.md) | 사용자 지적 |
| [utils/local-hub](./utils/local-hub/README.md) | b-hub 와 네 앱을 로컬에서 띄우는 스크립트 |

앱마다 있는 문서는 `apps/<앱>/docs` 와 `apps/<앱>/README.md` 에 있다.
