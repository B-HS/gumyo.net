# 인계 문서

기록일: 2026-12-25. 다음 작업자는 이 문서를 먼저 읽는다. 세션이 바뀔 때마다 덮어쓴다.

## 1. 이 레포

개인 웹 앱 11개를 의존성과 디자인 시스템을 함께 관리하려고 한곳에 모은 Bun 모노레포다. Next.js 앱 하나로 합칠 예정이고 도메인은 사이트마다 따로 둔다. 레포는 public 이다.

## 2. 지금 상태

- 전체 목표: 앱 11개를 Next.js 앱 하나로 합치고, Vercel 대신 서버 한 대에서 실행한다. 2026-12-25 에 정했다. [결정](./acknowledge/2026-12-25-single-app.md)
- 모노레포 이전과 Sharpening 적용은 끝났다. **병합은 조사와 결정을 마쳤다. 지금은 Sharpening 보강, blog 기준으로 맞춘 공통 화면의 시안, 단일 앱의 뼈대를 만드는 단계다.** 조사 결과는 [작업 문서](./memory/single-app)에 있다.
- 운영은 모두 원본 레포에서 나간다. `main` 은 비어 있고 작업은 전부 `dev` 에 있다.

## 3. 다음 작업

1. **작업 목록**: 사용자 지시 16개와 완료 기준이 [PROCESS.md 4절](./PROCESS.md) 에 있다. 구현은 [구조 문서](./memory/single-app/structure.md)의 이름표와 단계 순서를 따른다.
2. **시안**: badge 와 luck 은 승인받았다. 관리 화면은 Sharpening 의 운영 관리 콘솔 예시를 따른다. 앱마다 모양이 다른 공통 조각은 blog 를 기준으로 맞추고, 달라지는 곳을 시안으로 승인받은 뒤 구현한다.
3. **점검에서 찾은 문제 처리**: [연동 점검 결과](./quality-assurance/2026-12-23-local-hub-integration.md) 의 "먼저 고칠 것" 부터 본다. 모두 고치기로 했고, 사이트를 합칠 때 그 사이트의 것을 함께 고친다.

b-hub 와 함께 시험할 때:

- Rust hub 의 시험 서버 `https://api.hyns.dev` 가 떠 있다. 데이터는 운영 DB 의 복사본(2026-12-23)이고 파일 업로드와 metrics 는 꺼져 있다.
- **운영 도메인의 사이트는 계속 `https://api.gumyo.net` 을 쓴다.** 시험 서버를 연결하면 방문자가 쓴 글과 댓글이 복사본 DB 에만 남는다.
- 로그인 쿠키가 `.hyns.dev` 용이라 시험할 사이트는 `*.hyns.dev` 주소로 띄워야 로그인된다. blog 는 `NEXT_PUBLIC_API_URL=https://api.hyns.dev`, `SITE_URL=https://blog.hyns.dev` 만 주면 되고, 로컬 운영 빌드로 확인했다.

## 4. 사용자에게 물어볼 것

병합에 필요한 결정은 2026-12-25 에 대부분 정했다. 정한 것과 남은 것은 [구조 문서](./memory/single-app/structure.md)의 끝에 있다. 공통 화면의 시안도 같은 날 승인받았고 값은 [화면 조각의 기준](./memory/single-app/ui-spec.md)에 있다.

## 5. 결정

| 결정 | 기각한 방법과 이유 |
| --- | --- |
| Next.js 앱 하나로 합치고 도메인은 유지한다 | 앱을 나눠 두고 서버 한 대에서 실행하기: 사용자가 병합을 골랐다 |
| `cacheComponents` 를 쓰지 않는다 | 모든 사이트에 켜기: 다섯 앱을 고쳐야 한다 |
| trender 수집은 외부에서 하고 결과를 webhook 으로 받는다. DB 는 hub 로 옮긴다 | 신호만 받고 서버가 수집하기: 부하가 서버에 남는다 |
| hub 는 API 만 맡고 관리 화면은 `gumyo.net/admin`, `gumyo.net/manage` 에 둔다 | |
| 커밋 이력은 옮기지 않는다 | 이력 보존: 사용자가 원하지 않았다. 원본 커밋 번호만 기록했다 |
| 작업은 `dev`, 배포는 `main` | |
| alias 는 레이어마다 하나로 두고, 사이트 폴더끼리는 서로 가져오지 않는다. 함께 쓰는 코드는 레이어 바로 아래에 둔다 | |
| 화면이 크게 바뀌는 앱은 시안을 먼저 확인받는다 | |
| resume 는 배치를 바꾸지 않는다 | 다른 앱처럼 개편: 제출용 문서라 맞지 않는다 |
| 로컬에서는 b-hub 앞에 중계를 둔다 | b-hub 가 `localhost` 를 허용하게 하기: 배포용과 동작이 갈라진다 |

자세한 내용은 [acknowledge](./acknowledge) 에 있다.

## 6. 작업 규칙

- 사용자의 개인 컨벤션(llm-rules)을 따른다. 이 레포에만 있는 규칙은 [AGENTS.md](../AGENTS.md) 에 있다.
- 기존 코드가 상대 경로를 쓰더라도 새 코드는 alias 를 쓴다. [지적 기록](./feedback/2026-12-23-import-alias.md)
- 커밋은 Conventional Commits, 한국어 명사형으로 쓴다. 파일을 지정해 스테이징하고 AI 서명을 넣지 않는다. 구현과 검증이 끝나면 `dev` 에 push 한다. force push 는 하지 않는다.
- 이전부터 있던 결함은 사이트를 옮길 때 함께 고친다. 정책이 바뀌는 것만 먼저 묻는다. 이번 작업으로 생긴 결함은 바로 고친다.
- 앱 문서의 커밋과 배포 규칙이 이 문서와 다르면 이 문서를 따른다. 앱 문서에는 원본 레포 때의 규칙이 남아 있다.
- 레포가 public 이다. 비공개 레포의 이름과 내용, 개인정보, 서버 구성은 어떤 파일에도 적지 않는다.
- `.env` 와 `.env.*` 는 읽지도 쓰지도 않는다. 필요한 이름은 코드에서 확인한다.
- **2026-12-25 와 2026-12-26 이틀 동안만** 서브에이전트와 워크플로우를 자유롭게 쓴다. 워크플로우 안에서 다른 워크플로우를 실행해도 된다(사용자 허가 2026-12-25). 2026-12-27 부터는 개인 컨벤션의 위임 규칙으로 돌아가 사용자가 요청할 때만 쓴다. 이 기간에도 커밋, push, 배포는 메인 세션만 한다.

## 7. 새 컴퓨터에서 시작하기

git 에 없는 것은 Docker, Bun, Rust, 그리고 `.env` 파일의 값이다. 화면을 보는 데는 `.env` 가 필요 없는 앱이 많다.

1. Bun 1.4.5 이상과 Docker 를 설치한다.
2. `git clone -b dev https://github.com/B-HS/gumyo.net` 으로 받고 `bun install` 을 실행한다.
3. `bun run check:imports` 가 통과하면 설치가 끝난 것이다.
4. 합치기 전의 앱 하나만 볼 때는 `bun run --cwd apps/<앱> dev` 를 실행한다. blog, keyboard-studio, resume, trender 는 [커밋 `3ceb6e3` 을 따로 받은 폴더](./memory/workspace-pitfalls.md)에서 실행한다. blog 와 resume 는 환경변수가 없으면 운영 API 를 읽는다.
5. b-hub 와 함께 볼 때는 [local-hub](./utils/local-hub/README.md) 를 따른다. b-hub 는 `rust-migration` 브랜치로, 앱은 커밋 `3ceb6e3` 으로 따로 받는다.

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
| [utils/local-hub](./utils/local-hub/README.md) | 옛 앱과 새 앱을 같은 자료로 띄우고 화면을 비교하는 도구 |

앱마다 있는 문서는 `apps/<앱>/docs` 와 `apps/<앱>/README.md` 에 있다.
