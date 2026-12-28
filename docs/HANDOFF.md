# 인계 문서

기록일: 2026-12-27. 다음 작업자는 이 문서를 먼저 읽는다. 세션이 바뀔 때마다 덮어쓴다.

## 1. 이 레포

개인 웹사이트 16개를 담은 Next.js 앱 하나다. 도메인은 사이트마다 따로 둔다. 레포는 public 이다. 합치기 전의 앱 11개는 지웠고 커밋 `3ceb6e3` 에 있다.

## 2. 지금 상태

- **운영 중이다.** 2026-12-27 에 도메인 18개를 모두 옮겼다. 사이트 16개가 `prod` 의 마지막 커밋으로 돌고, 서버의 일은 모두 hub 가 한다. 기록은 [운영 전환](./history/2026-12-27-production-cutover.md)에 있다.
- 작업은 `dev`, 배포는 `prod` 브랜치다. `prod` 에 push 하면 바로 방문자에게 나간다. [배포](./ARCHITECTURE.md#배포)
- 옛 운영 환경은 지웠다. 옛 앱의 코드는 원본 레포와 커밋 `3ceb6e3` 에 있다.
- 뉴스 수집은 hub 의 정기 작업이 맡는다. [결정](./acknowledge/2026-12-27-production-cutover.md)
- 끝까지 대조하지 못한 옛 문서는 [PROCESS.md](./PROCESS.md) 의 C9 에 있다.

## 3. 다음 작업

다음은 `gumyo.net` 루트의 메인 페이지다(사용자 지시 2026-12-29). 지금은 비어 있다. 기획은 사용자가 정하므로 시작할 때 먼저 듣는다([PROCESS.md](./PROCESS.md) 의 U14).

그 밖에 정해 둔 작업은 없다. 운영의 화면은 사용자가 쓰다가 문제를 알려 주면 고친다(사용자 결정 2026-12-27). 실제 기기로 볼 항목을 먼저 꺼내지 않는다.

- [알려진 문제](./quality-assurance/known-issues.md). 고칠 수 없거나 고치지 않기로 한 것만 남았다.

하지 않기로 한 것(2026-12-27, 재 보니 문제가 아니었다):

- `staleTimes` 켜기. 뒤로 가기는 이미 서버에 묻지 않는다. 운영의 blog 와 trender 에서 요청 0건, 7~13ms 였다. 같은 링크를 다시 누를 때만 묻는데, 켜면 로그인한 화면이 옛 값을 보일 수 있어 그대로 둔다.
- trender 와 trip 의 첫 화면. 서버 안에서 25~33ms 다. 전에 잰 110ms 는 컨테이너를 띄운 직후의 값이었다. 띄운 뒤 사이트마다 첫 요청 하나만 느리다.

끝난 것(2026-12-27): 남은 문제와 기능을 모두 고치고 만들었다(trip 의 댓글 수정, 평점, 재동의, 되돌리기, iidx 의 공유 그림과 그림 정리, gumyo 의 수집 기기와 기록, 올린 첨부). trip 의 약관과 방침에 문의 이메일을 넣었다. blog 의 요청이 많던 원인은 목록의 링크를 모두 미리 받는 것이었고 [껐다](./bug/2026-12-27-blog-link-prefetch-429.md). README 의 배지 주소를 바꿨다. 쓰지 않는 수집 코드와 의존성(`cheerio`, `domhandler`)을 지웠다. 밖에서 운영을 보는 [워크플로](./ARCHITECTURE.md#배포)를 넣었다.

hub 와 함께 시험할 때:

- 쓰기를 시험할 때는 로컬에 띄운 hub 를 쓴다. 운영 도메인의 사이트는 계속 `https://api.gumyo.net` 을 쓴다. 시험용 hub 를 연결하면 방문자가 쓴 글과 댓글이 운영에 남지 않는다.
- 로그인 쿠키는 도메인에 묶인다. 시험할 사이트는 그 hub 와 같은 상위 도메인에서 열어야 로그인된다.

## 4. 사용자에게 물어볼 것

[구조 문서](./memory/single-app/structure.md)의 "남은 결정" 에 있다.

## 5. 결정

사용자 결정과 기각한 방법은 [acknowledge](./acknowledge) 에 있다. 병합은 [앱 하나로 병합](./acknowledge/2026-12-25-single-app.md)이 정본이고, 한 사이트의 결정은 [사이트 문서](./memory/sites)에 있다.

## 6. 작업 규칙

- 사용자의 개인 컨벤션(llm-rules)을 따른다. 이 레포에만 있는 규칙은 [AGENTS.md](../AGENTS.md) 에 있다.
- 새 코드는 상대 경로 대신 alias 를 쓴다. [지적 기록](./feedback/2026-12-23-import-alias.md)
- 커밋은 Conventional Commits, 한국어 명사형으로 쓴다. 파일을 지정해 스테이징하고 AI 서명을 넣지 않는다. 구현과 검증이 끝나면 `dev` 에 push 한다. force push 는 하지 않는다.
- 이전부터 있던 결함도 함께 고친다. 정책이 바뀌는 것만 먼저 묻는다. 이번 작업으로 생긴 결함은 바로 고친다.
- 레포가 public 이다. 비공개 레포의 내용, 개인정보, 서버 구성과 시험 서버의 주소는 어떤 파일에도 적지 않는다.
- `.env` 와 `.env.*` 는 읽지도 쓰지도 않는다. 필요한 이름은 [환경변수 문서](./memory/environment.md)에서 확인한다.

## 7. 새 컴퓨터에서 시작하기

1. Bun 1.4.5 이상을 설치한다. hub 를 함께 띄우려면 Docker 와 Rust 도 필요하다.
2. `git clone -b dev https://github.com/B-HS/gumyo.net` 으로 받고 `bun install` 을 실행한다.
3. `bun run check:imports` 가 통과하면 설치가 끝난 것이다.
4. `bun run dev` 를 실행하고 `http://<사이트>.localhost:3000` 으로 연다. 환경변수가 필요한 사이트는 [환경변수 문서](./memory/environment.md)를 본다. 기존 `.env` 를 그대로 옮기면 운영 hub 에 연결될 수 있으므로 띄우기 전에 주소를 확인한다.
5. hub 와 함께 보거나 옛 앱과 비교할 때는 [local-hub](./utils/local-hub/README.md) 를 따른다. 옛 앱은 커밋 `3ceb6e3` 을 [따로 받은 폴더](./memory/development-pitfalls.md)에서 띄운다.

## 8. 문서 지도

| 문서 | 내용 |
| --- | --- |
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
| [memory/react-forms.md](./memory/react-forms.md), [frontend-pitfalls.md](./memory/frontend-pitfalls.md), [shared-code.md](./memory/shared-code.md) | 폼, 화면에서 막혔던 점, 공통 조각을 쓸 때 주의할 점 |
| [memory/rich-text.md](./memory/rich-text.md), [file-upload.md](./memory/file-upload.md) | 본문의 저장과 표시, 파일 올리기 |
| [memory/i18n.md](./memory/i18n.md), [seo.md](./memory/seo.md) | 언어와 문구, 검색 노출 |
| [memory/development-pitfalls.md](./memory/development-pitfalls.md) | 설치, 실행, 시험, 브라우저 확인에서 막혔던 점 |
| [memory/single-app](./memory/single-app/README.md) | 폴더와 파일의 이름, 화면 기준, 직접 만든 조각, 관리 화면, hub API 의 입력과 출력, trender 의 데이터 이전 |
| [quality-assurance](./quality-assurance) | [알려진 문제](./quality-assurance/known-issues.md), [검증](./quality-assurance/verification.md), [보안 요구사항](./quality-assurance/security.md), 점검 기록 |
| [bug](./bug), [feedback](./feedback) | 버그의 원인과 해결, 사용자 지적 |
| [history](./history) | 한 일과 [원본 커밋](./history/2026-12-23-monorepo-migration.md) |
| [utils](./utils/README.md) | 확인 도구 |
