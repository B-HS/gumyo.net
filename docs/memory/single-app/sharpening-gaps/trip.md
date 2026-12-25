# trip 의 Sharpening 미적용 목록

기준일: 2026-12-25. 항목 228개. 모든 파일을 읽어 찾고, 설치된 `@sharpening/core` 의 코드와 대조해 확인했다. 줄 번호는 `apps/` 의 원본 기준이다. 새 파일의 이름은 [구조 문서](../structure.md)의 이름표를 따른다. "바꿀 것" 이 [공통화 문서](../shared) 와 다르면 그 문서를 따른다.

## `apps/trip/app/[locale]/(public)/developers/page.tsx`

- [x] 21행. 작은 제목을 p 와 font-mono text-2xs tracking-widest uppercase 로 직접 꾸몄다
    - 바꿀 것: Typography variant='eyebrow' className='font-mono'
- [x] 21행. 작은 머리 문구를 font-mono text-2xs tracking-widest 조합으로 직접 만들었다
    - 바꿀 것: Typography variant='eyebrow' 를 쓴다
- [x] 22행. h1 에 text-4xl, sm:text-6xl 을 썼다. Sharpening 글자 크기 토큰은 2xl 까지라 Tailwind 기본값이 적용된다
    - 바꿀 것: Typography variant='display' className='max-w-3xl' (기본 태그 h1)
- [x] 23행. 머리 설명을 p 와 text-base text-muted-foreground 로 직접 꾸몄다. 54행의 시작하기 설명도 p 와 text-sm text-muted-foreground 다
    - 바꿀 것: Typography variant='doc' className='max-w-2xl text-muted-foreground' (54행은 max-w-2xl 없이). doc 은 text-sm leading-6 이고 기본 태그가 p 다
- [x] 37행. 37~50행의 카드 세 개를 section 과 bg-card, h2, p 로 직접 만들었다
    - 바꿀 것: Card className='gap-2 border-0 p-6' 안에 Typography asChild variant='h3' 로 h2 를 감싸고, 설명은 Typography variant='doc' className='text-muted-foreground'
- [x] 40행. 40, 45행의 코드 한 줄을 code 와 bg-muted p-3 으로 직접 꾸몄다
    - 바꿀 것: Typography variant='code' className='p-3 text-xs' (40, 45행)
- [x] 53행. 제목을 h2 와 text-2xl font-semibold 로 직접 꾸몄다
    - 바꿀 것: Typography variant='h2'
- [x] 55행. curl 예시를 pre 와 code 로 직접 만들어 복사 버튼이 없다
    - 바꿀 것: 제약. 지금은 pre 를 유지하고 클래스만 CodeBlock 과 맞춘다: overflow-x-auto border border-border bg-sidebar p-3 font-mono text-2xs. Sharpening CodeBlock 에 복사 문구 속성이 생기면 CodeBlock(code, language='bash', showLineNumbers={false})으로 바꾼다
- [x] 55행. curl 예시를 pre 와 code 로 직접 그린다. 40행과 45행의 코드 칸도 같다
    - 바꿀 것: CodeBlock 이 맞지만 복사 버튼 문구가 한국어로 고정돼 있다(internal/code-block-copy.client.js). Sharpening 에 문구 속성을 추가한 뒤 바꾸고, 그전까지는 제약으로 둔다
- [x] 60행. 60~67행의 안내 두 칸도 div 와 bg-card, h2, p 로 직접 만들었다
    - 바꿀 것: Card className='gap-2 border-0 p-6' 안에 Typography asChild variant='h3' 로 h2 를 감싸고, 설명은 Typography variant='doc' className='text-muted-foreground'

## `apps/trip/app/[locale]/(public)/login/page.tsx`

- [x] 29행. 머리글 높이를 3rem 으로 적었다. 실제 머리글은 h-header-mobile 과 md:h-header(토큰 2.5rem, 2.75rem)라 맞지 않는다
    - 바꿀 것: min-h-[calc(100dvh-var(--sp-dim-header-height-mobile))] md:min-h-[calc(100dvh-var(--sp-dim-header-height))]. 세 페이지가 같으므로 AuthCard 바깥 틀 하나로 묶는다

## `apps/trip/app/[locale]/(public)/signup/page.tsx`

- [x] 25행. 머리글 높이를 3rem 으로 적었다
    - 바꿀 것: min-h-[calc(100dvh-var(--sp-dim-header-height-mobile))] md:min-h-[calc(100dvh-var(--sp-dim-header-height))]. 공통 틀로 묶는다

## `apps/trip/app/[locale]/(public)/verify-email/page.tsx`

- [x] 20행. 머리글 높이를 3rem 으로 적었다
    - 바꿀 것: min-h-[calc(100dvh-var(--sp-dim-header-height-mobile))] md:min-h-[calc(100dvh-var(--sp-dim-header-height))]. 공통 틀로 묶는다
- [x] 30행. h2 를 text-sm font-semibold 로 직접 꾸몄다
    - 바꿀 것: Typography asChild variant='h3' 안에 h2

## `apps/trip/app/[locale]/(shell)/s/[slug]/opengraph-image.tsx`

- [x] 25행. 공유 이미지의 색을 #f6f6f3, #171717, #5b5b5b, #777 로 직접 적었다(25, 26, 36, 38, 40행). trip 이 쓰는 neutral 배경(oklch 0.955 0 0, hex 로 #f0f0f0)과 다르고 blog 의 공유 이미지 색과도 다르다. ImageResponse 안이라 Sharpening 컴포넌트와 CSS 변수를 쓸 수 없는 제약이 있다
    - 바꿀 것: apps/blog/features/og/og-theme.constant.ts 의 OG_THEME.COLOR 와 create-og-image-response.ts 를 여러 사이트가 쓰는 레이어(src/features/og)로 옮겨 trip 도 쓴다. 색은 Sharpening 토큰을 hex 로 옮긴 상수로 관리한다. twitter-image.tsx 는 이 파일을 다시 내보내므로 함께 바뀐다

## `apps/trip/app/[locale]/layout.tsx`

- [x] 50행. themeColor 에 --sp-background 값을 복사해 적었다(50, 51행). 지금은 neutral 토큰과 같지만 토큰이 바뀌면 어긋난다. meta 태그라 CSS 변수는 쓸 수 없다
    - 바꿀 것: neutral 팔레트용 테마 색 상수 하나를 shared 에 두고 blog 와 trip 이 함께 쓴다. warm 을 쓰는 scan-cropper 는 따로 둔다

## `apps/trip/app/[locale]/not-found.tsx`

- [x] 15행. 작은 제목을 span 과 text-2xs 로 직접 꾸몄다
    - 바꿀 것: Typography variant='micro'
- [x] 16행. 제목과 설명을 h1, p 와 클래스로 직접 꾸몄다. Empty 는 제목이 p 라 페이지 제목에 쓸 수 없는 제약이 있다(sharpening-components.md). 하지 않음: 모든 사이트가 공통 안내 조각(PageNotice)의 모양을 쓴다
    - 바꿀 것: Typography variant='h1' className='text-balance' 와 Typography variant='doc' className='text-muted-foreground' (16, 17행)

## `apps/trip/app/globals.css`

- [x] 14행. 제약: --seam 을 직접 만들었다. --sp-border 는 어두운 테마에서 반투명이라 gap-px 격자가 겹치면 선이 진해진다(docs/memory/sharpening-components.md)
    - 바꿀 것: 유지한다. 같은 격자를 쓰는 사이트가 늘면 공통 토큰으로 올린다
- [x] 15행. --content-max-width: 80rem 은 app/[locale]/(shell)/s/[slug]/page.tsx:56 한 곳만 쓴다. 나머지 화면은 같은 값인 max-w-7xl 을 쓴다
    - 바꿀 것: 변수를 지우고 그 화면도 max-w-7xl 로 바꾼다
- [x] 28행. html 의 scroll-behavior: smooth 를 직접 선언한다. 하지 않음: trip 은 reset 을 가져오지 않기로 정했다
    - 바꿀 것: @sharpening/css/reset 의 같은 규칙(reset.css:14)을 쓰고 지운다. reset 의 모션 줄이기 블록을 trip 에서 어떻게 할지 먼저 정한다
- [x] 31행. button 과 role=button 의 cursor: pointer 를 직접 선언한다. 하지 않음: trip 은 reset 을 가져오지 않기로 정했다
    - 바꿀 것: reset.css:56~60 의 같은 규칙을 쓰고 지운다. reset 은 role=button 을 :disabled 대신 aria-disabled 로 구분한다
- [x] 31행. 버튼의 cursor 규칙이 @sharpening/css/reset 과 같다. reset 을 가져오지 않는 이유는 모션 줄이기 규칙이다(제약, ADR-0042)
    - 바꿀 것: trip 에서는 유지한다. Sharpening 이 모션 규칙을 별도 파일로 나누면 reset 을 가져오고 이 규칙을 지운다
- [x] 35행. 모든 a 에 밑줄 간격과 줄바꿈을 전역으로 준다
    - 바꿀 것: 전역 규칙을 지운다. 줄바꿈은 reset 의 overflow-wrap: break-word 로 받고, 밑줄이 필요한 링크에만 underline-offset-4 를 준다
- [x] 42행. RICH_TEXT_CLASS(shared/constant/rich-text.ts:1)가 가리키는 .rich-text 전역 선택자로 본문을 꾸미고, 글자 크기를 1.125rem·1rem·0.8125rem 으로 직접 적었다(49·54·81·88행 부근).
    - 바꿀 것: 제약: markdown 과 editor 는 문자열만 받아 Tiptap 문서를 그릴 수 없다. .rich-text 전역 선택자를 class 상수로 옮겨 본문과 편집기가 함께 쓰고, 값은 Sharpening Markdown 에 맞춘다. h2 는 text-lg, h3 은 text-base 에 font-semibold tracking-tight, 인라인 코드는 border bg-muted font-mono, 링크는 text-foreground underline decoration-border, 인용은 border-s-4 bg-muted/30. 코드 글자 0.8125rem 은 맞는 토큰이 없으므로 text-xs 로 정하거나 Markdown 처럼 0.875em 을 쓴다. iidx-rank 의 rich-text-typography 를 그대로 가져오지 않는다.
- [x] 42행. .rich-text 의 줄 간격 1.7 과 블록 간격(42~47)이 .sp-prose 와 겹친다
    - 바꿀 것: RICH_TEXT_CLASS 를 sp-prose 를 포함한 공통 본문 클래스로 바꾼다. 글자 크기 --sp-text-sm, 줄 간격 1.7, 블록 간격 1rem 을 sp-prose(components.css:860~868)에서 받는다
- [x] 42행. .rich-text 의 줄 간격 1.7, 제목 굵기, 글자색, 코드 글꼴이 Sharpening 의 .sp-prose 와 겹친다. Markdown 컴포넌트는 Markdown 문자열만 받아 HTML 본문에는 쓸 수 없다
    - 바꿀 것: @sharpening/css/components 의 .sp-prose 를 바탕으로 쓰고 목록, 인용, 이미지, iframe 규칙만 공통 리치 텍스트 CSS 에 남긴다. iidx-rank 의 prose 와도 하나로 맞춘다
- [x] 48행. h2 와 h3(48~57)의 글자 크기, 굵기를 숫자로 적었다
    - 바꿀 것: 굵기와 자간은 .sp-prose h2, h3 에서 받고, 크기만 var(--sp-text-lg) 와 var(--sp-text-base) 로 남긴다
- [x] 48행. .rich-text 의 제목 크기와 굵기를 1.125rem, 1rem, 600 으로 직접 적었다(48~57행)
    - 바꿀 것: var(--sp-text-lg), var(--sp-text-base), var(--sp-weight-semibold) 를 쓴다
- [x] 74행. blockquote 가 배경만 있고 Sharpening 의 인용 모양과 다르다
    - 바꿀 것: Markdown 컴포넌트의 인용 모양에 맞춘다: 1px var(--sp-border) 테두리, 왼쪽 4px, 안쪽 여백 10px 14px. sp-prose 에는 blockquote 규칙이 없어 공통 본문 CSS 에 둔다
- [x] 79행. 인라인 code 의 크기 0.8125rem 은 토큰에 없는 값이고 테두리와 배경이 없다
    - 바꿀 것: 규칙을 지우고 .sp-prose code:not(pre code)(components.css:881~888)를 쓴다
- [x] 81행. 코드 글자 크기 0.8125rem 이 Sharpening 글자 단계에 없다. 88행도 같다
    - 바꿀 것: var(--sp-text-xs) 를 쓴다. 본문 안의 짧은 코드는 .sp-prose code 규칙(0.875em)에 맡긴다
- [x] 83행. pre 의 배경, 여백, 글자 크기를 직접 정했다. 0.8125rem 은 토큰에 없다
    - 바꿀 것: .sp-code-block(components.css:717~728)과 같은 값으로 맞춘다: 배경 --sp-sidebar, 1px --sp-border, 여백 12px, 글자 --sp-text-xs, 줄 간격 1.5. 정화한 HTML 이라 클래스를 붙일 수 없으면 공통 본문 CSS 에서 pre 에 준다
- [x] 90행. 본문 링크의 밑줄이 글자색과 같다. Sharpening 의 링크는 밑줄이 --sp-border 이고 hover 에서 진해진다
    - 바꿀 것: color: var(--sp-foreground), text-decoration-color: var(--sp-border), hover 에서 var(--sp-foreground). .sp-btn[data-variant='link'] 와 Markdown 컴포넌트의 링크와 같다
- [x] 108행. 제약: 인쇄 문서의 색과 글꼴(108~125)을 직접 적었다. 인쇄 결과를 이전과 같게 두기로 한 결정이 있다(apps/trip/docs/acknowledge/0042-sharpening-design-system.md:21)
    - 바꿀 것: 값은 유지한다. --sp-* 를 덮어쓰는 방식이라 안쪽 컴포넌트는 그대로 Sharpening 을 쓴다
- [x] 108행. 인쇄용 색 #171717, #6b6b6b, #d6d4cf, #f3f2ee, #fff 를 직접 적었다. 인쇄 문서는 이전과 같게 두기로 했다(제약, ADR-0042). print-css-contract.test.ts:10~12 가 값을 고정한다
    - 바꿀 것: 제약으로 기록하고 유지한다. 바꾸려면 밝은 테마 토큰을 쓰고 테스트의 기대값도 함께 고친다
- [x] 147행. 화면 미리 보기의 종이 그림자를 rgb 값으로 적었다
    - 바꿀 것: box-shadow: var(--sp-shadow-md)
- [x] 147행. 인쇄 미리보기 종이의 그림자를 rgb 로 직접 적었다
    - 바꿀 것: var(--sp-shadow-md) 를 쓴다. 인쇄할 때는 240행처럼 none 을 유지한다
- [x] 207행. 인쇄할 때 밝은 상태 색과 차트 색 8개(207~214)를 다시 적었다. --sp-success 를 뺀 7개는 tokens.css 의 밝은 테마 값과 같다
    - 바꿀 것: trip-print-surface 요소에 data-theme='light' 를 주고 7줄을 지운다. --sp-success 는 밝은 테마의 oklch(0.56 0.155 158) 과 달라, 인쇄 색을 그대로 두려면 이 줄만 남긴다. 어두운 테마의 화면 미리 보기 색도 인쇄와 같아진다
- [x] 208행. 인쇄 때 --sp-warning, --sp-destructive, --sp-info, --sp-chart-1·3·4·5 를 손으로 덮어쓴다(208~214행). 값이 Sharpening 밝은 테마 토큰과 같다
    - 바꿀 것: .trip-print-surface 요소에 data-theme='light' 를 주고 이 줄들을 지운다. --sp-success(207행)만 밝은 테마 값과 다르므로 남길지 정한다

## `apps/trip/features/app-shell/mobile-top-bar.tsx`

- [x] 21행. Button size='icon-sm'(28px)에 size-8 을 덮어 32px 로 만들었다.
    - 바꿀 것: Button size='icon' 을 쓰고 className 에서 size-8 만 지운다.

## `apps/trip/features/app-shell/nav-item.tsx`

- [x] 33행. 사이드바 메뉴 줄을 Link 와 직접 적은 클래스로 만들었다. 글자 크기(text-sm)와 초점 표시(ring-3)가 Sharpening 의 메뉴 줄(text-xs, h-9)과 다르다.
    - 바꿀 것: @sharpening/core/components/sidebar 의 SidebarNavItem 에 asChild, isActive, isCollapsed, icon 을 주고 자식으로 <Link href onClick>{label}</Link> 만 둔다. aria-current, 접힘 상태의 title 과 aria-label 은 SidebarNavItem 이 넣으므로 Link 에서 지운다. 미끄러지는 활성 배경을 유지하려면 className={cn('relative isolate', isActive && 'bg-transparent')} 를 주고, icon 안에 Icon 과 함께 motion.span(absolute inset-0 -z-10 bg-sidebar-accent, layoutId)을 넣는다.
- [x] 35행. 사이드 메뉴 항목의 높이, hover, focus, 활성 class 를 직접 적었다. nav-sub-item.tsx 와 nav-rail.tsx 도 같다. iidx-rank 는 같은 화면을 Sidebar 로 그린다
    - 바꿀 것: @sharpening/core/components/sidebar 의 메뉴 컴포넌트로 바꾸고, 우선 h-9 는 h-nav-item(2.25rem) 토큰으로 바꾼다. Sidebar 의 한국어 고정 이름은 알려진 제약이라 iidx 의 shared/ui/sidebar 처럼 감싼 컴포넌트를 공통으로 쓴다

## `apps/trip/features/app-shell/nav-rail.tsx`

- [x] 38행. 사이드바의 틀을 div 와 nav 로 직접 만들었다.
    - 바꿀 것: 제약: Sharpening Sidebar 에 문구 속성(접기·펼치기 버튼, 주 메뉴, 모바일 주 메뉴, 모바일 설명, 닫기)을 추가한 뒤 Sidebar(brand, footer, isCollapsed, onToggle, isMobileOpen, onMobileOpenChange, hasKeyboardShortcut)로 바꾼다. 그 전까지 틀은 직접 두고 안쪽 줄만 SidebarNavItem 으로 바꾼다.

## `apps/trip/features/app-shell/nav-sub-item.tsx`

- [x] 17행. 하위 메뉴 줄도 Link 와 직접 적은 클래스로 만들었다.
    - 바꿀 것: SidebarNavItem 에 asChild, isActive, className='h-8' 을 주고 자식으로 <Link href onClick>{label}</Link> 만 둔다. NavItem 과 이어지는 활성 배경 애니메이션을 유지하면 icon 에 motion.span 만 넣고 className 에 'relative isolate gap-0' 과 활성일 때 'bg-transparent' 를 더한다.

## `apps/trip/features/app-shell/public-footer.tsx`

- [x] 19행. 글자 링크를 Link 와 직접 적은 밑줄·초점 클래스로 만들었다.
    - 바꿀 것: <Button asChild variant='link' className='h-auto px-0'><Link href={DEVELOPERS_PATH}>…</Link></Button> 로 바꾸고 Link 의 직접 적은 클래스를 지운다.

## `apps/trip/features/app-shell/rail-favorite-item.tsx`

- [x] 19행. 즐겨찾기 줄을 Link 로 직접 만들었고 NavItem 과 활성 표시 방식도 다르다.
    - 바꿀 것: SidebarNavItem 에 asChild, isActive, isCollapsed, title='' 을 주고, icon 에 별 아이콘이나 코드 글자 span(aria-hidden, w-4 text-center font-mono text-2xs tracking-widest)을 넣는다. 자식은 <Link href onClick>{title}</Link> 이다. 접혔을 때의 Tooltip 은 그대로 감싼다.

## `apps/trip/features/app-shell/rail-favorites.tsx`

- [x] 22행. 묶음 제목을 h2 와 직접 적은 text-2xs 클래스로 만들었다.
    - 바꿀 것: <Typography variant='micro' asChild className='px-3 pb-1 normal-case'><h2>{t('nav.favorites')}</h2></Typography> 로 바꾼다.
- [x] 24행. 즐겨찾기가 없을 때의 안내 문구를 p 와 직접 적은 text-xs text-sidebar-foreground/60 으로 만들었다. 바로 위 22줄의 제목과 같은 종류다.
    - 바꿀 것: @sharpening/core/components/typography 의 Typography variant='muted' className='px-3 py-1' 로 바꾼다. muted 는 p 로 그려지고 text-xs text-muted-foreground 라 크기와 태그가 같고 색만 바뀐다.

## `apps/trip/features/app-shell/rail-header.tsx`

- [x] 20행. 사이드바 머리글을 직접 만들었다.
    - 바꿀 것: 제약: nav-rail.tsx 와 함께 Sidebar 의 brand 와 onToggle 로 바꾼다. 그 전에 Sharpening Sidebar 에 접기·펼치기 버튼 이름 속성이 필요하다.
- [x] 27행. Button size='icon-sm'(28px)에 size-8 을 덮어 32px 로 만들었다.
    - 바꿀 것: Button size='icon' 을 쓰고 className 에서 size-8 만 지운다.

## `apps/trip/features/app-shell/user-menu.tsx`

- [x] 43행. 메뉴 안에 div 와 Label, Switch 를 넣어 메뉴 항목이 아니다. 방향키로 갈 수 없다. 테마 줄(93줄)도 같다.
    - 바꿀 것: DropdownMenuCheckboxItem checked onCheckedChange 로 모션 줄이기를, DropdownMenuItem onSelect 로 테마 전환을 만든다. 메뉴를 열어 두려면 onSelect 에서 preventDefault 를 부른다.
- [x] 74행. 메뉴 버튼 모양을 클래스로 직접 만들고 포커스 링이 옛 shadcn 의 ring-3 이다(77줄).
    - 바꿀 것: DropdownMenuTrigger asChild 안에 Button variant='ghost' size='bar' className='h-9 w-full justify-start px-0' 를 둔다. 접힌 상태는 justify-center 를 유지한다. aria-label 은 그대로 넘긴다.

## `apps/trip/features/auth/auth-card.tsx`

- [x] 10행. border, bg-card, p-6 으로 카드를 직접 만들고 h1 과 p 의 글자 모양도 직접 정했다.
    - 바꿀 것: Card, CardHeader, CardDescription, CardContent, CardFooter. 제목은 Typography variant='h1'.

## `apps/trip/features/auth/legal-document.tsx`

- [x] 19행. 소개 문단에 글자 크기가 없어 16px 로 나오고 아래 문단(14px)과 다르다. h1 과 나머지 문단도 직접 만든 글자 모양이다(16, 17, 23줄).
    - 바꿀 것: 제목은 Typography variant='display'(지금과 같은 24px) 또는 'h1'(18px), 시행일은 'muted', 소개는 'doc', 항목 문단은 'doc' 에 className='text-muted-foreground'.

## `apps/trip/features/auth/login-form.tsx`

- [x] 54행. 비밀번호 보기 버튼을 relative 와 absolute 로 Input 위에 겹쳤다.
    - 바꿀 것: InputGroup 안에 Input 과 Button variant='ghost' size='icon-xs' className='my-auto me-1' 을 둔다. 가입 폼과 함께 PasswordInput 으로 뺀다.
- [x] 78행. 폼 전체 오류를 p role='alert' 로 직접 그렸다.
    - 바꿀 것: Alert variant='destructive' 와 AlertDescription. 가장 작은 변경은 이미 가져온 TranslatedFieldError message={errorMessage ?? undefined} 이다.
- [x] 78행. 서버 오류를 <p className='text-sm text-destructive' role='alert'> 로 직접 그린다. signup-form.tsx 163행도 같다
    - 바꿀 것: shared/ui/translated-field-error.tsx(Sharpening FieldError)에 메시지를 넘긴다
- [x] 88행. 소셜 로그인 안내 문단의 글자 모양을 직접 정했다. 94줄도 같다.
    - 바꿀 것: Typography variant='muted' className='text-center'.

## `apps/trip/features/auth/signup-form.tsx`

- [x] 76행. 비밀번호 보기 버튼을 겹쳐 그린 코드가 로그인 폼과 중복이다.
    - 바꿀 것: InputGroup 으로 만든 공통 PasswordInput. 보임 상태를 props(isVisible, onVisibleChange)로 받을 수 있게 한다.
- [x] 163행. 폼 전체 오류를 p role='alert' 로 직접 그렸다.
    - 바꿀 것: Alert variant='destructive' 와 AlertDescription 또는 TranslatedFieldError.

## `apps/trip/features/community/comment-form.tsx`

- [x] 31행. 제약: Textarea 에 테두리 없는 변형이 없어 rounded-none, border-0, 안쪽 ring 을 클래스로 덮었다. search-form 18줄의 Input 도 같은 방식이다.
    - 바꿀 것: Sharpening 에 flush 변형을 추가하거나 공통 래퍼(예: src/shared/ui 의 FlushTextarea, FlushInput)로 모은다.

## `apps/trip/features/community/comment-item.tsx`

- [x] 28행. 제약: 댓글을 직접 만들었다. Sharpening CommentThread 는 답글, 채택, 신고, 차단이 없고 문구가 한국어로 고정돼 있다.
    - 바꿀 것: CommentThread 로 바꾸지 않는다. blog, iidx-rank, trip 의 댓글을 src/features/comment 로 합치고 Avatar, Badge, Button, Textarea 를 쓴다.
- [x] 37행. 댓글 본문과 삭제된 댓글 안내(35줄)의 글자 모양을 직접 정했다.
    - 바꿀 것: 공통 댓글로 합칠 때 Typography variant='doc' 을 쓴다.

## `apps/trip/features/community/comment-list.tsx`

- [x] 42행. 빈 상태를 p 로 직접 만들었다. 같은 클래스 문자열이 post-list 14줄, post-lines 6줄, public-trip-grid 15줄, public-trip-lines 6줄에도 있다.
    - 바꿀 것: Empty title={emptyLabel} className='min-h-0'.

## `apps/trip/features/community/pagination-cells.tsx`

- [x] 21행. 페이지 이동을 nav 와 CellButton 으로 직접 만들었다.
    - 바꿀 것: Pagination variant='flush' className='h-10' aria-label={t('aria')}, PaginationContent, PaginationItem, PaginationLink asChild size='bar'. 첫 쪽과 끝 쪽은 PaginationItem 안에 Button variant='ghost' size='bar' disabled 를 둔다.
- [x] 21행. nav, CellButton, p 로 페이지 이동을 직접 조립했다. admin-reports-widget.tsx 72-85행에도 같은 마크업이 있다
    - 바꿀 것: @sharpening/core/components/pagination 의 Pagination(variant='flush'), PaginationContent, PaginationItem, PaginationLink(asChild). iidx board-pagination 처럼 이름은 aria-label 로 번역문을 넘긴다. Paginator 는 처음과 마지막 문구가 한국어로 고정돼 쓰지 않는다
- [x] 21행. 페이지 이동을 nav 와 CellButton 으로 직접 만들었다. iidx-rank 는 Sharpening Pagination 을 쓴다
    - 바꿀 것: Pagination variant='flush' 와 PaginationLink asChild 로 공통 컴포넌트를 만든다. Paginator 는 라벨이 한국어로 고정되고 Link 를 넣을 수 없어 쓰지 않는다. aria-label 은 속성으로 넘긴다

## `apps/trip/features/community/post-form.tsx`

- [x] 116행. 본문 오류를 p role='alert' 로 직접 그리고 번역하지 않는다.
    - 바꿀 것: FieldError id={BODY_ERROR_ID} className='bg-card p-3' 의 자식으로 translateMessage(t, bodyError) 를 넘긴다. 또는 TranslatedFieldError 에 id 와 className 속성을 추가한다.
- [x] 120행. 업로드 안내를 p 로 직접 그렸다.
    - 바꿀 것: FieldDescription className='bg-card p-3'.

## `apps/trip/features/community/post-header.tsx`

- [x] 23행. 글 제목 글자 모양을 text-2xl font-semibold 로 직접 정했다.
    - 바꿀 것: Typography variant='display' className='break-keep'.

## `apps/trip/features/community/post-line.tsx`

- [x] 18행. 링크의 outline 을 없애고 포커스를 bg-accent 로만 보인다. 마우스를 올린 모양과 같고 밝은 테마에서 카드(oklch 1)와 accent(oklch 0.97)의 차이가 거의 없다.
    - 바꿀 것: Sharpening PostCard 와 같이 focus-visible:before:ring-1 focus-visible:before:ring-inset focus-visible:before:ring-ring 을 준다.

## `apps/trip/features/community/post-lines.tsx`

- [x] 6행. 빈 상태를 p 로 직접 만들었다.
    - 바꿀 것: Empty title={emptyLabel} className='min-h-0'.

## `apps/trip/features/community/post-list.tsx`

- [x] 14행. 빈 상태를 p 로 직접 만들었다.
    - 바꿀 것: Empty title={emptyLabel} className='min-h-0'.

## `apps/trip/features/community/post-row.tsx`

- [x] 19행. 제약: 글 목록 칸을 직접 만들었다. Sharpening PostCard 는 a 태그로 고정이라 다국어 Link 를 넣을 수 없고 작성자, 좋아요 수, 댓글 수, 채택 표시가 없다.
    - 바꿀 것: PostCard 로 바꾸지 않는다. 게시판을 쓰는 사이트끼리 공통 목록 칸으로 합치고 Badge, Avatar, Typography 를 쓴다.
- [x] 27행. 발췌 문단 글자 모양을 text-xs text-muted-foreground 로 직접 정했다.
    - 바꿀 것: Typography variant='muted' className='truncate'.

## `apps/trip/features/community/public-trip-card.tsx`

- [x] 28행. 머리말 글자 모양을 font-mono text-2xs tracking-widest uppercase 로 직접 정했다. 30줄 h3 제목도 직접 정했다.
    - 바꿀 것: Typography variant='micro' className='truncate font-mono' 와 variant='h3' className='truncate'.
- [x] 29행. 링크의 outline 을 없애고 포커스를 bg-accent 로만 보인다. post-line 과 같은 문제다.
    - 바꿀 것: focus-visible:before:ring-1 focus-visible:before:ring-inset focus-visible:before:ring-ring.

## `apps/trip/features/community/public-trip-grid.tsx`

- [x] 15행. 빈 상태를 p 로 직접 만들었다.
    - 바꿀 것: Empty title={emptyLabel} className='min-h-0'.
- [x] 15행. 빈 상태를 bg-card p-6 text-center 문단으로 직접 그린다. comment-list.tsx 42행도 같다
    - 바꿀 것: @sharpening/core/components/empty 의 Empty title={emptyLabel}. 최소 높이 176px 이 기본이라 좁은 자리에는 min-h-0 을 준다

## `apps/trip/features/community/public-trip-line.tsx`

- [x] 15행. 링크의 outline 을 없애고 포커스를 bg-accent 로만 보인다. post-line 과 같은 문제다.
    - 바꿀 것: focus-visible:before:ring-1 focus-visible:before:ring-inset focus-visible:before:ring-ring.

## `apps/trip/features/community/public-trip-lines.tsx`

- [x] 6행. 빈 상태를 p 로 직접 만들었다.
    - 바꿀 것: Empty title={emptyLabel} className='min-h-0'.

## `apps/trip/features/community/report-dialog.tsx`

- [x] 52행. HTML label 을 썼다. 73줄도 같다.
    - 바꿀 것: Field 와 FieldLabel. 사유 칸은 Field data-invalid 와 SelectTrigger aria-invalid={error !== null} 도 함께 준다.
- [x] 72행. 오류를 p 로 그려 role='alert' 가 없고 번역 키가 그대로 나온다.
    - 바꿀 것: TranslatedFieldError message={error ?? undefined}.

## `apps/trip/features/community/report-row.tsx`

- [x] 34행. 신고 대상과 메모(35줄) 문단의 글자 모양을 직접 정했다.
    - 바꿀 것: Typography variant='doc' className='break-keep' 와 variant='muted' className='break-keep whitespace-pre-wrap'.

## `apps/trip/features/community/search-form.tsx`

- [x] 18행. Input 의 테두리만 없애고 rounded-none 을 빠뜨렸다. layout.tsx 가 data-radius='micro' 라서 2px 둥근 모서리 뒤로 bg-seam 이 보인다. 같은 방식인 comment-form 31줄에는 rounded-none 이 있다. 제약: Input 에 테두리 없는 변형이 없다.
    - 바꿀 것: rounded-none 을 넣고 comment-form 과 함께 공통 테두리 없는 입력칸을 쓴다.

## `apps/trip/features/editor/rich-editor-toolbar.tsx`

- [x] 183행. 켜짐 상태가 있는 도구 버튼을 CellButton 과 aria-pressed 로 직접 만들고 도구 모음 역할과 방향키 이동이 없다
    - 바꿀 것: iidx rich-text-toolbar-button.tsx 처럼 radix-ui Toolbar 안에 @sharpening/core/components/toggle(variant='default')과 Button, Separator 를 쓴다
- [x] 188행. 켜고 끄는 서식 버튼을 CellButton 과 aria-pressed 로 직접 만들었다.
    - 바꿀 것: Button variant='ghost' size='bar-icon' className='w-11' 에 aria-pressed 를 유지한다. 켜진 모양은 Sharpening Editor 의 도구 버튼(bg-foreground text-background)에 맞출지 시안에서 정한다. 도구줄에는 높이를 준다.

## `apps/trip/features/editor/rich-editor-url-dialog.tsx`

- [x] 43행. 필드 묶음을 div, Label, p 로 직접 만들었다. 오류 p(54줄)에 role 이 없다.
    - 바꿀 것: Field data-invalid, FieldLabel, FieldError.
- [x] 56행. 대화상자 버튼 줄을 div 로 만들어 다른 대화상자와 모양이 다르다.
    - 바꿀 것: DialogFooter. form 의 p-4 는 안쪽 div 로 옮기고 DialogFooter 는 form 안에 둔다.

## `apps/trip/features/editor/rich-editor.tsx`

- [ ] 18행. 편집 영역 포커스 표시가 옛 shadcn 의 ring-3 ring-ring/50 이다. Sharpening 은 안쪽 ring-1 이나 border-ring 을 쓴다.
    - 바꿀 것: focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring. 오류일 때 모양도 aria-invalid:ring-destructive 처럼 함께 준다.
- [x] 103행. 제약: Sharpening 에 파일 선택 컴포넌트가 없다. 숨긴 파일 입력과 ref, 값 비우기 코드가 profile-image-field 59줄, booking-attachments-field 114줄과 중복이다.
    - 바꿀 것: 숨긴 입력과 Button 을 묶은 공통 파일 선택 컴포넌트를 src/shared/ui 에 둔다.

## `apps/trip/features/editor/rich-text-content.tsx`

- [x] 12행. 본문 모양을 apps/trip/app/globals.css 의 전역 .rich-text 규칙이 정한다. 제목, 코드 글자 크기(0.8125rem 등)가 토큰이 아니다.
    - 바꿀 것: 규칙을 공통 rich-content 스타일로 옮긴다. h2 는 --sp-text-lg, h3 는 --sp-text-base 로 값 그대로 바꾸고 code 와 pre 의 0.8125rem 은 --sp-text-xs 또는 0.875em 으로 바꾼다. @sharpening/css/components.css 의 .sp-prose 를 바탕으로 쓸 수 있다.

## `apps/trip/features/intro/intro-cta.tsx`

- [x] 15행. 카드 테두리와 배경, 제목 글자 모양을 직접 만들었다.
    - 바꿀 것: Reveal 안에 Card 를 두고 Typography variant='h2', 'doc', 'muted' 를 쓴다.

## `apps/trip/features/intro/intro-features.tsx`

- [x] 21행. 기능 카드를 border 와 bg-card 로 직접 만들었다.
    - 바꿀 것: Reveal as='li' 안에 Card className='h-full', CardTitle, CardDescription.

## `apps/trip/features/intro/intro-hero.tsx`

- [x] 33행. 머리말 글자 모양을 직접 정했다. intro-section-heading 16줄과 중복이다.
    - 바꿀 것: FadeIn 에 className={typographyVariants({ variant: 'micro' })} 를 넘긴다.
- [x] 36행. h1 이 text-7xl(72px)이다. Sharpening 글자 토큰은 2xl 까지이고 모바일에서도 72px 로 고정이다.
    - 바꿀 것: TextReveal 에 className={typographyVariants({ variant: 'display' })} 를 넘긴다. 더 큰 글자가 필요하면 토큰을 추가한다.
- [x] 37행. 설명 문단과 지구본 안내(51줄)의 글자 모양을 직접 정했다. 설명은 intro-section-heading 18줄과 중복이다.
    - 바꿀 것: FadeIn 에 cn(typographyVariants({ variant: 'doc' }), 'max-w-prose text-muted-foreground') 와 typographyVariants({ variant: 'muted' }) 를 넘긴다.

## `apps/trip/features/intro/intro-how-it-works.tsx`

- [x] 20행. 단계 번호 표시를 span 에 배경과 크기를 줘 직접 만들었다.
    - 바꿀 것: Badge variant='secondary'.
- [x] 24행. 단계 제목과 설명(25줄)의 글자 모양을 직접 정했다. intro-features 23-24줄과 같은 문자열이다.
    - 바꿀 것: Typography variant='h3' 와 variant='doc' className='text-muted-foreground'.

## `apps/trip/features/intro/intro-section-heading.tsx`

- [x] 16행. 머리말, h2, 설명의 글자 모양을 직접 정했다(16-18줄).
    - 바꿀 것: Reveal 안에 Typography variant='micro', 'h2', 'doc'(className='max-w-2xl text-muted-foreground').

## `apps/trip/features/intro/intro-showcase.tsx`

- [x] 64행. 머리말, 제목(65줄), 진행 수(67줄), 메모(104줄), 시각(106줄)의 글자 모양을 직접 정했다.
    - 바꿀 것: Typography asChild variant='micro', variant='h3', variant='muted'.
- [x] 71행. 진행 막대로 직접 만든 AnimatedProgress(div role='progressbar')를 쓴다.
    - 바꿀 것: shared/ui/motion/animated-progress.tsx 안쪽을 Progress 로 바꾼다. 보이기 전에는 value 0, 보이면 목표 값을 주고 aria-label 과 aria-valuenow(목표 값)를 넘긴다.

## `apps/trip/features/profile/blocked-users-section.tsx`

- [x] 23행. 빈 상태를 p 로 직접 만들었다.
    - 바꿀 것: Empty title={tBlocked('empty')} className='min-h-10 p-3'.

## `apps/trip/features/profile/profile-header.tsx`

- [x] 34행. 이름 h1, 아이디(35줄), 소개(36줄)의 글자 모양을 직접 정했다. h1 클래스는 post-header 23줄과 같다.
    - 바꿀 것: Typography variant='display' className='break-keep' 와 variant='muted'.
- [x] 40행. 통계 이름과 값의 글자 모양을 직접 정했다(40-47줄).
    - 바꿀 것: Typography asChild variant='micro' 안에 dt, Typography asChild variant='submetric' className='font-mono' 안에 dd 를 둔다.

## `apps/trip/features/profile/profile-image-field.tsx`

- [x] 37행. 필드 이름을 p 로 그려 라벨과 연결되지 않는다.
    - 바꿀 것: FieldSet 과 FieldLegend 로 묶는다. FieldLabel htmlFor 를 쓰려면 파일 입력에도 disabled={!isUploadEnabled || isUploading} 을 준다.
- [x] 46행. 배너 미리보기 비율을 aspect-3/1 div 로 만들었다. 높이 제한이 없어 profile-header 와 달리 바꿀 수 있다.
    - 바꿀 것: div className='w-full max-w-160' 안에 AspectRatio ratio={3} className='bg-muted'.
- [x] 58행. 안내 문구를 p 로 직접 그렸다.
    - 바꿀 것: FieldDescription

## `apps/trip/features/seo/trip-public-summary.tsx`

- [x] 13행. 제목과 문단 글자 모양을 직접 정했다.
    - 바꿀 것: Typography asChild variant='h3' 안에 h2 id='public-trip-summary-heading' 을 둔다. 문단은 'doc' 에 text-muted-foreground, 목록 글자는 'muted'.

## `apps/trip/features/trip-editor/airport-combobox.tsx`

- [x] 35행. 제약: @base-ui/react 로 직접 만든 shared/ui/combobox 를 쓴다. Sharpening Combobox 는 문구가 한국어로 고정이고 항목을 value 와 label 로만 받는다(docs/memory/sharpening-components.md).
    - 바꿀 것: 그대로 둔다. 여러 사이트가 쓰면 src/shared/ui 의 공통 Combobox 로 옮긴다.

## `apps/trip/features/trip-editor/basics-form.tsx`

- [x] 111행. 제약: 날짜를 Input type='date' 로 받는다(111, 120, 153줄). Sharpening DatePicker 의 달력은 요일과 문구가 한국어로 고정이다.
    - 바꿀 것: 그대로 둔다. Sharpening Input 의 type='date' 를 쓴다.
- [x] 180행. 빈 상태를 p 로 직접 만들었다.
    - 바꿀 것: Empty title={t('destinationsEmpty')} className='min-h-0 p-3'.

## `apps/trip/features/trip-editor/booking-attachments-field.tsx`

- [x] 58행. 안내 문구를 p 로 직접 그렸다. 46줄의 개수 표시도 span 에 라벨 모양을 직접 줬다.
    - 바꿀 것: 58줄은 FieldDescription. 묶음은 FieldSet 의 첫 번째 직계 자식으로 FieldLegend(개수 문구)를 두고 버튼 줄을 그 아래로 내린다.
- [x] 104행. size='icon-xs' 가 이미 size-6, shrink-0 인데 className 으로 다시 준다.
    - 바꿀 것: className='mb-1' 만 남긴다.

## `apps/trip/features/trip-editor/bookings-form.tsx`

- [x] 81행. 빈 상태를 p 로 직접 만들었다.
    - 바꿀 것: Empty title={t('empty')} className='min-h-0 p-3'.

## `apps/trip/features/trip-editor/day-form.tsx`

- [x] 66행. 제약: 날짜를 Input type='date' 로 받는다.
    - 바꿀 것: 그대로 둔다. basics-form 과 같은 방식을 쓴다.

## `apps/trip/features/trip-editor/day-list.tsx`

- [x] 68행. 빈 상태를 p 로 직접 만들었다.
    - 바꿀 것: Empty title={t('empty')} className='min-h-0 p-3'.
- [x] 79행. HTML button 을 직접 꾸미고 ring-3 포커스 링을 썼다.
    - 바꿀 것: Button type='button' variant='ghost' size='bar' className='h-auto w-full min-w-0 justify-start gap-2 px-0'.
- [x] 109행. AlertDialogFooter 에서 취소는 AlertDialogCancel 인데 삭제는 CellButton 이라 두 버튼의 높이와 모양이 다르다.
    - 바꿀 것: AlertDialogAction disabled={isPending} onClick={handleDelete}.

## `apps/trip/features/trip-editor/editor-field.tsx`

- [x] 22행. 21줄의 gap-1.5 와 22줄의 text-xs font-medium 은 Field 와 Label 의 기본값과 중복이다. 라벨 색(text-muted-foreground)과 27줄 FieldError 의 text-xs 는 기본값을 덮어 로그인, 가입 폼의 라벨과 모양이 다르다.
    - 바꿀 것: 중복 클래스를 지우고 FieldLabel 과 FieldError 기본 모양을 쓴다.
- [x] 26행. 도움말을 p 로 직접 그렸다.
    - 바꿀 것: FieldDescription
- [x] 26행. 도움말을 text-xs text-muted-foreground 문단으로 직접 그린다
    - 바꿀 것: @sharpening/core/components/field 의 FieldDescription

## `apps/trip/features/trip-editor/editor-form.ts`

- [x] 22행. EDITOR_INPUT_CLASS 가 h-8 인데 Sharpening Input 의 기본 높이와 같아 모든 입력칸에서 중복이다.
    - 바꿀 것: 상수를 지우고 Input 기본값을 쓴다. font-mono 를 붙인 곳은 className='font-mono' 만 남긴다.

## `apps/trip/features/trip-editor/flights-form.tsx`

- [x] 81행. 빈 목록을 p 한 줄로 직접 그렸다. 같은 줄이 info-sections-form.tsx 62행, lodgings-form.tsx 73행, sidebar-form.tsx 72행에 있고 비슷한 것이 info-section-row.tsx 68행, members-panel.tsx 169행에 있다.
    - 바꿀 것: Empty(title 만, className='min-h-0 py-6'). info-sections-form 62, lodgings-form 73, sidebar-form 72행도 같다. info-section-row 68, members-panel 169행은 이미 카드 안쪽이라 Typography variant='muted' 로 둔다.
- [x] 220행. 공항 코드 자동 완성에 브라우저 datalist 를 쓴다(123, 172행의 list). 브라우저마다 모양이 다르고 ko 가 아니면 이름 없이 코드만 나온다.
    - 바꿀 것: Input 과 datalist 를 유지한다(제약). 바꾸려면 AirportCombobox 에 목록에 없는 코드 직접 입력을 먼저 넣는다. 지금은 223행 이름을 AirportCombobox 처럼 t('airportCode') 로 맞추는 정도만 한다.

## `apps/trip/features/trip-editor/kinds-form.tsx`

- [x] 110행. 목록 전체 오류를 p 와 text-destructive 로 직접 그려 role='alert' 가 없다.
    - 바꿀 것: FieldError className='bg-card p-3 text-xs' 에 translateMessage 결과를 자식으로 넘긴다.
- [x] 110행. 목록 전체 오류를 text-xs text-destructive 문단으로 직접 그리고 role=alert 가 없다
    - 바꿀 것: TranslatedFieldError(Sharpening FieldError)를 p-3 bg-card 로 감싼다
- [x] 151행. 색 선택 항목의 색 점이 보이지 않는다. Sharpening SelectItem 은 자식을 Radix ItemText(span)로 감싸기만 해서(select.js 13행) 빈 span 이 인라인이 되고 size-2 가 적용되지 않는다. 고른 값을 보여 주는 SelectValue 에도 같은 자식이 그대로 옮겨져 색 점이 없다.
    - 바꿀 것: 점과 이름을 <span className='inline-flex items-center gap-2'> 로 감싼다.
- [x] 182행. AlertDialogContent 바로 아래에 Select 를 여백 없이 두었다. Content 에는 안쪽 여백이 없고 Header 와 Footer 에만 있어 선택 상자가 대화상자 가장자리에 붙는다(sharpening-components.md 의 본문 p-4 규칙).
    - 바꿀 것: <div className='p-4'> 로 Select 를 감싼다.

## `apps/trip/features/trip-editor/members-panel.tsx`

- [x] 171행. 대기 중 초대 목록을 ul, li, span 으로 직접 배치했다.
    - 바꿀 것: 구성원 표(85-136행)와 같은 Table 로 그린다(이메일, 역할 Badge, 취소 Button). Item 을 쓰려면 ul, li 를 유지하고 li 안에 Item className='px-0 font-mono' 를 둔다.
- [x] 201행. 대화상자 확인 버튼에 줄 높이용 CellButton 을 썼다. 같은 앱의 다른 대화상자는 AlertDialogAction 을 쓰고, ADR-0042 도 대화상자 안에서는 Sharpening Button 을 쓰기로 했다.
    - 바꿀 것: AlertDialogAction disabled={isPending} onClick={handleRemove}

## `apps/trip/features/trip-print/trip-print-document.tsx`

- [x] 48행. 선과 배경 색을 border-foreground/15, /20, bg-foreground/15 로 직접 만들었다. 111, 141, 167, 180, 189, 223, 338, 358, 376, 430, 445, 543행도 같고 32행은 decoration-foreground/35 다. .trip-print-surface 가 인쇄용 선 색을 --sp-border 로 이미 지정한다(app/globals.css 110, 118행). (하지 않음: 인쇄 문서는 배치와 글꼴을 유지하기로 했다)
    - 바꿀 것: border-border, bg-border, decoration-border. /15 를 흰 바탕에 섞은 값은 #dcdcdc 이고 --sp-border 는 #d6d4cf 라 차이가 작다. ADR-0042 의 인쇄 색 예외를 바꾸는 결정에 함께 넣는다.
- [x] 50행. text-[9px] 를 직접 적었다. 113, 117, 121, 180, 193, 244, 296, 304, 308, 311, 350, 387, 431, 445, 530, 546, 582, 618행도 같다. ADR-0042 는 인쇄 배치를 이전과 같게 두기로 했지만 이 값은 토큰과 크기가 같다.
    - 바꿀 것: text-3xs
- [x] 50행. text-[9px] 를 직접 적었다. 113, 117, 121, 180, 193, 244, 296, 304, 308, 311, 350, 387, 431, 445, 530, 546, 582, 618행도 같다. ADR-0042 는 인쇄 배치를 이전과 같게 두기로 했지만 이 값은 토큰과 크기가 같다. (하지 않음: 인쇄 문서는 배치와 글꼴을 유지하기로 했다)
    - 바꿀 것: /45 부터 /65 까지는 text-muted-foreground 로 바꾼다. 207, 339행의 /35(장식 화살표, 날짜 번호)와 139행의 /75 는 따로 정한다.
- [x] 50행. text-[9px], text-[10px], text-[11px], tracking-[0.18em] 같은 임의 값이 반복된다(50, 62, 72, 98, 113행) (9px 만 text-3xs 로 바꿨다. 나머지는 하지 않음: 인쇄 문서는 배치와 글꼴을 유지하기로 했다)
    - 바꿀 것: text-3xs(9px), text-2xs(11px), --sp-tracking-eyebrow(0.16em)로 바꾼다. 10px 은 토큰이 없어 둘 중 하나로 정한다. 인쇄 전용 색(--trip-print-*)은 A4 흑백 출력을 위한 것이라 남긴다
- [x] 62행. 토큰에 없는 text-[10px] 를 38곳에서 쓴다(73, 75, 98, 129, 148, 161, 167, 197, 202, 212, 218, 225, 226, 228, 234-236, 271, 272, 306, 345, 346, 358, 381, 385, 417, 430, 461, 472, 488, 515, 548, 554, 558, 560, 565, 587행). 51행 text-[13px], 100행 text-[clamp(2rem,7vw,3.75rem)], 339행 text-3xl 도 토큰 밖이다. (하지 않음: 인쇄 문서는 배치와 글꼴을 유지하기로 했다)
    - 바꿀 것: 제약으로 둔다. 크기는 유지하고 .trip-print-surface 에 인쇄용 크기 변수를 두어 이름으로 쓴다. 토큰으로 맞추는 것은 ADR-0042 의 인쇄 예외를 바꾸기로 정한 뒤에 한다.
- [x] 72행. text-[11px] 를 직접 적었다. 104, 156, 294, 378행도 같다.
    - 바꿀 것: text-2xs
- [x] 98행. 작은 대문자 머리말의 자간을 0.3em, 0.18em(50), 0.12em(180), 0.25em(244, 530, 582, 618), tracking-wider(113, 117, 121, 350, 431행)로 제각각 적었다. Sharpening 에는 eyebrow 글자와 자간 토큰(0.16em)이 있다. (하지 않음: 인쇄 문서는 배치와 글꼴을 유지하기로 했다)
    - 바꿀 것: Typography variant='eyebrow' className='font-mono' 로 통일한다. 98행만 10px 이고 나머지는 9px 로 eyebrow 와 크기가 같다. ADR-0042 의 인쇄 예외를 바꾸는 결정이 필요하다.
- [x] 296행. 일정 종류 배지를 span 으로 직접 만들고 진한 색 견본 클래스(SCHEDULE_KIND_SWATCH_CLASS)를 배경으로 써서 글자색 대비가 정해져 있지 않다. 배경용 SCHEDULE_KIND_BADGE_CLASS(trip-viewer-kind.ts 4행)는 쓰는 곳이 없다. (배지 대신 공통 색 견본과 이름으로 바꿨다)
    - 바꿀 것: Badge className={cn('h-auto w-fit border-0 py-0.5 text-3xs whitespace-normal', SCHEDULE_KIND_BADGE_CLASS[kind.colorToken])}
- [x] 445행. 날짜별 요약 표를 span 과 grid 로 그려 표 구조가 없다. 화면용은 DaySummaryTable 이 Sharpening Table 로 그린다.
    - 바꿀 것: Table, TableHeader, TableRow, TableHead scope='col', TableBody, TableCell 에 text-3xs, p-1.5, whitespace-normal 을 준다. DaySummaryTable 을 재사용하려면 크기를 받는 속성을 먼저 추가한다.

## `apps/trip/features/trip-viewer/bookings-panel.tsx`

- [x] 40행. 진행률이 @/shared/ui/motion/animated-progress(div 와 motion.div)다. trip-sidebar.tsx 130행도 쓴다.
    - 바꿀 것: Progress value aria-label. trip-sidebar.tsx 130행도 같다. 들어올 때 차오르는 효과를 남기면 Progress 를 감싼 공통 컴포넌트로 둔다.
- [x] 58행. 체크 이름표가 label 요소다. isCheckable 이 false 면 htmlFor 가 가리키는 Checkbox 가 없는데도 cursor-pointer 로 보인다.
    - 바꿀 것: 체크할 수 있을 때는 Label className='block min-w-0 flex-1 cursor-pointer text-sm leading-snug break-keep', 아니면 h3 로 그린다.
- [x] 70행. 단독으로 놓인 외부 링크를 a 와 underline 으로 직접 꾸몄다. 106행과 trip-sidebar.tsx 82행도 같은 클래스 묶음이다.
    - 바꿀 것: 외부 링크 컴포넌트 하나로 모은다. 안은 Button variant='link' asChild className='h-auto shrink p-0 leading-normal whitespace-normal' 와 ExternalLinkIcon. 106행은 break-all 을 유지한다.

## `apps/trip/features/trip-viewer/day-panel.tsx`

- [x] 58행. 날짜 번호의 큰 숫자를 font-mono text-2xl leading-none font-medium tracking-tighter 로 직접 꾸몄다. 62행 제목만 목록에 있었다.
    - 바꿀 것: Typography asChild variant='metric' className='font-mono text-muted-foreground'. 굵기가 semibold, 줄 높이가 2rem 으로 바뀐다.
- [x] 62행. 제목 글자를 요소마다 직접 적었다. text-lg, semibold, tracking-tight 는 Typography h1, bookings-panel.tsx 34행과 info-panel.tsx 70행의 text-base 는 h2, info-panel.tsx 56행과 trip-empty-state.tsx 24행의 text-sm 은 h3 와 같은 크기다.
    - 바꿀 것: Typography asChild variant='h1' | 'h2' | 'h3' 안에 지금의 h2, h3 태그를 둔다.
- [x] 117행. 메모 입력의 이름표와 상태 문구를 div, label(118행), small(128행)로 직접 묶었다.
    - 바꿀 것: Field className='bg-card p-3', FieldLabel htmlFor, FieldDescription aria-live='polite'
- [x] 118행. 메모의 라벨과 저장 상태 문구를 label 과 small 로 직접 만들었다(118~130행)
    - 바꿀 것: Field, FieldLabel, FieldDescription 을 쓴다. 저장 상태의 aria-live 는 유지한다

## `apps/trip/features/trip-viewer/day-picker.tsx`

- [x] 107행. 좌우 넘기기 button 을 직접 만들었다. 147행도 같다. 클래스 문자열이 두 번 복사돼 있다.
    - 바꿀 것: CellButton isIcon (disabled, aria-label 유지). 147행도 같다.
- [x] 118행. 날짜 칸 button 의 배경, hover, focus, 활성 그림자를 직접 적었다. CellButton 의 aria-pressed 모양과 같은 값이다.
    - 바꿀 것: CellButton 에 aria-pressed, aria-controls, ref 를 그대로 주고 className='relative min-h-20 min-w-24 flex-1 snap-start flex-col items-stretch gap-1 px-3 py-2 text-start leading-normal' 만 남긴다.
- [x] 138행. 날짜 칸의 완료 비율 선을 span 너비로 직접 그렸다. duration-240 은 Sharpening 모션 토큰(최대 0.2s)에 없는 값이다.
    - 바꿀 것: Progress(value, aria-hidden, className='absolute inset-x-0 bottom-0 h-0.5 bg-transparent'). button 안에 div 를 두지 않으려면 span 을 유지하고 duration-200 으로만 맞춘다.
- [x] 158행. PopoverTrigger 안의 달력 열기 버튼을 button 으로 직접 만들었다.
    - 바꿀 것: PopoverTrigger asChild 안에 CellButton isIcon className='flex-col gap-0.5 text-muted-foreground hover:text-foreground'
- [x] 169행. 제약: @/shared/ui/calendar(react-day-picker) 를 쓴다. Sharpening Calendar 는 요일이 한국어로 고정이고 locale 과 disabled 속성이 없다(calendar.d.ts 2-7행, sharpening-components.md). (Sharpening Calendar 로 바꿨다)
    - 바꿀 것: 그대로 둔다(제약). Sharpening Calendar 에 locale 과 disabled 가 생기면 바꾼다.
- [x] 181행. 가로 스크롤 위치 표시선과 측정 코드(39-48, 86-97행)를 직접 만들었다. 183행도 duration-240 이다.
    - 바꿀 것: 181-187행만 VirtualScroll(mode='container', orientation='horizontal', isAlwaysVisible, targetRef=scrollRef)로 바꾼다. 스크롤 요소는 지금처럼 직접 두고 targetRef 로 넘긴다. canScrollPrev, canScrollNext 측정은 남기고 thumbStart, thumbSize 만 지운다.

## `apps/trip/features/trip-viewer/day-reference.tsx`

- [x] 20행. 제약: 이름과 값 목록을 dl 로 직접 그렸다. Sharpening LogInfoList 는 ul 이라 dt, dd 의미가 없어지고 값을 한 줄로 자른다(log-info-list.js 4-6행). 확인 사항의 값은 255자까지라 잘린다(trip-template.ts tripTemplateDayFactSchema).
    - 바꿀 것: dl 을 유지한다. LogInfoList 가 줄바꿈과 dl 을 지원하면 바꾼다.

## `apps/trip/features/trip-viewer/info-panel.tsx`

- [x] 27행. 제약: 문장 안의 링크가 className='underline' 인 a 다. day-panel.tsx 107행도 같다. Button link 는 shrink-0, whitespace-nowrap 이라 긴 문장 속에서 줄이 바뀌지 않는다. (ViewerLink 하나로 모았다)
    - 바꿀 것: 문장 속 링크는 a 를 유지하고 공통 본문 링크 클래스 하나로 맞춘다(제약). day-panel.tsx 107행도 같다.

## `apps/trip/features/trip-viewer/legend.tsx`

- [x] 13행. 제약: 종류 색 점과 이름을 직접 그린다. schedule-row.tsx 47-48, kinds-form.tsx 151-152, trip-print-document.tsx 156-157행도 같다. Sharpening Marker 의 tone 은 neutral, signal, success, warning, destructive 뿐이라(marker.js 3-9행) 종류 색 아홉 개 중 chart-1, chart-3, chart-4, chart-5, info 를 그릴 수 없다. 점 모양도 schedule-row 만 rounded-xs 라 서로 다르다.
    - 바꿀 것: Marker 에 색 속성이 생기기 전까지 종류 점 컴포넌트 하나(features/trip/schedule-kind-marker)로 모으고 모양은 Marker 와 같은 각진 점으로 맞춘다.

## `apps/trip/features/trip-viewer/schedule-row.tsx`

- [x] 19행. 모션 값이 토큰이 아니다. MOTION_FADE_DURATION 0.18 과 [0.4,0,0.2,1] 은 Sharpening 의 0.15s, cubic-bezier(0.2,0,0,1) 과 다르다. sortable-row.tsx 38행, view-tabs.tsx 39행도 같은 상수를 쓴다.
    - 바꿀 것: shared/lib/motion.ts 1-3행을 [0.2, 0, 0, 1], 0.15, 0.2 로 바꾼다. motion 은 CSS 변수를 숫자로 읽지 못하므로 값으로 적는다.
- [x] 77행. 일정 체크 이름표가 label 요소다. bookings-panel 58, day-panel 118행과 같은 종류인데 목록에 없었다.
    - 바꿀 것: @sharpening/core/components/label 의 Label 에 block, leading-normal, select-text 를 준다. 안에 제목과 메모가 여러 줄로 들어가므로 기본 flex 와 leading-none 을 되돌려야 한다.

## `apps/trip/features/trip-viewer/trip-sidebar.tsx`

- [x] 110행. 제목, 설명, 오른쪽 아이콘이 있는 링크 줄을 직접 만들었다. 키보드 초점이 배경색으로만 보이고 focus-visible 링이 없다.
    - 바꿀 것: 지금 구조를 공통 외부 링크 줄로 만들고 focus-visible:ring-1 ring-inset ring-ring 을 더한다. Item 은 쓰지 않는다.

## `apps/trip/features/trip-viewer/trip-visibility-toggle.tsx`

- [x] 26행. Switch 옆의 이름을 span 으로 두었다. 20행에 id 가 있지만 이를 가리키는 이름표가 없어 글자를 눌러도 바뀌지 않는다. info-section-row 54행과 share-panel 116행은 Label 로 연결했다.
    - 바꿀 것: Label htmlFor='trip-visibility-toggle' 로 바꾸고 aria-live 는 유지한다.

## `apps/trip/features/trip-viewer/view-tabs.tsx`

- [x] 24행. 보기 전환을 button 과 motion.span 으로 직접 만들었다. 활성 모양(bg-card, 아래 1px 전경색 그림자)이 Sharpening TabsTrigger 와 같다.
    - 바꿀 것: @sharpening/core/components/tabs 의 Tabs, TabsList, TabsTrigger, TabsContent. Tabs 는 widgets/trip-viewer/trip-viewer-widget.tsx 197행의 바깥 div 자리로 올리고, 240행 패널을 TabsContent 로 바꾼다. TabsList 는 className='h-auto border-b-0 bg-background'. TRIP_VIEW_PANEL_ID 는 지운다.

## `apps/trip/features/trips/country-combobox.tsx`

- [x] 6행. 제약: base-ui 로 만든 @/shared/ui/combobox 를 쓴다. Sharpening Combobox 는 문구가 한국어로 고정이고 항목 모양과 filter 를 바꿀 속성이 없다(combobox.d.ts 6-16행). (공통 option-combobox 로 합쳤다)
    - 바꿀 것: 그대로 두고 airport-combobox.tsx 와 공통 검색 선택 상자로 합친다(options, matchesQuery, 코드 표시, 빈 문구를 props 로 받음).

## `apps/trip/features/trips/trip-create-form.tsx`

- [x] 146행. 제약: 날짜 입력이 Input type='date' 다(151행도 같음). DatePicker 가 있지만 값이 Date 이고 내부 Calendar 의 요일이 한국어 고정이라 ko, ja, en 화면과 문자열 날짜 계약에 맞지 않는다. (Sharpening DatePicker 를 쓰는 DateInput 으로 바꿨다)
    - 바꿀 것: 네이티브 Input type='date' 유지(제약). 151행도 같다.

## `apps/trip/features/trips/trip-empty-state.tsx`

- [x] 21행. 빈 상태의 제목, 설명, 버튼 묶음을 직접 배치했다. (버튼은 시안대로 하나만 둔다)
    - 바꿀 것: 지구본 아래에 Empty title description action={버튼 두 개}

## `apps/trip/features/trips/trip-row.tsx`

- [x] 77행. 머리말 글자를 font-mono text-3xs tracking-widest uppercase 로 직접 꾸몄다.
    - 바꿀 것: Typography variant='eyebrow' className='truncate font-mono'
- [x] 78행. 행 전체를 덮는 링크가 outline-none 인데 focus-visible 링이 없다. 키보드 초점이 67행의 focus-within:bg-accent 배경색으로만 보이고, 행 안의 다른 버튼에 초점이 있을 때와 구분되지 않는다.
    - 바꿀 것: focus-visible:before:ring-1 before:ring-inset before:ring-ring 을 더해 Sharpening 의 안쪽 초점 링과 맞춘다.

## `apps/trip/features/trips/trip-stat-tiles.tsx`

- [x] 13행. 제약: gap-px 와 trip 전용 색 bg-seam 으로 칸 선을 그린다(trip-status-filter.tsx:17 도 같다). --sp-border 가 어두운 테마에서 반투명이라 겹친 선이 진해지는 문제로 직접 만든 토큰이다(sharpening-components.md). (제약으로 유지한다. 화면 규칙에 적었다)
    - 바꿀 것: 제약으로 유지한다. --seam 과 --color-seam(apps/trip/app/globals.css:14·24)을 합친 앱의 공용 전역 CSS 로 옮겨 토큰 하나로 쓰거나, Sharpening 에 불투명 선 토큰을 추가한다. --sp-background 를 바꾸는 요소(data-theme·data-palette 가 붙는 html)와 같은 곳에서 계산되게 둔다.
- [x] 15행. 타일 상자를 article 에 bg-card p-3 으로 직접 그리고 라벨과 숫자의 글자 class 를 손으로 적었다(15~20행). 숫자는 font-medium 이라 Sharpening 의 지표 글자(font-semibold tracking-tight)와 다르다. (공통 FactTiles 로 바꿨다)
    - 바꿀 것: card 의 Card className='h-full items-start justify-between gap-5 border-0 p-3', 라벨은 Typography variant='muted', 숫자는 Typography variant='metric' asChild 로 AnimatedNumber 를 감싼다. 값이 0 이면 Typography 에 className='text-muted-foreground' 를 넘겨 지금의 흐린 색을 유지한다.

## `apps/trip/features/trips/trip-status-filter.tsx`

- [x] 17행. 단일 선택 필터를 div role=group 과 aria-pressed 버튼(trip 자체 CellButton)으로 직접 만들었다(17~26행). 화살표 키 이동이 없다. (공통 SegmentedControl 로 바꿨다)
    - 바꿀 것: toggle-group 의 ToggleGroup type='single' variant='flush' 와 ToggleGroupItem. '전체'는 'all' 값으로 두고, onValueChange 에 빈 값이 오면 무시한다. aria-label 은 그대로 넘긴다. 승인된 모양을 지키려면 class 를 덮어써야 한다. 루트는 'gap-px border-s-0 bg-seam', 항목은 'min-h-10 border-e-0 bg-background px-3 text-xs hover:bg-muted data-[state=on]:bg-card data-[state=on]:text-foreground data-[state=on]:shadow-[inset_0_-1px_0_0_var(--sp-foreground)]'. overflow-visible 은 필요 없다.

## `apps/trip/features/trips/trip-table-head.tsx`

- [x] 12행. 열 제목 줄을 aria-hidden div 격자와 span 으로 만들어 표 의미가 없다. 목록 행(trip-row)과 격자 class 만 공유한다. (글자 크기, 굵기, 자간은 같다. 대문자로 바꾸지는 않는다)
    - 바꿀 것: Table 로 바꾸지 않는다. 격자와 aria-hidden 은 두고 열 제목 글자만 typography 의 Typography variant='micro'(asChild 로 span)로 바꾼다. TableHead 와 글자 class 가 같다(text-2xs font-medium tracking-[0.025em] uppercase, 흐린 글자색).

## `apps/trip/features/trips/trip-template-card.tsx`

- [x] 19행. 카드 제목·설명을 div·h3·p 에 class 로 직접 만들었다(19~23행). 제목은 font-medium 이라 CardTitle(font-semibold tracking-tight)과 다르다.
    - 바꿀 것: 21행 h3 을 card 의 CardTitle, 22행 p 를 CardDescription 으로 바꾼다. Card 와 CardFooter 는 쓰지 않고 바깥 div 와 버튼 배치는 그대로 둔다.

## `apps/trip/shared/lib/motion.ts`

- [x] 1행. 곡선 [0.4, 0, 0.2, 1], 페이드 0.18초, 막대 0.24초가 Sharpening 토큰(--sp-motion-ease-standard 는 0.2, 0, 0, 1, 페이드 0.15초, 막대 0.2초)과 다르다. 같은 화면의 ease-standard 클래스와도 어긋난다.
    - 바꿀 것: MOTION_EASE_STANDARD = [0.2, 0, 0, 1], MOTION_FADE_DURATION = 0.15, MOTION_BAR_DURATION = 0.2(1-3행). features/trip-viewer/day-picker.tsx:140, 183 의 duration-240 도 duration-200 으로 함께 맞춘다.

## `apps/trip/shared/ui/calendar.tsx`

- [x] 26행. react-day-picker 로 달력을 직접 만들었다. 제약: Sharpening Calendar 는 요일과 라벨이 한국어 고정이고 props 가 selected, defaultMonth, onSelect, className 뿐이라 locale 과 disabled 를 줄 수 없다(docs/memory/sharpening-components.md). day-picker.tsx 가 둘 다 쓴다.
    - 바꿀 것: 제약. 지금은 유지. Sharpening Calendar 에 locale, disabled(날짜 판정 함수), 라벨 속성이 생기면 교체한다.
- [x] 46행. 이전 달 버튼(45-49행)과 다음 달 버튼(50-54행)이 buttonVariants 의 기본 크기에 size-(--cell-size) p-0 을 덮어 아이콘 버튼을 만든다. icon 크기에 들어 있는 44px 터치 영역이 빠지고, 비활성 투명도도 50% 로 Sharpening 의 40% 와 다르다.
    - 바꿀 것: buttonVariants({ variant: buttonVariant, size: 'icon' }) 로 바꾸고 size-(--cell-size) p-0 을 지운다. icon 은 size-8 이라 크기가 같다. aria-disabled:opacity-50 은 aria-disabled:opacity-40 으로 맞춘다.
- [x] 68행. 요일 글자 크기가 임의 값 text-[0.8rem].
    - 바꿀 것: text-2xs
- [x] 71행. 주 번호 글자 크기가 임의 값 text-[0.8rem].
    - 바꿀 것: week_number(71행), week_number_header(70행), WeekNumber(110-116행), showWeekNumber 분기(74-76행)를 지운다. 남긴다면 text-2xs.
- [x] 90행. 고를 수 없는 날짜가 두 번 흐려진다. td 의 opacity-50 안에서 Sharpening Button 의 disabled:opacity-40 이 또 걸려 약 20% 가 된다. day-picker.tsx:174 가 여행 날짜 밖을 모두 disabled 로 두므로 달력 대부분이 이렇게 보인다.
    - 바꿀 것: disabled 클래스에서 opacity-50 을 지우고 Button 의 disabled:opacity-40 하나만 남긴다.
- [x] 136행. 날짜 버튼이 size='icon' 이라 터치 기기에서 44px ::after 터치 영역이 붙는다(button.js 의 ICON_TOUCH_TARGET). 날짜 칸은 32px 이고 서로 붙어 있어 영역이 가로 12px 겹친다. 뒤 칸이 위에 놓이므로 날짜의 오른쪽 가장자리를 누르면 다음 날짜가 눌린다. Sharpening Calendar 의 날짜 칸에는 이 터치 영역이 없다.
    - 바꿀 것: size='bar-icon' 으로 바꾸고 className 에 rounded-(--cell-radius) 를 더한다. 터치 영역 확장이 없고 1px 안쪽 포커스 링이 들어 있어 143행의 링도 함께 해결된다. 크기는 기존 size-auto w-full 이 덮는다.
- [x] 143행. 날짜 버튼 포커스가 shadcn 방식 ring-[3px] 와 ring-ring/50 이다. Sharpening 버튼은 테두리 색이나 1px 안쪽 링을 쓴다.
    - 바꿀 것: group-data-[focused=true]/day:border-ring, group-data-[focused=true]/day:ring-[3px], group-data-[focused=true]/day:ring-ring/50 을 지우고 focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring 을 쓴다. 136행을 size='bar-icon' 으로 바꾸면 이 링이 Button 에서 온다.
- [x] 143행. shadcn ghost 용으로 남은 dark:hover:text-foreground 가 선택된 날짜의 글자색을 덮는다. 이 선택자가 data-[selected-single=true]:text-primary-foreground 보다 명시도가 높다. 어두운 테마에서 선택한 날짜에 마우스를 올리면 흰 배경(--sp-primary 1.0) 위에 거의 흰 글자(--sp-foreground 0.961)가 된다.
    - 바꿀 것: dark:hover:text-foreground 를 지운다. Sharpening ghost 는 hover 에서 글자색을 바꾸지 않는다.

## `apps/trip/shared/ui/cell-button.tsx`

- [x] 8행. tone='primary' 가 variant='ghost'(19행) 위에 bg-primary text-primary-foreground hover:bg-primary/90 을 다시 적는다. Sharpening Button 의 variant='default' 와 같은 클래스라 값이 두 벌이다.
    - 바꿀 것: tone 이 primary 면 variant='default', 나머지는 variant='ghost' 를 넘기고 CELL_TONE_CLASS.primary 에는 disabled:bg-muted 만 남긴다.
- [x] 24행. 아이콘 칸을 size='bar' 에 w-11 px-0 을 덮어 만든다. Sharpening Button 에 size='bar-icon'(w-10, p-0)이 있다.
    - 바꿀 것: size={isIcon ? 'bar-icon' : 'bar'} 를 넘기고 px-0 은 지운다. w-11 은 유지한다(isIcon && 'w-11').

## `apps/trip/shared/ui/combobox.tsx`

- [x] 17행. base-ui 로 콤보박스를 직접 만들었다. 제약: Sharpening Combobox 는 빈 결과 문구가 한국어 고정이고 옵션이 value 와 label 뿐이다(docs/memory/sharpening-components.md). (공통 option-combobox 로 바꿨다)
    - 바꿀 것: 제약. 지금은 유지. Sharpening Combobox 에 빈 결과 문구, 항목 렌더, filter, id 와 aria-invalid, 값 지우기 속성이 생기면 교체한다.
- [x] 19행. Sharpening InputGroup 안의 입력칸을 직접 꾸몄다. 22행의 클래스가 Sharpening Input 의 배경, 여백, 글자 크기, placeholder, 비활성 모양을 손으로 옮긴 것이다. 같은 파일의 Trigger(27행)와 Clear(35행)는 render 로 Sharpening Button 을 쓴다.
    - 바꿀 것: ComboboxPrimitive.Input 에 render={<Input className='flex-1' />}(@sharpening/core/components/input)를 넘기고 22행의 className 과 20행의 data-slot 을 지운다. 테두리와 높이는 InputGroup 이 [data-slot=input] 으로 맞춘다.
- [x] 50행. 목록 팝업이 PopoverContent 와 같은 색, 테두리, 그림자를 쓰지만 열고 닫는 움직임이 없다. Sharpening 의 Popover 와 Combobox 는 animate-sp-overlay-in 과 animate-sp-overlay-out 을 쓴다(popover.js).
    - 바꿀 것: data-open:animate-sp-overlay-in data-closed:animate-sp-overlay-out 을 더한다. Base UI 팝업은 data-open 과 data-closed 를 붙이고, 유틸리티는 @sharpening/core/theme 에 있다.
- [x] 72행. 선택 표시가 size-3.5 에 글자색 그대로다. Sharpening Combobox 의 선택 표시는 size-3 text-signal 이다(combobox.js).
    - 바꿀 것: CheckIcon className='size-3 text-signal'.

## `apps/trip/shared/ui/motion/animated-progress.tsx`

- [x] 21행. div role='progressbar' 와 motion.div 로 진행 막대를 직접 만들었다. bg-foreground 채움, 높이 h-1.
    - 바꿀 것: @sharpening/core/components/progress 의 Progress 로 바꾼다. useInView(once) 로 value 를 0 에서 percent 로 바꾸되 aria-valuenow={Math.round(percent)} 와 aria-valuetext={`${Math.round(percent)}%`} 를 함께 넘긴다. aria-label={label}, className={cn('h-1', className)}. 쓰는 곳이 3곳이라 얇은 래퍼로 남긴다.

## `apps/trip/shared/ui/theme-toggle.tsx`

- [x] 31행. 아이콘 버튼의 설명을 브라우저 기본 title 로 보여 준다. 같은 앱의 다른 아이콘 버튼은 Sharpening Tooltip 을 쓴다(features/editor/rich-editor-toolbar.tsx, features/trip-editor/sortable-row.tsx).
    - 바꿀 것: @sharpening/core/components/tooltip 의 Tooltip, TooltipTrigger asChild, TooltipContent 로 감싸고 title 을 지운다. aria-label 은 유지한다. TooltipProvider 는 app/[locale]/layout.tsx:67 에 이미 있다.

## `apps/trip/shared/ui/three/trip-globe.tsx`

- [x] 147행. 툴팁을 div 와 bg-foreground, text-background 로 직접 그렸다. 제약: Sharpening Tooltip 은 트리거 요소에 붙는데 이 툴팁은 canvas 안의 포인터 위치를 따라간다.
    - 바꿀 것: 제약. 위치 계산은 유지하고 150행의 모양만 TooltipContent 에 맞춘다: rounded-[var(--sp-radius-control)] border border-border bg-popover px-2.5 py-1.5 text-2xs font-medium text-popover-foreground shadow-md. 152행의 text-background/70 은 text-muted-foreground 로 바꾼다.

## `apps/trip/shared/ui/translated-field-error.tsx`

- [x] 15행. FieldError 의 글자 크기를 text-xs 로 덮는다. calendar · blog · iidx-rank 는 기본 크기(text-2xs)를 써서 합치면 사이트마다 오류 글자 크기가 다르다. features/trip-editor/editor-field.tsx 27 도 같다.
    - 바꿀 것: field 의 FieldError 를 기본 크기로 쓰고 className 을 지운다. 번역한 문장을 자식으로 넘기는 방식은 제약이라 유지한다.

## `apps/trip/tests/app/boards-page.test.tsx`

- [x] 30행. 본문 최대 폭 max-w-7xl 을 테스트와 페이지(boards/page.tsx 21행), public-footer.tsx 15행에 각각 적었고 globals.css 15행에는 --content-max-width: 80rem 이 따로 있다
    - 바꿀 것: 공통 페이지 틀 컴포넌트 하나에서 폭 토큰을 쓰고, 테스트는 class 이름 대신 viewerId 전달과 틀 종류만 검사한다

## `apps/trip/tests/features/community/board-cells.test.tsx`

- [x] 36행. gap-px 와 bg-seam class 문자열을 검사해 직접 만든 격자선 토큰에 테스트가 묶여 있다. --seam 은 --sp-border 가 어두운 테마에서 반투명이라 둔 것으로 docs/memory/sharpening-components.md 에 적힌 제약이다
    - 바꿀 것: class 대신 navigation 역할과 링크 개수만 검사한다. --seam 은 제약으로 남기고 전역 토큰 한 곳에 정의해 모든 사이트가 같이 쓴다

## `apps/trip/tests/features/trip-editor/airport-combobox.test.tsx`

- [x] 6행. base-ui 로 만든 shared/ui/combobox 를 전제로 한다 (공통 option-combobox 로 바꿨다)
    - 바꿀 것: 제약. Sharpening Combobox 는 문구가 한국어로 고정돼 있고(docs/memory/sharpening-components.md) 비우기 버튼과 항목 렌더 함수가 타입에 없다. Sharpening 에 번역 문구와 비우기 속성이 추가되면 바꾼다

## `apps/trip/widgets/ai/ai-settings-widget.tsx`

- [x] 60행. 암호화를 쓸 수 없다는 안내와 저장 오류(61)를 bg-destructive/10 p 로 직접 그린다. role=alert 도 없다. (저장 오류는 알림으로 보인다)
    - 바꿀 것: 저장 오류(61)를 alert 의 Alert variant='destructive' className='rounded-none border-y-0 border-e-0' 과 AlertDescription 으로 바꾼다. 60 의 안내와 isConfigured prop 은 지금 쓰이지 않으니 옮길 때 지운다.

## `apps/trip/widgets/ai/ai-trip-assistant.tsx`

- [x] 105행. 섹션 제목을 h2 text-lg 와 p 로 직접 만들어 다른 화면의 섹션 제목(SectionBar, text-xs)과 크기가 다르다. 186 의 h3 도 같다.
    - 바꿀 것: 105-106 은 공통 SectionBar(title, description). 186-187 은 typography 의 Typography variant='h3' 과 variant='muted'.
- [x] 108행. Select 세 개(110 · 122 · 137)를 gap-px bg-seam 격자에 그대로 둔다. SelectTrigger 는 배경이 투명하고 테두리와 둥근 모서리가 있어 선 색이 칸 전체에 비친다. 보이는 이름표도 없다. 모델이 없을 때는 빈 목록만 열리고 번역 키 emptyModels 는 쓰이지 않는다. (이름표와 상자는 시안의 36px 막대로 바뀌었다)
    - 바꿀 것: 격자 칸을 bg-card p-3 으로 두고 field 의 Field · FieldLabel 과 SelectTrigger 를 넣는다. 모델이 없으면 Select 를 disabled 로 두고 FieldDescription 에 t('emptyModels') 를 보인다.
- [x] 141행. 추론 강도의 '사용 안 함' 을 SelectItem value='' 로 만든다. Radix Select 는 빈 문자열을 선택 전으로 보아, 골라도 '사용 안 함' 대신 자리표시 글자가 나온다.
    - 바꿀 것: select 의 SelectItem 에 'none' 같은 상수 값을 주고 보낼 때 null 로 바꾼다(72).
- [x] 151행. HTML label 과 text-xs font-medium 으로 입력 이름표를 직접 만든다.
    - 바꿀 것: field 의 Field 안에 FieldLabel htmlFor='ai-trip-prompt' 와 Textarea 를 둔다.
- [x] 168행. 작업 상태(대기 · 실행 · 완료)를 span 으로 그린다. 진행 표시가 없다. (시안의 공통 대화 목록이 진행과 실패를 보인다)
    - 바꿀 것: badge 의 Badge 에 className='w-fit self-center' 를 주고 done 은 success, failed 는 destructive, queued · running 은 secondary 로 나눈다. 상태를 감싼 요소에 role='status' 를 주고, 실행 중에는 spinner 의 Spinner 를 aria-hidden 으로 함께 둔다.
- [x] 170행. 오류를 text-destructive p 로 직접 그린다.
    - 바꿀 것: alert 의 Alert variant='destructive' 와 AlertDescription.
- [x] 174행. 대화 메시지를 div 와 p 로 직접 그려 사용자와 AI 가 작은 글자로만 구분된다.
    - 바꿀 것: message 의 Message 에 author={번역한 역할}, roleVariant={message.role}, timestamp={날짜 문자열}, className='whitespace-pre-wrap' 을 준다. 목록은 bg-card p-3 과 gap-3 으로 감싼다.

## `apps/trip/widgets/app-shell/app-shell.constant.ts`

- [x] 5행. 사이드바 너비 256 · 48 · 288(5-7)을 숫자로 적었다. Sharpening 토큰과 값이 같지만 토큰이 바뀌면 어긋난다.
    - 바꿀 것: motion.aside 의 숫자 너비를 없애고 aside 에 w-rail · w-rail-icon 과 transition-[width] duration-180 ease-standard 를 준다. 모바일 Sheet 는 w-(--sp-dim-sidebar-width-mobile) 를 쓴다. 5-7 과 9 의 상수를 지운다.

## `apps/trip/widgets/app-shell/app-shell.tsx`

- [x] 134행. 제약: 사이드바를 motion.aside 와 NavRail 로 직접 만들었다. Sharpening Sidebar 는 접기 버튼 · nav · 모바일 메뉴의 이름이 한국어로 고정돼 있어 ja · en 에서 쓸 수 없다(docs/memory/sharpening-components.md). (공통 app-shell 로 모았다)
    - 바꿀 것: 제약: Sharpening Sidebar 에 이름 속성을 추가한 뒤 바꾼다. 그전까지는 공통 셸 하나로 모으고 한국어 전용 사이트만 sidebar 의 Sidebar 를 쓴다. 메뉴 항목은 지금도 SidebarNavItem asChild 로 바꿀 수 있다.

## `apps/trip/widgets/app-shell/locale-switcher.tsx`

- [x] 33행. 언어 목록을 DropdownMenuItem 으로 그려 지금 고른 언어가 메뉴에 표시되지 않는다. features/app-shell/user-menu.tsx 98 은 같은 선택에 라디오 항목을 쓴다.
    - 바꿀 것: dropdown-menu 의 DropdownMenuRadioGroup value={locale} 과 DropdownMenuRadioItem. 두 곳을 공통 언어 선택으로 합친다.

## `apps/trip/widgets/auth/verify-email-widget.tsx`

- [x] 41행. 메일을 보냈다는 안내를 p role=status 로 직접 그리고 실패 안내는 없다.
    - 바꿀 것: 성공은 alert 의 Alert variant='success' role='status' 와 AlertDescription, 실패는 Alert variant='destructive'. 실패 상태와 실패 문구 번역 키를 새로 만든다.

## `apps/trip/widgets/community/admin-reports-widget.tsx`

- [x] 45행. 조회 오류와 다시 시도 버튼을 div 와 p 로 직접 만든다. comments-widget.tsx 148-153 과 같은 코드다.
    - 바꿀 것: features/trips/trip-error-state.tsx 를 문구를 props 로 받는 공통 오류 상태로 옮겨 쓴다. empty 의 Empty 에 role='alert', title, action(outline Button)을 준다.
- [x] 52행. 불러오는 중을 글자만 있는 p 로 그린다.
    - 바꿀 것: skeleton 의 Skeleton 행을 role='status' 요소로 감싸고 sr-only 로 t('loading') 을 남긴다. Spinner 를 쓰면 label={t('loading')} 을 넘긴다.
- [x] 52행. 불러오는 중과 빈 목록(52-54행)을 같은 문단 class 로 직접 그린다
    - 바꿀 것: 불러오는 중은 @sharpening/core/components/skeleton 또는 spinner, 빈 목록은 Empty
- [x] 54행. 빈 목록을 가운데 정렬 p 로 그린다.
    - 바꿀 것: empty 의 Empty title={t('empty')}.
- [x] 73행. 페이지 이동을 nav 와 CellButton 으로 직접 만든다. features/community/pagination-cells.tsx 와도 겹친다.
    - 바꿀 것: 공통 페이지 이동 하나를 만든다. pagination 의 Pagination variant='flush'(aria-label 번역)와 PaginationContent · PaginationItem 안에서 PaginationLink asChild size='bar' 로 button 또는 next-intl Link 를 감싼다. PaginationPrevious · PaginationNext 는 쓰지 않는다.

## `apps/trip/widgets/community/comments-widget.tsx`

- [x] 148행. 댓글 조회 오류와 다시 시도를 div 와 p 로 직접 만든다. 댓글 목록 자체는 제약이다. Sharpening CommentThread 는 답글 · 채택 · 신고 속성이 없고 문구가 한국어로 고정돼 있다.
    - 바꿀 것: 공통 오류 상태(empty 의 Empty, role='alert', action). 댓글 목록은 공통 features/comment 를 만들고 CommentThread 는 쓰지 않는다.
- [x] 157행. 불러오는 중 문구를 emptyLabel 로 넘겨 로딩과 빈 목록이 같은 가운데 정렬 p 로 나온다(features/community/comment-list.tsx 42).
    - 바꿀 것: 로딩은 skeleton 의 Skeleton 행(role='status' 와 sr-only 문구), 빈 목록은 empty 의 Empty title 로 나눈다.

## `apps/trip/widgets/developer-api/developer-api-settings.tsx`

- [x] 64행. 토큰 폐기 확인에 브라우저 window.confirm 을 쓴다.
    - 바꿀 것: alert-dialog 로 만든 공통 ConfirmDialog 를 쓴다. 폐기할 토큰 id 를 상태로 두고 제목 t('revoke'), 설명 t('revokeConfirm'), 취소 common.actions.cancel 을 넘긴다. 처리 중에는 버튼을 비활성으로 둔다.
- [x] 64행. 토큰 폐기 확인에 window.confirm 을 쓴다
    - 바꿀 것: @sharpening/core/components/alert-dialog 의 AlertDialog 를 쓴다. 버튼 문구는 번역해 자식으로 넘긴다
- [x] 81행. 이름표를 HTML label 로 감싸고 글자 모양을 직접 준다. 108 의 만료일도 같다.
    - 바꿀 것: field 의 Field 와 FieldLabel htmlFor. 108 의 만료일도 같다.
- [x] 81행. 라벨, 입력창, 묶음 제목, 오류 문구를 label, fieldset, legend, p 로 직접 만들었다(81~125행)
    - 바꿀 것: Field, FieldLabel, FieldSet, FieldLegend, FieldError 를 쓴다. FieldError 에는 번역한 문장을 자식으로 넘긴다
- [x] 93행. 권한 묶음을 HTML fieldset · legend 와 체크박스 label(95-106)로 직접 만든다.
    - 바꿀 것: field 의 FieldSet · FieldLegend, 체크박스 줄은 label 의 Label className='w-fit font-normal'.
- [x] 122행. 오류를 p role=alert 로 직접 그린다.
    - 바꿀 것: alert 의 Alert variant='destructive' 와 AlertDescription.
- [x] 128행. 한 번만 보이는 토큰을 section · strong · code · 복사 버튼으로 직접 만든다. (공통 issued-secret 으로 모았다)
    - 바꿀 것: alert 의 Alert variant='warning' 안에 AlertTitle · AlertDescription 을 두고, 그 아래에 input 의 Input readOnly(aria-label 번역)와 지금의 복사 Button 을 둔다. CodeBlock 은 쓰지 않는다.
- [x] 143행. 토큰이 없을 때를 p 로 그린다.
    - 바꿀 것: empty 의 Empty title={t('empty')}.
- [x] 146행. 토큰 목록 행을 div 로 직접 만들고 상태(153)를 span 으로 그린다.
    - 바꿀 것: item 의 Item className='border-b-0' 에 title={token.label}, description={토큰 앞뒤 자리}, trailing={Badge 와 폐기 Button} 을 준다. Badge 는 사용 중 success, 폐기됨 secondary.

## `apps/trip/widgets/profile/username-change-widget.tsx`

- [x] 45행. HTML label 과 text-xs font-medium 으로 이름표를 직접 만든다.
    - 바꿀 것: field 의 Field 와 FieldLabel htmlFor='username-change'. 오류는 TranslatedFieldError 를 유지한다.

## `apps/trip/widgets/trip-editor/trip-editor-widget.tsx`

- [x] 59행. 불러오기 실패 화면을 div · 아이콘 · p 로 직접 만든다. trip-viewer-widget.tsx 181 은 같은 상황에서 Empty 를 쓴다.
    - 바꿀 것: empty 의 Empty className='flex-1', icon, title={t('loadFailed')}, description={t('requestFailed')}.

## `apps/trip/widgets/trip-viewer/trip-viewer-widget.tsx`

- [x] 229행. 완료 숨기기를 CellButton 과 aria-pressed 로 직접 만든다. 눌린 모양은 CellButton 의 자체 클래스다. 눌리면 문구도 '완료 표시' 로 바뀌어 화면 읽기 사용자에게 상태가 반대로 들린다.
    - 바꿀 것: toggle 의 Toggle variant='default' size='bar' 에 pressed 와 onPressedChange 를 주고 문구는 t('hideCompleted') 로 고정한다. 격자 안이라 bg-background 를 준다.
- [x] 238행. 공개 화면 안내를 p 로 직접 그린다.
    - 바꿀 것: alert 의 Alert variant='info' role='note' className='rounded-none border-y-0 border-e-0' 과 AlertDescription.
- [x] 279행. 일자가 없을 때를 가운데 정렬 p 로 그린다.
    - 바꿀 것: empty 의 Empty title={t('noDays')}. 아이콘은 day-panel 과 같은 CalendarOffIcon 을 쓴다.

## `apps/trip/widgets/trips/trip-list-widget.tsx`

- [x] 152행. 필터 결과가 없을 때를 가운데 정렬 p 로 그린다. 145 의 지구본 안내도 같다.
    - 바꿀 것: empty 의 Empty title={t('list.filter.empty')} 와 action 의 필터 해제 Button. 145 는 Empty title={t('list.globeHint')} className='p-0'.
