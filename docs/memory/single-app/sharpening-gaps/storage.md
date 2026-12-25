# storage 의 Sharpening 미적용 목록

기준일: 2026-12-25. 항목 69개. 모든 파일을 읽어 찾고, 설치된 `@sharpening/core` 의 코드와 대조해 확인했다. 줄 번호는 `apps/` 의 원본 기준이다. 새 파일의 이름은 [구조 문서](../structure.md)의 이름표를 따른다. 체크는 새 앱에서 확인한 항목이다. "바꿀 것" 이 [공통화 문서](../shared) 와 다르면 그 문서를 따른다.

## `apps/storage/app/error.tsx`

- [x] 19행. login-form 과 같은 패널 틀을 직접 그렸다. 머리 높이도 h-10 으로 적어 토큰 h-sub-bar 를 쓰지 않는다(20행).
    - 바꿀 것: login-form 과 같은 공통 패널: Card role='region' aria-labelledby, CardHeader className='h-sub-bar flex-row items-center px-4 py-0', CardContent, Typography variant='h3' asChild 안에 h1(truncate 유지)

## `apps/storage/app/globals.css`

- [x] 2행. 토큰 --sp-font-sans 의 첫 글꼴은 'Pretendard Variable' 인데 storage 는 글꼴 파일을 불러오지 않는다. pretendard 를 의존성으로 가진 앱은 blog 뿐이라 기기에 Pretendard 가 없으면 storage 는 시스템 글꼴로 보인다.
    - 바꿀 것: 공통 globals 에서 pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css 를 layer(base) 로 가져오기(blog 의 globals.css 방식). resume(Noto Sans KR)처럼 다른 글꼴을 쓰는 사이트는 사이트별로 --sp-font-sans 를 덮는다
- [x] 5행. @gumyo/mobile-input/mobile-input.css 를 가져오지 않는다. Sharpening Input 은 text-xs(12px)라 iPhone 에서 누르면 화면이 확대되는 알려진 한계가 그대로 남아 있다. storage 의 Input 4곳(profile-card.tsx:67 · 71, create-folder-dialog.tsx:54, rename-form.tsx:28)에 따로 준 글자 크기도 없다.
    - 바꿀 것: 모바일 입력 글자 크기 규칙(packages/mobile-input/mobile-input.css, 48rem 미만에서 1rem)을 src/shared/styles/mobile-input.css 로 옮기고 사이트의 globals.css 가 src/shared/styles/base.css 로 함께 가져온다

## `apps/storage/docs/utils/sharpening-visual-qa/lib.mjs`

- [x] 29행. 헤더 40/44px, 서브 바 40px, 레일 256px, 상세 레일 320px(29-32행)과 터치 최소 44px(34행)을 숫자로 적었다. 모두 Sharpening 토큰과 같은 값이라 토큰이 바뀌면 점검 기준만 어긋난다. 하지 않음: 옛 도구는 apps/ 와 함께 없어지고 합친 점검 도구에는 storage 전용 기준표가 없다.
    - 바꿀 것: 측정할 때 getComputedStyle(document.documentElement) 로 --sp-dim-header-height-mobile, --sp-dim-header-height, --sp-dim-sub-bar-height, --sp-dim-sidebar-width, --sp-dim-context-panel-width, --sp-dim-touch-min 을 읽어 기준으로 쓴다
- [x] 41행. RADIUS_POLICY 의 control 2, thumb 1, structure 0(41-43행)은 data-radius='micro' 의 토큰 값을 숫자로 복사한 것이다. tokens.css 에는 control 과 thumb 가 0px 인 다른 radius 모드도 있다. 하지 않음: 옛 도구는 apps/ 와 함께 없어지고 합친 점검 도구에는 이 표가 없다.
    - 바꿀 것: --sp-radius-control, --sp-radius-thumb, --sp-radius-structure 의 계산값을 읽어 기준으로 쓴다. 슬롯 분류(44-47행)만 상수로 남긴다

## `apps/storage/features/auth/auth-sidebar.tsx`

- [x] 14행. 본문 문구를 p 와 text-sm leading-relaxed 로 썼다.
    - 바꿀 것: Typography variant='doc' className='max-w-sm text-muted-foreground'

## `apps/storage/features/auth/login-form.tsx`

- [x] 4행. phosphor 아이콘(GithubLogoIcon, GoogleLogoIcon). 설치된 lucide-react 1.95 에는 github, google, chrome 아이콘이 없다.
    - 바꿀 것: 공통 브랜드 아이콘 SVG 한 벌(GitHub, Google). apps/calendar/widgets/login/login-widget.tsx:26-49 의 인라인 SVG 를 함께 옮긴다.
- [x] 19행. section 과 h-10 머리로 카드를 직접 그렸다. h1 도 원시 요소다(21행).
    - 바꿀 것: Card role='region' aria-labelledby={headingId}, CardHeader className='h-sub-bar flex-row items-center px-4 py-0', CardContent className='flex flex-col gap-3 p-4', 제목은 Typography variant='h3' asChild 안에 h1. error.tsx, not-found-panel.tsx, calendar login-widget.tsx 와 공통 패널 하나로 만든다.
- [x] 26행. 보조 문구를 p 와 클래스로 썼다(토큰은 맞다).
    - 바꿀 것: Typography variant='muted'

## `apps/storage/features/header/locale-dropdown.tsx`

- [x] 4행. phosphor GlobeIcon.
    - 바꿀 것: lucide-react Globe

## `apps/storage/features/header/theme-cycle-button.tsx`

- [x] 5행. phosphor MonitorIcon, MoonIcon, SunIcon.
    - 바꿀 것: lucide-react Monitor, Moon, Sun

## `apps/storage/features/header/user-dropdown.tsx`

- [x] 5행. phosphor HardDrivesIcon, SignOutIcon, UserIcon.
    - 바꿀 것: lucide-react HardDrive, LogOut, User
- [x] 47행. 제약: DropdownMenuLabel 이 영문을 대문자로 바꿔 이름과 이메일 머리를 div 로 직접 만들었다(docs/memory/sharpening-components.md).
    - 바꿀 것: DropdownMenuLabel className='flex items-center gap-2.5 py-1.5 font-normal tracking-normal text-foreground normal-case' 로 바꾼다.

## `apps/storage/features/landing/cta-section.tsx`

- [x] 15행. 설명을 p 와 text-xs text-muted-foreground 로 썼다. 제목만 Typography 다.
    - 바꿀 것: Typography variant='muted'

## `apps/storage/features/landing/feature-section.tsx`

- [x] 3행. phosphor 아이콘 6개와 Icon 타입(4행), weight='duotone'(36행).
    - 바꿀 것: lucide-react HardDrive, Lock, Zap, Folder, Search, Smartphone 과 LucideIcon 타입. weight='duotone' 은 지운다.
- [x] 35행. 카드 칸을 li 와 bg-card 로 직접 그리고 제목과 설명(31, 37, 38행)을 원시 h3, p 로 썼다.
    - 바꿀 것: li 안에 Card className='h-full border-0' 와 CardContent className='flex flex-col gap-2 px-6 py-5'. 제목은 Typography variant='h3', 설명(38행)은 variant='body' className='text-muted-foreground', 31행은 variant='muted'.

## `apps/storage/features/landing/hero-section.tsx`

- [x] 13행. 태그라인(13행)과 설명(19행)을 p 와 클래스로 썼다.
    - 바꿀 것: 13행 Typography variant='muted' className='font-medium', 19행 Typography variant='doc' className='max-w-md text-muted-foreground'

## `apps/storage/features/landing/landing-footer.tsx`

- [x] 9행. Sharpening 에 맞는 바닥글 컴포넌트가 없어 직접 만들었다. 토큰(h-sub-bar, text-2xs)만 쓴다.
    - 바꿀 것: 유지하고 다른 사이트의 바닥글과 합친 공통 바닥글 하나로 둔다.

## `apps/storage/features/mypage/mypage-loading.tsx`

- [x] 34행. 골격도 카드 머리(19행)와 바닥(34행) 클래스를 직접 적었다.
    - 바꿀 것: Card className='justify-between border-0', CardHeader className='px-4', CardContent, CardFooter className='justify-end' 안에 Skeleton

## `apps/storage/features/mypage/profile-card.tsx`

- [x] 44행. 아바타, 이름, 이메일 요약을 직접 조립했다.
    - 바꿀 것: UserCard 를 쓰지 않는다. Avatar 와 배치는 유지하고 이름(50행)은 Typography variant='h3' asChild 안에 h2, 이메일(53행)은 Typography variant='muted' 로 바꾼다.
- [x] 56행. 편집 카드를 section 으로 직접 그렸다. 75행 저장 줄은 CardFooter 의 클래스(border-t border-border bg-muted/35 p-3)를 그대로 베꼈다.
    - 바꿀 것: Card role='region' aria-labelledby={editId} className='justify-between border-0', CardHeader className='px-4', 제목은 Typography variant='h3' asChild 안에 h2, 62행은 CardDescription, CardContent, CardFooter className='justify-end'
- [x] 67행. Input 이 12px 인데 storage 는 mobile-input.css 를 가져오지 않아 iPhone 에서 누르면 화면이 확대된다(app/globals.css:1-5).
    - 바꿀 것: @gumyo/mobile-input/mobile-input.css 를 합친 전역 CSS 에서 한 번 가져온다.

## `apps/storage/features/storage/action-bar.tsx`

- [x] 4행. phosphor DownloadSimpleIcon, PencilSimpleIcon, TrashIcon, XIcon.
    - 바꿀 것: lucide-react Download, Pencil, Trash2, X
- [x] 48행. 제약: Button 의 destructive 는 테두리와 배경이 있는 모양뿐이라(button.js) 바 안의 삭제 버튼 색을 className='text-destructive' 로 덮었다.
    - 바꿀 것: 유지. BarIconButton 을 공통으로 옮길 때 isDestructive 같은 속성 하나로 모으거나 Sharpening 에 ghost 삭제 variant 를 추가한다.

## `apps/storage/features/storage/create-folder-dialog.tsx`

- [x] 39행. 제약: Dialog 닫기 버튼 이름이 한국어 고정이라 hasCloseButton={false} 로 끄고 머리를 h-sub-bar 로 덮어 CloseBarButton 을 넣었다(39, 44-50행).
    - 바꿀 것: 유지하고 rename-dialog, image-preview, file-detail-panel 과 함께 쓰는 공통 대화상자 머리로 뺀다. 또는 Sharpening 에 closeLabel 속성을 추가한다.
- [x] 54행. Input 12px 로 iPhone 확대가 생긴다. storage 에는 mobile-input.css 가 없다.
    - 바꿀 것: 합친 전역 CSS 에서 @gumyo/mobile-input/mobile-input.css 를 가져온다.

## `apps/storage/features/storage/delete-confirm-dialog.tsx`

- [x] 29행. 제약: AlertDialogHeader 의 아래 선과 Footer 의 위 선이 겹쳐 border-b-0 으로 덮었다(decisions.md R-9, 패키지 결함).
    - 바꿀 것: 유지하고 공통 확인 대화상자 한 곳에서만 border-b-0 을 준다.

## `apps/storage/features/storage/drop-zone.tsx`

- [x] 4행. phosphor CloudArrowUpIcon.
    - 바꿀 것: lucide-react CloudUpload

## `apps/storage/features/storage/file-context-menu.tsx`

- [x] 4행. phosphor DownloadSimpleIcon, EyeIcon, PencilSimpleIcon, TrashIcon.
    - 바꿀 것: lucide-react Download, Eye, Pencil, Trash2
- [x] 54행. 제약: ContextMenuItem 에 variant 가 없어 삭제 항목 색을 클래스로 덮었다.
    - 바꿀 것: 유지. Sharpening 의 ContextMenuItem 에 destructive variant 가 생기면 지운다.

## `apps/storage/features/storage/file-detail-body.tsx`

- [x] 5행. phosphor FolderIcon 과 weight='duotone'(59행). getFileIcon(shared/util/file-icon-map.ts)도 phosphor 를 돌려준다.
    - 바꿀 것: lucide-react Folder, weight 삭제. shared/util/file-icon-map.ts 는 File, FileArchive, FileCode, FileText, FileImage, FileMusic, FileVideo 와 LucideIcon 타입으로 바꾼다.
- [x] 54행. 미리보기 비율을 relative aspect-video 로 직접 잡았다.
    - 바꿀 것: AspectRatio ratio={16 / 9} className='bg-muted' 안에 Image fill
- [x] 62행. 미리보기 아래 파일 이름을 p 와 text-xs font-medium 으로 직접 썼다.
    - 바꿀 것: Typography variant='body' className='px-3 py-2.5 text-center font-medium wrap-anywhere'
- [x] 75행. 공개 전환 줄이 DetailRow 의 격자 클래스(grid-cols-[5.5rem_minmax(0,1fr)], border-b, px-3)를 다시 적었다. DetailRow 의 label 과 value 가 string 이라 Label 과 Switch 를 넣지 못한다(detail-row.tsx:4-8).
    - 바꿀 것: DetailRow 의 label 과 value 를 ReactNode 로 넓히고 이 줄도 DetailRow 로 그린다. Sharpening 에 맞는 컴포넌트가 없어 공통으로 남기는 제약이다.

## `apps/storage/features/storage/file-detail-panel.tsx`

- [x] 44행. 제약: Sharpening 에 상세 레일 컴포넌트가 없어 aside 를 직접 만들었다(토큰 w-context-panel, h-sub-bar 사용). Sheet 닫기 버튼은 한국어 고정이라 껐다(28행).
    - 바꿀 것: 유지하고 공통 반응형 상세 패널(1024px 이상 aside, 미만 Sheet)로 뺀다.
- [x] 46행. 넓은 화면의 패널 제목을 h2 와 text-sm font-semibold 로 직접 썼다. 좁은 화면은 SheetTitle 을 쓴다(30행).
    - 바꿀 것: Typography variant='h3' asChild 안에 h2 id={titleId}. 공통 상세 패널로 뺄 때 함께 바꾼다.

## `apps/storage/features/storage/file-grid/file-card.tsx`

- [x] 5행. phosphor FolderIcon 과 weight 지정(94행).
    - 바꿀 것: lucide-react Folder, 94행 weight 삭제
- [x] 77행. 제약: 끌기와 선택을 함께 받는 타일 컴포넌트가 Sharpening 에 없어 button 을 직접 그렸다. 색과 선은 토큰이다.
    - 바꿀 것: 유지

## `apps/storage/features/storage/file-grid/file-grid.tsx`

- [x] 4행. phosphor FolderOpenIcon.
    - 바꿀 것: lucide-react FolderOpen

## `apps/storage/features/storage/file-grid/file-list-row.tsx`

- [x] 4행. phosphor FolderIcon 과 weight 지정(88행).
    - 바꿀 것: lucide-react Folder, 88행 weight 삭제

## `apps/storage/features/storage/file-grid/file-list.tsx`

- [x] 4행. phosphor FolderOpenIcon.
    - 바꿀 것: lucide-react FolderOpen
- [x] 29행. 제약: 표 머리와 행을 div, ul 로 직접 그렸다. 머리 줄(h-8, 2xs, 대문자)은 TableHead 모양을 베낀 것이다. 행 전체를 키보드로 쓰려고 Table 을 쓰지 않았다(decisions.md E-9).
    - 바꿀 것: 유지. Table 로 바꾸는 선택지는 뺀다.

## `apps/storage/features/storage/file-tree/file-tree.tsx`

- [x] 4행. phosphor FolderPlusIcon, HouseIcon.
    - 바꿀 것: lucide-react FolderPlus, House
- [x] 72행. 홈 줄을 button 과 활성 클래스로 직접 그렸다. 클래스가 SidebarNavItem 과 같다. Sidebar 자체를 쓰지 않는 것은 decisions.md E-8 의 제약이다.
    - 바꿀 것: SidebarNavItem asChild isActive={isRoot} icon={<House />} className='h-full min-w-0 flex-1 gap-2 pe-2' 안에 button

## `apps/storage/features/storage/file-tree/quota-bar.tsx`

- [x] 15행. 제약: Progress 에 색 속성이 없어 data-slot=progress-indicator 를 자식 선택자로 덮었다(15-16행).
    - 바꿀 것: 유지. Sharpening Progress 에 tone 속성을 추가하면 지운다.

## `apps/storage/features/storage/file-tree/tree-file-node.tsx`

- [x] 30행. 트리 줄을 button 과 사이드바 활성 클래스로 직접 그렸다.
    - 바꿀 것: SidebarNavItem asChild isActive={isAssetSelected} aria-current={undefined} icon={아이콘} style={들여쓰기} className='h-8 w-full min-w-0 gap-1.5 pe-2 text-start' 안에 button aria-pressed

## `apps/storage/features/storage/file-tree/tree-node.tsx`

- [x] 4행. phosphor CaretRightIcon, FolderIcon, FolderOpenIcon 과 duotone(60, 62행).
    - 바꿀 것: lucide-react ChevronRight, Folder, FolderOpen, weight 삭제
- [x] 42행. 폴더 줄을 button 과 사이드바 활성 클래스로 직접 그렸다. Sharpening 에 트리 컴포넌트는 없다.
    - 바꿀 것: SidebarNavItem asChild isActive 만 쓴다. icon 에는 화살표와 폴더 아이콘을 span 하나로 묶어 넣고 button 의 aria-expanded 와 useDoubleClick 은 그대로 둔다. h-8, 들여쓰기, isOver 표시는 className 과 style 로 준다.

## `apps/storage/features/storage/folder-breadcrumb.tsx`

- [x] 4행. phosphor CaretRightIcon 을 구분자 안에 넣었다(65행).
    - 바꿀 것: BreadcrumbSeparator 의 자식과 phosphor import 를 지운다.
- [x] 45행. 가로 스크롤 막대를 임의 클래스([scrollbar-width:none], ::-webkit-scrollbar)로 숨겼다. reset.css 는 html 과 body 만 숨긴다.
    - 바꿀 것: 유지. 같은 클래스를 쓰는 apps/blog/widgets/site-header/site-header.tsx:18, apps/trip/shared/ui/sub-bar.tsx:11 과 합쳐 전역 유틸리티 클래스 하나로 뺀다.

## `apps/storage/features/storage/image-preview.tsx`

- [x] 36행. 불러오기 실패 문구를 p 로 썼다.
    - 바꿀 것: Typography variant='muted'
- [x] 40행. 제약: ImageLightbox 가 있지만 제목과 버튼 이름이 한국어 고정이고 로딩 자리가 없어 Dialog 로 직접 만들었다. storage 는 3개 언어를 쓴다.
    - 바꿀 것: 유지하고 다른 사이트의 이미지 뷰어와 공통 하나로 합친다. Sharpening ImageLightbox 에 라벨 속성이 생기면 바꾼다.
- [x] 45행. 대화상자 머리를 div 와 border-b 로 직접 그렸다. create-folder-dialog.tsx:44 와 rename-dialog.tsx:43 은 DialogHeader 를 쓴다.
    - 바꿀 것: DialogHeader className='h-sub-bar shrink-0 flex-row items-stretch gap-0 p-0'. 공통 대화상자 머리로 합칠 때 로딩 칸(49-53행)을 넣을 자리를 둔다.

## `apps/storage/features/storage/rename-dialog.tsx`

- [x] 38행. 제약: create-folder-dialog 와 같은 이유로 닫기 버튼을 끄고 머리를 직접 조립했다(38, 43-49행).
    - 바꿀 것: create-folder-dialog 와 같은 공통 대화상자 머리로 합친다.

## `apps/storage/features/storage/rename-form.tsx`

- [x] 28행. Input 이 12px 인데 storage 는 @gumyo/mobile-input/mobile-input.css 를 가져오지 않는다(app/globals.css 1-5행). iPhone 에서 누르면 화면이 확대된다.
    - 바꿀 것: 병합 앱 전역 CSS 에서 @gumyo/mobile-input/mobile-input.css 를 가져온다

## `apps/storage/features/storage/storage-pagination.tsx`

- [x] 4행. lucide 가 아닌 @phosphor-icons/react(CaretLeft/CaretRight). 저장소에서 storage 만 phosphor 를 쓴다(앱 결정 D-5 로 유지했던 것).
    - 바꿀 것: lucide-react 의 ChevronLeft, ChevronRight (aria-hidden 유지)
- [x] 18행. nav 와 Button 두 개로 페이지 이동을 직접 조립했다. 제약: Paginator 는 '첫 페이지' 등 문구가 한국어로 고정이고 링크 방식이라 쓰지 않기로 기록돼 있다(apps/storage/docs/memory/sharpening-redesign/component-mapping.md 353행).
    - 바꿀 것: 바깥은 div(flex h-sub-bar shrink-0 items-stretch border-t border-border bg-background)로 두고 쪽 번호 p 를 그 안에 유지한다. 오른쪽에 @sharpening/core/components/pagination 의 Pagination variant='flush' aria-label={t.pagination} > PaginationContent > PaginationItem 을 두고, 그 안에 지금의 Button variant='ghost' size='bar-icon' 두 개를 그대로 넣는다. PaginationLink 는 쓰지 않는다.

## `apps/storage/features/storage/view-toggle.tsx`

- [x] 4행. @phosphor-icons/react 아이콘 7개. FunnelIcon 은 weight='fill' 로 활성 상태를 표시한다(126행).
    - 바꿀 것: lucide-react 의 ArrowUpDown, Funnel, List, ZoomOut, ZoomIn, LayoutGrid, Upload. 126행은 weight 를 지우고 <Funnel aria-hidden='true' className={cn(activeFilter && 'fill-current')} /> 로 바꾼다. 125행의 bg-muted 는 그대로 둔다.

## `apps/storage/features/system/not-found-panel.tsx`

- [x] 14행. section 에 border/bg-card 를 직접 줘 카드와 카드 머리 줄을 만들었다.
    - 바꿀 것: @sharpening/core/components/card 의 Card role='region' aria-labelledby={headingId} className='w-full max-w-sm' > CardHeader className='h-10 flex-row items-center gap-2 px-4 py-0'(404 표식 + h1) > CardContent className='flex justify-end p-4'(Button)

## `apps/storage/shared/ui/close-bar-button.tsx`

- [x] 2행. @phosphor-icons/react XIcon
    - 바꿀 것: lucide-react 의 X

## `apps/storage/shared/ui/load-error-alert.tsx`

- [x] 2행. @phosphor-icons/react WarningCircleIcon
    - 바꿀 것: lucide-react 의 CircleAlert

## `apps/storage/shared/util/file-icon-map.ts`

- [x] 1행. @phosphor-icons/react 파일 아이콘 7종과 Icon 타입(2행)
    - 바꿀 것: lucide-react 의 File, FileArchive, FileCode, FileText, Image, Music, Video 와 LucideIcon 타입. 쓰는 곳의 weight 속성도 함께 지운다: file-list-row.tsx 88행, file-card.tsx 94행, file-detail-body.tsx 59행
- [x] 1행. 파일 종류 아이콘을 @phosphor-icons/react 로 그린다. Sharpening 컴포넌트는 lucide-react 를 쓰므로 한 화면에 선 굵기와 모양이 다른 두 아이콘 묶음이 섞인다.
    - 바꿀 것: lucide-react 의 File, FileArchive, FileCode, FileText, Image, Music, Video 로 바꾼다. storage 의 다른 phosphor 사용처도 함께 바꾸고 package.json 19줄의 @phosphor-icons/react 를 뺀다.

## `apps/storage/shared/util/utils.ts`

- [x] 4행. cn 을 앱에서 다시 만들었다. @sharpening/core/lib/cn 의 구현(twMerge(clsx(inputs)))과 같다. calendar, trender, resume, scan-cropper, keyboard-studio, luck, iidx-rank 에도 같은 사본이 있고 blog 는 이미 Sharpening 것을 쓴다.
    - 바꿀 것: @sharpening/core/lib/cn 의 cn 을 가져오고 이 파일은 지운다
- [x] 4행. 맡은 목록에는 CSS 파일이 없다. 아래는 목록의 테스트(utils.test.ts)가 대상으로 하는 소스에서 찾은 것이다. 직접 만든 cn 이 @sharpening/core/dist/lib/cn.js 와 코드가 같다.
    - 바꿀 것: 파일을 지우고 '@sharpening/core/lib/cn' 에서 가져온다. blog 가 이미 이렇게 쓴다.

## `apps/storage/widgets/header/app-header.tsx`

- [x] 25행. 헤더 브랜드 링크가 바 셀 모양(h-full, px-3, text-xs, hover:bg-muted/60, ring-1 ring-inset 포커스)을 클래스로 직접 적었다. @sharpening/core/components/button 의 variant='ghost' size='bar' 와 거의 같은 값이다. blog 의 widgets/site-header/site-header.tsx 19~27행과 trender 의 widgets/layout/header.tsx 브랜드 링크도 따로 만들었다.
    - 바꿀 것: @sharpening/core/components/button 의 Button asChild variant='ghost' size='bar' className='justify-start gap-2 border-e border-border font-semibold tracking-tight md:w-rail' 안에 Link 하나. 여러 사이트가 쓰므로 공통 브랜드 셀로 뺄 후보다.

## `apps/storage/widgets/storage/storage-layout.tsx`

- [x] 6행. @phosphor-icons/react TreeStructureIcon
    - 바꿀 것: lucide-react 의 FolderTree
- [x] 363행. 폴더 트리 레일을 aside 로 직접 만들었다. 제약: Sidebar 는 접기와 Ctrl+B 가 새로 생기고 바닥이 한 줄이라 용량 막대를 담지 못해 쓰지 않기로 했다(apps/storage/docs/memory/sharpening-redesign/decisions.md E-8). 색과 크기는 토큰이다.
    - 바꿀 것: 유지(제약). 이유는 Sidebar 의 고정 한국어 이름과 머리 슬롯이다. Sharpening 에 이름을 바꾸는 속성과 머리 슬롯이 생기면 교체한다.

## `apps/storage/widgets/storage/transfer-panel.tsx`

- [x] 4행. @phosphor-icons/react CheckCircle, WarningCircle, XCircle, X
    - 바꿀 것: lucide-react 의 CircleCheck, CircleAlert, CircleX, X
