# iidx-rank 의 Sharpening 미적용 목록

기준일: 2026-12-25. 항목 149개. 모든 파일을 읽어 찾고, 설치된 `@sharpening/core` 의 코드와 대조해 확인했다. 줄 번호는 `apps/` 의 원본 기준이다. 새 파일의 이름은 [구조 문서](../structure.md)의 이름표를 따른다. "바꿀 것" 이 [공통화 문서](../shared) 와 다르면 그 문서를 따른다.

체크한 항목은 새 코드가 그 모양을 더 쓰지 않는 것을 확인한 것이다. "제약" 으로 적힌 항목은 그대로 두기로 한 것도 체크했다.

## `apps/iidx-rank/src/app/[locale]/(shell)/board/[postId]/page.tsx`

- [x] 46행. 본문을 읽지 못했을 때의 안내를 p 와 text-sm text-muted-foreground 로 직접 그렸다
    - 바꿀 것: @sharpening/core/components/alert 의 <Alert variant='destructive'>{t('contentUnavailable')}</Alert>. 재시도 버튼은 두지 않는다(저장된 본문의 검증 실패라 다시 불러와도 결과가 같다). 지금의 조용한 안내 모양을 유지하기로 하면 Typography variant='doc' className='text-muted-foreground' 를 쓰고 variant='muted' 는 쓰지 않는다.

## `apps/iidx-rank/src/app/globals.css`

- [x] 3행. css/reset 만 가져오고 css/layout 과 css/components 를 가져오지 않아 .sp-* 클래스를 쓸 수 없다. badge, blog, calendar, keyboard-studio, luck, storage, trender 는 모두 가져온다.
    - 바꿀 것: @import '@sharpening/css/layout'; @import '@sharpening/css/components'; 를 추가
- [x] 5행. 게시판 본문만 @tailwindcss/typography 의 prose 로 그린다. Sharpening 의 .sp-prose 나 토큰을 쓰지 않는다.
    - 바꿀 것: .sp-prose 를 바탕으로 목록, 인용, 이미지 규칙을 토큰으로 더한 공통 리치 텍스트 스타일. trip 의 .rich-text 와 합치고 플러그인은 삭제
- [x] 8행. 8~10행의 사이드바 너비 16rem, 3rem, 18rem 이 Sharpening 토큰과 값이 같은데 따로 정의했다. app-shell.tsx:221~223 에서 px 값으로 한 번 더 넣는다.
    - 바꿀 것: --sp-dim-sidebar-width, --sp-dim-sidebar-width-icon, --sp-dim-sidebar-width-mobile. 세 언어 때문에 shared/ui/sidebar.tsx 를 직접 만든 것은 제약으로 남긴다
- [x] 11행. --rail-chrome-height 3rem 을 따로 정의했다. Sharpening 의 같은 역할 토큰은 2.5rem 이다.
    - 바꿀 것: --sp-dim-rail-chrome-height. 높이가 8px 줄어드는 것을 피하려면 이 사이트 범위에서 토큰 값을 3rem 으로 덮는다
- [x] 12행. 모바일 카드 글자 6px 이 Sharpening 크기 단계 밖이다.
    - 바꿀 것: 제약: 사용자가 정한 값이라 유지(docs/acknowledge/2026-12-23-sharpening-direction.md:17). 가장 가까운 토큰은 --sp-text-3xs(9px)
- [x] 13행. --checker-list-bottom-padding 9rem 이 Sharpening 토큰과 같다.
    - 바꿀 것: --sp-space-list-bottom
- [x] 14행. 14~17행의 z-index 10, 20, 30, 40 이 Sharpening 토큰과 값이 같다.
    - 바꿀 것: --sp-z-rail, --sp-z-raised, --sp-z-sticky-header, --sp-z-scroll-indicator. 쓰는 곳은 이 파일의 47, 51행과 rich-text-toolbar.tsx:180, scroll-indicator.tsx:21
- [x] 20행. .checker-empty 가 이미 쓰고 있는 Sharpening Empty 의 정렬, 간격, 배경을 다시 정의하고, 레이어 밖이라 min-h-64 와 bg-transparent 를 무시하게 만든다.
    - 바꿀 것: 클래스를 지우고 checker-workspace.tsx:327, 343 에서 <Empty className='min-h-64 flex-1 bg-transparent' /> 만 사용
- [x] 33행. .checker-micro-label 이 .sp-micro-label 과 속성과 값이 모두 같다. 15곳에서 쓴다.
    - 바꿀 것: 제목은 <Typography variant='micro' asChild><h3>…</h3></Typography>, Label 은 className='sp-micro-label'
- [x] 41행. .checker-workspace 는 @apply 로 만든 배치 클래스로 두 곳(checker-workspace.tsx:377, checker-loading.tsx:25)에서만 쓴다.
    - 바꿀 것: .sp-page 에 md:h-full md:min-h-0 md:overflow-hidden 을 더하고 클래스 삭제
- [x] 45행. .checker-toolbar 와 .shell-page-header 가 .sp-page-header 와 역할이 같다. 높이 48px, 양쪽 12px 여백, md 이상에서 static 인 점이 다르다.
    - 바꿀 것: .sp-page-header 를 쓰는 공통 페이지 머리 컴포넌트. 높이는 토큰 --sp-dim-header-height-mobile, 오른쪽 버튼은 .sp-bar-actions 와 Button size='bar-icon'
- [x] 50행. .checker-rank-header 가 앱 전용 변수로 sticky 위치와 z-index 를 정한다.
    - 바꿀 것: sticky top-rail-chrome z-(--sp-z-sticky-header) md:top-0
- [x] 54행. .checker-list-scroll 의 아래 여백, 스크롤바 숨김, scroll-padding 이 .sp-list-scroll 과 같다.
    - 바꿀 것: className='sp-list-scroll md:min-h-0 md:flex-1 md:overflow-auto'
- [x] 61행. 61~68행의 스크롤바 숨김 가운데 html 과 body 는 reset 에 이미 있다. html 과 body 의 규칙만 지웠다. 나머지 숨김은 사용자 결정이라 사이트 전체에 유지한다.
    - 바꿀 것: 61~64행 삭제. 66~68행은 ScrollContainer 의 viewport 에만 적용. 이 앱의 스크롤바 숨김은 사용자 결정이라 이 사이트 안에서는 유지
- [x] 70행. html 의 scroll-padding 을 앱 변수로 덮는다. reset 이 헤더 높이 토큰으로 같은 일을 한다. 하지 않음: 768px 미만에서 제목 막대와 등급 머리줄이 함께 붙어 두 높이를 더한 값이 필요하다.
    - 바꿀 것: 삭제하고 reset 을 쓴다. 고정된 막대가 둘이면 data-sticky-chrome='sub-bar' 를 붙여 reset 의 계산을 쓴다. 이 규칙은 768px 이상에만 있어 모바일은 화면으로 확인
- [x] 75행. 75~81행의 램프 색이 HEX 로 고정돼 있다.
    - 바꿀 것: 제약: 게임의 램프 색이라 토큰으로 바꾸지 않는다. 라이트 모드의 --iidx-hard #d4d4d4 도 사용자가 고른 값이다. 이 사이트의 CSS 로만 옮긴다
- [x] 84행. 다크를 덮어쓰기로 정의한다. Sharpening 은 속성이 없으면 다크가 기본이라, 테마 속성이 붙기 전에는 다크 화면에 라이트용 램프 색이 쓰인다.
    - 바꿀 것: :root 에 --iidx-hard: #ffffff 를 두고 [data-theme='light'], .light 에서 #d4d4d4 로 덮는다
- [x] 88행. .checker-chart-card 와 .checker-chart-empty(92행)의 테두리가 Sharpening Card 의 기본 테두리와 같다.
    - 바꿀 것: 두 클래스의 border 를 지우고 Card 를 그대로 사용. -webkit-touch-callout: none 은 길게 누르기에 필요하므로 카드에 [-webkit-touch-callout:none] 으로 남긴다
- [x] 95행. 95~120행의 램프별 배경이 shared/constants/dashboard.ts:14~23 의 LAMP_STATIC_BACKGROUNDS 와 같은 규칙을 두 번 정의한다.
    - 바꿀 것: LAMP_STATIC_BACKGROUNDS 하나로 합치고 chart-card.tsx:81~82 에서 style 로 넣는다. NO_PLAY 는 카드에서 배경이 없고 대시보드에서는 회색이므로 카드에서 따로 처리한다

## `apps/iidx-rank/src/features/auth-dialog/auth-dialog.tsx`

- [x] 51행. 입력 칸을 div grid gap-1.5 와 Label 로 직접 묶었다. 63, 112, 123, 135행도 같고 전체 간격도 form 의 grid gap-4 로 잡는다(50, 111행)
    - 바꿀 것: form 안에 FieldGroup 을 두고 칸마다 Field > FieldLabel, Input, FieldError 로 묶는다(51, 63, 112, 123, 135행). 지금의 FieldError id 와 Input 의 aria-describedby, aria-invalid 는 그대로 옮긴다. 서버 오류 FieldError 와 버튼은 FieldGroup 밖에 두고 form 은 flex flex-col gap-4 로 한다.
- [x] 192행. 개인정보 링크의 모양을 클래스로 직접 정했다(text-xs, hover:underline)
    - 바꿀 것: <Button variant='link' asChild className='h-auto justify-self-center p-0 text-muted-foreground'><Link href={PRIVACY_PATHNAME} target='_blank'>…</Link></Button>. size='xs' 는 쓰지 않는다.

## `apps/iidx-rank/src/features/auth-dialog/social-sign-in-buttons.tsx`

- [x] 65행. 구분선 가운데 글자의 모양을 text-xs text-muted-foreground 로 직접 정했다(65, 67행). Typography muted 와 똑같은 클래스다. 선은 이미 Separator 를 쓴다.
    - 바꿀 것: 65행에서 글자 클래스를 빼고 67행을 <Typography variant='muted' asChild><span>…</span></Typography> 로 바꾼다. 화면은 같다. 글자를 넣는 구분선 컴포넌트는 Sharpening 에 없으므로 Separator 두 개 조립은 유지한다.

## `apps/iidx-rank/src/features/bar-count-list/bar-count-list.tsx`

- [x] 3행. cn 을 @shared/lib/utils 에서 가져온다. Sharpening 의 cn 과 구현이 같다. board-comment-form.tsx 11행, chart-card-grid.tsx 8행, chart-card.tsx 14행도 같다
    - 바꿀 것: import { cn } from '@sharpening/core/lib/cn'. 앱 전체의 import 를 바꾼 뒤 src/shared/lib/utils.ts 를 지운다.
- [x] 16행. 제목 h3 이 전역 CSS 클래스 checker-micro-label(globals.css 33-39행)로 모양을 잡는다
    - 바꿀 것: <Typography variant='micro' asChild className='truncate'><h3>{title}</h3></Typography>. globals.css 33-39행의 .checker-micro-label 은 iidx 앱의 10개 파일 15곳을 모두 바꾼 뒤 지운다.
- [x] 28행. 비율 막대를 span 두 개와 inline width 로 직접 만들었다
    - 바꿀 것: <Progress aria-hidden='true' value={ratio * PERCENT_SCALE} className='h-2/5 max-h-3 min-h-1.5 min-w-0 flex-1' />. 28-30행의 span 두 개와 Math.min/Math.max 를 지운다.

## `apps/iidx-rank/src/features/board-comment-form/board-comment-form.tsx`

- [x] 32행. Label, Textarea, FieldError 를 form 의 grid 안에 따로 늘어놓았다. Field 로 묶지 않았다
    - 바꿀 것: 32-45행을 Field > FieldLabel, Textarea, FieldError 로 묶는다. 서버 오류(46행)는 Field 밖에 둔다. 글자 수(48행)는 제출 버튼과 같은 줄에 두고 <FieldDescription className={cn('text-xs tabular-nums', isTooLong && 'text-destructive')}> 로 바꾼다.

## `apps/iidx-rank/src/features/board-pagination/board-pagination-control.tsx`

- [x] 18행. 페이지 번호를 Button(ghost, outline, size icon)으로 그려 Sharpening 페이지 이동의 활성 모양, 크기와 다르다. aria-current 도 직접 넣는다(32행 포함)
    - 바꿀 것: <PaginationLink asChild isActive={isActive}> 안에 button 또는 Link 를 넣는다. type, disabled, onClick, aria-label 은 안쪽 요소에 두고 직접 넣던 aria-current(14, 23, 33행)는 지운다. 이전, 다음도 PaginationPrevious 가 아니라 PaginationLink 에 화살표 아이콘을 넣어 만든다.

## `apps/iidx-rank/src/features/board-pagination/board-pagination.tsx`

- [x] 28행. Paginator 와 같은 일을 직접 조립했다. 제약: Paginator 는 이전, 다음, 첫 페이지, 마지막 페이지 문구가 한국어로 고정이고 문구 속성과 Link 주입이 없다(paginator.js 로 확인)
    - 바꿀 것: 지금은 Pagination, PaginationContent, PaginationItem, PaginationEllipsis 조립을 유지하고 번호만 PaginationLink 로 바꾼다. 공통 src/features/pagination 으로 올릴 때 문구(이전, 다음, n쪽)와 Link 컴포넌트를 props 로 받는다. Sharpening Paginator 에 labels 와 링크 렌더 속성이 생기면 그때 바꾼다.

## `apps/iidx-rank/src/features/catalog-source-summary/catalog-source-summary.tsx`

- [x] 24행. 곡 수 dd 에 text-2xl leading-8 font-semibold tracking-tight tabular-nums 를 직접 썼다. 23행 dt 도 text-xs text-muted-foreground 를 직접 쓴다
    - 바꿀 것: <Typography variant='metric' asChild><dd>…</dd></Typography>, 23행은 <Typography variant='muted' asChild><dt>…</dt></Typography>
- [x] 26행. 이름과 값 줄 세 개를 dl 과 div 로 직접 만들었다
    - 바꿀 것: LogInfoList 로 바꾸지 않는다. dl 을 유지하고 'dt 흐린 글자 + dd 값' 한 줄을 공통 정보 줄 컴포넌트(값은 ReactNode)로 뺀다. 같은 앱의 profile-eamusement-summary, dashboard-player-info, notes-radar-list, eamusement-player-info, eamusement-import-status 와 함께 쓴다.

## `apps/iidx-rank/src/features/chart-card-grid/chart-card-grid.tsx`

- [x] 15행. 격자가 gap-0 이고(shared/constants/checker.ts 3행) 칸마다 Card 테두리가 있어 이웃한 칸의 선이 2px 로 겹친다. 바깥 구역은 gap-px 와 배경색으로 1px 선을 만들어(chart-rank-section.tsx 39, 56, 63행) 같은 화면 안에서 선 굵기가 다르다. docs/memory/sharpening-components.md 는 gap-px 격자 안의 Card 에 border-0 을 주라고 적고, trip 의 ADR-0042 는 칸마다 테두리를 두는 방식을 기각했다.
    - 바꿀 것: CHART_CARD_GRID_CLASS_NAME 을 gap-px 와 불투명한 선 색 배경(trip 의 --seam 을 공통으로 올린 값)으로 바꾸고, chart-card.tsx 68행, chart-card-grid.tsx 28행, chart-rank-skeleton.tsx 34행과 53행의 Card 에 border-0 을 준다. --sp-border 는 어두운 테마에서 15% 반투명이라 격자를 겹치면 진해지므로 쓰지 않는다. 남는 칸은 이미 빈 Card 로 채운다. 카드 높이가 42px 에서 40px 로 줄어드니 화면으로 확인한다.
- [x] 28행. 빈칸 Card 의 전역 클래스 checker-chart-empty 가 Card 의 테두리와 같은 값을 다시 선언한다(globals.css 92-94행)
    - 바꿀 것: className 에서 checker-chart-empty 를 뺀다. checker-skeleton/chart-rank-skeleton.tsx 34행과 53행에서도 뺀 뒤 globals.css 92-94행을 지운다.

## `apps/iidx-rank/src/features/chart-card-grid/chart-card.tsx`

- [x] 68행. 전역 클래스 checker-chart-card 가 Card 에 이미 있는 테두리를 다시 선언한다(globals.css 88-91행)
    - 바꿀 것: checker-chart-card 를 지우고 Card 의 className 에 [-webkit-touch-callout:none] 을 넣는다. globals.css 88-91행을 지운다.
- [x] 82행. 램프 색을 전역 클래스 checker-lamp 와 :root 의 --iidx-* 16진수 색으로 칠한다(globals.css 74-120행). 토큰이 아니다
    - 바꿀 것: 색 값은 그대로 두고 정의만 한 곳으로 모은다. checker-lamp 와 data-lamp 규칙(globals.css 95-120행)을 지우고 style 의 background 에 LAMP_STATIC_BACKGROUNDS[lamp] 를 쓰되 NO_PLAY 는 배경을 주지 않는다. --iidx-* 변수는 iidx 사이트 범위로 좁힌다.
- [x] 86행. 카드 전체를 덮는 HTML button 을 직접 쓰고 포커스 모양도 직접 정했다
    - 바꿀 것: button 을 유지하고 iidx 사이트 전용 예외로 문서에 적는다. 111행의 focus-visible:ring-2 만 focus-visible:ring-1 로 바꿔 Sharpening Button 의 bar 크기와 같은 포커스 모양(ring-1 ring-inset ring-ring)으로 맞춘다.

## `apps/iidx-rank/src/features/chart-details/chart-details.tsx`

- [x] 69행. 폼 항목 세 개(69, 94, 140행)를 div 와 Label 로 직접 묶고 도움말을 p 로 쓴다(150행).
    - 바꿀 것: field 의 Field, FieldLabel, FieldDescription className='text-xs'
- [x] 137행. 안내 문단(137, 161행)의 글자 모양 text-xs text-muted-foreground 를 직접 적었다.
    - 바꿀 것: Typography variant='muted'

## `apps/iidx-rank/src/features/chart-rank-section/chart-rank-section.tsx`

- [x] 43행. 접기 버튼의 포커스 표시가 ring-2 inset 이다.
    - 바꿀 것: focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring
- [x] 64행. 묶음 소제목 글자 모양(text-2xs font-medium text-muted-foreground)을 직접 적었다. 다른 소제목이 쓰는 micro 와 대문자, 자간만 다르다. chart-rank-skeleton.tsx 28행도 같은 자리를 따로 적었다.
    - 바꿀 것: Typography variant='micro' asChild className='flex h-6 items-center gap-2 bg-card px-3 py-1' 안에 h3. 스켈레톤도 같은 variant 를 쓴다. 영어 화면에서 대문자로 바뀐다.

## `apps/iidx-rank/src/features/checker-filters/checker-filters.tsx`

- [x] 56행. Label 4곳(56, 69, 88, 107행)이 전역 CSS 클래스 checker-micro-label(globals.css 33행)로 모양을 덮는다.
    - 바꿀 것: FieldLabel className={cn(typographyVariants({ variant: 'micro' }), 'leading-none')}
- [x] 128행. Checkbox 를 감싼 label 요소를 직접 쓴다(128, 132행). 항목 묶음도 div grid gap-1.5 로 직접 만들었다(55, 68, 87, 106행).
    - 바꿀 것: 54행 묶음은 FieldGroup, 55, 68, 87, 106행은 Field 와 FieldLabel. 체크박스는 Label className='cursor-pointer text-sm font-normal' 로 감싼다.

## `apps/iidx-rank/src/features/checker-skeleton/checker-sidebar-skeleton.tsx`

- [x] 12행. 구획 제목(12, 28행)이 전역 CSS checker-micro-label 을 쓴다.
    - 바꿀 것: Typography variant='micro' asChild 안에 h2

## `apps/iidx-rank/src/features/checker-touch-hint/checker-touch-hint.tsx`

- [x] 11행. 안내 줄을 div role=note 로 직접 만들었다.
    - 바꿀 것: Alert variant='info' role='note' className='min-h-11 flex-row items-center justify-between gap-2 rounded-none border-0 border-b bg-card py-0' 와 AlertDescription className='min-w-0 text-xs', 기존 Button

## `apps/iidx-rank/src/features/dashboard-activity/dashboard-comment-row.tsx`

- [x] 25행. 가득 찬 행의 포커스 표시가 ring-2 inset 이다. Sharpening 의 bar 크기 Button, ToggleGroupItem, LinkGroup 은 ring-1 inset 이다.
    - 바꿀 것: focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring
- [x] 29행. 새 댓글 Badge 에 variant 가 없다. 이전 shadcn Badge 의 기본은 primary 였는데(커밋 6ed66be 의 shared/ui/badge.tsx) Sharpening 기본은 secondary 라 강조가 사라졌다. px-1.5 text-2xs 는 Badge 기본과 겹친다.
    - 바꿀 것: Badge variant='default' className='h-4'. 같은 문제가 이 목록 밖의 widgets/home-dashboard/home-board-panel.tsx 52행에도 있다.

## `apps/iidx-rank/src/features/dashboard-activity/dashboard-post-row.tsx`

- [x] 21행. 가득 찬 행의 포커스 표시가 ring-2 inset 이다.
    - 바꿀 것: focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring

## `apps/iidx-rank/src/features/dashboard-lamp/lamp-distribution.tsx`

- [x] 25행. 큰 수치의 글자 모양을 text-xl leading-7 font-semibold tracking-tight 로 직접 적었다.
    - 바꿀 것: Typography variant='submetric' asChild 안에 span
- [x] 34행. 제약: 램프별 누적 막대를 직접 그린다. rank-lamp-list.tsx 40행도 같은 막대다. Progress 는 값 하나, Chart 는 항목별 가로 막대만 그려 대신할 수 없다.
    - 바꿀 것: 직접 그린 것을 유지한다. 두 파일의 막대 코드가 같으므로 iidx-rank 안에서 컴포넌트 하나로 뺀다.

## `apps/iidx-rank/src/features/dashboard-lamp/rank-lamp-list.tsx`

- [x] 26행. 제목이 전역 CSS checker-micro-label 을 쓴다.
    - 바꿀 것: Typography variant='micro' asChild className='truncate' 안에 h3

## `apps/iidx-rank/src/features/dashboard-lamp/score-grade-chart.tsx`

- [x] 19행. 제목이 전역 CSS checker-micro-label 을 쓴다.
    - 바꿀 것: Typography variant='micro' asChild className='shrink-0' 안에 h3

## `apps/iidx-rank/src/features/dashboard-panel/dashboard-panel-empty.tsx`

- [x] 8행. 빈 상태를 div 와 p 로 직접 만들었다.
    - 바꿀 것: Empty title={message} action={children} className='min-h-16 min-w-0 flex-1 gap-2 bg-transparent p-3'

## `apps/iidx-rank/src/features/dashboard-panel/dashboard-panel-error.tsx`

- [x] 16행. 오류 상태를 div, 아이콘, p 로 직접 만들었다.
    - 바꿀 것: Empty role='alert' title={message} action={<Button size='xs' variant='outline'>} className='min-h-24 min-w-0 flex-1 gap-2 bg-transparent p-3'. icon 은 넣지 않는다.

## `apps/iidx-rank/src/features/dashboard-panel/dashboard-panel.tsx`

- [x] 16행. 제목 줄과 본문이 있는 패널 틀을 section 과 header 로 직접 만들었다.
    - 바꿀 것: section aria-labelledby 를 바깥에 두고 안에 Card className='min-h-0 flex-1 overflow-hidden border-0', CardHeader className='h-9 shrink-0 flex-row items-center justify-between gap-2 border-b-0 py-0 pr-1.5 pl-3', Typography variant='h3' asChild 안에 h2 id={headingId}, CardAction, CardContent

## `apps/iidx-rank/src/features/dashboard-profile/dashboard-identity.tsx`

- [x] 20행. 이름(20행)과 보조 줄(26행)의 글자 모양을 p 에 직접 적었다.
    - 바꿀 것: Typography variant='h3' asChild className='min-w-0 truncate' 안에 p, 26행은 Typography variant='muted' className='min-w-0 truncate'

## `apps/iidx-rank/src/features/dashboard-profile/dashboard-import-summary.tsx`

- [x] 29행. 제목이 전역 CSS checker-micro-label 을 쓴다.
    - 바꿀 것: Typography variant='micro' asChild className='truncate' 안에 h3

## `apps/iidx-rank/src/features/dashboard-profile/dashboard-player-info.tsx`

- [x] 39행. 제약: 이름과 값 목록을 dl 로 직접 만들었다. eamusement-player-info.tsx 36행, eamusement-import-status.tsx 21행, profile-eamusement-summary.tsx 18행, notes-radar-list.tsx 19행도 같다. 가장 가까운 LogInfoList 는 ul 과 span 이라 dt, dd 관계가 사라지고 값이 문자열뿐이라 BoardTimestamp 를 넣을 수 없다.
    - 바꿀 것: dl 을 유지한다. 색과 크기는 이미 토큰을 쓴다.

## `apps/iidx-rank/src/features/display-settings/display-settings.tsx`

- [x] 24행. 설정 항목 묶음과 도움말 문단(72행)을 div 와 p 로 직접 만들었다.
    - 바꿀 것: 24행과 50행 묶음을 Field 로, 25행과 52행을 FieldLabel 로, 72행을 FieldDescription className='h-8' 로 바꾼다.

## `apps/iidx-rank/src/features/eamusement-handoff-progress/eamusement-handoff-progress.tsx`

- [x] 14행. 진행 제목(14행)과 설명(15행)의 글자 모양을 p 에 직접 적었다.
    - 바꿀 것: Typography variant='h3' asChild 안에 p, 15행은 Typography variant='muted'

## `apps/iidx-rank/src/features/eamusement-unmatched-list/eamusement-unmatched-list.tsx`

- [x] 22행. 안내 문단(22, 33행)의 글자 모양 text-xs text-muted-foreground 를 직접 적었다.
    - 바꿀 것: Typography variant='muted'
- [x] 28행. 아이콘 회전을 isOpen 상태와 rotate-180 으로 직접 만들었다. CollapsibleTrigger 가 [&[data-state=open]>svg]:rotate-180 과 전환을 이미 준다.
    - 바꿀 것: ChevronDown 의 className 과 20행 isOpen 상태를 지우고 Collapsible 을 비제어로 쓴다.
- [x] 34행. max-h-64 overflow-y-auto 목록인데 globals.css 66-68행이 WebKit 스크롤바를 모두 숨겨 더 있다는 표시가 없다.
    - 바꿀 것: virtual-scroll 의 VirtualScroll viewportClassName='max-h-64' 로 ul 을 감싸고 ul 의 max-h 와 overflow 를 뺀다.

## `apps/iidx-rank/src/features/not-found-notice/not-found-notice.tsx`

- [x] 32행. 언어별 안내의 제목(32행)과 설명(33행) 글자 모양을 p 에 직접 적었다.
    - 바꿀 것: Typography variant='h3' asChild 안에 p, 33행은 Typography variant='body' className='text-muted-foreground'. 제목 굵기가 medium 에서 semibold 로 바뀐다.

## `apps/iidx-rank/src/features/notes-radar-chart/notes-radar-chart.tsx`

- [x] 64행. 제약: 레이더 차트를 svg 로 직접 그린다. Sharpening 에 레이더 차트가 없다.
    - 바꿀 것: 유지한다. 선과 면이 이미 border, muted, primary 토큰을 쓴다.

## `apps/iidx-rank/src/features/page-notice/page-notice.tsx`

- [x] 9행. 제약: Empty 와 같은 모양을 직접 만들었다. 페이지 제목이라 h1 이 필요한데 Empty 의 제목은 p 로 고정돼 있다(sharpening-components.md 에 적힌 이유).
    - 바꿀 것: 구조는 유지하고 글자만 Typography variant='h3' asChild 안에 h1, 설명은 Typography variant='body' className='max-w-xs text-muted-foreground' 로 바꾼다.

## `apps/iidx-rank/src/features/privacy-document/privacy-list.tsx`

- [x] 10행. 소제목 글자 모양(text-sm font-medium)을 직접 적었다.
    - 바꿀 것: Typography variant='h3'

## `apps/iidx-rank/src/features/privacy-document/privacy-section.tsx`

- [x] 10행. 절 제목 글자 모양(text-base font-semibold tracking-tight)을 직접 적었다.
    - 바꿀 것: Typography variant='h2' id={id}

## `apps/iidx-rank/src/features/privacy-document/privacy-table.tsx`

- [x] 13행. table, thead, tbody, tr, th, td 요소를 직접 쓴다(13-40행).
    - 바꿀 것: Table className='table-fixed leading-5', TableRow className='hover:bg-transparent', TableCell 과 TableHead 에 'px-2 py-1.5 align-top whitespace-normal [overflow-wrap:anywhere]'. 28행 행 제목은 TableHead scope='row' className 에 'h-auto text-xs normal-case tracking-normal text-foreground' 를 더한다.

## `apps/iidx-rank/src/features/profile-eamusement-summary/profile-eamusement-summary.tsx`

- [x] 17행. 제목이 전역 CSS checker-micro-label 을 쓴다.
    - 바꿀 것: Typography variant='micro' asChild 안에 h3

## `apps/iidx-rank/src/features/profile-header/profile-header.tsx`

- [x] 23행. 프로필 이름의 글자 모양 text-lg leading-tight font-semibold 를 h2 에 직접 적었다. 31행 보조 줄도 text-xs text-muted-foreground 를 직접 적었다. 이름은 시안대로 14px/600, 아이디는 11px 고정폭이다.
    - 바꿀 것: Typography variant='h1' asChild className='min-w-0 break-words' 안에 h2, 31행은 Typography variant='muted'. UserCard 는 오른쪽 동작 자리가 없고 배지에 아이콘을 넣을 수 없어 쓰지 않는다.

## `apps/iidx-rank/src/features/profile-lamp-summary/profile-lamp-summary.tsx`

- [x] 19행. 제목이 전역 CSS checker-micro-label 을 쓴다.
    - 바꿀 것: Typography variant='micro' asChild 안에 h3
- [x] 21행. 빈 상태 문단의 글자 모양 text-xs text-muted-foreground 를 직접 적었다.
    - 바꿀 것: Typography variant='muted'

## `apps/iidx-rank/src/features/profile-record-list/profile-record-list.tsx`

- [x] 29행. 제목, 설명, 오른쪽 값으로 된 목록 행을 li 와 div 로 직접 만들었다.
    - 바꿀 것: ul 의 divide-y divide-border 는 그대로 두고 li 안에 Item title description trailing className='hover:bg-transparent'. trailing 안은 grid justify-items-end 로 두 줄을 유지한다.

## `apps/iidx-rank/src/features/profile-records-status/profile-records-status.tsx`

- [x] 17행. 오류 문구와 다시 시도 버튼을 div 로 직접 만들었다.
    - 바꿀 것: Alert variant='destructive' className='m-3' 안에 AlertDescription 과 Button. 18행 p 의 role='alert' 는 뺀다.

## `apps/iidx-rank/src/features/profile-settings-section/profile-settings-section.tsx`

- [x] 11행. 구획 제목과 설명(12행)의 글자 모양을 h2 와 p 에 직접 적었다. 제목은 공통 Section 이 그리고 설명은 시안대로 11px 다.
    - 바꿀 것: Typography variant='h3' asChild 안에 h2, 12행은 Typography variant='muted'

## `apps/iidx-rank/src/features/rich-text-content/rich-text-content.tsx`

- [x] 41행. 본문 이미지를 img 요소로 직접 그린다. 로딩과 실패 표시가 없다.
    - 바꿀 것: MediaImage alt={alt ?? ''} fallbackLabel={번역 문구} containerClassName='my-6 w-fit max-w-full' className='my-0 h-auto max-w-full'

## `apps/iidx-rank/src/features/rich-text-content/rich-text-typography.ts`

- [x] 2행. prose-neutral 과 prose-invert 가 Tailwind neutral 색을 쓴다. 본문 글자, 링크, 인용, 코드 배경이 토큰을 따르지 않는다.
    - 바꿀 것: --tw-prose-* 를 var(--sp-*) 로 잇는 공통 본문 클래스 하나. prose-neutral 과 dark:prose-invert 를 뺀다.

## `apps/iidx-rank/src/features/rich-text-editor/rich-text-editor.tsx`

- [x] 151행. 편집기 로딩 자리를 빈 div 로 만들었다.
    - 바꿀 것: 바깥 div 의 role='status', aria-label, aria-busy 는 두고 152, 153행 안을 Skeleton 으로 채운다.
- [x] 162행. 포커스 표시가 focus-within:ring-3 ring-ring/50 이다. Sharpening Input 은 테두리 색만 바꾼다. 테두리 상자가 없어져 본문에 1px outline 을 쓴다.
    - 바꿀 것: 'focus-within:border-ring' 만 남긴다.

## `apps/iidx-rank/src/features/rich-text-editor/rich-text-image-alt-form.tsx`

- [x] 40행. 도움말을 p 로 직접 쓰고 Label 과 Input 을 fragment 로만 묶었다.
    - 바꿀 것: Field 안에 FieldLabel, Input, FieldDescription id={ALT_HINT_ID} className='text-xs'

## `apps/iidx-rank/src/features/rich-text-editor/rich-text-link-popover.tsx`

- [x] 71행. FieldError 는 쓰지만 Label 과 Input 은 Field 없이 놓았다.
    - 바꿀 것: Field 안에 FieldLabel, Input, FieldError 를 함께 넣는다.

## `apps/iidx-rank/src/features/user-name-menu/user-name-menu.tsx`

- [x] 40행. 메뉴를 여는 button 요소를 직접 쓰고 ring-[3px] 포커스 표시를 따로 만들었다(44행).
    - 바꿀 것: Button variant='link' className={cn('h-auto max-w-full min-w-0 shrink justify-start border-0 p-0 font-normal text-inherit no-underline hover:text-foreground hover:underline focus-visible:text-foreground focus-visible:underline', className)} 안에 span className='truncate'. 34행의 읽기 전용 span 과 모양을 맞춘다.

## `apps/iidx-rank/src/shared/constants/dashboard.ts`

- [x] 14행. 램프 색이 토큰이 아닌 --iidx-* 다(값은 globals.css 75-81줄). 제약: 게임의 클리어 램프 색이라 토큰으로 바꿀 수 없다
    - 바꿀 것: 제약으로 유지한다. --iidx-* 정의와 .checker-lamp 규칙을 iidx 사이트 전용 CSS 로 옮긴다

## `apps/iidx-rank/src/shared/constants/ui.ts`

- [x] 3행. 사이드바 너비 256, 48, 288px 와 바 높이 48px 를 숫자로 둔다. sidebar.tsx 18-20줄과 globals.css 8-10줄에도 같은 값이 있다. 바 높이는 Sharpening 의 40px(--sp-dim-rail-chrome-height)와 다르다
    - 바꿀 것: 상수를 지우고 --sp-dim-sidebar-width, --sp-dim-sidebar-width-icon, --sp-dim-sidebar-width-mobile, --sp-dim-rail-chrome-height 를 쓴다. 접힌 footer 높이(13줄)는 calc(var(--sp-dim-rail-chrome-height) * 3)
- [x] 6행. SHELL_CONTEXT_PANEL_WIDTH_PX, SHELL_CONTEXT_PANEL_BREAKPOINT_PX, SHELL_PANEL_INSET_PX, SHELL_PANEL_GUTTER_PX(6-9줄), SHELL_NAV_ITEM_HEIGHT_PX(11줄)를 쓰는 곳이 없다. 중단점을 뺀 넷은 Sharpening 토큰과 값이 같다
    - 바꿀 것: 삭제. 필요하면 --sp-dim-context-panel-width, --sp-space-inset, --sp-space-gutter, --sp-dim-nav-item-height
- [x] 14행. MOTION_FADE_DURATION_MS, MOTION_BAR_DURATION_MS, MOTION_EASE_STANDARD 는 토큰과 값이 다르고 쓰는 곳도 없다
    - 바꿀 것: 14-16줄 삭제. 필요하면 --sp-motion-fade-duration, --sp-motion-bar-duration, ease-standard

## `apps/iidx-rank/src/shared/lib/utils.ts`

- [x] 4행. cn 을 앱에서 다시 만든다. @sharpening/core/lib/cn 과 구현이 같다. keyboard-studio, luck, scan-cropper, trender, calendar, resume, storage 에도 같은 정의가 있다
    - 바꿀 것: @sharpening/core/lib/cn 하나로 합친다. blog 는 이미 이것을 쓴다

## `apps/iidx-rank/src/shared/ui/localized-dialog-content.tsx`

- [x] 13행. 닫기 버튼을 직접 넣는다. 제약: DialogContent 의 닫기 이름이 한국어로 고정돼 있다(docs/memory/sharpening-components.md)
    - 바꿀 것: 제약으로 유지한다. Sharpening DialogContent 에 닫기 문구 속성이 생기기 전까지 공용 래퍼로 두고, 닫기 문구는 props 로 받는다

## `apps/iidx-rank/src/shared/ui/scroll-container.tsx`

- [x] 18행. 스크롤 영역을 직접 만든다. 제약: ScrollArea 는 viewport 에 ref 와 className 을 줄 수 없고, 모바일은 창 스크롤, 데스크톱은 내부 스크롤로 나누는 지금 동작(9줄)을 지원하지 않는다. apps/iidx-rank/docs/acknowledge.md 5줄의 스크롤 표시 결정에도 묶여 있다
    - 바꿀 것: 유지. scroll-indicator, use-scroll-thumb, scroll-thumb 과 함께 공용 shared 로 옮긴다

## `apps/iidx-rank/src/shared/ui/scroll-indicator.tsx`

- [x] 18행. 스크롤 표시를 직접 그리고 z-index 를 앱 변수 --z-scroll-indicator 로 준다. 제약: ScrollArea 는 창 스크롤에 쓸 수 없고, 이 표시는 사용자 결정으로 앱에 둔 것이다(apps/iidx-rank/docs/acknowledge.md 5줄)
    - 바꿀 것: 제약으로 유지하고 21줄의 z-(--z-scroll-indicator) 를 z-(--sp-z-scroll-indicator) 로 바꾼다. globals.css 17줄의 앱 변수는 지운다

## `apps/iidx-rank/src/shared/ui/sidebar.tsx`

- [x] 110행. shadcn 사이드바를 직접 유지한다. 제약: Sharpening Sidebar 는 펼치기, 접기, 주 메뉴, 닫기 문구가 한국어로 고정이라 세 언어를 쓰는 이 앱에서 쓸 수 없다(docs/memory/sharpening-components.md, apps/iidx-rank/docs/acknowledge.md 5줄)
    - 바꿀 것: 제약으로 유지한다. 공용 셸(src/widgets 또는 src/features 의 app-shell) 하나로 모아 trip 과 함께 쓰고, 안쪽 부품만 Sharpening(Sheet, Button, SidebarNavItem, Tooltip)으로 바꾼다. Sharpening Sidebar 로 바꾸려면 문구 속성(펼치기, 접기, 주 메뉴, 닫기, 모바일 설명)과 접힘 상태의 세로 footer 를 먼저 추가하고, isCollapsed, onToggle, isMobileOpen, onMobileOpenChange, hasKeyboardShortcut, brand, footer 를 넘긴다
- [x] 143행. 모바일 Sheet 의 닫기 버튼을 [&>button]:hidden 선택자로 숨긴다. hasCloseButton 속성이 있는데 쓰지 않았고, 한국어로 고정된 버튼이 DOM 에 남는다. 보이는 닫기 버튼도 없다
    - 바꿀 것: SheetContent hasCloseButton={false}. 머리글에 SheetClose asChild 와 Button variant='ghost' size='bar-icon' aria-label={t('common.close')} 를 둔다
- [x] 170행. 사이드바 접힘 모션이 duration-200 ease-linear 다(170, 182줄). Sharpening Sidebar 는 180ms ease-standard 를 쓴다
    - 바꿀 것: duration-(--sp-motion-panel-duration) ease-standard
- [x] 219행. SidebarRail(HTML button)과 SidebarInput, SidebarSeparator(255-266줄), SidebarGroup 계열(282-327줄), MenuAction, MenuBadge, MenuSkeleton, MenuSub 계열(395-502줄)을 쓰는 곳이 없다
    - 바꿀 것: 삭제한다: SidebarRail(219-242), SidebarInput(255-257), SidebarSeparator(264-266), SidebarGroup 계열(282-327), MenuAction/MenuBadge/MenuSkeleton/MenuSub 계열(395-502). 함께 남는 import(Input, Separator, Skeleton)도 지운다. 쓰지 않는 분기 collapsible='none'(125-134), variant floating/inset, SidebarMenuButton 의 outline, sm, lg 도 지운다
- [x] 355행. 메뉴 버튼을 자체 cva(334줄)로 그린다. 활성과 focus 모양(ring-2)이 Sharpening 과 다르다
    - 바꿀 것: 메뉴 링크(shell-nav-menu.tsx:18)에만 SidebarNavItem asChild isActive isCollapsed={state === 'collapsed' && !isMobile} icon={<Icon />} 를 쓴다. 접힘 툴팁은 title='' 를 주고 Tooltip 으로 감싼다. 바닥 버튼은 Button 으로 옮기고 cva(334-354줄)와 SidebarMenuButton 은 삭제한다

## `apps/iidx-rank/src/widgets/app-shell/app-shell.tsx`

- [x] 55행. 바닥의 테마, 언어, 계정 버튼을 SidebarMenuButton 에 ! 우선순위 클래스를 덮어 만든다(55-58줄)
    - 바꿀 것: 테마는 Button variant='ghost' size='bar-icon'(접힘에서 w-full), 언어와 계정은 size='bar' 에 Tooltip. 메뉴 트리거는 DropdownMenuTrigger asChild 안에 TooltipTrigger asChild 로 겹친다. 55-58줄 상수는 삭제한다
- [x] 177행. DropdownMenuLabel 에 이름과 이메일을 넣으면서 normal-case 를 주지 않아 영문이 대문자로 바뀐다. dropdown-menu.js 의 Label 에 uppercase 가 있다
    - 바꿀 것: DropdownMenuLabel className='grid gap-0.5 normal-case tracking-normal'. 이름 span 은 'truncate text-xs text-foreground', 이메일 span 은 'truncate text-2xs font-normal'
- [x] 230행. 사이드바 접기 버튼의 크기를 className size-8 로 덮는다. SidebarTrigger 는 Button size='icon-sm'(28px)이 기본이다
    - 바꿀 것: SidebarTrigger size='icon' className='ml-2'. Button 의 icon 크기가 32px 이고 터치 영역 44px 도 포함한다
- [x] 248행. 개인정보 링크가 outline-none 으로 focus 선을 지우고 밑줄만 보여 준다. Sharpening reset 의 focus 표시(1px outline)와 다르다
    - 바꿀 것: outline-none 과 focus-visible:underline 을 빼서 reset 의 :focus-visible 1px outline 을 쓴다. 레일 가장자리에서 잘리지 않게 focus-visible:-outline-offset-1 을 준다(SidebarNavItem 과 같은 방식)

## `apps/iidx-rank/src/widgets/app-shell/shell-nav-menu.tsx`

- [x] 8행. 메뉴 링크를 SidebarMenuButton 에 h-9, rounded-none, px-3 과 ! 우선순위 클래스를 덮어 만든다(8-9, 18줄). 이 치수는 SidebarNavItem 기본값과 같다
    - 바꿀 것: SidebarNavItem asChild isActive isCollapsed={state === 'collapsed' && !isMobile} icon={<Icon />} 에 Link 를 넣고 NAV_MENU_BUTTON_CLASS_NAME 을 삭제한다. aria-current 는 컴포넌트가 붙인다. 접힘 툴팁은 title='' 와 Tooltip 으로 유지한다

## `apps/iidx-rank/src/widgets/app-shell/shell-page-header.tsx`

- [x] 8행. 전역 CSS .shell-page-header(globals.css 45-48줄)로 머리글을 그린다. 높이 48px 로 토큰과 다르다
    - 바꿀 것: 공용 PageHeader 로 만들고 'sticky top-0 z-20 flex h-header-mobile shrink-0 items-center justify-between gap-2 border-b border-border bg-background px-3 md:static md:h-header' 를 쓴다. 같은 규칙을 쓰는 .checker-toolbar 도 함께 바꾼다

## `apps/iidx-rank/src/widgets/blocked-users/blocked-users.tsx`

- [x] 35행. 아바타 자리표시가 rounded-full 인데 Sharpening Avatar 는 2px 모서리다
    - 바꿀 것: Skeleton className='size-8 shrink-0 rounded-md'
- [x] 44행. 빈 상태를 p 한 줄로, 오류(21줄)를 p 와 버튼으로 그린다
    - 바꿀 것: 빈 상태는 Empty className='min-h-24 bg-transparent' title=..., 오류는 Alert variant='destructive' 에 AlertDescription 과 다시 시도 Button
- [x] 49행. 사용자 행을 li 와 div 로 직접 그린다
    - 바꿀 것: <li className='min-w-0'><Item className='last:border-b' leading={<UserAvatar />} title={user.name} description={`@${user.handle}`} trailing={<Button />} /></li>

## `apps/iidx-rank/src/widgets/board-editor/board-post-form.tsx`

- [x] 127행. 글 종류와 본문(179줄) 이름표를 span text-sm(14px)으로 그린다. 같은 폼의 제목 Label 은 12px 이라 크기가 다르다. 본문 이름표는 시안에서 뺐고 편집 영역의 이름으로 남는다.
    - 바꿀 것: <FieldLabel asChild><span id={KIND_LABEL_ID}>...</span></FieldLabel>. 179줄도 같게 한다
- [x] 135행. 글 종류 ToggleGroup 도 grid 묶음의 직접 자식이라 가로로 늘어난다. 테두리 상자가 폼 너비를 채우고 항목은 왼쪽에만 모인다. 148줄 Badge 와 같은 원인이다
    - 바꿀 것: ToggleGroup className='w-fit'. Field 로 바꿔도 필요하다
- [x] 148행. Badge 가 grid 묶음의 직접 자식이라 가로로 늘어난다
    - 바꿀 것: Badge variant='secondary' className='w-fit'
- [x] 154행. 필드 묶음을 div grid gap-1.5 로 만든다(126, 154, 178줄). 도움말은 p text-xs(200줄)
    - 바꿀 것: 126, 154, 178줄은 Field className='min-w-0', 200줄은 FieldDescription id={CONTENT_HINT_ID}. 124줄 form 의 gap-4 묶음은 FieldGroup

## `apps/iidx-rank/src/widgets/board-list/board-post-list-item.tsx`

- [x] 20행. 글 행을 직접 그리고 focus 를 3px ring 으로 준다(25줄). Sharpening 의 focus 는 1px 선이다. 제약: Item 의 title 은 문자열이라 링크와 배지를 넣지 못한다
    - 바꿀 것: 공용 목록 행으로 만들고 25줄의 focus 를 focus-visible:after:ring-1 focus-visible:after:ring-inset focus-visible:after:ring-ring 으로 바꾼다. 행 모양은 border-b border-border bg-card px-3 py-2 hover:bg-muted/50 유틸리티로 맞춘다

## `apps/iidx-rank/src/widgets/board-post/board-comment-item.tsx`

- [x] 26행. Avatar 안쪽 글자 크기를 [data-slot=avatar-fallback] 선택자로 덮는다. 크기는 공통 댓글의 32px 다.
    - 바꿀 것: UserAvatar className='size-6'

## `apps/iidx-rank/src/widgets/board-post/board-comments.tsx`

- [x] 65행. 댓글 오류(65줄), 빈 상태(83줄), 범위를 넘은 쪽(86줄)을 직접 그린다
    - 바꿀 것: 오류는 Alert 와 다시 시도 Button, 빈 댓글과 범위를 넘은 쪽은 Empty className='min-h-32 bg-transparent'(쪽 이동은 action). 문구, isRetrying, onRetry 를 props 로 받는 공용 다시 시도 컴포넌트를 만든다
- [x] 94행. 댓글 목록을 직접 조립한다. 제약: CommentThread 는 문구가 한국어로 고정이고 페이지 나누기, 댓글별 canDelete, 작성자 차단 메뉴를 받지 못한다
    - 바꿀 것: 제약으로 직접 만든 것을 유지한다. blog 의 features/comment 와 합쳐 src/features/comment 로 만들고 CommentThread 의 치수(아바타 32px, 이름과 본문 text-xs, 시각 text-3xs, p-4, gap-3)에 맞춘다

## `apps/iidx-rank/src/widgets/board-post/board-post.tsx`

- [x] 60행. 글 제목을 h2 에 text-lg leading-tight font-semibold 로 직접 지정한다.
    - 바꿀 것: <Typography variant='h1' asChild className='min-w-0 break-words'><h2>{post.title}</h2></Typography>

## `apps/iidx-rank/src/widgets/checker-workspace/checker-loading.tsx`

- [x] 25행. 로딩 화면도 전역 CSS .checker-workspace, .checker-toolbar(29행), .checker-list-scroll(50행)을 쓴다.
    - 바꿀 것: 본 화면과 같은 공통 PageFrame 과 머리글(.sp-page, .sp-page-header, .sp-list-scroll 기반)
- [x] 33행. 제목과 설명 글자를 h1, p 에 직접 지정한다(33-34행).
    - 바꿀 것: 공통 머리글 컴포넌트(h1 은 .sp-page-title, 설명은 Typography variant='muted')로 바꾼다.
- [x] 71행. 로딩 Skeleton 도 min-h-[calc(100dvh-3rem)] 로 머리글 높이를 고정했다. rounded-none 도 기본값과 겹친다.
    - 바꿀 것: 본 화면과 같이 --sp-dim-header-height-mobile, --sp-dim-header-height 로 계산하고 rounded-none 을 지운다.

## `apps/iidx-rank/src/widgets/checker-workspace/checker-workspace.tsx`

- [x] 236행. 작은 제목을 전역 CSS .checker-micro-label 로 꾸민다(279행도 같다).
    - 바꿀 것: <Typography variant='micro' asChild><h2>...</h2></Typography> (236, 279행)
- [x] 237행. 상태 점이 rounded-full 로 토큰이 아닌 모서리다. 상태를 색으로만 나타낸다.
    - 바꿀 것: 237행 점과 239-241행 문구를 Marker 하나로 합친다. <Marker tone={isReady ? 'success' : 'neutral'} label={isReady ? t('checker.sourceReady') : t('checker.sourceEmpty')} />
- [x] 320행. Skeleton 높이를 min-h-[calc(100dvh-3rem)] 로 적어 머리글 높이 48px 를 고정했다. 머리글을 .sp-page-header(40px, 768px 부터 44px)로 바꾸면 어긋난다. rounded-none 은 Skeleton 기본값이라 필요 없다.
    - 바꿀 것: min-h-[calc(100dvh-var(--sp-dim-header-height-mobile))] md:min-h-[calc(100dvh-var(--sp-dim-header-height))], rounded-none 삭제
- [x] 327행. Empty 를 전역 CSS .checker-empty 로 덮는다(343행도 같다). globals.css 20-31행의 이 규칙은 @layer 밖이라 Tailwind 유틸리티를 이긴다. 함께 준 min-h-64 와 bg-transparent 가 먹지 않고 96px 와 카드 배경이 된다.
    - 바꿀 것: 327, 343행에서 checker-empty 를 지우고 Empty 에 className='min-h-64 flex-1 bg-transparent' 만 둔다. globals.css 20-31행 규칙도 지운다.
- [x] 377행. 화면 틀, 도구 막대, 스크롤 영역을 전역 CSS .checker-workspace, .checker-toolbar(378행), .checker-list-scroll(443행)로 만든다.
    - 바꿀 것: shared/ui 의 공통 PageFrame 과 머리글을 @sharpening/css/layout 의 .sp-page, .sp-page-header, .sp-page-title, .sp-bar-actions, .sp-list-scroll 로 만든다. 전역 .checker-workspace, .checker-toolbar, .checker-list-scroll 은 지운다.
- [x] 392행. 제목과 설명 글자를 h1, p 에 직접 지정한다(284, 297, 300, 392-395행).
    - 바꿀 것: 392-395행의 h1 과 설명은 공통 머리글로 옮기고 h1 에 .sp-page-title 을 쓴다. 284, 297, 300행은 Typography variant='muted' 로 바꾸고 h-8, leading-relaxed 는 className 으로 남긴다.
- [x] 425행. 켜진 필터 수 배지를 span 으로 직접 만들었다(425-429행).
    - 바꿀 것: <Badge variant='default' aria-hidden='true' className='pointer-events-none absolute -top-1 -right-1 h-3.5 min-w-3.5 justify-center px-0.5 font-semibold'>

## `apps/iidx-rank/src/widgets/eamusement-handoff/eamusement-handoff-frame.tsx`

- [x] 10행. 화면 틀을 'flex min-w-0 flex-1 flex-col md:h-full md:min-h-0 md:overflow-hidden' 으로 직접 만들었다. @sharpening/css/layout 의 .sp-page 와 규칙이 같다. ShellPageHeader 와 ScrollContainer 를 묶는 구조가 frame 파일마다 반복된다.
    - 바꿀 것: shared/ui 의 공통 PageFrame(.sp-page 와 .sp-page-header 기반)에 title, description 을 넘긴다.

## `apps/iidx-rank/src/widgets/eamusement-handoff/eamusement-handoff-result.tsx`

- [x] 21행. h2 와 안내 문장의 글자를 직접 지정한다(21, 25, 27, 34행).
    - 바꿀 것: 21, 25행은 <Typography variant='h3' asChild><h2>, 27, 34행은 <Typography variant='muted'>

## `apps/iidx-rank/src/widgets/eamusement-handoff/eamusement-handoff.tsx`

- [x] 93행. 안내 문장을 p 에 text-xs text-muted-foreground 로 직접 지정한다. 문장은 시안대로 빈 화면의 설명으로 옮겼다.
    - 바꿀 것: <Typography variant='muted'>{tExtension('browserHint')}</Typography>

## `apps/iidx-rank/src/widgets/eamusement-import/eamusement-import-latest.tsx`

- [x] 19행. 조회 오류를 role=alert 인 p 와 버튼으로 직접 만들었다(19-26행).
    - 바꿀 것: <Alert variant='destructive'><AlertDescription className='flex flex-wrap items-center justify-between gap-3'><span>문구</span><Button variant='outline' size='sm'>재시도</Button></AlertDescription></Alert>
- [x] 45행. 작은 제목과 빈 안내 문장의 글자를 직접 지정한다(40, 45, 49, 53, 57행).
    - 바꿀 것: 45, 49, 53행은 <Typography variant='micro' asChild><h3>, 40, 57행은 <Typography variant='muted'>

## `apps/iidx-rank/src/widgets/eamusement-import/eamusement-import-upload.tsx`

- [x] 62행. 파일 입력의 제목과 설명을 h3, p 로 직접 만들고 Field 는 FieldError 만 쓴다(62-86행).
    - 바꿀 것: Field 로 감싸고 63행 안내를 FieldDescription(id 유지)으로 바꾼다. 62행 제목은 h3 을 유지하고 Typography variant='micro' asChild 를 준다. 74행 aria-label 은 FieldLabel htmlFor 로 바꾼다.
- [x] 88행. 결과 상자를 section 에 border 와 p-3 으로 직접 만들었다(88-96행).
    - 바꿀 것: <Card><CardHeader><Typography variant='h3' asChild><h4>제목</h4></Typography></CardHeader><CardContent className='grid min-w-0 gap-3'>...</CardContent></Card>

## `apps/iidx-rank/src/widgets/eamusement-import/eamusement-import.tsx`

- [x] 16행. 제목과 설명 글자를 직접 지정한다(16, 17, 21행).
    - 바꿀 것: 16행은 <Typography variant='micro' asChild><h3>, 17, 21행은 <Typography variant='muted'>

## `apps/iidx-rank/src/widgets/home-dashboard/home-board-panel.tsx`

- [x] 27행. 구역 제목 클래스가 전역 CSS .checker-micro-label 에 기댄다(82, 100행에서 쓴다).
    - 바꿀 것: <Typography variant='micro' asChild className='flex h-6 shrink-0 items-center border-b border-border px-3'><h3>...</h3></Typography> (82, 100행)
- [x] 52행. 새 댓글 Badge 에 variant 가 없다. 이전 shadcn Badge 의 기본값은 primary 색(default)이었는데 Sharpening 의 기본값은 secondary 다. 교체하면서 강조색이 회색으로 바뀌었다. features/dashboard-activity/dashboard-comment-row.tsx:29 도 같다.
    - 바꿀 것: <Badge variant='default' className='h-4'>. px-1.5 와 text-2xs 는 Badge 기본값이라 지운다.

## `apps/iidx-rank/src/widgets/home-dashboard/home-dashboard-frame.tsx`

- [x] 10행. 같은 화면 틀을 다시 만들었다. ScrollContainer 에 @container/dashboard 를 주는 점만 다르다.
    - 바꿀 것: 공통 PageFrame(.sp-page 기반)에 스크롤 영역 className 을 받는 속성을 둔다.

## `apps/iidx-rank/src/widgets/home-dashboard/home-guest-intro-panel.tsx`

- [x] 12행. 문장 안 링크의 밑줄, 3px 포커스 링, 아이콘 크기를 클래스 상수로 직접 만들었다. 한 곳에서만 써서 공통 조각으로 만들지 않았다.
    - 바꿀 것: shared/ui 에 문장용 TextLink 를 둔다. text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground 로 하고 outline-none 과 ring 은 지운다. 포커스는 reset.css 의 :focus-visible(1px ring)이 그린다.

## `apps/iidx-rank/src/widgets/privacy-policy/privacy-policy.tsx`

- [x] 67행. 보조 문장 글자를 클래스 상수로 직접 지정한다(80, 144, 192행). 연락처 dl(176-191행)도 직접 만들었다.
    - 바꿀 것: 80, 144, 192행은 Typography variant='muted'. 본문은 78행 article 을 Typography variant='doc' asChild 로 한 번만 감싼다. dl 은 유지하고 179행 dt 는 variant='muted' asChild 에 font-medium 을 준다.
- [x] 68행. 링크 모양과 3px 포커스 링을 클래스 상수로 직접 만들었다(181-187행에서 쓴다).
    - 바꿀 것: home-guest-intro-panel 과 같은 shared/ui TextLink 에 break-all 만 준다.
- [x] 75행. 같은 화면 틀을 widget 안에 직접 적었다. .sp-page 와 규칙이 같다.
    - 바꿀 것: 공통 PageFrame(.sp-page 기반)
- [x] 78행. article 의 break-keep 이 모든 언어에 걸린다. @sharpening/css/reset 은 keep-all 을 한국어에만 주고 다른 언어는 word-break: normal 로 둔다. 이 앱은 ja 를 지원해 일본어 본문도 keep-all 이 된다.
    - 바꿀 것: break-keep 을 지우고 reset 의 언어별 규칙을 따른다. 폭과 여백은 .sp-container-doc(48rem, 12px)으로 바꿀 수 있다.
- [x] 136행. 쿠키와 저장소 이름을 code 태그에 font-mono 로 직접 꾸민다.
    - 바꿀 것: <Typography key='name' variant='code'>{name}</Typography>

## `apps/iidx-rank/src/widgets/profile-settings/profile-settings-form.tsx`

- [x] 136행. FieldDescription 에 text-xs 를 줘 Sharpening 기본 크기 text-2xs 를 덮는다(136, 165, 181, 192행).
    - 바꿀 것: className='text-xs' 를 지우고 FieldDescription 기본 크기를 쓴다. 12px 가 필요하면 화면마다 덮지 말고 Sharpening 쪽에서 정한다.
- [x] 140행. data-invalid 를 Field 에 준다(140, 153, 172행). Sharpening 의 Field 에는 이 속성의 스타일이 없고 FieldLabel 이 data-[invalid=true]:text-destructive 를 가진다. 교체 뒤 오류가 나도 라벨이 빨갛게 바뀌지 않는다.
    - 바꿀 것: FieldLabel 에 data-invalid={Boolean(errors.name)} 를 준다(141, 154, 173행). calendar 의 calendar-event-form.tsx:94 와 같은 방식이다.

## `apps/iidx-rank/src/widgets/profile-settings/profile-settings-frame.tsx`

- [x] 10행. eamusement-handoff-frame.tsx 와 같은 화면 틀을 다시 만들었다. 번역 키만 다르다.
    - 바꿀 것: 공통 PageFrame(.sp-page 기반)

## `apps/iidx-rank/src/widgets/profile-settings/profile-settings-skeleton.tsx`

- [x] 13행. 아바타 자리가 rounded-full 이라 Avatar 의 모서리와 다르다.
    - 바꿀 것: <Skeleton className='size-16 rounded-[var(--sp-radius-control)]' />

## `apps/iidx-rank/src/widgets/user-list/user-list-skeleton.tsx`

- [x] 14행. 아바타 자리가 rounded-full 이다. Sharpening Avatar 의 모서리는 --sp-radius-control 이라 불러온 뒤 모양이 달라진다.
    - 바꿀 것: <Skeleton className='size-8 shrink-0 rounded-[var(--sp-radius-control)]' />

## `apps/iidx-rank/src/widgets/user-list/user-list.tsx`

- [x] 28행. 목록 설명을 p 에 직접 지정한다.
    - 바꿀 것: <Typography variant='muted' className='border-b border-border px-3 py-2'>
- [x] 45행. 사용자 행을 li 와 flex 로 직접 만들었다(45-59행). 링크의 3px 포커스 링도 직접 지정했다(50행).
    - 바꿀 것: ul 에 .sp-row-list, li 에 .sp-row 를 쓰고 Link 와 after:inset-0 은 유지한다. 포커스는 focus-visible:after:ring-1 focus-visible:after:ring-inset focus-visible:after:ring-ring 으로 바꾼다.

## `apps/iidx-rank/src/widgets/user-page/user-page-frame.tsx`

- [x] 10행. 같은 화면 틀을 다시 만들었다. .sp-page 와 규칙이 같다.
    - 바꿀 것: 공통 PageFrame(.sp-page 기반)

## `apps/iidx-rank/src/widgets/user-page/user-page-skeleton.tsx`

- [x] 11행. 아바타 자리가 rounded-full 이라 Avatar 의 모서리와 다르다.
    - 바꿀 것: <Skeleton className='size-16 shrink-0 rounded-[var(--sp-radius-control)] sm:size-20' />
