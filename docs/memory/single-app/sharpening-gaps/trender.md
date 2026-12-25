# trender 의 Sharpening 미적용 목록

기준일: 2026-12-25. 항목 38개. 모든 파일을 읽어 찾고, 설치된 `@sharpening/core` 의 코드와 대조해 확인했다. 줄 번호는 `apps/` 의 원본 기준이다. 새 파일의 이름은 [구조 문서](../structure.md)의 이름표를 따른다. "바꿀 것" 이 [공통화 문서](../shared) 와 다르면 그 문서를 따른다.

2026-12-25 에 새 앱의 코드와 운영 빌드의 화면으로 38개를 모두 확인했다. "바꿀 것" 과 다르게 끝난 항목은 아래와 같다.

- `keyword-ranking.tsx`, `report-summary.tsx`: 홈에서 두 칸을 뺐다.
- `auth-nav.tsx`: hub 로그인으로 바뀌어 이름 입력이 없다.
- `bookmark-button.tsx`: 비로그인 행의 자리표시는 버튼이 아니라 누를 수 없는 그림이다. Tab 이 행마다 멈추지 않는다.

## `apps/trender/app/article/[id]/page.tsx`

- [x] 19행. notFound() 를 네 화면에서 부르지만(report/[id] 16행, vendor/[vendor] 13행, vendor/report/[kind] 12행) trender 에 not-found.tsx 가 없다. Sharpening 이 적용되지 않은 Next.js 기본 404 가 나온다.
    - 바꿀 것: blog 의 NotFoundPanel(Typography, Button)을 공용으로 올려 not-found.tsx 에서 쓴다. Empty 의 제목은 p 라서 페이지 제목에는 h1 을 직접 둔다(sharpening-components.md).
- [x] 48행. 본문을 전역 .prose 로 꾸민다. 같은 코드가 ContentView 에 있다.
    - 바꿀 것: blog 의 마크다운 렌더러(features/markdown)를 공용으로 올리고 HTML 입력을 받게 한다. content.ts 의 rehype-stringify 를 rehype-react 로 바꾸고 MARKDOWN_COMPONENTS 를 연결한 뒤 sp-prose 로 감싼다.
- [x] 50행. 본문이 없을 때 p 한 줄로 표시한다.
    - 바꿀 것: empty 의 Empty title='본문이 없습니다'. ContentView 를 함께 쓰면 그 안의 한 곳으로 합쳐진다.

## `apps/trender/app/globals.css`

- [x] 7행. 코드 색을 highlight.js 의 stackoverflow-dark 로 가져와 테마와 상관없이 어둡다.
    - 바꿀 것: 본문을 rehype-react 로 그리면 pre 를 CodeBlock 으로 바꾸고 이 import, rehype-highlight, highlight.js 를 함께 지운다. 문자열 HTML 을 유지하면 토큰(signal, success, warning, info, muted-foreground)으로 만든 hljs 규칙으로 바꾼다.
- [x] 7행. 코드 색을 highlight.js 의 stackoverflow-dark 테마로 칠한다. 색이 고정값이라 밝은 테마에서도 어두운 색이고 Sharpening 토큰을 따르지 않는다.
    - 바꿀 것: @sharpening/core/components/code-block 의 CodeBlock. text-signal, text-success 같은 토큰으로 칠한다. highlight.js 와 rehype-highlight 를 뺄 수 있다. 다만 강조 규칙이 언어 구분 없이 단순하므로 여러 언어의 기사로 화면을 확인한다.
- [x] 9행. .prose 규칙 약 95줄로 제목, 표, 인용, 목록을 전역에서 직접 꾸민다.
    - 바꿀 것: 공용 마크다운 렌더러의 요소별 컴포넌트(blog 의 MARKDOWN_COMPONENTS: CodeBlock, Table, 제목, 목록, 인용)와 sp-prose 로 옮기고 이 블록을 지운다.
- [x] 9행. 본문 스타일을 .prose 로 직접 만들었다. text-sm 과 text-foreground 는 sp-prose 에 있고 wrap-break-word 는 reset 의 html 규칙에서 상속된다.
    - 바꿀 것: @sharpening/css/components 의 sp-prose 클래스. blog 의 PostProse(widgets/post-prose/post-prose.tsx:10)와 같은 틀을 쓴다.
- [x] 23행. 모든 제목에 scroll-mt-14 를 준다. reset.css 가 html 에 헤더 높이만큼 scroll-padding-block-start 를 이미 넣어 여백이 겹친다.
    - 바꿀 것: 삭제. 헤더는 data-sticky-chrome='header' 를 이미 쓴다(widgets/layout/header.tsx:21).
- [x] 29행. h1, h2, h3 의 크기와 굵기를 직접 정한다. h4, h5, h6 에는 크기와 굵기 규칙이 없어 본문과 구분되지 않는다(11-39행).
    - 바꿀 것: 굵기와 자간은 sp-prose 의 h1-h6 규칙, 크기는 Sharpening Markdown 의 제목 단계(h1 text-xl, h2 text-lg, h3 text-base, h4 text-sm, h5 text-xs)를 따른다. blog 의 MarkdownHeading 을 공통으로 쓴다.
- [x] 42행. 문단 줄 높이와 간격을 leading-7 과 mt-4 로 직접 준다.
    - 바꿀 것: sp-prose 의 line-height 1.7 과 .sp-prose > * + * 의 1rem 간격. 값이 거의 같다.
- [x] 46행. 링크 밑줄 스타일을 직접 만들었다.
    - 바꿀 것: 공통 렌더러의 링크 컴포넌트(blog 의 features/markdown/markdown-link). Sharpening Markdown 의 링크와 같은 underline decoration-border underline-offset-4 다.
- [x] 50행. 이미지에 max-w-full h-auto 를 다시 준다. Tailwind 기본 스타일에 이미 있다.
    - 바꿀 것: 삭제하고 @sharpening/core/components/media-image 의 MediaImage 를 쓴다. 외부 이미지가 깨졌을 때 대체 문구(fallbackLabel)를 보여 줄 수 있다.
- [x] 54행. pre 배경과 글자가 토큰이 아닌 bg-neutral-900, text-neutral-100 이다.
    - 바꿀 것: bg-sidebar text-foreground. 7행의 highlight.js 테마를 토큰 규칙이나 CodeBlock 으로 바꾸는 작업과 한 번에 한다.
- [x] 54행. 코드 상자가 bg-neutral-900 과 text-neutral-100 고정색이라 밝은 테마에서도 검다. 코드는 pre-wrap 과 break-all 로 줄을 꺾는다(56행).
    - 바꿀 것: CodeBlock(border-border bg-sidebar text-foreground). 안에 VirtualScroll 이 있어 가로로 넘기므로 줄 꺾기와 넘침 방지 규칙이 필요 없다.
- [x] 61행. 인라인 코드 크기가 임의 값 text-[0.85em] 이다.
    - 바꿀 것: sp-prose 의 인라인 코드 규칙(0.875em, 1px 5px, 테두리, control 모서리)을 쓰고 60~62행을 지운다.
- [x] 61행. 인라인 코드의 배경, 여백, 크기(0.85em)를 직접 정한다.
    - 바꿀 것: components.css 의 .sp-prose code:not(pre code). 테두리와 0.875em 이 들어간다.
- [x] 65행. 인용을 왼쪽 선과 흐린 글자로 직접 그린다.
    - 바꿀 것: Sharpening Markdown 과 blog 의 인용 모양: border border-s-4 border-border bg-muted/30 px-3.5 py-2.5 text-xs text-muted-foreground. 공통 렌더러의 blockquote 로 둔다.
- [x] 69행. ul 과 ol 의 여백과 점을 직접 정한다(68-74행). 체크 목록은 처리하지 않는다.
    - 바꿀 것: 공통 렌더러의 목록: flex flex-col gap-1.5 ps-5 와 list-disc 또는 list-decimal. 체크 항목은 blog 의 MarkdownTaskCheckbox.
- [x] 77행. 표를 display: block 으로 바꿔 가로 스크롤을 만들고 칸마다 테두리와 짝수 줄 배경을 준다. thead 와 tbody 에 같은 규칙이 두 번 있다(76-102행).
    - 바꿀 것: @sharpening/core/components/table 의 Table, TableHeader, TableBody, TableRow, TableHead, TableCell. 바깥은 border border-border bg-card, 긴 글이 들어가는 칸은 whitespace-normal 로 둔다(blog 의 markdown-components.tsx 와 같다).

## `apps/trender/app/layout.tsx`

- [x] 35행. GoToTop 만 두어 문서 끝에서 버튼이 마지막 행을 가릴 수 있다.
    - 바꿀 것: go-to-top 의 GoToTopRail 을 main 바로 뒤에 둔다.

## `apps/trender/features/article/article-filter-bar.tsx`

- [x] 81행. 검색창이 HTML input 이고 포커스 테두리를 form 에 직접 그렸다(80행).
    - 바꿀 것: input 의 Input 에 className='h-full flex-1 rounded-none border-0 px-3' 를 준다. form 의 focus-within ring(80행)은 남긴다. 검색 폼은 blog 의 ArticleSearchForm(apps/blog/features/article-list/article-search-form.client.tsx 59~82행의 bar 배치)과 합쳐 공용으로 뺀다.

## `apps/trender/features/common/bar-link.tsx`

- [x] 13행. 선택 상태(bg-card, 아래 1px 선)를 임의 그림자 값으로 직접 그렸다. sp-tab 의 활성 모양과 같은 규칙이다(components.css 623~629행).
    - 바꿀 것: Link 에 className='sp-tab shrink-0' 와 data-active={isActive} 를 주고 aria-current 는 유지한다. TabsTrigger 는 role=tab 이라 이동 링크에 쓰지 않는다. 좌우 여백이 12px 에서 14px 로, 활성 굵기가 semibold 로 바뀐다.

## `apps/trender/features/common/bookmark-button.tsx`

- [x] 19행. 비로그인과 로딩 자리표시를 span 으로 만들고 버튼 크기(w-10, h-full)를 다시 적었다.
    - 바꿀 것: button 의 Button variant='ghost' size='bar-icon' disabled aria-hidden 에 className 을 넘긴다.

## `apps/trender/features/common/content-view.tsx`

- [x] 6행. 본문이 없을 때 p 한 줄로 표시한다.
    - 바꿀 것: empty 의 Empty title='본문이 없습니다'.
- [x] 7행. 리포트 본문을 전역 .prose 로 꾸민다. 리포트는 항상 마크다운이다.
    - 바꿀 것: Sharpening Markdown 대신 blog 의 unified 렌더러를 공용으로 올려 쓴다. 인용 링크([#n])는 그대로 동작한다.

## `apps/trender/features/common/document.tsx`

- [x] 12행. 상세 제목의 글자 규칙을 직접 적었다. text-2xl leading-tight font-semibold tracking-tight 가 Typography display 와 같다.
    - 바꿀 것: typography 의 Typography variant='display' className='wrap-break-word'(기본 태그 h1). sm 이상에서 text-3xl 로 커진다. blog 의 post-head.tsx 105행이 같은 방식이다.

## `apps/trender/features/common/page-bar.tsx`

- [x] 7행. 가로로 넘치는 페이지 막대도 기본 스크롤바를 쓴다. 필터와 검색창이 들어가 모바일에서 거의 항상 넘친다.
    - 바꿀 것: VirtualScroll orientation='horizontal'. select 와 input 위에서는 끌기를 시작하지 않으므로 필터 동작은 그대로다.

## `apps/trender/features/common/section.tsx`

- [x] 9행. 구획 머리를 직접 만들었다. 높이, 여백, 선이 @sharpening/css 의 sp-panel-header 와 같다.
    - 바꿀 것: header 의 클래스를 sp-panel-header 로 바꾼다. blog, trip 과 합치면 공용 SectionBar 안에서 이 클래스를 쓴다.
- [x] 13행. '더보기' 가 글자 크기만 한 직접 만든 링크라 누르는 영역이 좁다. 홈에 같은 이름의 링크가 세 개 있어 읽었을 때 구분되지 않는다.
    - 바꿀 것: button 의 Button asChild variant='ghost' size='bar-sm' 로 Link 를 감싸고 aria-label={`${title} 더보기`} 를 준다. blog 의 section-bar.tsx 51~60행과 같은 구성이다.

## `apps/trender/features/home/keyword-ranking.tsx`

- [x] 14행. 비율 막대를 span 과 inline width 로 직접 그렸다.
    - 바꿀 것: progress 의 Progress 에 aria-hidden, value={count}, max={maxCount}, className='h-2' 를 준다. 순위, 이름, 숫자가 있는 ol 은 그대로 둔다.

## `apps/trender/features/home/report-summary.tsx`

- [x] 15행. 배지, 한 줄 제목, 오른쪽 날짜로 된 행을 grid h-9 와 hover 색으로 직접 만들었다.
    - 바꿀 것: item 의 Item(leading=Badge, title, trailing=time)을 Link className='block' 안에 둔다. 행 사이 선은 li 가 그린다. 제목 굵기가 medium 으로 바뀐다.

## `apps/trender/features/home/vendor-summary.tsx`

- [x] 16행. 큰 숫자의 크기, 굵기, tabular-nums 를 클래스로 직접 정했다.
    - 바꿀 것: typography 의 Typography asChild variant='metric' 로 span 을 감싼다. 0 일 때 흐리게 하는 클래스는 남긴다. 줄 높이 32px, semibold 로 바뀐다.

## `apps/trender/lib/utils.ts`

- [x] 4행. cn 을 직접 만들었다. Sharpening 의 구현과 같다.
    - 바꿀 것: @sharpening/core/lib/cn 의 cn 을 쓰고 이 함수를 지운다. 같은 파일의 나머지 함수는 남긴다.

## `apps/trender/widgets/layout/auth-nav.tsx`

- [x] 63행. 이름 입력에 보이는 라벨이 없고 aria-label 과 placeholder 만 있다.
    - 바꿀 것: field 의 Field, FieldLabel(htmlFor)로 Input(id)을 감싸고 aria-label 을 뺀다. FieldError 는 빈 값 안내를 새로 넣을 때만 쓴다.

## `apps/trender/widgets/layout/header.tsx`

- [x] 22행. 가로로 넘치는 머리줄이 브라우저 기본 스크롤바를 쓴다. reset.css 는 html 과 body 의 스크롤바만 숨긴다. 스크롤바가 항상 보이는 환경에서는 40px 막대 안에 스크롤바가 끼어 글자를 가린다.
    - 바꿀 것: virtual-scroll 의 VirtualScroll orientation='horizontal' 로 안쪽을 감싼다(viewportClassName='flex h-full items-stretch'). 최소한 TabsList 와 같은 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden 을 준다.
- [x] 23행. 로고 링크를 클래스로 직접 만들었고 hover 와 안쪽 포커스 표시가 없다. 기본 포커스 선은 바깥 2px 에 그려져 overflow-y-hidden 인 머리줄에서 위아래가 잘린다(코드로 판단, 화면 확인은 하지 않음).
    - 바꿀 것: button 의 Button asChild variant='ghost' size='bar' className='border-e border-border text-sm font-semibold tracking-tight' 로 Link 를 감싼다.

## `apps/trender/widgets/vendor/vendor-sidebar.tsx`

- [x] 20행. lg 아래에서 가로 막대로 바뀌는 기업 메뉴도 기본 스크롤바를 쓴다.
    - 바꿀 것: 스크롤바 숨김 클래스([scrollbar-width:none] [&::-webkit-scrollbar]:hidden)를 주거나 VirtualScroll orientation='horizontal' 로 감싼다. lg 에서는 세로 배치와 overflow-visible 을 유지한다.
- [x] 26행. 사이드바 항목을 Link 와 긴 클래스로 직접 만들었다. 높이, 활성색, 굵기가 SidebarNavItem 과 같다.
    - 바꿀 것: sidebar 의 SidebarNavItem asChild isActive={pathname === href} className='shrink-0 max-lg:h-full' 로 Link 를 감싼다. 바깥 nav 와 aria-label='기업' 은 그대로 둔다.
