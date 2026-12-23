# 합의 — Sharpening 재디자인 (2026-12-14)

> 설치 방식(D-1)은 [PROCESS.md](../PROCESS.md) 작업 6 으로, 브랜치와 병합 방식(D-9)은 [모노레포 통합 범위](../../../../docs/acknowledge/2026-12-23-monorepo-scope.md)로 바뀌었다.

브랜치: 작업은 `feat/sharpening-redesign`(`vercel` 의 `e7eadb4` 에서 분기), 전부 끝나면 운영 브랜치 `vercel` 로 병합한다. 세부 조사 · 설계 문서는 [../memory/sharpening-redesign/](../memory/sharpening-redesign/) 에 둔다.

## 사용자 지시

1. Sharpening 디자인 시스템(`/Users/hyunseokbyun/development/sharpning`)으로 storage 의 디자인을 바꾼다.
2. 좋은 변환 선례는 mail(`/Users/hyunseokbyun/development/mail`)이다. 같은 방식으로 진행한다.
3. 메인 세션(Fable)은 조율만 한다. Agent 도구의 서브에이전트는 쓰지 않고, Workflow 의 에이전트를 opus 와 sonnet 으로 나눠 조사 · 구현한다.
4. (작업 중 추가) 다 끝나면 병합까지 한다 → 정리 · 리뷰 · 화면 확인이 끝난 뒤 작업 브랜치를 `vercel` 로 병합하고 push 한다.

## 메인 세션 결정 (지시 범위 안, mail 선례 기준)

| # | 주제 | 결정 | 근거 |
| --- | --- | --- | --- |
| D-1 | 설치 | tarball 3개(`css` · `scrollbar-toc` · `shadcn` 0.1.0)를 `vendor/sharpening/` 에 커밋하고 상대 경로로 의존한다. `lucide-react` 추가, `radix-ui` · `tailwindcss` · `@tailwindcss/postcss` 최신 | npm 미게시. mail `vendor/sharpening/*.tgz` 와 sha256 이 같다(2026-12-13 17:26 빌드, `render-items.js` 포함) |
| D-2 | 글꼴 | `next/font/local`(M PLUS 1 Code, Nanum Gothic)을 지우고 Sharpening 글꼴 목록(`--sp-font-sans`, `--sp-font-mono`)을 쓴다 | mail D-2 와 같음. 토큰 값을 앱에서 덮어쓰지 않는다 |
| D-3 | 테마 | 팔레트 `neutral`, 반경 `micro` 고정. `next-themes` 를 `attribute={['class', 'data-theme']}`, `defaultTheme='system'` 으로 연결하고 헤더에 테마 순환 버튼(라이트 → 다크 → 시스템)을 하나 둔다. 팔레트 · 반경 선택 UI 는 만들지 않는다 | 지금 화면은 라이트 고정이고 Sharpening 기본은 다크다. 전환 수단이 없으면 한쪽 테마를 쓸 수 없게 된다. 이번 작업에서 유일하게 더하는 기능이다 |
| D-4 | 화면 모델 | `/storage` 는 뷰포트 고정 워크벤치(헤더 아래 패널별 스크롤). 랜딩 · 로그인 · 마이페이지 · 404 · 오류는 문서 스크롤 | Sharpening RULES 5절 분할 워크벤치 |
| D-5 | 아이콘 | 앱 코드는 `@phosphor-icons/react` 유지. 패키지 내부의 lucide 는 그대로 둔다 | mail D-12 와 같음. 전면 교체는 범위 밖 |
| D-6 | 기능 | 기존 기능은 전부 쓸 수 있어야 한다. 테마 버튼 외에 새 기능을 더하지 않는다. zustand 스토어, dnd-kit 이동, TanStack Query, 자체 i18n(ko · en · jp), better-auth 는 그대로 둔다 | [2026-07-10 합의](./2026-07-10-hub-sync-decisions.md) 15번(zustand 유지) |
| D-7 | 패키지 | `node_modules` 안의 Sharpening 파일과 토큰 값을 고치지 않는다. 패키지에 맞는 컴포넌트가 없으면 로컬 컴포넌트를 Sharpening 토큰 · 규칙으로 칠한다. 블루프린트 칸을 채우려고 내용 없는 요소를 만들지 않는다 | mail 원칙과 같음 |
| D-8 | 기본값 | 본문 글자 12px, 툴팁 지연 200ms 등 Sharpening 기본값을 따른다 | mail D-14 와 같음 |
| D-9 | Git | 작업 브랜치 `feat/sharpening-redesign` 에서 검증이 끝난 단계마다 커밋하고 그 브랜치에 push 한다. 전부 끝나면 `vercel` 로 fast-forward 병합하고 push 한다(운영 배포). 커밋 메시지는 최근 히스토리 8건과 같은 Conventional Commits + 영어 설명으로 쓴다 | 사용자 지시 4번. mail 과 같은 흐름(작업 브랜치 → `vercel` fast-forward 병합). [2026-07-10 합의](./2026-07-10-hub-sync-decisions.md) 12번(push 는 별도 요청 시)은 이 지시로 이번 작업에 한해 대체된다. 7번은 영어 명령형 평문이라고 적었지만 이후 커밋(`b5375a6` ~ `8ed2c8d`)은 Conventional 형식이다 |
| D-10 | 화면 확인 | 저장소 밖 작업 폴더에서 모의 API + `next dev` + Playwright(헤드리스 Chromium)로 화면을 그려 확인한다. `.env` 계열 파일은 읽지도 쓰지도 않는다 | mail `docs/utils/sharpening-visual-qa` 선례 |

조사 결과로 정해지는 세부 결정(컴포넌트 대응, 배치, 로컬 유지 목록)은 [../memory/sharpening-redesign/decisions.md](../memory/sharpening-redesign/decisions.md) 에 적는다.

## 조사 전에 확인한 사실

- `sonner` 의 `toast` 를 6개 파일이 17곳에서 호출하지만 `<Toaster />` 를 그리는 곳이 없다(`grep -rn Toaster` 0건). 지금은 업로드 성공 · 오류 토스트가 화면에 나오지 않는다. 재디자인에서 Sharpening `Toaster` 를 루트 레이아웃에 두면 토스트가 보이기 시작한다(동작 변경).
- 기준선(2026-12-14): `bunx tsc --noEmit` 통과, `bun test` 102 pass, `bun run build` 성공. bun 1.4.5, node 26.13.1.
