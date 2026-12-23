# PROCESS — storage (의존성 최신화 · 버그 수정 · 보안 · 컨벤션 리팩토링)

> 규칙: 루트 [AGENTS.md](../../../AGENTS.md). 합의: [docs/acknowledge/2026-07-10-hub-sync-decisions.md](./acknowledge/2026-07-10-hub-sync-decisions.md). 모노레포 전체 인계: [docs/HANDOFF.md](../../../docs/HANDOFF.md)
> 런타임 bun. 2026-12-23 부터 모노레포 `B-HS/gumyo.net` 의 `apps/storage` 에서 작업한다(작업 7). 작업은 `dev` 에 push 하고 배포는 `main` 에서 한다. 커밋은 한국어 Conventional Commits 다.
> 작업 1 ~ 6 의 커밋 해시와 `vercel` 브랜치는 옛 레포 `B-HS/Storage` 의 것이다. 커밋 이력은 옮기지 않았다.

## 작업 7 — 모노레포 이전 (2026-12-23)

> 범위와 결정: 루트 [docs/acknowledge/2026-12-23-monorepo-scope.md](../../../docs/acknowledge/2026-12-23-monorepo-scope.md). 전체 진행 상태: 루트 [docs/PROCESS.md](../../../docs/PROCESS.md)

- [x] a. 옛 레포 `B-HS/Storage` 의 `bb0728f` 를 `apps/storage` 로 옮겼다(커밋 `cc8b366`)
- [x] b. 의존성: 앱의 `bun.lock` 대신 루트 `bun.lock` 하나를 쓰고, 공통 버전은 루트 `package.json` 의 `workspaces.catalog` 에서 정한다. 앱에만 버전을 적은 것은 `@phosphor-icons/react` · `zustand` · `msw` 다. 설치는 루트에서 `bun install` 한 번으로 한다
- [x] c. 상대 경로 import 를 alias 로 바꿨다(커밋 `3b6b843`). alias 는 `tsconfig.json` 의 `@/*` · `@app/*` · `@widgets/*` · `@features/*` · `@entities/*` · `@shared/*` 이고, 루트의 `bun run check:imports` 가 검사한다
- [x] d. 디자인: 옮기기 전부터 Sharpening `0.3.0` 을 쓰고 있어 바꾼 것이 없다
- [x] e. 검증: `bun run typecheck` 오류 0 · `bun run test` 108 pass · `bun run lint` 통과 · 루트 `bun run check:imports` 통과. 빌드 결과는 루트 `docs/PROCESS.md` 2절에 있다
- [ ] f. Vercel 프로젝트의 레포와 Root Directory(`apps/storage`) 변경. 바꾸기 전까지 운영은 옛 레포에서 배포된다

실행: 루트에서 `bun run --cwd apps/storage dev`. b-hub 와 함께 띄우는 방법은 루트 [docs/utils/local-hub/README.md](../../../docs/utils/local-hub/README.md) 에 있다.

| 환경변수 | 쓰는 곳 | 없을 때 |
| --- | --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | `shared/constant/api.ts`, `proxy.ts` 의 CSP | `http://localhost:9999` |
| `NEXT_PUBLIC_UPLOAD_SERVER_URL` | `shared/constant/api.ts`, `proxy.ts` 의 CSP | 업로드 주소는 API 주소를 쓴다 |
| `NEXT_PUBLIC_MAX_UPLOAD_SIZE_BYTES` | `entities/drive/upload.ts` | 100 GiB |

값은 레포에 없다.

## 작업 6 — Sharpening 을 npm 패키지로 전환 (2026-12-19)

> 지시: Sharpening 이 npm 에 게시됐으므로 `vendor/` tarball 대신 npm 에서 설치한다. 컴포넌트 패키지의 이름은 `@sharpening/shadcn` 에서 `@sharpening/core` 로 바뀌었다.

- [x] a. 의존성: tarball 3개(`vendor/sharpening/`) 의존을 지우고 `@sharpening/core` · `@sharpening/css` · `@sharpening/scrollbar-toc` `0.3.0` 을 npm 에서 설치. `bun.lock` 은 `lockfileVersion` 1 그대로. tarball 파일 삭제
- [x] b. import 경로 `@sharpening/shadcn/*` → `@sharpening/core/*`(코드 40개 파일, `app/globals.css` 의 테마 import 포함)
- [x] c. 검증: `bun run typecheck` 오류 0 · `bun test` 108 pass · `bun run lint` 통과 · `bun run build` 통과
- 쓰던 tarball 과 `0.3.0` 의 소스 차이는 `table.tsx` · `code-block.tsx` · `virtual-scroll.tsx` 3개다(`Table` · `CodeBlock` 의 가로 스크롤을 `VirtualScroll` 막대가 맡음). 이 컴포넌트가 쓰이는 화면을 브라우저에서 다시 보지는 않았다

## 작업 5 — Sharpening 재디자인 (2026-12-14 ~ 2026-12-15)

> 합의: [docs/acknowledge/2026-12-14-sharpening-redesign.md](./acknowledge/2026-12-14-sharpening-redesign.md). 조사 · 설계: [docs/memory/sharpening-redesign/](./memory/sharpening-redesign/).
> 진행 방식: 메인 세션은 조율 · 결정 · 검증 · 커밋, 조사와 구현은 Workflow(opus · sonnet). 작업 브랜치 `feat/sharpening-redesign` 에 Conventional Commits + 영어 설명으로 커밋 · push 하고, 전부 끝나면 `vercel` 로 병합한다.

- [x] 0. 기준선: tsc 통과 · test 102 pass · build 성공, tarball 해시가 mail 사본과 같음
- [x] 1. 조사 · 설계(Workflow A): 기능 목록(F-001 ~ F-164) · 컴포넌트 대응 · 설치 계획 · 화면 배치안(1,602줄) · 배치안 검증, 화면 확인 도구와 재디자인 전 화면 캡처 81장
- [x] 2. 세부 결정 기록(`docs/memory/sharpening-redesign/decisions.md`): Q-1 ~ Q-13, V-1 ~ V-5, E-1 ~ E-12
- [x] 3. 기반(Workflow B): tarball 벤더링 · 의존성(`b2319d0`) → 문구 키 32개(`65ed535`) → 테마 · 글꼴 · 전역 프로바이더(`6fbb6d7`) → 공용 조각(`f6f9005`) → 공개 전환 문구 수정(`2b8ed83`). tsc 통과 · test 102 pass · build 성공, 깨끗한 사본 `bun install --frozen-lockfile` 통과
- [x] 4. 화면 재구성(Workflow C): 묶음 A ~ G(헤더 · 워크벤치 골격 · 폴더 트리 · 내용 · 상세와 오버레이 · 랜딩 · 로그인 · 마이페이지 · 404 · 오류) 병렬 구현과 통합. tsc 통과 · eslint 0 · test 102 pass · build 성공, 금지 패턴 0건, F-001 ~ F-164 코드 대조
- [x] 5. 정리와 리뷰, 지적 반영
    - [x] 정리: 옛 `shared/ui` 17개 · `components.json` 삭제, `tw-animate-css` · `shadcn` · `@radix-ui/react-scroll-area` · `framer-motion` 제거, `globals.css` 정리본(`7f4290d`)
    - [x] 리뷰(Workflow D1): 지적 111건 → 수정 36건 · 후속 후보 28건 · 기각 6건
    - [x] 지적 반영(Workflow D2): 36건 모두 반영(`2507438`)
- [x] 6. 화면 확인: 32개 화면 × 380 ~ 1920px × 다크 · 라이트 306조합 FAIL 0, 굵은 포인터 120조합 FAIL 0, 2560 · 3840px 10조합 FAIL 0, 기능 동작 점검 127회 중 120 PASS(남은 7회는 기존 문제 2종)
- [x] 7. 최종 검증(tsc 통과 · eslint 0 · test 108 pass · build 성공 · 깨끗한 사본 고정 설치 통과)과 문서 정리(`docs/history/2026-12-15-sharpening-redesign.md`, `docs/quality-assurance/2026-12-15-sharpening-redesign.md`, `docs/utils/sharpening-visual-qa` 갱신, `decisions.md` R-1 ~ R-11)
- [x] 8. `vercel` 로 fast-forward 병합 · push(`8ed2c8d..0bd8bf8`, 커밋 14개), 배포 확인: 병합 전 프리뷰 배포 성공, 운영 배포 `Ready`(빌드 24초). `https://storage.gumyo.net` 의 `/` · `/login` · `/storage` · `/mypage` 가 200, 없는 경로가 404, HTML 에 `data-palette='neutral'` · `data-radius='micro'`, CSS 에 `--sp-background`, CSP 헤더 유지

## 작업 1 — 의존성 최신화 · 기준선 green 화 (Phase 1)

- [x] a. 전체 의존성 최신화 (typescript 5.x 유지 · @types/node major 유지 · eslint peer 범위 내)
- [x] b. next 16.2.x (정확버전 고정 갱신) + eslint-config-next 동반 갱신
- [x] c. stale 테스트 수정: upload.test.ts 의 100MB 상한 가정을 env 기반(NEXT_PUBLIC_MAX_UPLOAD_SIZE_BYTES) 현행 코드에 맞게 갱신
- [x] d. 검증: `bunx tsc --noEmit` → `bun run build` → `bun test` (102 전부 pass 목표)
- [x] e. 커밋 (영어 평문)

## 작업 2 — mimeFilter dead path 버그 수정 (합의 9번)

- [x] a. hub 의 GET /api/drive/assets 쿼리 스키마에 mimeType 지원 여부 확인
- [x] b. 지원 시: AssetListParams · listAssets 에 mimeType 배선. 미지원 시: hub 쪽 스키마 확장과 함께 수정 (hub 작업으로 연계)
- [x] c. 테스트 + 커밋

## 작업 3 — 보안 (Phase 2)

- [x] a. Workflow(opus·xhigh) 심층 보안 감사
- [x] b. 발견 이슈 중 심각·운영 지장 이슈 즉시 수정 (CSP unsafe-inline/unsafe-eval 하드닝 검토 포함)
- [x] c. 리포트 docs/ 기록 + 커밋

## 작업 4 — 컨벤션 리팩토링 (합의 11번)

- [x] a. zustand(shared/store/storage-store.ts) 유지 결정. 당초 합의 11번(전면 리팩토링)에서 제거 대상이었으나, 사용자가 유지로 확정하고 컨벤션도 조건부 허용으로 갱신됨. 코드 변경 없음. 결정 근거: [docs/acknowledge/2026-07-10-hub-sync-decisions.md](./acknowledge/2026-07-10-hub-sync-decisions.md) 15번
- [x] b. features 레이어 비즈니스 로직 위젯 이관: delete-confirm-dialog(직접 api 호출+무효화) · file-detail-panel(useEffect raw fetch → useQuery)
- [x] c. shared/ui/virtual-scroll.tsx useCallback 제거 + 매직넘버 상수화
- [x] d. dead constant 정리 (ASSET_DOWNLOAD)
- [x] e. 검증(tsc → build → test) + 커밋

## 진행 로그

- 2026-07-10: 정찰 완료(기준선 tsc PASS · test 101/1 fail — stale 테스트), 합의 문서 기록, 체크리스트 작성.
- 2026-07-10: 작업 1 완료 — 의존성 최신화 · stale 업로드 테스트 env 기반 수정 · test 102 pass · 커밋 b5375a6.
- 2026-07-10: 보안 감사 완료. production CSP unsafe-eval 제거+object-src none(test 102 pass). 커밋 2bf9fdb. 리포트: docs/security-audit-2026-07-10.md
- 2026-07-10: 작업 2(mimeFilter, hub 지원 확인 후 배선) + 작업 4 부분(virtual-scroll useCallback, features 로직 이관, dead constant) 완료. test 102 pass. 커밋 adc76ab.
- 2026-07-10: zustand 제거는 사용자 판단으로 철회 — 유지 결정. 컨벤션이 전역 상태 라이브러리를 조건부 허용으로 갱신됨. 작업 4a 를 "유지 결정"으로 정정, acknowledge 15번 기록. 코드 무변경.
- 2026-07-10: docs 검수. PROCESS·security-audit·acknowledge 를 실제 코드(git log·파일)와 대조. 드리프트 정정: (1) zustand 유지로 정정, (2) security-audit STORAGE-002/003 참조 위치가 adc76ab 리팩토링으로 이동한 사실을 각 항목에 명시. 모든 커밋 반영 확인, 작업트리 clean.
- 2026-12-14: 작업 5(Sharpening 재디자인) 시작. 기준선 tsc 통과 · test 102 pass · build 성공. 합의 문서와 체크리스트 작성.
- 2026-12-14: 사용자 추가 지시 "다 끝나면 merge 까지". 작업 브랜치 `feat/sharpening-redesign` 을 `e7eadb4` 에서 만들고 체크리스트에 8번(병합)을 더함.
- 2026-12-15: Workflow A 완료(에이전트 6개). 조사 문서 4개와 결정 문서 작성. 화면 확인 도구는 저장소 밖 작업 폴더에 있고 마지막 단계에서 `docs/utils` 로 옮긴다. `next dev` 가 만든 `AGENTS.md` 는 커밋하지 않는다.
- 2026-12-15: Workflow B 완료(에이전트 3개). 1280px 다크 · 라이트 스모크에서 콘솔 오류 0건, 토스트 3종 표시 확인. Workflow C(묶음 A ~ G 병렬 → 통합 → 정리) 시작.
- 2026-12-15: Workflow C 완료(에이전트 9개). 메인 세션이 1280 · 380px 다크 · 라이트 화면 6장을 직접 열어 그려지는 것을 확인(콘솔 오류 0건). 화면 구현과 정리를 나눠 커밋.
- 2026-12-15 10:00: 사용자 지시 "시작은 오후 7시부터, 지금까지 한 것은 작업 브랜치에 커밋만". 한도 해제로 스스로 다시 돌던 Workflow D1 을 멈추고 개발 서버 · 모의 API 를 끝냄. 화면 확인 도구를 `docs/utils/sharpening-visual-qa` 에 보관(재디자인 전 선택자 기준). 구현 커밋은 `be1dd99` 까지 모두 작업 브랜치에 push 돼 있음. 남은 일: 5단계 리뷰 · 지적 반영 → 6단계 화면 확인 → 7단계 최종 검증 · 문서 정리 → 8단계 `vercel` 병합.
- 2026-12-15 18:54: 사용자 지시 "지금 재개". Workflow D1(리뷰 10개)을 처음부터 다시 돌리고 D2(수정 5개)로 지적 36건을 반영. 메인 세션이 tsc · eslint · test · build 와 수정 뒤 화면을 직접 확인.
- 2026-12-15 21:34: `feat/sharpening-redesign` 을 `vercel` 로 fast-forward 병합 · push. Vercel 운영 배포 성공 확인. 작업 5 완료. 후속 후보는 `docs/quality-assurance/2026-12-15-sharpening-redesign.md` 4절.
