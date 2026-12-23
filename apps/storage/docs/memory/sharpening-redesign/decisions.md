# Sharpening 재디자인 — 세부 결정 (2026-12-15)

> 2026-12-15 기록이다. 그 뒤 패키지 이름이 `@sharpening/shadcn` 에서 `@sharpening/core` 로, 코드 위치가 `apps/storage` 로 바뀌었다. 지금 상태는 [PROCESS.md](../../PROCESS.md) 작업 6 · 7 에 있다.

이 폴더의 조사 문서 4개(`layout-spec.md` 배치안, `component-mapping.md` 컴포넌트 대응, `setup-plan.md` 설치 절차, `feature-inventory.md` 기능 목록) 위에 메인 세션이 내린 결정이다. 문서끼리 다르면 **이 문서 → `layout-spec.md` → `component-mapping.md` → `setup-plan.md`** 순서로 따른다. 사용자 지시와 큰 결정(D-1 ~ D-10)의 정본은 [../../acknowledge/2026-12-14-sharpening-redesign.md](../../acknowledge/2026-12-14-sharpening-redesign.md) 이다.

## 원칙

- 기존 기능은 전부 쓸 수 있어야 한다. `feature-inventory.md` 의 F-001 ~ F-164 와 `layout-spec.md` 7절 기능 보존 표가 기준이다.
- 이번 작업은 화면을 바꾸는 일이다. 동작 결함은 (a) 재디자인이 새로 드러내는 것, (b) 다시 만드는 파일 안에서 조건 한두 줄로 끝나는 것만 고친다. 나머지는 지금 동작을 그대로 두고 후속 후보로 기록한다.
- Sharpening 블루프린트의 칸을 채우려고 내용 없는 요소를 만들지 않는다.

## 배치 설계서의 결정 대기(Q-1 ~ Q-13)

| Q | 주제 | 결정 | 근거 |
| --- | --- | --- | --- |
| Q-1 | 상세 패널 | 1024px 이상은 오른쪽 레일, 그 미만은 오른쪽 `Sheet` | 768px 에서 트리 256px 과 레일 288px 을 같이 두면 내용 열이 224px 만 남는다 |
| Q-2 | 업로드 성공 토스트와 전송 띠 중복 | 토스트 호출을 바꾸지 않는다 | 코드가 의도한 알림이다. 화면 확인에서 지나치게 겹치면 후속 후보로 올린다 |
| Q-3 | 랜딩 CTA 의 로그인 분기 | 지금과 같음 | 동작 변경 없음 |
| Q-4 | 트리 머리 홈 셀 | 늘 보이고 루트에서 활성 표시. 루트에서 누르면 아무 일도 하지 않는다 | 머리 줄 높이가 폴더 이동에 따라 바뀌지 않는다 |
| Q-5 | 빈 마지막 쪽의 페이지 이동 바(S-08) | `totalPages > 1 \|\| page > 1` 이면 보인다 | 지금은 마지막 쪽을 비우면 이전 쪽으로 돌아갈 수 없다. 조건 한 줄 |
| Q-6 | 삭제 부분 실패를 전송 띠에 표시(S-09) | 실패가 있으면 `t.deletePartialFail` 을 보인다 | 실패했는데 "삭제되었습니다" 로 끝나는 표시는 틀린 정보다. 띠를 새로 만드는 김에 맞춘다 |
| Q-7 | 업로드 대기 "대기 중" 글자와 업로드 중 백분율 글자 | 둘 다 표시(백분율은 `tabular-nums`) | RULES 3절: 색 · 막대만으로 상태를 전하지 않는다 |
| Q-8 | 로그인 화면의 로케일 · 테마 전환 | 두지 않는다 | 지금 없는 요소 |
| Q-9 | 공개 전환 | `Switch` + 상태 글자(`publicFile` / `privateFile`) | 이름 없는 아이콘 버튼보다 상태가 분명하다. `onTogglePublic` 계약은 그대로 |
| Q-10 | 헤더 세션 확인 중(S-20) | 빈 셀로 자리를 맡아 둔다 | 로케일 메뉴가 먼저 나왔다 바뀌는 깜빡임 제거 |
| Q-11 | 모바일 트리 Sheet 를 폴더 이동 뒤 닫기 | 닫지 않는다(지금과 같음) | 동작 변경. 후속 후보 |
| Q-12 | 마이페이지 세션 로딩(S-16) | 세션 로딩 동안 스켈레톤, 끝나면 `ProfileCard` 를 `key` 로 마운트 | 재디자인 전 캡처에서 이름 입력이 비고 저장 버튼이 활성인 것을 확인했다 |
| Q-13 | `framer-motion` | 제거. `shared/constant/motion.ts` 도 지운다 | RULES 5절 마이크로 모션 범위 밖의 600 ~ 800ms 입장 모션, 하이드레이션 전 투명 문제 |

## 검증 단계의 미결

| # | 주제 | 결정 |
| --- | --- | --- |
| V-1 | 목록 행 체크박스 히트 영역 | 40px 칸 전체를 `label` 로 감싸 칸 어디를 눌러도 토글되게 한다 |
| V-2 | 전송 띠의 `aria-live` | 루트 전체가 아니라 삭제 문구와 업로드 머리 줄에만 둔다. 항목 목록 `ul` 은 live 영역 밖 |
| V-3 | 선택 상태 알림 | 격자 카드는 `aria-pressed`, 목록 행 버튼은 `aria-current` 없이 체크박스가 선택 상태를 전한다 |
| V-4 | 트리 머리 홈 셀의 포커스 표시 방식 | 설계서대로 두고 화면 확인 때 옆 바 셀과 비교해 정한다 |
| V-5 | `DragOverlay` | `border border-border bg-popover`, 그림자 없음 | 

V-5 근거: RULES 4절 그림자 허용 목록에 드래그 표시가 없고 선 색은 `border-border` 로 통일한다.

## 조사 문서의 그 밖의 미결

| # | 주제 | 결정 | 근거 |
| --- | --- | --- | --- |
| E-1 | 공개 전환 성공 문구(S-02) | 새 키 `visibilityUpdated`(ko `공개 설정이 변경되었습니다.` · en `Visibility updated.` · jp `公開設定を変更しました。`)를 더하고 `entities/drive/query.ts` 의 `useUpdateAsset` 이 이름 변경이면 `renameSuccess`, 아니면 `visibilityUpdated` 를 쓴다 | `Toaster` 를 붙이면 공개 전환 때 "이름이 변경되었습니다." 가 화면에 나온다. 재디자인이 새로 드러내는 결함이다 |
| E-2 | 하드코딩 문구 | `layout-spec.md` 9절대로 키로 옮긴다(404 · 오류 · 업로드 상태). 새 키는 9절 31개 + `visibilityUpdated` | ko · en · jp 3개 로케일 |
| E-3 | `useIsMobile` 기준 | `(max-width: 767px)` 로 바꾼다 | 768px 에서 CSS `md:` 와 JS 모바일 판정이 동시에 참이 된다 |
| E-4 | `public/fonts/*.woff2` 와 `proxy.ts` matcher 의 `fonts` 예외 | 글꼴 파일 3개를 지우고 예외도 지운다 | D-2. 어디서도 참조하지 않게 된다 |
| E-5 | 전역 요소 묶음 | `shared/provider/app-ui-provider.tsx` 한 파일에 `TooltipProvider`(200ms) · 창 `VirtualScroll` · `GoToTop` · `Toaster` 를 둔다 | `setup-plan.md` 5절 권장안 |
| E-6 | 하위 메뉴 | 사용자 메뉴의 언어 선택은 같은 메뉴 안의 `DropdownMenuRadioGroup` 으로 펼친다. 하위 메뉴 보조 파일을 만들지 않는다 | 패키지에 `Sub` 가 없다. 선택 상태도 라디오 표식으로 전한다 |
| E-7 | 닫기 버튼 | 패키지 기본 닫기(`닫기` 고정)를 끄고(`hasCloseButton={false}`) `CloseBarButton` 에 `t.close` 를 넘긴다 | 3개 로케일 |
| E-8 | 폴더 트리 영역 | 패키지 `Sidebar` 를 쓰지 않고 `aside` 를 직접 조립한다. 모바일은 패키지 `Sheet` | 접기 · `Ctrl+B` 가 새 기능이 되고, 푸터가 한 줄 고정이라 용량 막대를 담지 못한다 |
| E-9 | 목록 보기 | `Table` 대신 `ul` 행(체크박스와 이름 `button` 이 형제) | `layout-spec.md` 2-11. 행 전체를 키보드로 쓸 수 있게 한다 |
| E-10 | 기존 결함 중 고치지 않는 것 | 격자에서 클릭으로 다중 선택 불가, 루트로 드래그 이동 불가, 목록 행 드래그 불가, 모바일 트리 더블탭 이동, SSR prefetch 키 불일치, `/mypage` 인증 가드 없음은 그대로 둔다 | 동작 변경이며 화면 재구성과 무관하다. 후속 후보로 QA 문서에 적는다 |
| E-11 | 미사용 의존성 | 이번 변경으로 쓰이지 않게 되는 `tw-animate-css` · `shadcn` · `@radix-ui/react-scroll-area` · `framer-motion` 과 `components.json` 은 정리 단계에서 지운다. 전부터 쓰이지 않던 `@dnd-kit/sortable` · `@dnd-kit/utilities` 는 보고만 한다 | 요청 밖의 기존 dead code 는 보고만 |
| E-12 | 글꼴 표시 | Sharpening 은 Pretendard 를 번들하지 않는다. 기기에 없으면 시스템 글꼴로 보인다 | D-2, mail 과 같음 |

## 리뷰 단계 결정 (2026-12-15)

리뷰 9종(화면 측정 매트릭스, 기능 동작 점검, Sharpening 규칙 대조 2구역, 동작 회귀, 코드 규칙, 스크린샷 판독 3구역)의 지적 111건을 반박 검증해 수정 36건 · 후속 후보 28건 · 기각 6건으로 나눴다. 수정하면서 설계서(`layout-spec.md`)와 달라진 점은 아래와 같고, 이 표가 설계서보다 우선한다. 후속 후보와 기각 항목은 [../../quality-assurance/2026-12-15-sharpening-redesign.md](../../quality-assurance/2026-12-15-sharpening-redesign.md) 에 있다.

| # | 주제 | 결정 | 근거 |
| --- | --- | --- | --- |
| R-1 | 한 번 클릭과 상세 열기(Q-1 보완) | 767px 초과 폭에서 격자 카드 · 목록 행을 한 번 클릭하면 선택 표시는 즉시, 상세(레일 또는 Sheet)는 더블클릭 간격(250ms) 뒤에 열린다. 더블클릭이면 상세를 열지 않고 폴더 이동 · 이미지 미리보기만 한다. 늦게 여는 상세는 클릭 때의 선택이 그대로이고 삭제 확인 · 이름 변경 · 미리보기가 열려 있지 않을 때만 연다(`features/storage/file-grid/can-open-deferred-detail.ts`). 그 사이에 Esc · Ctrl+A · 다른 항목 클릭 · Delete · F2 가 오면 열지 않는다. 767px 이하(폴더 한 번 탭 이동, 파일 한 번 탭 상세)는 그대로 | Q-1 로 768 ~ 1023px 의 상세가 모달 Sheet 가 되면서 두 번째 클릭이 오버레이에 떨어져 더블클릭이 동작하지 않았다(재디자인 회귀). 1024px 이상에서도 첫 클릭이 레일을 열어 격자가 다시 배치되면 두 번째 클릭이 다른 카드에 떨어지는 문제가 재디자인 전부터 있었고 같은 수정으로 함께 풀린다 |
| R-2 | 격자 경계와 선택 표시(설계서 2-10) | 칸마다 사방 `border` 를 두고 1px 씩 겹친다(`-ms-px -mt-px`). 선택 표시는 `ring-1 ring-signal ring-inset` 대신 칸 테두리 색을 `border-signal` 로 바꾸고 `z-1` 로 이웃 칸 선 위에 올린다. 목록은 마지막 행에 `last:border-b-0` | 첫 줄이 다 차지 않으면 래퍼 윗선이 빈 칸 위로 뻗었고, 선택 링이 칸 선과 나란히 2 ~ 3px 띠가 됐다 |
| R-3 | 토스트 위치(설계서 2-18) | 아래 여백을 서브 바 높이 + 16px 로 올린다(전역) | 기본 위치의 토스트가 `/storage` 바닥의 페이지 이동 바를 덮었다 |
| R-4 | 서브 바 셀 폭 | 보기 전환 두 셀은 `md` 이상에서 각 40px(767px 이하는 브레드크럼 폭을 지키려고 35 · 34px 유지), 업로드 셀은 `min-w-10 px-2`(내용 열이 `@3xl` 이상이면 `min-w-20`) | 서브 바 세로선이 헤더 세로선과 4px 어긋났다. `px-3` 이면 en `Upload` 가 86px 가 돼 `px-2` 로 줄였다. jp 는 99px 로 헤더 선과 맞지 않으며 받아들였다 |
| R-5 | 전송 띠(V-2 보완) | 머리 줄에 요약 문구(`uploadSummary`: 끝난 수 / 전체 · 실패 수)를 두고 이 줄만 live 영역으로 읽힌다. 항목 목록은 `VirtualScroll` 컨테이너로 스크롤한다 | 넷째 행이 잘리고 다섯째 행이 보이지 않았으며, 진행 · 완료 · 실패가 보조 기술에 알려지지 않았다 |
| R-6 | 브레드크럼 | 경로가 바뀌면 끝(현재 폴더)으로 스크롤한다. 크럼 버튼의 누르는 영역을 바 높이로 넓힌다 | 좁은 폭 · 깊은 경로에서 현재 폴더가 화면 밖에 있었다 |
| R-7 | 대화상자 첫 포커스 | 이름 변경 · 폴더 생성 대화상자는 `onOpenAutoFocus` 에서 입력란에 포커스를 준다(`autoFocus` 대신) | 컨텍스트 메뉴 · 모바일 트리 Sheet 로 열면 닫기 버튼에 포커스가 갔다 |
| R-8 | 공용 조각 추가 | `shared/ui/bar-icon-button.tsx`(`BarIconButton`), `shared/ui/brand-mark.tsx`(`BrandMark`), `shared/constant/brand.ts`(`BRAND_NAME`) | 툴팁 + 바 아이콘 버튼 조합과 브랜드 마크가 여러 파일에 복제돼 있었다 |
| R-10 | 마이페이지 | `GoToTopRail` 을 둔다. `lg` 미만에서 두 구역은 `grid-rows-[auto_minmax(0,1fr)]` 로 쌓는다. 이름이 공백뿐이면 저장 버튼을 비활성으로 둔다 | 짧은 가로 화면에서 전역 맨 위로 버튼이 저장 버튼을 덮었고, 남는 높이를 두 행이 똑같이 나눠 빈 공간이 생겼다 |
| R-11 | `/storage` 제목과 용량 영역 | 내용 열 첫 자식으로 `h1.sr-only`(`t.myStorage`)를 둔다. 용량 영역은 `h-sub-bar`(40px)로 페이지 이동 바와 윗선을 맞춘다. 로딩 골격은 `tree-skeleton.tsx` · `grid-skeleton.tsx` 공용 조각을 쓴다 | 제목 계층에 `h1` 이 없었고 바닥 가로선이 9px 계단이 됐으며 골격과 실제 화면의 선이 달랐다 |
| R-9 | 삭제 확인 대화상자 | 머리(`border-b`)와 바닥(`border-t`)이 맞닿아 생기는 이중선을 사용처에서 없앤다. 패키지는 고치지 않는다(D-7) | 패키지 조합 자체의 결함. Sharpening 저장소에 보고할 후보 |

## 진행 순서와 담당 모델

`layout-spec.md` 11절 묶음을 따른다.

| 단계 | 내용 | 담당 |
| --- | --- | --- |
| P0-a | tarball 벤더링 · 의존성 | sonnet |
| P0-b · c | 테마 · 글꼴(`globals.css` 전환기 판, `app/layout.tsx`, `theme-provider.tsx`, `public/fonts` 삭제, `proxy.ts`), 문구 키 32개 | sonnet |
| P0-d · e | `app-ui-provider.tsx`, 옛 전역 `go-to-top` · `virtual-scroll` 삭제, `close-bar-button` · `load-error-alert` · `locale` · `breakpoint`, `use-media-query`, E-1 | opus |
| A | 셸 · 헤더 | sonnet |
| B | 워크벤치 골격 · 서브 바 · 전송 띠 | opus |
| C | 폴더 트리 | opus |
| D | 내용(격자 · 목록 · 컨텍스트 메뉴) | opus |
| E | 상세 · 오버레이 | sonnet |
| F | 랜딩 | sonnet |
| G | 로그인 · 마이페이지 · 404 · 오류 | sonnet |
| 통합 | 묶음 사이 계약 불일치 수정, 타입체크 · 테스트 · 빌드 | opus |
| P9 | 옛 `shared/ui` 17개 · 미사용 의존성 정리, 게이트 | sonnet |
| 리뷰 | Sharpening 규칙 대조, 기능 보존 대조, 코드 규칙 대조 → 반박 검증 → 수정 | opus |
| 화면 확인 | 380 ~ 1920px × 다크 · 라이트 측정과 스크린샷 판독 → 수정 | opus |

커밋 · push · 병합은 메인 세션만 한다.
