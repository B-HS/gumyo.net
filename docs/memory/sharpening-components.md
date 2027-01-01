# Sharpening 컴포넌트를 쓸 때 주의할 점

기준은 `@sharpening/core` 와 `@sharpening/css` 1.2.1 이다. 버전을 올리면 이 문서의 제약이 남아 있는지 먼저 확인한다.

## 대상 파일

- `src/shared/styles/base.css`, `src/app/sites/*/globals.css`
- `src/shared/ui/site-document.tsx`, `src/shared/providers/site-providers.client.tsx`
- `src/shared/i18n/sharpening-labels.ts`
- `src/shared/ui`, `src/features` 에서 Sharpening 을 감싼 조각

## 리포트

사이트를 Sharpening 으로 바꾸면서 타입 검사와 빌드로는 드러나지 않은 차이를 모았다. 대부분 화면을 띄워 보고 찾았다. 선과 높이는 [sharpening-layout.md](./sharpening-layout.md), 폼은 [react-forms.md](./react-forms.md), 조각의 모양과 값은 [화면 기준](./single-app/ui-spec.md)에 있다.

직접 만든 조각의 목록과 이유는 [대조표](./single-app/sharpening-table.md) 한 곳에서 관리한다. 새 조각을 만들면 그 표에 한 줄을 더한다.

## 전역 연결

- 컴포넌트는 `@sharpening/core/components/<이름>`, 클래스를 합치는 함수는 `@sharpening/core/lib/cn` 에서 가져온다.
- CSS 는 `tailwindcss` 다음에 `base.css` 를 가져온다. 그 안의 순서는 theme, reset, layout, components, 본문 글, 모바일 입력이다.
- trip 은 reset 을 쓰지 않는다. reset 은 OS 의 움직임 줄이기 설정에서 전환을 모두 끄는데, trip 은 앱의 설정으로만 줄인다. 줄바꿈, 초점선, 스크롤 여백은 trip 의 `globals.css` 에 따로 있다. resume 은 theme 과 components 만 쓴다.
- 색은 `html` 의 `data-theme` 과 `data-palette`, 모서리는 `data-radius` 로 정한다. `dark:` 변형은 클래스와 `data-theme` 을 모두 본다. 그래서 next-themes 의 `attribute` 는 `['class', 'data-theme']` 이다. 속성이 없으면 어두운 토큰이 나온다.
- 화면의 일부만 어둡게 하려면 그 요소에 `data-palette` 와 `data-theme='dark'` 를 함께 준다. `data-theme` 만 주면 `dark:` 변형만 바뀌고 토큰은 바깥 테마의 값이다. 밝게 할 때는 `data-theme='light'` 만으로 된다. 예: `src/features/keyboard-studio/kicad-render/kicad-render-section.tsx`.
- 위에 붙는 막대에는 `data-sticky-chrome` 을 준다. 머리말은 `header`, 768px 이상에서 그 아래에 함께 붙는 막대는 `sub-bar` 다. 없으면 막대 안의 버튼에 초점이 갈 때 문서가 움직이고, `sub-bar` 가 없으면 `#` 주소로 옮긴 제목이 둘째 막대에 가린다. 머리말 높이의 스크롤 여백은 reset 이 이미 주므로 제목에 `scroll-mt-*` 를 더하지 않는다.
- reset 이 `scroll-behavior: smooth` 를 걸므로 `html` 에 `data-scroll-behavior='smooth'` 가 필요하다. 없으면 Next 가 화면을 옮길 때 경고한다.
- reset 을 쓰면 글자 기본 크기가 12px 이고 문서의 스크롤 막대가 숨는다. 창이 스크롤되는 화면에는 `src/shared/ui/page-scroll-tools.tsx` 를 한 번 둔다. 문서 끝의 버튼 자리는 `GoToTopRail` 이 맡는다. 세로 flex 의 마지막 자식으로 둔다.
- 토큰은 글꼴의 이름만 정하고 파일을 싣지 않는다. 글꼴은 `src/shared/styles/fonts.css` 와 사이트의 layout 이 싣는다. Pretendard 는 화면에 쓰인 글자의 조각만 받는 CSS 다. `next/font/local` 로 바꾸면 2MB 짜리 파일 하나를 통째로 받는다.
- `TooltipProvider`, `Toaster`, `LocaleProvider` 는 `SiteProviders` 에 한 번만 둔다.
- `SiteProviders` 는 사이트에 한 번만 둔다. next-themes 는 바깥에 provider 가 있으면 안쪽의 저장 키와 기본 테마를 무시한다.
- `Toaster` 의 기본 자리는 오른쪽 아래라 맨 위로 버튼을 덮는다. `SiteProviders` 가 위 가운데, 머리말 아래로 옮긴다.

## 문구와 언어

기본 문구는 대부분 한국어이고 `Toaster`, `Breadcrumb`, `Trace` 는 영어다. 바꾸는 방법은 컴포넌트마다 다르다.

| 방법 | 컴포넌트 |
| --- | --- |
| `LocaleProvider` 의 `labels` 나 컴포넌트의 속성 | `ArticleFilter`, `Attachment`, `Calendar`, `Carousel`, `CodeBlock`, `Combobox`, `Command`, `CommentThread`, `DataTable`, `DatePicker`, `Dialog`, `Drawer`, `Editor`, `GoToTop`, `ImageLightbox`, `InputOtp`, `LogFeed`, `MediaImage`, `MessageScroller`, `Paginator`, `ResizableSplit`, `Sheet`, `Sidebar`, `Toaster` |
| `labels` 속성만. `LocaleProvider` 를 읽지 않는다 | `BreadcrumbEllipsis`, `Markdown`, `PaginationPrevious`, `PaginationNext`, `PostCard`, `Trace`, `UserCard` |
| 다른 속성 | `Spinner` 는 `label`, `Pagination` 과 `Breadcrumb` 은 `aria-label` |
| 바꿀 수 없다 | `Markdown` 의 알림 상자 제목(`NOTE`, `TIP` 등) |

- 언어별 문구는 `src/shared/i18n/sharpening-labels.ts` 에 있다. 여러 언어를 쓰는 화면에 새 컴포넌트를 쓰면 그 묶음을 더한다. 빠지면 오류 없이 한국어가 나온다.
- 달력의 요일과 날짜는 `LocaleProvider` 의 `locale` 을 따른다.
- `DataTable` 의 정렬은 언어와 관계없이 한국어 순서다.
- `DropdownMenuLabel`, `ContextMenuLabel`, `SelectLabel`, `TableHead` 는 영문을 대문자로 바꾼다. 이메일이나 사용자 이름에는 `normal-case` 를 준다. 계정 메뉴는 `src/features/account-menu/account-summary.tsx` 가 맡는다.
- `Dialog` 와 `Sheet` 는 제목이 없으면 개발 콘솔에 오류가 난다. 보이지 않게 하려면 `sr-only` 를 쓴다.

## 컴포넌트별 함정

### 창과 메뉴

- `DialogContent`, `AlertDialogContent`, `PopoverContent` 에는 안쪽 여백이 없다. 머리와 바닥 밖의 본문은 `p-4` 로 감싸고, 길어질 수 있으면 `<ScrollFrame contentClassName='p-4'>` 로 감싼다.
- 창과 시트의 닫기 버튼에는 툴팁을 달지 않는다. 열리자마자 툴팁이 뜨고 Esc 를 두 번 눌러야 닫힌다. `src/shared/ui/close-bar-button.tsx` 를 쓴다.
- 본문이 없는 `AlertDialog` 는 머리의 아래 선과 바닥의 위 선이 겹쳐 2px 이 된다. `src/shared/ui/confirm-dialog.tsx` 가 머리의 선을 뺀다.
- `AlertDialogAction` 은 누르는 즉시 닫히고 늘 위험 모양이다. 요청이 끝날 때까지 기다리려면 `ConfirmDialog` 를 쓴다.
- 창과 메뉴는 `body` 에 붙는다. 화면 안쪽 요소에 준 CSS 변수와 클래스를 물려받지 못하므로 함께 쓸 값은 `:root` 나 `body` 에 둔다.
- `PopoverContent` 는 대화상자 역할인데 제목 컴포넌트가 없다. `aria-label` 을 준다.
- `Popover` 에 anchor 가 없다. 누른 자리에 띄우려면 `src/shared/ui/popover-anchor.tsx` 를 쓴다. 예: `src/shared/calendar/ui/pointer-popover-anchor.tsx`.
- `DropdownMenu` 와 `ContextMenu` 에는 하위 메뉴와 위험 항목 모양이 없다. 선택지가 적으면 같은 메뉴에 라디오로 펼치고, 위험 항목은 `src/shared/ui/action-menu.tsx` 처럼 글자색을 준다.
- `ContextMenuTrigger` 는 `asChild` 가 없으면 `span` 으로 감싸 배치가 깨진다. 안쪽 요소가 `contextmenu` 의 전파나 기본 동작을 막으면 메뉴가 열리지 않는다.
- `Drawer` 는 아래쪽에만 붙고 닫기 버튼을 끌 수 없다. 옆에서 나오는 창은 `Sheet` 를 쓴다.
- `NavigationMenu` 의 창은 `body` 에 붙지 않아 가로로 스크롤되는 머리말 안에서 잘린다.

### 버튼과 고르기

- `Button` 은 안의 그림에 `display: block` 과 14px 를 준다. 숨기려면 `hidden!`, 크기를 바꾸려면 `size-*` 클래스를 쓴다. 그림의 `size` 속성은 듣지 않는다. 메뉴 항목, 툴팁, `Toggle`, `Badge` 는 클래스를 줘도 정해진 크기다.
- 막대용이 아닌 `Button` 은 누를 때 `translate-y` 로 1px 내려간다. `top-1/2 -translate-y-1/2` 로 가운데에 놓으면 누르는 순간 그 값이 덮여 버튼이 튄다. `inset-y-0 my-auto` 로 놓는다.
- 작은 그림 버튼은 터치 화면에서 누르는 영역이 가운데 44px 로 넓어진다. `after:-inset-x-1` 처럼 위치를 덮으면 치우친다. 이웃과 겹치면 간격을 벌리거나 너비만 줄인다. 같은 영역이 필요한 다른 요소는 `src/shared/constants/touch-target.ts` 와 `relative` 를 함께 쓴다.
- `ToggleGroup` 은 `overflow-hidden` 이다. 넓힌 터치 영역과 줄어든 뒤쪽 항목이 잘린다. 고른 항목을 다시 누르면 빈 문자열이 온다.
- `Toggle` 의 기본 모양은 테두리가 있는 `outline` 이다. 도구 모음에서는 `variant='default'` 를 쓴다.
- `Tooltip` 안에서는 `Toggle` 의 눌린 모양이 나오지 않는다. 툴팁이 넘긴 `data-state` 가 값을 덮는다. 툴팁이 있는 켜고 끄는 버튼은 `src/shared/ui/bar-icon-button.tsx` 의 `isActive` 로 만든다.
- 막힌 이유를 툴팁으로 보일 버튼은 `disabled` 가 아니라 `bar-icon-button.tsx` 의 `hint` 로 막는다. `disabled` 면 툴팁과 초점이 함께 사라진다.
- `Combobox` 는 받은 항목만 거르고 `value` 와 `label` 만 받는다. 여러 개 고르기, 새로 만들기, 개수가 필요하면 `src/features/option-combobox/option-combobox.tsx` 를 쓴다.
- `PaginationPrevious` 와 `PaginationNext` 는 자식이 둘이라 `asChild` 를 받지 못한다. `Paginator` 의 링크는 `a` 라서 문서를 새로 연다. 쪽 이동은 `src/shared/ui/page-nav.tsx` 를 쓴다.
- `Slider` 는 세로 스크롤을 막는다. `src/shared/ui/labeled-slider.tsx` 가 풀어 준다.
- `Select` 의 항목은 빈 글자를 값으로 쓰지 못한다. 고르지 않은 상태로 다룬다. "없음" 은 다른 값을 쓰고 저장할 때 `null` 로 바꾼다. `SelectItem` 은 자식을 `span` 에 넣으므로 색 견본과 이름은 flex 인 `span` 으로 한 번 더 감싼다. `src/shared/ui/swatch-select.tsx` 가 그렇다.
- 색 견본의 두 색짜리 배경은 `style.background` 로 준다. 반대로 누르는 견본(`src/shared/ui/swatch-radio-item.tsx`)에는 `backgroundColor` 만 쓴다. `background` 는 `bg-clip-content` 를 풀어 초점 테두리와의 틈을 없앤다.

### 표시

- `Card` 에는 테두리, `CardHeader` 에는 아래 선이 있다. 선을 나누는 격자 안에서는 `border-0`, `border-b-0` 을 준다.
- `Badge` 는 세로 flex 안에서 가로로 늘어난다. `w-fit` 을 준다. `asChild` 가 없으므로 링크에는 `badgeVariants` 를 쓴다.
- `Empty` 와 `Item` 의 제목은 문자열만 받는다. `Empty` 의 제목은 `p` 라 화면 제목이 될 수 없다. 화면 전체의 안내는 `src/shared/ui/page-notice.tsx` 를 쓴다.
- `AlertTitle` 의 태그는 `h5` 로 고정돼 있다. 화면이나 구역의 제목으로 쓰면 제목 단계가 어긋난다.
- `Spinner` 는 스스로 `role='status'` 와 이름을 가진다. 이름이 있는 버튼 안에서는 `aria-hidden` 을 준다. 채운 버튼에서는 `text-current` 로 색을 맞춘다.
- `Toaster` 에 `toastOptions` 를 넘기면 Sharpening 의 모양이 통째로 사라진다. `richColors` 도 배경색을 덮으므로 쓰지 않는다.
- `MediaImage` 는 불러오기 전과 JavaScript 가 돌기 전에 투명하다. 서버 HTML 에서 바로 보여야 하는 그림에는 `img` 나 `next/image` 를 쓴다. 감싼 요소가 `div` 라 문단 안에 넣지 못한다. 비율은 `containerClassName` 으로 잡는다.
- `AvatarImage` 는 브라우저가 `src` 를 다 받은 뒤에야 그려서 서버 HTML 에 없다. `srcSet` 을 함께 주면 다른 크기를 한 번 더 받을 수 있으므로 알맞은 크기의 `src` 하나만 넘긴다. 예: `src/shared/blog/lib/image/create-avatar-image-src.ts`.
- `ImageLightbox` 는 `srcSet` 을 받지 않고 밀어서 넘기지 못한다. 작은 그림을 먼저 보이려면 `previewUrl`, 불러오는 중과 실패는 `status` 를 넘긴다.
- `VirtualScroll` 의 막대 길이는 첫 자식의 크기로 재므로 늦게 오는 내용은 요소 하나로 감싼다. 가로 목록을 마우스로 끌면 바로 다음 클릭 한 번을 막는다.
- 브라우저의 기본 스크롤 막대를 보이지 않는다(사용자 결정 2026-12-30). 스크롤되는 칸은 `overflow-y-auto` 대신 `src/shared/ui/scroll-frame.client.tsx` 의 `ScrollFrame` 으로 만든다. 크기와 `max-h-*` 는 `className`, 여백과 배치는 `contentClassName` 에 준다. 목록이 스스로 스크롤을 다루면 `viewportRef` 를 넘기고, 이벤트와 `role` 은 스크롤되는 요소에 붙는다.
- 스크롤되는 메뉴와 팝오버는 바깥을 `flex max-h-* flex-col p-0` 으로 두고 안에 `ScrollFrame contentClassName='p-1'` 을 넣는다. 바깥이 스크롤되면 막대도 함께 밀린다.
- 새 화면에서는 `VirtualScroll` 을 바로 쓰지 않는다. 이미 바로 쓴 곳은 막대가 같으므로 둔다. 창에는 `page-scroll-tools.tsx`, 칸에는 `ScrollFrame` 을 쓴다. 터치로 막대를 끌면 끊기고 목록이 늘면 튀어서 `scrollbar.client.tsx` 가 끄는 일을 대신한다. [기록](../bug/2026-12-28-page-scrollbar-touch-drag.md)
- `ScrollFrame` 의 막대는 스크롤되는 요소의 형제라 내용이 다시 그려져도 숨기는 타이머가 지워지지 않는다. 막대의 빈 자리는 누를 수 없어 줄 끝의 버튼을 가리지 않는다. 대신 빈 자리를 눌러 건너뛰지 못한다.
- 옆으로 넘치는 칸은 가로 막대의 자리 10px 을 아래에 둔다(`scrollbar-space.constant.ts`). 넘치지 않을 때, 터치 화면, 인쇄에서는 두지 않는다. `ScrollFrame` 은 스스로 두고, `Scrollbar` 를 직접 쓰면 그 부모에 `SCROLLBAR_SPACE_CLASS` 를 준다.
- `BarSheet` 의 내용이 시트를 채우고 스스로 스크롤하면(검색 칸 아래의 목록, 대화) `isFilled` 를 준다. 없으면 안쪽 목록이 줄지 않아 시트 전체가 스크롤된다.
- CodeMirror 처럼 스크롤되는 요소를 직접 만드는 편집기에는 `Scrollbar` 를 편집기의 형제로 두고 `targetRef` 에 그 요소를 넘긴다. 예: `src/widgets/keyboard-studio/json-editor/json-editor-panel.tsx`. 글 편집기 안에서는 `contenteditable=false` 인 요소로 감싼다. 메모의 표는 `src/features/memo/table/table-frame.tsx` 가 한다.
- `Textarea`, `Command`, `Combobox`, `DatePicker` 는 1.2.0 부터 안쪽 막대를 스스로 그린다. `ScrollFrame` 으로 감싸지 않는다. `Textarea` 는 막대를 그리는 요소를 바로 앞의 형제로 두고 CSS anchor 로 겹친다. 부모에서 첫 자식을 고르는 스타일은 이 요소에 걸리고, 부모가 스크롤되는 칸이면 `ScrollFrame` 처럼 `relative` 여야 막대가 칸 밖으로 나가지 않는다. 폭이 모자라면 옆으로 미는 막대(`BAR_SCROLL_CLASS`, `BarStrip`)와 옆으로 넘기는 사진 줄은 막대를 숨긴다.
- `ScrollArea` 의 안쪽은 `display: table` 이라 말줄임이 되지 않는다. 말줄임이 있는 목록은 `ScrollFrame` 을 쓴다.
- `ScrollbarToc` 는 창의 스크롤 막대 자리에 목차를 겹쳐 그린다. 본문 오른쪽에 `data-slot='scrollbar-toc-rail'` 인 빈 칸을 두고 그 칸에는 아무것도 넣지 않는다. 이 칸에 포인터를 올리면 목차가 펼쳐진다. `scrollOffset` 을 넘기면 스크롤 막대와 자리가 어긋난다. 1024px 미만과 터치 기기에서는 숨으므로 다른 목차를 함께 둔다. 예: `src/widgets/blog/post-detail/post-detail.tsx`.
- 말줄임하는 글자에 `leading-none` 을 주면 g, p, y 의 아래가 잘린다.
- 고정폭 글꼴에 한글을 넣으면 글자가 넓게 벌어진다. 숫자와 식별자에만 쓴다.

### 묶음 컴포넌트

통째로 쓰면 기능이 줄어드는 것이다. 공통 조각을 대신 쓴다.

| 컴포넌트 | 없는 것 |
| --- | --- |
| `Markdown` | 중첩 목록, 각주, HTML, 내부 링크의 화면 이동 |
| `Editor` | 붙여넣은 그림, 제목과 목록 버튼. `onUploadImage` 가 없으면 새로 고친 뒤 깨지는 임시 주소를 넣는다 |
| `CommentThread`, `LogFeed` | 답글, 실패했을 때 입력 보존, 그림 첨부. 비밀 댓글은 화면에서만 가리므로 서버가 본문을 보내지 않아야 한다 |
| `PostCard`, `LinkGroup` | `next/link` 이동 |
| `Sidebar` | 메뉴가 아닌 내용, 40px 보다 큰 바닥. 메뉴를 두 번 그린다. 1.2.1 부터 접어도 라벨을 지우지 않고 잘라서 가린다 |
| `MessageScroller` | 새 글을 따라가는 스크롤 |

## 클래스

- 상태 변형은 값까지 쓴다. `data-active:` 는 속성이 있기만 하면 맞아서 `data-active="false"` 도 켜진 모양이 된다. `data-[active=true]:`, `data-[state=open]:` 처럼 쓴다.
- `rounded-xs` 는 1px 이다. 컨트롤의 모서리는 `rounded-[var(--sp-radius-control)]` 이다. `shadow-2xs` 부터 `shadow` 까지는 그림자가 없다.
- 공유 그림과 `theme-color` 태그는 CSS 변수를 읽지 못해 neutral 토큰의 값을 hex 로 옮겨 적었다. `src/shared/lib/og/og-theme.constant.ts` 와 `src/shared/lib/seo/root-viewport.constant.ts` 다. Sharpening 의 색이 바뀌면 함께 고친다.
- neutral 팔레트의 `primary` 는 밝은 테마에서 거의 검정, 어두운 테마에서 흰색이다. 강조색은 `signal` 이다.
- 다른 패키지의 화면을 Sharpening 으로 바꿀 때는 이전 파일을 하나씩 열어 번역, 이름, 터치 영역, 스크롤 막대, 움직임을 옮겼는지 본다. 빠져도 타입 검사와 빌드는 통과한다.

아래 검색에서 새로 나온 것은 고치거나 이유를 확인한다. resume 의 본문 굵기, badge 의 예시, 사용자가 고른 색은 예외다.

```sh
rg -n "rounded-(md|lg|xl|2xl|3xl|full)|font-(bold|extrabold|black)|backdrop-blur|hover:border-foreground|scroll-mt-" src --glob '*.{ts,tsx}'
rg -n "data-(open|closed|checked|unchecked|selected|disabled|active|horizontal|vertical):" src --glob '*.{ts,tsx}'
rg -n "toastOptions|richColors" src
```
