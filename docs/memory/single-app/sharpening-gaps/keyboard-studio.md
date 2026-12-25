# keyboard-studio 의 Sharpening 미적용 목록

기준일: 2026-12-25. 항목 44개. 모든 파일을 읽어 찾고, 설치된 `@sharpening/core` 의 코드와 대조해 확인했다. 줄 번호는 `apps/` 의 원본 기준이다. 새 파일의 이름은 [구조 문서](../structure.md)의 이름표를 따른다. "바꿀 것" 이 [공통화 문서](../shared) 와 다르면 그 문서를 따른다.

2026-12-25 에 44개를 모두 처리했다. 아래 "바꿀 것" 과 다르게 한 것은 다음과 같다.

| 항목 | 한 것 | 이유 |
| --- | --- | --- |
| 키 글자 표의 색 버튼과 크기 선택 | 20px 을 유지하고 이름을 붙였다 | [ui-spec](../ui-spec.md) 이 정했다 |
| PCB 옵션의 선택 상자와 숫자 칸 | 이름표를 위에 뒀다. 스위치만 왼쪽이다 | ui-spec 이 정했다 |
| 만들지 못한 그림 | `Alert` 대신 그림 실패 모양을 썼다. 이유는 알림으로 보인다 | 승인된 시안이다 |
| 하위 메뉴, 크기 조절 칸 | 직접 만든 것을 유지했다 | Sharpening 1.1.0 에 하위 메뉴가 없고 `ResizableSplit` 은 위아래로 나누지 못한다 |
| 기판 미리보기의 색 | 실물 색을 `pcb-color.constant.ts` 한 파일에 모았다 | 도면의 색이라 테마를 따르지 않는다 |

## `apps/keyboard-studio/app/globals.css`

- [x] 5행. @sharpening/css/components 를 이 앱에서 직접 쓰는 곳은 widgets/build-panel.tsx:89-110 의 sp-table-wrap·sp-table 표 하나뿐이다. 컴포넌트가 있는데 CSS 클래스로 표를 직접 그리고, 마지막 줄 선과 정렬을 [&_tbody_tr:last-child_td]:border-b-0, text-end! 로 덮는다.
    - 바꿀 것: @sharpening/core/components/table 의 Table, TableHeader, TableBody, TableRow, TableHead, TableCell 로 바꾼다. TableBody 가 마지막 줄 선을 이미 없앤다. Table 은 가로 VirtualScroll 로 감싸고 칸에 whitespace-nowrap 을 주므로 좁은 화면을 확인한다. components.css 는 core 의 markdown 이 쓰는 sp-prose 때문에 공통 CSS 에는 남긴다.

## `apps/keyboard-studio/app/page.tsx`

- [x] 13행. 로딩 화면의 바가 Sharpening 바 규칙 이전 모양이다. 헤더는 items-center gap-4 안에 h-8 상자 4개를 gap-2 로 띄운다(11~18행). 편집기 바는 h-5 버튼 상자(23~26행), 탭 바는 h-8 w-56 상자(43~46행)를 바 안에 띄운다. 실제 화면은 items-stretch 와 1px 세로선으로 나눈 전체 높이 셀이다(widgets/studio-header.tsx 76~79행, json-editor-panel.tsx 183~185행, keeb-studio.tsx 467~474행). Sharpening docs/ai/RULES.md 78~79행(gap-0 단일 스트립)과 107행(로딩은 동일 형태 Skeleton)에 어긋나고, 로딩이 끝날 때 버튼 자리가 바뀐다. Skeleton 컴포넌트 자체는 이미 @sharpening/core 를 쓴다.
    - 바꿀 것: 바 틀을 실제 화면과 같게 맞춘다. 헤더는 items-stretch 로 두고, 제목 칸은 border-e px-3, 오른쪽 셀 묶음은 gap 없이 border-s 로 나눈 전체 높이 칸으로 만든다. 각 칸 안에는 글자 크기의 @sharpening/core/components/skeleton 만 넣는다. 편집기 바와 탭 바도 같은 방식으로 바꾼다.
- [x] 48행. 오른쪽 영역 로딩이 화면 전체를 채우는 bg-muted Skeleton 하나다. 실제 첫 탭은 bg-background 캔버스, 오른쪽 속성 패널(lg:w-72, bg-card, border-s), 아래 h-7 상태 줄로 나뉜다(widgets/layout-panel.tsx 216~217, 233~235, 244행). 왼쪽 로딩에는 h-7 줄이 있는데(39행) 오른쪽에는 없어 두 하단 선이 이어지지 않고, 로딩이 끝날 때 면 색과 구획이 함께 바뀐다. RULES.md 107행의 동일 형태 Skeleton 에 어긋난다. 22행의 lg:border-r 도 새 코드는 border-e 로 쓰라는 RULES.md 84행과 다르다.
    - 바꿀 것: 오른쪽도 실제 구획대로 그린다. 캔버스 자리는 bg-background 빈 면으로 두고, lg 에서 w-72 border-s bg-card 패널 칸과 그 안의 글줄 Skeleton 을 둔다. 맨 아래에는 왼쪽과 같은 h-7 border-t bg-background 줄을 넣는다. 22행은 lg:border-e 로 바꾼다.

## `apps/keyboard-studio/entities/pcb/wiring-diagram.ts`

- [x] 85행. 행과 열 선 색을 고정 hsl(채도 70%, 밝기 52% 안팎)로 만든다. 이 값이 내려받는 SVG 뿐 아니라 화면에도 stroke 와 style backgroundColor 로 들어가(widgets/build-panel.tsx 225, 236, 299, 303행) 테마나 팔레트가 바뀌어도 그대로다.
    - 바꿀 것: 화면용 색 함수를 파일용과 나눈다. - 화면: 행은 var(--sp-signal), 열은 var(--sp-info)를 기준색으로 쓴다. 선마다의 단계는 color-mix(in oklab, 기준색 N%, var(--sp-foreground))로 전경색 쪽에 섞는다(N은 100에서 60 정도). 전경색 쪽으로 섞으면 두 테마 모두 대비가 올라간다. 화면 함수는 이 사이트의 widgets 또는 features 폴더에 두고 build-panel.tsx 225, 236, 299, 303행이 쓴다. - 파일: wiringDiagramToSvg 는 지금의 hsl 함수(wiringRowColor, wiringColColor)를 그대로 쓴다. - signal 과 info 를 데이터 구분색으로 쓰는 것은 Sharpening 의 제한 사용 규칙에 걸리므로 예외로 기록한다.

## `apps/keyboard-studio/features/common/panel-section.tsx`

- [x] 7행. 패널 구역과 머리글(7-15행)을 유틸리티 클래스로 직접 그렸다. @sharpening/css/layout 에 같은 구조의 .sp-panel, .sp-panel-header, .sp-panel-body 가 있고 luck 은 이미 sp-panel-header 를 쓴다.
    - 바꿀 것: 공통 Section 하나로 합치면서 .sp-panel, .sp-panel-header, .sp-panel-body 를 쓴다. 바깥 section 의 min-w-0 과 border-b border-border 는 유지한다(.sp-panel 에는 테두리가 없다). 머리글에는 h-auto min-h-nav-item 을 함께 준다. action 이 바 높이를 채우는 ToggleGroup flush 나 Button bar 일 때만 items-stretch 와 pe-0 을 더한다. Badge 처럼 작은 action 은 기본 정렬과 여백을 쓰고 pcb-panel.tsx:596 의 me-3 self-center 를 지운다. 제목 단계(h2, h3, h4)는 prop 으로 받는다.

## `apps/keyboard-studio/features/keyboard/key-appearance-fields.tsx`

- [x] 73행. label 과 span 으로 직접 만든 필드다. 73, 81, 90, 107행 네 곳이 같다. 73행과 81행은 label 안의 첫 컨트롤이 색 입력이라 글자를 누르면 색 선택 창이 열린다.
    - 바꿀 것: 네 곳 모두 Field 와 FieldLabel htmlFor 로 바꾼다. 73행과 81행은 HexColorInput 에 id 와 label prop 을 더해 id 는 hex Input 에 주고, 색 입력의 aria-label 은 'Key color picker' 처럼 필드 이름을 넣는다. 90행은 SelectTrigger 의 id, 107행은 Input 의 id 에 연결한다. FieldLabel 의 기본 글자 모양을 쓰고 text-2xs text-muted-foreground 로 덮지 않는다.

## `apps/keyboard-studio/features/keyboard/key-flags-fields.tsx`

- [x] 31행. Label(32행)에 htmlFor 가 없고 Switch(36행)에 id 와 이름이 없어 둘이 연결되지 않는다. 스크린 리더가 스위치 이름을 읽지 못한다.
    - 바꿀 것: Field className='flex-row items-center justify-between gap-2' 에 FieldLabel htmlFor 와 Switch id 를 연결한다. useId 는 KeyFlagsFields 본문에서 한 번만 부르고 `${id}-${field.id}` 로 나눠 쓴다. mixed 글자는 지금처럼 FieldLabel 안에 둔다.

## `apps/keyboard-studio/features/keyboard/key-legend-grid.tsx`

- [x] 46행. 색 견본을 여는 버튼이 HTML button 이다. 크기 20px(size-5)이고 터치 영역 보정이 없다.
    - 바꿀 것: Button variant='outline' size='icon-xs' 에 style 로 배경색을 주고 aria-label 을 유지한다. 43행 묶음에 pointer-coarse:gap-2.5 pointer-coarse:py-2.5 를 더해 터치 영역이 옆 Select 와 위아래 Input 을 덮지 않게 한다.
- [x] 54행. Popover 안의 HexColorInput 에 필드 이름이 없다. hex Input 에는 이름이 전혀 없고 색 입력은 어느 칸이든 'Color picker' 로 같다.
    - 바꿀 것: Field 와 FieldLabel 'Legend color' 로 감싸고 HexColorInput 에 더할 id 와 label prop 으로 hex Input 과 색 입력에 이름을 준다.
- [x] 78행. SelectTrigger 높이를 h-5(20px)로 덮었다. 가장 작은 컨트롤 토큰 --sp-dim-control-xs(24px)보다 작다.
    - 바꿀 것: h-5 를 h-6 으로 올려 --sp-dim-control-xs(24px)와 맞추고 옆 색 버튼(icon-xs)과 높이를 같게 한다.
- [x] 78행. 글자 크기 SelectTrigger 에 이름이 없다. 옆의 입력(38행)과 색 버튼(48행)에는 aria-label 이 있는데 이것만 없어 칸 12개의 Select 를 스크린 리더로 구분할 수 없다.
    - 바꿀 것: SelectTrigger 에 aria-label={`Legend ${slot} size`} 를 준다.
- [x] 119행. Top face 와 Front face 머리글(119-129, 137-147행)을 같은 클래스로 두 번 직접 그렸다. 높이도 h-8 로 토큰 막대 높이(nav-item)와 다르다.
    - 바꿀 것: 두 머리글을 공통 Section 이 쓰는 머리글(.sp-panel-header, items-stretch, pe-0)로 바꾸고 제목은 h4 로 둔다. Clear all 은 Button variant='ghost' size='bar-sm' className='border-s border-border text-muted-foreground' 로 바 높이를 채운다. 머리글이 min-h 방식이면 build-panel.tsx:204 처럼 버튼에 h-auto 를 준다.
- [x] 148행. Front face 마지막 줄 칸의 border-b(33행)와 바로 아래 PanelSection 의 border-b(panel-section.tsx:7)가 붙어 2px 선이 된다. Sharpening 은 한 경계선을 한 요소만 그리도록 정한다(RULES 4절).
    - 바꿀 것: Front face 격자에 -mb-px 를 더한다(-me-px -mb-px grid grid-cols-3). 바깥 div 의 overflow-hidden(117행)이 겹친 선을 잘라 내므로 구역 테두리만 남는다.

## `apps/keyboard-studio/features/keyboard/key-manufacturing-fields.tsx`

- [x] 33행. label 과 span 으로 필드를 직접 만들었다.
    - 바꿀 것: Field 와 FieldLabel htmlFor 를 쓰고 SelectTrigger 의 id 에 연결한다. useId 는 컴포넌트 본문에서 한 번 부르고 field.id 를 붙여 나눈다.

## `apps/keyboard-studio/features/keyboard/key-position-fields.tsx`

- [x] 37행. NumberField 가 label 과 span 으로 필드를 직접 만들었다. widgets/plate-panel.tsx 의 NumberField 와도 모양이 갈린다.
    - 바꿀 것: Field, FieldLabel htmlFor, Input 으로 만든 공통 NumberField 하나로 합친다. unit, min, max, disabled, fractionDigits 는 선택 prop 으로 둔다. unit 이 있을 때만 InputGroup 과 InputGroupAddon 을 쓴다. 입력 상태는 plate-panel 의 draft 방식을 써서 호출부의 key 재마운트를 없애고, type='number' 로 통일해 step 이 동작하게 한다. 비워서 null 을 넘기는 plate-panel.tsx:127 의 OverrideField 도 placeholder prop 으로 함께 합친다.
- [x] 100행. 고급 크기 접기를 useState 와 조건부 렌더링, 아이콘 두 개 교체로 직접 만들었다(60, 100-142행). aria-expanded 가 없다.
    - 바꿀 것: Collapsible, CollapsibleTrigger asChild 안의 Button, CollapsibleContent 를 쓰고 ChevronDownIcon 하나만 둔다. 60행의 showAdvanced 상태와 ChevronRightIcon import 는 지운다.

## `apps/keyboard-studio/features/keyboard/keyboard-canvas.tsx`

- [x] 437행. svg 가 tabIndex 0(425행)으로 초점을 받고 화살표, Delete, 복사 같은 키를 처리하는데(312-383행) outline-none 만 있고 대신할 초점 표시가 없다. 키보드 사용자는 초점이 캔버스에 있는지 알 수 없다.
    - 바꿀 것: outline-none 을 지우고 focus-visible:-outline-offset-1 을 준다. @sharpening/css/reset 의 1px 초점 선이 안쪽에 그려져 부모의 overflow-hidden(layout-panel.tsx:217)에 잘리지 않는다.

## `apps/keyboard-studio/features/viewer3d/gltf-viewer.tsx`

- [x] 125행. 로딩 표시를 절대 위치 div 와 글자로 직접 만들었다.
    - 바꿀 것: Skeleton role='status' aria-label='Loading model' className='absolute inset-0' 을 쓴다.
- [x] 126행. 불러오기 실패를 div 와 글자로 직접 만들었다.
    - 바꿀 것: Alert variant='destructive' 와 AlertTitle 'Failed to load model', 다시 시도 Button(outline, sm)을 absolute inset-0 flex items-center justify-center p-3 안에 둔다. 다시 시도는 시도 횟수 상태를 두고 79행 effect 의 의존성에 넣는다. storage/shared/ui/load-error-alert.tsx 를 공통으로 올려 함께 쓴다.

## `apps/keyboard-studio/lib/utils.ts`

- [x] 4행. cn 을 직접 만들었다. @sharpening/core/lib/cn 이 twMerge(clsx(inputs)) 로 같은 구현을 내보내고 blog 는 이미 그것을 가져다 쓴다(apps/blog/features/comment/comment-thread.client.tsx:8).
    - 바꿀 것: lib/utils.ts 를 지우고 cn 을 @sharpening/core/lib/cn 에서 가져온다.

## `apps/keyboard-studio/ui/dropdown-submenu.tsx`

- [x] 14행. Sharpening 에 하위 메뉴가 없어 직접 만들었다. 이 이유는 sharpening-components.md 에 적혀 있지 않다. 규격도 DropdownMenuItem 과 다르다. 높이가 h-8(항목은 h-7)이고 leading-none 과 비활성 모양이 없으며, 29행 내용 상자에는 collisionPadding 과 text-xs 가 없다.
    - 바꿀 것: 1안: 하위 메뉴를 없앤다. layout-panel.tsx:156-176 을 같은 메뉴 안의 DropdownMenuLabel 'Apply color theme' + DropdownMenuItem 6개로 펼치고, DropdownMenuContent 에 max-h-(--radix-dropdown-menu-content-available-height) overflow-y-auto 를 준다. 직접 만든 파일이 사라진다. 2안: 하위 메뉴를 유지하면 Sharpening dropdown-menu 에 Sub, SubTrigger, SubContent 를 추가한다. 그 전까지는 src/shared 안의 keyboard-studio 폴더에 두고 h-7, leading-none, focus:text-foreground, data-[disabled]:pointer-events-none data-[disabled]:opacity-40, collisionPadding 8, text-xs 로 맞춘 뒤 제약으로 기록

## `apps/keyboard-studio/ui/resizable.tsx`

- [x] 7행. @sharpening/core/components/resizable 의 ResizableSplit 이 있는데 react-resizable-panels 를 따로 감쌌다. ResizableSplit 은 lg 미만에서 조절 없이 세로로 쌓고, 최소 비율이 20~80 으로 고정이며, 손잡이 이름이 한국어로 고정돼 있어 그대로 바꾸면 휴대폰의 세로 조절과 영어 라벨을 잃는다. 이 제약은 문서에 없다.
    - 바꿀 것: 제약으로 기록하고 src/shared 안의 keyboard-studio 폴더에 유지한다. ResizableHandle 에 aria-label='Resize editor' 를 넘기고 ResizableSplit 과 같은 hover:bg-ring 을 더한다. 교체는 ResizableSplit 에 orientation, 최소 비율, 라벨 속성이 생긴 뒤에 한다

## `apps/keyboard-studio/widgets/build-panel.tsx`

- [x] 78행. 통계 타일의 숫자와 라벨(77-78행)을 span 과 클래스로 직접 꾸몄다.
    - 바꿀 것: 공통 통계 타일 안에서 라벨은 Typography variant='muted' className='text-2xs', 값은 Typography variant='submetric' className='text-lg leading-none whitespace-nowrap'. 값이 0 이면 text-muted-foreground. value 는 ReactNode 로 받는다
- [x] 93행. HTML table 에 sp-table 클래스를 직접 붙이고(89-111행) 마지막 줄 테두리와 정렬을 [&_tbody_tr:last-child_td]:border-b-0, text-end! 로 덮는다.
    - 바꿀 것: @sharpening/core/components/table 의 Table, TableHeader, TableBody, TableRow, TableHead scope='col', TableCell. Qty 열에 text-end 를 준다. 바깥 sp-table-wrap 은 지우고 구분선 클래스만 div 에 남긴다
- [x] 295행. 배선도가 없을 때의 빈 상태를 div 로 직접 그렸다.
    - 바꿀 것: @sharpening/core/components/empty 의 Empty title='No wiring diagram' description='Add keys to generate a wiring diagram'
- [x] 307행. 범례의 원에 토큰이 아닌 rounded-full 을 썼다. 배선도의 로터리 인코더 기호(254-262행)를 그대로 보여 주는 원이다.
    - 바꿀 것: <svg viewBox='0 0 12 12' className='size-3' aria-hidden='true'><circle cx='6' cy='6' r='5.5' fill='none' className='stroke-primary' /></svg>
- [x] 316행. 이름, 작성자, 메모 입력(316-345행)을 div 와 Label 로 직접 묶었다.
    - 바꿀 것: @sharpening/core/components/field 의 Field + FieldLabel htmlFor. Input 과 Textarea 는 유지하고, 라벨에 덮어쓴 text-2xs font-normal text-muted-foreground 는 공통 필드에서 한 번만 정한다

## `apps/keyboard-studio/widgets/json-editor-panel.tsx`

- [x] 205행. 아래 상태 줄을 직접 만들었고, layout-panel.tsx:244 에 거의 같은 클래스(h-7 shrink-0 border-t bg-background px-3 text-2xs whitespace-nowrap)가 반복된다. 두 줄은 화면에서 나란히 붙어 높이가 같아야 한다. 208행의 오류 문구는 잘리면 HTML title 로만 전체를 볼 수 있고 role 도 없다. Sharpening 에는 상태 줄 컴포넌트가 없다.
    - 바꿀 것: keyboard-studio 의 features 폴더에 StatusBar(children, className) 하나를 만들어 두 곳에서 쓰고 제약으로 기록한다. 오류 문구에는 role='status' 를 주고, title 대신 @sharpening/core/components/popover 로 전체 문구를 볼 수 있게 한다

## `apps/keyboard-studio/widgets/keeb-studio.tsx`

- [x] 181행. WaitingState 가 빈 상태를 div 로 직접 그린다(503, 507, 510, 513행에서 사용).
    - 바꿀 것: Empty title='Waiting for a valid layout' className='h-full'
- [x] 456행. 패널 크기를 비율로 생각하고 숫자로 넘기지만(26-29, 456, 462행), 설치된 react-resizable-panels 4.28.0 은 숫자를 px 로 읽는다(react-resizable-panels.d.ts 의 defaultSize 설명). 기본 크기는 합이 100% 가 아니면 비례로 늘려 주어 32:68 로 보이지만, 최소 크기는 24px 와 40px 이 되어 편집기를 거의 안 보일 때까지 줄일 수 있다. 라이브러리 코드로 확인했고 화면에서 끌어 보지는 않았다.
    - 바꿀 것: defaultSize={`${editorSize}%`} minSize={`${editorMinSize}%`}, 오른쪽 패널은 defaultSize={`${100 - editorSize}%`} minSize='40%'. ResizableSplit 으로 바꾸게 되면 비율로 고정돼 함께 풀린다

## `apps/keyboard-studio/widgets/layout-panel.tsx`

- [x] 190행. 이동 Popover 의 dx, dy, 단위 전환(190-208행)을 div 와 Label 로 직접 묶었다.
    - 바꿀 것: dx, dy 는 Field + FieldLabel htmlFor + InputGroup(Input + InputGroupAddon 에 단위 표시). Input 은 지금처럼 문자열 state 를 쓴다. 단위 전환은 Field className='flex-row items-center justify-between' + FieldLabel + Switch

## `apps/keyboard-studio/widgets/pcb-panel.tsx`

- [x] 89행. 기판 미리보기 SVG 의 색 9개가 hex 다(89-97행). 기판, 구리, 드릴 색은 실물 재질 색이고, 글자(95), ratsnest(96), 매트릭스 라벨(97)은 화면에서 구분하려고 정한 색이다.
    - 바꿀 것: 도면 데이터로 제약에 기록하고 색 상수 9개를 한 파일로 모은다. 화면 표시색인 RATSNEST_STROKE 와 MATRIX_LABEL_FILL 만 토큰으로 바꾸려면 svg 를 data-palette='neutral' data-theme='dark' 로 감싸고 var(--sp-info), var(--sp-success) 를 쓴 뒤 가독성을 화면에서 확인한다
- [x] 602행. 옵션 행 12개(602-704행)를 div 의 flex justify-between 과 Label 로 반복한다.
    - 바꿀 것: Field className='flex-row items-center justify-between gap-3' + FieldLabel htmlFor 로 만든 공통 설정 행. 635, 649행은 입력 중 값을 따로 들고 있다가 blur 에 확정하는 공통 숫자 입력으로 교체
- [x] 707행. Loader2Icon 에 animate-spin 을 붙여 로딩 표시를 직접 만들었다.
    - 바꿀 것: @sharpening/core/components/spinner 의 Spinner aria-hidden='true' className='size-3.5 text-current'
- [x] 751행. 렌더 결과의 바탕에 토큰이 아닌 bg-neutral-900 을 썼다. 테마가 바뀌어도 어둡다.
    - 바꿀 것: 바탕 상자에 data-palette='neutral' data-theme='dark' 를 주고 클래스는 bg-background text-foreground 로 바꾼다. 두 테마에서 화면으로 확인한다
- [x] 755행. HTML img 를 직접 써서 불러오는 중과 실패 상태가 없다.
    - 바꿀 것: @sharpening/core/components/media-image 의 MediaImage src={activeUrl} alt={activeLabel} containerClassName='h-full w-full bg-transparent' className='h-full w-full object-contain p-4' fallbackLabel='Could not load the render'
- [x] 762행. Button 의 색을 bg-neutral-900/70, text-neutral-100, hover:bg-neutral-800, hover:text-white 로 덮었다.
    - 바꿀 것: Button asChild variant='secondary' size='sm' className='absolute inset-e-3 top-3'. 가려지지 않게 이미지의 위쪽 패딩을 pt-13 으로 늘린다
- [x] 771행. 결과물이 없을 때의 상태를 div 로 직접 그렸다.
    - 바꿀 것: Alert variant='destructive' + AlertTitle `${activeLabel} is unavailable` + AlertDescription(activeArtifact?.error) + Button variant='outline' size='sm' 으로 다시 렌더. 높이 h-[32rem] 의 가운데에 둔다. storage 의 load-error-alert.tsx 를 공통으로 올리면 그것을 쓴다

## `apps/keyboard-studio/widgets/plate-panel.tsx`

- [x] 96행. 단위 표시를 Input 위에 absolute span 으로 겹쳤다(96-110, 143-158행). Label 에 htmlFor 가 없어(95, 142행) 입력칸에 이름이 연결되지 않는다.
    - 바꿀 것: Field + FieldLabel htmlFor(useId) + InputGroup > Input + InputGroupAddon{unit}. value: number | null 과 선택 속성 placeholder 를 받는 공통 숫자 입력 하나로 NumberField 와 OverrideField 를 합친다
- [x] 218행. 나란히 붙은 두 칸의 첫 줄 높이가 다르다. 왼쪽 Preview 줄은 h-sub-bar(40px)이고 오른쪽 aside 의 첫 PanelSection 머리글은 min-h-nav-item(36px, features/common/panel-section.tsx:8)이라 아래 선이 4px 어긋난다. lg 이상에서 두 칸이 가로로 붙는다(216행).
    - 바꿀 것: 218행을 h-nav-item 으로 바꿔 PanelSection 머리글과 맞춘다. 안의 ToggleGroup variant='flush' 는 h-full 이라 그대로 따라온다
- [x] 231행. 키가 하나도 없을 때의 빈 상태가 없다. 기본 여백이 3mm(entities/plate/types.ts:25-26)라 키를 모두 지워도 6 × 6mm 판이 그려진다. pcb-panel.tsx:400 의 기판 미리보기도 같은 경우에 여백만 있는 녹색 사각형을 그린다. Build 탭은 이 경우를 처리한다(build-panel.tsx:209, 295).
    - 바꿀 것: usableKeys.length === 0 이면 Empty title='No keys to cut' description='Add keys to preview the plate' className='h-full'. pcb-panel 은 physicalKeys.length === 0 일 때 Empty title='No keys on the board' className='h-full'
- [x] 274행. Summary 의 라벨과 값 행 3개(274-289행)를 div, span 과 justify-between 으로 직접 만들었다.
    - 바꿀 것: @sharpening/core/components/log-info-list 의 LogInfoList items={[{ id: 'size', label: 'Size', value, isMono: true }, ...]} className='border-0'. PanelSection 은 contentClassName='p-0'. value 가 string 이라 개수는 문자열로 넘긴다. 0 을 흐리게 하는 속성은 없어 필요하면 Sharpening 쪽에 추가한다
- [x] 292행. Switch type 과 Style 선택(292-306, 329-343행)을 div 와 htmlFor 없는 Label 로 묶어 Select 에 이름이 없다.
    - 바꿀 것: Field + FieldLabel htmlFor, SelectTrigger 에 같은 id

## `apps/keyboard-studio/widgets/studio-header.tsx`

- [x] 80행. 고른 값을 남기지 않는 '프리셋 불러오기' 동작에 Select 를 쓰고, 막대에 맞추려고 SelectTrigger 의 모서리, 테두리, 포커스 모양을 모두 덮는다(83행).
    - 바꿀 것: DropdownMenu + Button variant='ghost' size='bar'(Load preset + ChevronDown) + DropdownMenuContent align='end' + DropdownMenuItem onSelect. presetId state 를 지우고, 95행의 숨긴 input 을 버튼 묶음 밖으로 옮긴다
