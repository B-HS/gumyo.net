# 작업 이력 — Sharpening 재디자인 (2026-12-14 ~ 2026-12-15)

브랜치 `feat/sharpening-redesign`(`vercel` 의 `e7eadb4` 에서 분기) → `vercel` fast-forward 병합. 합의는 [../acknowledge/2026-12-14-sharpening-redesign.md](../acknowledge/2026-12-14-sharpening-redesign.md), 세부 결정과 설계는 [../memory/sharpening-redesign/](../memory/sharpening-redesign/), 검증 기록과 테스트 부채는 [../quality-assurance/2026-12-15-sharpening-redesign.md](../quality-assurance/2026-12-15-sharpening-redesign.md) 에 있다.

## 진행 방식

메인 세션(Fable)이 조율 · 결정 · 검증 · 커밋을 맡고, 조사와 구현은 Workflow 의 에이전트(opus · sonnet)가 했다. Agent 도구의 서브에이전트는 쓰지 않았다.

| Workflow | 내용 | 에이전트 |
| --- | --- | --- |
| A 조사 · 설계 | 기능 목록(sonnet), 컴포넌트 대응(opus), 설치 계획(sonnet), 배치 설계서(opus), 설계서 검증(opus), 화면 확인 도구와 재디자인 전 캡처(opus) | 6 |
| B 기반 | 설치(sonnet) → 테마 · 글꼴 · 문구 키(sonnet) → 전역 프로바이더 · 공용 조각 · 스모크(opus) | 3 |
| C 화면 재구성 | 묶음 A ~ G 병렬(opus 3 · sonnet 4) → 통합(opus) → 정리(sonnet) | 9 |
| D1 리뷰 | 화면 측정(opus), 기능 동작 점검(opus), 규칙 대조 2구역(opus), 동작 회귀(opus), 코드 규칙(sonnet), 스크린샷 판독 3구역(opus), 반박 검증(opus) | 10 |
| D2 지적 반영 | 수정 4묶음 병렬(opus 3 · sonnet 1) → 통합 재측정(opus) | 5 |

D1 은 2026-12-15 00:55 에 사용량 한도로 결과 없이 중단됐고, 같은 날 18:54 에 처음부터 다시 돌렸다.

## 커밋

| 커밋 | 내용 |
| --- | --- |
| `e7eadb4` · `0feb7e8` · `40e5006` | 합의 · 체크리스트, 작업 브랜치와 병합 지시, 조사 · 설계 문서와 결정 |
| `b2319d0` | Sharpening tarball 3개 벤더링, `lucide-react` 추가, `radix-ui` 1.8.4 · `tailwindcss` 4.3.5 |
| `65ed535` | 문구 키 32개(ko · en · jp) |
| `6fbb6d7` | 테마 · 글꼴 · 전역 프로바이더, 글꼴 파일 3개 삭제 |
| `f6f9005` | 공용 닫기 버튼 · 불러오기 오류 표시 · 중단점 상수 |
| `2b8ed83` | 공개 전환 성공 문구 수정 |
| `5b2a4ff` | 전 화면 재구성(49개 파일) |
| `7f4290d` | 옛 `shared/ui` 17개 · `components.json` 삭제, 미사용 의존성 4개 제거 |
| `be1dd99` · `d97895a` | 진행 기록, 화면 확인 도구 보관 |
| `2507438` | 리뷰 지적 36건 반영 |
| `0bd8bf8` | 검증 기록 · 작업 이력 · 결정 문서 정리. 이 커밋까지 `vercel` 로 fast-forward 병합(2026-12-15 21:34), Vercel 운영 배포 성공 |

## 결과 요약

- `shared/ui` 19개 중 18개를 `@sharpening/shadcn` 패키지 컴포넌트로 바꾸고 1개(미사용 `badge`)를 지웠다. 로컬 `shared/ui` 에는 `close-bar-button` · `load-error-alert` · `bar-icon-button` · `brand-mark` 가 남는다.
- 의존성: `@sharpening/css` · `@sharpening/shadcn` · `@sharpening/scrollbar-toc`(tarball) · `lucide-react` 추가, `tw-animate-css` · `shadcn` · `@radix-ui/react-scroll-area` · `framer-motion` 제거.
- 화면: 헤더(40 / 44px 단일 바, 테마 순환 버튼), `/storage` 뷰포트 고정 워크벤치(폴더 트리 256px · 내용 열 · 상세 레일 또는 Sheet · 서브 바 · 전송 띠 · 페이지 이동 바), 랜딩, 로그인, 마이페이지, 404, 오류.
- 검증: tsc 통과, eslint 0, test 108 pass, build 성공, 화면 측정 306 + 120 + 10조합 FAIL 0, 기능 동작 점검 127회 중 120 PASS(남은 7회는 기존 문제 2종).

## 후속 후보 중 먼저 볼 것

1. 서버 액션 오류가 클라이언트에 일반 오류로 와서 이름 중복 같은 오류 문구와 401 로그인 이동이 동작하지 않는다(토스트가 보이면서 눈에 띄게 됨).
2. 끌어 놓기 대상이 포인터 아래가 아니라 끌고 있는 표시 상자 기준으로 정해진다.
3. `@sharpening/shadcn` 패키지 결함 2건(상세 레일 옆에 남는 스크롤 막대, `AlertDialog` 머리 · 바닥 이중선)은 Sharpening 저장소에 보고할 일이다.
4. `next dev` 가 만드는 `AGENTS.md` 를 커밋할지 `.gitignore` 에 넣을지 정하지 않았다(지금은 추적하지 않는다).
