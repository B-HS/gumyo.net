# storage `shared/ui` → Sharpening 컴포넌트 매핑

> 2026-12-14 기록이다. 그 뒤 패키지 이름이 `@sharpening/shadcn` 에서 `@sharpening/core` 로, 코드 위치가 `apps/storage` 로 바뀌었다. 지금 상태는 [PROCESS.md](../../PROCESS.md) 작업 6 · 7 에 있다.

조사일 2026-12-14. 대상은 `/Users/hyunseokbyun/development/Storage/shared/ui/` 의 19개 파일(1,354줄)과 그 사용처, 그리고 storage 가 `shared/ui` 없이 직접 그린 UI 다. 비교 대상은 `/Users/hyunseokbyun/development/sharpning/packages/shadcn/components/*.tsx`(`@sharpening/shadcn` 0.1.0)다. 코드는 고치지 않았다.

- mail 이 설치한 tarball 의 소스(`/Users/hyunseokbyun/development/mail/node_modules/@sharpening/shadcn/{components,internal,theme.css}`)와 sharpning 저장소 소스를 `diff -rq` 로 비교해 차이가 없음을 확인했다. D-1 의 tarball 은 mail 과 sha256 이 같으므로(합의 문서), 이 문서가 인용한 소스 줄은 storage 가 설치할 패키지와 같다.
- 사용자 지시와 메인 세션 결정(D-1 ~ D-10)의 정본: [../../acknowledge/2026-12-14-sharpening-redesign.md](../../acknowledge/2026-12-14-sharpening-redesign.md). 설치 · 전역 프로바이더 · `globals.css` 는 같은 폴더의 [setup-plan.md](./setup-plan.md) 가 다룬다. 이 문서는 그 결론과 겹치는 곳에서 그 문서를 가리킨다.

## 0. 읽는 법과 공통 전제

- 판정(과제가 정한 세 가지)
    - **패키지로 교체**: `@sharpening/shadcn/components/<이름>` 으로 바꾸고 로컬 파일을 지운다. 세부를 둘로 나눈다.
        - 그대로: import 경로만 바꾸면 타입과 기능이 유지된다. 모양은 Sharpening 기준으로 바뀐다.
        - 사용처 수정: 교체하되 사용처 코드를 고쳐야 한다.
    - **로컬에 두고 Sharpening 문법으로 다시 칠함**: 패키지에 맞는 것이 없거나 API 가 storage 의 쓰임을 담지 못한다.
    - **삭제(미사용)**: 사용처가 0이다.
- 패키지 `exports` 는 `./theme` · `./theme.css` · `./registry` · `./components/*` · `./lib/*` · `./package.json` 뿐이다(`/Users/hyunseokbyun/development/sharpning/packages/shadcn/package.json`). `internal/*` 은 export 되지 않으므로 `COARSE_POINTER_TOUCH_TARGET`(`internal/touch-target.ts`) · `useOpenerFocus`(`internal/use-opener-focus.ts`)를 앱에서 import 할 수 없다. 필요하면 문자열을 복사한다(mail 도 복사했다).
- peer 의존성: `@sharpening/css ^0.1.0`, `@sharpening/scrollbar-toc ^0.1.0`, `class-variance-authority ^0.7.1`, `clsx ^2.1.1`, `lucide-react ^1.0.0`, `radix-ui ^1.0.0`, `react ^19.0.0`, `sonner ^2.0.0`, `tailwind-merge ^3.0.0`(mail 에 설치된 tarball 의 `package.json`. 저장소 소스는 앞의 두 개가 `workspace:^`).
- "사용처" 는 `app` · `widgets` · `features` 의 파일 수, "JSX" 는 `git grep -c "<이름"` 로 센 요소 수다. `tests/` 에서 `@shared/ui` · `features` · `widgets` 를 import 하는 파일은 0개다(컴포넌트 테스트 없음).
- `cn` 은 storage 가 `@shared/util/utils`(`twMerge(clsx(...))`)를 쓴다. 패키지 `@sharpening/shadcn/lib/cn` 과 구현이 같다. mail 과 같이 앱은 `@shared/util/utils` 를 계속 쓰는 것을 권장한다(경로만 mail 의 `@shared/lib/utils` 와 다르다).
- 조사 방법: 이 세션에는 Grep · Glob 도구가 없어 `git -C <레포> grep`, `git ls-files` 와 Read 로 확인했다. 패키지 동작은 소스를 읽어 판단했고 화면에서 확인하지 않았다. 확인하지 못한 것은 "미확인" 으로 적었다.

## 1. 대응표

### 1-0. 요약

| `shared/ui` 파일 | 사용처 (파일 / JSX) | 대응 import | 판정 | 한 줄 사유 |
| --- | --- | --- | --- | --- |
| alert-dialog | 1 / 8 | `@sharpening/shadcn/components/alert-dialog` | 교체(그대로) | 사용처가 `variant` · `size` 를 넘기지 않는다. 실행 버튼이 destructive 로 바뀜(삭제 확인이라 맞음) |
| avatar | 2 / 9 | `@sharpening/shadcn/components/avatar` | 교체(그대로) | 쓰는 export 동일. 원형 → 2px 사각 |
| badge | 0 / 0 | `@sharpening/shadcn/components/badge` | 삭제(미사용) | import 0건 |
| breadcrumb | 1 / 9 | `@sharpening/shadcn/components/breadcrumb` | 교체(사용처 수정) | export 동일. `href` 없는 `BreadcrumbLink` 를 `asChild` + `button` 으로 |
| button | 18 / 35 (+ `shared/ui` 내부 6) | `@sharpening/shadcn/components/button` | 교체(그대로) | 쓰는 variant · size 모두 있음. 아이콘 기본 크기 16 → 14px |
| card | 2 / 9 | `@sharpening/shadcn/components/card` | 교체(사용처 수정) | 헤더만 있는 카드가 2px 이중선이 됨. `CardTitle` 이 `h3` |
| checkbox | 1 / 1 | `@sharpening/shadcn/components/checkbox` | 교체(그대로) | API 동일 |
| context-menu | 1 / 8 | `@sharpening/shadcn/components/context-menu` | 교체(사용처 수정) | `Item` 에 `variant` 없음, 삭제 항목 포커스 색, 트리거 `select-none` 빠짐 |
| dialog | 3 / 12 | `@sharpening/shadcn/components/dialog` | 교체(사용처 수정) | 콘텐츠 패딩 0. 본문에 `p-4`. 닫기 버튼 이름 `'닫기'` 고정 |
| dropdown-menu | 3 / 29 | `@sharpening/shadcn/components/dropdown-menu` | 교체(사용처 수정) | `Sub` 계열 없음, `Label` 이 대문자 변환, 선택 표시를 `RadioItem` 으로 |
| go-to-top | 1 / 1 | `@sharpening/shadcn/components/go-to-top` | 교체(사용처 수정) | 라벨 기본값 한국어. setup-plan 5-2 의 `AppUiProvider` 로 옮김 |
| input | 3 / 4 | `@sharpening/shadcn/components/input` | 교체(그대로) | API 동일 |
| label | 3 / 4 | `@sharpening/shadcn/components/label` | 교체(그대로) | API 동일 |
| scroll-area | 2 / 2 | `@sharpening/shadcn/components/scroll-area` | 교체(그대로) | export 동일. `@radix-ui/react-scroll-area` 대신 `radix-ui` 사용 |
| separator | 4 / 7 | `@sharpening/shadcn/components/separator` | 교체(그대로) | API 동일. 세로는 `h-full` |
| sheet | 2 / 5 | `@sharpening/shadcn/components/sheet` | 교체(사용처 수정) | `SheetTitle` 이 없음(기존 결함), 닫기 버튼 이름 고정 |
| skeleton-block | 2 / 21 | `@sharpening/shadcn/components/skeleton` | 교체(사용처 수정) | 이름 `SkeletonBlock` → `Skeleton`. `rounded-full` 1곳 |
| tooltip | 3 / 22 | `@sharpening/shadcn/components/tooltip` | 교체(사용처 수정) | Provider 기본 지연 0 → 없음. 루트 200ms 로 올리고 안쪽 Provider 삭제 |
| virtual-scroll | 1 / 1 | `@sharpening/shadcn/components/virtual-scroll` | 교체(사용처 수정) | `mode='window'` 로 `AppUiProvider` 에 둠(setup-plan 5-2) |

판정별 개수: 교체 18(그대로 8 · 사용처 수정 10), 로컬 유지 0, 삭제 1. 합계 19.

교체가 끝나면 `shared/ui` 에 남는 파일은 2절에서 고르는 보조 파일뿐이다(0 ~ 2개).

### 1-1. alert-dialog

- (a) 사용처: `features/storage/delete-confirm-dialog.tsx` 1개. `AlertDialog`(open, onOpenChange) · `Content` · `Header` · `Title` · `Description` · `Footer` · `Cancel` · `Action`(onClick) 각 1.
- (b) `@sharpening/shadcn/components/alert-dialog`
- (c) API 차이
    - 없는 export: `AlertDialogPortal` · `AlertDialogOverlay` · `AlertDialogMedia`(모두 미사용). `AlertDialogContent` 의 `size` prop 없음(미사용).
    - `AlertDialogAction` · `AlertDialogCancel` 은 Radix props 만 받는다. `Action` 은 `buttonVariants({ variant: 'destructive', size: 'sm' })`, `Cancel` 은 `ghost` · `sm` 고정(소스 66 ~ 76줄). 로컬은 `Action` default · default, `Cancel` outline · default 였다.
    - `Content` 는 `fixed inset-0 m-auto h-fit max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md flex-col`, 패딩 없음, `border shadow-xl`. `Header` 는 `border-b p-4` 왼쪽 정렬(로컬은 모바일 가운데 정렬 grid), `Footer` 는 `border-t bg-muted/35 p-3`, 640px 미만 `flex-col-reverse`. 오버레이 `bg-black/55`, 블러 없음.
    - 열 때 포커스가 있던 요소로 닫힌 뒤 돌아간다(`useOpenerFocus`). `asChild` 는 Radix 가 주는 `Trigger` · `Cancel` · `Action` 에만 있다.
- (d) 사용처 수정: import 경로만. 사용처가 `variant` · `size` 를 넘기지 않아 타입 오류가 없다. 모양은 "삭제" 가 destructive · sm, "취소" 가 ghost · sm 이 된다.
- (e) 패키지로 교체(그대로).

### 1-2. avatar

- (a) `features/header/user-dropdown.tsx` 2세트(트리거 `Avatar className='size-8 cursor-pointer'`, 메뉴 머리 `size-9`, `AvatarFallback className='text-xs font-medium'`), `features/mypage/profile-card.tsx` 1세트(`size-20`, `AvatarFallback className='text-2xl font-medium'`). JSX 9.
- (b) `@sharpening/shadcn/components/avatar`
- (c) `size` prop · `AvatarBadge` · `AvatarGroup` · `AvatarGroupCount` 없음(미사용). 원형 → `rounded-[var(--sp-radius-control)] border border-border bg-muted overflow-hidden`. `AvatarFallback` 은 `font-mono text-2xs font-medium text-muted-foreground`(RULES 2절: 이니셜은 고정폭).
- (d) import 경로만. 선택 정리: `AvatarFallback` 의 `font-medium` 은 기본값과 같아 지울 수 있다. 마이페이지의 `text-2xl` 는 RULES 2절 기본 위계(11 · 12 · 14px)를 넘는다. `text-sm` 을 권장하되 80px 아바타에서의 모양은 화면 확인이 필요하다.
- (e) 패키지로 교체(그대로).

### 1-3. badge

- (a) 사용처 0(`git grep "@shared/ui/badge"` 0건).
- (c) 참고: 패키지 `Badge` 는 variant `default` · `secondary`(기본) · `outline` · `signal` · `destructive` · `warning` · `success`, `asChild` · `ghost` · `link` 없음, `h-5 text-2xs tabular-nums`, svg `size-3` 고정.
- (e) 삭제(미사용). 새로 쓸 곳은 3-13.

### 1-4. breadcrumb

- (a) `widgets/storage/storage-layout.tsx` 1개(299 ~ 327줄). `Breadcrumb`(className `flex items-center px-1.5`) · `BreadcrumbList` · `BreadcrumbItem` 2 · `BreadcrumbLink` 2(className `cursor-pointer text-xs`, `onClick`) · `BreadcrumbPage` 2(className `text-xs`) · `BreadcrumbSeparator` 1(map 안).
- (b) `@sharpening/shadcn/components/breadcrumb`
- (c) export 구성 같음. `BreadcrumbList` 가 `text-2xs leading-none`(로컬 `text-xs`), `BreadcrumbItem` `gap-1.5 leading-none`, `BreadcrumbPage` `font-medium`(로컬 `font-normal`), `BreadcrumbSeparator` 기본 아이콘 lucide `ChevronRight`(`[&>svg]:size-3`, 로컬 phosphor `CaretRightIcon` 14px). `Breadcrumb` 의 `aria-label='breadcrumb'` 은 props 가 뒤에 펼쳐져 덮을 수 있다. `BreadcrumbLink` 는 `asChild` 지원.
- (d) 사용처 수정
    - 303 · 315 ~ 319줄: `href` 없이 `onClick` 만 준 `<a>` 는 Tab 순서에 들지 않는다(기존 결함). `<BreadcrumbLink asChild><button type='button' onClick={...}>{이름}</button></BreadcrumbLink>` 로 바꾼다.
    - `className='text-xs'`(Link · Page 4곳)와 `cursor-pointer` 는 지워 패키지 기본(11px)을 따른다. 보조 바 안 배치는 layout-spec 이 정한다.
    - 아이콘을 phosphor 로 맞추려면 `<BreadcrumbSeparator><CaretRightIcon /></BreadcrumbSeparator>`(크기는 `size-3` 으로 강제됨). 기본 lucide 를 그대로 둬도 D-5 와 어긋나지 않는다.
- (e) 패키지로 교체(사용처 수정).

### 1-5. button

- (a) 18개 파일 35개. 크기별: `icon-xs` 20(`features/header/locale-dropdown.tsx` 1, `features/storage/action-bar.tsx` 4, `file-detail-panel.tsx` 2, `file-grid/file-grid.tsx` 2, `file-grid/file-list.tsx` 2, `view-toggle.tsx` 7, `widgets/storage/upload-toast.tsx` 2), `icon` 2(`features/storage/image-preview.tsx`, `widgets/storage/storage-layout.tsx` 288줄), `sm` 1(`file-tree/file-tree.tsx`), `lg` 3(`features/landing/cta-section.tsx`, `hero-section.tsx` 2), 기본 9(`app/error.tsx`, `app/not-found.tsx`, `features/auth/login-form.tsx` 2, `features/mypage/profile-card.tsx`, `create-folder-dialog.tsx` 2, `rename-form.tsx` 2). variant: 기본 · `outline` · `ghost` · `secondary`(view-toggle 의 조건부 3곳). `asChild` + `next/link` 4곳(not-found, cta, hero 2). `shared/ui` 내부 6곳(alert-dialog 2 · dialog 2 · go-to-top 1 · sheet 1)은 파일째 교체된다.
- (b) `@sharpening/shadcn/components/button`(`Button`, `buttonVariants`, `ButtonProps`)
- (c) API 차이
    - variant 에 `signal` 추가, size 에 `bar` · `bar-sm` · `bar-icon` 추가. 쓰는 값은 모두 있다. 기본값은 cva 기본(`default` · `default`)이고 `data-variant` · `data-size` 는 prop 을 넘긴 경우에만 붙는다(storage 에서 이 속성을 선택자로 쓰는 곳 없음).
    - 아이콘: `size-*` 클래스가 없는 svg 를 `size-3.5`(14px), `xs` · `icon-xs` 는 `size-3`(12px)으로 그린다. `size-*` 클래스가 있으면 그 값을 쓴다(`[&_svg:not([class*="size-"])]`).
    - 글자: `xs` · `sm` 이 `text-2xs`, `default` · `lg` 가 `text-xs`. `rounded-[var(--sp-radius-control)]`.
    - 포커스: 테두리 있는 크기는 `focus-visible:border-ring` 한 줄, `bar*` 는 `ring-1 ring-inset`. 비활성 `opacity-40`. `active:translate-y-px` 가 메뉴 트리거에도 걸린다(로컬은 `aria-haspopup` 제외).
    - `icon` · `icon-xs` · `icon-sm` 은 `relative` + 굵은 포인터 44px `::after` 를 자체로 가진다. `icon-lg` · `bar-icon` 은 없다.
- (d) 사용처 수정(import 외 권장)
    - 버튼 안 phosphor 아이콘의 `className='size-4'`(icon-xs 20곳), `size-5`(`storage-layout.tsx` 289, `image-preview.tsx` 44, `login-form.tsx` 24 · 28)는 지금도 그 크기로 그려진다. 패키지 기본(14 · 12px)을 따르려면 크기 클래스를 지운다(5절).
    - 아이콘만 있는 버튼 대부분에 `aria-label` 이 없다(기존 결함, RULES 7절 · PITFALLS A-04). 목록은 9-2.
    - `storage-layout.tsx` 288: `variant='ghost'` + `border bg-background` → `variant='outline'`. 위치(`fixed bottom-4 left-4`)는 layout-spec 이 정한다(3-1).
    - `file-tree.tsx` 49: `size='sm' className='... text-xs'` 의 `text-xs` 가 `sm` 의 `text-2xs` 를 덮는다. 둘 중 하나로 정한다.
    - `view-toggle.tsx` 55 · 58 의 선택 표시(`variant` 를 `secondary` 로 바꿈)는 `ToggleGroup` 으로(3-8).
- (e) 패키지로 교체(그대로).

### 1-6. card

- (a) `features/landing/feature-section.tsx`(`Card className='h-full'` > `CardHeader` > 아이콘 · `CardTitle className='text-base'` · `CardDescription`, map 6장), `features/mypage/profile-card.tsx`(`Card` > `CardHeader`(`CardTitle text-base` · `CardDescription`) + `CardContent className='flex flex-col gap-4'`). JSX 9.
- (b) `@sharpening/shadcn/components/card`
- (c) 로컬의 `size` prop · `ring-1` · `py-4 gap-4` 가 없다. `Card` 는 `flex flex-col border border-border bg-card shadow-none`(패딩 · 간격 0), `CardHeader` 는 `flex flex-col gap-1 border-b p-3`, `CardTitle` 은 `h3 text-sm font-semibold`(로컬 `div font-medium`), `CardDescription` 은 `p text-xs`, `CardContent` 는 `p-3`, `CardFooter` 는 `border-t bg-muted/35 p-3`, `CardAction` 은 `ms-auto`. `asChild` 없음.
- (d) 사용처 수정
    - `feature-section.tsx` 48 ~ 52: 헤더만 있는 카드는 `CardHeader` 의 `border-b` 와 `Card` 아래 테두리가 겹쳐 2px 가 된다(RULES 4절 이중 보더). `CardHeader` 대신 `CardContent`(테두리 없음)를 쓰거나 `CardHeader className='border-b-0'`. `CardTitle` 의 `text-base` 삭제.
    - 같은 파일 39줄 격자(`grid gap-6 ...`)는 Sharpening 카드 격자 규칙(`grid gap-px bg-border` + `Card className='border-0'`, data-display 명세 1절)으로 바꿀지 layout-spec 이 정한다.
    - `profile-card.tsx` 56: `text-base` 삭제. 68줄 저장 버튼(`self-end`)은 `CardFooter className='justify-end'` 로 옮기는 것을 권장. 페이지 `h1`(47줄) 다음 제목이 `h3` 이 되어 `h2` 가 빠진다(제목 계층, RULES 7절).
- (e) 패키지로 교체(사용처 수정).

### 1-7. checkbox

- (a) `features/storage/file-grid/file-list-row.tsx` 67줄 1개(`checked`, `onCheckedChange`, `onClick` 전파 중단).
- (b) `@sharpening/shadcn/components/checkbox`
- (c) API 동일. 표시 아이콘 lucide `Check` · `Minus`(반선택), `rounded-[var(--sp-radius-control)]`, 포커스 `border-ring`, 비활성 40. 로컬의 히트 영역 확장(`after:-inset-x-3 after:-inset-y-2`)이 없다.
- (d) import 경로만. 접근 이름이 없다(기존 결함). `aria-label={name}` 을 준다. 행 전체 클릭이 같은 토글을 하므로 굵은 포인터 터치 영역은 필수가 아니다(PITFALLS E-06 도 `Checkbox` 를 28px 아이콘 버튼 검사에서 뺀다).
- (e) 패키지로 교체(그대로).

### 1-8. context-menu

- (a) `features/storage/file-context-menu.tsx` 1개(`ContextMenu` · `Trigger asChild` · `Content` · `Item` 4 · `Separator`). 트리거가 되는 곳은 `file-grid/file-card.tsx`(`button`), `file-grid/file-list-row.tsx`(`div`), `file-tree/tree-node.tsx` · `tree-file-node.tsx`(`button`) 4곳.
- (b) `@sharpening/shadcn/components/context-menu`
- (c) 패키지 export 는 `ContextMenu` · `Trigger` · `Content` · `Item` · `Separator` · `Label` 6개뿐이다. `CheckboxItem` · `RadioItem` · `RadioGroup` · `Shortcut` · `Group` · `Portal` · `Sub` 계열 없음(모두 미사용). `Item` 은 `variant` · `inset` 없음, `h-7 px-2 gap-2 leading-none focus:bg-muted focus:text-foreground`, svg 를 `[&_svg]:size-3.5` 로 강제한다. `Trigger` 가 로컬처럼 `select-none` 을 붙이지 않는다. `Content` 는 `min-w-44 p-1 border shadow-lg`, `collisionPadding` 8, 최대 높이 · 스크롤 없음.
- (d) 사용처 수정
    - 30 · 35 · 41 · 47줄 아이콘의 `className='mr-2 size-4'` 삭제(항목이 `gap-2` 를 갖고, 크기는 14px 로 강제됨).
    - 46줄 삭제 항목 `className='text-destructive'` 는 포커스 때 `focus:text-foreground` 에 덮인다. `className='text-destructive focus:bg-destructive/10 focus:text-destructive'` 로.
    - 27줄 `<ContextMenuTrigger asChild className='select-none'>`(Slot 이 자식 className 과 합친다). 우클릭 · 길게 누르기 때 글자 선택을 막는다.
- (e) 패키지로 교체(사용처 수정).

### 1-9. dialog

- (a) `features/storage/create-folder-dialog.tsx`(Dialog · Content · Header · Title · `VisuallyHidden.Root` 로 감싼 Description · Footer), `features/storage/rename-dialog.tsx`(Dialog · Content · Header · Title · Description), `features/storage/rename-form.tsx`(`DialogFooter` 만). JSX 12.
- (b) `@sharpening/shadcn/components/dialog`
- (c) API 차이
    - `showCloseButton` → `hasCloseButton`(기본 `true`). 기본 닫기 버튼의 `aria-label='닫기'` 는 바꿀 수 없다(로컬은 `sr-only` 영어 `Close`).
    - `DialogContent` 패딩 0, `max-w-md`(로컬 `sm:max-w-sm`, 384 → 448px), `fixed inset-0 m-auto h-fit`. `DialogHeader` 는 `border-b p-4`, 닫기 버튼이 있으면 `pe-11`. `DialogFooter` 는 `border-t bg-muted/35 p-3`, `showCloseButton` prop 없음. `DialogPortal` · `DialogOverlay` export 없음(미사용).
    - `DialogTitle` `text-sm font-semibold`, `DialogDescription` `text-xs`. 닫히면 연 요소로 포커스 복귀.
- (d) 사용처 수정
    - `create-folder-dialog.tsx` 43줄, `rename-form.tsx` 23줄의 본문 `div` 에 `p-4` 를 더한다(헤더 · 푸터 구분선이 좌우 끝까지 닿게 하는 RULES 4절 구조).
    - 닫기 버튼: (A) 기본값 유지 — en · jp 화면에서 접근 이름이 한국어. (B) `hasCloseButton={false}` + 헤더에 `DialogClose asChild` > `Button variant='ghost' size='icon-xs' aria-label={t.close}`(+ `DialogHeader className='pe-11'`) — mail `features/account-management/dialog-close-button.tsx` 와 같은 방식. (C) `hasCloseButton={false}` 만 — 푸터 "취소" 와 `Escape` 로 닫는다. 권장은 B(mail D-13). `close` 문구 키가 필요하다(4-3).
    - `VisuallyHidden.Root` 는 그대로 동작한다. `DialogDescription className='sr-only'` 로 바꾸면 `radix-ui` 직접 import 2곳이 사라진다(선택).
    - 저장 버튼의 진행 문구 `'...'`(`create-folder-dialog.tsx` 59, `rename-form.tsx` 38)는 `Spinner` 로(3-15).
- (e) 패키지로 교체(사용처 수정).

### 1-10. dropdown-menu

- (a) 3개 파일, JSX 29.
    - `features/header/locale-dropdown.tsx`: `Trigger asChild` > `Button ghost icon-xs`, `Content align='end'`, `Item` map 3(현재 로케일에 `className='bg-muted'`).
    - `features/header/user-dropdown.tsx`: `Trigger asChild` > 스타일 없는 `button`(`outline-none`), `Content align='end' className='w-56'`, `Label className='font-normal'`(아바타 · 이름 · 이메일), `Separator` 3, `Item asChild` > `Link` 2, `Sub` · `SubTrigger` · `SubContent`(로케일 map 3), `Item`(로그아웃).
    - `features/storage/view-toggle.tsx`: 정렬 메뉴(`Item` map 3 + `Separator` + 오름 · 내림 2)와 필터 메뉴(`Item` map 5), 선택 표시는 모두 `className='bg-muted'`.
- (b) `@sharpening/shadcn/components/dropdown-menu`
- (c) API 차이
    - 패키지 export: `DropdownMenu` · `Trigger` · `Group` · `Content` · `Item` · `CheckboxItem` · `RadioGroup` · `RadioItem` · `Separator` · `Label` · `Shortcut`. 없음: `Portal` · `Sub` · `SubTrigger` · `SubContent`(user-dropdown 이 씀).
    - `Item`: `variant` · `inset` 없음, `h-7`, svg `size-3.5` 강제, `focus:bg-muted`.
    - `Content`: `align` 기본값을 정하지 않음(Radix 기본 center, 로컬 start). 모든 사용처가 `align='end'` 를 넘겨 영향 없음. 폭 `min-w-44`(로컬은 트리거 폭 · `min-w-32`), 최대 높이 · 스크롤 없음, `collisionPadding` 8.
    - `Label`: `px-2 py-1 text-2xs font-medium tracking-[0.025em] text-muted-foreground uppercase`.
    - `RadioItem` · `CheckboxItem`: 선택 표시가 시작 쪽(`inset-s-2`, `ps-7`). `RadioItem` 은 작은 사각(`Square size-2`), svg 크기를 강제하지 않는다.
- (d) 사용처 수정
    - user-dropdown 47 ~ 58: `DropdownMenuLabel` 의 `uppercase` 가 안쪽 이름 · 이메일까지 대문자로 바꾼다(`text-transform` 상속). `Label` 을 `div className='flex items-center gap-3 px-2 py-1.5'` 로 바꾸거나 `className='normal-case tracking-normal font-normal text-foreground'` 로 덮는다.
    - user-dropdown 73 ~ 85 의 하위 메뉴: 2-1.
    - 선택 상태를 `bg-muted` 로 표시하는 6곳(locale-dropdown 28, user-dropdown 80, view-toggle 94 · 99 · 103 · 121)은 포커스 배경과 같아 구분되지 않는다(PITFALLS F-09). `DropdownMenuRadioGroup value onValueChange` + `DropdownMenuRadioItem value` 로 바꾼다. 필터의 `null`(전체)은 RadioGroup 값이 문자열이라 고정 문자열(예: `MIME_FILTER_ALL_VALUE = 'all'`)로 바꿔 넘기고 받을 때 `null` 로 되돌린다. 정렬은 필드 · 순서 두 RadioGroup 을 `Separator` 로 나눈다.
    - 아이콘의 `mr-2 size-4`(user-dropdown 62 · 68 · 75 · 88, view-toggle 100 · 104) 에서 `mr-2` 삭제. `Item` 안은 14px 로 강제되고, `RadioItem` 안 아이콘은 강제되지 않으므로 `size-3.5` 를 남긴다.
    - user-dropdown 39 트리거 `button` 의 `outline-none` 은 포커스 표시를 없앤다(RULES 4절 위반). `Button variant='ghost' size='bar-icon'`(헤더 바 셀) + `aria-label` 로. locale-dropdown 22 도 헤더 바 안이면 `size='bar-icon'`. 둘 다 접근 이름 키가 없다(4-3).
    - `Item asChild` + `Link` 2곳은 그대로 동작한다(props 를 Radix 로 넘김).
- (e) 패키지로 교체(사용처 수정).

### 1-11. go-to-top

- (a) `app/layout.tsx` 44줄 1개(props 없음).
- (b) `@sharpening/shadcn/components/go-to-top`(`GoToTop`, `GoToTopRail`)
- (c) props `threshold`(기본 200) · `targetRef` · `isSmooth` · `className` · `ariaLabel`(기본 `'맨 위로 이동'`). `fixed right-4 bottom-4 z-40`, `Button variant='outline' size='icon'` + `shadow-md`, 숨김 상태는 `inert` + `pointer-events-none`. 비교 표 전체는 setup-plan 5-4.
- (d) 사용처 수정: setup-plan 5-2 의 `shared/provider/app-ui-provider.tsx` 로 옮기고 `ariaLabel={t.goToTop}`. 문서 스크롤 화면(랜딩 · 로그인 · 마이페이지 · 404 · 오류)은 스크롤 내용 끝에 `GoToTopRail` 을 둘지 layout-spec 이 정한다(patterns 문서 2절 "문서 끝 레일"). `/storage` 내용 패널의 "맨 위로" 는 3-17.
- (e) 패키지로 교체(사용처 수정). 로컬 파일 삭제.

### 1-12. input

- (a) `features/mypage/profile-card.tsx` 2, `create-folder-dialog.tsx` 1, `rename-form.tsx` 1.
- (c) API 동일. `rounded-[var(--sp-radius-control)]`, 포커스는 테두리 색만(로컬 `ring-1` 이중 표시 제거), `dark:bg-input/30` 없음, 비활성 40, `aria-invalid:focus-visible:border-ring`.
- (d) 없음. 폼 묶음은 3-16.
- (e) 패키지로 교체(그대로).

### 1-13. label

- (a) `profile-card.tsx` 2, `create-folder-dialog.tsx` 1, `rename-form.tsx` 1.
- (c) API 동일. `font-medium text-foreground gap-1.5` 추가, `group-data-[disabled=true]` 처리 없음, `peer-disabled:opacity-40`.
- (d) 없음.
- (e) 패키지로 교체(그대로).

### 1-14. scroll-area

- (a) `features/storage/file-detail-panel.tsx` 42줄(`className='h-full'`), `features/storage/file-tree/file-tree.tsx` 30줄(`className='min-h-0 flex-1'`).
- (b) `@sharpening/shadcn/components/scroll-area`(`ScrollArea`, `ScrollBar`)
- (c) export 동일. 패키지는 `radix-ui` 의 `ScrollArea` 를 쓴다(로컬은 `@radix-ui/react-scroll-area` 1.2.14 직접. `radix-ui` 1.6.2 가 같은 1.2.14 를 묶는다). 루트에 `overflow-hidden` 추가, 뷰포트 포커스 링 없음(로컬 `focus-visible:ring-[3px]` + `outline-1` 은 RULES 4절 위반), 세로 막대 `w-1.5`, 썸 `rounded-none`. 두 구현 모두 뷰포트 ref 를 밖으로 주지 않는다.
- (d) import 경로만. 이후 `@radix-ui/react-scroll-area` 의존성을 지울 수 있다(7절).
- (e) 패키지로 교체(그대로).

### 1-15. separator

- (a) `profile-card.tsx` 52(가로), `features/storage/action-bar.tsx` 39(세로), `file-detail-panel.tsx` 51 · 66(가로), `view-toggle.tsx` 64 · 84 · 128(세로). JSX 7.
- (c) API 동일. 세로는 `h-full w-px`(로컬 `self-stretch`), 상태 선택자가 `data-[orientation=...]`(로컬은 shadcn 축약 변형 `data-horizontal:`).
- (d) import 경로만. 세로 구분선의 `h-full` 은 부모 높이가 정해져 있어야 늘어난다. 지금 툴바 묶음(`flex items-stretch`)은 높이를 지정하지 않아 구분선이 0px 이 될 수 있다(코드 판독, 화면 미확인). 툴바를 `h-sub-bar` 바로 옮기면서 바 셀에 `border-s` 를 주는 방식(RULES 4 · 5절의 바 셀 규칙)으로 바꾸면 세로 `Separator` 는 필요 없다. 남기면 `className='self-stretch h-auto'` 로 덮는다.
- (e) 패키지로 교체(그대로).

### 1-16. sheet

- (a) `widgets/storage/storage-layout.tsx` 286 ~ 295(`Sheet` · `SheetTrigger asChild` > 모바일 트리 버튼 · `SheetContent side='left' className='w-72 p-0'` > 폴더 트리), `features/storage/file-detail-panel.tsx` 98 ~ 102(`Sheet open onOpenChange` · `SheetContent side='right' className='w-72 p-0'` > 상세 내용). JSX 5.
- (b) `@sharpening/shadcn/components/sheet`
- (c) `showCloseButton` → `hasCloseButton`, 기본 닫기 버튼 `aria-label='닫기'` 고정. `side` 별 `w-80 max-w-[90vw]` + `left-0 border-r` / `right-0 border-l`(`side` API 라 물리 방향 허용, RULES 4절), 표면 `bg-popover shadow-xl`, 오버레이 `bg-black/55`, `animate-sp-sheet-*`. `SheetHeader` `border-b p-4`(+ 닫기 버튼 있으면 `pe-11`), `SheetFooter` `border-t bg-muted/35 p-3`. `SheetPortal` · `SheetOverlay` export 없음(미사용). 닫히면 연 요소로 포커스 복귀.
- (d) 사용처 수정
    - 두 곳 모두 `SheetTitle` 이 없다(기존 결함: Radix Dialog 가 개발 콘솔에 제목 누락 오류를 내고 시트에 접근 이름이 없음). `SheetHeader` + `SheetTitle`(트리: 새 키, 상세: `t.detailTitle`) + `SheetDescription className='sr-only'` 를 둔다.
    - 상세 시트는 지금 로컬 기본 닫기 버튼과 패널 머리의 닫기 버튼(`file-detail-panel.tsx` 46)이 함께 그려진다(기존 결함, 모바일에서 X 두 개). `hasCloseButton={false}` 로 하나만 남긴다.
    - 닫기 버튼은 Sharpening `Sidebar` 모바일 시트 구조를 따른다: `hasCloseButton={false}` + `SheetHeader className='h-sub-bar flex-row items-center justify-between border-b py-0 ps-3 pe-0'` + `SheetClose asChild` > `Button variant='ghost' size='bar-icon' aria-label={t.close} className='border-s'`(mail `features/sidebar/mobile-sidebar-sheet.tsx` 와 같음).
    - `className='w-72 p-0'` 는 유지(`w-72` 가 `w-80` 을 덮음). 트리 시트는 `bg-sidebar text-sidebar-foreground` 를 더한다(3-1).
- (e) 패키지로 교체(사용처 수정).

### 1-17. skeleton-block

- (a) `features/mypage/mypage-loading.tsx` 8, `features/storage/storage-loading.tsx` 13. JSX 21.
- (b) `@sharpening/shadcn/components/skeleton`(`Skeleton`)
- (c) `Skeleton` 은 `animate-pulse rounded-none bg-muted` + 모든 `div` props + `data-slot='skeleton'`. 로컬은 `className` 만 받고 템플릿 문자열이라 클래스 충돌을 정리하지 않았다.
- (d) 사용처 수정: 이름 `SkeletonBlock` → `Skeleton`(21곳). `mypage-loading.tsx` 7 의 `rounded-full` 삭제(아바타가 사각이 됨), 18 의 `ml-auto` → `ms-auto`. 직접 그린 스켈레톤 두 곳은 3-3.
- (e) 패키지로 교체(사용처 수정). 로컬 파일 삭제.

### 1-18. tooltip

- (a) `features/storage/action-bar.tsx`(Tooltip · Trigger asChild · Content 각 4), `features/storage/view-toggle.tsx`(각 3), `widgets/storage/storage-layout.tsx`(`TooltipProvider` 281 · 396줄). JSX 22.
- (b) `@sharpening/shadcn/components/tooltip`
- (c) `TooltipProvider` 가 `delayDuration` 기본값을 정하지 않는다(로컬 0). Radix 기본값은 700ms 로 알려져 있으나 이 조사에서 Radix 소스로 확인하지 않았다(미확인). `Tooltip` · `TooltipTrigger` 에 `data-slot` 없음. `TooltipContent` 는 `sideOffset` 4(로컬 0), `collisionPadding` 8, `rounded-[var(--sp-radius-control)] border bg-popover px-2.5 py-1.5 text-2xs font-medium shadow-md`, 화살표 없음, svg `size-3.5`.
- (d) 사용처 수정
    - 루트 `TooltipProvider delayDuration={200}` 은 setup-plan 5-2 의 `AppUiProvider` 에 둔다(D-8). `storage-layout.tsx` 281 · 396 의 Provider 는 지운다. 남기면 안쪽 Provider 가 이겨 `/storage` 만 다른 지연이 된다.
    - 툴팁 문구는 접근 이름이 아니라 설명이다. 감싼 아이콘 버튼에 같은 문구로 `aria-label` 을 준다: action-bar 42(`t.deselect`) · 51(`t.download`) · 60(`t.rename`) · 69(`t.delete`), view-toggle 67(`t.zoomOut`) · 75(`t.zoomIn`) · 131(`t.upload`).
- (e) 패키지로 교체(사용처 수정).

### 1-19. virtual-scroll

- (a) `app/layout.tsx` 43줄 1개.
- (b) `@sharpening/shadcn/components/virtual-scroll`
- (c) 비교 표는 setup-plan 5-4. 요점: `mode` 를 안 주면 `children` 이 있을 때 `container`, 없을 때 `window`. `window` 트랙은 `fixed top-header-mobile md:top-header`(주 헤더 40 · 44px 아래부터), 폭 10px, 썸 6px, 숨김 1200ms. `container` 모드는 `children` 을 자체 뷰포트(`overflow-y-auto`, 네이티브 막대 숨김)로 감싸고, 드래그 스와이프는 가로 축에서만 켜진다(`handleViewportPointerDown` 319줄, 세로 전용이면 `dnd-kit` 마우스 드래그와 겹치지 않음). 효과가 의존성 배열 없이 렌더마다 리스너 · `ResizeObserver` 를 다시 붙인다(633줄).
- (d) 사용처 수정: `AppUiProvider` 에 `<VirtualScroll mode='window' />`(setup-plan 5-2). 헤더 높이를 토큰(40 · 44px)으로 맞춰야 트랙 시작이 맞는다(지금 `h-9` 36px).
- (e) 패키지로 교체(사용처 수정). 로컬 파일 삭제.

## 2. 패키지에 없는 것

### 2-1. 하위 메뉴 (`DropdownMenuSub` 계열)

- 쓰는 곳: `features/header/user-dropdown.tsx` 73 ~ 85 한 곳(로그인 후 메뉴 안의 언어 선택). `ContextMenu` 하위 메뉴는 storage 에 없다(`ContextMenuSub` 사용 0건). mail `shared/ui/context-menu-sub.tsx` 는 가져올 필요가 없다.
- **A (권장) — 펼치기**: 하위 메뉴를 없애고 같은 메뉴 안에 `DropdownMenuSeparator` + (선택) `DropdownMenuLabel` + `DropdownMenuRadioGroup value={locale} onValueChange={...}` 에 로케일 3개를 `DropdownMenuRadioItem` 으로 둔다. 선택지가 3개뿐이고, mail 도 같은 성격(테마 3개)의 모바일 하위 메뉴를 이렇게 펼쳤다(mail component-mapping 2-11). 보조 파일이 생기지 않고 선택 표시가 F-09 를 따른다. 그룹 라벨을 두면 `language` 키가 필요하다(4-3). 로그인 전 `locale-dropdown.tsx` 와 같은 모양이 된다.
- **B — mail 보조 파일 이식**: `/Users/hyunseokbyun/development/mail/shared/ui/dropdown-menu-sub.tsx` 를 `shared/ui/dropdown-menu-sub.tsx` 로 가져온다. 바꿀 곳은 두 줄이다.
    - 아이콘: `import { ArrowRight01Icon } from '@hugeicons/core-free-icons'` · `import { HugeiconsIcon } from '@hugeicons/react'` → `import { CaretRightIcon } from '@phosphor-icons/react'`, 그리는 줄은 `<CaretRightIcon aria-hidden='true' className='ms-auto rtl:rotate-180' />`(storage 에 hugeicons 없음).
    - `cn`: `@shared/lib/utils` → `@shared/util/utils`.
    - 나머지(arrow FC, `data-slot`, `collisionPadding` 8 · `alignOffset` -5 상수, Sharpening 메뉴 항목 · 표면 클래스, `RadixDropdownMenu.Portal`)는 그대로 쓸 수 있다. 의존성은 `radix-ui` 하나다.
    - 전제: 보조 파일과 패키지가 같은 `radix-ui` 인스턴스를 써야 `Sub` 가 부모 메뉴 context 를 찾는다. storage `radix-ui` ^1.6.2(D-1 로 최신 갱신)가 peer `^1.0.0` 을 만족하므로 중첩 설치가 생기지 않을 것으로 보이나, 설치 뒤 `ls node_modules/@sharpening/shadcn/node_modules` 에 `radix-ui` 가 없는지 확인한다(미확인).
- B 를 고르면 `shared/ui` 에 남는 유일한 shadcn 방식 다중 export 파일이 된다(mail 과 같은 예외).

### 2-2. 메뉴 항목 `variant='destructive'`

- storage 는 `variant` 를 쓰지 않고 `className='text-destructive'` 를 쓴다(context-menu 46). 포커스 색 처리는 1-8.

### 2-3. 앱이 그리는 닫기 버튼 (문구 i18n)

- 패키지의 기본 닫기 버튼은 `'닫기'` 가 고정이라(4-1), en · jp 화면을 맞추려면 앱이 닫기 버튼을 그린다. 쓰일 곳: 대화상자 2(폴더 만들기, 이름 바꾸기), 시트 2(모바일 트리, 모바일 상세), 이미지 미리보기 1, 데스크톱 상세 패널 머리 1.
- 대화상자형(`DialogClose` + `icon-xs` 절대 배치)과 바 셀형(`SheetClose` + `bar-icon` + `border-s`)이 각각 2회 이상 쓰이므로 공용 조각으로 뺄 조건(공통화 "2회 이상")을 만족한다. 위치는 `shared/ui`(예: `dialog-close-button.tsx`) 또는 각 기능 폴더 중 메인 세션이 정한다. mail 은 `features/account-management/dialog-close-button.tsx` 에 두었다.
- `DialogClose` 와 `SheetClose` 는 둘 다 Radix `Dialog.Close` 다(`data-slot` 만 다름). 어느 쪽이든 같은 Dialog context 안에서 동작한다.

### 2-4. 굵은 포인터 터치 영역 문자열

- `COARSE_POINTER_TOUCH_TARGET` 은 export 되지 않는다(0절). `Button` 의 `icon` · `icon-xs` · `icon-sm` 은 이미 가지고 있으므로, 아이콘 버튼을 `Button` 으로만 만들면 복사가 필요 없다.
- 복사가 필요한 경우: `icon*` 가 아닌 크기로 만든 아이콘 버튼(PITFALLS T-04, 예: 3-5 의 `sm` 페이지 버튼), 원시 `button` 으로 만든 작은 컨트롤. 값은 `'pointer-coarse:after:absolute pointer-coarse:after:top-1/2 pointer-coarse:after:left-1/2 pointer-coarse:after:size-(--sp-dim-touch-min) pointer-coarse:after:-translate-1/2'` 이고 요소에 `relative` 를 함께 준다. 2회 이상 쓰이면 `shared/constant` 에 상수로 둔다.

### 2-5. 로컬로 남는 화면 조각

패키지에 대응이 없어 `features` 에서 Sharpening 클래스로 다시 칠하는 것: 폴더 트리 행과 트리 패널 틀(3-1), 데스크톱 상세 레일(3-10), 파일 카드(3-11), 업로드 · 삭제 진행 패널(3-7), 드롭 오버레이(3-19), 드래그 미리보기(`DragOverlay` 안 상자, 6-1).

## 3. storage 가 직접 그린 UI 중 패키지 후보

### 3-0. 요약

| # | 지금 | 패키지 후보 | 권장 |
| --- | --- | --- | --- |
| 3-1 | 폴더 트리 영역(`aside w-64` + 모바일 `Sheet`) | `Sidebar` | 쓰지 않음. 로컬 `aside` 에 `Sidebar` 클래스 값 + 모바일 패키지 `Sheet` |
| 3-2 | 용량 막대(`quota-bar.tsx`) | `Progress` | 씀 |
| 3-3 | 스켈레톤(`file-grid` · `file-list` 로딩) | `Skeleton` | 씀 |
| 3-4 | 빈 폴더 문구 | `Empty` | 씀 |
| 3-5 | 페이지 이동(이전 · `n / m` · 다음) | `Pagination` · `Paginator` | `Paginator` 쓰지 않음. `Pagination` 합성(`PaginationLink asChild` + `button`) 또는 `Button` 두 개 |
| 3-6 | 이미지 미리보기(직접 만든 포털 오버레이) | `ImageLightbox` · `Dialog` | `Dialog` 로 같은 구조를 조립(i18n 닫기). `ImageLightbox` 는 한국어 고정 문구 때문에 쓰지 않음 |
| 3-7 | 업로드 · 삭제 진행 패널 | `Progress` · `Spinner` | 패널은 로컬, 막대 · 진행 표시는 패키지 |
| 3-8 | 격자 · 목록 전환 버튼 2개 | `ToggleGroup` | 씀(`variant='flush'`) |
| 3-9 | 정렬 · 필터 메뉴 | `DropdownMenuRadioGroup` · `RadioItem` | 씀 |
| 3-10 | 상세 패널 | `Sheet`(모바일) | 데스크톱은 로컬 레일, 모바일은 패키지 `Sheet` |
| 3-11 | 파일 카드 | `Card` · `Item` | 쓰지 않음. 로컬 `button` 에 카드 표면 클래스 |
| 3-12 | 목록 보기 | `Table` · `Item` | `Table` 권장 |
| 3-13 | 배지 | `Badge` | 지금 배지 형태 UI 없음. 넣으면 새 표시가 되므로 기본은 쓰지 않음 |
| 3-14 | 아바타 | `Avatar` | 1-2 |
| 3-15 | 진행 표시(`'...'`, 회전 상자) | `Spinner` | 씀(`label` 전달) |
| 3-16 | 입력 폼(`Label` + `Input`) | `Field` · `FieldLabel` · `Input` | 씀 |
| 3-17 | 전역 스크롤 | `VirtualScroll mode='window'` · `GoToTop` · `GoToTopRail` | 씀(setup-plan 5-2). `/storage` 내용 패널의 "맨 위로" 는 결정 필요 |
| 3-18 | 토스트 | `Toaster` | 씀(setup-plan 5-2) |
| 3-19 | 드롭 오버레이 | `Empty hasReticle` | 선택(로컬 유지도 가능) |
| 3-20 | 툴팁 | `Tooltip` | 1-18 |
| 3-21 | 제목 · 큰 글자(랜딩 · 로그인 · 마이페이지 · 404 · 오류) | `Typography` | 씀 |
| 3-22 | 오류 화면(`app/error.tsx`) | `Alert` | 씀 |
| 3-23 | 헤더 버튼(로케일 · 사용자 · D-3 테마 순환) | `Button size='bar-icon'` | 씀 |

### 3-1. 폴더 트리 영역 → `Sidebar` 쓰지 않음

- 지금: `widgets/storage/storage-layout.tsx` 284 `aside className='hidden w-64 shrink-0 overflow-hidden border-r md:block'` 안에 `FileTree`(ScrollArea 트리 + 아래쪽 "새 폴더" 버튼과 용량 막대 두 줄). 768px 미만은 같은 트리를 `Sheet side='left'` 에 넣고 화면 왼쪽 아래 고정 버튼으로 연다.
- 패키지 `Sidebar`(`components/sidebar.tsx`) 실제 API
    - props: `isCollapsed` · `collapsed` · `onToggle` · `isMobileOpen` · `onMobileOpenChange` · `hasKeyboardShortcut` · `brand` · `footer` + `aside` props. 내보내는 것은 `Sidebar`, `SidebarNavItem` 둘뿐.
    - 데스크톱: `aside hidden md:flex w-64 / w-12(접힘) border-e border-sidebar-border bg-sidebar`, 맨 위 `data-slot='sidebar-header'`(`h-sub-bar border-b`)는 늘 그려진다. `onToggle` 이 있으면 접기 버튼, 접히지 않았으면 `brand`. `children` 은 `nav aria-label='주 메뉴' overflow-y-auto` 안에 들어간다. `footer` 는 `h-sub-bar` 한 줄 고정.
    - 모바일: `onMobileOpenChange` 를 넘겼을 때만 `Sheet side='left' w-72` 를 그린다(제어형, 여는 버튼은 앱이 그림). 시트 머리 제목은 `brand ?? '메뉴'`, 설명 `'모바일 내비게이션 메뉴'`(sr-only), 닫기 `aria-label='닫기'`, 목록 `nav aria-label='모바일 주 메뉴'`.
    - `hasKeyboardShortcut` 이면 Ctrl/Cmd+B 로 `onToggle`.
- 맞지 않는 이유
    - 접기는 지금 없는 기능이다(D-6). `onToggle` 을 주지 않으면 머리에 `brand` 만 남는데, 트리에는 제목이 없어 머리를 채우려면 새 내용이 필요하다(D-7 "내용 없는 요소를 만들지 않는다").
    - `footer` 가 40px 한 줄이라 "새 폴더" 버튼 + 용량 막대(두 줄)를 담지 못한다.
    - 접근 이름 5개가 한국어 고정이다(4-1). storage 는 ko · en · jp.
    - mail 은 접기 기능과 Ctrl+B 를 이미 가지고 있어 패키지를 썼다(mail decisions D-5). storage 는 조건이 다르다.
- 권장: 로컬 `aside` 를 `Sidebar` 의 클래스 값으로 칠한다 — `hidden w-rail shrink-0 flex-col border-e border-sidebar-border bg-sidebar text-sidebar-foreground md:flex`. 트리 행은 `SidebarNavItem` 값(`h-9 px-3 text-xs leading-none font-medium`, 활성 `bg-sidebar-accent font-semibold text-sidebar-accent-foreground`, 호버 `hover:bg-sidebar-accent/70`, 포커스 `focus-visible:-outline-offset-1`)을 참고하되 트리 밀도에 맞게 높이는 layout-spec 이 정한다. 들여쓰기는 인라인 `paddingLeft` → `paddingInlineStart`(6절). 모바일은 패키지 `Sheet` + 1-16 의 바 셀 닫기 구조. 여는 버튼은 `storage-layout.tsx` 288 의 고정 버튼 대신 보조 바(`h-sub-bar`) 안 `bar-icon` 셀에 두는 것을 권장(배치는 layout-spec).
- 패키지 `Sidebar` 를 쓰기로 하면: `brand` 에 i18n 문구, `children` 에 `div min-h-0 flex-1 overflow-y-auto`(트리) + 아래 묶음을 넣는 구성이 가능하나, 위 고정 문구 5개가 남고 아래 묶음이 `nav` 안에 들어간다.

### 3-2. 용량 막대 → `Progress`

- 지금: `features/storage/file-tree/quota-bar.tsx` 16 ~ 24. 직접 만든 막대 + 80% 이상 `bg-orange-500`, 95% 이상 `bg-destructive`, 문구 `text-[10px]`.
- 패키지 `Progress`(`components/progress.tsx`): Radix Progress, props 는 Radix Root(`value`, `max` 기본 100 · 0 이하면 100). 값을 0 ~ max 로 자르고 `aria-valuenow` 를 넣는다. 루트 `relative h-1.5 w-full overflow-hidden rounded-none bg-muted`, 채움 `bg-primary` 고정(색 prop 없음).
- 권장: `<Progress value={pct} aria-labelledby={문구 id} />`. 경고 색은 루트 className 의 자식 선택자로 바꾼다: `[&>[data-slot=progress-indicator]]:bg-warning` · `...:bg-destructive`(`bg-orange-500` 은 RULES 3절 위반). 문구는 `font-mono text-2xs tabular-nums text-muted-foreground`(RULES 2절: 파일 크기 · 백분율은 수량). 접근 이름을 `aria-label` 로 주려면 새 키가 필요하다(4-3). 지금 막대에는 역할 · 이름이 없다(기존 결함).

### 3-3. 스켈레톤 → `Skeleton`

- 지금: `features/storage/file-grid/file-grid.tsx` 27 ~ 38(`animate-pulse` 상자 안 `rounded bg-muted` div), `file-grid/file-list.tsx` 24 ~ 37(같음), 그리고 `SkeletonBlock` 두 화면(1-17).
- 패키지 `Skeleton` 은 `div` props 를 받는 `animate-pulse rounded-none bg-muted`. 권장: 위 직접 그린 막대를 `Skeleton` 으로 바꾸고 `rounded` 를 없앤다(RULES 1절. 맨 `rounded` 는 Sharpening 반경 토큰을 거치지 않는다). 스켈레톤 모양은 결과와 같은 높이 · 열 구조로(patterns 3절).

### 3-4. 빈 상태 → `Empty`

- 지금: `file-grid.tsx` 40 ~ 42, `file-list.tsx` 39 ~ 41 — `div ... py-20 text-sm text-muted-foreground` 에 `t.emptyFolder`.
- 패키지 `Empty`(`components/empty.tsx`): 단일 컴포넌트. `title: string`(필수) · `description?: string` · `icon?: ReactNode` · `action?: ReactNode` · `hasReticle`(`reticle`) + `div` props. 표면 `flex min-h-44 flex-col items-center justify-center gap-2.5 bg-card p-6`, 아이콘 칸 `size-14 text-muted-foreground`(아이콘 크기는 정하지 않음), 제목은 `<p className='text-sm font-semibold'>`. 고정 문구 없음.
- 권장: `<Empty title={t.emptyFolder} icon={<FolderOpenIcon className='size-6' />} className='flex-1' />`(아이콘을 둘지는 선택). `action` 은 두지 않는다 — 업로드 버튼이 툴바에 이미 있어 같은 동작을 하나 더 만드는 것이 된다. `title` 이 `<p>` 이므로 화면 전체가 빈 상태인 404 에는 쓰지 않는다(PITFALLS A-12).

### 3-5. 페이지 이동 → `Pagination` 합성, `Paginator` 쓰지 않음

- 지금: `file-grid.tsx` 53 ~ 65, `file-list.tsx` 57 ~ 69 — `Button ghost icon-xs` 이전 · 다음 + `{page} / {totalPages}`. 페이지 상태는 zustand `page` 다(URL 아님). 두 파일의 블록이 같다.
- 패키지 실제 API
    - `Pagination`(`nav role='navigation' aria-label='페이지 이동'`, `variant='default' | 'flush'`), `PaginationContent` · `PaginationItem` · `PaginationLink`(`<a>`, `isActive`, `asChild`, `size` 기본 `icon-sm`) · `PaginationPrevious` · `PaginationNext`(`aria-label='이전 페이지'` · `'다음 페이지'`, 글자 `'이전'` · `'다음'`) · `PaginationEllipsis`. 모두 props 가 기본값 뒤에 펼쳐져 `aria-label` 과 `children` 을 덮을 수 있다.
    - `PaginationPrevious` · `PaginationNext` 는 안에서 아이콘과 글자 두 자식을 `PaginationLink` 에 넘기므로 `asChild` 를 주면 `Slot` 에 자식이 둘이 되어 예외가 난다(PITFALLS A-10). 즉 `href` 있는 `<a>` 로만 쓸 수 있다.
    - `Paginator`: `currentPage` · `totalPages` · `windowSize` · `variant` · `hasEdgeButtons` · `onPageChange` · `getHref` · `className`. 안의 링크가 `href='#page-n'` `<a>` 이고(`onPageChange` 가 있으면 `preventDefault`), `'첫 페이지'` · `'마지막 페이지'` · `'이전 페이지'` · `'다음 페이지'` · `'이전'` · `'다음'` · `'페이지 이동'` 을 바꿀 prop 이 없다. 화면이 `n / m` 에서 번호 목록으로 바뀐다.
- 권장: `Paginator` 는 쓰지 않는다(고정 한국어, 상태형 페이지에 링크). `Pagination` 을 쓰려면 `PaginationLink asChild` 에 `<button type='button' disabled={...} onClick={...} aria-label={t.previousPage}>` 하나를 넘기고(자식 하나라 `Slot` 이 동작), `Pagination aria-label` 은 새 키, 위치 문구 `n / m` 은 `font-mono text-2xs tabular-nums`(RULES 2절 위치 표시). `size='sm'` 같은 `icon*` 밖 크기를 쓰면 `relative` + 2-4 문자열을 준다(T-04). 더 단순한 대안은 지금 구조를 유지하고 `Button variant='outline' size='icon-sm'` 두 개 + `aria-label={t.previousPage}` · `{t.nextPage}`(두 키는 있으나 지금 쓰이지 않음)로 칠하는 것이다. 두 파일의 같은 블록은 공용 조각으로 뺄 수 있다(2회 이상).

### 3-6. 이미지 미리보기 → `Dialog` 로 조립 (ImageLightbox 쓰지 않음)

- 지금: `features/storage/image-preview.tsx`. `createPortal` 로 `fixed inset-0 z-[100] bg-black/80` 오버레이를 직접 그리고, 창 `keydown` 으로 Escape 를 처리하며, `text-white` 닫기 버튼과 `border-2 border-white` 회전 상자를 쓴다. 역할 · 포커스 가둠 · 포커스 복귀가 없다(기존 결함).
- 패키지 `ImageLightbox`(`components/image-lightbox.tsx`): props `images: { id, url, alt?, caption? }[]` · `initialIndex` · `isOpen` · `onOpenChange` · `className`. 패키지 `Dialog`(`hasCloseButton={false}`, `max-w-5xl h-[90dvh] bg-sidebar p-0`) 안에 `h-sub-bar` 머리(`n / m` + 캡션 + `bar-icon` 닫기)와 `MediaImage`(`<img>`, 로드 전 `Skeleton`, 실패 시 `fallbackLabel`)를 그린다. 이미지가 2장 이상일 때만 이전 · 다음 버튼과 화살표 키. 고정 문구 `'이미지 상세 보기'`(sr-only 제목) · `'라이트박스 닫기'` · `'이전 이미지'` · `'다음 이미지'` 는 바꿀 prop 이 없다.
- 권장: storage 미리보기는 한 장이라 이전 · 다음이 필요 없고, 고정 문구 두 개가 en · jp 에 남는다. 패키지 `Dialog`(`hasCloseButton={false}`)로 같은 구조(머리 `h-sub-bar` 에 파일 이름 `truncate` + 2-3 의 바 셀 닫기, 본문 `bg-sidebar`)를 조립하고 `DialogTitle` 에 파일 이름을 준다. 이미지는 패키지 `MediaImage`(`@sharpening/shadcn/components/media-image`, `src` · `alt` · `subSrc` · `containerClassName` · `fallbackLabel`)로 원본 URL 이 오기 전 썸네일을 `subSrc` 로 둘 수 있다(동작은 화면 확인 필요). `next/image` 를 유지하려면 `MediaImage` 대신 지금 `Image` 를 쓴다(frontend 규칙 9절은 `next/image` 기본). Escape · 바깥 클릭은 `Dialog` 가 맡으므로 21 ~ 28줄 `useEffect` 는 지운다. 회전 상자는 `Spinner`(3-15).
- 같은 파일 15 ~ 19줄의 인라인 쿼리 키 `['drive', 'preview', ...]` 는 query 규칙(QUERY_KEY · `queryOptions`) 위반이다(기존 코드, 보고만).

### 3-7. 업로드 · 삭제 진행 패널 → 로컬 패널 + `Progress` · `Spinner`

- 지금: `widgets/storage/upload-toast.tsx`. `fixed bottom-4 right-4 z-50 w-80 border bg-background p-3 shadow-lg` 패널에 삭제 진행(막대 · `animate-pulse` 휴지통)과 업로드 목록(파일별 상태 아이콘 `text-green-500` · 제거 버튼 · 막대), "완료 지우기" 버튼.
- 패키지 후보: `Toaster` 는 sonner 알림이라 항목별 진행 막대 · 제거 · 일괄 지우기를 담지 못한다. `Progress`(3-2), `Spinner`(3-15), `Alert`(왼쪽 4px 강조선 표면, 정적).
- 권장: 패널은 로컬로 두고 `Toaster` 표면 값으로 칠한다 — `rounded-[var(--sp-radius-control)] border border-border bg-popover text-popover-foreground shadow-none`(RULES 4절: 그림자 허용 목록에 없음, `Toast` 는 `shadow-none`). 막대 2곳(35 ~ 40, 68 ~ 70)은 `Progress`(삭제 막대는 채움 색을 `destructive` 로, 3-2 의 선택자). 진행 중 표시는 `Spinner label={...}`, 완료 · 실패 아이콘은 `text-success` · `text-destructive`. 진행 수 `deleting(current, total)` 문구의 숫자는 `tabular-nums`. 아이콘만 있는 제거 · 지우기 버튼(50, 62)에 `aria-label`(새 키).
- 위치: 패키지 `Toaster`(`bottom-right`) · `GoToTop`(`right-4 bottom-4`)과 같은 모서리라 겹친다(setup-plan 5-4). 또 `Toaster` 가 생기면 파일마다 `toast.success(t.uploadSuccess)` 가 이 패널과 함께 나온다(`storage-layout.tsx` 230). 위치 · 중복 처리는 결정 필요(8절).

### 3-8. 보기 전환 → `ToggleGroup`

- 지금: `view-toggle.tsx` 55 ~ 60 — `Button` 두 개, 선택된 쪽 `variant='secondary'`, `aria-label` · `aria-pressed` 없음.
- 패키지 `ToggleGroup`(`components/toggle-group.tsx`): Radix ToggleGroup Root props + `variant='default' | 'flush'` · `size='sm' | 'default'`. `flush` 는 `h-full rounded-none border-y-0 border-e-0 border-s`. `ToggleGroupItem` 은 `h-full px-2.5 text-2xs border-e last:border-e-0`, 켜짐 `bg-foreground text-background`, svg `size-3.5` 강제, 포커스 `ring-1 ring-inset`.
- 권장: `<ToggleGroup type='single' variant='flush' value={viewMode} onValueChange={(value) => value && setViewMode(value as ViewMode)}>`. `type='single'` 은 같은 항목을 다시 누르면 빈 문자열을 넘기므로 빈 값을 무시해야 한다. 값 좁히기는 `as` 대신 `value === 'grid' || value === 'list'` 판정을 권장(common 규칙 5.4). 항목 2개에 `aria-label`(새 키 2개, 4-3). Radix ToggleGroup 이 `aria-pressed` 대신 라디오 의미를 주는지는 이 조사에서 확인하지 않았다(미확인).
- 확대 · 축소 버튼(67 · 75)은 상태 전환이 아니라 동작이라 `Button` 으로 둔다(바 안이면 `size='bar-icon'`).

### 3-9. 정렬 · 필터 메뉴 → `DropdownMenuRadioGroup`

- 1-10(d) 의 RadioGroup 변환. 트리거 두 개(88, 112)는 아이콘만 있어 `aria-label` 이 필요하다(새 키 `sort` · `filter`). 필터가 켜진 상태를 트리거의 `variant='secondary'` 로 보이는 지금 방식은 유지할 수 있으나, 색만으로 상태를 전하지 않도록(RULES 3절) `aria-label` 에 현재 값을 넣거나 `Marker` 같은 표식을 두는 것은 선택이다.

### 3-10. 상세 패널 → 데스크톱 로컬 레일 + 모바일 `Sheet`

- 지금: `features/storage/file-detail-panel.tsx`. 768px 이하(`useMediaQuery('(max-width: 768px)')`)는 `Sheet side='right'`, 그 위는 `aside className='hidden w-72 shrink-0 border-l md:block'`. 내용은 `ScrollArea` 안 `p-4` 묶음에 제목 · 닫기 · 미리보기 · 속성 행.
- 패키지에는 인스펙터 레일 컴포넌트가 없다. 토큰 `w-context-panel`(`--sp-dim-context-panel-width` 20rem = 320px)이 있다.
- 권장: 데스크톱은 로컬 `aside` 를 `w-context-panel`(또는 지금 288px 유지) `border-s border-border bg-card` 로, 머리는 `h-sub-bar border-b` 에 제목 + 바 셀 닫기(2-3), 본문은 외곽 `p-0` 에 영역별 패딩(RULES 4절 "외곽 무패딩" — 지금 `p-4` 안에 `Separator` 를 둬서 구분선이 좌우 끝에 닿지 않음). 속성 행(`detail-row.tsx`)의 `text-[10px]` 라벨은 `Typography variant='micro'` 값(`text-2xs font-medium tracking-[0.025em] uppercase text-muted-foreground`) 또는 `text-2xs`. 크기 · 날짜 · ID 값은 `font-mono tabular-nums`(RULES 2절 시간 · 수량 · 식별자). 모바일은 패키지 `Sheet`(1-16).
- 공개 전환(76 ~ 86)은 라벨 + 아이콘 버튼이라 상태가 아이콘 색으로만 보인다(`text-green-500`). `Switch`(`@sharpening/shadcn/components/switch`)로 바꾸면 켜짐 상태가 명확해지지만 상호작용 모양이 바뀐다. 최소 변경은 `aria-pressed={isPublic}` + `aria-label={t.togglePublic}` + 색 `text-success`. 선택은 메인 세션.

### 3-11. 파일 카드 → 로컬 `button`, `Card` · `Item` 쓰지 않음

- 지금: `features/storage/file-grid/file-card.tsx` 63 ~ 91 — `useDraggable` · 컨텍스트 메뉴 트리거 · 단일/더블 클릭을 가진 `button`.
- `Card` 는 `div` 구조 컨테이너(`CardHeader` 의 `border-b` 등 문서형)라 상호작용 요소가 될 수 없고, `Item` 은 `div` 행에 `title` 문자열 필수다.
- 권장: 로컬 `button` 을 카드 표면 값(`rounded-none border border-border bg-card hover:bg-muted/60`, 포커스 `focus-visible:-outline-offset-1` 또는 `outline-none focus-visible:border-ring`)으로 칠한다. 선택 상태는 지금 `border-primary bg-muted` 인데 포커스 표시와 구분되는 표식이어야 한다. 격자는 카드 목록 규칙(행 높이를 늘리지 않음, RULES 6절)과 헤어라인 격자(`gap-px bg-border`) 중 layout-spec 이 정한다. 파일 크기 `text-[10px]` → `font-mono text-2xs tabular-nums`. 확대 단계 글자(`ZOOM_GRID_SIZES` 의 `text-[9px]` · `text-[10px]`)는 6-1. 87줄 고정 한국어 `'업로드 중...'` · `'업로드 실패'` 는 i18n 대상(4-4).

### 3-12. 목록 보기 → `Table` 권장

- 지금: `file-list.tsx` 46 ~ 55 머리 행(`div` + 빈 `span` 두 칸) + `file-list-row.tsx` 의 `div onClick` 행(체크박스 · 아이콘 · 이름 · 크기 · 수정일).
- 패키지 `Table`(`components/table.tsx`): `Table`(`relative w-full overflow-x-auto overflow-y-hidden` 래퍼 + `table text-xs tabular-nums`) · `TableHeader`(`bg-muted/45`) · `TableBody` · `TableRow`(`border-b hover:bg-muted/40`) · `TableHead`(`h-8 px-3 text-start text-2xs uppercase`) · `TableCell`(`px-3 py-2 whitespace-nowrap`). 고정 문구 없음. `Item` 은 열 머리가 없고 `title` 이 문자열 전용이다.
- 권장: 열 머리가 있는 목록이라 `Table` 이 맞다. 숫자 열은 `TableHead` · `TableCell` 에 `text-end`. 이름 칸은 `whitespace-nowrap` 이라 `max-w-0 w-full truncate` 같은 처리가 필요하다(화면 확인). `ContextMenuTrigger asChild` 를 `TableRow` 에 주는 것은 React 19 에서 `ref` 가 일반 prop 으로 `...props` 를 따라가 동작할 것으로 보인다(미확인). 행 전체가 `div onClick` 이라 키보드로 고를 수 없는 것은 기존 결함이다(9절). `TableHead` 의 `uppercase` 는 일본어 · 한국어에 영향이 없고 영어 머리글을 대문자로 바꾼다.

### 3-13. 배지 → 기본은 쓰지 않음

- 지금 배지 형태의 UI 가 없다. 후보는 상세 패널의 공개 · 비공개(`t.publicFile` · `t.privateFile` 키가 있으나 쓰이지 않음)와 카드 · 행의 업로드 실패 표시다. 넣으면 지금 없는 표시가 생기므로 메인 세션이 정한다(D-6). 쓰면 `Badge variant='success' | 'secondary' | 'destructive'`.

### 3-14. 아바타 → 1-2

### 3-15. 스피너 → `Spinner`

- 지금: 저장 버튼 진행 문구 `'...'`(`create-folder-dialog.tsx` 59, `rename-form.tsx` 38, `profile-card.tsx` 69), 미리보기 회전 상자(`image-preview.tsx` 47).
- 패키지 `Spinner`(`components/spinner.tsx`): lucide `Loader2`, svg props + `label`(기본 `'불러오는 중'`, `aria-label` 로 들어감), `role='status'`, 기본 `size-4 animate-spin text-muted-foreground`.
- 권장: 모든 사용처에 `label` 을 넘긴다(새 키 `loading`, 4-3). 채워진(`default`) 버튼 안에서는 `className='size-3.5 text-current'`(muted 색이 primary 배경 위에 그려지지 않게, mail 과 같음). 버튼 문구 자리를 바꾸면 버튼 폭이 흔들리지 않는지 화면 확인.

### 3-16. 입력 폼 → `Field` · `FieldLabel` · `Input`

- 지금: `create-folder-dialog.tsx` 43 ~ 53, `rename-form.tsx` 23 ~ 32, `profile-card.tsx` 60 ~ 67 — `div flex flex-col gap-2` > `Label` + `Input`.
- 패키지 `Field`(`div role='group' flex flex-col gap-1.5`) · `FieldLabel`(`Label` + `data-[invalid=true]:text-destructive`) · `FieldDescription` · `FieldError`(`role='alert'`, `errors` 배열 또는 children) · `FieldSet` · `FieldLegend` · `FieldGroup`. `orientation` · `FieldContent` 없음.
- 권장: `div` → `Field`, `Label` → `FieldLabel`. 지금 입력 검증 문구가 없어 `FieldError` 는 쓰지 않는다. 마이페이지 폼은 편집 필드 하나라 `useState` 로 충분하다(frontend 규칙 8.4, CHECKLIST 16 은 다필드 폼 대상).

### 3-17. 전역 스크롤 → `VirtualScroll mode='window'` · `GoToTop` · `GoToTopRail`

- 전역 배치는 setup-plan 5-2 · 5-4.
- `/storage`(D-4 뷰포트 고정 워크벤치)는 창이 스크롤되지 않아 `GoToTop` 이 보이지 않는다. 지금은 내용이 길면 창이 스크롤되어 `/storage` 에서도 "맨 위로" 버튼이 나온다(코드 판독: 셸이 `h-[calc(100svh-2.25rem)]` 인데 `overflow` 를 막지 않아 내용이 넘치면 문서가 스크롤됨, 화면 미확인). 이 동작을 남기려면 내용 패널 스크롤 요소를 `GoToTop targetRef` 로 넘겨야 한다.
    - 패키지 `ScrollArea` · `VirtualScroll container` 모두 안쪽 뷰포트 ref 를 밖으로 주지 않는다. 내용 패널을 앱이 만든 `div ref overflow-y-auto` 로 두고 `GoToTop targetRef={ref}` 를 주는 방식이 가장 단순하다. 그 패널에 Sharpening 막대를 붙이려면 `VirtualScroll mode='container' targetRef={ref}` 를 `children` 없이 둬야 하는데, 이 경우 래퍼(`relative min-w-0`)가 트랙 기준이 되어 높이가 0 이 될 수 있다(코드 판독, mail 2-16 과 같은 판단, 미확인).
    - 패널 안 `GoToTop` 도 `fixed right-4 bottom-4` 라 업로드 패널 · 토스트와 같은 모서리다.
    - 결정 필요(8절).
- 문서 스크롤 화면은 `@sharpening/css/reset` 이 네이티브 막대를 숨기므로(PITFALLS E-27) `VirtualScroll mode='window'` 가 위치 표시를 맡는다.

### 3-18. 토스트 → `Toaster`

- 배치 · 근거는 setup-plan 5-2. `Toaster` 는 sonner `ToasterProps` 를 받고 `position='bottom-right'` · `closeButton` 기본 `true` 이며 `toastOptions` 를 자체로 채운 뒤 `{...props}` 를 펼친다(`components/toast.tsx` 10 ~ 35). 사용처가 `toastOptions` 를 넘기면 Sharpening `classNames` 전체가 사라진다. 고정 문구는 4-2.
- `toast()` 호출(`entities/drive/query.ts`, `features/mypage/profile-card.tsx`, `features/storage/action-bar.tsx`, `file-context-menu.tsx`, `shared/provider/auth-provider.tsx`, `widgets/storage/storage-layout.tsx`)은 바꾸지 않는다.

### 3-19. 드롭 오버레이 → `Empty hasReticle` (선택)

- 지금: `features/storage/drop-zone.tsx` 36 ~ 41 — `absolute inset-0 z-50 border-2 border-dashed border-primary bg-background/90` + 아이콘 + `t.dropFiles`.
- 후보: `<Empty title={t.dropFiles} icon={<CloudArrowUpIcon className='size-6' />} hasReticle className='absolute inset-0 z-10 min-h-0 bg-background/90' />`. `hasReticle` 은 `@sharpening/css/components` 의 `.sp-reticle` 4코너 시그널 프레임이다. 로컬로 두면 `border-2`(RULES 4절 1px) → `border border-dashed border-ring` 정도로 바꾼다. `z-50` 은 내용 영역 안 오버레이라 `z-10` 이면 충분해 보인다(화면 확인).

### 3-20. 툴팁 → 1-18

### 3-21. 제목 · 큰 글자 → `Typography`

- 패키지 `Typography`(`components/typography.tsx`): `variant` `display`(`h1`, `text-2xl sm:text-3xl font-semibold`) · `h1`(`text-lg`) · `h2`(`text-base`) · `h3`(`text-sm`) · `body` · `muted` · `micro` · `eyebrow` 등, `asChild` 지원.
- 대상(6-1 표의 큰 글자 · `font-bold`): `features/landing/hero-section.tsx` 21 ~ 28(`display`), 29(`text-lg` 설명 → `body` 또는 `text-sm`), `cta-section.tsx` 15 · `feature-section.tsx` 36(`h2`), `auth/login-form.tsx` 19(`h1`), `auth/auth-sidebar.tsx` 12(`h2`), `mypage/profile-card.tsx` 47(`h1`), `app/error.tsx` 7(`h2` → 페이지 유일 제목이면 `h1`), `app/not-found.tsx` 6(`display`, `h1` 유지 — PITFALLS A-12). `framer-motion` 의 `motion.h1` 등은 `Typography asChild` 로 감싸거나 클래스 값만 가져온다.

### 3-22. 오류 화면 → `Alert`

- 지금: `app/error.tsx` — `h2` + `p` + `Button`(문구 한국어 고정).
- 패키지 `Alert`(`role='alert'`, `variant='destructive'` 등, 시작 쪽 4px 강조선) · `AlertTitle`(`h5`) · `AlertDescription`. patterns 3절의 오류 상태(`Alert destructive` + 재시도)와 맞는다. 화면 제목(`h1`)은 `Alert` 밖에 따로 둔다(`AlertTitle` 이 `h5`). `error.tsx` 는 i18n 문맥 밖일 수 있어 문구 처리 방법은 확인 필요(이 파일은 `'use client'` 이고 `useT` 를 쓰려면 `I18nProvider` 안이어야 함 — 루트 `error.tsx` 가 `LocaleResolver` 아래에서 그려지는지는 미확인).

### 3-23. 헤더 버튼 → `Button size='bar-icon'`

- `widgets/header/app-header.tsx` 의 오른쪽 셀(로그인 전 로케일 메뉴, 로그인 후 사용자 메뉴)과 D-3 의 테마 순환 버튼은 바 셀(`Button variant='ghost' size='bar-icon' className='border-s'`, 폭 40px, 터치 확장 없음)로 둔다(DECISION-MATRIX 41줄: 다크 · 라이트는 아이콘 순환 `bar-icon`). 셋 다 `aria-label` 이 필요하다(4-3). 헤더 자체(`sticky top-0 z-30 border-b`, `h-header-mobile md:h-header`, `data-sticky-chrome='header'`)는 layout-spec.

## 4. 고정 문구

### 4-1. 패키지 컴포넌트 안의 한국어 문구 (storage 가 쓸 수 있는 것)

| 컴포넌트 | 문구 · 위치 | prop 으로 바꿀 수 있나 | storage 처리 |
| --- | --- | --- | --- |
| `DialogContent` | 닫기 `aria-label='닫기'`(`dialog.tsx` 45) | 아니오. `hasCloseButton={false}` 로 끄기만 가능 | 끄고 앱이 그림(2-3) |
| `SheetContent` | 닫기 `aria-label='닫기'`(`sheet.tsx` 60) | 아니오. `hasCloseButton={false}` | 같음 |
| `Spinner` | `label='불러오는 중'`(`spinner.tsx` 9) | 예(`label`) | `label={t.loading}` |
| `GoToTop` | `ariaLabel='맨 위로 이동'`(`go-to-top.tsx` 23) | 예(`ariaLabel`) | `t.goToTop`(setup-plan 5-5) |
| `MediaImage` | `fallbackLabel='이미지를 불러올 수 없습니다'`(`media-image.tsx` 22, `alt` 가 비었을 때만 보임) | 예 | 쓰면 `alt` 를 늘 준다 |
| `Pagination` | `aria-label='페이지 이동'`(`pagination.tsx` 17) | 예(props 가 뒤에 펼쳐짐) | 쓰면 새 키 |
| `PaginationPrevious` · `Next` | `aria-label='이전 페이지'` · `'다음 페이지'`, 글자 `'이전'` · `'다음'`(73 ~ 82) | 예(`aria-label` · `children`) | `asChild` 불가(3-5) |
| `Paginator` | `'첫 페이지'` · `'마지막 페이지'`(88 · 137) + 위 다섯 문구 | 아니오 | 쓰지 않음 |
| `ImageLightbox` | `'이미지 상세 보기'` · `'라이트박스 닫기'` · `'이전 이미지'` · `'다음 이미지'`(83 ~ 132) | 아니오 | 쓰지 않음(3-6) |
| `Sidebar` | `'사이드바 펼치기'` · `'사이드바 접기'` · `'주 메뉴'` · `'메뉴'`(brand 없을 때) · `'모바일 내비게이션 메뉴'` · `'닫기'` · `'모바일 주 메뉴'`(69 ~ 96) | `'메뉴'` 만 `brand` 로 대체, 나머지 아니오 | 쓰지 않음(3-1) |
| `BreadcrumbEllipsis` | sr-only `'생략됨'`(`breadcrumb.tsx` 54) | 아니오 | 미사용 |
| `Breadcrumb` | `aria-label='breadcrumb'`(영어, 6줄) | 예 | 바꿀지 선택(새 키) |

storage 가 쓰지 않을 컴포넌트의 고정 문구(`Combobox` · `Command` · `Calendar` · `DatePicker` · `Editor` · `CommentThread` · `LogFeed` · `CodeBlock` 복사 · `Markdown` · `ResizableSplit` · `Attachment` · `Carousel` · `InputOtp` · `LinkGroup` · `ArticleFilter` · `DataTable` · `MessageScroller` · `PostCard` · `UserCard`)는 `git grep -nP "[가-힣]" -- 'packages/shadcn/components/*.tsx'` 결과에 있으며 이 문서에서는 다루지 않는다.

### 4-2. sonner (패키지 `Toaster` 가 감싸는 라이브러리, storage 2.0.7)

- 닫기 버튼 `aria-label` 기본값 `'Close toast'`(영어, `node_modules/sonner/dist/index.mjs` 442). 바꾸는 통로는 `toastOptions.closeButtonAriaLabel` 뿐인데, 패키지 `Toaster` 에 `toastOptions` 를 넘기면 Sharpening `classNames` 가 덮인다(3-18). 개별 `toast()` 옵션(`ExternalToast`)에는 이 키가 없다(`index.d.ts` 48 ~ 75 `ToastT`). 결과: ko · jp 화면에서 영어로 남는다(setup-plan 5-5 와 같은 결론).
- 알림 영역 이름 `containerAriaLabel` 기본 `'Notifications'` 은 `Toaster` 의 최상위 prop 이라 바꿀 수 있다(새 키 필요).

### 4-3. storage i18n 키

- 있는 키로 해결: `t.deselect` · `t.download` · `t.rename` · `t.delete` · `t.zoomIn` · `t.zoomOut` · `t.upload` · `t.previousPage` · `t.nextPage`(마지막 둘은 지금 쓰이지 않음) · `t.detailTitle` · `t.togglePublic` · `t.home` · `t.cancel`.
- 없는 키(제안 이름, 확정은 메인 세션, 3개 로케일 + `type.ts` 를 함께 고쳐야 `tests/shared/i18n/completeness.test.ts` 가 통과): `close`(대화상자 · 시트 · 미리보기 · 상세 닫기), `loading`(Spinner), `goToTop`(setup-plan 5-5), `gridView` · `listView`(3-8), `sort` · `filter`(3-9), `openFolderTree` 또는 `folders`(모바일 트리 여는 버튼 · 시트 제목), `language`(로케일 메뉴 트리거 · 그룹 라벨), `accountMenu`(사용자 메뉴 트리거), `themeLight` · `themeDark` · `themeSystem` 또는 순환 버튼 라벨(D-3), `clearCompleted` · `removeUpload`(업로드 패널 버튼), `storageUsage`(용량 막대 이름), `pagination`(쓸 경우), `notifications`(쓸 경우).

### 4-4. 참고: storage 코드 안의 한국어 고정 문구 (패키지 밖, 기존 결함)

- `features/storage/file-grid/file-card.tsx` 87 `'업로드 중...'` · `'업로드 실패'`, `file-grid/file-list-row.tsx` 75 `'업로드 중...'` · `'실패'`.
- `app/error.tsx` 7 · 8 · 9 `'오류가 발생했습니다'` · `'알 수 없는 오류'` · `'다시 시도'`, `app/not-found.tsx` 7 · 9 `'페이지를 찾을 수 없습니다'` · `'홈으로'`.
- `features/storage/file-detail-panel.tsx` 75 · 90 의 `'MIME'` · `'ID'` 는 언어 공통 표기라 그대로 둬도 된다.

## 5. 아이콘

### 5-1. 현황

- 앱은 `@phosphor-icons/react` 2.1.10 을 유지한다(D-5). 사용 파일 26개(`shared/ui` 7개 포함, 교체 뒤 19개). phosphor 아이콘은 `viewBox='0 0 256 256'`, `fill='currentColor'`, 기본 크기 `'1em'`, 기본 굵기 `regular` 이고, `IconContext` 로 기본값(크기 · 굵기 · 색)을 바꿀 수 있다(`node_modules/@phosphor-icons/react/dist/lib/IconBase.es.js` · `context.es.js`). `aria-hidden` 을 자동으로 붙이지 않는다.
- 패키지 안 아이콘은 모두 lucide(peer)이고 바꿀 수 없다: `Dialog` · `Sheet` 닫기 `X`, `Checkbox` `Check` · `Minus`, 메뉴 `Check` · `Square`, `Breadcrumb` `ChevronRight`, `GoToTop` `ArrowUp`, `Spinner` `Loader2`, `Pagination` `ChevronLeft` · `ChevronRight` · `MoreHorizontal`, `MediaImage` `ImageOff`.

### 5-2. 패키지 컴포넌트가 자식 아이콘에 주는 크기 (소스 기준)

| 자리 | 규칙 | 결과 |
| --- | --- | --- |
| `Button` 기본 · `sm` · `lg` · `icon` · `icon-sm` · `icon-lg` · `bar*` | `[&_svg:not([class*="size-"])]:size-3.5` | 크기 클래스 없으면 14px. 있으면 그 값 |
| `Button` `xs` · `icon-xs` | `[&_svg:not([class*="size-"])]:size-3` | 12px. 있으면 그 값 |
| `DropdownMenuItem` · `ContextMenuItem` | `[&_svg]:size-3.5` | 크기 클래스를 줘도 14px(부모 선택자 명시도가 이김) |
| `DropdownMenuRadioItem` · `CheckboxItem` | 규칙 없음 | 아이콘이 준 크기(phosphor 기본은 글자 크기 1em) |
| `TooltipContent` · `ToggleGroupItem` · `Toggle` · `AlertTitle` | `[&_svg]:size-3.5` | 14px 강제 |
| `Badge` | `[&_svg]:size-3` | 12px 강제 |
| `BreadcrumbSeparator` | `[&>svg]:size-3` | 12px 강제 |
| `SidebarNavItem` 아이콘 칸 | `[&>svg]:size-4` | 16px |
| `Empty` 아이콘 칸 | 칸만 `size-14`, 아이콘 크기 없음 | 사용처가 `size-6` 등을 준다 |
| `Toaster` 상태 아이콘 | `[&>svg]:size-4` | 16px(sonner 기본 아이콘) |

### 5-3. 권장

- 버튼 · 메뉴 안 phosphor 아이콘의 `size-*` · `mr-2` 클래스를 지워 패키지가 크기와 간격을 정하게 한다. 그러면 코드와 화면이 일치한다. 지금 icon-xs 버튼 안 `size-4`(16px)는 지우면 12px 이 된다. 더 크게 보여야 하는 곳만 `size-3.5` 를 남긴다.
- 크기 기준: 컨트롤 · 메뉴 · 툴팁 14px(`size-3.5`), `xs` 버튼 · 배지 12px(`size-3`), 트리 · 목록 행의 파일 아이콘 16px(`size-4`, `SidebarNavItem` 과 같음), `Empty` · 드롭 오버레이 24px(`size-6`). 상세 패널 큰 아이콘(`size-16`)과 카드 확대 단계 아이콘(`ZOOM_GRID_SIZES`)은 콘텐츠 미리보기라 이 기준 밖이다.
- 굵기: lucide 기본 선 굵기 2(24 격자)와 phosphor `regular` 가 같은 화면에 섞인다. phosphor 굵기 수치(256 격자에서 `regular` 16, `bold` 24 로 알려짐)는 이 조사에서 소스로 확인하지 않았다(미확인). 맞출지는 화면을 보고 정하며, 맞춘다면 `IconContext.Provider` 하나로 기본 `weight` 를 정하는 방법이 있다(클라이언트 컴포넌트에서만 동작).
- `weight='duotone'`(트리 · 목록 · 상세의 폴더 아이콘, 랜딩 기능 카드, 드롭 오버레이)은 RULES 위반이 아니다. 유지 여부는 선택.
- 장식 아이콘에는 `aria-hidden='true'`, 아이콘만 있는 버튼에는 `aria-label` 을 준다(mail 과 같음).
- 앱 코드에서 lucide 를 직접 import 하지 않는다는 규칙을 문서로 남기는 것을 권장(D-5).

## 6. Tailwind 클래스 수준 변경 목록

검색 범위는 `app` · `widgets` · `features` · `shared/{constant,util,provider,hook}` 이다(교체될 `shared/ui` 원본은 제외). 명령은 `git grep -nP '<패턴>' -- app widgets features shared/constant shared/util shared/provider shared/hook`.

### 6-1. RULES 위반

| 규칙 | 파일:줄 | 지금 | 바꿀 값 |
| --- | --- | --- | --- |
| 1절 반경 | `features/mypage/mypage-loading.tsx`:7 | `SkeletonBlock className='size-20 rounded-full'` | `Skeleton className='size-20'` |
| 1절 반경 | `features/storage/file-grid/file-grid.tsx`:32 · 33 | `rounded bg-muted` | `Skeleton`(3-3) |
| 1절 반경 | `features/storage/file-grid/file-list.tsx`:29 · 30 · 31 · 32 | `rounded bg-muted` | `Skeleton`(3-3) |
| 2절 굵기 | `app/not-found.tsx`:6 | `text-6xl font-bold` | `Typography variant='display'`(`h1`) |
| 2절 굵기 | `features/auth/auth-sidebar.tsx`:11 | `text-2xl font-bold`(로고 "B") | `font-semibold`, 크기는 layout-spec |
| 2절 굵기 | `features/auth/login-form.tsx`:19 | `text-2xl font-bold tracking-tight` | `Typography variant='h1'` 또는 `display` |
| 2절 굵기 | `features/landing/cta-section.tsx`:15 | `text-2xl font-bold tracking-tight` | `Typography variant='h2'` 값 |
| 2절 굵기 | `features/landing/feature-section.tsx`:36 | `text-2xl font-bold tracking-tight sm:text-3xl` | `Typography variant='h2'` 또는 `display` 값 |
| 2절 굵기 | `features/landing/hero-section.tsx`:24 | `text-4xl font-bold tracking-tight sm:text-6xl` | `Typography variant='display'` 값(`text-2xl sm:text-3xl font-semibold`) |
| 2절 굵기 | `features/mypage/profile-card.tsx`:47 | `text-xl font-bold` | `Typography variant='h1'` |
| 2절 굵기 | `widgets/header/app-header.tsx`:14 | `font-bold tracking-tight`(브랜드) | `font-semibold` |
| 2절 크기 | `app/error.tsx`:7 | `text-lg font-semibold` | `Typography variant='h1'` 또는 `text-sm font-semibold` |
| 2절 크기 | `features/auth/auth-sidebar.tsx`:12 | `text-xl font-semibold` | `Typography variant='h2'` 값 |
| 2절 크기 | `features/landing/hero-section.tsx`:29 | `text-lg text-muted-foreground` | `text-sm` |
| 2절 크기 | `features/landing/feature-section.tsx`:50, `features/mypage/profile-card.tsx`:56 | `CardTitle className='text-base'` | 삭제(`CardTitle` 기본 `text-sm`) |
| 2절 크기 | `features/mypage/profile-card.tsx`:44 | `AvatarFallback className='text-2xl font-medium'` | `text-sm`(1-2, 화면 확인) |
| 2절 크기 · 숫자 | `features/storage/detail-row.tsx`:11, `file-detail-panel.tsx`:78 | `text-[10px] font-medium` | `text-2xs font-medium`(또는 `micro` 값) |
| 2절 크기 · 숫자 | `features/storage/file-grid/file-card.tsx`:86 | `text-[10px]`(파일 크기) | `font-mono text-2xs tabular-nums` |
| 2절 크기 · 숫자 | `features/storage/file-tree/quota-bar.tsx`:22 | `text-[10px]`(용량 문구) | `font-mono text-2xs tabular-nums` |
| 2절 크기 | `shared/constant/storage.ts`:6 · 7 | `text-[9px]` · `text-[10px]`(확대 1 · 2단계 이름) | `text-2xs`(9px `text-3xs` 는 본문 금지) |
| 2절 숫자 | `features/storage/file-grid/file-grid.tsx`:58 ~ 60, `file-list.tsx`:62 ~ 64 | `text-xs` `page / total` | `font-mono text-2xs tabular-nums`(3-5) |
| 2절 숫자 | `features/storage/file-grid/file-list-row.tsx`:74 · 77 | 크기 · 날짜 `text-xs` | `tabular-nums`(Table 이면 기본), 날짜는 `font-mono` |
| 3절 색 | `features/storage/file-detail-panel.tsx`:81 | `text-green-500` | `text-success` |
| 3절 색 | `features/storage/file-tree/quota-bar.tsx`:18 | `bg-orange-500`(+ 템플릿 문자열 중첩 삼항) | `Progress` + `bg-warning` 선택자(3-2). 중첩 삼항은 lookup 으로(common 3.4) |
| 3절 색 | `widgets/storage/upload-toast.tsx`:26 · 58 | `text-green-500` | `text-success` |
| 3절 색 | `features/storage/image-preview.tsx`:35 | `bg-black/80` | 패키지 `Dialog` 오버레이(3-6) |
| 3절 색 | `features/storage/image-preview.tsx`:42 · 47 · 58 | `text-white hover:bg-white/20`, `border-white`, `text-white/80` | `Dialog` 조립 안 토큰 색(`text-foreground`, `text-muted-foreground`) |
| 4절 그림자 | `widgets/storage/upload-toast.tsx`:21 | `shadow-lg` | `shadow-none`(3-7) |
| 4절 그림자 | `widgets/storage/storage-layout.tsx`:393 | `DragOverlay` 상자 `shadow-lg` | 허용 목록 밖. 기본 `shadow-none` + `border-ring`, 남길지 결정 필요 |
| 4절 1px | `features/storage/drop-zone.tsx`:37 | `border-2 border-dashed border-primary` | `border border-dashed border-ring` 또는 `Empty hasReticle`(3-19) |
| 4절 1px | `features/storage/image-preview.tsx`:47 | `border-2` 회전 상자 | `Spinner` |
| 4절 포커스 | `features/header/user-dropdown.tsx`:39 | `outline-none`(포커스 표시 없음) | `Button variant='ghost' size='bar-icon'`(1-10) |
| 4절 · 5절 헤더 | `widgets/header/app-header.tsx`:12 | `sticky top-0 z-50 ... bg-background/80 backdrop-blur-sm` | `sticky top-0 z-30 border-b border-border bg-background`(+ `data-sticky-chrome='header'`) |
| 4절 물리 방향 | `features/header/user-dropdown.tsx`:62 · 68 · 75 · 88, `features/storage/file-context-menu.tsx`:30 · 35 · 41 · 47, `features/storage/view-toggle.tsx`:100 · 104 | `mr-2` | 삭제(항목 `gap-2`) |
| 4절 물리 방향 | `features/mypage/mypage-loading.tsx`:18 | `ml-auto` | `ms-auto` |
| 4절 물리 방향 | `features/storage/file-tree/tree-node.tsx`:43, `tree-file-node.tsx`:31, `features/storage/storage-loading.tsx`:9 | `pr-2` | `pe-2` |
| 4절 물리 방향 | `features/storage/file-tree/tree-node.tsx`:43, `tree-file-node.tsx`:31, `file-tree.tsx`:35 | `text-left` | `text-start` |
| 4절 물리 방향 | `features/storage/file-grid/file-list-row.tsx`:74 · 77, `file-list.tsx`:50 · 51 | `text-right` | `text-end` |
| 4절 물리 방향 | `features/storage/file-tree/tree-node.tsx`:47, `tree-file-node.tsx`:32, `storage-loading.tsx`:9 | 인라인 `paddingLeft` | `paddingInlineStart`(RULES 4절 `Trace` 깊이와 같음) |
| 4절 물리 방향 | `widgets/storage/storage-layout.tsx`:284, `features/storage/storage-loading.tsx`:6 | `border-r` | `border-e` |
| 4절 물리 방향 | `features/storage/file-detail-panel.tsx`:106 | `border-l` | `border-s` |
| 4절 물리 방향 | `features/storage/image-preview.tsx`:42 | `absolute right-2 top-2` | `Dialog` 조립으로 사라짐 |
| 4절 물리 방향(허용) | `widgets/storage/storage-layout.tsx`:288 `fixed bottom-4 left-4`, `widgets/storage/upload-toast.tsx`:21 `fixed bottom-4 right-4` | 뷰포트 고정 배치 | RULES 4절이 뷰포트 고정 배치의 물리 방향을 허용. 위치 자체는 3-1 · 3-7 결정에 따름 |

### 6-2. 위반은 아니지만 함께 바꿀 값

| 파일:줄 | 지금 | 권장 | 이유 |
| --- | --- | --- | --- |
| `widgets/storage/storage-layout.tsx`:283, `features/storage/storage-loading.tsx`:5 | `h-[calc(100svh-2.25rem)]` | 헤더 토큰 기준 높이(`h-header-mobile` · `md:h-header`)로 셸을 다시 짬 | D-4, setup-plan 5-4(지금은 36px 헤더 가정) |
| `features/landing/hero-section.tsx`:17 | `min-h-[calc(100svh-3.5rem)]` | 헤더 토큰 높이 기준 | 지금 헤더(36px)와도 맞지 않는 56px 가정 |
| `features/storage/file-tree/tree-node.tsx`:43, `tree-file-node.tsx`:31, `file-grid/file-list-row.tsx`:66 | 행 글자 `text-sm` | `text-xs` | 패키지 행(`SidebarNavItem`, `Table`)이 12px, D-8 |
| `features/storage/file-grid/file-grid.tsx`:41, `file-list.tsx`:40 | `text-sm` 빈 문구 | `Empty`(3-4) | |
| 테두리 색이 생략된 `border` · `border-b` · `border-t`(다수, 예: `storage-layout.tsx`:298) | 전역 `border-border` 에 기댐 | 그대로 둬도 같은 색. 새로 쓰는 곳은 `border-border` 를 적는 Sharpening 소스 관례를 따름 | `theme.css` base 도 `border-border` 를 깜 |
| `features/storage/drop-zone.tsx`:37 · `widgets/header/app-header.tsx`:12 · `upload-toast.tsx`:21 · `image-preview.tsx`:35 | `z-50` · `z-[100]` | 내용 안 오버레이는 `z-10`, 헤더 `z-30` | RULES 5절 헤더 `z-30`, 패키지 오버레이가 `z-50` |
| `features/storage/action-bar.tsx`:39, `view-toggle.tsx`:64 · 84 · 128 | 세로 `Separator` | 바 셀 `border-s` | 1-15 |
| `app/globals.css`:131 ~ 138 | `html, body { scroll-behavior: smooth !important }`, 전역 `::-webkit-scrollbar { display: none }` | `@sharpening/css/reset` 에 맡기고 지움 | 줄임 동작(`prefers-reduced-motion`) 때 reset 의 `scroll-behavior: auto !important` 와 충돌, 전역 규칙이 패널 막대까지 숨김. 처리는 setup-plan 2절 |

`globals.css` 의 색 변수 · `@theme inline` · `@custom-variant dark` · `tw-animate-css` · `shadcn/tailwind.css` 정리는 setup-plan 2절이 다룬다.

### 6-3. 검색 결과 0건이었던 패턴

`rounded-(md|lg|xl|2xl|3xl)` 0건, `#hex` · `rgb(` · `hsl(` 0건(`app/globals.css` 의 `oklch(...)` 색 변수 62줄은 setup-plan 2절에서 블록째 지움), `focus-visible:ring` · `focus:ring` 0건(교체될 `shared/ui` 에만 있음), `hover:border-foreground` 0건, `-translate-x-1/2` · `-translate-y-1/2` 0건(교체될 `shared/ui` 의 dialog · alert-dialog 에만 있음), `animate-in` · `fade-in-0` 등 tw-animate 클래스 · `data-open:` 등 shadcn 축약 변형 0건(`shared/ui` 에만 있음, setup-plan 2-5 게이트).

## 7. 의존성

버전 값은 setup-plan 1-4(2026-12-14 `bun info`)와 같다.

| 구분 | 패키지 | 지금 | 근거 | 처리 |
| --- | --- | --- | --- | --- |
| 추가 | `@sharpening/css` · `@sharpening/scrollbar-toc` · `@sharpening/shadcn` | 없음 | D-1 tarball, `scrollbar-toc` 는 쓰지 않아도 `shadcn` 의 필수 peer | setup-plan 1-2 · 1-3 |
| 추가 | `lucide-react` | 없음(`bun.lock` 0건) | 패키지 컴포넌트가 import(5-1) | `^1.91.0` |
| 갱신 | `radix-ui` | ^1.6.2 | peer `^1.0.0` 은 이미 만족. 갱신은 D-1 결정 | `^1.8.4` |
| 갱신 | `tailwindcss` · `@tailwindcss/postcss` | ^4.3.2 | D-1 | `^4.3.5` |
| 유지 | `class-variance-authority` | ^0.7.1 | 교체 뒤 앱 import 0건(지금 `shared/ui/{button,badge}.tsx` 뿐)이지만 패키지 peer | 남김(mail 과 같음) |
| 유지 | `clsx` · `tailwind-merge` | | `shared/util/utils.ts` + peer | 남김 |
| 유지 | `sonner` | 2.0.7 | `toast()` 6개 파일 + peer | 남김 |
| 유지 | `radix-ui` 직접 import | | 교체 뒤 `features/storage/{create-folder-dialog,rename-dialog}.tsx` 의 `VisuallyHidden`(1-9 에서 지우면 0) + 2-1 B 를 고르면 `shared/ui/dropdown-menu-sub.tsx` | peer 라 어느 경우든 남김 |
| 유지 | `next-themes` | ^0.4.6, 지금 import 0건 | D-3 에서 처음 씀 | 남김 |
| 유지 | `@phosphor-icons/react` · `framer-motion` | | D-5, 랜딩 3개 파일 | 남김 |
| 삭제 | `tw-animate-css` | ^1.4.0 | `app/globals.css` 2줄 import 뿐. 클래스는 `shared/ui` 6개 파일에서만 씀 | 교체 뒤 |
| 삭제 | `shadcn` | ^4.23.0 | `app/globals.css` 3줄 `shadcn/tailwind.css` import 뿐(변형 `data-open:` 등 · `no-scrollbar` · `scroll-fade` · `shimmer` 정의, `node_modules/shadcn/dist/tailwind.css`). `components.json` 은 CLI 설정 | 교체 뒤. `components.json` 도 함께(mail · bblog 와 같음) |
| 삭제 | `@radix-ui/react-scroll-area` | ^1.2.14 | `shared/ui/scroll-area.tsx` 뿐 | 1-14 교체 뒤 |
| 파일 삭제 후보 | `public/fonts/{mplus1-code-variable,nanum-gothic-regular,nanum-gothic-bold}.woff2` | | `app/layout.tsx` 24 · 30 의 `next/font/local` 뿐(D-2 로 지움) | 되돌리기 어려운 삭제라 실행 전 확인. setup-plan 4절 |

삭제 게이트(모두 0건일 때 실행, 앞의 둘은 setup-plan 2-5 와 같음):

```bash
git grep -nE "animate-in|animate-out|fade-in-0|fade-out-0|zoom-in-95|zoom-out-95|slide-in-from-|slide-out-to-" -- '*.ts' '*.tsx'
git grep -nE "data-(open|closed|checked|unchecked|selected|disabled|active|horizontal|vertical):|no-scrollbar|scroll-fade|shimmer|accordion-(down|up)" -- '*.ts' '*.tsx'
git grep -n "@radix-ui/react-scroll-area" -- '*.ts' '*.tsx'
git grep -n "@shared/ui/" -- '*.ts' '*.tsx'
git grep -nE "tw-animate-css|shadcn/tailwind.css" -- '*.css' '*.ts' '*.tsx'
git grep -n "fonts/" -- '*.ts' '*.tsx' '*.css'
```

마지막 `@shared/ui/` 게이트는 2-1 B · 2-3 으로 보조 파일을 `shared/ui` 에 두면 그 파일 경로만 남는 것이 정상이다. 그 뒤 `bun remove tw-animate-css shadcn @radix-ui/react-scroll-area` 와 `git rm components.json`.

## 8. 위험과 미확인

### 8-1. 결정이 필요한 것

1. **하위 메뉴**: 2-1 A(펼치기, 권장) 또는 B(mail 보조 파일 이식).
2. **닫기 버튼 방식**: 1-9 · 1-16 의 A · B · C, 공용 조각 위치(2-3). 결정에 따라 `close` 키가 필요하다.
3. **새 i18n 키 목록**(4-3). 아이콘 버튼 접근 이름은 지금 없는 것을 채우는 일이라 기능 추가는 아니지만 문구가 늘어난다.
4. **우하단 겹침**: `Toaster` · `GoToTop` · 업로드 패널이 같은 모서리(3-7, setup-plan 5-4). 업로드 성공 토스트와 패널의 중복.
5. **`/storage` 내용 패널의 "맨 위로"**(3-17): 지금 동작(창 스크롤 시 버튼)을 패널 `targetRef` 로 옮길지, 워크벤치에서는 두지 않을지.
6. **폴더 트리**: 로컬 `aside`(권장) 또는 패키지 `Sidebar`(3-1).
7. **목록 보기**: `Table`(권장) 또는 로컬 행(3-12). 행 키보드 접근 개선을 함께 할지.
8. **페이지 이동**: `Pagination` 합성 또는 `Button` 두 개(3-5).
9. **공개 전환**: 아이콘 버튼 유지(+`aria-pressed`) 또는 `Switch`(3-10).
10. **`DragOverlay` 그림자**(6-1).
11. **배지 · 드롭 오버레이 `Empty`**: 선택 항목(3-13, 3-19).

### 8-2. 미확인 (확인 방법)

- 같은 `radix-ui` 인스턴스 — 설치 뒤 `ls node_modules/@sharpening/shadcn/node_modules`(2-1 B 를 고를 때만 중요).
- Radix `TooltipProvider` 기본 지연값 — 루트에서 200ms 를 명시하므로 결과에 영향 없음.
- 툴바 세로 `Separator` 의 `h-full` 이 지금 마크업에서 0px 이 되는지 — 화면 확인(1-15).
- `ToggleGroup type='single'` 의 접근성 의미(라디오 · 눌림) — Radix 문서.
- `TableRow` 에 `ContextMenuTrigger asChild` 로 `ref` · 이벤트가 붙는지 — 화면 확인(3-12).
- `MediaImage` 의 `subSrc` 로 썸네일 → 원본 전환이 깜빡임 없이 되는지 — 화면 확인(3-6).
- phosphor 와 lucide 의 선 굵기 차이 — 화면 확인(5-3).
- 지금 `/storage` 가 내용이 길 때 창 스크롤되는지 — 화면 확인(3-17).
- 루트 `app/error.tsx` 가 `I18nProvider` 안에서 그려지는지(3-22).

### 8-3. 동작이 바뀌는 곳 (기능 보존 확인 대상)

- 삭제 확인 대화상자: 실행 버튼 색이 destructive, 버튼 크기 `sm`(1-1).
- 대화상자 최대 폭 384 → 448px, 헤더 · 푸터 구분선(1-9).
- 메뉴 폭 최소 176px, 선택 표시가 시작 쪽 사각(1-10).
- 툴팁 지연 0 → 200ms(1-18).
- 아이콘 16 → 14 · 12px(5-3), 아바타 원형 → 사각(1-2).
- `GoToTop` 표시 조건 `scrollY > 0` → `> 200`(setup-plan 5-4).
- 토스트가 처음으로 보인다(합의 문서 "조사 전에 확인한 사실").

## 9. 조사 중 발견한 기존 결함 후보 (교체와 별개)

### 9-1. 접근성

- `widgets/storage/storage-layout.tsx` 303 · 315: `href` 없는 `BreadcrumbLink`(`<a>`) — 키보드로 상위 폴더로 갈 수 없다.
- `features/storage/file-grid/file-list-row.tsx` 64 ~ 66: 행이 `div onClick` — 키보드로 열거나 상세를 볼 수 없다. 67 체크박스 접근 이름 없음.
- `widgets/storage/storage-layout.tsx` 292, `features/storage/file-detail-panel.tsx` 99: `SheetContent` 에 제목 없음. 상세 시트는 닫기 버튼이 두 개.
- `features/storage/image-preview.tsx`: 대화상자 역할 · 포커스 가둠 · 복귀 없음.
- `features/header/user-dropdown.tsx` 39: 트리거 포커스 표시 없음(`outline-none`), 접근 이름 없음.
- `features/storage/file-tree/quota-bar.tsx`: 막대에 역할 · 이름 없음.

### 9-2. 아이콘만 있고 `aria-label` 이 없는 버튼 (22곳)

`features/header/locale-dropdown.tsx` 22, `features/storage/action-bar.tsx` 42 · 51 · 60 · 69, `features/storage/file-detail-panel.tsx` 46 · 79, `features/storage/file-grid/file-grid.tsx` 55 · 61, `features/storage/file-grid/file-list.tsx` 59 · 65, `features/storage/image-preview.tsx` 39, `features/storage/view-toggle.tsx` 55 · 58 · 67 · 75 · 88 · 112 · 131, `widgets/storage/storage-layout.tsx` 288, `widgets/storage/upload-toast.tsx` 50 · 62. `Tooltip` 으로 감싼 7곳도 포함한다(툴팁은 설명만 주고 접근 이름을 대신하지 않는다).

### 9-3. 그 밖

- `shared/ui/go-to-top.tsx` 13: `window.onscroll =` 대입이 다른 스크롤 처리기를 덮어쓰고, 의존성 없는 효과라 렌더마다 다시 대입한다(교체로 사라짐).
- `features/storage/image-preview.tsx` 15 ~ 19: 인라인 쿼리 키, `previewAsset!.id` 비널 단언(query · common 규칙, 보고만).
- `features/storage/file-tree/quota-bar.tsx` 18: 템플릿 문자열 안 중첩 삼항(common 3.4).
- 4-4 의 한국어 고정 문구.
- `features/storage/file-detail-panel.tsx` 27 의 `useMediaQuery('(max-width: 768px)')` 와 Tailwind `md`(768px 이상)가 768px 에서 겹친다. 768px 폭에서 트리는 데스크톱 `aside`, 상세는 모바일 `Sheet` 로 그려진다(코드 판독).
