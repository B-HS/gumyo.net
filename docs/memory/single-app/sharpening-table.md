# Sharpening 대조표

`src/shared/ui`, `src/features`, `src/widgets` 의 공통 화면 조각마다 가장 가까운 Sharpening 컴포넌트, 안에서 쓰는 것, 직접 만든 이유를 적는다. 기준은 `@sharpening/core` 와 `@sharpening/css` 1.2.1 이다. 함정과 문구를 넘기는 방법은 [Sharpening 문서](../sharpening-components.md), 모양과 값은 [화면 기준](./ui-spec.md)에 있다.

- 새 조각을 만들면 그 묶음의 표에 한 줄을 더한다. 이유를 적을 수 없으면 Sharpening 의 것을 쓴다.
- 화면을 그리지 않는 파일(`*.constant.ts`, 타입, 계산 함수)은 적지 않는다.
- 버전을 올리면 "직접 만든 이유" 가 아직 맞는지 보고, 속성이 생겼으면 그 줄의 조각을 줄이거나 지운다. 1.1.0 에 생겼지만 아직 쓰지 않는 것은 `SidebarNavItem` 의 `trailing` 이다.

## 막대의 칸과 머리말

| 파일 | 가장 가까운 Sharpening | 안에서 쓰는 것 | 직접 만든 이유와 못 쓰는 속성 |
| --- | --- | --- | --- |
| `src/shared/ui/bar-button.tsx` | `Button` `bar-sm` | `Button`, `Spinner` | `Button` 에 직접 준 1px 선은 `disabled:opacity-40` 과 함께 흐려진다. 선을 가진 바깥 칸으로 감싼다. 최소 80px, 640px 미만의 40px 그림 칸, 처리 중, 지금 화면(반전), 고른 값의 모양도 `Button` 에 없다 |
| `src/shared/ui/bar-icon-button.tsx` | `Button` `bar-icon` | `Button`, `Tooltip`, `Spinner`, `ShortcutKbd` | 이름, 단축키, 막힌 이유를 보이는 툴팁을 함께 묶는다. `Toggle` 은 `Tooltip` 의 `data-state` 가 켜진 상태를 덮어 쓰지 못한다. 메뉴와 작은 창에서 초점이 돌아올 때와 대화상자를 포인터로 닫았을 때 `Tooltip` 이 다시 뜨는 것도 여기서 막는다 |
| `src/shared/ui/close-bar-button.tsx` | `SheetContent` 와 `DialogContent` 의 기본 닫기 버튼 | `Button` | 기본 닫기는 24px 이고 모서리에 떠 있다. 40px 머리 줄을 채우는 칸이 없다 |
| `src/shared/ui/bar-strip.tsx` | `VirtualScroll` `orientation='horizontal'` | 없음 | `VirtualScroll` 은 올리면 스크롤 막대가 뜨고 숨기는 속성이 없다. 켜진 칸과 키보드로 간 칸을 보이게 옮기는 기능도 없다. 머리말과 거르기 막대의 스크롤 영역도 이것을 쓴다 |
| `src/shared/ui/bar-link.tsx` | `TabsTrigger`, `ToggleGroupItem` | `Button` `asChild` | 둘 다 버튼이다. 주소로 고르는 칸은 링크여야 한다 |
| `src/shared/ui/bar-link-group.tsx` | `TabsList`, `ToggleGroup`, `LinkGroup` | `BarLink`, `BarStrip` | `LinkGroup` 은 켜진 항목과 개수를 받지 않고 링크가 `a` 로 고정돼 있다 |
| `src/shared/ui/brand-link.tsx` | `Sidebar` 의 `brand` | 없음 | 사이트 이름 링크 컴포넌트가 없다. `brand` 는 자리만 준다 |
| `src/shared/ui/site-header.tsx` | 없음 | `BarStrip` | 화면 머리말 컴포넌트가 없다. 순수 CSS `.sp-page-header` 는 안쪽 여백과 간격이 있고 바탕이 bg-background 다 |
| `src/shared/ui/site-main.tsx` | 없음 | 없음 | 본문 틀 컴포넌트가 없다. 끝의 1px 을 잘라 바닥글의 위 선과 겹치지 않게 하고, 하단 바로 끝나는 화면은 자르지 않는다 |
| `src/shared/ui/theme-button.tsx` | 없음 | `BarIconButton` | 테마 전환 컴포넌트가 없다 |
| `src/shared/ui/locale-dropdown.tsx` | `DropdownMenu` | `DropdownMenu`, `BarIconButton`, `RadioMenuGroup` | 언어 메뉴 컴포넌트가 없다 |
| `src/shared/ui/radio-menu-group.tsx` | `DropdownMenuRadioGroup` | `DropdownMenuRadioGroup`, `DropdownMenuRadioItem` | 값이 문자열로 돌아오고 고른 값을 다시 눌러도 알린다. 값의 타입을 좁히고 같은 값을 거른다 |
| `src/shared/ui/{dropdown,context}-menu-sub.tsx` | 없음 | radix-ui | 1.2.0 에도 하위 메뉴가 없다 |
| `src/shared/ui/resizable-handle.tsx` | 없음 | `react-resizable-panels` | 두 칸의 크기를 바꾸는 선이 없다 |
| `src/shared/ui/shortcut-kbd.tsx` | `Kbd` | `Kbd` | 기기에 따라 글쇠 표기를 고르는 기능이 없다 |
| `src/shared/ui/github-icon.ts` | 없음 | 없음 | 그림을 싣지 않는다. `lucide-react` 에도 없다 |
| `src/shared/ui/link-pending.tsx` | 없음 | 없음 | Next 의 이동 상태를 읽는 표시다 |
| `src/shared/ui/page-scroll-tools.tsx` | `VirtualScroll`, `GoToTop` | `VirtualScroll` `mode='window'`, `GoToTop` | 창 모드의 `VirtualScroll` 은 `className` 을 쓰지 않아 인쇄에서 숨기려면 감싸야 한다 |
| `src/shared/ui/scrollbar.client.tsx` | `VirtualScroll` | `VirtualScroll` | `VirtualScroll` 은 터치로 막대를 끌면 끊기고, 끄는 동안 목록이 늘면 튀고, 막대의 빈 자리가 그 아래의 버튼을 가린다 |
| `src/shared/ui/scroll-frame.client.tsx` | `VirtualScroll` | `VirtualScroll`(`Scrollbar`) | `VirtualScroll` 은 스크롤되는 요소의 `ref`, 이벤트, `role` 을 받지 않는다 |
| `src/shared/ui/typing-menu.tsx` | `Combobox`, `DropdownMenu` | `Popover`, `ScrollFrame`, `SuggestionList` | 초점이 글에 남은 채 커서 자리에서 고른다. 메모와 블로그의 편집기가 키를 넘긴다 |
| `src/shared/ui/suggestion-list.tsx` | `Combobox` 의 목록 | 없음 | 초점을 받지 않는 목록이 필요하다 |
| `src/shared/ui/editor-toolbar.tsx` | `Editor` 의 도구 줄 | radix-ui `Toolbar` | 화살표 키로 옮기는 도구 줄이 없다. `Editor` 의 도구 줄은 따로 내보내지 않는다 |
| `src/shared/ui/editor-toolbar-button.tsx` | 없음 | radix-ui `Toolbar.Button`, `BarIconButton` | 위와 같다 |
| `src/shared/providers/site-providers.client.tsx` | `Toaster`, `TooltipProvider`, `LocaleProvider` | 셋 모두 | 묶기만 한다. `toastOptions` 를 넘기면 Sharpening 의 모양이 사라져 넘기지 않는다 |
| `src/shared/ui/site-document.tsx` | 없음 | 없음 | `html` 과 `body` 를 그리는 틀이다. 언어, 팔레트, 고정 테마를 속성으로 받는다 |

## 화면과 구역의 막대

| 파일 | 가장 가까운 Sharpening | 안에서 쓰는 것 | 직접 만든 이유와 못 쓰는 속성 |
| --- | --- | --- | --- |
| `src/shared/ui/page-bar.tsx` | 없음 | `Typography` | 첫 칸, 제목, 끝 칸을 한 줄에 두는 40px 제목 막대가 없다 |
| `src/shared/ui/page-bar-back.tsx` | `Button` `bar-sm`, `bar-icon` | `Button`, `BarIconButton` | 앞 기록이 그 목록이면 뒤로 가는 동작을 더한다 |
| `src/shared/ui/page-bar-trail.tsx` | `Breadcrumb` | `Breadcrumb` | 한 줄로 두고 항목마다 말줄임한다. 이름을 사이트의 언어로 받는다 |
| `src/shared/ui/section-bar.tsx` | `CardHeader` | `Typography`, `CountText` | `CardHeader` 는 여백으로 높이가 정해져 36px 막대와 막대를 채우는 끝 칸을 만들 수 없다 |
| `src/shared/ui/section.tsx` | `Card` | `SectionBar` | 제목과 구역을 `aria-labelledby` 로 잇고 `lang` 을 본문에만 건다 |
| `src/shared/ui/section-more-link.tsx` | `Button` | `Button`(`bar-sm`) | 구역 끝 칸과 36px 맺음 줄의 두 모양을 고정한다 |
| `src/shared/ui/bottom-bar.tsx` | 없음 | 없음 | 화면 아래 40px 막대와 구역 안 36px 막대에 맞는 컴포넌트가 없다 |
| `src/shared/ui/save-bar.tsx` | `Marker` | `Marker`, `BottomBar`, `BarButton`, `ConfirmDialog`, `ShortcutKbd` | 저장 상태와 두 버튼을 묶은 막대가 없다. `role='status'` 는 바뀌는 문구를 읽도록 늘 있는 바깥 칸에 둔다 |
| `src/shared/ui/filter-bar.tsx` | `ArticleFilter` | `BarStrip` | `ArticleFilter` 는 카테고리와 태그가 정해진 글 목록 전용이라 칸을 바꿀 수 없다 |
| `src/shared/ui/bar-search-input.tsx` | `InputGroup` | `Input` | `InputGroup` 은 네 변 테두리가 있다. 막대를 채우는 검색 칸의 돋보기, 여백, 초점을 한 곳에 둔다 |
| `src/shared/ui/search-form.tsx` | `InputGroup` | `BarSearchInput`, `Button`(`bar-sm`) | `InputGroup` 은 네 변 테두리가 있어 막대를 채우는 칸이 되지 않는다. JavaScript 가 없을 때의 GET 제출과 다른 조건 유지를 더한다 |
| `src/shared/ui/condition-bar.tsx` | `ArticleFilter` | `Badge`, `Button`, `Typography` | `ArticleFilter` 의 조건 줄은 따로 쓸 수 없고 링크로 뺄 수 없다 |
| `src/shared/ui/page-nav.tsx` | `Paginator` | `Pagination`, `PaginationContent`, `PaginationItem`, `PaginationEllipsis`, `BottomBar`, `RatioText` | `Paginator` 는 링크 컴포넌트를 받지 않고, 갈 수 없는 쪽도 링크로 남고, 칸의 폭에 따라 번호를 숨기지 못한다 |
| `src/shared/ui/page-nav-link.tsx` | `PaginationLink` | `PaginationItem`, `PaginationLink`, `LinkPending` | 링크와 버튼을 함께 받는다. flush 링크는 초점에서 시작 쪽 테두리 색과 바깥 표시가 겹쳐 안쪽 1px 한 줄로 바꾼다 |
| `src/shared/ui/page-nav-item.client.tsx` | `PaginationItem` | `PaginationItem` | 링크가 없어질 때 초점을 옆 칸으로 넘긴다 |
| `src/shared/ui/infinite-list-end.tsx` | `LogFeed` | `Spinner`, `BarButton`, `ActionAlert`, `RetryButton` | `LogFeed` 의 더 보기는 목록과 묶여 있어 따로 쓸 수 없다 |

## 목록의 행과 사람

| 파일 | 가장 가까운 Sharpening | 안에서 쓰는 것 | 직접 만든 이유와 못 쓰는 속성 |
| --- | --- | --- | --- |
| `src/shared/ui/line-clip-frame.tsx` | `sp-grid-hairline` | 없음 | `sp-grid-hairline` 은 바탕색으로 선을 그려 칸이 모자라면 바탕이 보인다 |
| `src/shared/ui/line-grid.tsx` | `sp-grid-hairline` | `LineClipFrame` | 칸이 저마다 선을 갖는 카드 격자가 없다 |
| `src/shared/ui/row-list.tsx` | 없음 | `LineClipFrame` | 마지막 선을 자르고 맺음선 하나를 그리는 목록 틀이 없다 |
| `src/shared/ui/list-row.tsx` | `Item` | 없음 | `Item` 은 제목과 설명이 문자열뿐이고 링크를 넣지 못하며 `py-2` 로 높이가 정해진다 |
| `src/shared/ui/ledger-row.tsx` | `PostCard` | `Timestamp` | `PostCard` 는 카드다. 링크 컴포넌트, 표처럼 나눈 칸, 끝 버튼을 받지 않는다 |
| `src/shared/ui/user-row.tsx` | `Item`, `UserCard` | `UserAvatar` | `Item` 은 문자열만 받고 `UserCard` 는 테두리와 여백이 고정된 카드다 |
| `src/shared/ui/row-table.tsx` | `Table` | `Table` | 기본 `py-2` 로는 내용에 따라 행 높이가 갈린다. 높이와 첫 칸, 끝 칸의 여백만 정한다 |
| `src/shared/ui/list-skeleton.tsx` | `Skeleton` | `Skeleton`, `LoadingRegion`, `LineClipFrame` | `Skeleton` 은 막대 하나다. 실제 행과 같은 높이와 칸을 정한다 |
| `src/shared/ui/user-avatar.tsx` | `Avatar` | `Avatar`, `AvatarImage`, `AvatarFallback` | `Avatar` 는 머리글자를 계산하지 않는다. 네 가지 크기와 24px 의 글자 크기를 정한다 |
| `src/shared/ui/user-identity.tsx` | `UserCard` | `UserAvatar` | `UserCard` 는 테두리와 여백이 고정된 카드라 줄 안에 넣지 못한다 |
| `src/shared/ui/author-chip.tsx` | 없음 | `UserAvatar` | 아바타, 이름, 시각을 한 줄에 놓는 컴포넌트가 없다 |

## 글자와 값

| 파일 | 가장 가까운 Sharpening | 안에서 쓰는 것 | 직접 만든 이유와 못 쓰는 속성 |
| --- | --- | --- | --- |
| `src/shared/ui/count-text.tsx` | 없음 | 없음 | 숫자만 고정폭으로 쓰고 0 을 흐리게 하는 컴포넌트가 없다 |
| `src/shared/ui/ratio-text.tsx` | 없음 | 없음 | 앞의 수만 진한 `3 / 12` 표기가 없다 |
| `src/shared/ui/percent-text.tsx` | 없음 | 없음 | 0% 를 흐리게 하는 백분율 표기가 없다 |
| `src/shared/ui/icon-count.tsx` | 없음 | 없음 | 그림, 읽는 이름, 수를 묶은 컴포넌트가 없다 |
| `src/shared/ui/character-count.tsx` | 없음 | 없음 | 한도를 넘으면 빨개지는 글자 수가 따로 없다. `LogFeed` 와 `Editor` 안에만 있다 |
| `src/shared/ui/timestamp.tsx` | 없음 | 없음 | 한국 시각으로 그리는 `time` 이 없다 |
| `src/shared/ui/labeled-progress.tsx` | `Progress` | `Progress` | `Progress` 는 막대만 그린다. 이름과 백분율을 옆이나 위에 붙이고, 색은 `[data-slot=progress-indicator]` 로 바꾼다 |
| `src/features/quota-bar/quota-bar.tsx` | `Progress` | `LabeledProgress` | 쓴 용량과 한도의 글자, 80% 와 95% 에서 바뀌는 색을 정한다 |
| `src/shared/ui/fact-list.tsx` | `LogInfoList` | `Typography` eyebrow | `LogInfoList` 는 `ul` 이고 값이 문자열뿐이며 늘 자른다. `time`, 스위치, 여러 줄, 두 열을 넣지 못한다 |
| `src/shared/ui/fact-tiles.tsx` | `UserCard` 의 `stats` | `typographyVariants` 의 metric, submetric | `UserCard` 의 수치 칸은 따로 내보내지 않는다 |
| `src/shared/ui/stack-bar.tsx` | `Progress` | 없음 | 한 막대를 여러 조각으로 나눌 수 없다. 이름에 조각마다의 수를 적는다 |
| `src/shared/ui/tag-badges.tsx` | `Badge` | `Badge`, `badgeVariants` | `Badge` 에는 `asChild` 가 없어 링크 태그는 `badgeVariants` 를 쓴다 |
| `src/shared/ui/color-swatch.tsx` | `Marker` | 없음 | `Marker` 는 색이 다섯 가지뿐이다 |
| `src/shared/ui/plain-text.tsx` | 없음 | 없음 | 줄바꿈과 빈칸을 그대로 보이는 문단이 없다 |
| `src/shared/ui/external-anchor.tsx` | `LinkGroup` | 없음 | `LinkGroup` 은 막대의 링크 묶음이다. 문장 안의 새 탭 링크와 읽는 안내가 없다 |
| `src/shared/ui/json-ld-script.tsx` | 없음 | 없음 | 화면이 없는 태그다 |
| `src/shared/ui/prose.tsx` | `.sp-prose` | `.sp-prose` | React 컴포넌트가 없고 CSS 클래스만 있다 |
| `src/shared/styles/prose.css` | `.sp-prose` | `.sp-prose` | 글자 크기, 문단 간격, 문장 안 코드만 정한다. 제목 단계, 목록, 인용, 링크, 코드, 그림, 표, 영상 규칙을 더하고 문장 안 코드의 `0.875em` 을 12px 로 덮는다 |

## 입력과 고르기

| 파일 | 가장 가까운 Sharpening | 안에서 쓰는 것 | 직접 만든 이유와 못 쓰는 속성 |
| --- | --- | --- | --- |
| `src/shared/ui/form-field.tsx` | `Field` | `Field`, `FieldLabel`, `FieldDescription`, `FieldError` | 이름표, 끝 글자, 도움말, 오류의 순서와 id 를 한곳에서 정한다. `FieldLabel` 은 줄 높이가 글자 크기와 같아 두 줄이 되면 붙는다. 한 줄 자리는 그대로 두고 줄 높이만 16px 로 바꾼다 |
| `src/shared/ui/settings-row.tsx` | `Field` | `FieldLabel`, `FieldError` | `Field` 는 세로로만 쌓는다. 이름표, 입력, 설명, 동작을 한 줄에 놓는 행이 없다. 동작 칸의 폭 80px 와 버튼 사이의 선은 행이 맡으므로 부르는 쪽은 `BarButton` 을 클래스 없이 넘긴다. `Button` 을 바로 넘기면 막혔을 때 둘째 버튼의 선도 흐려진다 |
| `src/shared/ui/password-input.tsx` | `InputGroup` | `InputGroup`, `InputGroupAddon`, `Input`, `Button`(`bar-icon`) | 보기 버튼과 상태가 없다. 보기 버튼에 초점이 있으면 묶음의 초점 테두리를 꺼서 한 줄만 남긴다 |
| `src/shared/ui/switch-field.tsx` | `Switch` | `Switch`, `FieldLabel`, `FieldDescription` | `Switch` 에는 이름표와 설명 자리가 없다 |
| `src/shared/ui/checkbox-field.tsx` | `Checkbox` | `Checkbox`, `Label`, `FieldDescription`, `FieldError` | `Checkbox` 에는 이름표 자리와 `aria-invalid` 의 모양이 없다. 오류 테두리와 그때의 초점 색을 클래스로 더한다 |
| `src/shared/ui/labeled-slider.tsx` | `Slider` | `Slider`, `Field`, `FieldLabel` | 이름과 값을 보이는 자리가 없다. Radix 가 `touch-action: none` 을 style 로 주어 클래스로는 바뀌지 않으므로 `style` 로 `pan-y` 를 준다. 채움은 `[data-slot=slider-range]` 로 숨긴다. 손잡이에 이름은 넘어가지만 `aria-valuetext` 는 넘길 수 없다 |
| `src/shared/ui/option-select.tsx` | `NativeSelect` | `NativeSelect` | 값의 타입, 고르기 전 상태, 막대 모양이 없다. `className` 이 바깥 칸에만 붙어 안쪽은 `[&>select]` 로 바꾼다. 바깥 칸에 `data-slot` 을 줄 수 없어 `option-select` 는 `select` 에 있다 |
| `src/shared/ui/swatch-select.tsx` | `Select` | `Select`, `SelectTrigger`, `SelectValue`, `SelectContent`, `SelectItem`, `ColorSwatch` | 항목에 견본과 말줄임을 넣는다. `SelectContent` 에 최대 폭이 없고 항목의 글자 칸이 줄어들지 않아 클래스로 더한다. 목록에 없는 값을 주면 안내 문구도 없이 비므로 빈 값으로 바꿔 넘기고, 폼을 초기화할 때 오는 빈 값은 무시한다 |
| `src/shared/ui/segmented-control.tsx` | `ToggleGroup` | `ToggleGroup`, `ToggleGroupItem` | 고른 칸을 다시 누르면 빈 값이 온다. 폭 채우기, 여러 줄 격자, 말줄임이 없다. 묶음이 `overflow-hidden` 이라 막대 안에서 줄어들며 뒤쪽 항목이 잘린다. `flush` 이고 `isFullWidth` 가 아니면 `shrink-0` 을 준다 |
| `src/shared/ui/swatch-radio-item.tsx` | `RadioGroupItem` | `RadioGroupItem` | 색 고르기 컴포넌트가 없다. 가운데 점을 숨기고 바깥 1px 링으로 고른 것을 보인다 |
| `src/shared/ui/color-picker.tsx` | `RadioGroup` | `RadioGroup`, `SwatchRadioItem` | 색 고르기 컴포넌트가 없다 |
| `src/shared/ui/hex-color-input.tsx` | `Input` | `Input` | hex 글자와 색 고르기를 묶은 입력이 없다. 확정한 때만 값을 알린다 |
| `src/shared/ui/date-input.tsx` | `DatePicker` | `DatePicker`, `Button`(`icon-sm`) | `Date` 대신 `YYYY-MM-DD` 를 주고받고 비우기 버튼을 둔다. 768px 미만에서는 16px 날짜가 135px 칸에 들어가도록 끝 여백을 4px 로 줄인다. `2026.12.25` 표기, 직접 입력, 오늘 표시는 `DatePicker` 에서 기본으로 꺼져 있어 여기서 켠다 |
| `src/shared/ui/time-select.tsx` | `NativeSelect` | `OptionSelect` | 시각을 고르는 컴포넌트가 없다 |
| `src/shared/ui/file-picker-input.tsx` | 없음 | 없음 | 파일을 고르는 컴포넌트가 없다. `Input` 은 보이는 입력이라 숨긴 입력에 맞지 않는다 |
| `src/shared/styles/mobile-input.css` | 없음 | 없음 | 768px 미만에서 입력 글자를 16px 로 키우는 규칙이 없다 |

## 알림, 확인, 빈 화면

| 파일 | 가장 가까운 Sharpening | 안에서 쓰는 것 | 직접 만든 이유와 못 쓰는 속성 |
| --- | --- | --- | --- |
| `src/shared/ui/busy-button.tsx` | `Button` | `Button`, `Spinner` | `Button` 에 처리 중 상태와 `aria-disabled` 모양이 없다. `disabled` 는 초점을 잃는다. 그림과 글자를 함께 그리므로 `asChild` 는 받지 않는다 |
| `src/shared/ui/retry-button.tsx` | `Button` | `BusyButton` | 돌려받은 Promise 가 끝날 때까지 잠그는 버튼이 없다 |
| `src/shared/ui/collapsible-bar.tsx` | `Collapsible` | `CollapsibleTrigger` | `CollapsibleTrigger` 에 모양이 없다. 접는 구역의 36px 머리글과 끝의 화살표를 한 곳에 둔다 |
| `src/shared/ui/copy-button.tsx` | `CodeBlock` 의 복사 버튼 | `Button` | `CodeBlock` 의 복사 버튼은 코드 블록 안에서만 쓰고 따로 내보내지 않는다 |
| `src/shared/ui/confirm-dialog.tsx` | `AlertDialog` | `AlertDialog`, `BusyButton` | 끝날 때까지 기다리는 규칙을 한 곳에 둔다. `AlertDialogAction` 은 누르는 즉시 닫히고 늘 위험 모양이라 쓰지 않는다 |
| `src/shared/ui/unsaved-changes-guard.tsx` | 없음 | `ConfirmDialog` | 링크 이동을 가로채는 컴포넌트가 없다 |
| `src/shared/ui/action-context-menu.tsx` | 없음 | `ContextMenu` | 항목의 목록을 받아 오른쪽 단추 메뉴를 그린다. 항목의 모양은 `action-menu.tsx` 와 같다 |
| `src/shared/ui/action-menu.tsx` | `DropdownMenu` | `DropdownMenu` | 항목 목록에서 링크, 위험 항목, 구분선을 같은 규칙으로 그린다. 메뉴에서 연 창이 닫힐 때 초점이 여는 버튼으로 돌아오게 한다 |
| `src/shared/ui/action-alert.tsx` | `Alert` | `Alert`, `AlertDescription` | `Alert` 에 버튼 자리가 없다. `AlertTitle` 은 `h5` 라 제목 단계를 건너뛰고 줄 높이가 글자 크기와 같아 두 줄이 붙는다 |
| `src/shared/ui/conflict-notice.tsx` | `Alert` | `ActionAlert`, `BusyButton` | 폼 위에서 다른 곳의 저장과 부딪힌 것을 알리고 다시 불러오기와 덮어쓰기를 준다. 초점을 받을 수 있어야 한다. 관리 화면의 이력서, 링크, 사이트 설정이 쓴다 |
| `src/shared/ui/home-button.tsx` | `Button` | `Button` | 못 찾은 화면과 불러오지 못한 화면에서 홈으로 가는 단추의 모양을 한 곳에 둔다 |
| `src/shared/ui/load-error.tsx` | `Alert` | `ActionAlert`, `RetryButton` | 조회 실패의 두 모양(구역, 화면 전체)을 한 곳에 둔다 |
| `src/shared/ui/page-notice.tsx` | `Empty` | `Typography` | `Empty` 의 제목은 `p` 라 화면 제목으로 쓸 수 없다 |
| `src/shared/ui/not-found-notice.tsx` | `Empty` | `PageNotice` | 404 의 그림과 `ERROR 404` 표식을 고정한다 |
| `src/shared/ui/empty-state.tsx` | `Empty` | `Empty` | 세 크기와 그림을 그리는 조건을 한 곳에 둔다 |
| `src/shared/ui/loading-region.tsx` | `Skeleton` | 없음 | 뼈대 묶음의 이름과 `aria-busy` 를 맡는 컴포넌트가 없다 |
| `src/shared/ui/refresh-region.tsx` | 없음 | 없음 | 이전 결과를 흐리게 남기는 컴포넌트가 없다 |
| `src/shared/ui/overlay-bar.tsx` | `SheetHeader` | 없음 | `SheetHeader` 는 여백으로 높이가 정해지고 끝 칸이 없다. 시트가 아닌 옆 패널에서도 쓴다 |
| `src/shared/ui/bar-sheet.tsx` | `Sheet` | `Sheet`, `SheetContent`, `SheetTitle`, `SheetDescription`, `SheetClose`, `OverlayBar`, `CloseBarButton` | 기본 닫기 버튼은 24px 라 40px 머리 줄에 맞지 않는다. `hasCloseButton={false}` 로 끈다 |
| `src/shared/ui/file-drop-overlay.tsx` | `Empty` 의 `hasReticle` | `EmptyState` | 부모를 덮고 포인터를 통과시키는 자리만 더한다 |

## 대화상자와 첨부

| 파일 | 가장 가까운 Sharpening | 안에서 쓰는 것 | 직접 만든 이유와 못 쓰는 속성 |
| --- | --- | --- | --- |
| `src/shared/ui/submit-dialog.tsx` | `Dialog` | `Dialog`, `DialogContent`, `DialogHeader`, `DialogTitle`, `DialogDescription` | `Dialog` 에 요청이 끝날 때까지 닫기를 막고 성공할 때만 닫는 상태가 없다. 이름 입력과 폴더 고르기가 함께 쓴다 |
| `src/shared/ui/dialog-form.tsx` | `DialogFooter` | `DialogFooter`, `DialogClose`, `Button`, `BusyButton` | 취소와 제출이 있는 폼의 바닥 줄이 없다. 제출이 바깥 폼으로 퍼지지 않게 하고 글자를 조합하는 중의 Enter 를 막는다. 이름 입력, 폴더 고르기, CalDAV 프로필이 함께 쓴다 |
| `src/features/name-dialog/name-form.tsx` | `Field` | `FormField`, `Input` | 입력 상태를 창 안쪽에 두어 닫으면 사라지게 한다 |
| `src/features/name-dialog/name-dialog.tsx` | `Dialog` | `SubmitDialog`, `NameForm` | 이름 하나를 받는 창이 없다. 닫기 버튼의 이름은 `LocaleProvider` 의 `dialog.close` 를 쓴다 |
| `src/features/folder-picker/folder-picker-form.tsx` | `Command` | `DialogForm` | `Command` 는 검색 입력이 있어야 하고 단계 들여쓰기와 고른 상태가 없다. 폴더의 단계를 알리려고 `tree` 와 `aria-level`, `aria-activedescendant` 를 직접 준다 |
| `src/features/folder-picker/folder-picker-skeleton.tsx` | `Skeleton` | `LoadingRegion`, `Skeleton` | 28px 행의 뼈대가 없다. `ListSkeleton` 의 행은 36px 와 아래 선이라 폴더 행과 다르다 |
| `src/features/folder-picker/folder-picker.tsx` | `Dialog` | `SubmitDialog`, `FolderPickerForm` | 폴더를 고르는 창이 없다 |
| `src/features/option-combobox/option-combobox.tsx` | `Combobox` | `Popover`, `Button`, `Input`, `Badge`, `CountText` | `Combobox` 는 36px 막대의 칸 모양과 고른 수 배지, 고정폭 항목, 여러 개 고르기, 상한, 새로 만들기, 개수, 코드, 찾을 말(`keywords`), 맺음 줄, `id`, `ref`, `aria-invalid`, `aria-describedby` 를 받지 않는다. 한글 조합 중의 Enter 도 막지 않는다 |
| `src/features/option-combobox/option-list.tsx` | `Combobox` 의 목록 | `Input` | 여는 단추 없이 검색 칸과 목록만 필요한 곳(메모의 표의 칸)이 있다 |
| `src/features/option-combobox/option-row.tsx` | `Combobox` 의 항목 | 없음 | 항목만 따로 내보내지 않는다. 막힌 항목과 눌러도 검색칸에 남는 초점이 필요하다 |
| `src/features/image-tile/image-tile.tsx` | `MediaImage` | `MediaImage` | 그림을 누르는 버튼과 메뉴가 열린 표시가 없다. `srcSet` 과 `sizes` 는 `MediaImage` 가 `img` 로 넘기므로 그대로 쓴다. 실패한 자리의 안쪽 여백 12px 은 작은 타일에 커서 4px 로 줄인다 |
| `src/features/attachment-images/attachment-images.tsx` | `LogFeed` 의 첨부 그림 | `MediaImage`, `ImageLightbox` | `LogFeed` 의 첨부 그림은 따로 내보내지 않는다. 작은 그림의 격자, 원본 링크, 인쇄할 때의 이름과 주소를 더한다 |
| `src/features/issued-secret/issued-secret.tsx` | `Alert` | `CopyButton`, `Button` | `Alert` 는 전체를 읽어 비밀 값까지 읽힌다. 알리는 글과 값을 나눈다. `CodeBlock` 은 줄을 바꾸지 않는다 |

## 셸과 메뉴

| 파일 | 가장 가까운 Sharpening | 안에서 쓰는 것 | 직접 만든 이유와 못 쓰는 속성 |
| --- | --- | --- | --- |
| `src/features/app-shell/use-app-sidebar.tsx` | 없음 | 없음 | 셸의 상태를 읽는 hook 이다. `Sidebar` 는 접힘 상태를 밖에서 받기만 한다 |
| `src/features/app-shell/app-shell.tsx` | `Sidebar` | `BarSheet`, `VirtualScroll`, `BarIconButton` | `Sidebar` 는 자식을 모두 `nav` 로 감싸고, 메뉴를 사이드바와 시트에 두 번 그리고, 접힌 바닥의 높이가 40px 로 고정이고, 단축키가 `defaultPrevented` 를 보지 않는다. 색, 폭, 움직임 값은 `Sidebar` 와 같다 |
| `src/features/app-shell/app-sidebar-trigger.tsx` | `Button` `bar-icon` | `BarIconButton` | 셸의 상태와 이름을 잇는다. 툴팁은 끈다. 셸 밖에서는 그리지 않는다 |
| `src/features/app-shell/page-frame-bar.tsx` | 없음 | `PageBar` | 셸 안에서만 휴대폰에서 막대를 위에 붙인다. 공개 틀에는 붙는 머리말이 따로 있다 |
| `src/features/app-shell/page-frame.tsx` | 없음 | `VirtualScroll`, `PageFrameBar`, `PageBarBack` | 제목 막대, 도구 줄, 스크롤 본문, 하단 바를 묶는 화면 틀이 없다. 본문 끝의 1px 를 잘라 하단 바의 위 선과 겹치지 않게 한다 |
| `src/features/app-shell/not-found-frame.tsx` | 없음 | `PageFrame`, `NotFoundNotice` | 셸 안에서 없는 항목을 알리는 화면이다. 항목 이름과 갈 곳을 속성으로 받는다 |
| `src/features/app-shell/sidebar-nav.tsx` | `Sidebar` | `SidebarNavLink` | 이름 있는 `nav` 와 하위 메뉴의 켜짐 판정을 더한다 |
| `src/features/app-shell/sidebar-nav-link.tsx` | `SidebarNavItem` | `SidebarNavItem`, `SidebarTooltip` | 접힌 항목의 `title` 은 초점에서 보이지 않아 비우고 `SidebarTooltip` 을 쓴다. 오른쪽 값은 `trailing` 으로 넘긴다 |
| `src/features/app-shell/sidebar-tooltip.tsx` | `Tooltip` | `Tooltip` | 접혔을 때만 이름을 띄운다. 접고 펴도 줄이 같은 요소로 남는다 |
| `src/features/app-shell/sidebar-fold.tsx` | `Collapsible` | 없음 | 접힌 사이드바에 자리가 없는 줄을 폭과 같은 시간에 접고 초점에서 뺀다. 누르는 단추가 없다 |
| `src/features/app-shell/shell-sidebar-portal.tsx` | 없음 | 없음 | 화면의 패널을 사이드바의 메뉴 아래에 그린다. 휴대폰의 메뉴가 닫혀 있으면 그리지 않는다 |
| `src/features/app-shell/sidebar-footer.tsx` | `Sidebar` 의 `footer` | `ThemeButton`, `LocaleDropdown` | `footer` 는 자리만 준다. 접으면 40px 칸을 세로로 쌓는다 |
| `src/features/account-menu/account-menu.tsx` | `DropdownMenu` | `DropdownMenu`, `Button` `bar-sm`, `Spinner`, `UserAvatar` | 계정 메뉴 컴포넌트가 없다 |
| `src/features/account-menu/account-summary.tsx` | `DropdownMenuLabel` | `UserAvatar` | `DropdownMenuLabel` 은 이름과 이메일을 대문자로 바꾼다 |
| `src/features/site-header/site-nav.client.tsx` | `NavigationMenu` | `Button` `bar-sm`, `DropdownMenu` | `NavigationMenu` 는 창을 `body` 에 붙이지 않아 가로로 스크롤되는 머리말 안에서 잘린다 |
| `src/features/site-header/login-cell.tsx` | `Button` `bar-sm` | `BarButton`, `BarIconButton`, `Button`, `LoadingRegion` | 머리말, 펼친 사이드바, 접힌 사이드바의 모양과 세션을 확인하는 동안의 빈 칸을 묶는다. 일본어도 80px 에 들어가게 좌우 여백은 8px 다 |
| `src/features/site-footer/site-footer.tsx` | 없음 | `Button` `bar-sm`, `ExternalAnchor` | 바닥글 컴포넌트가 없다 |
| `src/features/site-footer/site-footer-link-section.tsx` | `LinkGroup` | `SectionBar`, `LineGrid`, `ExternalAnchor` | `LinkGroup` 은 링크가 `a` 로 고정돼 있고, 폭마다 열 수를 바꾸거나 주소를 보일 수 없다 |

## 로그인과 프로필

| 파일 | 가장 가까운 Sharpening | 안에서 쓰는 것 | 직접 만든 이유와 못 쓰는 속성 |
| --- | --- | --- | --- |
| `src/features/auth/login-layout.tsx` | `ResizableSplit` | `Typography`(`display`), `SectionBar`, `LoginFeatureList` | `ResizableSplit` 은 끌어서 나누는 칸이다. 머리말의 칸과 선이 이어지는 두 칸 화면이 없다. 최근 글과 통계처럼 사이트마다 다른 내용은 `aside` 와 `accountEnd` 로 받는다 |
| `src/features/auth/login-feature-list.tsx` | `Item` | `SectionBar`, `RowList` | `Item` 은 번호 자리가 없고 `py-2` 로 높이가 정해져 56px 두 줄 행을 맞출 수 없다 |
| `src/features/auth/social-sign-in-buttons.tsx` | `Button` | `BusyButton`, `GithubIcon` | 제공자마다 그림과 문구를 고르고, 하나를 누르면 모두 잠근다. `Button` 에는 처리 중 상태가 없다 |
| `src/features/auth/google-icon.tsx` | 없음 | 없음 | 상표 그림이 없다. 색 코드를 적지 않고 `currentColor` 한 색으로 그린다 |
| `src/features/auth/login-form.tsx` | `Field` | `FieldGroup`, `Input`, `FormField`, `PasswordInput`, `AuthSubmit` | 로그인 폼이 없다. 입력 오류와 서버 오류를 입력의 `aria-describedby` 로 잇는다 |
| `src/features/auth/auth-submit.tsx` | 없음 | `ActionAlert`, `BusyButton` | 로그인과 가입 폼 끝의 서버 오류와 보내기 버튼이다. 보내는 동안 오류를 감춰 같은 문장도 다시 읽히게 한다 |
| `src/features/auth/login-divider.tsx` | `Separator` | `Typography` | 가운데에 글자가 있는 선이 없다 |
| `src/features/auth/new-password-form.tsx` | `Field` | `DialogForm`, `FormField`, `PasswordInput`, `CheckboxField`, `ActionAlert` | 새 비밀번호 폼이 없다. 규칙과 문구는 사이트가 넘긴다 |
| `src/features/auth/recent-sign-in-dialog.tsx` | `Dialog` | `SocialSignInButtons`, `FieldError` | 다시 로그인하기를 묻는 창이다. 이 페이지로 돌아온다 |
| `src/features/auth/connect-section.tsx` | 없음 | `Section`, `Typography` | 사이트 계정을 잇는 화면의 한 단계다 |
| `src/features/auth/connect-identity-section.tsx` | 없음 | `Section`, `UserIdentity`, `BusyButton` | 누구로 로그인했는지와 로그아웃을 한 줄에 둔다 |
| `src/features/profile-header/profile-header.tsx` | `UserCard` | `BannerFrame`, `UserAvatar`, `FactTiles`, `PlainText` | `UserCard` 는 소개의 줄바꿈을 지우고 긴 이름을 자르며 아바타 크기가 고정이고 버튼 자리가 없다 |
| `src/features/sortable-rows/sortable-rows.tsx` | 없음 | 없음 | 순서를 바꾸는 목록이 없다. 화면 낭독 안내를 사이트의 언어로 받는다 |
| `src/features/image-field/image-field.tsx` | `Attachment` | `BannerFrame`, `SettingsRow`, `BusyButton`, `Button`, `FilePickerInput` | `Attachment` 는 파일 이름과 크기만 받고 미리보기와 고르기 자리가 없다 |
| `src/shared/ui/banner-frame.tsx` | `AspectRatio` | 없음 | `AspectRatio` 는 비율을 지켜 폭에 따라 높이가 달라진다. 대문은 폭과 관계없이 128px 이고 프로필과 설정의 미리보기가 같은 자르기를 써야 한다 |
| `src/features/blocked-user-list/blocked-user-list.tsx` | `Item` | `SectionBar`, `RowList`, `UserRow`, `BusyButton`, `EmptyState` | `Item` 은 문자열만 받아 프로필 링크와 행마다의 버튼을 넣지 못한다 |
| `src/widgets/login/social-login-panel.tsx` | 없음 | `Button`, `LoginLayout`, `SocialSignInButtons`, `ActionAlert`, `BusyButton` | 로그인 화면이 없다. 인증 요청과 상태 안내를 잇는다 |

## 글과 댓글

| 파일 | 가장 가까운 Sharpening | 안에서 쓰는 것 | 직접 만든 이유와 못 쓰는 속성 |
| --- | --- | --- | --- |
| `src/features/board/post-header.tsx` | `Typography` | `Typography` display | 배지, 제목, 작성자, 정보 줄을 묶은 글 머리가 없다. 정보 사이의 점과 12px 글자를 한 곳에서 정한다 |
| `src/features/board/post-row.tsx` | `PostCard` | `LedgerRow`, `IconCount` | `PostCard` 는 카드다. 작성자 칸과 수치 칸을 가진 목록 행이 없다 |
| `src/features/comment/comment-section.tsx` | `CommentThread` | `SectionBar`, `RowList`, `ListSkeleton`, `RefreshRegion` | `CommentThread` 는 폼, 목록, 삭제 창을 스스로 그리고 답글, 실패, 쪽 이동을 받지 않는다. 머리가 40px 이고 바깥 테두리가 있다 |
| `src/features/comment/comment-item.tsx` | `CommentThread` 의 한 줄 | `PlainText` | 한 줄만 따로 내보내지 않는다. 이름 링크, 배지, 관리 메뉴, 답글을 받지 않는다 |
| `src/features/comment/comment-form.tsx` | `CommentThread` 의 입력칸 | `Textarea`, `FieldLabel`, `FieldError`, `Button`, `BusyButton`, `CharacterCount` | 입력칸만 따로 내보내지 않는다. 저장에 실패해도 비우고, 글자 수와 오류 문구가 없다 |
| `src/features/comment/comment-sign-in-prompt.tsx` | `CommentThread` 의 로그인 안내 | 없음 | 안내만 따로 내보내지 않는다. 폼과 같은 166px 자리가 필요하다 |
| `src/features/comment/comment-manage-menu.client.tsx` | `DropdownMenu` | `ActionMenu`, `BusyButton` | 비밀과 삭제 항목을 고르는 규칙을 한 곳에 둔다. `DropdownMenuTrigger` 의 `disabled` 는 초점을 잃어 처리 중에는 여는 글쇠와 누름만 막는다 |
| `src/features/reaction-toggle/reaction-toggle.tsx` | `Toggle` | `Button`, `BarIconButton`, `CountText` | `Toggle` 은 켜지면 배경이 바뀌고, 로그인하지 않은 사람의 링크로 그릴 수 없다. 수가 없는 칸은 툴팁이 있는 `BarIconButton` 으로 그리고, 배경을 반전하는 `isActive` 대신 `aria-pressed` 를 넘긴다 |
| `src/features/post-flags/post-flags.tsx` | `DropdownMenu` | `ActionMenu`, `BarIconButton`, `Spinner` | 글의 세 상태를 바꾸는 항목과 저장 중 표시를 한 곳에 둔다 |
| `src/widgets/post/post-admin-menu.client.tsx` | `DropdownMenu` | `PostFlags`, `ConfirmDialog` | 글 관리 메뉴에 저장, 삭제, 충돌 안내를 잇는다 |

## 리치 텍스트와 글쓰기

| 파일 | 가장 가까운 Sharpening | 안에서 쓰는 것 | 직접 만든 이유와 못 쓰는 속성 |
| --- | --- | --- | --- |
| `src/features/rich-text/rich-text-editor.tsx` | `Editor` | `VirtualScroll`, `LoadingRegion`, `RichTextToolbar`, `RichTextStatusBar` | `Editor` 는 마크다운 원문 편집기다. 저장하는 값이 Tiptap 문서라 쓸 수 없다 |
| `src/features/rich-text/rich-text-toolbar.tsx` | `Editor` 의 도구 줄 | `EditorToolbar`, `EditorToolbarButton`, `FilePickerInput` | `Editor` 의 도구 줄은 따로 내보내지 않고 화살표 키로 옮길 수 없다 |
| `src/features/rich-text/rich-text-popover-field.tsx` | `Popover` | `FormField`, `Input`, `Button` | 입력 하나와 취소, 적용이 있는 창의 안쪽이다. 링크, 유튜브, 대체 텍스트가 함께 쓴다 |
| `src/features/rich-text/rich-text-url-popover.tsx` | `Popover` | `Popover`, `EditorToolbarButton`, `RichTextPopoverField` | 적용한 뒤 초점을 본문에 두는 규칙을 한 곳에 둔다 |
| `src/features/rich-text/rich-text-image-alt-popover.tsx` | `Popover` | `Popover`, `EditorToolbarButton`, `RichTextPopoverField` | 그림을 올린 뒤 저절로 열리는 신호를 받는다 |
| `src/features/rich-text/rich-text-status-bar.tsx` | `Editor` 의 상태 줄 | `CountText`, `RatioText` | `Editor` 의 상태 줄은 따로 내보내지 않는다 |
| `src/features/rich-text/rich-text-content.tsx` | `Markdown` | `Prose`, `MediaImage`, `CodeBlock` | `Markdown` 은 마크다운 원문만 받는다. 그림이 실패하면 `alt` 를 문구보다 먼저 보인다. 이유를 알리려면 `failureMessage` 를 넘긴다 |
| `src/features/board/post-form.tsx` | `Field` | `FormField`, `Input`, `FieldDescription`, `FieldError`, `Marker`, `ActionAlert`, `BottomBar`, `BarButton`, `CharacterCount`, `UnsavedChangesGuard` | 글쓰기 화면의 구역, 검증, 잠금을 묶는 컴포넌트가 없다 |
| `src/features/board/post-option-field.tsx` | `ToggleGroup`, `NativeSelect` | `Field`, `FieldLabel`, `FormField`, `SegmentedControl`, `OptionSelect` | 값의 수에 따라 나란한 버튼과 선택 상자를 고른다. `FormField` 의 이름표는 `label` 이라 버튼 묶음의 이름으로 쓸 수 없어 그때만 `FieldLabel asChild` 를 쓴다 |

## 마크다운 본문

| 파일 | 가장 가까운 Sharpening | 안에서 쓰는 것 | 직접 만든 이유와 못 쓰는 속성 |
| --- | --- | --- | --- |
| `src/features/markdown/render-markdown.ts` | `Markdown` | `CodeBlock`, `Table` | `Markdown` 은 중첩 목록을 한 단계로 펴고 각주, 제목 내리기, `srcSet` 이 없다 |
| `src/features/markdown/render-html.ts` | 없음 | `CodeBlock`, `Table` | `Markdown` 은 HTML 을 받지 않는다 |
| `src/features/markdown/markdown-components.tsx` | `Table` | `Table`, `TableHeader`, `TableBody`, `TableRow`, `TableHead`, `TableCell` | `tfoot` 과 `caption` 에 맞는 것이 없어 태그를 그대로 쓴다. 머리의 대문자는 `normal-case` 로 끈다 |
| `src/features/markdown/markdown-code-block.tsx` | `CodeBlock` | `CodeBlock` | 문구는 `LocaleProvider` 가 준다. |
| `src/features/markdown/markdown-heading.tsx` | `Markdown` 의 제목 | 없음 | 제목만 따로 내보내지 않는다. 크기는 `prose.css` 가 정한다 |
| `src/features/markdown/markdown-link.tsx` | `Markdown` 의 링크 | 없음 | `next/link`, 제목 링크, 각주에서 돌아가는 링크가 필요하다 |
| `src/features/markdown/markdown-list-item.tsx` | `Markdown` 의 목록 | 없음 | 문단이나 목록이 든 항목과 체크 항목을 함께 그려야 한다 |
| `src/features/markdown/markdown-quote.tsx` | `Markdown` 의 인용 | 없음 | 카드로 쓴 인용을 `BookmarkCard` 로 바꾼다. 다른 인용은 `prose.css` 가 정한 모양이다 |
| `src/features/markdown/markdown-task-checkbox.tsx` | `Checkbox` | 없음 | `Checkbox` 는 누르는 컨트롤이다. 여기서는 상태만 보인다 |
| `src/features/markdown/markdown-image-element.tsx` | `MediaImage` | `MarkdownImage` | 본문의 `img` 가 가진 크기와 클래스를 읽어 그림 조각에 넘긴다 |
| `src/features/markdown/markdown-image.client.tsx` | `MediaImage` | 없음 | `MediaImage` 는 불러오기 전에 그림을 숨기고 설명과 맞춘 폭이 없다. `MediaImage` 와 `Skeleton` 은 `div` 라 문단 안에 넣지 못한다. 같은 모양의 `span` 을 쓴다 |

## 소개, 약관, 공유 이미지

| 파일 | 가장 가까운 Sharpening | 안에서 쓰는 것 | 직접 만든 이유와 못 쓰는 속성 |
| --- | --- | --- | --- |
| `src/features/landing/landing-hero.tsx` | 없음 | `Typography` display, eyebrow, body | 소개 화면의 첫 구역에 맞는 컴포넌트가 없다. 14px 한 줄 소개는 줄 높이가 달라 `doc` 변형을 쓰지 않는다 |
| `src/features/landing/landing-split.tsx` | `ResizableSplit` | 없음 | `ResizableSplit` 은 폭을 끌어서 바꾸는 틀이다. 정해진 비율과 폭에 따라 옮겨 가는 선 하나가 필요하다 |
| `src/features/landing/lead-text.tsx` | `Typography` | `Typography` body | 14px/600 문장이 제목이 아니라 문단이고 줄 높이가 `h3` 변형과 다르다 |
| `src/features/landing/feature-cell.tsx` | `Card` | `Typography` h3, body | `Card` 는 네 변의 테두리를 가져 선을 나누는 격자에서 두 겹이 된다 |
| `src/features/landing/feature-grid.tsx` | `sp-grid-hairline` | `LineGrid`, `FeatureCell` | `sp-grid-hairline` 은 바탕색으로 선을 그려 칸이 모자라면 바탕이 보인다 |
| `src/features/landing/step-list.tsx` | `Item` | 없음 | `Item` 은 한 줄 말줄임이고 `ol` 의 항목이나 제목 요소로 그리지 못한다. 누를 수 없는데 올리면 바탕이 바뀐다 |
| `src/features/landing/landing-cta.tsx` | 없음 | `Typography` h3, body | 글과 버튼을 좌우로 놓는 띠가 없다 |
| `src/features/legal-document/legal-document.tsx` | `sp-prose` | `Typography` display, doc, `Prose` | 제목, 시행일이 있는 문서의 틀이 없다 |
| `src/features/legal-document/legal-section.tsx` | `Typography` h2 | `Typography` h2 | 이름이 이어진 절의 틀이 없다. 제목은 blog 본문과 같은 18px 로 키운다 |
| `src/features/legal-document/legal-list.tsx` | 없음 | `Typography` h2 | 소제목이 있는 글머리 목록이 없다. `h2` 변형이 소제목의 16px 이다 |
| `src/features/og/og-frame.tsx`, `og-fact.tsx` | 없음 | 없음 | satori 가 CSS 변수와 Sharpening 컴포넌트를 그리지 못한다. 색은 Sharpening 의 어두운 테마를 옮긴 `OG_THEME` 만 쓴다 |

## 일정 폼과 AI 대화

| 파일 | 가장 가까운 Sharpening | 안에서 쓰는 것 | 직접 만든 이유와 못 쓰는 속성 |
| --- | --- | --- | --- |
| `src/features/ai-chat/ai-chat-message.tsx` | `Bubble` | `Bubble`, `Markdown` | 보낸 쪽 이름, 폭 제한, 답변의 12px 글자와 그림 제거를 더한다. `Markdown` 은 `LocaleProvider` 의 문구를 읽지 않아 체크리스트 문구를 `markdownLabels` 로 넘긴다. 제목 옆 링크는 끌 수 없어 클래스로 숨긴다 |
| `src/features/ai-chat/ai-chat-message-list.tsx` | `MessageScroller` | `Bubble`, `Spinner`, `Button` | `MessageScroller` 는 스크롤 요소를 밖에 주지 않아 새 글을 따라갈 수 없다. 끝으로 가는 버튼이 늘 보이고 아래 여백이 52px 라 12px 여백과 다르다. 그 버튼은 여기서 끝을 떠났을 때만 보인다. 스크롤 요소에 `relative` 와 초점도 없다 |
| `src/features/ai-chat/ai-chat-answer-actions.tsx` | 없음 | `Button` | 답변 복사와 다시 답하기 단추. 문구를 넘긴 화면에만 있다 |
| `src/features/ai-chat/ai-chat-input.tsx` | `Textarea` | `Textarea`, `BarButton`, `CharacterCount` | 입력과 36px 맺음 줄을 묶은 컴포넌트가 없다 |
| `src/features/ai-chat/ai-chat-cancel-button.tsx` | `Button` | `BarButton` | 답변이 끝나면 사라지는 칸이라, 키보드 초점이 있었으면 입력칸으로 옮긴다. 사라지는 버튼의 초점을 옮기는 컴포넌트가 없다 |
| `src/features/ai-chat/ai-chat-model-bar.tsx` | `NativeSelect` | `OptionSelect`(`bar`), `Combobox` | 여러 선택 상자가 폭을 나누는 막대가 없다. 막대 폭이 768px 이상이면 칸마다 232px 다. 옆 패널에도 들어가므로 화면이 아니라 막대의 폭으로 나눈다 |
| `src/features/calendar-event-form/calendar-event-fields.tsx` | `Field` | `FormField`, `CheckboxField`, `SwatchSelect`, `Textarea` | 일정 폼이 없다. 칸의 폭이 288px 보다 좁으면 간격이 12px 이고 종일 일정의 두 날짜를 나란히 둔다 |
| `src/features/calendar-event-form/calendar-event-date-row.tsx` | `DatePicker` | `FormField`, `DateInput`, `TimeSelect` | 날짜와 시각을 한 줄에 두는 컴포넌트가 없다. 두 칸이 오류 하나를 함께 쓴다 |
| `src/features/calendar-event-form/calendar-text-field.tsx` | `Input` | `FormField`, `Input` | 오류를 잇고 글자를 조합하는 중의 Enter 를 막는다 |
| `src/features/calendar-event-form/calendar-color-field.tsx` | `Field` | `Field`, `FieldLabel`, `FieldError`, `ColorPicker` | 입력 하나가 아닌 묶음이라 `FormField` 의 `htmlFor` 를 쓸 수 없다 |
| `src/features/calendar-group-form/calendar-group-delete-dialog.tsx` | `AlertDialog` | `ConfirmDialog`, `SwatchSelect` | 일정이 남은 그룹을 지울 때 옮길 곳을 묻는다. 달력과 관리 화면이 함께 쓴다 |
| `src/features/calendar-group-form/calendar-group-fields.tsx` | `Field` | `CalendarTextField`, `CalendarColorField` | 그룹 폼이 없다 |
| `src/features/calendar-event-form/calendar-event-create-form.tsx` | `DialogForm` | `CalendarEventFields`, `DialogForm` | 일정을 만드는 창의 폼. calendar 와 gumyo 가 단추 글자만 다르게 쓴다 |
| `src/features/calendar-group-form/calendar-group-form.tsx` | `DialogForm` | `CalendarGroupFields`, `DialogForm` | 그룹을 만들고 고치는 창의 폼. calendar 와 gumyo 가 단추 글자만 다르게 쓴다 |
| `src/features/caldav-profile-dialog/caldav-profile-dialog.tsx` | `Dialog` | `Dialog`, `DialogContent`, `DialogHeader`, `DialogTitle` | 열 때마다 입력을 처음 값으로 두려고 폼을 나눴다 |
| `src/features/caldav-profile-dialog/caldav-profile-form.tsx` | `Dialog` | `DialogForm`, `FormField`, `Input`, `PasswordInput`, `CopyButton` | 연결 정보를 보이고 프로필을 내려받는 폼이 없다. 복사 버튼은 입력과 같은 줄이라 32px 다 |

## 사이트 설정과 웹 이력서

| 파일 | 가장 가까운 Sharpening | 안에서 쓰는 것 | 직접 만든 이유와 못 쓰는 속성 |
| --- | --- | --- | --- |
| `src/features/site-settings-form/site-settings-form.client.tsx` | 없음 | `VirtualScroll`, `PageBar`, `SaveBar`, `ActionAlert`, `BusyButton`, `UnsavedChangesGuard` | 폼의 값, 저장, 충돌을 묶는다 |
| `src/features/site-settings-form/site-profile-section-editor.client.tsx` | `Field` | `SectionBar`, `SettingsRow`, `DateInput` | 이름표, 입력, 설명을 한 줄에 놓는 행은 `SettingsRow` 를 쓴다. |
| `src/features/site-settings-form/site-profile-text-field.client.tsx` | `Field` | `SettingsRow`, `Input` | 위와 같다. 같은 행이 여섯 번 나온다 |
| `src/features/site-settings-form/site-link-section-editor.client.tsx` | 없음 | `SectionBar`, `BarButton` | 줄마다 끝 칸의 폭이 같도록 `ul` 이 격자의 열을 정한다 |
| `src/features/site-settings-form/site-link-row-editor.client.tsx` | `Item` | `Button`(`icon-xs`, `bar-sm`), `Badge`, `BarIconButton` | `Item` 은 문자열만 받아 입력을 넣지 못한다. `icon-xs` 의 터치 영역(44px)이 겹치지 않게 터치 화면에서 간격을 20px 로 벌린다. 순서 버튼은 끝에 닿아도 초점이 남도록 `disabled` 대신 `aria-disabled` 를 쓴다 |
| `src/features/site-settings-form/site-link-text-field.client.tsx` | `Field` | `Input`, `FieldError` | 보이는 이름표가 없고 오류만 아래에 둔다 |
| `src/features/site-settings-form/site-link-icon-select.client.tsx` | `Select` | `Select`, `SelectTrigger`, `SelectValue`, `SelectContent`, `SelectItem` | 항목에 그림과 이름을 함께 넣고, 좁은 본문에서는 여는 상자에 그림만 보인다. `SelectContent` 에 최대 폭이 없어 클래스로 준다 |
| `src/features/web-resume/editable-text.tsx` | `Input` | 없음 | 글자를 그 자리에서 고친다. `Input` 은 폭과 높이가 있어 제출용 이력서의 배치가 바뀐다 |
| `src/features/web-resume/edit-icon-button.tsx` | `Button` `icon-xs` | `Button` | 20px 로 줄이고 점선 테두리를 준다. 이웃한 버튼이 20px 간격이라 터치 영역을 넓히는 `::after` 를 끈다 |
| `src/features/web-resume/editable-item-list.tsx` | `Badge` | `EditableText`, `EditIconButton` | `Badge` 는 높이 20px 와 11px 로 고정이라 이력서의 줄 높이가 바뀐다 |
| `src/features/web-resume/section-header.tsx` | `Separator` | `Separator` | 제출용 이력서의 제목 크기(18px, 굵기 800)를 유지한다 |
| `src/features/web-resume/{header-list,introduce,section,work-experience,personal-projects,skills,additional-experience}.tsx` | 없음 | `ExternalAnchor`(`section.tsx` 의 프로젝트 링크) | 제출용 이력서라 원본의 배치와 글자를 유지한다 |

## gumyo 관리 화면

같은 이유로 만든 조각은 한 줄에 묶었다. 모양은 Sharpening 의 운영 관리 콘솔 예시를 따른다.

### 조각

| 파일 | 가장 가까운 Sharpening | 안에서 쓰는 것 | 직접 만든 이유와 못 쓰는 속성 |
| --- | --- | --- | --- |
| `src/features/gumyo/resource-table/{resource-table,resource-table-skeleton,sort-head}.tsx` | `DataTable` | `RowTable`, `Table` 의 조각, `Checkbox`, `Skeleton`, `RefreshRegion`, `EmptyState`, `LoadError`, `LinkPending` | `DataTable` 은 받은 행만 정렬하고 행 선택이 없다. 이 표는 쪽마다 hub 가 정렬하므로 머리가 주소를 바꾸는 링크다. 좁은 폭에서 먼저 보일 열, 불러오는 중과 빈 결과와 실패도 여기서 정한다 |
| `src/features/gumyo/resource-table/{row-menu-button,row-remove-button}.tsx` | `Button` | `Button` | 목록 한 줄의 메뉴와 지우기 단추. `data-row-action` 에 줄의 번호를 달아, 창이 닫힌 뒤 `use-row-focus-return.ts` 가 초점을 돌려줄 곳을 찾는다. 칸의 폭은 `row-icon-column.constant.ts` |
| `src/features/gumyo/list-toolbar/{list-toolbar,list-select.client,list-date-range.client,list-toggle-group}.tsx` | `ToggleGroup`, `NativeSelect` | `FilterBar`, `SearchForm`, `ConditionBar`, `OptionSelect`, `DateInput`, `BarLinkGroup` | 고른 조건을 주소에 쓰고 첫 쪽으로 돌아가는 규칙을 한 곳에 둔다 |
| `src/features/gumyo/list-footer/list-footer.tsx` | `Pagination` | `BottomBar` 안의 `PageNav`, `CountText` | 전체 수와 지금 범위를 함께 보이는 40px 하단 바의 내용이 없다 |
| `src/features/gumyo/quick-view/quick-view.tsx` | `Sheet` | `BarSheet`, `FactList`, `Button` | 목록에서 여는 속성 패널의 머리, 속성, "전체 보기" 의 배치를 한 곳에 둔다 |
| `src/features/gumyo/search-picker/search-picker.client.tsx` | `Combobox` | `OptionCombobox` | 받은 항목만 거르는 상자가 아니라 입력할 때마다 hub 에서 찾아야 한다. 고른 값은 주소에 있고 목록에 없을 수 있다 |
| `src/features/gumyo/console-tabs/console-tabs.tsx` | `Tabs` | `BarLinkGroup` | 탭이 주소가 다른 화면이라 링크여야 한다. 권한이 없는 탭은 그리지 않는다 |
| `src/features/gumyo/console-{error,forbidden,loading}/*.tsx` | `Empty`, `Skeleton` | `PageFrame`, `LoadError`, `EmptyState`, `ListSkeleton`, `Button` | 사이드바와 제목 막대를 남긴 채 본문만 오류, 권한 안내, 뼈대로 바꾼다 |
| `src/features/gumyo/neighbor-nav/neighbor-nav.tsx` | `Pagination` | `BarIconButton` | 쪽이 아니라 레코드의 앞뒤로 간다. 전체에서의 순서를 보이고 막힌 이유를 툴팁으로 알린다 |
| `src/features/gumyo/record-detail/{record-header,record-columns,record-actions,record-missing}.tsx` | `Item`, `Card` | `FactTiles`, `FactList`, `Section`, `RowList`, `ListRow`, `BusyButton`, `PageNotice` | 레코드 상세의 틀이 없다. `Card` 는 네 변의 테두리가 있어 1px 선 한 겹이 두 겹이 된다 |
| `src/features/gumyo/split-view/{split-view,split-pane}.tsx` | `ResizableSplit` | `PageFrame` | `ResizableSplit` 은 폭을 끌어서 바꾸고 좁은 화면에서도 두 칸이다. 목록은 360px 로 고정하고 1024px 미만에서는 한쪽만 보인다 |
| `src/features/gumyo/paired-list/paired-list.tsx` | `Item` | `Section`, `RowList`, `BottomBar`, `EmptyState` | 나란한 두 목록의 행 수와 맺음 줄을 맞추는 컴포넌트가 없다 |
| `src/features/gumyo/editor-detail/{editor-layout,editor-section}.tsx` | `Field` | `PageFrame` | 왼쪽의 구역 이름, 가운데 입력, 오른쪽 속성 열, 스크롤 밖의 저장 막대를 잇는 틀이 없다 |
| `src/features/gumyo/json-editor/json-editor.client.tsx` | `Editor`, `CodeBlock` | `Textarea`, `Marker`, `SectionBar`, `CountText`, `Button` | 코드 편집기가 없다. `Editor` 는 마크다운용이고 `CodeBlock` 은 고칠 수 없다. 줄 번호와 틀린 줄로 가는 목록이 필요하다. 의존성을 늘리지 않으려고 고정폭 입력란에 줄 번호를 붙였다 |
| `src/features/gumyo/hourly-chart/hourly-chart.tsx` | `Chart` | `Section`, `SegmentedControl`, `Tooltip`, `RowTable`, `Table` 의 조각, `CountText` | `Chart` 는 가로 막대뿐이다. 24시간을 가로축에 두고 실패를 겹쳐 보이는 세로 막대가 없다 |
| `src/features/gumyo/credential-issue-dialog/credential-issue-dialog.client.tsx` | `Dialog` | `SubmitDialog`, `ConfirmDialog`, `IssuedSecret` | 입력, 발급한 값 보이기, 닫기 전 확인이 이어지는 창이 없다. 값은 창이 닫히면 사라지고 다른 곳에 남지 않는다 |
| `src/features/gumyo/copy-field/copy-field.client.tsx` | `InputGroup` | `InputGroup`, `InputGroupAddon`, `Input`, `Button` | 가린 값을 보지 않고도 복사한다. 값이 바뀌면 다시 가린다 |
| `src/features/gumyo/quota-input/quota-input.tsx` | `InputGroup` | `InputGroup`, `Input`, `FormField`, `OptionSelect` | 숫자와 단위를 한 값으로 잇는 입력이 없다. 이미 쓴 양보다 작으면 경고한다 |
| `src/features/gumyo/api-permission/api-permission-picker.tsx` | `DataTable` | `Checkbox`, `Button` | 자료마다 읽기, 쓰기, 보내기, 삭제를 고르는 표다. 없는 동작은 빈 칸으로 두어 열을 맞추고, 칸 전체를 누를 수 있게 한다 |
| `src/features/gumyo/api-permission/api-permission-facts.tsx` | 없음 | `SectionBar`, `FactList` | 토큰의 권한을 자료마다 한 줄로 보인다 |
| `src/features/gumyo/status-badge/status-badge.tsx` | `Marker` | `Marker` | 상태의 색과 글자를 한 표에서 고른다. 색만으로 뜻을 알리지 않는다 |
| `src/features/gumyo/{severity-badge,user-status,ai-connection,drive-label,request-table,resume-label,mail-account}` 의 상태 배지 | `Marker` | `StatusBadge`, `Timestamp` | hub 의 코드마다 한국어 이름과 색을 정한다. 목록, 빠른 보기, 상세가 같은 배지를 쓴다 |
| `src/features/gumyo/user-role/user-role-badges.tsx` | `Badge` | `Badge` | 쉼표로 이어진 역할을 배지 여러 개로 나눈다 |
| `src/features/gumyo/user-cell/user-cell.tsx` | `UserCard` | 없음 | 표의 한 칸이다. 볼 권한이 있을 때만 상세로 가는 링크가 되고 이메일이 가려져 오면 비운다 |
| `src/features/gumyo/group-label/group-label.tsx` | `Badge` | `ColorSwatch` | 일정 그룹의 색과 이름이다. 아홉 색 밖의 옛 값도 글자와 함께 그린다 |
| `src/features/gumyo/event-period/event-period.tsx` | 없음 | 없음 | 일정의 시계 값을 바꾸지 않고 보인다. `Timestamp` 는 한국 시각으로 바꾼다 |
| `src/features/gumyo/drive-label/storage-tier-text.tsx` | 없음 | 없음 | hub 의 저장 위치 값을 이름으로 바꾼 글자다 |
| `src/features/gumyo/{request-table/request-columns,resume-table/resume-columns}.tsx` | `DataTable` 의 열 | `Timestamp`, `UserCell`, 상태 배지 | 본인과 관리자, 여러 기록 화면이 함께 쓰는 열을 한 번만 정한다 |
| `src/features/mail-account-form/{mail-connect-form,mail-connect-field,mail-provider-choices,mail-server-fields,mail-server-field-group}.client.tsx`, `mail-test-result.tsx` | `Field`, `RadioGroup` | `DialogForm`, `FormField`, `Input`, `PasswordInput`, `SwitchField`, `Marker` | 메일 계정을 연결하는 폼이다. 메일과 관리 화면의 연결 창, 관리 화면의 연결 정보 변경 창이 함께 쓴다 |
| `src/features/gumyo/mail-account/{mail-folder-list,mail-sync-log-rows}.tsx` | `Item` | `ListRow`, `CountText`, `Timestamp`, 상태 배지 | 본인과 관리자의 메일 계정 상세가 함께 쓰는 줄이다 |

### 화면

| 파일 | 가장 가까운 Sharpening | 안에서 쓰는 것 | 직접 만든 이유와 못 쓰는 속성 |
| --- | --- | --- | --- |
| `src/widgets/gumyo/app-shell/{console-shell,console-account}.client.tsx` | `Sidebar` | `AppShell`, `SidebarNav`, `SidebarFooter`, `BrandLink`, `AccountMenu` | `Sidebar` 는 넓은 화면과 휴대폰의 메뉴를 두 번 그린다. 이름과 초점이 겹치고, 접힌 상태를 쿠키로 넘길 수 없다 |
| `src/widgets/gumyo/app-shell/{console-command,console-command-trigger}.client.tsx` | `Command`, `SidebarNavItem` | `Command`, `Dialog`, `SidebarNavItem`, `Tooltip`, `ShortcutKbd` | 볼 수 있는 메뉴와 탭만 넣고, 휴대폰에서는 메뉴 시트를 먼저 닫는다 |
| `src/widgets/gumyo/console-page/console-page.tsx` | 없음 | `PageFrame`, `ConsoleTabs` | 목록 화면의 제목, 탭, 거르기, 표, 하단 바의 순서를 정한다 |
| `src/widgets/gumyo/{console-access/with-console-access,prefetch-queries/prefetch-queries}.tsx` | 없음 | `PageFrame`, `ConsoleForbidden` | 모양이 없다. 권한을 확인하고 서버에서 미리 읽는다 |
| `src/widgets/gumyo/{user-filter/user-filter,comment-list/post-filter,mail-sync/sync-account-filter}.client.tsx` | `Combobox` | `SearchPicker` 나 `OptionCombobox` | 사용자, 글, 메일 계정을 이름으로 찾아 번호를 주소에 넣는다 |
| `src/widgets/gumyo/{user-list,session-list,api-token-list,post-list,comment-list,taxonomy-list,image-list,follow-list,log-event-list,request-log-list,metrics-token-list,mail-upload-list,calendar-admin,drive-admin,ai-admin,resume-list,mail-account-list,mail-sync,event-list,event-group-list,asset-list,folder-browser,own-api-token-list,api-limit-list}/` 의 목록 | `DataTable` | `ConsolePage`, `ListToolbar`, `ResourceTable`, `ListFooter`, `QuickView`, `ActionMenu`, `ConfirmDialog` | 조회와 변경을 위 조각에 잇는다. 이미지의 격자는 `LineGrid` 와 `ImageTile` 이다 |
| 위 목록의 행 스위치(`*-switch.client.tsx`) | `Switch` | `Switch` | 뒤집는 대신 원하는 값을 보내고, 요청하는 동안 그 행만 잠근다 |
| `src/widgets/gumyo/mail-account-list/mail-account-order-buttons.tsx` | `ButtonGroup` | `Button` | 순서 끝에 닿아도 초점이 남도록 `disabled` 대신 `aria-disabled` 를 쓴다 |
| `src/widgets/gumyo/{user-detail,log-event-detail,mail-account-detail,asset-detail,subscription-detail}/` | 없음 | `PageFrame`, `RecordHeader`, `RecordColumns`, `RecordActions`, `NeighborNav`, `PairedList`, `SaveBar` | 레코드 상세의 조회와 변경을 잇는다 |
| `src/widgets/gumyo/{event-detail,resume-editor,site-link-detail}/` | `Field` | `EditorLayout`, `EditorSection`, `JsonEditor`, `SaveBar`, `UnsavedChangesGuard`, `RecordActions` | 편집 상세의 입력, 저장, 충돌을 잇는다 |
| `src/widgets/gumyo/message-workspace/` | `ResizableSplit`, `Item` | `SplitView`, `SplitPane`, `NeighborNav`, `StatusBadge`, `AttachmentImages`, `PlainText` | 목록과 본문이 함께 바뀌는 나누어 보기다. 이미 쪽이 있어 가상 스크롤을 쓰지 않는다 |
| `src/widgets/gumyo/{admin-overview,manage-overview}/` | `Chart`, `Item` | `FactTiles`, `HourlyChart`, `PairedList`, `RowList`, `ListRow`, `StatusBadge` | 개요 화면의 조회를 잇는다 |
| `src/widgets/gumyo/ai-connection/` | `Item` | `ListRow`, `ResourceTable`, `ActionAlert`, `NameDialog`, `ConfirmDialog`, `DialogForm`, `Avatar`, `Switch` | 연결마다의 상태와 다시 연결을 잇는다 |
| `src/widgets/gumyo/site-settings/` | `Collapsible` | `SiteSettingsForm`, `Collapsible`, `RowList`, `ListRow` | 공통 폼에 탭과, 규칙에 어긋난 링크의 목록을 더한다 |
| `src/widgets/gumyo/{login,policy}/` | 없음 | `SocialLoginPanel`, `LegalDocument` | 공통 화면에 이 사이트의 문구를 넘긴다 |
| `src/widgets/gumyo/` 의 입력 창(`*-dialog.client.tsx`, `*-form.client.tsx`) | `Dialog`, `Field` | `SubmitDialog`, `DialogForm`, `FormField`, `Input`, `Textarea`, `RadioGroup`, `Checkbox` | 폼마다 값과 검증이 다르다. 창의 틀은 공통 조각이다 |
