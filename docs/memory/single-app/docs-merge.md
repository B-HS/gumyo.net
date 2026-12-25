# 문서 통합 계획

기준일: 2026-12-25. 앱마다 따로 있는 문서를 하나의 프로젝트 문서로 합치는 방법이다. `docs/PROCESS.md` 의 U10 과 C9 를 이 문서대로 한다. 코드의 새 이름과 단계 번호는 구조 문서([structure.md](./structure.md))를 따른다. 결정은 `docs/acknowledge/2026-12-25-single-app.md` 가 우선한다.

문서 파일을 모두 읽은 조사 결과와 그 결과를 반박한 검토를 합친 것이다. 원본 목록은 Git 의 파일 목록과 대조했다. 새 문서의 내용은 아직 쓰지 않았다.

## 문서 수와 대조 결과

`git ls-files` 에서 `docs/` 폴더 안의 파일과 `.md` 파일을 모두 골랐다. 332개이고 그 가운데 마크다운은 278개다. 앱의 파일은 309개다. **목적지도 삭제 이유도 없는 파일은 0개다.**

| 구분 | 파일 | 내용을 옮김 | 옮기지 않고 지움 | 확인 뒤 지움 |
| --- | --- | --- | --- | --- |
| badge | 1 | 1 | 0 | 0 |
| blog | 45 | 45 | 0 | 0 |
| calendar | 33 | 29 | 4 | 0 |
| iidx-rank | 48 | 38 | 10 | 0 |
| keyboard-studio | 1 | 1 | 0 | 0 |
| luck | 1 | 1 | 0 | 0 |
| resume | 1 | 1 | 0 | 0 |
| scan-cropper | 38 | 32 | 6 | 0 |
| storage | 30 | 26 | 4 | 0 |
| trender | 37 | 31 | 0 | 6 |
| trip | 74 | 62 | 11 | 1 |
| 앱 합계 | 309 | 267 | 35 | 7 |
| 루트 | 23 | 23 | 0 | 0 |
| 전체 | 332 | 290 | 35 | 7 |

- "내용을 옮김" 은 새 문서에 한 줄이라도 들어가는 파일이다. 루트의 파일은 모두 제자리에 두거나 이름을 바꿔 남긴다.
- "확인 뒤 지움" 은 사용자 확인을 받고 지우는 파일이다.
- 문서 폴더 밖에서 함께 옮기는 파일이 5개 더 있다. 글꼴 라이선스 세 개와 메일 Worker 의 코드와 설정이다. "보조 스크립트와 문서가 아닌 파일" 절에 적었다.
- 합친 뒤의 마크다운은 73개다. 15개는 지금 있는 파일을 고치고 58개는 새로 만든다.

## 옮기는 순서

구현하면서 봐야 하는 문서를 먼저 만들고, 나머지는 사이트를 옮길 때 함께 만든다. 원본을 모두 지우는 때는 구조 문서의 14단계다.

1. 0단계: `known-issues.md`, `verification.md`, `security.md`, `hub-api.md`. 사이트를 옮길 때 고칠 문제와 비교할 동작이 여기에 있다.
2. 1단계: `AGENTS.md` 에 새 앱의 규칙을 더한다. 지적 기록을 `docs/feedback` 으로 모은다.
3. 2~6단계: `docs/memory` 의 주제별 문서. 그 주제의 공통 코드를 만들 때 함께 쓴다. 디자인 문서 두 개는 공통 UI 를 만드는 5단계 전에 끝낸다.
4. 7~13단계: 사이트를 옮기는 작업에 그 사이트의 문서와 버그 기록을 넣는다. 옮긴 코드의 경로를 바로 적을 수 있다.
5. 14단계: `README.md`, `docs/ARCHITECTURE.md`, 작업 이력, 문서를 가리키는 설정을 정리하고 앱의 문서 폴더를 지운다.

## 옮길 때 지킬 것

- 새 문서의 경로는 이 문서가 정본이다. 사이트 문서, 약관, 환경변수를 위한 폴더를 `docs` 바로 아래에 따로 만들지 않는다.
- 여러 사이트에 걸친 결정은 `docs/acknowledge`, 한 사이트의 결정은 그 사이트 문서의 "결정" 절에 둔다. 사용자가 정한 것과 구현하면서 정한 것을 나눠 적는다.
- 문서와 코드가 다르면 코드를 확인하고 지금 동작을 적는다. 코드가 사용자 결정과 다르면 문서를 고치지 않고 `known-issues.md` 에 적는다.
- 같은 내용은 한 곳에만 쓰고 다른 문서에서는 링크한다.
- 옛 결정 번호(`ADR-*`, `A-*`, `D-*`, `R-*`, `Q-*`, `F-*`)는 앱마다 뜻이 다르다. 새 문서에는 내용을 이름으로 적는다. trip 의 번호만 대응표를 남긴다.
- 코드 줄 번호는 옮기지 않는다. 파일 경로는 새 경로로 바꾼다.
- 원본에는 존댓말과 영어로 쓴 문서가 있다. 한국어 평서문으로 맞춘다.
- 새 문서를 쓰는 커밋과 원본을 지우는 커밋을 나눈다. 원본은 "파일별 대응표" 의 옮길 곳에 내용이 모두 들어간 것을 확인한 뒤 지운다.
- 모든 새 문서에 "옮길 때 빼는 것의 종류" 를 적용한다. 그런 내용이 어느 파일에 있는지는 이 문서에 적지 않는다.
- 이 계획과 구조 문서 같은 병합 작업 문서는 대상이 아니다. 병합이 끝난 뒤의 자리는 사용자에게 묻는다.

## 루트 문서

**`AGENTS.md`**

단일 앱의 규칙 정본. 레이어와 사이트 폴더, import 방향, alias, 디자인, 문구 규칙을 둔다.

원본: `AGENTS.md`, `apps/iidx-rank/AGENTS.md`, `apps/scan-cropper/AGENTS.md`, `apps/trip/docs/CONVENTIONS.md`

고칠 점:

- 앱 11개, `@gumyo/*` 패키지, catalog, 격리 설치, 앱마다 있는 Vercel 프로젝트를 적은 문장은 옮기지 않는다. 구조 문서의 레이어 규칙과 `check:imports` 가 검사하는 항목으로 바꾼다.
- 지금 규칙은 `apps/` 가 남아 있는 동안 실제로 쓰인다. 1단계에서 새 앱의 규칙을 더하고, `apps/` 의 규칙은 `apps/` 와 `packages/` 를 지울 때 뺀다.
- trip 의 `CONVENTIONS.md` 에서 모든 사이트에 맞는 규칙만 옮긴다. `useMemo`, `useCallback`, `React.memo` 금지, 렌더링 중 상태 변경 금지, 화면 문구는 문구 파일에 두고 세 언어를 한 변경에 함께 넣기, 전역 언어 설정 금지, 실패를 빈 목록처럼 보이지 않기다.
- trip 의 ADR-0012 에서는 "직접 만들기 전에 디자인 시스템에 있는지 찾는다" 한 줄만 옮긴다. 나머지는 shadcn 이야기다.
- Next 안내 블록은 iidx-rank 와 scan-cropper 의 `AGENTS.md` 에 같은 내용으로 있다. 넣을지는 사용자가 정한다. 넣으면 루트에 한 번만 둔다.

**`CLAUDE.md`**

`@AGENTS.md` 한 줄. 지금 그대로 둔다.

원본: `CLAUDE.md`

고칠 점:

- 고칠 것이 없다. iidx-rank 의 `CLAUDE.md` 는 같은 한 줄이라 지운다.

**`README.md`**

레포 소개와 사이트마다 한 절. 짧게 쓴다.

원본: `apps/badge/README.md`, `apps/keyboard-studio/README.md`, `apps/luck/README.md`, `apps/resume/README.md`, `apps/blog/README.md`, `apps/iidx-rank/README.md`, `apps/scan-cropper/README.md`, `apps/scan-cropper/docs/feedback/2026-12-01-readme-reference.md`

고칠 점:

- 루트에 README 가 아직 없으므로 새로 쓴다. 사이트마다 한 줄 소개, 운영 주소, 주요 기능만 적고 설치와 실행은 공통으로 한 번만 적는다.
- 참고한 저장소와 라이선스 문구를 넣지 않는다. scan-cropper 에서 받은 사용자 지적이다. 단, iidx-rank 가 비공식 팬 프로젝트이고 KONAMI 와 무관하다는 고지는 남긴다. 이 고지는 README 에만 있다.
- iidx-rank 의 README 는 사용자가 형식을 정해 다시 쓴 것이다. 루트 README 에 합쳐도 되는지와 README 의 언어를 먼저 묻는다.
- scan-cropper 절에는 사진을 서버로 보내지 않는다는 약속과 제한을 적는다. 40MB 가 넘으면 거절하고, 긴 변 3000px 이 넘으면 거절하지 않고 줄인다. 웹앱은 사진 앱에 직접 저장할 수 없다.
- 그림은 `docs/assets/<사이트>.png` 에만 둔다. 문서를 두는 폴더가 아니라 README 그림을 두는 곳이다. iidx-rank 와 scan-cropper 는 Sharpening 적용 뒤의 화면으로 다시 찍는다.
- `apps/<앱>` 기준 명령과 옛 레포의 소스 링크는 빼고 새로 쓴다.

**`docs/HANDOFF.md`**

지금 상태, 다음 작업, 사용자에게 물을 것, 작업 규칙, 문서 지도. 세션마다 덮어쓴다.

원본: `docs/HANDOFF.md`

고칠 점:

- "사용자 지시 15개" 를 `docs/PROCESS.md` 와 같은 16개로 고친다. badge 와 luck 의 시안은 할 일이 아니라 승인을 기다리는 상태다.
- "이전부터 있던 결함은 요청 없이 고치지 않는다" 를 고친다. 뒤에 받은 지적에 따라, 옮기거나 새로 만드는 코드는 점검해서 함께 고치고 정책이 바뀌는 것만 묻는다.
- 결정 표는 결정 문서와 겹치므로 링크로 줄인다. 문서 지도는 이 계획의 새 경로로 바꾼다.
- 앱 폴더를 전제로 한 시작 방법을 앱 하나 기준으로 바꾼다. 배포 전환 절차가 `docs/PROCESS.md` 에 있다는 문장은 그 절차를 실제로 채운 뒤에 남긴다.

**`docs/PROCESS.md`**

사용자 지시 U1~U16, 작업 목록, 사이트별 확인할 점, 정하지 않은 것, 배포 전환 절차.

원본: `docs/PROCESS.md`, `apps/blog/docs/PROCESS.md`, `apps/blog/docs/memory/redesign-v2/04-plan.md`, `apps/calendar/docs/PROCESS.md`, `apps/storage/docs/PROCESS.md`, `apps/iidx-rank/docs/{DEPLOYMENT,PROCESS}.md`, `apps/iidx-rank/docs/quality-assurance/2026-10-06-audit-deferred.md`, `apps/scan-cropper/docs/PROCESS.md`, `apps/scan-cropper/docs/acknowledge/2026-12-01-pwa-seo-deployment.md`, `apps/trender/docs/PROCESS.md`, `apps/trender/docs/history/2026-09-11-hada-md-410-and-bookmark-viewed.md`, `apps/trip/docs/acknowledge/0033-roadmap-expansion-i18n-auth-community.md`, `apps/trip/docs/{HANDOFF,PROCESS,roadmap}.md`, `apps/trip/docs/quality-assurance/2026-09-10-community-editor-checklist.md`

고칠 점:

- 끝난 1~3절은 `docs/history/2026-12-23-monorepo-migration.md` 로 옮긴다. 남은 두 항목(이전 화면과 기능 비교, 연동 점검에서 찾은 문제 처리)만 4절로 올린다.
- U8 과 A1 의 파일 수는 지금 Git 목록과 다르다. A8 에서 다시 센 수로 바꾼다.
- U5 와 사이트 표의 luck 주소에 `/episode/:id` 를 더한다. keyboard-studio 줄에는 KiCad 를 서버에 넣을지를 적는다. 사이트 순서는 구조 문서와 맞춘다.
- iidx-rank 에서 옮길 할 일: 이슈 주소 교체, 없는 글과 프로필에 실제 404 를 돌려주기, 원본 수집에서 응답 본문을 끝까지 읽기, `board_post` 의 글쓴이 색인, 쓰이지 않는 업로드 정리, 화면 캡처 교체.
- scan-cropper 에서 옮길 할 일: 소스 링크 교체, 설치 화면 캡처 교체, 검색 엔진 소유 확인, 한국어와 일본어 문구의 원어민 검토, 실제 iPhone 확인.
- trip 에서 옮길 할 일: 모바일 Sheet 를 닫은 뒤의 포커스, 일정 종류 key 입력란을 보일지, 편집기 검증 문구, 댓글 수정, 약관이 바뀌었을 때의 재동의, 후기의 평점, 포인터 없이 지구본 경로를 고르는 방법, 같은 이메일의 소셜 계정 연결.
- 그 밖의 할 일: storage 의 `html lang` 을 서버에서 정하기, calendar 의 구독 토큰 재발급 화면(hub API 는 있다), calendar AI 답변의 표와 코드 블록 가로 스크롤 확인, trender 에 요약만 저장된 GeekNews 기사 다시 수집.
- trip 의 시험 데이터 정리를 할 일로 적는다. 사용자가 정한 일이지만 원본에서는 체크박스가 아니라 메모라서 빠지기 쉽다. 할 일의 제목만 적고, 실행 전에 사용자 확인을 받는다고 쓴다.
- trip 의 `roadmap.md` 에서는 현행 표와 지구본 필터의 제약만 옮긴다. 1~12절은 착수 전 계획이라 AI 무료 한도처럼 기각된 내용이 섞여 있다.
- 배포 전환 절차(D3)에는 다음을 적는다. 로그인 제공자 콘솔의 콜백 주소, better-auth 의 허용 출처, hub 의 신뢰 출처, 검색 엔진 등록, 옛 `vercel.app` 주소를 쓰는 README, 개인정보처리방침의 문구와 시행일, 이전 뒤 원본 레포에 들어간 변경, 실제 로그인과 공유 카드와 인증 메일 확인.

**`docs/ARCHITECTURE.md`**

단일 앱의 구조. 사이트별 하는 일과 도메인, 주소 규칙, hub 와의 관계, 명령, 서버 cron, 보안 헤더를 두는 곳.

원본: `docs/ARCHITECTURE.md`, `apps/blog/README.md`, `apps/iidx-rank/docs/ARCHITECTURE.md`, `apps/trip/docs/ARCHITECTURE.md`

고칠 점:

- "앱을 하나로 합치지 않는다" 는 문장, 패키지 표, `vercel.json` 표를 뺀다. 사이트 표에는 `gumyo.net` 을 더하고 `src/shared/constants/site.ts` 와 같은 값을 쓴다.
- 환경변수 표는 `docs/memory/environment.md` 로 옮기고 링크만 둔다.
- hub 의 Rust 버전은 "배포하지 않았다" 가 아니라 "운영에서는 아직 쓰지 않는다" 로 적는다.
- 새로 넣을 것: `proxy.ts` 의 주소 규칙, iidx-rank 의 곡 목록 동기화(하루 한 번)와 trip 의 AI 작업(1분마다) cron, 마이그레이션과 관리자 등록을 하는 배포 전 단계, scan-cropper 의 서비스 워커 생성, calendar 가 쓰는 CalDAV 주소.
- trip 과 iidx-rank 의 구조 문서에서는 공통 부분만 가져온다. `src` 가 없는 폴더 구조, `@/` alias, `cacheComponents`, Vercel Queue 와 cron 서술은 옮기지 않는다.

## 결정 문서

`docs/acknowledge` 에 네 개만 둔다.

**`docs/acknowledge/2026-12-25-single-app.md`**

앱 하나로 합치는 결정과 구현 방침의 정본.

원본: `docs/acknowledge/{2026-12-23-monorepo-scope,2026-12-25-single-app}.md`, `apps/trip/docs/acknowledge/0010-server-rendering-without-skeleton.md`

고칠 점:

- `2026-12-23-monorepo-scope.md` 에서 아직 유효한 결정을 합친다. 레포는 공개로 운영하고, 도메인은 사이트마다 두고, 커밋 이력은 옮기지 않고, `dev` 에 push 하고 `main` 에서 배포한다. 합친 뒤 원본을 지우고, 이 파일을 가리키던 앱 문서와 이력 문서의 링크를 고친다.
- trip 의 ADR-0010 에서 "첫 화면은 스켈레톤 없이 서버가 완성한 HTML" 이라는 사용자 결정을 옮긴다.
- 뒤에 정한 것을 더한다: 배지 그림은 hub 가 그린다, `/policy` 도 `gumyo.net` 으로 옮긴다, 사이트마다 전역 CSS 를 따로 둔다, hub 주소의 환경변수는 하나로 합친다.
- webhook 초안의 "지금 수집기의 `CrawledItem` 과 같은 항목" 을 고친다. 지금 수집기는 시간대가 없는 UTC 문자열을 만들고 webhook 은 시간대가 있는 값만 받는다. 날짜가 없는 소스가 있으므로 `publishedAt` 은 빈 값을 허용한다.
- 서버는 "서버 한 대" 로만 쓴다. 로컬에서 잰 메모리 값은 남긴다.

**`docs/acknowledge/2026-12-23-sharpening-direction.md`**

여러 사이트에 걸친 디자인 결정. 적용 순서, 팔레트와 반경, 사이트별 예외, 기각한 방법.

원본: `docs/acknowledge/2026-12-23-sharpening-direction.md`, `apps/blog/docs/acknowledge/2026-12-15-redesign-v2.md`, `apps/calendar/docs/acknowledge/2026-12-14-sharpening-redesign.md`, `apps/storage/docs/acknowledge/2026-12-14-sharpening-redesign.md`, `apps/iidx-rank/docs/acknowledge.md`, `apps/trip/docs/acknowledge/{0007,0042}-*.md`

고칠 점:

- badge 와 luck 의 시안 승인은 무효라고 적는다. 화면을 새로 디자인한다.
- 기각한 방법의 "blog, calendar, storage 다시 디자인하기" 는 "배치는 유지하고 적용하지 않은 컴포넌트만 바꾼다" 로 고친다. 세 사이트도 U7 의 대상이다.
- 사용자 결정과 구현하면서 정한 것을 나눈다. calendar 와 storage 의 결정 표는 대부분 구현 결정이다. 사용자가 정한 것은 각 문서의 "사용자 지시" 절에만 있다.
- 공통값은 팔레트 neutral, 반경 micro, 테마 system 이다. 예외는 scan-cropper(warm, 밝은 테마만), resume(토큰만, 밝은 테마 고정), iidx-rank(기본 dark), trip(reset 을 가져오지 않고 모션은 앱 설정만 따른다)이다.
- "글꼴 파일을 싣지 않는다" 는 calendar 와 storage 의 결정은 구조 문서로 대체됐다. Pretendard 와 JetBrains Mono 를 앱이 싣는다.
- 아이콘을 `lucide-react` 로 통일하면서 대체되는 결정의 이유를 나눠 적는다. storage 는 "전면 교체는 이번 범위가 아니다" 가 이유였다. calendar 의 문서에는 이유가 적혀 있지 않다.
- 이 문서가 가리키는 trip 의 ADR-0042 링크를 `docs/memory/sites/trip.md` 로 바꾼다. tarball 설치와 작업 브랜치 결정은 옮기지 않는다.

**`docs/acknowledge/2026-07-10-hub-sync-decisions.md`**

hub 연동 때 사용자가 정한 것 가운데 지금도 유효한 항목.

원본: `apps/blog/docs/acknowledge/2026-07-10-hub-sync-decisions.md`, `apps/calendar/docs/acknowledge/2026-07-10-hub-sync-decisions.md`, `apps/storage/docs/acknowledge/2026-07-10-hub-sync-decisions.md`

고칠 점:

- 같은 문서가 blog, calendar, storage 에 있다. **storage 판을 원본으로 쓴다.** 15번(storage 의 zustand 를 유지한다)이 이 판에만 있다. 15번에는 storage 에만 해당한다고 적는다.
- 남길 항목: TypeScript 5.x 유지, React Compiler 사용, AI 제공자 여러 개 지원, AI 키는 hub 가 사용자별로 암호화해 보관하고 호출도 hub 가 대신하기, 운영에 지장이 있는 보안 문제는 바로 고치기, 메이저 버전을 올리기 전에 공식 문서 확인하기, 새 기능은 구현 전에 요약 설계를 확인받기.
- 뺄 항목: 영어 커밋과 요청할 때만 push(7번, 12번), lint 에 투자하지 않기(2번의 일부), 끝난 일(8~11번).
- AI 키를 등록하는 `/manage` 는 `gumyo.net/manage` 다.

**`docs/acknowledge/2026-12-23-local-hub-gateway.md`**

로컬에서 hub 앞에 중계를 두는 결정과 기각한 방법.

원본: `docs/acknowledge/2026-12-23-local-hub-gateway.md`

고칠 점:

- 네 앱의 주소와 포트 4101~4104 를 앱 하나와 `<사이트>.localhost:3000` 으로 바꾼다. `gumyo.net` 의 관리 화면도 중계의 허용 출처에 넣는다.
- 기각한 방법 세 가지는 그대로 남긴다.

## 주제별 문서

여러 사이트에 통하는 지식이다. 사이트마다 다른 값은 표로 나눠 적는다.

**`docs/memory/sharpening-components.md`**

Sharpening 컴포넌트의 한계와 함정, 전역 연결 순서, 직접 만든 컴포넌트와 그 이유.

원본: `docs/memory/sharpening-migration.md`, `apps/blog/docs/history/2026-12-09-sharpening-first-attempt/{acknowledge,qa}.md`, `apps/blog/docs/memory/redesign-v2/{03,13}-*.md`, `apps/calendar/docs/memory/sharpening-redesign/{component-mapping,decisions,foundation-notes}.md`, `apps/storage/docs/memory/sharpening-redesign/{component-mapping,decisions,setup-plan}.md`, `apps/storage/docs/quality-assurance/2026-12-15-sharpening-redesign.md`, `apps/trip/docs/acknowledge/0042-sharpening-design-system.md`

고칠 점:

- `sharpening-migration.md` 의 이름을 바꾸고 넓힌 문서다. `@sharpening/shadcn` 과 tarball 설치 서술은 `@sharpening/core` 0.3.0 기준으로 고친다.
- `Combobox` 의 문구가 모두 고정됐다는 서술을 고친다. `placeholder`, `searchPlaceholder`, `ariaLabel` 속성이 있고, 고정된 것은 빈 결과 안내뿐이다.
- 기본 문구가 한국어인 컴포넌트를 한 목록으로 만들고, 속성으로 바꿀 수 있는 것과 없는 것을 나눈다. 빠져 있는 `Pagination`, `Command`, `DatePicker`, `Spinner`, `ImageLightbox`, `GoToTop` 을 더한다.
- calendar 와 storage 의 대응표에 있는 권장안은 옮기지 않는다. 구현하면서 뒤집힌 것이 많다. 예: storage 의 목록은 `Table` 이 아니라 `ul` 이고, 상세 패널의 기준은 768px 이 아니라 1024px 이다.
- 두 앱의 전역 CSS 예시에는 모바일 입력 규칙이 빠져 있다. 구조 문서의 `base.css` 를 기준으로 적는다.
- 더할 제약: `MediaImage` 는 불러오기 전에 투명하다, `ImageLightbox` 는 `srcSet` 을 받지 않는다, `Popover` 에 anchor 가 없다, 메뉴에 하위 메뉴와 위험 항목 모양이 없다, 본문 없는 `AlertDialog` 는 선이 겹친다, `VirtualScroll` 의 막대가 남을 수 있다, `Toaster` 에 `toastOptions` 를 넘기면 모양이 사라진다.
- 직접 만든 컴포넌트의 목록은 구조 문서의 Sharpening 대조표와 한 곳에서 관리한다. 금지 패턴 검색식의 경로는 `src` 로 바꾼다.

**`docs/memory/sharpening-layout.md`**

세로선 트랙, 선을 그리는 방법의 선택 기준, 머리줄과 행의 높이, 화면 아래 끝과 빈 칸 처리.

원본: `docs/feedback/2026-12-25-read-design-rules-to-the-end.md`, `apps/blog/docs/memory/redesign-v2/{03,05,06,08,10,11,19,20}-*.md`, `apps/calendar/docs/memory/sharpening-redesign/layout-spec.md`, `apps/storage/docs/memory/sharpening-redesign/layout-spec.md`, `apps/trip/docs/acknowledge/0042-sharpening-design-system.md`

고칠 점:

- 여러 방법이 섞여 있으므로 조건으로 정리한다. 칸 수가 정해진 격자는 `gap-px`, 겹치는 격자는 불투명한 seam 색, 마지막 줄이 빌 수 있는 격자는 칸 테두리, 옆 열보다 짧을 수 있는 목록은 `line-clip-frame.tsx` 다. calendar 의 월 격자는 열 폭 계산 때문에 `gap-px` 를 쓰지 않는다.
- 본문 폭을 막지 않는다는 규칙은 blog 에서 사용자가 정한 것이다. 공통 규칙으로 올리고 resume 과 인쇄 문서를 예외로 적는다.
- 뒤집힌 배치는 옮기지 않는다: blog 상세의 넓은 화면 열 분할, xl 에서 487px 로 나누던 선, 비율로 나눈 열.
- 이 레포에 없는 시안 도구의 명령(`bun run shots`, 선 검사)은 뺀다. 검사 기준값은 `docs/quality-assurance/verification.md` 에 둔다.
- 나란한 목록의 행 높이, 사이드바 바닥과 하단 바의 높이는 `docs/feedback/2026-12-25-read-design-rules-to-the-end.md` 의 규칙을 현행 기준으로 적는다.

**`docs/memory/nextjs.md`**

Next.js 의 렌더링, 캐시 갱신, 404 와 오류 화면, 이미지 설정, 빌드 함정.

원본: `apps/blog/docs/memory/redesign-v2/{07,13,15,17,25}-*.md`, `apps/iidx-rank/docs/CACHE.md`, `apps/iidx-rank/docs/bug/{2026-10-06-audit-fixes,2026-10-06-community-rollout}.md`, `apps/iidx-rank/docs/history/2026-10-06-audit-and-fixes.md`, `apps/scan-cropper/docs/memory/pwa-offline.md`, `apps/trender/docs/history/2026-07-02-per-page-revalidate-button.md`, `apps/trender/docs/memory/ops-and-gotchas.md`, `apps/trip/docs/acknowledge/{0010,0032}-*.md`, `apps/trip/docs/ARCHITECTURE.md`

고칠 점:

- `cacheComponents` 와 `use cache` 를 전제로 한 iidx-rank 의 서술을 `unstable_cache` 기준으로 고친다. 세션은 캐시 밖에서 확인하고, 저장한 뒤 바뀌는 번호를 캐시 키에 넣는 규칙은 그대로 옮긴다.
- 캐시를 비우는 방법을 하나로 적는다. Server Action 에서는 `updateTag`, Route Handler 에서는 `revalidateTag(tag, { expire: 0 })` 다. 화면이 보낸 태그나 경로를 그대로 받지 않고 정해 둔 목록에서 고른다.
- 기존 태그 이름은 유지한다. 새 태그와 `unstable_cache` 의 키에만 사이트 이름을 붙인다.
- 쓰지 않는 응답 본문을 처리하는 방법은 실행 위치에 따라 반대다. Next 서버의 `fetch` 에서는 `body.cancel()` 이 끝나지 않으므로 `arrayBuffer()` 로 끝까지 읽는다. 서비스 워커에서는 `cancel()` 로 닫아야 연결을 점유하지 않는다. 두 규칙을 함께 적는다.
- 404 는 스트리밍이 시작되기 전에 `notFound()` 를 불러야 한다. `loading.tsx` 가 감싼 화면에서 부르면 화면은 404 여도 상태는 200 이다. `cacheComponents` 를 켠 상태에서 `[...rest]` 로 404 를 만들면 200 이 됐다는 기록을 한 줄 남긴다.
- 이미지 설정을 옮긴다: `deviceSizes`, webp 만 쓰는 이유. `minimumCacheTTL` 31일은 옮기지 않고 기본값 4시간을 쓴다. 단일 앱에서는 모든 사이트에 함께 적용된다.
- 다음 메이저 버전에서 `cacheComponents` 가 기본이 된다는 예고를 옮긴다. U2 와 부딪치므로 올리기 전에 확인한다.
- blog 문서의 "proxy 를 두지 않는다" 와 "`output: standalone` 이 필요 없다" 는 Vercel 을 쓸 때의 판단이라 옮기지 않는다.
- `[param]` 이 든 경로를 갱신할 때는 종류를 함께 넘기고, 공개 주소가 아니라 내부 경로를 넘긴다.

**`docs/memory/frontend-pitfalls.md`**

Next.js 와 관계없는 화면 함정. 로그인 상태, 테마, 저장 순서, 모바일 스크롤, 포커스를 다룬다.

원본: `apps/storage/docs/quality-assurance/2026-12-15-sharpening-redesign.md`, `apps/iidx-rank/docs/bug/{2026-10-06-audit-fixes,2026-10-06-community-rollout}.md`, `apps/iidx-rank/docs/history/2026-10-06-native-mobile-scroll-sticky-ranks.md`

고칠 점:

- iidx-rank 의 버그 문서에서 옮길 것: better-auth 의 `isPending` 은 로그인하지 않은 상태로 탭에 돌아올 때마다 참이 된다, `next-themes` 의 값은 서버에 없으므로 아이콘은 CSS 로 바꾼다, 저장하는 동안 `Slider` 를 끄면 포커스를 잃는다, 잇따른 저장은 mutation 의 scope 로 순서를 지킨다, 길게 누른 뒤의 클릭 억제를 키보드 클릭에 적용하지 않는다, 일부만 저장할 때 서버는 생략한 필드를 보존한다.
- 모바일 스크롤에서 옮길 것: 모바일은 문서를 스크롤하고 넓은 화면만 안쪽을 스크롤한다, 고정 머리글을 감싼 `Card` 는 넘침을 막지 않는다. 실제 iPhone 의 상태 표시줄 탭은 확인하지 못했다고 적는다.
- storage 의 검증 문서에서 옮길 것: React Compiler 는 zustand 의 조회 함수 결과를 기억하므로 selector 로 구독한다, 메뉴에서 연 대화상자는 `onOpenAutoFocus` 로 첫 포커스를 준다, 첫 클릭에 모달 Sheet 를 열면 두 번째 클릭이 오버레이에 떨어진다.
- 로그인 전환을 정리하는 effect 는 화면마다 두지 않고 공용 레이아웃에 한 번만 둔다.
- 모바일 3열처럼 당시 값과 옛 파일 경로는 뺀다. Next.js 의 오류 화면과 타입 생성 이야기는 `nextjs.md` 로 보낸다.

**`docs/memory/react-forms.md`**

react-hook-form 과 React Compiler 의 충돌, 정렬 목록, 오류 표시, 저장하지 않은 변경 경고, 모바일 입력.

원본: `docs/memory/sharpening-migration.md`, `apps/blog/docs/memory/redesign-v2/07-pages-report.md`, `apps/iidx-rank/docs/COMMUNITY.md`, `apps/trip/docs/acknowledge/{0018,0019}-*.md`, `apps/trip/docs/CONVENTIONS.md`

고칠 점:

- "use no memo" 를 붙인 파일 수(13, 16, 18)는 문서마다 다르다. 수를 적지 않고 규칙만 적는다.
- 새 공통 입력은 `Controller` 로 만든다. `register()` 를 남기는 파일에는 `use no memo` 를 붙이고 저장, 수정, 다시 저장하는 시험을 둔다.
- blog 와 iidx-rank 에도 `register()` 를 쓰는 파일이 있다. 옮기기 전에 같은 결함이 있는지 재현해 본다.
- calendar 는 상태와 Zod 만 쓰는 폼이다. 공통 폼으로 바꾸되 오류를 문구 키로 넘기는 방식은 지킨다.
- `@gumyo/mobile-input` 경로는 `src/shared/styles/mobile-input.css` 로 바꾼다. 본문 12px 은 유지하고 좁은 화면의 입력창만 16px 이다.
- 정렬 목록에는 퇴장 효과를 쓰지 않는다는 규칙과 이유를 함께 옮긴다.

**`docs/memory/rich-text.md`**

본문의 저장과 표시. Tiptap JSON 의 검증과 출력, 외부 HTML 과 마크다운의 정화, 넘치는 본문 처리.

원본: `apps/iidx-rank/docs/COMMUNITY.md`, `apps/trender/docs/history/2026-07-01-prose-overflow-and-tz-filter.md`, `apps/trip/docs/acknowledge/0027-tiptap-editor-with-youtube.md`, `apps/trip/docs/ARCHITECTURE.md`, `apps/trip/docs/bug/2026-09-10-post-detail-500-on-vercel.md`, `apps/trip/docs/memory/research-2026-09-09-r2-ai-tiptap.md`

고칠 점:

- trip 은 HTML 로 바꿔 정화하고 iidx-rank 는 React 요소로 그린다. 구조 문서에 따라 iidx-rank 방식 하나로 적는다. trip 문서의 "서버에서 HTML 로 만든다" 는 결정은 대체됐다고 적는다.
- YouTube 허용 도메인과 외부 그림 허용 여부는 사이트별 옵션으로 적는다.
- Tiptap 의 고정 버전 숫자는 빼고 "모든 패키지를 같은 버전으로 둔다" 만 남긴다.
- 편집기 함정은 그대로 옮긴다: 서버로 보내기 전에 `toPlainDocument` 를 거친다, 대화상자 폼의 제출이 바깥 폼으로 퍼진다, 링크의 허용 주소는 `isAllowedUri` 로 막는다, `StarterKit` 에 링크가 이미 들어 있다.
- trender 의 넘침 처리는 지금 CSS 를 기준으로 다시 쓴다. 외부 HTML 은 원문으로 저장하고 그릴 때 정화하며, 변환은 한 곳에서만 한다.

**`docs/memory/file-upload.md`**

이미지와 파일 업로드의 검증, 저장 키, 읽는 주소, 크기 제한.

원본: `apps/blog/docs/memory/redesign-v2/12-hub-impl-recon.md`, `apps/iidx-rank/docs/COMMUNITY.md`, `apps/iidx-rank/docs/acknowledge/2026-10-06-community-features.md`, `apps/trip/docs/acknowledge/0026-r2-server-upload.md`, `apps/trip/docs/memory/research-2026-09-09-r2-ai-tiptap.md`

고칠 점:

- trip 의 파일을 읽는 방식은 ADR-0026 을 따른다.
- 서명 라이브러리는 `aws4fetch` 로 합친다. ADR-0026 의 `@aws-sdk/client-s3` 선택은 대체됐다고 적는다.
- 읽는 방식과 크기 제한은 사이트별로 적는다. trip 의 상한은 3MB 다. iidx-rank 는 `/api/files` 로 읽고 상한은 게시판 4MB, 사진 2MB 다. iidx-rank 의 저장된 글에 `/api/files` 주소가 들어 있으므로 바꾸지 않는다.
- iidx-rank 의 4MB 는 Vercel 의 본문 한도가 근거였다. 이유를 지우고 nginx 의 본문 크기를 더 크게 둔다고 적는다.
- "여행을 지워도 파일이 남는다" 는 trip 의 서술은 지난 내용이다. 지금은 정리 작업이 있다.
- blog 그림은 준비, 업로드 서버, 완료의 세 단계다. 10MB 이하이고 webp 로 바뀐다. 조사 문서의 Vercel 요금과 제한은 뺀다.

**`docs/memory/i18n.md`**

사이트별 언어, 기본 언어, 주소, 쿠키 이름과 값, 문구를 번역하는 위치, 문구 검사.

원본: `apps/storage/docs/memory/sharpening-redesign/setup-plan.md`, `apps/iidx-rank/docs/acknowledge/2026-10-05-i18n-and-anonymous-preferences.md`, `apps/iidx-rank/docs/quality-assurance/2026-10-06-ui-ux-audit.md`, `apps/scan-cropper/docs/memory/i18n.md`, `apps/trip/docs/acknowledge/0038-i18n-next-intl-routing-message-keys-and-scope.md`, `apps/trip/docs/{ARCHITECTURE,CONVENTIONS}.md`, `apps/trip/docs/memory/research-2026-09-10-mail-i18n-auth.md`

고칠 점:

- 코드에서는 `ja` 로 통일한다. resume 의 `/jp` 주소와 storage 쿠키의 기존 값 `jp` 는 받아서 바꾼다. 기본 언어와 쿠키 이름은 사이트마다 유지한다.
- storage 의 `html lang` 고정을 제약으로 옮기지 않는다. `cacheComponents` 때문에 쿠키를 읽지 못해 생긴 것이라 병합하면 이유가 없어진다. 서버에서 정하도록 바꾸는 할 일로 적는다.
- trip 의 조사 문서에 있는 "next-intl 과 proxy 를 합치는 방법" 을 넣는다. 단일 앱의 `proxy.ts` 가 사이트와 언어를 함께 다루므로 필요하다. 언어 이동 응답은 그대로 통과시키고, 언어를 뗀 경로로 로그인을 판정하고, 로그인 뒤 주소에는 언어를 남긴다.
- iidx-rank 와 trip 은 next-intl, scan-cropper 와 storage 는 화면에서 언어를 바꾸는 provider 를 쓴다. scan-cropper 는 편집 중에 주소를 바꾸지 않고 문구만 바꾼다. 사진을 잃지 않게 하려는 것이다.
- 서버 오류는 code 를 돌려주고 화면이 번역한다. trip 의 `error.*` 키는 code 로 바꾼다. 입력 검증 오류는 문구 키를 쓴다.
- trip ADR-0038 의 `typedRoutes` 서술, 없어진 파일 이름을 고친다. iidx-rank 의 언어별 용어 통일 규칙을 더한다.

**`docs/memory/auth.md`**

사이트마다 다른 로그인. hub 세션을 함께 쓰는 사이트와 자체 better-auth 를 쓰는 사이트.

원본: `apps/iidx-rank/docs/{ARCHITECTURE,E-AMUSEMENT}.md`, `apps/iidx-rank/docs/acknowledge/2026-10-07-eamusement-import-oauth.md`, `apps/iidx-rank/docs/bug/2026-10-05-signup-origin-rejection.md`, `apps/iidx-rank/docs/quality-assurance/2026-10-07-oauth-eamusement-import.md`, `apps/trip/docs/acknowledge/{0003,0004,0017,0032,0039}-*.md`, `apps/trip/cloudflare/mail-worker/README.md`, `apps/trip/docs/memory/research-2026-09-10-mail-i18n-auth.md`

고칠 점:

- 첫 절에 방식을 나눠 적는다. blog, calendar, gumyo, resume, storage 는 hub 세션이고 iidx-rank 와 trip 은 자체 인증이다. trender 는 정한 뒤에 채운다.
- 외부 로그인 절을 새로 둔다. 콜백 주소는 `BETTER_AUTH_URL` 하나에서 나온다. 이메일로 가입한 계정이 같은 이메일의 외부 로그인과 저절로 이어지지 않는 것은 의도한 동작이다. 제공자 토큰은 암호화해 저장한다. 콘솔에 등록할 항목도 여기에 적는다.
- iidx-rank 에서 다른 출처의 로그인을 넘기던 처리와 `vercel.app` 허용 출처는 출처가 하나로 줄면 필요 없다.
- trip 의 "이메일 인증 없음, 외부 로그인 없음"(ADR-0003)은 ADR-0039 로 바뀌었다. 외부 로그인으로 가입하면 사용자명이 비어 있으므로 그때의 규칙을 정해 적는다.
- trip 이 better-auth 의 `/update-user` 를 막은 결정(ADR-0032)을 유지할 규칙으로 옮긴다. 이름과 사진은 검증하는 자체 action 으로만 바꾼다.
- 요구사항으로 적을 것: 모든 가입 경로에서 약관 동의를 확인하고 버전과 함께 기록한다, 로그인 뒤 이동은 같은 출처의 경로만 허용한다, 허용 출처에 와일드카드나 요청의 Host 를 그대로 쓰지 않는다.
- 메일 조사 문서의 예시 코드는 지금 코드와 다르다. 예시는 옮기지 않고 발송 조건과 콜백 주소만 옮긴다.

**`docs/memory/seo.md`**

canonical, robots, sitemap, JSON-LD, 공유 그림, `llms.txt`, 소유 확인. 공통 원칙과 사이트별 값.

원본: `apps/blog/docs/memory/redesign-v2/14-seo-geo-research.md`, `apps/iidx-rank/docs/COMMUNITY.md`, `apps/iidx-rank/docs/acknowledge/2026-10-06-ui-decisions-seo.md`, `apps/scan-cropper/docs/memory/seo.md`, `apps/trip/docs/acknowledge/0030-seo-geo-jsonld-analytics.md`

고칠 점:

- blog 의 조사 문서는 필터 주소를 robots 로 막지 말라고 하지만 지금 코드는 막는다. 크롤러의 요청이 크게 늘어 나중에 바꾼 것이다. 지금 코드를 따르고 이유를 적는다.
- trender 는 검색 노출을 전부 막는다. 코드에만 있으므로 새로 적는다.
- `FAQPage`, `HowTo`, `SearchAction` 은 쓰지 않는다. storage 와 resume 의 sitemap 이 쓰는 `changeFrequency` 와 `priority` 도 뺀다.
- trip ADR-0030 은 채택한 답변을 JSON-LD 에 넣는다는 결정과 넣지 않았다는 구현 기록이 함께 있다. 넣지 않는 쪽이 현행이다. Vercel 통계 부분은 뺀다.
- robots, manifest, 공유 그림은 구조 문서의 route handler 기준으로 적는다. 공식 문서가 아닌 자료에서 온 항목은 그 표시를 남긴다.

**`docs/memory/hub-api.md`**

hub API 를 쓰는 쪽에서 알아야 할 계약. 응답 봉투, 오류 코드, 글 상태와 발행 규칙, 댓글, 이미지, 사이트 설정.

원본: `apps/blog/docs/memory/site-links/{01-plan-and-contract,02-profile-contract}.md`, `apps/blog/docs/memory/redesign-v2/{02,12,15,16,17,18,21,23,24}-*.md`

고칠 점:

- 권한은 베끼지 않는다. hub 저장소의 `docs/memory/endpoint-permissions.md` 를 가리킨다. 코드에서 만들어 내는 표라 그쪽이 정본이다. blog 문서의 "모두 admin 전용" 은 admin 과 editor 로 바뀌었다.
- `consumer-contracts.md` 는 hub 의 원본 브랜치에만 있다. 여기에는 요약을 남기고, 다르면 hub 의 코드를 따른다고 적는다.
- Rust hub 와 다른 옛 서술을 고친다. 검증 실패는 표준 오류 봉투로 온다. 숫자가 아닌 id 는 400 이다. 시간대가 없는 시각은 UTC 로 읽는다. `tagIds` 는 쉼표 목록만 받는다. 썸네일의 캐시는 3600초다.
- 예약 글의 임시 저장은 발행과 같은 엄격한 검사를 받는다. 발행 시각이 빈 발행 글은 예약 상태로 나온다. 내용이 바뀔 때만 수정 시각이 바뀐다.
- 검색과 댓글에는 요청 수 제한이 있다. 429 를 받았을 때의 화면 처리를 함께 적는다.
- 기본 주소는 `api.gumyo.net` 이다. 여러 문서에 남은 `hub.gumyo.net` 은 옛 값이다.
- `/site-links`, `/admin/site-links`, `/tools` 는 옛 blog 를 위한 주소다. 지금 blog 는 `/site-settings` 만 쓴다고 적는다.
- TypeScript hub 의 함수 이름, 테스트 수, 점검 스크립트, 배포 절차는 옮기지 않는다.

**`docs/memory/environment.md`**

사이트별 환경변수의 이름, 쓰임, 비웠을 때의 동작, 빌드할 때 굳는 값. 값은 적지 않는다.

원본: `docs/ARCHITECTURE.md`, `apps/keyboard-studio/README.md`, `apps/luck/README.md`, `apps/blog/README.md`, `apps/calendar/docs/PROCESS.md`, `apps/storage/docs/PROCESS.md`, `apps/iidx-rank/README.md`, `apps/trip/docs/env.md`

고칠 점:

- 이름은 구조 문서의 표를 따른다. 옛 이름은 새 이름 옆에 한 번만 적는다.
- hub 주소를 비웠을 때 blog 와 resume 은 운영 API 를, calendar 와 storage 는 로컬을 읽었다. 이제 개발 기본값은 모두 `http://localhost:9999` 이고 운영 빌드에서는 값이 없으면 실패한다.
- `docs/ARCHITECTURE.md` 의 표에 빠져 있는 storage 의 업로드 크기 상한을 더한다.
- 묶음 규칙을 적는다. trip 의 저장소 다섯 개, 외부 로그인의 두 값, 메일 세 개는 하나라도 없으면 그 기능을 끈다.
- trip 의 AI 키를 암호화하는 값은 바꾸면 저장된 키를 풀 수 없다고 적는다.
- trip 문서의 "지금 비어 있는 키" 절과 `VERCEL_*` 항목은 옮기지 않는다.

**`docs/memory/development-pitfalls.md`**

설치, 실행, 로컬 DB, 브라우저 확인에서 막혔던 점.

원본: `docs/memory/workspace-pitfalls.md`, `apps/blog/docs/acknowledge/2026-12-16-redesign-v2-implementation.md`, `apps/blog/docs/bug/2026-09-06-vercel-bun-lockfile-version.md`, `apps/blog/docs/memory/redesign-v2/25-final-review-and-real-data.md`, `apps/trender/docs/history/2026-07-01-prose-overflow-and-tz-filter.md`, `apps/trender/docs/memory/ops-and-gotchas.md`, `apps/trip/docs/acknowledge/0034-session-4-ui-corrections.md`, `apps/trip/docs/PROCESS.md`, `apps/trip/docs/quality-assurance/2026-09-10-community-editor-checklist.md`

고칠 점:

- `workspace-pitfalls.md` 의 이름을 바꾼 문서다. 격리 설치와 catalog 항목은 병합하면 필요 없으므로 뺀다.
- `bun.lock` 의 형식 1 을 유지하라는 blog 와 trip 의 규칙은 옮기지 않는다. 대신 "Bun 이 잠금 파일 형식보다 오래되면 잠금 파일을 무시한다. CI 와 이미지는 `packageManager` 와 같은 버전을 쓰고 `--frozen-lockfile` 로 설치한다" 를 적는다.
- 더할 함정: 전역 CSS 를 고쳐도 화면이 그대로면 `.next` 를 비운다. `next start` 의 프로세스 이름은 `next-server` 라 포트로 찾아 끈다. 실제 데이터로 한 번 더 빌드해 본다. `drizzle-kit push` 는 컬럼을 넓힐 때 테이블을 비우자고 제안한 적이 있어 쓰지 않는다.
- 브라우저 확인의 함정: 가려진 탭에서는 애니메이션이 멈춘다, Chrome 창의 최소 폭은 500px 이다, 로그인하지 않은 화면은 다른 주소로 열면 쿠키가 나뉜다.
- `@sharpening/core` 가 요구하는 패키지 목록에 `@sharpening/css` 와 `@sharpening/scrollbar-toc` 를 더한다.
- 화면 확인 범위는 `docs/quality-assurance/verification.md` 로 옮기고 여기서는 뺀다.

## 사이트 문서

`docs/memory/sites` 에 사이트마다 하나를 둔다. 내용이 많은 네 사이트는 나눈다. 하는 일, 외부 주소, 규칙, 결정, 함정의 순서로 적는다.

**`docs/memory/sites/gumyo.md`**

`gumyo.net` 의 관리 화면과 정책 화면, 비워 둔 루트. 새로 쓴다.

원본: `docs/PROCESS.md`, `docs/feedback/2026-12-25-read-design-rules-to-the-end.md`, `docs/quality-assurance/2026-12-23-local-hub-integration.md`, `apps/blog/docs/memory/redesign-v2/{18,24}-*.md`

고칠 점:

- hub 가 그리던 화면의 경로를 모두 적고 새 화면과 하나씩 대응시킨다. 대응이 없는 경로가 있으면 U12 가 끝난 것이 아니다. 상세 화면 8개도 여기에 든다.
- 연동 점검의 hub 화면 문제(hub-02~13, resume-09)를 새 화면의 요구사항으로 바꿔 적는다. 휴대폰 메뉴, 로그아웃 버튼, 항목별 검증 안내와 입력 유지, 빈 용량과 음수 거절, 종료가 시작보다 빠른 일정 거절, 태그와 카테고리의 길이와 중복 검사, 로그인 실패 안내다.
- 블로그 편집 규칙을 blog 와 같게 적는다. 오래된 작업본을 열 때 숨김, 공지, 댓글 설정은 공개본의 현재 값을 쓴다.
- blog 문서의 도구 관리 규칙은 구역(소개, 도구)이 생기기 전의 것이다. 순서 이동은 같은 구역 안에서만 한다. 이름 수정과 한 칸 이동은 화면 전용 경로에만 있으므로 필요한 API 로 적는다.
- 권한표는 hub 저장소의 문서를 가리키고, 화면은 역할 이름이 아니라 권한으로 버튼을 정한다.

**`docs/memory/sites/blog.md`**

blog 의 기능, 외부 주소, 본문 문법, 편집기와 예약 발행 규칙, 화면 결정, 크롤러 정책.

원본: `apps/blog/README.md`, `apps/blog/docs/PROCESS.md`, `apps/blog/docs/acknowledge/{2026-09-06-bun-migration,2026-12-16-redesign-v2-implementation}.md`, `apps/blog/docs/memory/site-links/02-profile-contract.md`, `apps/blog/docs/memory/redesign-v2/{01,04,05,06,07,08,09,10,11,13,14,15,17,19,24,25}-*.md`

고칠 점:

- 원본이 검토 순서대로 쌓여 있어 앞 문서의 값이 뒤에서 뒤집힌다. 뒤 문서와 지금 코드를 따른다. 쪽 크기는 24, 옵션 없는 본문 그림의 최대 높이는 300px, 홈의 최근 로그는 5~10개, 로그인 화면의 최근 글은 40편, 상태 메뉴는 6개다.
- `17-bblog-data-layer-contracts.md` 의 규칙을 빠뜨리지 않는다. 쿠키 없는 공개 조회와 보는 사람별 조회를 다른 파일로 나누고, 로그아웃하면 보는 사람의 조회 키 아래를 모두 지운다.
- "모든 화면이 동적" 이라는 전제와 상세의 재검증 86400초는 틀렸다. 공개 화면은 300초마다 다시 만든다. `loading.tsx` 는 글 편집 화면에만 있다.
- 소개와 도구 링크, 프로필을 상수로 적은 부분은 hub 의 사이트 설정 값으로 바뀌었다. 상세 왼쪽 패널을 고정하는 기준 높이 895px 은 링크가 네 개일 때 잰 값이므로 다시 재야 한다고 적는다.
- 날짜는 `createdAt` 이 아니라 `publishedAt` 이다. 관리자 전용 화면에 `/settings` 와 `/preview/[id]` 를 더한다.
- GA 와 GTM 은 유지한다는 사용자 결정을 적고, 켜는 조건을 Vercel 여부가 아니라 운영임을 뜻하는 환경변수로 바꾼다. 로컬 그림을 허용하는 개발용 설정은 운영에서 항상 무시돼야 한다고 적는다.
- rewrites 는 `proxy.ts` 로 옮긴다. 시안 앱(mockup)의 파일, 명령, 화면 이름은 이 레포에 없으므로 뺀다.
- 사용자의 답(R1-*, R2-*, R3-*)은 "사용자 결정" 절에 모으고 번호 대신 내용으로 적는다.

**`docs/memory/sites/calendar.md`**

calendar 의 기능, 월 격자의 불변 조건, 화면과 키보드 결정, CalDAV 와 구독 주소, AI 패널 규칙.

원본: `apps/calendar/docs/PROCESS.md`, `apps/calendar/docs/acknowledge/2026-12-14-sharpening-redesign.md`, `apps/calendar/docs/memory/sharpening-redesign/{decisions,feature-inventory,layout-spec}.md`

고칠 점:

- `layout-spec.md` 는 구현 전 설계다. 다르면 `decisions.md` 와 코드를 따른다. AI 패널을 옆에 붙이는 기준은 1280px, 사이드바 스크롤은 일반 요소, 모바일에도 내보내기가 있고, 제목은 이어지는 막대에도 나오고, 조회 실패 화면이 있다.
- "서버가 반복을 펼치므로 화면은 규칙을 몰라도 된다" 는 틀렸다. 회차마다 id 가 같아서 key 와 수정 범위에 회차 날짜와 반복 여부가 필요하다.
- "그룹을 지우면 일정은 그룹 없음이 된다" 도 틀렸다. hub 는 일정이 든 그룹의 삭제를 거절한다.
- AI 에 넘기는 일정의 조회 범위는 hub 의 상한 366일 안이어야 한다고 적는다.
- "기능을 더하지 않는다" 는 재디자인 때의 조건이라 옮기지 않는다. 아이콘은 `lucide-react` 로 바뀐다.
- 결정 번호 A-*, D-*, C-*, O-* 는 storage 에서 다른 뜻으로 쓰인다. 번호를 빼고 이름으로 적는다.

**`docs/memory/sites/storage.md`**

storage 의 기능, 화면 구조, 클릭과 상세 열기 규칙, 업로드 서버 계약, CSP.

원본: `apps/storage/docs/{PROCESS,security-audit-2026-07-10}.md`, `apps/storage/docs/acknowledge/2026-12-14-sharpening-redesign.md`, `apps/storage/docs/memory/sharpening-redesign/{decisions,feature-inventory,layout-spec,setup-plan}.md`

고칠 점:

- `layout-spec.md` 는 설계서다. 예시 코드와 문구 표는 버리고 이유만 남긴다. 파일 종류 값은 고정폭이 아니고, 정렬 메뉴에 아이콘이 없고, 미리보기 자리는 `Skeleton` 이다.
- "고치지 않는다" 로 정한 결함 여섯 개 가운데 셋은 나중 점검에서 고칠 문제가 됐다(storage-04, storage-07, storage-21). 점검 목록을 따른다.
- "자체 언어 처리를 그대로 둔다" 와 phosphor 아이콘 유지는 구조 문서로 대체됐다. 일본어 코드 `jp` 는 `ja` 로 바뀐다.
- 업로드 상한의 환경변수가 목록에서 빠져 있다. 새 이름으로 더한다.
- CSP 는 이 사이트에만 적용한다. 허용 주소마다 이유를 적는다.
- 기능 번호 F-* 는 화면 점검 도구가 쓴다. 기능 표를 줄이면 도구의 번호도 함께 이름으로 바꾼다.

**`docs/memory/sites/resume.md`**

resume 의 예외 규칙, 언어 주소, 60초 재검증, 편집 권한.

원본: `apps/resume/README.md`

고칠 점:

- 배포 절과 앱 폴더 기준 명령은 뺀다.
- Sharpening 컴포넌트를 쓰지 않는 것은 빠뜨린 것이 아니라 사용자가 정한 예외라고 적는다. 배치를 유지하고 토큰만 쓴다. 알림 영역은 공통 provider 를 쓴다.
- `/jp` 는 유지하는 주소이고 `hreflang` 은 `ja` 라고 적는다.

**`docs/memory/sites/scan-cropper.md`**

scan-cropper 의 화면 규칙, PWA 의 외부 계약, 휴대폰 저장, 산출물 생성, 결정.

원본: `apps/scan-cropper/docs/acknowledge/{2026-12-01-color-adjustments,2026-12-01-mobile-save,2026-12-01-pwa-seo-deployment}.md`, `apps/scan-cropper/docs/history/2026-12-01-performance-pwa-guide.md`, `apps/scan-cropper/docs/memory/{edge-design,i18n,mobile-saving,pwa-offline,seo}.md`, `apps/scan-cropper/docs/utils/pwa-assets.md`

고칠 점:

- `edge-design.md` 의 틀린 서술 두 개를 고친다. 저장 영역의 구분선은 왼쪽 영역의 오른쪽 선이고, 화면 폭은 최대 1600px 이다. 직접 만든 슬라이더, 탭, 색 고르기는 규칙이 아니라 U7 의 교체 대상이다.
- 고급 설정의 탭은 5개가 아니라 8개다. 언어는 저장소가 아니라 주소로 정한다. sitemap 은 6개다.
- Vercel 의 분석 도구, `prod` 브랜치, 배포 연결 이야기는 뺀다. 사용자가 정한 도메인, 작성자 표시, PWA, 검색 노출은 남긴다.
- 생성한 아이콘과 그림의 출력 경로를 `public/sites/scan-cropper` 로 바꾼다. 서비스 워커가 미리 저장하는 목록은 구조 문서의 기준을 따른다.
- 화면의 갱신일과 검색용 갱신일이 따로 있다. 상수 하나에서 나오게 한다고 적는다.
- 앞에서 말하는 E2E 스크립트는 레포에 없다. 실행 방법 대신 확인할 시나리오를 `verification.md` 에 둔다.

**`docs/memory/sites/scan-cropper-image-pipeline.md`**

이미지 디코딩, 원근 보정, 색 보정, 내보내기의 처리 순서와 수치, 형식별 표, 라이선스.

원본: `apps/scan-cropper/README.md`, `apps/scan-cropper/docs/history/{2026-12-01-format-expansion,2026-12-01-initial-scanner}.md`, `apps/scan-cropper/docs/memory/{color-adjustments,export-pipeline,image-decoding,mobile-performance,reference-algorithm}.md`

고칠 점:

- 형식 표가 README 와 두 문서에 나뉘어 있다. 표 하나로 합치고 나중에 추가한 SVG, SVGZ, TGA, PNM, QOI, HDR 을 넣는다. "SVG 는 제외" 는 옛 문장이다.
- "캔버스를 상태에 넣지 않는다" 는 지금 코드와 다르다. 불러온 원본은 상태에 있고 결과 픽셀만 밖에 둔다.
- 제한은 요구사항으로 적는다. 압축된 SVG 는 푸는 동안 크기를 세어 상한을 넘으면 멈춘다. 상한을 넘은 파일은 형식과 관계없이 같은 오류 코드를 준다.
- 라이선스 항목을 남긴다. HEIC 변환 패키지 안의 `libheif` 는 LGPL 이라 고지 방법을 정해야 하고, 참고한 알고리즘 저장소에는 라이선스 파일이 없다. 고지는 README 가 아닌 곳에 둔다.
- 문서의 그림은 디자인을 바꾸기 전 화면이라 옮기지 않는다.

**`docs/memory/sites/keyboard-studio.md`**

keyboard-studio 의 공유 링크 형식, 기판 그림의 조건, 생성 파일.

원본: `apps/keyboard-studio/README.md`

고칠 점:

- 앱 폴더와 alias 를 두 곳에 등록하는 절차, `/docs` 를 무시하는 설정 이야기는 뺀다.
- KiCad 를 찾는 순서의 환경변수 이름을 새 이름으로 바꾼다. 서버에 설치할지는 정해지지 않았다. 설치하지 않으면 그림 주소는 503 이고 화면이 안내한다고 적는다.
- WebGL 이 없을 때의 문제는 `known-issues.md` 에만 적는다.

**`docs/memory/sites/iidx-rank.md`**

iidx-rank 의 주소, 난이도표와 커뮤니티 규칙, 캐시 키와 태그, 화면 결정, 곡 목록 동기화, 관리자 지정.

원본: `apps/iidx-rank/README.md`, `apps/iidx-rank/docs/{ARCHITECTURE,CACHE,COMMUNITY,DEPLOYMENT,PROCESS,acknowledge}.md`, `apps/iidx-rank/docs/acknowledge/{2026-10-05-i18n-and-anonymous-preferences,2026-10-06-admin-bootstrap-and-lamp-cycle,2026-10-06-community-features,2026-10-06-ui-decisions-seo}.md`, `apps/iidx-rank/docs/feedback/2026-10-05-checker-density.md`, `apps/iidx-rank/docs/history/{2026-10-05-auth-i18n-preferences-loading,2026-10-05-logo-lamp-grade,2026-10-06-sticky-layer-bottom-spacing-daily-sync}.md`

고칠 점:

- 가장 최근 화면 결정(2026-10-29)이 `PROCESS.md` 에만 있다. 현행 규칙으로 옮긴다: 모바일 5열, 카드 글자 6px, 난이도 색 제거와 곡명 앞의 `[L]`, 깜빡이지 않는 두 색 램프, 미플레이는 표시 없음, 밝은 테마의 HARD 색을 `#d4d4d4` 로 둔 이유, 기본 테마 dark.
- 다른 문서의 옛 값은 옮기지 않는다: 모바일 3열, 로고 불투명도 70%, 램프 깜빡임, 난이도 색 테두리, 곡 수와 문구 수.
- 이력에만 있는 현행 규칙 두 개를 가져온다. 화면 레이어의 순서(램프 10, 도구 줄 20, 랭크 머리글 30, 스크롤 표시 40, 대화상자 50)와 계정 정리 스크립트의 쓰는 법이다. 대화상자의 50 은 디자인을 바꾸기 전 값이라 다시 확인한다.
- 없는 글과 프로필이 200 을 주는 것은 규칙이 아니다. `cacheComponents` 때문에 남겨 둔 것이므로 그렇게 표시하고, 실제 404 로 바꾸는 할 일을 `docs/PROCESS.md` 에 둔다.
- 캐시 절을 `unstable_cache` 기준으로 고치고, 표에서 빠진 사용자 목록과 sitemap 의 캐시를 더한다. 매일 도는 동기화는 서버 cron 으로 적는다.
- 대표 주소는 `https://iidx.hyns.dev` 하나다. 확인이 필요하다는 옛 문장과 `vercel.app` 출처 처리는 뺀다.
- 관리자 지정은 요구사항으로 적는다. 가입을 마친 계정에만 스크립트로 역할을 준다.
- 원본이 존댓말이다. 평서문으로 바꾼다.

**`docs/memory/sites/iidx-rank-eamusement.md`**

브라우저 익스텐션과 함께 지키는 가져오기 계약, 곡명 보정, 기각한 수집 방법.

원본: `apps/iidx-rank/docs/E-AMUSEMENT.md`, `apps/iidx-rank/docs/acknowledge/{2026-10-07-eamusement-import-oauth,2026-10-29-eamusement-web-collection,2026-11-03-eamusement-title-matching}.md`

고칠 점:

- 거의 그대로 옮긴다. 구현이 다르면 이 문서를 먼저 고치고 코드를 고친다는 규칙도 남긴다.
- 직접 저장하면 출처가 항상 바뀐다는 문장을 고친다. 램프나 등급이 바뀔 때만 바뀐다. 응답 예시에 빠진 `changes` 를 더한다.
- 곡명 보정 규칙이 두 문서에 있다. 계약 문서 쪽에 한 번만 적고, 원인 분류표는 결정 절에 둔다.
- 운영 출처 두 개를 전제로 한 문장은 하나로 줄인다. 빌드할 때 마이그레이션을 돌린다는 문장은 뺀다.
- 문서를 옮기면 익스텐션 저장소에서 이 문서를 가리키는 링크도 확인한다.

**`docs/memory/sites/trip.md`**

trip 의 주소와 권한, 화면 규칙, 편집기와 뷰어, 지구본, 커뮤니티, AI 작업, 인쇄, 약관.

원본: `apps/trip/docs/acknowledge/{0001,0003,0005,0006,0007,0008,0010,0011,0014,0015,0016,0017,0020,0021,0022,0024,0025,0028,0029,0030,0032,0033,0034,0035,0036,0037,0039,0040,0042}-*.md`, `apps/trip/docs/ARCHITECTURE.md`, `apps/trip/docs/legal/README.md`, `apps/trip/docs/memory/research-2026-09-09-r2-ai-tiptap.md`, `apps/trip/docs/quality-assurance/2026-09-13-print-visibility-checklist.md`

고칠 점:

- 문서 끝에 옛 ADR 번호와 새 위치의 대응표를 둔다. 번호로 다른 문서를 가리키는 문장이 많다.
- **ADR-0029 는 유효한 제품 결정이다.** 사용자 키만 쓰고, 키는 암호화해 저장하고, 일정 수정은 제안과 승인을 거치고, 모델 목록은 제공자의 공식 API 만 쓴다. 바뀐 것은 Vercel Queues 로 실행하던 부분뿐이다.
- 실행 방식은 새로 적는다. 서버 안에서 대기열 테이블로 처리하고, 끝난 뒤에 완료로 기록한다. 60초 뒤 다시 시도, 최대 3회, 작업 임대, 결과는 한 번만 저장하는 규칙을 지킨다. 조사 문서의 AI 절도 함께 옮긴다.
- 뒤 결정으로 바뀐 것은 최신 결정만 적는다. 신고와 차단, 채택 변경, 소프트 삭제는 0037, 배경과 선은 0042, 출발 공항은 0035 가 현행이다. 0028, 0032 의 해당 문장은 옮기지 않는다.
- 오사카 예시 여행은 모델 예시로 바뀌었다. shadcn, 셀 모양 버튼, 배경 세 단계, 오래된 폴더 이름도 옛 내용이다.
- 인쇄 규칙은 검사 문서에만 있다. 결정으로 옮기고 문체를 맞춘다.
- 약관과 방침은 화면 문구를 원본으로 둔다. 초안 6개는 화면 문구와 다르고 항목이 적다. 문구를 고치면 버전 상수도 올린다. 문구가 약속하는 기능과 저장하는 정보의 목록이 실제와 맞아야 한다고 적는다.
- `next build --webpack` 을 쓰는 이유를 옮긴다. 번들러는 구조 문서의 3단계에서 정한다.

**`docs/memory/sites/trip-data-model.md`**

trip 의 테이블, 관계, 마이그레이션 규칙, 데이터 모델 결정.

원본: `apps/trip/docs/acknowledge/{0002,0004,0016,0020,0025,0035}-*.md`, `apps/trip/docs/HANDOFF.md`, `apps/trip/docs/memory/data-model.md`

고칠 점:

- 스키마 경로와 명령을 `src/shared/trip/server/db/` 와 `drizzle/trip` 기준으로 바꾼다. 마이그레이션 번호가 겹치지 않게 하는 방법은 구조 문서를 따른다.
- 테이블과 규칙만 옮긴다. 마이그레이션 `0009` 는 원래 없는 번호라고 적는다.
- 규칙은 남긴다. 컬럼을 더하는 변경은 먼저 적용하고, 지우는 변경은 적용한 직후에 배포한다. `drizzle-kit push` 는 쓰지 않는다. 테이블의 `trip_` 접두사와 쿠키 접두사는 바꾸지 않는다.

**`docs/memory/sites/trip-developer-api.md`**

외부에 공개한 `/api/v1` 의 계약과 토큰 결정.

원본: `apps/trip/docs/acknowledge/0041-developer-api-and-personal-access-tokens.md`, `apps/trip/docs/developer-api.md`

고칠 점:

- 본문 한도를 하나로 맞춘다. 계약 문서와 코드는 1,000,000바이트이고 ADR-0041 과 OpenAPI 명세는 1 MiB 다. 문서는 1,000,000바이트로 적고 명세를 고치는 일은 `known-issues.md` 에 둔다.
- 요청 제한은 고정 구간 방식이다. ADR-0041 의 근거에 적힌 슬라이딩 방식 권고와 구분해 적는다.
- 물결표가 두 번 들어가 취소선으로 보이는 범위 표기를 고친다. 파일 저장소의 설명은 여기에 적지 않고 `docs/memory/file-upload.md` 를 가리킨다.

**`docs/memory/sites/trender.md`**

trender 의 화면 구성, 리포트 기간, 사용자 결정, 꺼 둔 기능, 검색 노출 차단.

원본: `apps/trender/docs/PROCESS.md`, `apps/trender/docs/memory/ops-and-gotchas.md`

고칠 점:

- 스택과 배포 서술, 요청할 때만 커밋한다는 규칙은 뺀다. 소스는 21개가 아니라 20개다.
- 리포트 메뉴를 숨긴 것은 사용자 결정이었는데 지금 화면에는 다시 있다. 둘지 말지를 정한 뒤 적는다.
- 읽음 기록은 로그인한 사용자만 남긴다. 비로그인 요청은 무시하지 않고 401 을 준다.
- 기사는 발행 시각으로 정렬한다. 화면의 9시간 보정은 DB 를 hub 로 옮기면 없앤다고 적는다.
- 화면의 캐시 갱신 버튼을 유지하면 대상은 정해 둔 목록에서만 고르고 권한을 확인한다고 요구사항으로 적는다.

**`docs/memory/sites/trender-sources.md`**

소스 20개의 주소, 언어, 본문을 얻는 방법, 소스별 함정. 외부 수집기를 다른 레포에 두면 함께 옮긴다.

원본: `apps/trender/docs/history/2026-06-session.md`, `apps/trender/docs/memory/ops-and-gotchas.md`, `apps/trender/docs/sources.md`, `apps/trender/docs/parsing/*`

고칠 점:

- 소스마다 파일 하나이던 것을 표 하나와 소스별 짧은 절로 합친다. 방식 이름은 코드의 이름으로 통일한다. hub 의 `providerId` 와 지금 DB 에 저장된 값의 짝을 표에 더한다.
- 카카오테크의 "전문을 얻을 수 없다" 는 결론은 틀렸다. 기사 HTML 에 든 데이터에서 본문을 꺼낸다.
- はてな 는 본문을 얻지 못하면 건너뛰지 않고 요약을 저장한다. Qiita 의 조건은 `stocks:>30`, 한 번에 20개다. Publickey 는 본문 요소를 먼저 고르고 바깥 요소는 없을 때만 쓴다.
- 구현되지 않은 것은 "수집기 요구사항" 절에 모은다: 요청의 시간 제한, 429 재시도, 여러 쪽 기사 잇기, 소스에 붙는 안내 문구 제거, 미러 피드가 멈췄을 때의 알림, 본문을 얻지 못했을 때의 기록.
- 주소 끝의 `#` 뒤를 떼려면 이미 저장된 행도 함께 고친다. 그러지 않으면 같은 글이 다시 들어온다. 요즘IT 는 날짜가 없고 본문이 두 번 이스케이프돼 있다.
- 소스별 절에는 주소, 형식, 본문을 얻는 방법, 함정만 적는다.

**`docs/memory/sites/trender-hub-schema.md`**

trender 의 DB 를 hub 로 옮기는 스키마 스펙(U9).

원본: `docs/acknowledge/2026-12-25-single-app.md`, `apps/trender/docs/db/legacy-schema.md`, `apps/trender/docs/memory/ops-and-gotchas.md`, `apps/trender/docs/utils/backfill/README.md`

고칠 점:

- 본문은 U9 의 스펙이고, 여기 적은 원본은 근거로만 쓴다. 구조의 원본은 introspection 결과가 아니라 `entities/db/schema.ts` 다.
- 스펙에 꼭 들어갈 것: 기사와 리포트의 id 보존, 기업이 빈 값일 때도 중복을 막는 유일 키, KST 로 저장된 수집 시각을 UTC 로 변환, `providerId` 와 소스 행의 짝, 시간대가 있는 발행 시각, 빈 발행 시각 허용. 본문의 HTML 과 마크다운은 화면이 앞부분을 보고 가리므로 칸을 따로 두지 않는다.
- 옮기지 않는 것: 잠금 테이블, 소스 통계와 승격 단계. 북마크와 리포트 항목이 기사 id 를 쓰므로 순서를 정해 옮긴다.
- 백필 문서에서는 리포트의 생성 시각이 실제 시각이 아니라는 점과 항목이 없는 리포트가 있을 수 있다는 점만 옮긴다.

**`docs/memory/sites/badge.md`**

badge 의 공개 주소와 파라미터, 다른 이름, 기본값, 비교용 배지 6개, hub 로 넘길 때 맞출 점.

원본: `docs/quality-assurance/2026-12-25-badge-rendering.md`, `apps/badge/README.md`

고칠 점:

- Hono 와 배포 산출물, 캐시 환경변수 설명은 뺀다. 운영 주소는 `badge.hyns.dev` 이고 README 들은 옛 `vercel.app` 주소를 부른다고 적는다.
- hub 와 다른 점을 적는다. hub 에는 `bgColor`, `textColor`, `cIcon` 이 없고, 글자와 크기를 생략했을 때의 결과가 다르고, ICO 와 http 아이콘을 받지 않는다. 지금 `/api/image` 의 동작이 기준이다.

**`docs/memory/sites/luck.md`**

luck 의 공개 주소, 회차 채우기, 요청 제한, DB, 출현 횟수 기준.

원본: `apps/luck/README.md`

고칠 점:

- 서버에서 React 를 그리는 방식과 최근 10회 표는 새 시안으로 바뀐다. 번호별 출현 횟수는 최근 20회 기준이고 보너스 번호를 뺀다.
- 유지할 주소에 `/episode/:id` 를 넣는다. 분당 60회 제한은 nginx 로 옮긴다고 적는다.
- DB 를 만드는 방법은 `drizzle/luck` 의 기준 마이그레이션으로 바꾼다.

## 버그 기록

다시 겪을 수 있는 원인만 남긴다. 고치지 않은 문제는 `known-issues.md` 에 둔다.

**`docs/bug/2026-12-23-hub-mysql-auth.md`**

hub 가 MySQL 에 접속하지 못한 원인과 해결.

원본: `docs/bug/2026-12-23-hub-mysql-auth.md`

고칠 점:

- 지금 자리에 둔다. 연동 점검의 hub-01 과 겹치므로 상세는 이 파일에만 둔다.
- 남은 두 항목은 hub 쪽 할 일이라고 적는다.

**`docs/bug/2026-09-06-editor-undo-undefined.md`**

편집기 되돌리기에서 `undefined` 가 들어간 원인, 지킬 규칙, 재현 시나리오.

원본: `apps/blog/docs/bug/2026-09-06-editor-undo-undefined.md`, `apps/blog/docs/utils/editor-history-repro-harness.md`

고칠 점:

- 파일 이름을 지금 것으로 바꾼다: `use-editor-history.ts`, `use-keyboard-handler.ts`. 되돌리기 가능 여부는 이제 상태로도 둔다.
- 시험 도구 문서는 옛 함수를 불러 실행되지 않는다. 시험하는 방법 세 줄과 확인할 시나리오 세 개만 합친다. 자동 테스트로 만들 후보라고 적는다.

**`docs/bug/2026-07-10-calendar-event-range.md`**

calendar 의 일정 범위와 그룹이 사라지던 문제의 원인.

원본: `apps/calendar/docs/bug-hunt-2026-07-10.md`

고칠 점:

- 해결된 것만 남긴다. 고치지 않은 BUG-6, BUG-7 은 `known-issues.md` 로 보내고 BUG-5 는 calendar-11 과 같다.
- 근거를 Rust hub 기준으로 바꾼다. 종일 일정의 종료일은 hub 에서 하루 뒤이고 화면에서 하루를 뺀다는 사실을 적는다. 기각한 가설 두 건도 한 줄씩 남긴다.

**`docs/bug/2026-12-18-libsql-sqlite-busy.md`**

libSQL 트랜잭션이 읽기만 해도 쓰기 잠금을 잡아 `SQLITE_BUSY` 가 난 원인.

원본: `apps/iidx-rank/docs/bug/2026-12-18-catalog-sqlite-busy.md`

고칠 점:

- 제목에 iidx-rank 를 적고 Vercel Preview 이야기는 배경으로만 남긴다. 여러 조회를 한 시점으로 읽을 때는 `db.batch` 를 쓴다.

**`docs/bug/2026-09-09-trip-editor-forms-and-print.md`**

trip 의 편집기 저장 누락, 행 누적, 어두운 인쇄, 배포 직후 공개 화면 500 의 원인.

원본: `apps/trip/docs/bug/2026-09-09-editor-forms-and-print.md`

고칠 점:

- 폼 원인은 `react-forms.md` 를 가리키고 파일 수는 뺀다. 인쇄는 전용 화면으로 바뀌어 옛 해결책은 지난 내용이다.
- 캐시 형태가 바뀌면 버전 상수를 올린다는 규칙은 남긴다. 서버의 디스크 캐시에서도 같은지 확인할 항목으로 적는다.

**`docs/bug/2026-09-10-trip-post-detail-500.md`**

jsdom 이 ESM 패키지를 불러 trip 의 글 상세가 500 이 난 원인과 버전 고정 이유.

원본: `apps/trip/docs/bug/2026-09-10-post-detail-500-on-vercel.md`

고칠 점:

- 고정한 이유는 Vercel 실행 환경이다. 본문 출력을 `rich-text-content.tsx` 로 바꾸면 jsdom 이 필요 없어진다고 적는다.
- `dompurify` 의 버전 숫자는 지금 값과 다르다. 고치거나 뺀다. `happy-dom` 은 정화에 쓰지 않는다는 결론은 남긴다.

**`docs/bug/2026-07-01-trender-published-at-timezone.md`**

trender 의 발행 시각이 9시간 밀린 원인, 소스별 시간대 처리, 보정 조건.

원본: `apps/trender/docs/history/{2026-06-30-lang-segmentation-tz,2026-07-01-prose-overflow-and-tz-filter}.md`

고칠 점:

- 2026-06-30 기록의 "UTC 로 저장된다" 는 다음 날 기록에서 틀린 것으로 정정됐다. 정정된 내용만 옮긴다.
- 보정은 판별 조건만 옮긴다. 발행과 수집의 차이가 6시간 미만인 행이다. hub 로 옮기기 전에 남은 행이 있는지 확인한다.

**`docs/bug/2026-09-11-trender-geeknews-410.md`**

GeekNews 의 본문이 요약만 저장된 원인과 해결.

원본: `apps/trender/docs/history/2026-09-11-hada-md-410-and-bookmark-viewed.md`

고칠 점:

- 거의 그대로 옮긴다. `.md` 주소는 없어졌고 브라우저 UA 가 필요하다. 실패를 조용히 요약으로 대신해 늦게 알았다는 교훈을 남긴다.

## 지적 기록

지적 1건에 파일 1개를 유지한다. 지금 있는 12개를 모두 옮기고 하나를 새로 만들어 13개다. 뒤에 바뀐 값은 본문에 바뀌었다고 적는다.

**`docs/feedback/2026-09-09-trip-viewer-visual.md`**

trip 뷰어의 시각 지적.

원본: `apps/trip/docs/feedback/2026-09-09-viewer-visual-feedback.md`

고칠 점:

- 정보가 없는 3D 와 모션을 넣지 않는다는 지적만 현행 규칙이다. 테두리 대신 배경으로 영역을 나눈다는 규칙은 1px 선으로 대체됐다고 본문에 적는다.

**`docs/feedback/2026-09-10-verify-once.md`**

검증을 한 번만 하라는 지적. 새 파일이다.

원본: `apps/trip/docs/acknowledge/{0031,0036}-*.md`

고칠 점:

- 구현하면서 검사를 끝냈으면 별도의 리뷰와 실측 단계를 두지 않는다. 보지 않은 것은 이유와 함께 검증 문서에 적는다.
- blog 의 검증 시간 지적과 합치지 않는다. 그쪽은 마지막에 전체 검사를 한 번 하라는 내용이다. ADR-0031 의 모델 배분과 도구 금지, 병합과 push 절차는 옮기지 않는다.

**`docs/feedback/2026-10-05-checker-density.md`**

난이도표의 밀도 지적.

원본: `apps/iidx-rank/docs/feedback/2026-10-05-checker-density.md`

고칠 점:

- 모바일 최소 3열은 뒤에 사용자가 5열로 바꿨다고 본문에 적는다. 이 화면에만 적용한다는 범위도 남긴다.

**`docs/feedback/2026-10-06-sidebar-user-list.md`**

사이드바에는 길이가 변하는 목록을 두지 않는다는 지적.

원본: `apps/iidx-rank/docs/feedback/2026-10-06-sidebar-user-list.md`

고칠 점:

- 그대로 옮긴다. 관리 화면 시안에도 적용한다.

**`docs/feedback/2026-12-01-layout-regressions.md`**

배치 회귀 지적.

원본: `apps/scan-cropper/docs/feedback/2026-12-01-layout-regressions.md`

고칠 점:

- 클래스 값은 지금 코드와 다르므로 빼고 원칙만 남긴다.

**`docs/feedback/2026-12-01-readme-reference.md`**

README 형식 지적.

원본: `apps/scan-cropper/docs/feedback/2026-12-01-readme-reference.md`

고칠 점:

- 대상을 레포의 README 로 넓힌다. iidx-rank 의 비공식 고지는 이 규칙의 대상이 아니라고 적는다.

**`docs/feedback/2026-12-16-collinear-lines-and-user-viewport.md`**

세로선 정렬과 사용자 화면 크기 지적.

원본: `apps/blog/docs/feedback/2026-12-16-collinear-lines-and-user-viewport.md`

고칠 점:

- 원인을 적은 문서의 링크를 `sharpening-layout.md` 로 바꾼다. 검사 도구가 이 레포에 없다고 적는다.

**`docs/feedback/2026-12-16-verification-time.md`**

검증에 시간을 너무 쓴다는 지적.

원본: `apps/blog/docs/feedback/2026-12-16-verification-time.md`

고칠 점:

- 적용 범위를 "이 재디자인의 남은 묶음" 에서 모든 작업으로 넓힌다.

**`docs/feedback/2026-12-17-body-image-default-height.md`**

본문 그림의 기본 크기 지적.

원본: `apps/blog/docs/feedback/2026-12-17-body-image-default-height.md`

고칠 점:

- 비교 기준이던 브랜치가 이 레포에 없다고 적는다.

**`docs/feedback/2026-12-23-import-alias.md`**

상대 경로 import 지적.

원본: `docs/feedback/2026-12-23-import-alias.md`

고칠 점:

- workspace 경계 이야기를 사이트 폴더 경계로 바꾼다.

**`docs/feedback/2026-12-25-main-content-first.md`**

화면에 온 이유인 내용을 가장 크게 두라는 지적.

원본: `docs/feedback/2026-12-25-main-content-first.md`

고칠 점:

- 그대로 둔다.

**`docs/feedback/2026-12-25-read-design-rules-to-the-end.md`**

디자인 규칙을 끝까지 읽으라는 지적.

원본: `docs/feedback/2026-12-25-read-design-rules-to-the-end.md`

고칠 점:

- 그대로 둔다. 관리 화면, badge, luck 시안에 바로 적용된다.

**`docs/feedback/2026-12-25-refactor-not-relocate.md`**

옮기기만 하지 말고 점검하고 고치라는 지적.

원본: `docs/feedback/2026-12-25-refactor-not-relocate.md`

고칠 점:

- 그대로 둔다.

## 작업 이력

무엇을 언제 왜 했는지만 짧게 남긴다. 자세한 내용은 Git 이력에 있다.

**`docs/history/2026-12-23-monorepo-migration.md`**

원본 레포와 원본 커밋 표, 이전하면서 달라진 화면.

원본: `docs/PROCESS.md`, `docs/history/2026-12-23-monorepo-migration.md`

고칠 점:

- 표는 그대로 둔다. 전환 전까지 원본에 들어간 변경을 찾는 유일한 근거다.
- "하나로 합치지 않기로 했다" 는 당시 기록에 바뀐 결정의 링크를 붙인다. `docs/PROCESS.md` 1~3절의 끝난 일을 덧붙이고, 합쳐진 범위 문서의 링크를 고친다.

**`docs/history/2026-12-sharpening-redesigns.md`**

blog, calendar, storage 의 재디자인 연표와 폐기한 첫 시도의 실패 이유.

원본: `apps/blog/docs/PROCESS.md`, `apps/blog/docs/acknowledge/2026-12-15-redesign-v2.md`, `apps/blog/docs/history/2026-12-09-sharpening-first-attempt/acknowledge.md`, `apps/blog/docs/memory/redesign-v2/{04,07,08}-*.md`, `apps/calendar/docs/PROCESS.md`, `apps/calendar/docs/history/2026-12-15-sharpening-redesign.md`, `apps/storage/docs/PROCESS.md`, `apps/storage/docs/history/2026-12-15-sharpening-redesign.md`

고칠 점:

- 세 앱의 작업 기록을 한 문서로 합친다. 커밋 표, 모델 배분, Vercel 병합 절차는 뺀다.
- 첫 시도의 실패 이유는 새 화면을 만들 때 쓰는 점검표로 적는다. 내용 없는 왼쪽 레일, 발췌 없는 카드, 빈 칸이 남는 격자, 데이터 없는 통계, 보는 사람의 정보를 글쓴이처럼 보인 프로필이다.
- calendar 이력의 1024px 은 뒤에 1280px 로 바뀌었다. blog 의 작업 9 와 10 은 번호가 두 번씩 쓰였으므로 번호 대신 이름으로 적는다.

**`docs/history/iidx-rank.md`**

iidx-rank 의 작업 연표.

원본: `apps/iidx-rank/docs/PROCESS.md`, `apps/iidx-rank/docs/history/{2026-10-05-auth-i18n-preferences-loading,2026-10-05-compact-cards-modal-controls,2026-10-05-implementation,2026-10-05-logo-lamp-grade,2026-10-06-community-features,2026-10-06-sticky-layer-bottom-spacing-daily-sync,2026-10-07-oauth-eamusement-import,loading-and-collapsed-sidebar,production-daily-sync-rank-sections}.md`

고칠 점:

- 작업마다 두세 줄로 줄인다. 측정값과 옛 레포의 커밋 번호는 뺀다. 지우는 이력 문서도 여기에 한 줄씩 남긴다.
- 가져오기가 `/import` 화면을 거치도록 바뀐 일이 이력에 없다. 더한다.

**`docs/history/scan-cropper.md`**

scan-cropper 의 작업 연표. 작업마다 한 줄이다.

원본: `apps/scan-cropper/docs/PROCESS.md`, `apps/scan-cropper/docs/history/{2026-12-01-color-adjustments,2026-12-01-curves-color-mixer,2026-12-01-format-expansion,2026-12-01-format-support,2026-12-01-i18n-save-loupe,2026-12-01-initial-scanner,2026-12-01-mobile-save,2026-12-01-performance-pwa-guide,2026-12-01-pwa-seo-vercel,2026-12-01-selective-parametric-performance,2026-12-01-ui-formats-followup,2026-12-01-ui-refinements}.md`

고칠 점:

- "히어로 여백과 특징 행 정리" 는 이력 파일이 없고 `PROCESS.md` 에만 있다. 한 줄로 더한다.
- 탭 수, 머리글 높이, 언어 저장 방식은 뒤에 바뀌었다. 당시 값은 적지 않는다.

**`docs/history/trender.md`**

trender 의 작업 연표와 2026-07-05 에 AI 기능을 끈 결정.

원본: `apps/trender/docs/{PROCESS,ai}.md`, `apps/trender/docs/history/{2026-06-29-report-depth,2026-06-30-lang-segmentation-tz,2026-06-session,2026-07-02-per-page-revalidate-button}.md`, `apps/trender/docs/utils/backfill/README.md`

고칠 점:

- AI 기능은 2026-07-05 에 사용자가 끄기로 했다고 적는다. 다시 켤 때는 제공자의 공식 API 키를 쓴다. 이것은 사용자 결정이 아니라 권장 사항으로 적는다. 결정과 날짜만 옮기고 호출 방식의 설명은 어느 문서에도 옮기지 않는다.
- 날짜 처리의 옛 서술은 버그 기록을 가리킨다. 리포트를 직접 지우지 않는다는 사용자 요구를 함께 적는다.

**`docs/history/trip.md`**

trip 의 작업 연표.

원본: `apps/trip/docs/PROCESS.md`, `apps/trip/docs/history/*`

고칠 점:

- 이력에서 빠진 일을 더한다: 9월 12일의 AI 와 개발자 API, 9월 13일의 인쇄 전용 화면.
- 적용하지 않았다고 적힌 마이그레이션은 이미 적용됐다. 테스트 수와 에이전트 실행 기록은 뺀다.

## 검증 문서

**`docs/quality-assurance/known-issues.md`**

고칠 문제의 단일 목록.

원본: `docs/quality-assurance/{2026-12-23-local-hub-integration,2026-12-23-migration-checks}.md`, `apps/calendar/docs/bug-hunt-2026-07-10.md`, `apps/calendar/docs/memory/sharpening-redesign/feature-inventory.md`, `apps/storage/docs/memory/sharpening-redesign/{decisions,feature-inventory}.md`, `apps/storage/docs/quality-assurance/2026-12-15-sharpening-redesign.md`, `apps/iidx-rank/docs/quality-assurance/{2026-10-06-audit-deferred,2026-10-06-ui-ux-audit,2026-10-07-oauth-eamusement-import}.md`, `apps/scan-cropper/docs/memory/{i18n,image-decoding}.md`

고칠 점:

- 연동 점검의 번호와 고치는 방법을 그대로 가져온다. 번호를 바꾸지 않으므로 다른 작업 문서가 적은 번호도 그대로 통한다. 해결된 hub-01 과 calendar-07 은 뺀다. hub 의 화면 문제는 고칠 문제가 아니라 `sites/gumyo.md` 의 요구사항이다.
- calendar 와 storage 의 기능 목록에 있는 결함은 재디자인 전에 적은 것이다. 이미 고친 것은 옮기지 않는다. calendar 의 O-02, O-06, O-07, O-11, O-12, O-15, O-16, O-18, O-19 와 storage 의 S-01, S-02, S-09, S-12, S-16, S-20, S-32, S-34 다. S-09 에서 남은 부분은 storage-11 이다.
- 루트 번호와 같은 것도 다시 적지 않는다. calendar 는 O-01, O-05, O-14, O-22, BUG-5, storage 는 S-03, S-08, S-11, S-15, S-17, S-19, S-22, S-29 다.
- 새 번호를 줄 calendar 항목: 종일 여부 없이 종료일을 보내면 하루가 줄어든다(BUG-6), 달을 바꾸는 동안 이전 달이 사라진다(BUG-7, O-04 와 같다), 보이지 않는 선택이 남는다(O-08), 방향키로 달을 넘어도 화면이 그대로다(O-09), 터치로 끌 때의 위치 계산(O-10, 확인 필요), 패널을 닫아도 답변이 멈추지 않는다(O-17), 소개 화면의 시작 버튼이 항상 로그인으로 간다(O-23).
- 새 번호를 줄 storage 항목: 선택 수와 처리 대상이 다르다(S-05, S-06), 접힌 폴더도 조회한다(S-13), Esc 가 미리보기와 선택을 함께 닫는다(S-21), 해시를 계산할 때 파일 전체를 읽는다(S-26), 업로드 오류가 영어로 나온다(S-27), 영역 밖에 놓으면 브라우저가 파일을 연다(S-28), 로그인 진행과 실패 표시가 없다(S-35), 확대 단계의 hydration 차이(S-36), 격자에서 클릭으로 여러 개를 고를 수 없다(S-04), 모바일 트리에서 폴더를 두 번 눌러야 열린다(S-14), 목록 행을 끌 수 없다.
- storage 의 검증 문서에만 있는 항목도 더한다: 상세를 닫은 뒤의 포커스, 키보드로 끌기, 파일 조회만 실패해도 폴더까지 가리는 화면, 번역되지 않는 라벨 두 개.
- 두 목록의 나머지 번호는 남아 있는지 확인하지 않았다. 지금 화면에서 확인하고 남아 있으면 더한다. calendar 의 O-03, O-13, O-20, O-21, O-24, O-25 와 storage 의 S-07, S-10, S-18, S-23, S-24, S-25, S-30, S-31, S-33, S-37 이다.
- 새 번호를 줄 iidx-rank 항목: 세션 조회 실패를 로그아웃처럼 다룬다, 다른 탭에서 계정을 바꾼 직후의 저장, 비로그인 설정 쿠키를 다시 쓰지 않는다, 수집 실패의 원인이 남지 않는다, 로그인 실패 알림이 관계없는 화면에도 뜬다, 변경이 없어도 가져오기 행이 늘어난다, 같은 상수가 두 파일에 있다, 사이트 안에서 이동할 때 저장 경고가 없다, 그림 설명의 길이 상한이 입력란과 서버에서 다르다, 공유 그림이 없다, 휴대폰 폭의 hydration 오류. 404 화면이 번역되지 않는다는 항목은 이미 해결됐으므로 뺀다.
- 그 밖의 새 항목: scan-cropper 의 `/pwa` 가 저장된 언어의 홈으로 이동한다, 상한을 넘은 TIFF 의 오류 코드가 다르다, keyboard-studio 의 WebGL 오류, trip 의 OpenAPI 명세에 적힌 본문 한도.
- 권한과 로그인에 관한 항목은 여기에 적지 않는다. `security.md` 에 요구사항으로만 적는다. 위치의 경로는 사이트를 옮길 때마다 새 경로로 고친다.

**`docs/quality-assurance/verification.md`**

병합 전후 비교(D1)에 쓸 사이트별 확인 항목, 화면 폭과 선 검사 기준, 확인하지 못한 것.

원본: `docs/quality-assurance/{2026-12-23-local-hub-integration,2026-12-23-migration-checks}.md`, `apps/blog/docs/memory/redesign-v2/{08,20,22}-*.md`, `apps/calendar/docs/memory/sharpening-redesign/feature-inventory.md`, `apps/calendar/docs/quality-assurance/2026-12-15-sharpening-redesign.md`, `apps/storage/docs/memory/sharpening-redesign/feature-inventory.md`, `apps/storage/docs/quality-assurance/2026-12-15-sharpening-redesign.md`, `apps/iidx-rank/docs/quality-assurance/{2026-10-07-oauth-eamusement-import,implementation,logo-lamp-grade}.md`, `apps/scan-cropper/docs/quality-assurance/scanframe.md`, `apps/trip/docs/quality-assurance/{2026-09-09-viewer-editor-checklist,2026-09-10-community-editor-checklist}.md`

고칠 점:

- 당시의 측정 결과와 통과 기록은 옮기지 않는다. 확인할 동작과 기대값만 남긴다. 예: scan-cropper 의 HEIC 1600×1200 을 스캔하면 609×838 이다.
- 확인 범위를 하나로 정한다. 바꾼 화면만 로그인 전후, 밝고 어두운 테마, 390px 폭으로 본다. 모든 화면의 전수 실측은 사용자가 요청할 때 한다. 사용자의 화면은 폭 약 1440px, 세로 900px 초과이므로 배치를 바꾸면 이 크기를 넣는다.
- 선 검사 기준은 blog 의 두 보고서를 합친다. 32px 안쪽의 가까운 선, 1px 이중 선, 끝이 열린 선이다.
- 예약, 초안, 숨김 글과 비밀 댓글이 새지 않는지 보는 점검표를 blog 항목에 넣는다. 공개 내용이 나오는지도 함께 확인한다.
- iidx-rank 의 캐시를 바꾼 뒤 볼 항목을 넣는다: 두 계정의 기록 분리, 저장 직후의 새 값, 로그아웃 뒤 401, 다른 출처와 잘못된 형식의 거절.
- trip 의 검사 문서에서 테두리 없는 배경, 배지, 카드 수치는 옛 화면의 것이다. 동작 항목만 옮긴다. Vercel 의 첫 배포 확인은 뺀다. badge 와 luck 은 새로 디자인하므로 이전 화면 비교에서 뺀다.

**`docs/quality-assurance/security.md`**

세 사이트의 보안 감사를 합친 문서. 해결한 원인과 지킬 요구사항만 적는다.

원본: `apps/blog/docs/security-audit-2026-07-10.md`, `apps/calendar/docs/security-audit-2026-07-10.md`, `apps/storage/docs/security-audit-2026-07-10.md`

고칠 점:

- 약점의 위치와 재현 방법은 적지 않는다. 무엇을 갖춰야 하는지만 요구사항으로 적는다. 자세한 내용을 어디에서 관리할지는 사용자가 정한다.
- 요구사항: 상태를 바꾸는 요청과 캐시 갱신은 권한을 확인한다, 주소에 끼우는 값은 형식을 검사한다, 외부에서 받는 주소와 파일에는 허용 목록과 크기 상한을 둔다, 공개 링크를 만들 때는 사용자에게 알리고 확인받는다, 올린 파일은 쓰임마다 볼 수 있는 사람의 범위를 정한다, 서버가 돌려주는 오류에는 안쪽 정보를 넣지 않는다.
- 헤더는 구조 문서의 기준으로 적는다. 공통 헤더는 모든 사이트에 같고 CSP 는 사이트마다 따로다. calendar 의 연결 허용 주소에는 hub 가 들어가야 한다.
- 해결된 교훈을 남긴다. 캐시를 지우는 주소도 권한이 필요하고, 경로에 넣는 식별자는 허용한 글자만 받는다. 의존성 취약점 수와 pnpm 명령은 옛 내용이라 뺀다.

**`docs/quality-assurance/2026-12-25-badge-rendering.md`**

배지 이미지 생성의 점검 결과와 새 방식의 확인 항목(U16 의 완료 기준).

원본: `docs/quality-assurance/2026-12-25-badge-rendering.md`

고칠 점:

- 체크리스트에 더한다: hub 에 다른 이름 셋 추가, 글자와 크기를 생략했을 때의 동작, ICO 와 http 아이콘의 처리, 그림 넓이의 상한.
- "hub 에 이미 있다" 는 문장은 아이콘 처리에만 맞다. 굵기, 줄 높이, 실패한 그림의 저장 시간, 글꼴 실패 기억은 hub 에서도 갖춰야 할 항목으로 적는다.
- 외부 주소, 요청 수, 저장 크기에 관한 내용은 갖춰야 할 요구사항으로 적는다.

## 보조 스크립트와 문서가 아닌 파일

**`docs/utils/README.md`**

보조 스크립트의 목록과 쓰는 때.

원본: `apps/blog/docs/utils/index.md`

고칠 점:

- 루트에는 목록 파일이 없었다. `local-hub`, `visual-qa`, `blog` 를 한 줄씩 적는다. 지우는 시험 도구 문서는 목록에서 뺀다.

**`docs/utils/local-hub/`**

hub 와 단일 앱을 로컬에서 함께 띄우는 스크립트와 설명.

원본: `docs/utils/local-hub/README.md`, `docs/utils/local-hub/{gateway,stack}.ts`

고칠 점:

- `stack.ts` 는 앱 폴더 네 개를 따로 띄우고 blog 의 파일에서 소유자 id 를 읽는다. `apps/` 를 지우기 전에 앱 하나와 Host 기준으로 바꾼다. 환경변수 이름도 새 이름으로 바꾼다.
- `gateway.ts` 의 허용 출처를 새 개발 주소로 바꾼다.
- hub 저장소의 위치가 문서마다 다르다. 기본 경로를 적지 않고 `HUB_DIR` 로 받는다고 적는다.

**`docs/utils/visual-qa/`**

모의 API 와 브라우저로 화면을 찍고 재는 도구. 지연과 실패를 만들 때 쓴다.

원본: `apps/calendar/docs/utils/sharpening-visual-qa/README.md`, `apps/calendar/docs/utils/sharpening-visual-qa/{checks-ai-marketing,checks-grid,checks-shell,example-check,final-shots,lib,screens,selfcheck,shot,smoke,zoom}.mjs`, `apps/calendar/docs/utils/sharpening-visual-qa/mock-api.ts.txt`, `apps/calendar/docs/utils/sharpening-visual-qa/package.json`, `apps/calendar/docs/utils/sharpening-visual-qa/{restart-mock,start-servers,stop-servers}.sh`, `apps/storage/docs/utils/sharpening-visual-qa/README.md`, `apps/storage/docs/utils/sharpening-visual-qa/{checks-features,lib,matrix,p0-check,probe-radius,screens,shot}.mjs`, `apps/storage/docs/utils/sharpening-visual-qa/{crop,linescan}.py`, `apps/storage/docs/utils/sharpening-visual-qa/mock-api.ts.txt`, `apps/storage/docs/utils/sharpening-visual-qa/package.json`, `apps/storage/docs/utils/sharpening-visual-qa/{restart-mock,start-servers,stop-servers}.sh`

고칠 점:

- 공통 실행부(`lib.mjs`, `shot.mjs`, 서버 스크립트, 선 검사)를 하나로 합친다. 화면 목록과 검사는 `calendar/` 와 `storage/` 폴더로, 모의 API 는 `mock-api/` 폴더로 나눈다. 파일마다의 새 자리는 [site-notes.md](./site-notes.md) 의 "화면 점검 도구" 절을 따른다. `lib.mjs` 는 공개 이름이 같지만 내용이 다르므로 차이를 확인하며 합친다.
- storage 의 `p0-check.mjs` 에서는 테마 우선순위와 맨 위로 버튼을 보는 확인 두 개만 공통 확인으로 옮긴다. 알림 확인은 `checks-features.mjs` 에 있으므로 옮기지 않는다.
- 포트 하나로 앱을 띄우고 Host 로 사이트를 고르게 바꾼다. 모의 API 의 허용 출처, 환경변수 이름, storage 의 언어 쿠키 값도 바뀐다.
- `mock-api.ts.txt` 는 타입 검사를 피하려고 붙인 이름이다. 루트의 타입 검사가 `docs` 를 보지 않으므로 나눈 파일은 `.ts` 로 둔다.
- 설명 문서의 "저장소 밖 작업 폴더" 와 "저장소 안 보관본" 이라는 서로 다른 설명을 하나로 고친다. 옛 레포의 기본 경로와 보관하지 않은 결과 파일 이야기는 뺀다. 옮긴 뒤 실제로 돌려 본다.

**`docs/utils/blog/crop-log-banner.ts`**

로그 배너 원본을 자르는 스크립트.

원본: `apps/blog/docs/utils/crop-log-banner.ts`

고칠 점:

- 입력과 출력의 상대 경로를 그림의 새 자리로 바꾼다. 원본 `banner.jpeg` 는 화면에서 쓰지 않지만 이 스크립트의 입력이므로 함께 옮긴다. `sharp` 를 개발 의존성으로 남긴다.

**`cloudflare/trip-mail-worker/`**

앱과 따로 배포하는 인증 메일 Worker 의 코드, 설정, 설명.

원본: `apps/trip/cloudflare/mail-worker/README.md`, `apps/trip/cloudflare/mail-worker/wrangler.toml`, `apps/trip/cloudflare/mail-worker/src/index.ts`

고칠 점:

- 주소 값과 비밀 값은 배포할 때 넣는다. 받는 주소를 고정하면 그 주소로만 가므로 전환 전에 실제로 보내 확인한다.
- 환경변수 이름을 새 이름으로 바꾼다. Worker 와 앱의 비밀 값, 보내는 주소가 서로 같아야 한다는 설명은 남긴다.

**`docs/assets/blog.png`**

README 에 넣는 blog 화면 그림.

원본: `apps/blog/docs/images/readme-home.png`

고칠 점:

- 옛 README 만 쓰던 그림이다. 병합한 뒤 화면이 달라졌으면 다시 찍는다.

글꼴 라이선스 파일은 글꼴과 같은 폴더로 옮긴다. `apps/blog/assets/og/{JetBrainsMono,Pretendard}-OFL.txt` 는 `assets/og/` 로, `apps/blog/assets/fonts/JetBrainsMono-OFL.txt` 는 고정폭 글꼴 파일을 옮기는 폴더로 간다.

## 지우는 문서와 이유

아래 파일은 새 문서로 옮기지 않는다. 다른 원본은 내용을 옮긴 뒤에 지운다.

- 다른 문서와 내용이 같다: `apps/iidx-rank/CLAUDE.md`, `apps/scan-cropper/docs/history/{2026-12-01-initial-scanframe,2026-12-01-ui-save-i18n}.md`
- 이력에 한 줄만 남기면 된다. 화면이 다시 바뀌었거나 결과가 다른 문서에 있다: `apps/iidx-rank/docs/history/{2026-10-05-card-text-left-border,2026-10-06-ui-decisions-seo,sidebar-footer-alignment,vercel-observability}.md`, `apps/iidx-rank/docs/quality-assurance/{deployment,loading-and-sidebar}.md`
- 없앤 의존성의 기록이다. 교훈은 `development-pitfalls.md` 에 이미 있다: `apps/iidx-rank/docs/bug/production-shadcn-dependency.md`
- 뒤 결정으로 대체됐다. 0009 는 브랜치 규칙, 0012 는 shadcn, 0013 은 Vercel 의 잠금 파일, 0023 은 없어진 버튼 모양이고, README 는 결정 목록이다: `apps/trip/docs/acknowledge/{0009,0012,0013,0023}-*.md`, `apps/trip/docs/acknowledge/README.md`
- 약관 초안이다. 화면에 나오는 문구가 원본이고 초안은 항목이 적다: `apps/trip/docs/legal/{privacy,terms}.en.md`, `apps/trip/docs/legal/{privacy,terms}.ja.md`, `apps/trip/docs/legal/{privacy,terms}.ko.md`
- 한 번 쓰고 끝난 확인 스크립트다. 설명이 없거나 지난 세션의 폴더에 결과를 쓴다: `apps/storage/docs/utils/sharpening-visual-qa/rv-mobile-focus.mjs`, `apps/storage/docs/utils/sharpening-visual-qa/verify/{probe-a,probe-b}.mjs`
- 한 번 쓰고 끝난 확인 스크립트다. 남는 도구가 같은 것을 확인하거나, 날짜와 좌표가 고정돼 다시 쓸 수 없다: `apps/storage/docs/utils/sharpening-visual-qa/probe-dblclick.mjs`, `apps/calendar/docs/utils/sharpening-visual-qa/{probe-ai-mk,probe-fallback-out-of-month,probe-shell,probe-tint-opacity}.mjs`
- 디자인을 바꾸기 전 화면이다. 필요한 그림은 다시 찍는다: `apps/iidx-rank/docs/assets/screenshot.png`, `apps/scan-cropper/docs/assets/*`
- 앱 아이콘과 같은 파일이다. README 는 `public/sites/iidx-rank/icon.svg` 를 가리킨다: `apps/iidx-rank/docs/assets/app-icon.svg`

한 줄로 줄이면서 다른 곳에 남길 것이 있다.

- `deployment.md`: 여러 곳에서 동시에 수집하는 경우와 장애 복구를 시험하지 않았다는 사실을 `verification.md` 에 적는다.
- trip 의 ADR-0012: 직접 만들기 전에 디자인 시스템에 있는지 찾는다는 한 줄을 `AGENTS.md` 에 적는다.
- `probe-dblclick.mjs`: 두 번 눌러 폴더와 미리보기를 여는 확인은 storage 의 화면 목록에 이미 있다. 필요하면 폭 800px 과 1000px 만 더한다.
- `vercel-observability.md`: hydration 오류가 그 패키지를 넣기 전부터 있었다는 관찰을 `known-issues.md` 의 같은 항목에 적는다.

사용자 확인을 받고 지울 파일은 두 묶음이다.

- `apps/trender/docs/utils/backfill/*`: 원문에 영구 보존이라고 적혀 있다. DB 를 hub 로 옮기고 리포트를 서버에서 만들지 않으므로 다시 쓸 수 없다. 지금 코드와 결과가 다른 스크립트도 있다. 설명 문서의 내용은 먼저 옮긴다.
- `apps/trip/docs/osaka-trip-interactive.html`: trip 을 처음 만들 때의 원본 자료다. 코드에서 쓰지 않는다.

## 반드시 남길 내용

합치면서 사라지기 쉬운 것이다. 옮긴 뒤 하나씩 확인한다.

외부에 이미 퍼진 주소:

- keyboard-studio 의 `#share=` 공유 링크 형식
- badge 의 `/api/image` 파라미터와 다른 이름. README 들이 옛 `vercel.app` 주소로 그림을 부르므로 Vercel 프로젝트를 지우기 전에 주소를 바꾼다
- luck 의 `/episode/:id`, `/api`, `/og`
- blog 의 `/article/{id}.md`, `/feed.xml`, `/llms.txt`, `/og/**`, `/log/page/{n}`, 옛 `tagId` 검색 주소
- resume 의 `/ko`, `/en`, `/jp`
- trip 의 `/s/[slug]` 와 `/api/v1`
- iidx-rank 의 `/u/<핸들>`, `/board/<id>`, `/api/files/<키>`. 저장된 글이 파일 주소를 담고 있다
- 글의 헤딩 앵커에 붙는 `user-content-` 접두사

다른 프로그램과의 계약:

- iidx-rank 익스텐션: `/api/extension/session`, `/api/import/records`, `/import` 화면, 가져오기 파일의 버전, 창 사이 메시지의 채널 값
- scan-cropper 를 설치한 기기: `/sw.js`, `/sw-assets.json`, `/manifest.webmanifest`, `/icons/*`. 미리 저장하는 목록에 다른 사이트의 파일을 섞지 않는다
- calendar 의 CalDAV 주소. 이미 설치된 프로필이 쓴다
- 업로드 서버의 응답 봉투는 hub 와 다르다
- trip 의 메일 Worker 는 앱과 따로 배포한다

브라우저와 DB 에 남아 있는 값:

- 저장 키: blog 의 `bblog:editor-backup:*`, iidx-rank 의 `iidx:anonymous-display:v1` 과 `iidx-rank-theme`, trip 의 `trip-motion`, scan-cropper 의 `photo-scanner.locale`, storage 의 `storage-zoom-level`
- 쿠키: storage 의 `storage-locale`, iidx-rank 와 trip 의 인증 쿠키와 사이드바 쿠키. 이름을 바꾸면 로그인이나 설정이 풀린다
- calendar 의 그룹 색은 Tailwind 클래스 문자열로 hub 에 저장돼 있다. 저장 값을 바꾸지 않고, 클래스가 소스에 그대로 있어야 한다
- blog 의 기존 글이 쓰는 본문 문법: 그림 설명의 `{width:N height:N class:'...'}`, 본문 `#` 을 한 단계 내리기, 줄바꿈 한 번을 줄바꿈으로 그리기
- trip 의 테이블 접두사 `trip_` 와 AI 키를 암호화하는 값

되돌리면 안 되는 동작:

- calendar 의 AI 답변에서 그림 구문을 걸러 낸다. 일정 내용이 외부 주소로 나가지 않게 하는 보안 결정이다. 마크다운 출력을 합칠 때 빠지기 쉽다
- blog 에서 오래된 작업본을 열 때 숨김, 공지, 댓글 설정은 공개본의 현재 값을 쓴다
- storage 는 한 번 누르면 바로 선택하고 상세는 250ms 뒤에 연다. 두 번 누르기가 빗나가던 문제의 해결이다
- blog 의 새 글 첫 저장이 실패했는지 알 수 없으면 자동으로 다시 보내지 않는다. 글이 두 개 생긴다
- 편집기의 되돌리기 이력과 위치는 한 객체로 함께 바꾼다
- iidx-rank 의 곡 id 계산을 바꾸지 않는다. 기존 기록과 끊긴다
- trip 의 공개 여행 데이터의 형태가 바뀌면 캐시 버전을 올린다
- trender 의 기사와 리포트 id 를 보존한다. 북마크, 리포트 본문의 링크, 공개 주소가 쓴다

Vercel 을 떠날 때 함께 확인할 것:

- Vercel 여부로 갈리던 조건: blog 의 통계, 로컬 그림을 허용하는 개발 설정, scan-cropper 의 보안 헤더. 운영에서 켤 것과 끌 것을 새 환경변수로 정한다
- iidx-rank 의 개인정보처리방침에 적힌 호스팅과 방문 통계. 세 언어의 문구와 시행일을 함께 고친다
- trip 의 AI 대기열 규칙과 cron 이 함께 하던 버려진 업로드 정리
- nginx 의 본문 크기: iidx-rank 가져오기 2MB 와 업로드 4MB, blog 의 저장 2MB, trip 업로드 3MB 보다 크게 둔다
- 검색 요청 제한을 방문자별로 세려면 blog 서버가 hub 에 방문자 주소를 넘겨야 한다
- 단일 앱에서 모든 사이트에 걸리는 설정: 이미지 허용 주소, Server Action 의 본문 한도, 전역 404, React Compiler
- keyboard-studio 의 기판 그림은 서버의 KiCad 가 필요하다

사용자가 정한 값과 사실:

- iidx-rank 의 휴대폰 5열과 6px 글자, 램프 순환 규칙, 사이트에서 직접 수집하지 않기
- blog 의 푸터는 홈에만, 왼쪽 패널 256px, 넓은 화면의 본문 폭을 막지 않기, GA 와 GTM 유지
- trip 의 모션 유지, 스켈레톤 없는 첫 화면, 자기 AI 키만 쓰고 무료 한도 없음, 지도는 외부 링크만
- resume 의 배치 유지, storage 의 zustand 유지
- trender 의 리포트를 직접 지우지 않기, 번역 화면 없이 원문만 보이기, 읽음 기록은 로그인한 사용자만
- 외부 수집기의 조건: 14일보다 오래된 글을 버리기, 소스별 시간대, 브라우저 UA, 소스마다 15개, 겹치는 주소 건너뛰기, 실패를 알리는 수단
- 원본 레포와 원본 커밋 표
- 라이선스: 글꼴의 OFL 파일, HEIC 변환 패키지 안의 LGPL 코드, 라이선스 파일이 없는 참고 저장소
- 검색 엔진 소유 확인 파일은 `iidx.hyns.dev` 에서만 보여야 한다

## 문서끼리 어긋난 곳과 해결

구조 문서나 나중 결정으로 이미 정해진 것이다. 새 문서에는 해결된 내용만 적고, 대체한 결정은 한 줄로 이유를 남긴다.

- **레포 구조**: `AGENTS.md` 와 구조 문서는 앱 11개와 앱마다 있는 Vercel 프로젝트를 규칙으로 둔다. 나중 결정인 앱 하나를 따른다.
- **커밋과 push**: hub 연동 결정과 앱 문서에는 영어 커밋, 요청할 때만 push, 다른 브랜치가 적혀 있다. `docs/HANDOFF.md` 의 한국어 Conventional Commits 와 `dev` push 를 따른다. 서브에이전트는 커밋하지 않는다.
- **캐시 방식**: iidx-rank 는 `use cache`, trip 과 결정 문서는 쓰지 않는다고 적었다. `unstable_cache` 로 바꾼다.
- **캐시를 비우는 함수**: 세 문서가 서로 다르다. Server Action 에서는 `updateTag`, Route Handler 에서는 `revalidateTag(tag, { expire: 0 })` 다.
- **응답 본문 닫기**: iidx-rank 는 끝까지 읽으라고 하고 scan-cropper 는 닫으라고 한다. 앞은 Next 서버, 뒤는 서비스 워커의 규칙이다. 둘 다 맞다.
- **첫 화면의 로딩 표시**: trip 과 blog 의 사용자 결정은 완성된 HTML 이고 iidx-rank, storage, calendar 는 스켈레톤을 쓴다. 공개 내용은 서버가 완성해서 주고, 보는 사람에 따라 달라지는 조각에만 같은 크기의 자리를 둔다.
- **없는 글의 응답**: iidx-rank 문서는 200 을 제약으로 적었다. 그 제약은 `cacheComponents` 와 함께 없어진다. 실제 404 로 바꾼다.
- **storage 의 `html lang`**: 같은 이유로 고정돼 있었다. 서버에서 정하게 바꾼다.
- **모션 줄이기**: trip 은 OS 설정을 따르지 않는다는 사용자 결정이 있고 다른 사이트는 reset 을 쓴다. 사이트마다 전역 CSS 를 따로 둔다.
- **글꼴**: calendar 와 storage 는 글꼴을 싣지 않고 blog 는 싣는다. 구조 문서대로 Pretendard 와 JetBrains Mono 를 앱이 싣고, resume 만 Noto Sans KR 을 쓴다.
- **아이콘**: calendar 는 hugeicons, storage 는 phosphor 를 유지한다고 정했다. 구조 문서대로 `lucide-react` 로 통일한다.
- **일본어 코드**: storage 와 resume 은 `jp`, 나머지는 `ja` 다. 코드에서는 `ja` 를 쓰고 기존 주소와 쿠키 값은 받아서 바꾼다.
- **다국어 방식**: next-intl 과 직접 만든 사전이 섞여 있다. 구조 문서대로 iidx-rank 와 trip 은 next-intl, scan-cropper 와 storage 는 화면에서 언어를 바꾸는 provider 를 쓴다.
- **서버 오류의 번역**: trip 은 번역 키, 나머지는 code 를 돌려준다. code 로 통일하고 화면이 번역한다.
- **폼**: `register()` 와 `Controller` 가 섞여 있다. 새 공통 입력은 `Controller` 다.
- **선을 그리는 방법**: 사이트마다 다르다. `sharpening-layout.md` 에 조건별로 정리한다.
- **디자인을 다시 손댈 범위**: 2026-12-23 문서는 세 사이트를 뺐고 새 지시는 모두 포함한다. 배치는 유지하고 적용하지 않은 컴포넌트만 바꾼다.
- **본문 폭**: blog 는 폭을 막지 말라는 사용자 의견, resume 은 정해진 배치다. resume 과 인쇄 문서를 예외로 둔다.
- **모바일 입력창**: 12px 본문을 따른다는 문서와 16px 이 필요하다는 문서가 있다. 본문은 12px, 좁은 화면의 입력창은 16px 이다.
- **업로드**: trip 과 iidx-rank 의 라이브러리, 읽는 방식, 크기가 다르다. 서명과 검증은 합치고 읽는 방식과 크기는 사이트별로 둔다.
- **trip 의 파일 읽기**: ADR-0026 을 따른다.
- **본문 출력**: trip 은 HTML, iidx-rank 는 React 요소다. React 요소로 합친다.
- **차단한 사용자의 글**: trip 은 어디서도 보이지 않고 iidx-rank 는 주소로 직접 열면 보인다. 정책은 사이트별로 두고 화면 조각만 함께 쓴다.
- **hub 의 관리 권한**: blog 는 admin 만 관리자로 본다. hub 는 admin, editor, operator 를 나눈다. hub 의 권한표를 따른다.
- **보안 헤더**: 사이트마다 주는 헤더와 자리가 다르다. 공통 헤더는 모두 같게, CSP 는 사이트별로 `proxy.ts` 에서 준다.
- **방문 통계**: GA 와 GTM 은 유지, Vercel 의 통계는 삭제다. 둘을 섞어 지우지 않는다.
- **검색 결과와 robots**: 조사 문서는 막지 말라고 하고 코드는 막는다. 나중에 바꾼 코드를 따른다.
- **hub 주소의 변수**: 이름 세 개와 기본값 두 가지가 있다. 서버용과 브라우저용 하나씩으로 합친다.
- **시각**: trender 는 발행 시각이 UTC, 수집 시각이 KST 다. 저장과 API 는 UTC 로 하고 표시 시간대는 사이트별로 둔다. calendar 의 저장 방식은 기존 데이터 때문에 바꾸지 않는다.
- **배지의 계약**: hub 의 파라미터와 기본값이 지금과 다르다. `/api/image` 의 지금 동작을 기준으로 맞춘다.
- **테마**: 기본은 system 이다. iidx-rank 는 dark, resume 과 scan-cropper 는 밝은 테마만 쓴다.
- **trip 의 AI 결정**: 0029 는 Vercel Queues 를 전제로 쓰였고 결정 문서는 Vercel 을 없앤다. 0040 은 0029 를 제품 결정으로 유지한다고 적었다. 실행 방식만 바뀐다.
- **난이도표의 열 수**: 지적 기록은 최소 3열, 나중 사용자 요청은 5열이다. 5열이 현행이다.
- **trip 의 배경 규칙**: 지적 기록은 테두리 대신 배경, 나중 결정은 1px 선이다. 1px 선이 현행이다.
- **hub 계약의 정본**: blog 문서와 hub 저장소의 권한표가 같은 권한을 다르게 적었다. 권한은 hub 의 표가 정본이다. 나머지 계약만 이 레포에 적는다.
- **문서에 적힌 수**: 사용자 지시의 수, 조사할 파일 수, 문제 수가 문서마다 다르다. `docs/PROCESS.md` 와 Git 목록을 기준으로 다시 센다.
- **알림 위치**: blog, resume, scan-cropper, trender 는 위 가운데이고 나머지는 오른쪽 아래다. 뒤에 모두 위 가운데로 정했다. [화면 조각의 기준](./ui-spec.md)을 따른다.

## 사용자에게 물을 것

추천안을 먼저 적었다. 답을 받으면 `docs/acknowledge` 나 사이트 문서의 결정 절에 적는다.

- **화면 확인 범위**: 바꾼 화면만 로그인 전후, 두 테마, 390px 로 보고 전수 실측은 요청할 때만 한다(추천). 지금 문서들은 항상 모두 보기, 요청할 때만 보기, 세 언어를 브라우저로 보기로 갈려 있다.
- **Next 안내 블록**: 루트 `AGENTS.md` 에 한 번 넣는다(추천). trip 은 설정으로 껐고, iidx-rank 와 scan-cropper 는 넣었고, blog 와 storage 는 결정을 기다린다고 적었다.
- **이전부터 있던 결함을 고칠 범위**: 사이트를 옮길 때 그 사이트의 `known-issues.md` 항목을 함께 고치고, 정책이 바뀌는 항목만 묻는다(추천).
- **iidx-rank 의 README**: 루트 README 의 한 절로 줄인다(추천). 사용자가 형식과 영어를 정한 문서라 확인이 필요하다. 루트 README 의 언어도 함께 정한다.
- **공개할 서버 정보**: 문서에는 "서버 한 대" 로만 쓴다(추천). nginx 설정 파일을 레포에 둘지, 역할만 문서에 적을지 정한다.
- **블로그 설정 화면**: hub 데이터의 설정은 `gumyo.net/admin` 한 곳에 모으고 blog 의 `/settings` 는 그쪽으로 보낸다(추천). trip 의 신고 화면은 데이터가 달라 trip 에 남긴다.
- **trip 의 댓글 수정**: 댓글 컴포넌트를 합칠 때 만든다(추천). 사용자가 받아들인 기능인데 뒤 문서에서 빠졌다.
- **iidx-rank 의 관리자 지정**: 가입을 마친 계정에만 스크립트로 역할을 준다(추천).
- **약관과 방침**: 사이트마다 다루는 데이터가 다르므로 따로 유지한다(추천). 약관과 방침의 문구는 실제 기능과 대조한다.
- **보안 항목을 관리할 곳**: 자세한 내용은 공개하지 않는 곳에 두고 공개 문서에는 요구사항만 둔다(추천).
- **지울 파일**: trender 의 백필 스크립트 묶음과 trip 의 오사카 HTML 을 지운다(추천).
- **병합 작업 문서의 자리**: 병합이 끝나면 남길 규칙을 `AGENTS.md` 와 `docs/ARCHITECTURE.md` 에 옮기고 나머지는 `docs/history` 로 옮긴다(추천).

trender 의 로그인 방식과 키워드 칸, KiCad 설치는 정해졌다. 구조 문서의 "정한 것" 에 있다.

## 옮길 때 빼는 것의 종류

이 레포는 공개다. 아래 내용은 원본에 있어도 새 문서에 옮기지 않는다. 옮긴 뒤 새 문서 전체를 다시 검색한다.

- 사용자 이름이 든 절대 경로와 개인 컴퓨터의 도구 설정. 경로가 필요하면 레포 기준 상대 경로로 바꾼다
- 이메일 주소. 화면에 이미 공개한 문의 주소와 작성자 주소도 문서에는 다시 적지 않는다. 예시 데이터에는 가짜 값을 쓴다
- 공개 대상이 아닌 다른 프로젝트의 이름, 경로, 내부 결정
- 서버의 제품 이름, 사양, 내부 주소, 시험 서버의 주소
- 운영 DB 의 식별자와 접속 방법, 운영에서 실행한 명령, 백업 파일, 환경 파일의 이름, 적용 기록
- 보안 약점의 위치와 재현 방법. 권한과 로그인의 약점을 짐작하게 하는 설명도 같다. 갖춰야 할 요구사항으로 바꿔 적는다
- 개인 계정의 토큰으로 비공개 주소를 부르는 절차
- 시험 계정, 시험 데이터의 식별자, 비공개 화면의 주소
- 설정 파일에 든 실제 주소 값과 비밀 값. 배포할 때 넣는다
- 배포 번호, 배포 주소, 팀 이름, 배포 보호 설정
- 다른 사이트의 기사 원문 발췌와 글쓴이 이름
- 에이전트와 모델의 배분, 실행 번호, 옛 레포의 커밋 번호. 비밀은 아니지만 쓸모가 없다. 원본 커밋 표만 예외다

## 문서를 가리키는 코드와 설정

문서 폴더를 지우거나 옮기면 함께 고칠 곳이다.

- `apps/calendar/eslint.config.mjs`, `apps/trender/tsconfig.json`, `apps/trip/.prettierignore`, `apps/iidx-rank/.vercelignore`, `apps/scan-cropper/.vercelignore`, `apps/keyboard-studio/.gitignore` 가 `docs` 를 적고 있다. 루트 설정으로 옮기지 않는다.
- keyboard-studio 의 `.gitignore` 는 `/docs` 를 통째로 무시한다. 루트로 옮기면 프로젝트 문서가 Git 에서 빠진다.
- 루트의 타입 검사, ESLint, Prettier 대상에서 `docs` 를 뺀다. 앱의 `tsconfig.json` 은 `**/*.ts` 를 모두 검사하므로 그대로 옮기면 `docs/utils` 의 스크립트까지 검사한다.
- `docs/utils/blog/crop-log-banner.ts` 에 `sharp` 가 필요하다. 개발 의존성으로 남긴다.
- `apps/blog/tsconfig.json` 의 `mockup` 제외 설정은 없는 폴더를 가리킨다. 옮기지 않는다.
- hub 저장소의 `tools/compare` 와 `docs/utils/local-hub/stack.ts` 는 앱 폴더를 읽는다. `apps/` 를 지우기 전에 고친다.
- 앱 문서 20개가 상대 경로로 루트 문서를 가리킨다. 새 문서로 옮길 때 링크를 새 경로로 바꾼다. 앱 코드의 주석에는 문서 경로나 ADR 번호가 없다.
- 익스텐션 저장소가 이 레포의 가져오기 계약 문서를 가리키는지 확인한다.

## 파일별 대응표

원본을 지울 때 쓰는 표다. 앱의 경로는 앱 폴더 기준이다. 옮길 곳이 여러 개면 모두 확인한 뒤 지운다. `*` 는 그 폴더의 파일 전부다.

루트:

| 원본 | 옮길 곳 |
| --- | --- |
| `AGENTS.md` | `AGENTS.md` |
| `CLAUDE.md` | `CLAUDE.md` |
| `docs/ARCHITECTURE.md` | `docs/ARCHITECTURE.md`, `docs/memory/environment.md` |
| `docs/HANDOFF.md` | `docs/HANDOFF.md` |
| `docs/PROCESS.md` | `docs/PROCESS.md`, `docs/history/2026-12-23-monorepo-migration.md`, `docs/memory/sites/gumyo.md` |
| `docs/acknowledge/2026-12-23-local-hub-gateway.md` | `docs/acknowledge/2026-12-23-local-hub-gateway.md` |
| `docs/acknowledge/2026-12-23-monorepo-scope.md` | `docs/acknowledge/2026-12-25-single-app.md` |
| `docs/acknowledge/2026-12-23-sharpening-direction.md` | `docs/acknowledge/2026-12-23-sharpening-direction.md` |
| `docs/acknowledge/2026-12-25-single-app.md` | `docs/acknowledge/2026-12-25-single-app.md`, `docs/memory/sites/trender-hub-schema.md` |
| `docs/bug/2026-12-23-hub-mysql-auth.md` | `docs/bug/2026-12-23-hub-mysql-auth.md` |
| `docs/feedback/2026-12-23-import-alias.md` | `docs/feedback/2026-12-23-import-alias.md` |
| `docs/feedback/2026-12-25-main-content-first.md` | `docs/feedback/2026-12-25-main-content-first.md` |
| `docs/feedback/2026-12-25-read-design-rules-to-the-end.md` | `docs/feedback/2026-12-25-read-design-rules-to-the-end.md`, `docs/memory/sharpening-layout.md`, `docs/memory/sites/gumyo.md` |
| `docs/feedback/2026-12-25-refactor-not-relocate.md` | `docs/feedback/2026-12-25-refactor-not-relocate.md` |
| `docs/history/2026-12-23-monorepo-migration.md` | `docs/history/2026-12-23-monorepo-migration.md` |
| `docs/memory/sharpening-migration.md` | `docs/memory/sharpening-components.md`, `docs/memory/react-forms.md` |
| `docs/memory/workspace-pitfalls.md` | `docs/memory/development-pitfalls.md` |
| `docs/quality-assurance/2026-12-23-local-hub-integration.md` | `docs/quality-assurance/known-issues.md`, `docs/memory/sites/gumyo.md`, `docs/quality-assurance/verification.md` |
| `docs/quality-assurance/2026-12-23-migration-checks.md` | `docs/quality-assurance/known-issues.md`, `docs/quality-assurance/verification.md` |
| `docs/quality-assurance/2026-12-25-badge-rendering.md` | `docs/quality-assurance/2026-12-25-badge-rendering.md`, `docs/memory/sites/badge.md` |
| `docs/utils/local-hub/README.md`, `docs/utils/local-hub/{gateway,stack}.ts` | `docs/utils/local-hub/` |

`apps/badge`:

| 원본 | 옮길 곳 |
| --- | --- |
| `README.md` | `docs/memory/sites/badge.md`, `README.md` |

`apps/blog`:

| 원본 | 옮길 곳 |
| --- | --- |
| `README.md` | `README.md`, `docs/memory/sites/blog.md`, `docs/ARCHITECTURE.md`, `docs/memory/environment.md` |
| `docs/PROCESS.md` | `docs/history/2026-12-sharpening-redesigns.md`, `docs/memory/sites/blog.md`, `docs/PROCESS.md` |
| `docs/acknowledge/2026-07-10-hub-sync-decisions.md` | `docs/acknowledge/2026-07-10-hub-sync-decisions.md` |
| `docs/acknowledge/2026-09-06-bun-migration.md` | `docs/memory/sites/blog.md` |
| `docs/acknowledge/2026-12-15-redesign-v2.md` | `docs/acknowledge/2026-12-23-sharpening-direction.md`, `docs/history/2026-12-sharpening-redesigns.md` |
| `docs/acknowledge/2026-12-16-redesign-v2-implementation.md` | `docs/memory/sites/blog.md`, `docs/memory/development-pitfalls.md` |
| `docs/bug/2026-09-06-editor-undo-undefined.md` | `docs/bug/2026-09-06-editor-undo-undefined.md` |
| `docs/bug/2026-09-06-vercel-bun-lockfile-version.md` | `docs/memory/development-pitfalls.md` |
| `docs/feedback/2026-12-16-collinear-lines-and-user-viewport.md` | `docs/feedback/2026-12-16-collinear-lines-and-user-viewport.md` |
| `docs/feedback/2026-12-16-verification-time.md` | `docs/feedback/2026-12-16-verification-time.md` |
| `docs/feedback/2026-12-17-body-image-default-height.md` | `docs/feedback/2026-12-17-body-image-default-height.md` |
| `docs/history/2026-12-09-sharpening-first-attempt/acknowledge.md` | `docs/history/2026-12-sharpening-redesigns.md`, `docs/memory/sharpening-components.md` |
| `docs/history/2026-12-09-sharpening-first-attempt/qa.md` | `docs/memory/sharpening-components.md` |
| `docs/images/readme-home.png` | `docs/assets/blog.png` |
| `docs/memory/redesign-v2/{01,09}-*.md` | `docs/memory/sites/blog.md` |
| `docs/memory/redesign-v2/{02,16,21,23}-*.md` | `docs/memory/hub-api.md` |
| `docs/memory/redesign-v2/03-sharpening-brief.md` | `docs/memory/sharpening-components.md`, `docs/memory/sharpening-layout.md` |
| `docs/memory/redesign-v2/04-plan.md` | `docs/memory/sites/blog.md`, `docs/history/2026-12-sharpening-redesigns.md`, `docs/PROCESS.md` |
| `docs/memory/redesign-v2/{05,06,10,11,19}-*.md` | `docs/memory/sites/blog.md`, `docs/memory/sharpening-layout.md` |
| `docs/memory/redesign-v2/07-pages-report.md` | `docs/memory/sites/blog.md`, `docs/memory/nextjs.md`, `docs/memory/react-forms.md`, `docs/history/2026-12-sharpening-redesigns.md` |
| `docs/memory/redesign-v2/08-revision-1-report.md` | `docs/memory/sharpening-layout.md`, `docs/memory/sites/blog.md`, `docs/quality-assurance/verification.md`, `docs/history/2026-12-sharpening-redesigns.md` |
| `docs/memory/redesign-v2/12-hub-impl-recon.md` | `docs/memory/hub-api.md`, `docs/memory/file-upload.md` |
| `docs/memory/redesign-v2/13-next-impl-recon.md` | `docs/memory/nextjs.md`, `docs/memory/sharpening-components.md`, `docs/memory/sites/blog.md` |
| `docs/memory/redesign-v2/14-seo-geo-research.md` | `docs/memory/seo.md`, `docs/memory/sites/blog.md` |
| `docs/memory/redesign-v2/15-implementation-plan.md` | `docs/memory/sites/blog.md`, `docs/memory/hub-api.md`, `docs/memory/nextjs.md` |
| `docs/memory/redesign-v2/17-bblog-data-layer-contracts.md` | `docs/memory/sites/blog.md`, `docs/memory/nextjs.md`, `docs/memory/hub-api.md` |
| `docs/memory/redesign-v2/18-hub-read-admin-contracts.md` | `docs/memory/hub-api.md`, `docs/memory/sites/gumyo.md` |
| `docs/memory/redesign-v2/20-revision-3-report.md` | `docs/memory/sharpening-layout.md`, `docs/quality-assurance/verification.md` |
| `docs/memory/redesign-v2/22-mock-api-qa-contracts.md` | `docs/quality-assurance/verification.md` |
| `docs/memory/redesign-v2/24-hub-review-contract-changes.md` | `docs/memory/hub-api.md`, `docs/memory/sites/blog.md`, `docs/memory/sites/gumyo.md` |
| `docs/memory/redesign-v2/25-final-review-and-real-data.md` | `docs/memory/sites/blog.md`, `docs/memory/nextjs.md`, `docs/memory/development-pitfalls.md` |
| `docs/memory/site-links/01-plan-and-contract.md` | `docs/memory/hub-api.md` |
| `docs/memory/site-links/02-profile-contract.md` | `docs/memory/hub-api.md`, `docs/memory/sites/blog.md` |
| `docs/security-audit-2026-07-10.md` | `docs/quality-assurance/security.md` |
| `docs/utils/crop-log-banner.ts` | `docs/utils/blog/crop-log-banner.ts` |
| `docs/utils/editor-history-repro-harness.md` | `docs/bug/2026-09-06-editor-undo-undefined.md` |
| `docs/utils/index.md` | `docs/utils/README.md` |

`apps/calendar`:

| 원본 | 옮길 곳 |
| --- | --- |
| `docs/PROCESS.md` | `docs/memory/sites/calendar.md`, `docs/history/2026-12-sharpening-redesigns.md`, `docs/memory/environment.md`, `docs/PROCESS.md` |
| `docs/acknowledge/2026-07-10-hub-sync-decisions.md` | `docs/acknowledge/2026-07-10-hub-sync-decisions.md` |
| `docs/acknowledge/2026-12-14-sharpening-redesign.md` | `docs/acknowledge/2026-12-23-sharpening-direction.md`, `docs/memory/sites/calendar.md` |
| `docs/bug-hunt-2026-07-10.md` | `docs/bug/2026-07-10-calendar-event-range.md`, `docs/quality-assurance/known-issues.md` |
| `docs/history/2026-12-15-sharpening-redesign.md` | `docs/history/2026-12-sharpening-redesigns.md` |
| `docs/memory/sharpening-redesign/{component-mapping,foundation-notes}.md` | `docs/memory/sharpening-components.md` |
| `docs/memory/sharpening-redesign/decisions.md` | `docs/memory/sites/calendar.md`, `docs/memory/sharpening-components.md` |
| `docs/memory/sharpening-redesign/feature-inventory.md` | `docs/memory/sites/calendar.md`, `docs/quality-assurance/known-issues.md`, `docs/quality-assurance/verification.md` |
| `docs/memory/sharpening-redesign/layout-spec.md` | `docs/memory/sites/calendar.md`, `docs/memory/sharpening-layout.md` |
| `docs/quality-assurance/2026-12-15-sharpening-redesign.md` | `docs/quality-assurance/verification.md` |
| `docs/security-audit-2026-07-10.md` | `docs/quality-assurance/security.md` |
| `docs/utils/sharpening-visual-qa/README.md`, `docs/utils/sharpening-visual-qa/{checks-ai-marketing,checks-grid,checks-shell,example-check,final-shots,lib,screens,selfcheck,shot,smoke,zoom}.mjs`, `docs/utils/sharpening-visual-qa/mock-api.ts.txt`, `docs/utils/sharpening-visual-qa/package.json`, `docs/utils/sharpening-visual-qa/{restart-mock,start-servers,stop-servers}.sh` | `docs/utils/visual-qa/` |
| `docs/utils/sharpening-visual-qa/{probe-ai-mk,probe-fallback-out-of-month,probe-shell,probe-tint-opacity}.mjs` | 지움: 한 번 쓴 확인 스크립트 |

`apps/iidx-rank`:

| 원본 | 옮길 곳 |
| --- | --- |
| `AGENTS.md` | `AGENTS.md` |
| `CLAUDE.md` | 지움: 다른 문서와 같은 내용 |
| `README.md` | `README.md`, `docs/memory/sites/iidx-rank.md`, `docs/memory/environment.md` |
| `docs/ARCHITECTURE.md` | `docs/memory/sites/iidx-rank.md`, `docs/ARCHITECTURE.md`, `docs/memory/auth.md` |
| `docs/CACHE.md` | `docs/memory/sites/iidx-rank.md`, `docs/memory/nextjs.md` |
| `docs/COMMUNITY.md` | `docs/memory/sites/iidx-rank.md`, `docs/memory/rich-text.md`, `docs/memory/react-forms.md`, `docs/memory/file-upload.md`, `docs/memory/seo.md` |
| `docs/DEPLOYMENT.md` | `docs/memory/sites/iidx-rank.md`, `docs/PROCESS.md` |
| `docs/E-AMUSEMENT.md` | `docs/memory/sites/iidx-rank-eamusement.md`, `docs/memory/auth.md` |
| `docs/PROCESS.md` | `docs/memory/sites/iidx-rank.md`, `docs/history/iidx-rank.md`, `docs/PROCESS.md` |
| `docs/acknowledge.md` | `docs/memory/sites/iidx-rank.md`, `docs/acknowledge/2026-12-23-sharpening-direction.md` |
| `docs/acknowledge/2026-10-05-i18n-and-anonymous-preferences.md` | `docs/memory/i18n.md`, `docs/memory/sites/iidx-rank.md` |
| `docs/acknowledge/2026-10-06-admin-bootstrap-and-lamp-cycle.md` | `docs/memory/sites/iidx-rank.md` |
| `docs/acknowledge/2026-10-06-community-features.md` | `docs/memory/sites/iidx-rank.md`, `docs/memory/file-upload.md` |
| `docs/acknowledge/2026-10-06-ui-decisions-seo.md` | `docs/memory/sites/iidx-rank.md`, `docs/memory/seo.md` |
| `docs/acknowledge/2026-10-07-eamusement-import-oauth.md` | `docs/memory/sites/iidx-rank-eamusement.md`, `docs/memory/auth.md` |
| `docs/acknowledge/{2026-10-29-eamusement-web-collection,2026-11-03-eamusement-title-matching}.md` | `docs/memory/sites/iidx-rank-eamusement.md` |
| `docs/assets/app-icon.svg` | 지움: 같은 파일이 있음 |
| `docs/assets/screenshot.png` | 지움: 디자인을 바꾸기 전 화면 |
| `docs/bug/2026-10-05-signup-origin-rejection.md` | `docs/memory/auth.md` |
| `docs/bug/2026-10-06-audit-fixes.md` | `docs/memory/frontend-pitfalls.md`, `docs/memory/nextjs.md` |
| `docs/bug/2026-10-06-community-rollout.md` | `docs/memory/nextjs.md`, `docs/memory/frontend-pitfalls.md` |
| `docs/bug/2026-12-18-catalog-sqlite-busy.md` | `docs/bug/2026-12-18-libsql-sqlite-busy.md` |
| `docs/bug/production-shadcn-dependency.md` | 지움: 없앤 의존성 |
| `docs/feedback/2026-10-05-checker-density.md` | `docs/feedback/2026-10-05-checker-density.md`, `docs/memory/sites/iidx-rank.md` |
| `docs/feedback/2026-10-06-sidebar-user-list.md` | `docs/feedback/2026-10-06-sidebar-user-list.md` |
| `docs/history/{2026-10-05-auth-i18n-preferences-loading,2026-10-05-logo-lamp-grade}.md` | `docs/history/iidx-rank.md`, `docs/memory/sites/iidx-rank.md` |
| `docs/history/{2026-10-05-card-text-left-border,2026-10-06-ui-decisions-seo,sidebar-footer-alignment,vercel-observability}.md` | 지움: 이력에 한 줄만 남김 |
| `docs/history/{2026-10-05-compact-cards-modal-controls,2026-10-05-implementation,2026-10-06-community-features,2026-10-07-oauth-eamusement-import,loading-and-collapsed-sidebar,production-daily-sync-rank-sections}.md` | `docs/history/iidx-rank.md` |
| `docs/history/2026-10-06-audit-and-fixes.md` | `docs/memory/nextjs.md` |
| `docs/history/2026-10-06-native-mobile-scroll-sticky-ranks.md` | `docs/memory/frontend-pitfalls.md` |
| `docs/history/2026-10-06-sticky-layer-bottom-spacing-daily-sync.md` | `docs/memory/sites/iidx-rank.md`, `docs/history/iidx-rank.md` |
| `docs/quality-assurance/2026-10-06-audit-deferred.md` | `docs/quality-assurance/known-issues.md`, `docs/PROCESS.md` |
| `docs/quality-assurance/2026-10-06-ui-ux-audit.md` | `docs/quality-assurance/known-issues.md`, `docs/memory/i18n.md` |
| `docs/quality-assurance/2026-10-07-oauth-eamusement-import.md` | `docs/quality-assurance/verification.md`, `docs/quality-assurance/known-issues.md`, `docs/memory/auth.md` |
| `docs/quality-assurance/{deployment,loading-and-sidebar}.md` | 지움: 이력에 한 줄만 남김 |
| `docs/quality-assurance/{implementation,logo-lamp-grade}.md` | `docs/quality-assurance/verification.md` |

`apps/keyboard-studio`:

| 원본 | 옮길 곳 |
| --- | --- |
| `README.md` | `docs/memory/sites/keyboard-studio.md`, `README.md`, `docs/memory/environment.md` |

`apps/luck`:

| 원본 | 옮길 곳 |
| --- | --- |
| `README.md` | `docs/memory/sites/luck.md`, `README.md`, `docs/memory/environment.md` |

`apps/resume`:

| 원본 | 옮길 곳 |
| --- | --- |
| `README.md` | `docs/memory/sites/resume.md`, `README.md` |

`apps/scan-cropper`:

| 원본 | 옮길 곳 |
| --- | --- |
| `AGENTS.md` | `AGENTS.md` |
| `README.md` | `README.md`, `docs/memory/sites/scan-cropper-image-pipeline.md` |
| `docs/PROCESS.md` | `docs/history/scan-cropper.md`, `docs/PROCESS.md` |
| `docs/acknowledge/{2026-12-01-color-adjustments,2026-12-01-mobile-save}.md` | `docs/memory/sites/scan-cropper.md` |
| `docs/acknowledge/2026-12-01-pwa-seo-deployment.md` | `docs/memory/sites/scan-cropper.md`, `docs/PROCESS.md` |
| `docs/assets/*` | 지움: 디자인을 바꾸기 전 화면 |
| `docs/feedback/2026-12-01-layout-regressions.md` | `docs/feedback/2026-12-01-layout-regressions.md` |
| `docs/feedback/2026-12-01-readme-reference.md` | `docs/feedback/2026-12-01-readme-reference.md`, `README.md` |
| `docs/history/{2026-12-01-color-adjustments,2026-12-01-curves-color-mixer,2026-12-01-format-support,2026-12-01-i18n-save-loupe,2026-12-01-mobile-save,2026-12-01-pwa-seo-vercel,2026-12-01-selective-parametric-performance,2026-12-01-ui-formats-followup,2026-12-01-ui-refinements}.md` | `docs/history/scan-cropper.md` |
| `docs/history/{2026-12-01-format-expansion,2026-12-01-initial-scanner}.md` | `docs/history/scan-cropper.md`, `docs/memory/sites/scan-cropper-image-pipeline.md` |
| `docs/history/{2026-12-01-initial-scanframe,2026-12-01-ui-save-i18n}.md` | 지움: 다른 문서와 같은 내용 |
| `docs/history/2026-12-01-performance-pwa-guide.md` | `docs/history/scan-cropper.md`, `docs/memory/sites/scan-cropper.md` |
| `docs/memory/{color-adjustments,export-pipeline,mobile-performance,reference-algorithm}.md` | `docs/memory/sites/scan-cropper-image-pipeline.md` |
| `docs/memory/{edge-design,mobile-saving}.md` | `docs/memory/sites/scan-cropper.md` |
| `docs/memory/i18n.md` | `docs/memory/i18n.md`, `docs/memory/sites/scan-cropper.md`, `docs/quality-assurance/known-issues.md` |
| `docs/memory/image-decoding.md` | `docs/memory/sites/scan-cropper-image-pipeline.md`, `docs/quality-assurance/known-issues.md` |
| `docs/memory/pwa-offline.md` | `docs/memory/sites/scan-cropper.md`, `docs/memory/nextjs.md` |
| `docs/memory/seo.md` | `docs/memory/seo.md`, `docs/memory/sites/scan-cropper.md` |
| `docs/quality-assurance/scanframe.md` | `docs/quality-assurance/verification.md` |
| `docs/utils/pwa-assets.md` | `docs/memory/sites/scan-cropper.md` |

`apps/storage`:

| 원본 | 옮길 곳 |
| --- | --- |
| `docs/PROCESS.md` | `docs/memory/sites/storage.md`, `docs/history/2026-12-sharpening-redesigns.md`, `docs/memory/environment.md`, `docs/PROCESS.md` |
| `docs/acknowledge/2026-07-10-hub-sync-decisions.md` | `docs/acknowledge/2026-07-10-hub-sync-decisions.md` |
| `docs/acknowledge/2026-12-14-sharpening-redesign.md` | `docs/acknowledge/2026-12-23-sharpening-direction.md`, `docs/memory/sites/storage.md` |
| `docs/history/2026-12-15-sharpening-redesign.md` | `docs/history/2026-12-sharpening-redesigns.md` |
| `docs/memory/sharpening-redesign/component-mapping.md` | `docs/memory/sharpening-components.md` |
| `docs/memory/sharpening-redesign/decisions.md` | `docs/memory/sites/storage.md`, `docs/memory/sharpening-components.md`, `docs/quality-assurance/known-issues.md` |
| `docs/memory/sharpening-redesign/feature-inventory.md` | `docs/memory/sites/storage.md`, `docs/quality-assurance/known-issues.md`, `docs/quality-assurance/verification.md` |
| `docs/memory/sharpening-redesign/layout-spec.md` | `docs/memory/sites/storage.md`, `docs/memory/sharpening-layout.md` |
| `docs/memory/sharpening-redesign/setup-plan.md` | `docs/memory/sharpening-components.md`, `docs/memory/i18n.md`, `docs/memory/sites/storage.md` |
| `docs/quality-assurance/2026-12-15-sharpening-redesign.md` | `docs/quality-assurance/verification.md`, `docs/quality-assurance/known-issues.md`, `docs/memory/sharpening-components.md`, `docs/memory/frontend-pitfalls.md` |
| `docs/security-audit-2026-07-10.md` | `docs/quality-assurance/security.md`, `docs/memory/sites/storage.md` |
| `docs/utils/sharpening-visual-qa/README.md`, `docs/utils/sharpening-visual-qa/{checks-features,lib,matrix,probe-radius,screens,shot}.mjs`, `docs/utils/sharpening-visual-qa/{crop,linescan}.py`, `docs/utils/sharpening-visual-qa/mock-api.ts.txt`, `docs/utils/sharpening-visual-qa/package.json`, `docs/utils/sharpening-visual-qa/{restart-mock,start-servers,stop-servers}.sh` | `docs/utils/visual-qa/` |
| `docs/utils/sharpening-visual-qa/p0-check.mjs` | `docs/utils/visual-qa/`. 확인 두 개만 옮김 |
| `docs/utils/sharpening-visual-qa/{probe-dblclick,rv-mobile-focus}.mjs` | 지움: 한 번 쓴 확인 스크립트 |
| `docs/utils/sharpening-visual-qa/verify/{probe-a,probe-b}.mjs` | 지움: 한 번 쓴 확인 스크립트 |

`apps/trender`:

| 원본 | 옮길 곳 |
| --- | --- |
| `docs/PROCESS.md` | `docs/memory/sites/trender.md`, `docs/history/trender.md`, `docs/PROCESS.md` |
| `docs/ai.md` | `docs/history/trender.md` |
| `docs/db/legacy-schema.md` | `docs/memory/sites/trender-hub-schema.md` |
| `docs/history/2026-06-29-report-depth.md` | `docs/history/trender.md` |
| `docs/history/2026-06-30-lang-segmentation-tz.md` | `docs/history/trender.md`, `docs/bug/2026-07-01-trender-published-at-timezone.md` |
| `docs/history/2026-06-session.md` | `docs/history/trender.md`, `docs/memory/sites/trender-sources.md` |
| `docs/history/2026-07-01-prose-overflow-and-tz-filter.md` | `docs/bug/2026-07-01-trender-published-at-timezone.md`, `docs/memory/rich-text.md`, `docs/memory/development-pitfalls.md` |
| `docs/history/2026-07-02-per-page-revalidate-button.md` | `docs/history/trender.md`, `docs/memory/nextjs.md` |
| `docs/history/2026-09-11-hada-md-410-and-bookmark-viewed.md` | `docs/bug/2026-09-11-trender-geeknews-410.md`, `docs/PROCESS.md` |
| `docs/memory/ops-and-gotchas.md` | `docs/memory/sites/trender.md`, `docs/memory/sites/trender-hub-schema.md`, `docs/memory/sites/trender-sources.md`, `docs/memory/nextjs.md`, `docs/memory/development-pitfalls.md` |
| `docs/parsing/*` | `docs/memory/sites/trender-sources.md` |
| `docs/sources.md` | `docs/memory/sites/trender-sources.md` |
| `docs/utils/backfill/README.md` | `docs/history/trender.md`, `docs/memory/sites/trender-hub-schema.md`. 확인 뒤 지움 |
| `docs/utils/backfill/{fix-report-created,inline,report-backfill,translate-backfill,tz-published-fix}.ts` | 확인 뒤 지움 |

`apps/trip`:

| 원본 | 옮길 곳 |
| --- | --- |
| `cloudflare/mail-worker/README.md` | `cloudflare/trip-mail-worker/`, `docs/memory/auth.md` |
| `docs/ARCHITECTURE.md` | `docs/memory/sites/trip.md`, `docs/ARCHITECTURE.md`, `docs/memory/i18n.md`, `docs/memory/rich-text.md`, `docs/memory/nextjs.md` |
| `docs/CONVENTIONS.md` | `AGENTS.md`, `docs/memory/i18n.md`, `docs/memory/react-forms.md` |
| `docs/HANDOFF.md` | `docs/PROCESS.md`, `docs/memory/sites/trip-data-model.md` |
| `docs/PROCESS.md` | `docs/history/trip.md`, `docs/PROCESS.md`, `docs/memory/development-pitfalls.md` |
| `docs/acknowledge/{0001,0005,0006,0008,0011,0014,0015,0021,0022,0024,0028,0029,0037,0040}-*.md` | `docs/memory/sites/trip.md` |
| `docs/acknowledge/0002-fully-structured-data-model.md` | `docs/memory/sites/trip-data-model.md` |
| `docs/acknowledge/{0003,0017,0039}-*.md` | `docs/memory/auth.md`, `docs/memory/sites/trip.md` |
| `docs/acknowledge/0004-table-and-cookie-prefix.md` | `docs/memory/sites/trip-data-model.md`, `docs/memory/auth.md` |
| `docs/acknowledge/0007-motion-always-on.md` | `docs/memory/sites/trip.md`, `docs/acknowledge/2026-12-23-sharpening-direction.md` |
| `docs/acknowledge/{0009,0012,0013,0023}-*.md`, `docs/acknowledge/README.md` | 지움: 뒤 결정으로 대체 |
| `docs/acknowledge/0010-server-rendering-without-skeleton.md` | `docs/acknowledge/2026-12-25-single-app.md`, `docs/memory/nextjs.md`, `docs/memory/sites/trip.md` |
| `docs/acknowledge/{0016,0020,0025,0035}-*.md` | `docs/memory/sites/trip.md`, `docs/memory/sites/trip-data-model.md` |
| `docs/acknowledge/{0018,0019}-*.md` | `docs/memory/react-forms.md` |
| `docs/acknowledge/0026-r2-server-upload.md` | `docs/memory/file-upload.md` |
| `docs/acknowledge/0027-tiptap-editor-with-youtube.md` | `docs/memory/rich-text.md` |
| `docs/acknowledge/0030-seo-geo-jsonld-analytics.md` | `docs/memory/seo.md`, `docs/memory/sites/trip.md` |
| `docs/acknowledge/0031-workflow-agent-policy-and-phase-4-gates.md` | `docs/feedback/2026-09-10-verify-once.md` |
| `docs/acknowledge/0032-community-implementation-details.md` | `docs/memory/sites/trip.md`, `docs/memory/nextjs.md`, `docs/memory/auth.md` |
| `docs/acknowledge/0033-roadmap-expansion-i18n-auth-community.md` | `docs/memory/sites/trip.md`, `docs/PROCESS.md` |
| `docs/acknowledge/0034-session-4-ui-corrections.md` | `docs/memory/sites/trip.md`, `docs/memory/development-pitfalls.md` |
| `docs/acknowledge/0036-public-boards-menu-section-tiers-and-grid.md` | `docs/memory/sites/trip.md`, `docs/feedback/2026-09-10-verify-once.md` |
| `docs/acknowledge/0038-i18n-next-intl-routing-message-keys-and-scope.md` | `docs/memory/i18n.md` |
| `docs/acknowledge/0041-developer-api-and-personal-access-tokens.md` | `docs/memory/sites/trip-developer-api.md` |
| `docs/acknowledge/0042-sharpening-design-system.md` | `docs/memory/sites/trip.md`, `docs/acknowledge/2026-12-23-sharpening-direction.md`, `docs/memory/sharpening-layout.md`, `docs/memory/sharpening-components.md` |
| `docs/bug/2026-09-09-editor-forms-and-print.md` | `docs/bug/2026-09-09-trip-editor-forms-and-print.md` |
| `docs/bug/2026-09-10-post-detail-500-on-vercel.md` | `docs/bug/2026-09-10-trip-post-detail-500.md`, `docs/memory/rich-text.md` |
| `docs/developer-api.md` | `docs/memory/sites/trip-developer-api.md` |
| `docs/env.md` | `docs/memory/environment.md` |
| `docs/feedback/2026-09-09-viewer-visual-feedback.md` | `docs/feedback/2026-09-09-trip-viewer-visual.md` |
| `docs/history/*` | `docs/history/trip.md` |
| `docs/legal/README.md` | `docs/memory/sites/trip.md` |
| `docs/legal/{privacy,terms}.en.md`, `docs/legal/{privacy,terms}.ja.md`, `docs/legal/{privacy,terms}.ko.md` | 지움: 화면 문구가 원본 |
| `docs/memory/data-model.md` | `docs/memory/sites/trip-data-model.md` |
| `docs/memory/research-2026-09-09-r2-ai-tiptap.md` | `docs/memory/sites/trip.md`, `docs/memory/file-upload.md`, `docs/memory/rich-text.md` |
| `docs/memory/research-2026-09-10-mail-i18n-auth.md` | `docs/memory/auth.md`, `docs/memory/i18n.md` |
| `docs/osaka-trip-interactive.html` | 확인 뒤 지움 |
| `docs/quality-assurance/2026-09-09-viewer-editor-checklist.md` | `docs/quality-assurance/verification.md` |
| `docs/quality-assurance/2026-09-10-community-editor-checklist.md` | `docs/quality-assurance/verification.md`, `docs/PROCESS.md`, `docs/memory/development-pitfalls.md` |
| `docs/quality-assurance/2026-09-13-print-visibility-checklist.md` | `docs/memory/sites/trip.md` |
| `docs/roadmap.md` | `docs/PROCESS.md` |

## 완료 기준

- [ ] `git ls-files` 의 결과에 `apps/*/docs` 와 앱의 README 가 없다
- [ ] "파일별 대응표" 의 모든 줄에서 옮길 곳을 확인했다. 옮길 곳의 파일은 모두 있다. 내용을 끝까지 견주지 못한 원본은 아래에 있다
- [x] "반드시 남길 내용" 의 항목마다 들어 있는 문서가 있다
- [x] `docs/feedback` 에 13개가 있고 지적마다 파일이 하나다. 이 계획 뒤에 받은 지적 하나를 더해 14개다
- [ ] `known-issues.md` 에 이미 고친 문제가 없고, 남은 문제는 번호가 하나씩이다. 번호 대신 사이트마다 목록으로 적었다. 연동 점검의 앱 문제 47건은 다시 확인하지 않았다
- [ ] "옮길 때 빼는 것의 종류" 를 새 문서 전체에서 검색해 0건이다. 이메일 주소와 개인 경로는 0건이다. `docs/HANDOFF.md` 6절의 작업 방식 허가 한 줄은 사용자의 결정이라 남겼다
- [x] 새 문서의 상대 링크가 모두 열린다
- [x] `docs/HANDOFF.md` 의 문서 지도가 새 경로와 같다
- [ ] 존댓말과 영어 본문, `apps/` 로 시작하는 지금 경로가 새 문서에 남아 있지 않다. 이력 문서의 원본 표는 예외다

원본을 지우기 전에 끝까지 견줄 문서:

- blog 의 `redesign-v2` 가운데 아래 아홉 개. 05, 07, 17, 18, 19, 23 은 끝까지 견줘 빠진 내용을 옮겼다. 아홉 개는 결론, 결정, 함정이 모인 절을 먼저 읽었고 나머지 절이 남았다. 대부분 구현 전의 조사와 시안의 설명이라 옮기기 전에 지금 코드로 확인한다
    - 01: 0, 7절과 4절의 일부를 읽었다. 1~3, 5, 8~10절이 남았다
    - 02: 8절과 9.3, 9.4절을 읽었다. 나머지가 남았다
    - 03: 7절과 4.7절, 1절의 대부분을 읽었다. 2~6절의 나머지와 8~10절이 남았다
    - 04: 2.6, 3.1, 3.2, 7, 8절을 읽었다. 나머지가 남았다
    - 08: 묶음마다의 "지시와 다르게 한 것" 과 "남은 문제" 를 읽었다. 사용 계약, 검증, 독립 리뷰가 남았다
    - 12: 0절과 5.5절의 일부를 읽었다. 나머지는 hub 의 구현이다
    - 13: 0, 5절과 2, 3절의 일부를 읽었다. 1, 4, 7~9절이 남았다
    - 14: 0절과 4, 8절의 일부를 읽었다. 1~3, 5, 6절과 9, 10절이 남았다
    - 15: 2절의 대부분과 6.6, 6.7, 10절을 읽었다. 3~5, 7~9절이 남았다
- calendar 의 `component-mapping.md`, `layout-spec.md`, `feature-inventory.md` 의 일부
- storage 의 `component-mapping.md`, `layout-spec.md`, `setup-plan.md`, `feature-inventory.md` 의 일부
- trip 의 약관 초안 가운데 영어와 일본어 네 개. 옮기지 않고 지울 파일이다
