# Sharpening 재디자인 — 검증 기록과 테스트 부채 (2026-12-15)

대상 브랜치 `feat/sharpening-redesign`. 화면 확인 도구는 [../utils/sharpening-visual-qa/](../utils/sharpening-visual-qa/) 에 보관돼 있고 사용법은 그 폴더의 `README.md` 에 있다. 결정의 정본은 [../memory/sharpening-redesign/decisions.md](../memory/sharpening-redesign/decisions.md) 이다.

## 1. 검증 항목과 결과

- [x] 타입체크 `bunx tsc --noEmit`: 종료 코드 0
- [x] 린트 `bunx eslint . --max-warnings 0`: 종료 코드 0
- [x] 단위 테스트 `bun test`: 108 pass / 0 fail(기준선 102 + `use-double-click` 3 + `can-open-deferred-detail` 3)
- [x] 빌드 `bun run build`: 성공(라우트 `/`, `/login`, `/mypage`, `/register`, `/storage`, `/_not-found`, `/robots.txt`, `/sitemap.xml`)
- [x] 깨끗한 사본 `bun install --frozen-lockfile`(`git archive HEAD`): 종료 코드 0, `bun.lock` 변경 없음. 설치 직후와 의존성 정리 뒤 두 번 확인
- [x] 금지 패턴 검색(반경 · 굵기 · 그림자 · 색 직접 값 · 물리 방향 · translate 가운데 정렬 등): 앱 코드 0건
- [x] 기능 보존 대조: `feature-inventory.md` 의 F-001 ~ F-164 를 코드로 대조. 없앤 것은 랜딩 입장 애니메이션(F-041 · F-044)뿐
- [x] 화면 측정 매트릭스(모의 API + `next dev` + Playwright 헤드리스 Chromium)
    - 32개 화면 × 380 · 768 · 1024 · 1280 · 1920px × 다크 · 라이트 = 306조합, 검사 5,946건: PASS 5,310 · FAIL 0 · INFO 636
    - 굵은 포인터(380 · 768px) 120조합, 검사 2,536건: FAIL 0
    - 넓은 화면(2560 · 3840px, 다크, 5개 화면) 10조합, 검사 176건: FAIL 0
    - 검사 내용: 헤더 높이 40 / 44px, `/storage` 문서 스크롤 0, 가로 넘침 0, 테마 적용, 반경(컨트롤 2px · 구조 0px), 굵기 600 이하, 그림자는 떠 있는 표면만, 같은 좌표 이중 테두리 0, `y = 84px` 가로선과 `x = 256px` 세로선 정합, 44px 터치 영역, 콘솔 오류 0
    - 리뷰 전 첫 측정은 FAIL 54건(이중선 34 · 토스트가 페이지 이동 바를 덮음 10 · 현재 위치 브레드크럼이 안 보임 8 · 768px 더블클릭 실패 2)이었고 모두 고쳤다
- [x] 픽셀 겹선 탐지(`linescan.py`): 후보 17 / 306장, 5 / 130장. 남은 것은 대화상자 · Sheet 가장자리 그림자, 스크롤 중간의 행 · 칸 경계, 상세 레일 옆에 남는 스크롤 막대(아래 부채 1번)다
- [x] 기능 동작 점검(`checks-features.mjs`, 34종을 1280 · 380 · 768 · 1024px 에서 실제 조작): 127회 중 PASS 120 · FAIL 7. 남은 7회는 재디자인 전부터 있던 문제 2종이다(아래 부채 3번 4회, 4번 3회)
- [x] 스크린샷 판독: 리뷰 3구역(데스크톱 워크벤치, 모바일 · 태블릿 워크벤치, 랜딩 · 로그인 · 마이페이지 · 404 · 메뉴)과 수정 뒤 24장, 메인 세션이 단계마다 직접 연 화면
- [x] Vercel 빌드: 작업 브랜치 프리뷰 배포(`be1dd99` · `d97895a` · `0bd8bf8`) 성공, `vercel` 병합 뒤 운영 배포 `Ready`(2026-12-15 21:34, 빌드 24초). 운영 도메인에서 `/` · `/login` · `/storage` · `/mypage` 200, 없는 경로 404, HTML 의 `data-palette='neutral'` · `data-radius='micro'`, CSS 의 `--sp-background`, CSP 헤더를 확인했다. 운영 화면을 브라우저로 열어 로그인한 상태까지 보지는 않았다(6절)

## 2. 동작이 달라진 점

화면 모양 외에 사용자가 느끼는 동작 변화다.

- 토스트가 보인다. 재디자인 전에는 `<Toaster />` 가 없어 업로드 · 이동 · 이름 변경 · 오류 알림 17곳이 화면에 나오지 않았다.
- 헤더에 테마 순환 버튼(라이트 → 다크 → 시스템)이 생겼다. 기본값은 시스템 설정이다.
- 글꼴이 Sharpening 글꼴 목록으로 바뀌었다(Pretendard 가 기기에 없으면 시스템 글꼴). 본문 기본 크기는 12px 이다.
- `/storage` 는 창이 스크롤되지 않고 트리 · 내용 · 상세가 각자 스크롤한다.
- 상세 패널은 1024px 이상에서 오른쪽 레일, 그 미만에서 오른쪽 Sheet 다. 767px 초과 폭에서는 한 번 클릭하면 선택 표시가 먼저 나오고 상세는 0.25초 뒤에 열리며, 더블클릭하면 상세를 열지 않는다.
- 업로드 · 삭제 진행 표시가 오른쪽 아래 고정 패널에서 서브 바 아래 띠로 옮겨졌다. 업로드 대기 항목에 "대기 중", 업로드 중 항목에 백분율이 보이고, 삭제가 일부 실패하면 실패 문구가 나온다.
- 공개 전환이 아이콘 버튼에서 스위치로 바뀌었고 성공 문구가 "공개 설정이 변경되었습니다." 로 나온다.
- 랜딩의 입장 애니메이션이 없어졌다.
- 마지막 쪽을 비워도 페이지 이동 바가 남는다. 마이페이지 이름 입력이 세션 값으로 채워진다. 헤더에서 로케일 메뉴가 먼저 나왔다 바뀌던 깜빡임이 없어졌다.
- 모바일 판정 폭이 768px 이하에서 767px 이하로 바뀌었다.
- 사용자 메뉴의 언어 선택이 하위 메뉴에서 같은 메뉴 안의 라디오 목록으로 바뀌었다.

## 3. 리뷰 지적 처리

리뷰 9종(화면 측정, 기능 동작 점검, Sharpening 규칙 대조 2구역, 동작 회귀, 코드 규칙, 스크린샷 판독 3구역)이 지적 111건을 냈고, 반박 검증 뒤 수정 36건 · 후속 후보 28건 · 기각 6건으로 나눴다. 후속 후보 가운데 "1024px 이상에서 첫 클릭이 상세 레일을 열어 더블클릭이 빗나감" 1건은 R-1 을 모든 비모바일 폭에 적용하면서 함께 풀려, 아래 부채 표에는 27건이 남는다. 수정 36건은 모두 반영했고 커밋은 `2507438` 이다.

### G1 워크벤치 내용·트리·골격

| ID | 등급 | 문제 |
| --- | --- | --- |
| F1-1 | high | 768~1023px 에서는 첫 클릭의 onSingleClick 이 select 와 setDetailItem 을 곧바로 부릅니다. 이 폭에서는 상세가 모달 Sheet(DETAIL_SHEET_MEDIA_QUERY, file-detail-panel.tsx:23)라서 두 번째 클릭이 오버레이에 떨어집니다. 그래서 격자·목록에서 폴더를 열 수 없고(F-091·F-099) 이미지 미리보기도 열리지 않습니다. 재측정 결과 900px 에서 '프로젝트' 를 더블클릭하면 crum |
| F1-2 | medium | 이 항목에는 결함이 두 가지 있습니다. (a) auto-fill 격자의 첫 줄이 다 차지 않으면 래퍼의 border-t 가 빈 트랙 위로 이어집니다. 재측정 결과 1280px '프로젝트' 폴더에서 래퍼 오른쪽은 1268, 마지막 칸 오른쪽은 643.6 이고, 1920·3840 과 로딩 골격도 같습니다. (b) 선택 링이 칸 테두리 안쪽에 붙어 선택 칸은 2px, 이웃한 선택 칸 사이는 3px 띠가 됩니다. storage-selected-1280-light 의 x |
| F1-3 | medium | 목록을 끝까지 내리면 마지막 행 border-b 와 페이지 이동 바 border-t(storage-pagination.tsx:18)가 맞닿아 2px 가 됩니다. storage-list-end-1280-light 의 y759·760 이 둘 다 (199,199,199) 입니다. layout-spec 2-11 이 '생기면 last:border-b-0' 으로 예고한 항목입니다. |
| F1-4 | medium | 모바일에서 트리 Sheet 를 연 채 창을 768px 이상으로 넓히면 내용만 md:hidden 으로 사라집니다. 오버레이와 포커스 가둠, body pointer-events:none 은 남아 화면 전체가 막힙니다. 재측정: 600→1100 에서 overlay display block, content none, bodyPE none 입니다. 옛 코드에는 md:hidden 이 없어 생기지 않던 회귀입니다. |
| F1-5 | medium | 용량 영역이 px-3 py-2.5 로 48.6px 이고, 내용 쪽 페이지 이동 바는 h-sub-bar(40px)입니다. 그래서 바닥 가로선이 x=256 세로선 양옆에서 9px 계단이 됩니다. 재측정 결과 quotaTop 751.4, pagTop 760 입니다. 위쪽 머리 줄(서브 바 높이)과 짝이 맞지 않습니다. |
| F1-6 | low | 세 가지 문제가 있습니다. (a) 로딩 골격이 실제 화면과 달라 로딩이 끝날 때 화면이 튑니다. 트리 머리 구분선이 154 대 176, 서브 바 셀이 5칸 대 실제 7칸, 용량 영역이 h-9(36) 대 실제 48.6, 서브 바에 container query 가 없습니다. (b) 트리 행 골격 상수와 마크업이 file-tree.tsx 와 storage-loading.tsx 에 이름만 다르게 두 번 있습니다. 격자 칸 골격도 file-grid.tsx 와 storag |
| F1-7 | low | 쪽을 바꾸면 쿼리 키가 바뀌어 pagination 이 undefined 가 됩니다. 그러면 totalPages=1 이 되어 '2 / 1' 이 보입니다. 재측정: '1 / 2' → 로딩 중 '2 / 1' → '2 / 2'. Q-5 로 바 표시 조건이 넓어지면서 생긴 회귀입니다. |
| F1-8 | low | React Compiler 가 isSelected(id) 결과를 [id, isSelected] 로 캐시합니다. 스토어 함수 참조는 바뀌지 않으므로 트리 파일 노드의 선택 표시가 갱신되지 않습니다. 재측정: 클릭 뒤 data-selected=false. 카드와 행은 우연히 동작합니다. 선택 상태가 배경색으로만 전달되고 aria 도 없습니다(RULES 3절). 2b8ed83 에도 있던 기존 문제지만 다시 만든 파일 안에서 한 줄로 끝납니다. |
| F1-9 | low | 컨텍스트 메뉴가 열려도 대상 카드·행에 표시가 없어 어느 항목의 메뉴인지 알 수 없습니다(기존 문제, 다시 만든 파일 안의 클래스 한 개). |
| F1-10 | low | 트리 오류의 재시도 버튼에 isRetrying 을 넘기지 않아 진행 표시가 없고 버튼도 계속 활성입니다. 내용 쪽 LoadErrorAlert 와 다르게 동작합니다. |
| F1-11 | low | /storage 에 h1 이 없고 첫 제목이 상세의 h2 입니다(RULES 7절 제목 계층). 기존 문제지만 다시 만든 파일 안에서 한 줄입니다. |
| F1-12 | low | 재디자인이 위젯에 TREE_ASSET_LIMIT=100 을 만들었습니다. 그러나 tree-node 와 storage-content 에는 리터럴 100 이 남아 한 값이 세 곳으로 갈라져 있습니다(common.md 4.1). |
| F1-13 | low | file-card 에서 next/image 가 react 보다 앞에 있어 common.md 7 의 import 순서와 다릅니다. file-list-row 의 DATE_OPTIONS 는 as const 만 써서 file-detail-body 와 정의 방식이 다릅니다. |

### G2 대화상자·미리보기·상세 본문·전송 띠

| ID | 등급 | 문제 |
| --- | --- | --- |
| F2-1 | high | 컨텍스트 메뉴(F-108·F-113)나 모바일 트리 Sheet(F-112)에서 대화상자를 열면 Input 의 autoFocus 가 밀립니다. 그러면 Radix 가 첫 tabbable 인 머리 줄 닫기 버튼에 포커스를 둡니다. 이름을 바로 쳐도 입력되지 않고, Enter 는 저장 없이 닫히며, Backspace 는 삭제 확인을 겹쳐 띄웁니다. 재측정: 우클릭 → 이름 변경에서 activeElement=BUTTON[닫기]. autoFocus 가 이기는 경우에는 on |
| F2-2 | medium | 본문 없이 AlertDialogHeader(border-b) 바로 다음에 AlertDialogFooter(border-t)가 와서 2px 선이 됩니다. storage-delete-1280-light 의 y411·412 가 (199,199,199) 입니다. 원인은 패키지 조합이지만 D-7 에 따라 패키지는 고치지 않습니다. |
| F2-3 | medium | 업로드 목록(max-h-36, 스크롤 막대 숨김)에서 넷째 행이 아래 경계에 잘리고 다섯째(409 실패) 행은 보이지 않습니다. 더 있다는 단서도 없습니다. crop 으로 확인했습니다: verify/crops/upl-top.png. 재디자인 전 캡처에는 5행이 다 보였습니다. 머리 줄 role='status' 는 '업로드' 로 고정이라 진행·완료·실패가 live 영역으로 전혀 알려지지 않습니다(V-2 의 의도와 다름). |
| F2-4 | low | (a) 미리보기를 닫으면 previewAsset=null 이 되고 isLoading=false 가 됩니다. 그런데 Radix 가 닫힘 애니메이션 동안 내용을 유지해 제목이 비고 '불러오지 못했습니다' 가 약 150ms 깜빡입니다. 재측정: 25ms 간격 5회 모두 오류 문구. 옛 코드는 즉시 null 을 반환했으므로 재디자인이 만든 회귀입니다. (b) 썸네일 없는 이미지를 로딩할 때는 머리 Spinner 와 본문 Spinner 두 개가 같은 이름의 status  |
| F2-5 | low | 네 가지입니다. (a) MIME 값에 font-mono 를 썼는데 RULES 2절 고정폭 쓰임새 목록에 없습니다. (b) 크기가 0 B 여도 전경색입니다(RULES 2절은 값이 0 이면 muted, 격자·목록은 이미 muted). (c) 공개 전환 행만 flex justify-between 이라 값 열 시작(x=173)과 행 높이(37 대 33)가 다른 행과 어긋납니다. (d) DATE_OPTIONS 를 타입 주석으로 손으로 적었습니다. |
| F2-6 | low | 취소 버튼이 onOpenChange(false) 를 직접 불러 입력이 비워지지 않습니다. 재측정: 'abc' 입력 → 취소 → 다시 열면 'abc'. 기존 문제지만 다시 만든 파일 안의 한 줄입니다. |
| F2-7 | low | import 순서가 common.md 7 과 다릅니다. delete-confirm-dialog 는 @shared 뒤에 @sharpening 이 오고, rename-dialog 는 @entities 뒤에 @sharpening 이 옵니다. |

### G3 서브 바·브레드크럼·토스트·바 아이콘 버튼

| ID | 등급 | 문제 |
| --- | --- | --- |
| F3-1 | high | 브레드크럼은 늘 scrollLeft 0(시작 쪽)에 머뭅니다. 그래서 좁은 폭이나 깊은 경로에서 현재 폴더(BreadcrumbPage)가 화면 밖에 있습니다. 재측정: 380 폴더 안에서 nav 71px, scrollWidth 185, 현재 크럼 left 147.6 > nav right 111. 1024 jp 깊은 경로에서는 visible 0% 입니다. 스크롤바가 숨겨져 있어 단서도 없습니다. 재디자인 전 380 캡처에서는 전체가 보였습니다. |
| F3-2 | low | (a) 크럼 버튼의 히트 영역이 글자 높이 16.5px 입니다(굵은 포인터 측정 '홈 10x17'). 모바일에서는 브레드크럼이 상위 폴더로 가는 주 경로인데 누르기 어렵습니다. (b) 테두리 없는 크럼의 전역 아웃라인(offset 2px)이 overflow 영역 끝에서 잘립니다(RULES 4절 셋째 항목). |
| F3-3 | medium | 기본 bottom-right 토스트가 /storage 바닥의 페이지 이동 바(40px)를 덮습니다. 1280 에서는 이전·다음 셀, 380 에서는 바 전체가 가려집니다. 캡처로 확인했습니다: verify/crops/upl-bottom.png. layout-spec 2-18 은 전송 띠만 따졌습니다. |
| F3-4 | medium | 내용 열이 768px 이상이면 업로드 셀에 글자가 붙어 76px 가 됩니다. 그래서 서브 바 세로선(1164·1204)이 헤더 세로선(1200·1240)과 4px 어긋나 '거의 맞는 선' 이 됩니다(RULES 5절). 재측정: 1280 에서 헤더 1200/1240, 서브 바 업로드 x 1204 w 76. |
| F3-5 | low | 보기 전환 ToggleGroupItem 이 패키지 px-2.5 라 35·34px 이고, 다른 아이콘 셀은 40px 라 셀 리듬이 어긋납니다. 재측정: 975/35, 1010/34, 1044/40. |
| F3-6 | low | 정렬 메뉴에서 둘째 라디오 묶음만 아이콘이 있어 글자 시작선이 22px 다릅니다(1021 대 1043). |
| F3-7 | medium | Tooltip > TooltipTrigger asChild > Button(ghost, bar-icon, aria-label) + TooltipContent 조합과 BAR_CELL_CLASS 가 action-bar, view-toggle, theme-cycle-button 에 복제돼 있습니다(common.md 3.3). 재디자인에서 새로 쓴 마크업입니다. |
| F3-8 | low | (a) 하이드레이션 전 자리 맡김 셀이 disabled 라 패키지의 disabled:opacity-40 이 셀 전체에 걸립니다. 셀이 가진 border-s 구분선도 함께 흐려졌다가 진해집니다(재측정값 opacity 0.4). (b) import 순서가 phosphor → next-themes → react 입니다. |

### G4 헤더·랜딩·마이페이지·오류 화면

| ID | 등급 | 문제 |
| --- | --- | --- |
| F4-1 | medium | 마이페이지에 GoToTopRail 이 없습니다. 짧은 가로 화면에서 전역 GoToTop 이 저장 버튼을 덮습니다. 재측정: 568x320 에서 scrollable 214, 맨 위로 [520,272,32,32] 대 저장 [509,276,47,32]. layout-spec 4-1 의 '짧아 두지 않는다' 전제가 이 화면에서는 맞지 않습니다(layouts-and-states.md 2절, PITFALLS Y-12). |
| F4-2 | medium | lg 미만에서는 grid flex-1 grid-cols-1 이 남는 높이를 두 행에 똑같이 나눕니다. 그래서 요약 칸이 316~459px 로 비고, 편집 칸에는 필드와 저장 바 사이에 약 290px 빈 공간이 생깁니다(768). |
| F4-3 | low | 이름을 공백으로 지우면 저장 버튼이 활성인데, 눌러도 handleSave 의 !name.trim() 에서 아무 표시 없이 끝납니다. 재측정 saveDisabledBlank=false. F-152 기술('공백이 아닐 때만 활성')과도 다릅니다. 기존 문제지만 다시 만든 파일의 조건 한 줄입니다. |
| F4-4 | low | 기능 칸의 p-5 때문에 랜딩의 시작 쪽 글자 열이 섹션 머리·CTA·푸터의 24px 보다 4px 안(20px)에 있어 한 수직선이 되지 않습니다(380·1280·1920 측정). |
| F4-5 | medium | 브랜드 마크(B 사각형 + 'Storage') 마크업이 두 파일에 복제돼 있고, 브랜드명이 리터럴로 흩어져 있습니다(common.md 3.3, frontend.md 8.6). 재디자인에서 생긴 복제입니다. |
| F4-6 | low | 사용자 메뉴의 언어 RadioGroup(role=group)에 이름이 없고, DropdownMenuLabel(언어)과 연결되어 있지 않습니다. |
| F4-7 | low | 로케일·사용자 메뉴가 열려 있어도 트리거 셀에 표시가 없어 어느 셀이 연 메뉴인지 알 수 없습니다. |
| F4-8 | low | import 순서가 common.md 7 과 다릅니다. phosphor 가 react·next 보다 앞에 있고, mypage-layout 에서는 @/features 가 @shared 앞에 있습니다. |
| F4-9 | low | props 를 인라인 타입으로 받아 FC<Props> 패턴이 아니고, 세그먼트 error.tsx 인데 이름이 GlobalError 입니다(frontend.md 3.1). 재디자인에서 다시 쓴 파일입니다. |

수정하면서 더 찾아 고친 것: 클릭 뒤 250ms 안에 Esc 를 누르면 선택은 풀리는데 상세가 열리던 문제, 768 ~ 1023px 에서 클릭 직후 Delete · F2 를 누르면 늦게 열린 상세 Sheet 가 대화상자를 덮던 문제.

## 4. 테스트 부채와 후속 후보

고치지 않고 남긴 것이다. 대부분 재디자인 전부터 있던 동작 문제이거나 패키지 · 범위 밖의 일이다. 필요해지는 시점은 해당 기능을 손대거나 사용자가 우선순위를 정할 때다.

| # | 위치 | 문제 | 고치지 않은 이유 |
| --- | --- | --- | --- |
| 1 | `node_modules/@sharpening/shadcn/components/virtual-scroll.tsx:546-633` | 의존성 배열 없는 effect 의 정리 함수가 숨김 타이머를 지우고 다시 걸지 않습니다. 그래서 레일이 열려 내용 열에 스크롤이 생기는 경우 스크롤 막대가 남습니다(1280 상세 화면 재현). | 패키지 결함이라 sharpning 에 보고합니다. 이 단계에서는 패키지를 고치지 않고 Storage 에서 우회하지 않습니다(qa-matrix, visual-storage-desktop). |
| 2 | `node_modules/@sharpening/shadcn/components/alert-dialog.tsx:43·61, dropdown-menu.tsx:46·79` | AlertDialog 의 머리 바로 다음에 바닥이 오면 패키지 조합 자체가 이중선을 만듭니다(Storage 는 G2 에서 우회). 라디오 항목 ps-7(28px)과 아이콘 항목 30px 의 2px 차이도 패키지 기본값입니다. | 패키지 결함이라 sharpning 에 보고할 후보입니다(D-7). |
| 3 | `shared/api/fetch.ts:25-29, entities/drive/query.ts:30-33, entities/drive/error.ts:20-37` | 서버 액션이 던진 ApiErrorResponse 가 클라이언트에 일반 오류로 옵니다. 그래서 오류 번역 문구(이름 중복 등)와 변경 작업 401 의 로그인 이동(F-009)이 동작하지 않습니다. | 재디자인 전부터 있던 동작 문제이고 서버 액션 반환 계약을 바꿔야 합니다. Toaster 가 생기면서 눈에 보이게 됐으므로 우선순위 높은 후속 후보입니다. |
| 4 | `widgets/storage/storage-layout.tsx:354(DndContext 기본 collisionDetection)` | DragOverlay 상자 기준 rectIntersection 이라 포인터 아래가 아니라 그 위 폴더로 옮겨집니다. | 2b8ed83 과 같은 기존 동작 문제입니다. 동작 변경(pointerWithin)이라 후속 후보입니다. |
| 5 | `widgets/storage/storage-layout.tsx:345-351, shared/hook/use-keyboard-shortcut.ts` | 미리보기를 닫는 Esc 가 clearSelection 에도 걸려 선택과 상세가 함께 사라집니다(S-21). 대화상자 안에서도 Backspace 같은 전역 단축키가 동작합니다(F-106). | 기존 동작 문제입니다. G2 의 포커스 수정으로 입력란 경로는 막힙니다. 모달 안 이벤트를 무시하는 가드는 동작 변경이라 후속 후보입니다. |
| 6 | `features/storage/file-detail-panel.tsx:49` | 레일 닫기를 누르면 포커스가 body 로 떨어집니다. | 재디자인 전 구조도 같았을 것으로 보입니다. 연 요소를 기억하려면 스토어 구조를 바꿔야 해서 후속 후보입니다. |
| 7 | `features/storage/file-grid/file-card.tsx:71-73, storage-layout.tsx:100-103` | dnd-kit attributes 가 aria-roledescription='draggable' 과 영어 키보드 끌기 안내를 붙이지만 KeyboardSensor 가 없습니다. | 2b8ed83 부터 있던 접근성 문제이고, 키보드 끌기를 지원할지 정하는 일입니다. |
| 8 | `shared/store/storage-store.ts:15-26·83` | zoomLevel 초기값이 서버 3, 클라이언트 localStorage 값이라 3 이 아니면 하이드레이션이 어긋납니다. | 재디자인 전부터 같은 코드입니다. useSyncExternalStore 로 바꾸는 동작 변경이라 후속 후보입니다. |
| 9 | `widgets/storage/storage-layout.tsx:225-228·315-327, features/storage/file-tree/file-tree.tsx:56-67` | 루트 파일 조회만 실패해도 성공한 폴더 트리와 폴더 카드까지 오류 블록으로 가려집니다. | 새 오류 분기에서 생긴 부분 실패 문제이지만 실패할 때만 생기는 경계 사례입니다. FileTree·내용 props 를 폴더·파일 오류로 나눠야 하는 구조 변경이라 QA 테스트 부채로 기록합니다. |
| 10 | `widgets/storage/storage-layout.tsx:58(CONTENT_ASSET_LIMIT 20) · 2560·3840` | 넓은 화면이 한 쪽 20건이라 비어 보입니다. | 재디자인 전부터의 동작이고 쪽 크기·무한 스크롤 결정이 필요합니다. |
| 11 | `features/storage/folder-breadcrumb.tsx:23(max-w-32) · 1920` | 공간이 남는데도 중간 크럼이 128px 에서 잘립니다. | 디자인 판단(@container 기준 폭)이 필요한 개선입니다. |
| 12 | `widgets/storage/storage-layout.tsx 서브 바 · 380px` | 트리 셀과 보기 셀 7개가 308px 를 차지해 브레드크럼에 71px 만 남습니다. | G3 의 끝으로 스크롤로 현재 폴더는 보이게 됩니다. 확대·축소 셀을 모바일에서 숨기는 것은 기능 노출 축소라 사용자 결정이 필요합니다. |
| 13 | `app/layout.tsx:22, shared/provider/i18n-provider.tsx:57-59` | 서버 HTML 이 lang='ko' 로 고정이라 en·jp 사용자도 하이드레이션 전에는 keep-all 줄바꿈을 받습니다. | lang 고정은 기존 문제입니다. RootLayout 에서 쿠키를 읽으면 모든 경로가 동적 렌더가 되므로 범위를 넓히는 결정이 필요합니다. |
| 14 | `features/auth/auth-sidebar.tsx:18, features/landing/hero-section.tsx:19 · jp` | 일본어가 가나 경계에서 끊어져 한 글자가 다음 줄로 떨어집니다. | auto-phrase 등은 Sharpening reset(:lang 규칙)과 함께 봐야 해서 후속 후보입니다. |
| 15 | `widgets/header/app-header.tsx:29, features/auth/auth-sidebar.tsx:13, features/system/not-found-panel.tsx:16` | 브랜드 글리프 B 와 404 상태 코드에 쓴 font-mono 가 RULES 2절 목록에 이름이 없습니다. | 쇼케이스 ThemeBar 선례가 있고 AvatarFallback 이니셜과 같은 '시스템 표식' 으로 볼지 정하는 결정입니다. decisions.md 에 적을지 사용자와 정합니다. |
| 16 | `features/mypage/profile-card.tsx:44·64 · 1024 이상, 2560·3840` | lg 이상에서 요약 칸이 세로 가운데라 편집 폼 첫 줄보다 340~880px 아래에 있습니다. 입력이 616~1256px 로 늘어나고 저장 버튼이 멀리 떨어져 있습니다. | layout-spec 5-2(justify-center, 두 구역) 결정을 바꾸는 일이라 사용자 결정이 필요합니다. |
| 17 | `features/auth/login-form.tsx:15-16·27-34` | 로그인 버튼에 진행·비활성·실패 표시가 없습니다(S-35). | 재디자인 전부터 있던 동작이라 후속 후보입니다. |
| 18 | `features/storage/storage-content.tsx:6, features/storage/image-preview.tsx:19-23, rename-dialog.tsx, tree-node` | features 가 widgets 를 import 하고, features 가 쿼리·뮤테이션·서버 호출을 직접 합니다. 인라인 queryKey 와 `!` 단언도 있습니다(fsd.md 1·2, query.md 2·4). | 2b8ed83 에도 있던 구조 문제입니다. layout-spec 2-16 이 S-24 를 '보고만' 으로 정했습니다. 구조 이동은 별도 작업입니다. |
| 19 | `widgets/storage/storage-layout.tsx:272-289, action-bar.tsx:33, file-context-menu.tsx:28` | .then/.catch 체이닝이 있고(common.md 3.2), 다운로드 오류 처리가 두 곳에 복제돼 있습니다. | 재디자인 전부터 같은 코드이고, 비동기 흐름을 바꾸는 리팩터링이라 별도 커밋 후보입니다. |
| 20 | `features/storage/file-grid/file-card.tsx:33·38-44·49-67, file-list-row.tsx:34·38-44·47-65` | isPreparing, 상태 문구, 클릭 처리가 카드와 행에 복제돼 있습니다. | 구판에도 있던 중복입니다. 공통 hook 추출은 범위를 넓히는 리팩터링입니다. |
| 21 | `features/header/locale-dropdown.tsx:32-38, user-dropdown.tsx:71-77` | 언어 라디오 그룹이 두 드롭다운에 복제돼 있습니다. | 구판에도 두 곳에 있던 중복이라 후속 리팩터링 후보입니다. |
| 22 | `features/storage/action-bar.tsx:26, widgets/storage/storage-layout.tsx:236` | 선택 항목 filter 가 위젯과 ActionBar 에서 두 번 계산됩니다. | 2b8ed83 의 action-bar 에도 같은 filter 가 있던 기존 중복입니다. 위젯(G1)과 ActionBar(G3) 계약을 같이 바꿔야 해서 후속으로 둡니다. |
| 23 | `app·widgets·features 의 `@/features/...` import 36건` | 레이어 alias(@features/*) 대신 루트 alias 를 씁니다(fsd.md 5). | 재디자인 전부터의 패턴이고 기계적 일괄 치환이라 별도 커밋 후보입니다. |
| 24 | `features/storage/view-toggle.tsx:58·61·88·113·119, widgets/storage/storage-layout.tsx:152·161·164` | as 단언으로 zoom·dnd data 를 보증하고, 인라인 타입 가드에서 유니온 값을 손으로 다시 적습니다. | 구판에도 있던 형태라 상수·가드 도입은 후속 후보입니다. |
| 25 | `features/storage/file-detail-body.tsx:67·78(label 'MIME' · 'ID')` | 레이블이 i18n 카탈로그를 거치지 않습니다. | 구판과 같은 기술 약어입니다. 키를 추가할지 고정 약어로 둘지 결정만 남습니다. |
| 26 | `shared/store/storage-store.ts(previewUrl, UploadItem.error), shared/constant/storage.ts:2-3, package.json(@dnd` | 쓰이지 않는 상태, 상수, 의존성, 번역 키가 남아 있습니다. | E-11 대로 기존 dead code 는 보고만 합니다. |
| 27 | `widgets/storage/storage-layout.tsx:69-434` | 업로드 큐, 삭제, DnD, 단축키, 쿼리 8개가 한 컴포넌트에 몰려 436행입니다. | 규칙 위반이 아닌 유지보수 부담이고, hook 분리는 범위를 넓히는 작업입니다. |

수정 단계에서 더 확인된 것:

- 컨텍스트 메뉴 → 이름 변경으로 연 대화상자를 Esc 로 닫으면 포커스가 `body` 로 간다(연 요소인 메뉴 항목이 DOM 에서 빠짐). `features/storage/file-context-menu.tsx` 에서 손봐야 한다.
- 이름 변경 입력란의 선택 상태가 경로마다 다르다(컨텍스트 메뉴 경로는 전체 선택, F2 · 액션 바 경로는 커서만 끝에).
- `LoadErrorAlert` 의 `isRetrying`(버튼 비활성 · 스피너)은 화면에 나오지 않는다. TanStack Query v5 가 데이터 없는 오류 쿼리를 다시 가져올 때 상태를 `pending` 으로 되돌려 오류 표시 대신 로딩 골격이 보이기 때문이다. 쓰이지 않는 경로를 지울지는 정리 후보다.
- 업로드가 진행 중인 행은 진행 막대 때문에 41px 이라 전송 띠의 넷째 행 아래쪽이 일부 가린다(완료 뒤에는 37px × 4 로 맞는다).
- 380px 깊은 경로에서는 브레드크럼 영역이 70px 라 현재 폴더 이름의 앞 글자가 잘린다(부채 12번과 같은 서브 바 폭 배분 문제).
- jp 로케일의 업로드 셀은 99px 로 헤더 세로선과 맞지 않는다.
- Ctrl+A 를 누르면 현재 쪽에 있는 루트 파일이 폴더 트리에서도 선택 표시된다(같은 스토어 상태를 보여 주는 것).
- 업로드 서버의 `UPLOAD_FAILED` 오류는 번역 매핑이 없어 서버가 준 영어 문구가 토스트에 나온다(기존 문제, 토스트가 보이면서 드러남).

## 5. 기각한 지적

| 지적 | 기각 이유 |
| --- | --- |
| review-conventions: ZOOM_GRID_SIZES 의 container 클래스와 containerPx 숫자가 이중 정의돼 있음 | next/image 는 숫자 width·height 가 필요하고 Tailwind 는 정적 클래스 문자열이 필요합니다. 둘은 같은 상수 객체의 한 항목에 붙어 있어 하나에서 다른 하나를 유도할 수 없습니다. 같은 자리에서 함께 관리되므로 결함이 아닙니다. 같은 지적의 DATE_OPTIONS 부분은 G1·G2 에서 고칩니다. |
| review-rules-rest: 테마 순환 버튼의 접근 이름과 툴팁 문구가 같아 두 번 읽힘 | layout-spec 6-1 이 '접근 이름과 같은 문구' 로 정한 값입니다. 실제 보조 기술 낭독은 확인되지 않았습니다(지적도 Radix 동작 추정이라고 밝힘). 규칙 위반으로 확인되지 않습니다. |
| visual-storage-mobile: 768~1023 상세 Sheet 머리선(40px)이 뒤 페이지 헤더선(44px)과 4px 어긋남 | Sheet 는 어두운 오버레이 위에 뜨는 모달 층입니다. 뒤 화면과 같은 표면의 열 트랙을 공유하지 않습니다. 패키지 SheetHeader 도 h-sub-bar 기준입니다. RULES 5절 정합 대상이 아닙니다. |
| visual-pages: 로그인 왼쪽 소개 패널이 넓은 화면에서 비어 보임 | 지적도 '결함 아님' 으로 적었습니다. layout-spec 5-1 이 3840 에서도 두 열 동일 폭으로 정한 결정과 같습니다. |
| visual-pages: 넓은 화면에서 Hero 가 비고 CTA 글자와 버튼이 양 끝으로 멀어짐 | layout-spec 4절 C-7 이 아무것도 더하지 않기로 정한 결정과 같습니다(보고만). |
| visual-pages: 랜딩 푸터 아래 같은 색 60px 레일이 끝을 두 번 자르는 인상 | Sharpening 규칙(layouts-and-states.md 20행, PITFALLS Y-12)이 요구하는 GoToTopRail 입니다. 규칙대로라 결함이 아닙니다. |

## 6. 확인하지 못한 것

- `app/error.tsx` 의 실제 렌더(오류를 일으키는 시나리오가 도구에 없다). 타입체크와 린트만 통과했다.
- en 로케일 전 화면과 RTL. ko 전 화면과 jp 일부(깊은 경로 브레드크럼)만 봤다.
- 운영 배포 화면을 브라우저로 직접 열어 본 확인(응답 코드와 HTML · CSS 내용만 확인했다).
- 실제 백엔드(b-hub)와 실제 이미지 URL. 모의 API 와 `data:` PNG 로만 확인했다. 실제 OAuth 로그인 흐름도 보지 않았다.
- 실제 터치 기기(길게 눌러 컨텍스트 메뉴, 터치 드래그)와 Chromium 외 브라우저.
- OS 에서 파일을 끌어 놓는 실제 동작(합성 `DataTransfer` 이벤트로만 확인).
- 화면 읽기 프로그램의 실제 낭독(전송 띠 live 영역, 툴팁).
- 하이드레이션 전 테마 버튼 자리 셀의 순간 상태.
