# calendar 의 Sharpening 미적용 목록

기준일: 2026-12-25. 항목 51개. 모든 파일을 읽어 찾고, 설치된 `@sharpening/core` 의 코드와 대조해 확인했다. 줄 번호는 `apps/` 의 원본 기준이다. 새 파일의 이름은 [구조 문서](../structure.md)의 이름표를 따른다. "바꿀 것" 이 [공통화 문서](../shared) 와 다르면 그 문서를 따른다.

51개를 모두 처리했다. 아래는 "바꿀 것" 과 다르게 끝난 항목이다. 나머지는 적힌 대로이거나 공통 조각으로 대신했다.

| 항목 | 지금 |
| --- | --- |
| 월 격자, 작은 달력, 팝오버 기준점, AI 손잡이, 대화 목록의 스크롤 | Sharpening 에 맞는 것이 없어 직접 만든 것을 유지한다 |
| 메뉴의 위험 색과 그룹 고르기 | 1.1.0 의 ContextMenu 에도 없다. 토큰 색과 `role='menuitemradio'` 를 쓴다 |
| 사이드바 | `Sidebar` 대신 288px 이하의 칸과 `bar-sheet` 를 쓴다 |
| 그룹의 기본색 | 공통 `resolveGroupColor` 의 회색을 유지한다 |
| 로그인의 카드와 로고 | 공통 `social-login-panel` 로 바꿔 카드가 없다 |

## `apps/calendar/app/globals.css`

- [x] 5행. 직접 만든 CSS 규칙은 없고 Sharpening 은 모두 적용돼 있다. 빠진 것은 모바일 입력 크기 하나다. Sharpening Input 과 Textarea 는 text-xs(12px)라 iPhone 에서 누르면 화면이 확대된다(docs/memory/sharpening-components.md 의 제약). calendar 는 일정 폼, 편집 팝오버, 그룹 이름, CalDAV, AI 입력창에서 이 컴포넌트를 쓰지만 mobile-input 을 가져오지 않고, 16px 로 올리는 클래스도 없다. trip, trender, iidx-rank, keyboard-studio 는 가져온다.
    - 바꿀 것: 공통 CSS 에 @import '@gumyo/mobile-input/mobile-input.css' 를 넣는다(병합 뒤에는 src/shared/styles 로 옮긴 파일). 지금 규칙은 input 과 textarea 만 다루므로, 일정 폼의 그룹 선택이 쓰는 NativeSelect(select, 12px)도 대상에 추가한다.

## `apps/calendar/app/layout.tsx`

- [x] 6행. 가져오는 globals.css 에 @gumyo/mobile-input/mobile-input.css 가 없다. trender, trip, keyboard-studio, iidx-rank 는 가져온다. Input 과 Textarea 가 12px 이라 iPhone 에서 AI 입력창과 일정 폼을 누르면 화면이 확대된다.
    - 바꿀 것: 합친 앱의 공통 전역 CSS 에서 mobile-input.css 를 한 번 가져온다.

## `apps/calendar/features/ai-chat/ai-chat-input.tsx`

- [x] 3행. lucide 가 아닌 hugeicons 의 SentIcon, StopIcon 을 쓴다(3~4, 52, 58).
    - 바꿀 것: lucide-react 의 SendHorizontal, Square. Button 안에서는 크기 클래스를 붙이지 않아도 14px 로 그려진다.

## `apps/calendar/features/ai-chat/ai-chat-message.tsx`

- [x] 41행. AI_MARKDOWN_CLASS 의 임의 선택자([&_p]:text-xs, [&_:is(h1,h2,h3)]:text-sm 등)로 Markdown 안쪽 글자 크기와 제목 링크를 덮는다.
    - 바꿀 것: 제약: Sharpening Markdown 에 작은 크기 변형과 제목 링크 숨김 속성을 추가한 뒤 AI_MARKDOWN_CLASS 를 지운다. 그 전까지는 유지한다.

## `apps/calendar/features/ai-chat/ai-chat-model-select.tsx`

- [x] 3행. hugeicons 의 ArrowDown01Icon 을 쓴다(3~4, 33).
    - 바꿀 것: lucide-react 의 ChevronDown (className='size-3 text-muted-foreground' 유지)

## `apps/calendar/features/ai-chat/ai-chat-panel.tsx`

- [x] 3행. hugeicons 의 AiChat02Icon, Cancel01Icon, Refresh01Icon 을 쓴다(3~4, 102, 106, 130, 147).
    - 바꿀 것: lucide-react 의 BotMessageSquare, X, RefreshCw
- [x] 11행. 앱이 따로 만든 cn(shared/lib/utils.ts 5)을 쓴다. Sharpening 이 내보내는 cn 과 구현이 같다. 이 목록에서는 ai-chat-model-select.tsx 16, ai-chat-provider-select.tsx 16, calendar-cell.tsx 4, calendar-event.tsx 4 도 같다.
    - 바꿀 것: @sharpening/core/lib/cn 의 cn. blog 가 이미 이렇게 쓴다. calendar 의 utils.ts 에는 createPointerVirtualRef 와 resolveGroupColor 만 남긴다.
- [x] 90행. 패널 크기 조절 손잡이를 role=separator div 로 직접 만들었다. tabIndex 와 키보드 조작, aria-valuenow 가 없다.
    - 바꿀 것: 제약: ResizableSplit 으로는 바꾸지 못하므로 직접 만든 손잡이를 유지한다. 대신 tabIndex=0, 방향키와 Home/End, aria-valuenow/min/max(320~640), focus-visible:bg-signal, onPointerCancel 을 넣는다. 여러 사이트가 쓰게 되면 Sharpening 에 px 범위와 외부 값을 받는 속성을 추가한다.
- [x] 145행. 대화 목록 스크롤 영역을 div 와 scrollRef 로 직접 만들었다.
    - 바꿀 것: 제약: 지금은 직접 만든 스크롤 영역을 유지한다. Sharpening 의 MessageScroller 에 새 메시지 자동 스크롤과, 맨 아래이거나 비어 있을 때 이동 버튼을 숨기는 기능을 추가한 뒤 바꾼다.

## `apps/calendar/features/ai-chat/ai-chat-provider-select.tsx`

- [x] 3행. hugeicons 의 ArrowDown01Icon 을 쓴다(3~4, 37).
    - 바꿀 것: lucide-react 의 ChevronDown (className='size-3 text-muted-foreground' 유지)

## `apps/calendar/features/ai-chat/ai-chat-toggle.tsx`

- [x] 3행. hugeicons 의 AiChat02Icon 을 쓴다(3~4, 21).
    - 바꿀 것: lucide-react 의 BotMessageSquare. ai-chat-panel.tsx 102, 147 과 같은 아이콘으로 맞춘다.

## `apps/calendar/features/calendar/caldav-profile-dialog.tsx`

- [x] 158행. Field 안의 이름을 FieldLabel 이 아니라 Label 로 그린다(17, 19, 158, 162, 171, 177). 같은 앱의 calendar-event-form 과 calendar-event-edit-popover 는 FieldLabel 을 쓴다.
    - 바꿀 것: @sharpening/core/components/field 의 FieldLabel. 모양은 같고 data-slot='field-label' 과 data-invalid 오류 색이 생긴다.

## `apps/calendar/features/calendar/calendar-context-menu.tsx`

- [x] 3행. hugeicons 의 Tick02Icon 을 쓴다(3~4, 69).
    - 바꿀 것: lucide-react 의 Check (aria-hidden='true', className='ms-auto' 유지)
- [x] 26행. 삭제 항목 색을 DESTRUCTIVE_ITEM_CLASS 로 직접 정했다(26, 74). 같은 클래스 문자열이 calendar-group-row.tsx 47 에도 있다.
    - 바꿀 것: 제약: ContextMenuItem 과 DropdownMenuItem 에 variant 가 없다. Sharpening 에 variant='destructive' 를 추가하거나, 그 전까지 shared 상수 하나로 모은다.
- [x] 66행. 그룹 하나를 고르는 목록을 ContextMenuItem 에 disabled 와 체크 아이콘을 붙여 직접 만들었다(66~70). 체크가 aria-hidden 이라 화면 낭독기로는 현재 그룹인지 알 수 없다.
    - 바꿀 것: 제약: Sharpening context-menu 는 ContextMenu, Trigger, Content, Item, Separator, Label 만 내보낸다. dropdown-menu 의 DropdownMenuRadioGroup, DropdownMenuRadioItem 과 같은 ContextMenuRadioGroup, ContextMenuRadioItem 을 Sharpening 에 추가한 뒤 바꾼다.

## `apps/calendar/features/calendar/calendar-day-drawer.tsx`

- [x] 39행. Item 의 제목 말줄임과 호버 배경을 임의 선택자([&_p]:whitespace-normal [&_p]:wrap-anywhere)와 hover:bg-card 로 덮는다.
    - 바꿀 것: 제약: Item 은 title 을 문자열로만 받고 truncate 와 hover:bg-muted/45 가 안에 고정돼 있다(item.tsx). 줄바꿈 표시는 calendar 결정 D-40 이라 유지해야 한다. Sharpening Item 에 줄바꿈 속성과 누를 수 없는 행 변형을 추가한 뒤 덮어쓰기를 지운다.

## `apps/calendar/features/calendar/calendar-empty.tsx`

- [x] 10행. 빈 상태를 div 와 p 로 직접 만들었다. 쓰는 곳도 없다.
    - 바꿀 것: 파일을 지운다. 빈 상태가 필요한 곳은 @sharpening/core/components/empty 의 Empty 를 바로 쓴다.

## `apps/calendar/features/calendar/calendar-error.tsx`

- [x] 13행. 오류 화면을 div, h1, Button 으로 직접 만들었다.
    - 바꿀 것: 제약: 페이지 전체 오류라 h1 을 직접 두는 지금 모양을 유지하고, 합칠 때 공통 오류 화면 하나(예: src/features/page-error)로 모은다. 후보는 iidx-rank 의 PageNotice, blog 의 RouteErrorPanel(headingTag 를 받음), storage 의 app/error.tsx 다.

## `apps/calendar/features/calendar/calendar-event-edit-popover.tsx`

- [x] 154행. 그룹과 색 필드의 이름을 span 에 text-xs leading-none font-medium text-foreground 로 직접 꾸몄다(154, 162). FieldLabel 과 같은 모양을 손으로 되풀이한다.
    - 바꿀 것: <FieldLabel asChild><span>{locale.group}</span></FieldLabel> 로 바꾸고 RadioGroup 과 ColorPicker 의 aria-label 은 그대로 둔다. 162줄도 같다.
- [x] 166행. 팝오버 아래 버튼 줄을 div 로 직접 만들었다. shrink-0 을 뺀 나머지 클래스(flex flex-col-reverse gap-2 border-t border-border bg-muted/35 p-3 sm:flex-row sm:items-center sm:justify-end)가 Sharpening DialogFooter 와 똑같다.
    - 바꿀 것: @sharpening/core/components/dialog 의 DialogFooter className='shrink-0'. Dialog 문맥을 쓰지 않는 div 라서 Popover 안에서도 동작한다. 제약: popover 모듈에는 Popover, PopoverTrigger, PopoverContent 만 있어 이름이 맞는 PopoverFooter 가 없다. 이름까지 맞추려면 Sharpening 에 추가한다.

## `apps/calendar/features/calendar/calendar-event-form.tsx`

- [x] 212행. 색 필드 이름을 span 에 라벨 스타일로 직접 꾸몄다.
    - 바꿀 것: <FieldLabel asChild><span>{locale.colorPicker}</span></FieldLabel>. ColorPicker 의 label 은 그대로 둔다.

## `apps/calendar/features/calendar/calendar-export.tsx`

- [x] 24행. h2 에 Typography micro 와 같은 class 를 손으로 적었다(text-2xs, tracking-[0.025em], uppercase).
    - 바꿀 것: Typography variant='micro' asChild 로 h2 를 감싼다. calendar-sidebar.tsx:107 과 함께 쓰는 구역 제목 하나로 만들어 src/features/calendar 에 둔다.

## `apps/calendar/features/calendar/calendar-grid.tsx`

- [x] 275행. 월 일정 격자를 role='grid' 로 직접 그린다(273-392행). 제약: Sharpening Calendar 는 날짜 하나를 고르는 달력이라 일정 막대, 여러 날에 걸친 배치, 드래그를 넣을 자리가 없다(calendar.d.ts 의 prop 은 selected, defaultMonth, onSelect, className). component-mapping.md:127-128 에도 직접 만든 것을 유지한다고 적혀 있다.
    - 바꿀 것: 제약으로 유지하고 src/features/calendar 에 둔다. 안의 버튼, 메뉴, 팝오버, 서랍, 대화상자는 이미 Sharpening 이고 색도 토큰이다.

## `apps/calendar/features/calendar/calendar-group-row.tsx`

- [x] 3행. hugeicons Tick02Icon 을 쓴다(39행). 앱의 예전 결정 A-6 이 hugeicons 유지였으나 이번 기준은 lucide 다.
    - 바꿀 것: 25행을 Checkbox 로 바꾸면 이 import 를 지운다(checkbox.js 가 lucide Check 를 그린다). 남긴다면 lucide-react 의 Check.
- [x] 25행. button role='checkbox' 와 span 으로 체크박스를 직접 만들었다(25-43행). component-mapping.md:148 은 체크 색이 그룹 색이어야 해서 Checkbox 를 못 쓴다고 했지만, 지금 코드는 primary 색으로 고정돼(37행) 그 이유가 남아 있지 않다.
    - 바꿀 것: @sharpening/core/components/label 의 Label(className 에 h-7 w-full gap-2 px-3 font-normal hover:bg-sidebar-accent/70) 안에 Checkbox checked onCheckedChange, GroupSwatch, 이름을 둔다. calendar-event-form.tsx:135-138 과 같은 짜임이다. ContextMenuTrigger asChild 는 Label 에 걸고 data-group-id 는 Checkbox 에 둔다. Enter 로도 켜고 끄던 동작을 지키려면 Checkbox 의 onKeyDown 에서 Enter 일 때 onToggle 을 부른다.
- [x] 47행. 삭제 메뉴 항목의 위험 색을 className 으로 손수 준다. 같은 class 가 calendar-context-menu.tsx:26 과 apps/storage/features/storage/file-context-menu.tsx:54 에도 있다. 제약: ContextMenuItem 에 variant 가 없다(context-menu.d.ts, component-mapping.md:266).
    - 바꿀 것: 제약으로 유지한다. ContextMenuItem 을 감싼 위험 항목 하나를 src/shared/ui 에 두고 calendar 와 storage 가 함께 쓴다. Sharpening 에 variant='destructive' 가 생기면 지운다.

## `apps/calendar/features/calendar/calendar-header.tsx`

- [x] 3행. hugeicons 의 Menu01Icon, ArrowLeft01Icon, ArrowRight01Icon 을 쓴다(36, 51, 54행).
    - 바꿀 것: lucide-react 의 Menu, ChevronLeft, ChevronRight.
- [x] 42행. h1 에 Typography h3 과 같은 text-sm font-semibold 를 손으로 적었다. 안쪽 span 이 leading-normal 을 따로 가져 줄 간격 차이는 화면에 드러나지 않는다. 우선순위는 낮다.
    - 바꿀 것: Typography variant='h3' asChild 로 h1 을 감싸고 tabular-nums 와 배치 class 만 남긴다. aria-live 는 h1 에 그대로 둔다.

## `apps/calendar/features/calendar/calendar-mini-month.tsx`

- [x] 3행. hugeicons 의 ArrowLeft01Icon, ArrowRight01Icon 을 쓴다(30, 38행).
    - 바꿀 것: lucide-react 의 ChevronLeft, ChevronRight.
- [x] 42행. Sharpening Calendar 가 있는데 월 격자를 직접 그린다(42-68행). 제약: Calendar 는 월 이동을 밖으로 알리는 prop 이 없고 요일과 라벨이 한국어 고정이며 오늘 표시가 없다(calendar.d.ts, calendar.js). docs/memory/sharpening-components.md 에도 문구 고정이 한계로 적혀 있다.
    - 바꿀 것: 제약으로 직접 만든 것을 유지하고 src/features/calendar 에 둔다. 공용으로 만들려면 격자를 새로 짜지 말고 apps/trip/shared/ui/calendar.tsx(react-day-picker 래퍼)를 Sharpening 토큰으로 정리해 src/shared/ui 로 올린 뒤 month, onMonthChange, showOutsideDays, fixedWeeks, hideNavigation 으로 쓴다.

## `apps/calendar/features/calendar/calendar-sidebar.tsx`

- [x] 3행. hugeicons Add01Icon 을 쓴다(109행).
    - 바꿀 것: lucide-react 의 Plus.
- [x] 107행. h2 에 Typography micro 와 같은 class 를 손으로 적었다.
    - 바꿀 것: Typography variant='micro' asChild 로 h2 를 감싼 calendar 구역 제목. calendar-export.tsx:24 와 함께 쓴다.
- [x] 133행. 그룹 이름 Input 에 보이는 라벨과 오류 자리가 없고(aria-label 만 있음), 이름이 비면 아무 안내 없이 멈춘다(72행). 또 calendar 의 globals.css 가 @gumyo/mobile-input 을 가져오지 않아 iPhone 에서 누르면 화면이 확대된다(sharpening-components.md 의 알려진 문제).
    - 바꿀 것: Field, FieldLabel(htmlFor, data-invalid), Input(id, aria-invalid, aria-describedby), FieldError(id) 로 묶고, 빈 이름으로 저장하면 locale 에 새로 넣을 그룹 이름 오류 문구를 보인다. 141행 ColorPicker 도 Field 로 감싸 라벨을 보인다. 합친 앱의 공용 CSS 에서 @gumyo/mobile-input/mobile-input.css 를 가져온다.

## `apps/calendar/package.json`

- [x] 19행. 맡은 목록에 CSS 파일이 없어 CSS 규칙에서 바꿀 것은 없다. 남은 차이는 아이콘이다. calendar 만 @hugeicons/core-free-icons 를 쓰고(11개 파일) Sharpening 과 다른 앱은 lucide-react 를 쓴다. docs/memory/sharpening-redesign/component-mapping.md:512 에도 두 아이콘의 선 굵기(2 와 1.5)가 섞인다고 적혀 있다. 다만 hugeicons 유지는 이전 결정(A-6)이라 바꾸려면 사용자 확인이 필요하다.
    - 바꿀 것: lucide-react 의 같은 뜻 아이콘으로 교체하고 의존성 삭제
- [x] 20행. @hugeicons/react 는 위 아이콘을 그리는 래퍼로만 쓰인다. 아이콘을 바꾸면 필요 없다.
    - 바꿀 것: 의존성을 삭제하고 HugeiconsIcon 을 lucide-react 컴포넌트로 교체. 크기는 지금처럼 size-* 클래스로 준다

## `apps/calendar/shared/constant/color.ts`

- [x] 15행. 그룹 색이 없거나 허용 목록에 없을 때 쓰는 기본색이 토큰이 아닌 bg-slate-400 이다. 사용자가 고른 색 데이터가 아니라 화면이 정하는 색이다.
    - 바꿀 것: bg-muted-foreground. 1-11행의 9개 색은 그대로 둔다.

## `apps/calendar/shared/lib/utils.ts`

- [x] 5행. Sharpening 이 같은 구현의 cn 을 내보내는데 앱이 다시 정의했다.
    - 바꿀 것: @sharpening/core/lib/cn 의 cn 을 가져온다. 같은 파일의 createPointerVirtualRef 와 resolveGroupColor 는 calendar 전용으로 남긴다.

## `apps/calendar/shared/ui/popover-anchor.tsx`

- [x] 6행. Radix Popover.Anchor 를 직접 감쌌다. 제약: Sharpening popover 는 Popover, PopoverTrigger, PopoverContent 만 내보낸다(popover.d.ts).
    - 바꿀 것: 제약으로 유지한다. 지금은 calendar 만 쓰므로 src/shared/ui 가 아니라 shared 레이어의 calendar 폴더로 옮긴다. 두 번째 사이트가 쓰거나 Sharpening 이 PopoverAnchor 를 내보내면 그때 올리거나 지운다.

## `apps/calendar/widgets/about/about-widget.tsx`

- [x] 17행. home-widget.tsx:21 과 같은 브랜드 Link 를 같은 class 로 다시 적었다.
    - 바꿀 것: home-widget 과 함께 쓰는 머리글에서 Button variant='ghost' size='bar' asChild 로 그린다. 현재 페이지는 props 로 받아 aria-current 를 준다.
- [x] 41행. p 에 글자 크기와 색을 손으로 적었다. 57행도 같다.
    - 바꿀 것: Typography variant='doc' className='max-w-lg text-muted-foreground'. 57행은 className='text-muted-foreground'.
- [x] 49행. 격자 칸의 h2 와 p(50행)에 Typography h3, body 와 같은 class 를 손으로 적었다. home-widget.tsx:60-61 과 같은 칸이다.
    - 바꿀 것: 제목은 Typography variant='h3' asChild 로 h2, 설명은 Typography variant='body' className='text-muted-foreground' 로 그리는 공용 특징 격자. calendar 의 홈·소개와 storage 의 landing 이 함께 쓰므로 src/features 바로 아래에 두고, 아이콘과 제목 태그(h2, h3)는 props 로 받는다.
- [x] 56행. h2 에 Typography h1 과 같은 text-lg font-semibold tracking-tight 를 손으로 적었다.
    - 바꿀 것: Typography variant='h1' asChild 로 h2 를 감싼다.

## `apps/calendar/widgets/calendar/calendar-widget.tsx`

- [x] 3행. hugeicons Cancel01Icon 을 쓴다(148행).
    - 바꿀 것: lucide-react 의 X. 146-150행의 닫기 셀은 apps/storage/shared/ui/close-bar-button.tsx 와 합쳐 src/shared/ui 에 둔다.
- [x] 132행. Sharpening Sidebar 가 있는데 데스크톱 사이드바와 모바일 Sheet(138-154행)를 따로 조립했다. 제약: Sidebar 는 내용을 nav aria-label='주 메뉴' 로 감싸고 바닥 칸 높이가 고정이라, 미니 달력과 그룹 필터가 든 이 사이드바와 맞지 않는다(component-mapping.md:269).
    - 바꿀 것: 제약으로 유지한다. 데스크톱 aside(w-rail)와 모바일 Sheet 를 함께 그리는 공용 껍데기를 calendar 와 storage 가 쓴다. 이름, 닫기 문구, 내용은 props 로 받는다. trip 은 접히는 내비 레일이라 넣지 않는다.

## `apps/calendar/widgets/home/home-widget.tsx`

- [x] 21행. 브랜드 Link 가 바 셀의 정렬과 포커스 class(outline-none focus-visible:ring-1 ring-inset ring-ring)를 손으로 적었다. Button size='bar' 의 포커스 규칙과 같고, 바로 옆 메뉴(27, 30행)는 이미 Button bar-sm asChild 다.
    - 바꿀 것: Button variant='ghost' size='bar' asChild 로 Link 를 감싸고 text-sm font-semibold tracking-tight 만 더한다. about-widget.tsx 와 머리글이 거의 같으므로 calendar 소개 페이지용 머리글 하나로 합친다.
- [x] 44행. p 에 글자 크기와 색을 손으로 적었다.
    - 바꿀 것: Typography variant='doc' className='max-w-md text-muted-foreground'.
- [x] 60행. 특징 칸의 h2 와 p(61행)에 Typography h3, body 와 같은 class 를 손으로 적었다.
    - 바꿀 것: about-widget.tsx:46-53, storage feature-section.tsx 와 함께 쓰는 공용 특징 격자. 제목은 Typography h3 asChild, 설명은 Typography body 에 text-muted-foreground 를 더한다.

## `apps/calendar/widgets/login/login-widget.tsx`

- [x] 17행. section 에 테두리와 머리 줄을 붙여 카드를 직접 만들었다(17-23행).
    - 바꿀 것: Card role='region' aria-labelledby={headingId} 안에 CardHeader 와 CardContent 를 둔다. h1 은 CardHeader 안에서 Typography variant='h3' asChild 로 그린다. apps/storage/features/auth/login-form.tsx:19-36 과 합쳐 src/features 아래 공용 로그인 카드로 만들고 제목, 설명, 버튼 문구, 콜백을 props 로 받는다.
- [x] 24행. p 에 Typography muted 와 같은 class 를 손으로 적었다.
    - 바꿀 것: Typography variant='muted'.
- [x] 26행. GitHub 로고를 inline svg 로 넣었다. 제약: 설치된 lucide-react 에는 GitHub 아이콘이 없다.
    - 바꿀 것: apps/blog/entities/github-icon.ts 의 GithubIcon 을 src/shared/ui 로 옮겨 blog, calendar, storage 가 함께 쓴다.
- [x] 32행. Google 로고를 inline svg 로 넣고 색 4개를 직접 적었다(34, 38, 42, 46행). 제약: lucide-react 에 Google 아이콘이 없고, 이 색은 상표색 예외로 정해 두었다(component-mapping.md:254).
    - 바꿀 것: 색을 유지한 GoogleIcon 컴포넌트로 빼서 src/shared/ui 에 두고 storage login-form.tsx:32 의 GoogleLogoIcon(phosphor)도 이것으로 바꾼다.
