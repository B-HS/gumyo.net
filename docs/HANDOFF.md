# 인계 문서

기록일: 2026-12-25. 다음 작업자는 이 문서를 먼저 읽는다. 세션이 바뀔 때마다 덮어쓴다.

## 1. 이 레포

개인 웹사이트 13개를 담은 Next.js 앱 하나다. 도메인은 사이트마다 따로 둔다. 레포는 public 이다. 합치기 전의 앱 11개는 `apps/` 에 비교용으로 남아 있다.

## 2. 지금 상태

- 사이트 13개를 모두 `src/` 로 옮겼다. 병합 전과의 비교, `apps/` 삭제, 배포는 하지 않았다.
- 운영은 모두 원본 레포에서 나간다. `main` 은 비어 있고 작업은 전부 `dev` 에 있다.
- 문서를 하나로 합쳤다. `apps/` 의 원본 문서는 큰 문서 몇 개를 마저 대조할 때까지 남긴다. [남은 기준](./memory/single-app/docs-merge.md)

## 3. 다음 작업

1. **작업 목록**: 사용자 지시 16개와 완료 기준, 남은 일, 도메인 전환 절차가 [PROCESS.md](./PROCESS.md) 에 있다. 단계마다의 완료 기준은 [구조 문서](./memory/single-app/structure.md)에 있다.
2. **비교와 확인**: 사이트마다 옛 앱과 견준다. 볼 것은 [검증 문서](./quality-assurance/verification.md), 도구는 [local-hub](./utils/local-hub/README.md) 다.
3. **고칠 문제**: [알려진 문제](./quality-assurance/known-issues.md)를 본다. 사용자가 정해야 하는 것이 맨 위에 있다.

hub 와 함께 시험할 때:

- 쓰기를 시험할 때는 로컬에 띄운 hub 를 쓴다. 운영 도메인의 사이트는 계속 `https://api.gumyo.net` 을 쓴다. 시험용 hub 를 연결하면 방문자가 쓴 글과 댓글이 운영에 남지 않는다.
- 로그인 쿠키는 도메인에 묶인다. 시험할 사이트는 그 hub 와 같은 상위 도메인에서 열어야 로그인된다.

## 4. 사용자에게 물어볼 것

[알려진 문제](./quality-assurance/known-issues.md)의 "사용자가 정할 것" 과 [구조 문서](./memory/single-app/structure.md)의 "남은 결정" 에 있다.

## 5. 결정

사용자 결정과 기각한 방법은 [acknowledge](./acknowledge) 에 있다. 병합은 [앱 하나로 병합](./acknowledge/2026-12-25-single-app.md)이 정본이고, 한 사이트의 결정은 [사이트 문서](./memory/sites)에 있다.

## 6. 작업 규칙

- 사용자의 개인 컨벤션(llm-rules)을 따른다. 이 레포에만 있는 규칙은 [AGENTS.md](../AGENTS.md) 에 있다.
- 새 코드는 상대 경로 대신 alias 를 쓴다. [지적 기록](./feedback/2026-12-23-import-alias.md)
- 커밋은 Conventional Commits, 한국어 명사형으로 쓴다. 파일을 지정해 스테이징하고 AI 서명을 넣지 않는다. 구현과 검증이 끝나면 `dev` 에 push 한다. force push 는 하지 않는다.
- 이전부터 있던 결함도 함께 고친다. 정책이 바뀌는 것만 먼저 묻는다. 이번 작업으로 생긴 결함은 바로 고친다.
- `apps/` 의 문서에 있는 커밋과 배포 규칙은 원본 레포 때의 것이다. 이 문서를 따른다.
- 레포가 public 이다. 비공개 레포의 내용, 개인정보, 서버 구성과 시험 서버의 주소는 어떤 파일에도 적지 않는다.
- `.env` 와 `.env.*` 는 읽지도 쓰지도 않는다. 필요한 이름은 [환경변수 문서](./memory/environment.md)에서 확인한다.
- **2026-12-25 와 2026-12-26 이틀 동안만** 서브에이전트와 워크플로우를 자유롭게 쓴다. 워크플로우 안에서 다른 워크플로우를 실행해도 된다(사용자 허가 2026-12-25). 2026-12-27 부터는 개인 컨벤션의 위임 규칙으로 돌아가 사용자가 요청할 때만 쓴다. 이 기간에도 커밋, push, 배포는 메인 세션만 한다.

## 7. 새 컴퓨터에서 시작하기

1. Bun 1.4.5 이상을 설치한다. hub 나 DB 를 함께 띄우려면 Docker 와 Rust 도 필요하다.
2. `git clone -b dev https://github.com/B-HS/gumyo.net` 으로 받고 `bun install` 을 실행한다.
3. `bun run check:imports` 가 통과하면 설치가 끝난 것이다.
4. `bun run dev` 를 실행하고 `http://<사이트>.localhost:3000` 으로 연다. 환경변수가 필요한 사이트는 [환경변수 문서](./memory/environment.md)를 본다. 기존 `.env` 를 그대로 옮기면 운영 DB 에 연결될 수 있으므로 띄우기 전에 주소를 확인한다.
5. hub 와 함께 보거나 옛 앱과 비교할 때는 [local-hub](./utils/local-hub/README.md) 를 따른다. 옛 앱은 커밋 `3ceb6e3` 을 [따로 받은 폴더](./memory/development-pitfalls.md)에서 띄운다.

## 8. 문서 지도

| 문서 | 내용 |
| --- | --- |
| [README.md](../README.md) | 레포와 사이트 소개 |
| [AGENTS.md](../AGENTS.md) | 코드 규칙 |
| [PROCESS.md](./PROCESS.md) | 할 일과 진행 상태, 도메인 전환 절차 |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | 사이트 표, 요청이 지나는 길, hub 와의 관계, 명령, 배포 |
| [acknowledge](./acknowledge) | 여러 사이트에 걸친 사용자 결정과 기각한 방법. [hub 연동](./acknowledge/2026-07-10-hub-sync-decisions.md), [디자인](./acknowledge/2026-12-23-sharpening-direction.md), [로컬 중계](./acknowledge/2026-12-23-local-hub-gateway.md), [테스트 러너](./acknowledge/2026-12-25-test-runner-and-parallel-migration.md) |
| [memory/sites](./memory/sites) | 사이트마다의 주소, 규칙, 결정, 함정 |
| [memory/environment.md](./memory/environment.md) | 환경변수의 이름과 비웠을 때의 동작 |
| [memory/hub-api.md](./memory/hub-api.md) | hub API 의 약속 |
| [memory/auth.md](./memory/auth.md) | 두 가지 로그인 방식 |
| [memory/nextjs.md](./memory/nextjs.md) | 렌더링, 캐시, 404, 그림 |
| [memory/sharpening-components.md](./memory/sharpening-components.md), [sharpening-layout.md](./memory/sharpening-layout.md) | Sharpening 컴포넌트의 함정, 선과 높이 |
| [memory/react-forms.md](./memory/react-forms.md), [frontend-pitfalls.md](./memory/frontend-pitfalls.md) | 폼, 화면에서 막혔던 점 |
| [memory/rich-text.md](./memory/rich-text.md), [file-upload.md](./memory/file-upload.md) | 본문의 저장과 표시, 파일 올리기 |
| [memory/i18n.md](./memory/i18n.md), [seo.md](./memory/seo.md) | 언어와 문구, 검색 노출 |
| [memory/development-pitfalls.md](./memory/development-pitfalls.md) | 설치, 실행, DB, 브라우저 확인에서 막혔던 점 |
| [memory/single-app](./memory/single-app/README.md) | 병합 작업 문서. 구조, 화면 기준, hub 에 더할 API |
| [quality-assurance](./quality-assurance) | [알려진 문제](./quality-assurance/known-issues.md), [검증](./quality-assurance/verification.md), [보안 요구사항](./quality-assurance/security.md), 점검 기록 |
| [bug](./bug), [feedback](./feedback) | 버그의 원인과 해결, 사용자 지적 |
| [history](./history) | 한 일과 [원본 커밋](./history/2026-12-23-monorepo-migration.md) |
| [utils](./utils/README.md) | 확인 도구 |
