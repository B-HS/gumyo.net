# ADR-0042 — 디자인 시스템을 Sharpening 으로 교체 (2026-12-23)

## 배경

여러 앱을 모노레포 하나로 모으면서 모든 앱이 같은 디자인 시스템을 쓰기로 했다. trip 은 shadcn 55개와 다른 제품의 디자인 문서(`docs/DESIGN.md`)를 기준으로 삼고 있었다. 대표 화면 네 개의 시안을 사용자가 확인한 뒤 그대로 옮겼다.

## 결정

- 컴포넌트는 `@sharpening/core/components/*`, 색과 치수는 `--sp-*` 토큰을 쓴다. `shared/ui` 에는 Sharpening 에 없거나 이 앱에만 필요한 것만 둔다.
- 구분은 배경 명도가 아니라 **1px 선**으로 한다. 선은 부모의 `gap-px bg-seam` 으로 만든다. `--seam` 은 전경색 15% 를 배경에 섞은 불투명 색이다. Sharpening 의 `--sp-border` 는 어두운 테마에서 반투명이라 격자가 겹치면 선이 진해져 쓰지 않는다.
- 배경은 두 단계다. 머리줄과 도구 줄은 `bg-background`, 내용은 `bg-card` 다. 고른 항목은 `bg-card` 와 아래쪽 1px 전경색 선으로 표시한다.
- 큰 대문 대신 머리줄을 쓴다. `PageBar`(44px, 좁은 화면은 40px, 제목과 설명과 동작), `SubBar`(40px, 탭과 도구), `SectionBar`(36px, 구역 제목과 개수)를 위에서부터 쌓는다.
- 줄 높이를 채우는 버튼은 `shared/ui/cell-button.tsx` 의 `CellButton` 이다. 폼과 대화상자 안의 버튼은 Sharpening `Button` 을 그대로 쓴다.
- 폭이 남는 줄은 `bg-background` 채움 칸으로 막는다. 개수가 줄에 맞지 않을 수 있는 격자는 바탕을 `bg-card` 로 두고 칸마다 `*:shadow-[0_0_0_1px_var(--seam)]` 로 선을 그린다.
- 뷰어의 "확인된 내용" 과 "이동시간 계산" 은 본문에서 오른쪽 정보 열로 옮긴다(`features/trip-viewer/day-reference.tsx`).
- 트립 목록은 카드가 아니라 표 모양의 행이고 상태로 거를 수 있다. 커뮤니티 홈은 두 열 목록이다.
- 공개 화면과 로그인 화면도 같은 규칙을 쓴다. 6px 둥근 모서리와 그림자는 없애고, 폼의 버튼과 입력창은 Sharpening `micro` 의 2px 를 쓴다. `.surface-public` 은 머리글 아래에 붙는 위치(`--page-bar-top`)만 정한다.
- 좁은 화면의 공개 머리글에서는 "탐색" 을 게시판 메뉴 안으로 넣고 언어 이름을 숨긴다.
- `@sharpening/css/reset` 은 가져오지 않는다. OS 의 모션 줄이기 설정에서 전환을 모두 끄는 규칙이 있어 ADR-0007 과 어긋난다.
- 일정 종류 색 `chart-2` 는 `info` 토큰으로 그린다. 어두운 테마에서 `success` 와 같은 초록이라 두 종류를 구분할 수 없었다.
- 인쇄 문서의 배치, 글꼴, 색은 이전과 같게 둔다. `app/globals.css` 의 `.trip-print-surface` 가 밝은 값을 고정한다.

## 바뀌는 이전 결정

- ADR-0011: 보더 금지와 배경 계층을 1px 선과 두 단계 배경으로 바꾼다. "콘텐츠가 dvh 를 채운다" 는 그대로다.
- ADR-0012: shadcn 대신 Sharpening 을 먼저 찾는다.
- ADR-0023: `Button` 의 `cell` 변형을 `CellButton` 으로 바꾼다. `Button` 이 외부 패키지라 변형을 추가할 수 없다. 상태 규칙이 두 벌이 되지 않도록 `CellButton` 은 Sharpening `Button`(`ghost` · `bar`)을 감싼다.
- ADR-0034 의 2절과 심 색, ADR-0036 의 1절 메뉴 모양과 2절 배경 계층은 더 쓰지 않는다. 행 구조, 활성 판정, 게시판 목록 계약, auto-fit 격자는 그대로다.

## 기각된 대안

- **토큰만 바꾸고 배치를 유지**: 배경 명도 세 단계로 나누던 화면이라 Sharpening 의 색을 넣으면 구분이 약해진다.
- **`border-border` 로 칸마다 테두리**: 이웃한 칸의 선이 두 겹이 되고 어두운 테마에서 겹친 자리가 진해진다.
