# Sharpening 컴포넌트를 쓸 때 주의할 점

기준은 `@sharpening/core` 와 `@sharpening/css` 1.1.0 이다. 버전을 올리면 이 문서의 제약이 남아 있는지 먼저 확인한다.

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
- reset 이 `scroll-behavior: smooth` 를 걸므로 `html` 에 `data-scroll-behavior='smooth'` 가 필요하다. 없으면 Next 가 화면을 옮길 때 경고한다.
- reset 을 쓰면 글자 기본 크기가 12px 이고 문서의 스크롤 막대가 숨는다. 창이 스크롤되는 화면에는 `src/shared/ui/page-scroll-tools.tsx` 를 한 번 둔다. 문서 끝의 버튼 자리는 `GoToTopRail` 이 맡는다. 세로 flex 의 마지막 자식으로 둔다.
- 위에 붙는 머리말에는 `data-sticky-chrome='header'` 를 준다. 없으면 머리말 안의 버튼에 초점이 갈 때 문서가 스크롤된다. 제목으로 이동할 때의 여백은 reset 의 `scroll-padding` 이 정하므로 `scroll-mt-*` 를 더하지 않는다.
- 토큰은 글꼴의 이름만 정하고 파일을 싣지 않는다. 글꼴은 `src/shared/styles/fonts.css` 와 사이트의 layout 이 싣는다.
- `TooltipProvider`, `Toaster`, `LocaleProvider` 는 `SiteProviders` 에 한 번만 둔다.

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

- `DialogContent`, `AlertDialogContent`, `PopoverContent` 에는 안쪽 여백이 없다. 머리와 바닥 밖의 본문은 `p-4` 로 감싸고, 길어질 수 있으면 `min-h-0 overflow-y-auto` 를 함께 준다.
- 본문이 없는 `AlertDialog` 는 머리의 아래 선과 바닥의 위 선이 겹쳐 2px 이 된다. `src/shared/ui/confirm-dialog.tsx` 가 머리의 선을 뺀다.
- `AlertDialogAction` 은 누르는 즉시 닫히고 늘 위험 모양이다. 요청이 끝날 때까지 기다리려면 `ConfirmDialog` 를 쓴다.
- 창과 메뉴는 `body` 에 붙는다. 화면 안쪽 요소에 준 CSS 변수와 클래스를 물려받지 못하므로 함께 쓸 값은 `:root` 나 `body` 에 둔다.
- `PopoverContent` 는 대화상자 역할인데 제목 컴포넌트가 없다. `aria-label` 을 준다.
- `Popover` 에 anchor 가 없다. 누른 자리에 띄우려면 `radix-ui` 의 `Popover.Anchor` 를 감싼다. 예: `src/shared/calendar/ui/pointer-popover-anchor.tsx`.
- `DropdownMenu` 와 `ContextMenu` 에는 하위 메뉴와 위험 항목 모양이 없다. 선택지가 적으면 같은 메뉴에 라디오로 펼치고, 위험 항목은 `src/shared/ui/action-menu.tsx` 처럼 글자색을 준다.
- `ContextMenuTrigger` 는 `asChild` 가 없으면 `span` 으로 감싸 배치가 깨진다. 안쪽 요소가 `contextmenu` 의 전파나 기본 동작을 막으면 메뉴가 열리지 않는다.
- `Drawer` 는 아래쪽에만 붙고 닫기 버튼을 끌 수 없다. 옆에서 나오는 창은 `Sheet` 를 쓴다.
- `NavigationMenu` 의 창은 `body` 에 붙지 않아 가로로 스크롤되는 머리말 안에서 잘린다.

### 버튼과 고르기

- `Button` 은 안의 그림에 `display: block` 과 14px 를 준다. 숨기려면 `hidden!`, 크기를 바꾸려면 `size-*` 클래스를 쓴다. 그림의 `size` 속성은 듣지 않는다. 메뉴 항목, 툴팁, `Toggle`, `Badge` 는 클래스를 줘도 정해진 크기다.
- 작은 그림 버튼은 터치 화면에서 누르는 영역이 가운데 44px 로 넓어진다. `after:-inset-x-1` 처럼 위치를 덮으면 치우친다. 이웃과 겹치면 간격을 벌리거나 너비만 줄인다. 같은 영역이 필요한 다른 요소는 `src/shared/constants/touch-target.ts` 와 `relative` 를 함께 쓴다.
- `ToggleGroup` 은 `overflow-hidden` 이다. 넓힌 터치 영역과 줄어든 뒤쪽 항목이 잘린다. 고른 항목을 다시 누르면 빈 문자열이 온다.
- `Toggle` 의 기본 모양은 테두리가 있는 `outline` 이다. 도구 모음에서는 `variant='default'` 를 쓴다.
- `Combobox` 는 받은 항목만 거르고 `value` 와 `label` 만 받는다. 여러 개 고르기, 새로 만들기, 개수가 필요하면 `src/features/option-combobox/option-combobox.tsx` 를 쓴다.
- `PaginationPrevious` 와 `PaginationNext` 는 자식이 둘이라 `asChild` 를 받지 못한다. `Paginator` 의 링크는 `a` 라서 문서를 새로 연다. 쪽 이동은 `src/shared/ui/page-nav.tsx` 를 쓴다.
- `Slider` 는 세로 스크롤을 막는다. `src/shared/ui/labeled-slider.tsx` 가 풀어 준다.

### 표시

- `Card` 에는 테두리, `CardHeader` 에는 아래 선이 있다. 선을 나누는 격자 안에서는 `border-0`, `border-b-0` 을 준다.
- `Badge` 는 세로 flex 안에서 가로로 늘어난다. `w-fit` 을 준다. `asChild` 가 없으므로 링크에는 `badgeVariants` 를 쓴다.
- `Empty` 와 `Item` 의 제목은 문자열만 받는다. `Empty` 의 제목은 `p` 라 화면 제목이 될 수 없다. 화면 전체의 안내는 `src/shared/ui/page-notice.tsx` 를 쓴다.
- `Spinner` 는 스스로 `role='status'` 와 이름을 가진다. 이름이 있는 버튼 안에서는 `aria-hidden` 을 준다. 채운 버튼에서는 `text-current` 로 색을 맞춘다.
- `Toaster` 에 `toastOptions` 를 넘기면 Sharpening 의 모양이 통째로 사라진다. `richColors` 도 배경색을 덮으므로 쓰지 않는다.
- `MediaImage` 는 불러오기 전과 JavaScript 가 돌기 전에 투명하다. 서버 HTML 에서 바로 보여야 하는 그림에는 `img` 나 `next/image` 를 쓴다. 감싼 요소가 `div` 라 문단 안에 넣지 못한다. 비율은 `containerClassName` 으로 잡는다.
- `AvatarImage` 는 `src` 만 미리 받은 뒤에 그린다. 서버 HTML 에는 그림이 없다. 정적 그림은 `srcSet` 대신 `create-avatar-image-src.ts` 처럼 두 배 크기의 주소 하나를 넘긴다.
- `ImageLightbox` 는 `srcSet` 을 받지 않고 밀어서 넘기지 못한다. 작은 그림을 먼저 보이려면 `previewUrl`, 불러오는 중과 실패는 `status` 를 넘긴다.
- `VirtualScroll` 은 다시 그릴 때마다 막대를 숨기는 타이머를 지운다. 막대가 뜬 순간 화면이 다시 그려지면 다음 스크롤까지 남을 수 있다. 길이는 첫 자식의 크기로 재므로 늦게 오는 내용은 요소 하나로 감싼다. 가로 목록을 마우스로 끌면 바로 다음 클릭 한 번을 막는다.
- `ScrollArea` 의 안쪽은 `display: table` 이라 말줄임이 되지 않는다. 말줄임이 있는 목록은 `overflow-y-auto` 나 `VirtualScroll` 을 쓴다.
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
| `Sidebar` | 메뉴가 아닌 내용, 40px 보다 큰 바닥. 메뉴를 두 번 그린다 |
| `MessageScroller` | 새 글을 따라가는 스크롤 |

## 클래스

- 상태 변형은 값까지 쓴다. `data-active:` 는 속성이 있기만 하면 맞아서 `data-active="false"` 도 켜진 모양이 된다. `data-[active=true]:`, `data-[state=open]:` 처럼 쓴다.
- `rounded-xs` 는 1px 이다. 컨트롤의 모서리는 `rounded-[var(--sp-radius-control)]` 이다. `shadow-2xs` 부터 `shadow` 까지는 그림자가 없다.
- neutral 팔레트의 `primary` 는 밝은 테마에서 거의 검정, 어두운 테마에서 흰색이다. 강조색은 `signal` 이다.
- 다른 패키지의 화면을 Sharpening 으로 바꿀 때는 이전 파일을 하나씩 열어 번역, 이름, 터치 영역, 스크롤 막대, 움직임을 옮겼는지 본다. 빠져도 타입 검사와 빌드는 통과한다.

아래 검색에서 새로 나온 것은 고치거나 이유를 확인한다. resume 의 본문 굵기, badge 의 예시, 사용자가 고른 색은 예외다.

```sh
rg -n "rounded-(md|lg|xl|2xl|3xl|full)|font-(bold|extrabold|black)|backdrop-blur|hover:border-foreground|scroll-mt-" src --glob '*.{ts,tsx}'
rg -n "data-(open|closed|checked|unchecked|selected|disabled|active|horizontal|vertical):" src --glob '*.{ts,tsx}'
rg -n "toastOptions|richColors" src
```
