# storage — Sharpening 화면 배치 설계 (layout-spec)

> 2026-12-15 기록이다. 그 뒤 패키지 이름이 `@sharpening/shadcn` 에서 `@sharpening/core` 로, 코드 위치가 `apps/storage` 로 바뀌었다. 지금 상태는 [PROCESS.md](../../PROCESS.md) 작업 6 · 7 에 있다.

작성일 2026-12-15. 구현 전 설계 문서다. 근거는 이 문서를 쓰며 실제로 읽은 파일이며, 확인하지 못한 것은 "미확인"으로 적는다. 코드는 고치지 않았다.

- 사용자 지시와 메인 세션 결정(D-1 ~ D-10)의 정본: [../../acknowledge/2026-12-14-sharpening-redesign.md](../../acknowledge/2026-12-14-sharpening-redesign.md)
- 같은 폴더의 조사 문서: [feature-inventory.md](./feature-inventory.md)(기능 ID `F-*`, 의심점 `S-*`), [component-mapping.md](./component-mapping.md)(컴포넌트 대응, 절 번호 `CM 1-5` 식으로 인용), [setup-plan.md](./setup-plan.md)(설치 · 테마 · 전역 프로바이더, `SP 5-2` 식으로 인용)
- 이 문서가 조사 문서와 다르게 정한 곳은 그 자리에 "CM 과 다름"으로 적었다. 결정이 필요한 것은 8-4절에 모았다.

약칭

- `RULES` = `/Users/hyunseokbyun/development/sharpning/docs/ai/RULES.md`
- `PITFALLS` = `/Users/hyunseokbyun/development/sharpning/docs/ai/PITFALLS.md`
- `DM` = `/Users/hyunseokbyun/development/sharpning/docs/ai/DECISION-MATRIX.md`
- `LS` = `/Users/hyunseokbyun/development/sharpning/docs/patterns/layouts-and-states.md`
- `HC` = `/Users/hyunseokbyun/development/sharpning/docs/ai/HARNESS-CONTRACT.md`
- `AD` = `/Users/hyunseokbyun/development/sharpning/docs/adapters/nextjs-shadcn.md`
- `SC/` = `/Users/hyunseokbyun/development/sharpning/apps/showcase/src/`
- `PKG/` = `/Users/hyunseokbyun/development/sharpning/packages/shadcn/components/`
- `MAIL/` = `/Users/hyunseokbyun/development/mail/`
- 저장소 경로(`widgets/...` 등)는 `/Users/hyunseokbyun/development/Storage/` 아래 상대 경로다.

---

## 구현 · 리뷰 뒤 달라진 점 (2026-12-15)

이 문서는 구현 전 설계서다. 구현과 리뷰를 거치며 아래가 달라졌고, 다른 곳은 [decisions.md](./decisions.md) 의 "리뷰 단계 결정"(R-1 ~ R-11)이 이 문서보다 우선한다.

| 절 | 설계서 | 지금 코드 |
| --- | --- | --- |
| 2-5 | 용량 영역 `px-3 py-2.5` | `h-sub-bar`(40px), 페이지 이동 바와 윗선 정합(R-11) |
| 2-7 | 브레드크럼은 시작 쪽에 머무름, 크럼 버튼에 `truncate` 직접 | 경로가 바뀌면 끝으로 스크롤, 크럼 버튼은 바 높이의 누르는 영역 + 안쪽 `span.truncate`(R-6). 보기 전환 셀 `md` 이상 40px, 업로드 셀 `min-w-10 px-2`(R-4) |
| 2-8 | 전송 띠 루트가 live 영역, 목록 `max-h-36` | 머리 줄 요약(`uploadSummary`)만 live, 목록은 `VirtualScroll` 컨테이너(R-5) |
| 2-10 | 래퍼 `border-t border-s` + 칸 `border-e border-b`, 선택 `ring-1 ring-signal ring-inset` | 칸마다 사방 `border` 를 1px 겹침, 선택 `z-1 border-signal bg-muted`(R-2) |
| 2-11 | 목록 행 `border-b` | 마지막 행 `last:border-b-0`(R-2) |
| 2-10 · 2-11 | 한 번 클릭이 선택과 상세를 함께 엶 | 767px 초과에서는 상세를 250ms 뒤에 엶(R-1) |
| 2-12 | `DragOverlay` `border-ring` | `border-border`, 그림자 없음(V-5) |
| 2-15 | 대화상자 입력란 `autoFocus` | `onOpenAutoFocus` 로 입력란에 포커스(R-7). 삭제 확인의 머리 · 바닥 이중선 제거(R-9) |
| 2-18 | 토스트 기본 위치 | 아래 여백 = 서브 바 높이 + 16px(R-3) |
| 3 | 재시도 버튼의 진행 표시 | TanStack Query v5 가 데이터 없는 오류 쿼리를 다시 가져올 때 상태를 `pending` 으로 되돌려, 재시도 중에는 오류 표시 대신 로딩 골격이 보인다 |
| 4-1 | 마이페이지에는 `GoToTopRail` 을 두지 않음 | 둔다(R-10) |
| 4-2 | 기능 칸 `p-5` | `px-6 py-5`(섹션 머리 · CTA · 푸터와 시작 쪽 글자 열 정합) |
| 5-2 | 마이페이지 두 구역 균등 쌓임 | `lg` 미만 `grid-rows-[auto_minmax(0,1fr)]`(R-10) |
| 10 | 공용 조각 4개 | `BarIconButton` · `BrandMark` · `BRAND_NAME` · `tree-skeleton` · `grid-skeleton` 추가(R-8, R-11) |

---

## 0. 전제

### 0-1. 소비 방식

- 패키지 컴포넌트는 `@sharpening/shadcn/components/<이름>` 에서 직접 import 한다(D-1, `MAIL/` 와 같음). 이 문서의 prop · variant · 클래스는 `PKG/*.tsx` 소스에서 확인한 것만 쓴다. 소스 줄은 각 절에 적는다.
- 앱 아이콘은 `@phosphor-icons/react`(D-5). 이 문서에 처음 나오는 이름(`SunIcon` · `MoonIcon` · `MonitorIcon` · `HouseIcon` · `TreeStructureIcon` · `WarningCircleIcon`)은 `node_modules/@phosphor-icons/react/dist/csr/<이름에서 Icon 을 뺀 것>.d.ts`(예: `Sun.d.ts` 의 `export { I as SunIcon }`)로 export 를 확인했다. 이 문서의 다른 phosphor 이름도 같은 방식으로 모두 있다.
- 버튼 · 메뉴 안 phosphor 아이콘에는 크기 클래스를 주지 않는다. `Button` 이 `[&_svg:not([class*="size-"])]:size-3.5` 로 14px 를 준다(`PKG/button.tsx` 11행). 장식 아이콘은 `aria-hidden='true'`.
- 파일 이름 관례(`*.client.tsx`)와 RSC 경계는 바꾸지 않는다. storage 는 i18n 이 클라이언트 컨텍스트(`useT`)라 문구를 쓰는 화면 조각이 모두 클라이언트 컴포넌트다(8-2 C-4).

### 0-2. 화면 모델 (D-4)

| 화면 | 모델 | 근거 |
| --- | --- | --- |
| `/storage` | 뷰포트 고정 워크벤치. 헤더 아래 높이를 `100dvh - 헤더` 로 묶고 `overflow-hidden`, 트리 · 내용 · 상세가 각자 스크롤한다. 모든 폭에서 같다 | RULES 5절 분할 워크벤치 높이 구속, `SC/features/ai-workbench/agent-session-panel.client.tsx` 101행 · `SC/features/media-studio/scanner-studio.client.tsx` 140행 `lg:h-[calc(100dvh-var(--sp-dim-header-height))] lg:overflow-hidden`. 모바일까지 고정하는 것은 8-2 C-1 |
| `/`, `/login`, `/mypage`, 404, 오류 | 문서 스크롤. 전역 `VirtualScroll mode='window'` · `GoToTop`(SP 5-2)이 위치 표시와 맨 위로를 맡는다 | LS 2절, PITFALLS E-27 |

- 지금 `/storage` 는 `h-[calc(100svh-2.25rem)]` 인데 내용 열에 `overflow` 가 없어 항목이 많으면 문서가 스크롤된다(S-12). 새 구조는 패널마다 스크롤 주체를 둬 이 문제를 없앤다. 그 결과 `/storage` 에서는 창이 스크롤되지 않아 `GoToTop` 이 나오지 않는다(8-1 N-6).

### 0-3. 폭 구간

| 구간 | 폭 | 헤더 | 트리 | 상세 | 카드 · 행 탭 동작 |
| --- | --- | --- | --- | --- | --- |
| 모바일 | `< 768px` | 40px(`h-header-mobile`) | 왼쪽 `Sheet`(서브 바 첫 셀로 연다) | 오른쪽 `Sheet` | 모바일 동작(폴더 탭 = 이동, F-092 · F-100) |
| 태블릿 | `768 ~ 1023px` | 44px(`md:h-header`) | 고정 `aside`(256px) | 오른쪽 `Sheet` | 데스크톱 동작 |
| 좁은 데스크톱 | `1024 ~ 1279px` | 44px | 고정 `aside` | 고정 레일(320px) | 데스크톱 동작 |
| 넓은 데스크톱 | `>= 1280px` (2560 · 3840 포함) | 44px | 고정 `aside` | 고정 레일 | 데스크톱 동작 |

- JS 기준과 CSS 기준을 같은 값으로 맞춘다. 지금은 `useIsMobile()` 이 `(max-width: 768px)`, Tailwind `md` 가 `min-width: 768px` 라 정확히 768px 에서 둘 다 참이다(feature-inventory 2절 주의). P0 에서 `shared/constant/breakpoint.ts` 에 `MOBILE_MEDIA_QUERY = '(max-width: 767px)'`, `DETAIL_SHEET_MEDIA_QUERY = '(max-width: 1023px)'` 를 두고 `useIsMobile` 이 앞의 값을 쓴다. `tests/shared/hook/use-media-query.test.ts` 는 반환 타입만 보므로 바뀌지 않는다(읽어서 확인).
- 상세를 1024px 미만에서 Sheet 로 바꾸는 것은 CM 3-10(`md` 기준 유지)과 다르다. 이유: 768px 에서 트리 256 + 상세 레일 288 이면 내용 열이 224px 이고, 서브 바 셀(2-7절)과 격자가 들어가지 않는다. 1024px 에서 256 + 320 이면 내용 열이 448px 이다. 결정 대기(8-4 Q-1).
- 좁은 데스크톱과 넓은 데스크톱은 같은 골격이다. 차이는 내용 열의 폭뿐이라 서브 바 셀은 뷰포트가 아니라 내용 열 폭(컨테이너 쿼리 `@container/content`)으로 줄인다(2-7절). Tailwind 4 기본 `--container-2xl: 42rem`, `--container-3xl: 48rem`(`node_modules/tailwindcss/theme.css` 340 · 341행), Sharpening CSS 는 `--container-*` 를 정의하지 않는다(`grep` 0건).

### 0-4. 3단 깊이 (RULES 3절)

| 깊이 | 토큰 | 주는 영역 |
| --- | --- | --- |
| 가장 깊음 | `bg-sidebar` | 주 헤더, 폴더 트리 `aside` · 트리 Sheet, 이미지 미리보기 화면, 랜딩 푸터, 로그인 왼쪽 소개 패널, `GoToTopRail` |
| 바탕 · 틈 | `bg-background` | 서브 바, 전송 띠, 페이지 이동 바, 내용 스크롤 영역(격자 모드의 바탕), 문서 화면 바탕, 마이페이지 제목 바 |
| 콘텐츠 면 | `bg-card` | 격자 카드, 목록 표면, 상세 레일 · 상세 Sheet, 빈 상태 `Empty`, 랜딩 기능 칸, 로그인 · 404 · 오류 카드, 마이페이지 구역 |

- 떠 있는 표면(메뉴 · 대화상자 · 툴팁 · 토스트)은 패키지 기본 `bg-popover` 를 그대로 쓴다.
- 헤더와 사이드바를 같은 `bg-sidebar` 로 두는 것은 쇼케이스 헤더(`SC/widgets/theme-bar/theme-bar.tsx` 10행 `bg-sidebar`)와 `MAIL/` layout-spec 1-1 과 같다.

### 0-5. 경계선 소유 원칙 (RULES 4절 단일 경계 소유)

- 한 좌표의 선은 한 요소만 그린다. 아래 표가 정본이고, 표에 없는 요소는 선을 갖지 않는다.

| 선 | 소유자 |
| --- | --- |
| 헤더 아래 가로선 | 주 헤더 `border-b` |
| 트리와 내용 사이 세로선 | 트리 `aside` `border-e border-sidebar-border` |
| 내용과 상세 사이 세로선 | 상세 레일 `border-s` |
| 서브 바 · 트리 머리 · 상세 머리 아래 가로선(`y = 44 + 40 = 84px`) | 각자 `border-b`(세 줄이 같은 높이에 놓여 한 직선이 된다, RULES 5절 2단 헤더 = 사이드바 헤더 높이) |
| 전송 띠 아래 | 전송 띠 `border-b` |
| 페이지 이동 바 위 | 페이지 이동 바 `border-t` |
| 트리 용량 영역 위 | 용량 영역 `border-t` |
| 격자 카드 매트릭스 | 매트릭스 래퍼 `border-t border-s` + 카드 `border-e border-b`(RULES 4절 카드 매트릭스, 마지막 줄이 빌 수 있음) |
| 목록 행 | 행 `border-b`. 목록 머리는 `border-b` |
| 바 셀 사이 | 줄 끝 쪽 클러스터는 각 셀 `border-s`, 마지막 셀 `border-e` 없음. 시작 쪽 셀은 `border-e`(LS 4절 판별표) |

- 수직선 정합: 주 헤더 브랜드 셀이 `md:w-rail`(256px) + `border-e` 라 `/storage` 의 트리 `aside`(`w-rail` + `border-e`)와 `x = 256px` 세로선이 헤더에서 바닥까지 한 줄로 이어진다(RULES 5절 1자 수직선, `SC/widgets/theme-bar/theme-bar.tsx` 17행 `md:w-rail`).

---

## 1. 전역 셸과 주 헤더

### 1-1. 루트 · `(main)` 레이아웃

- `app/layout.tsx` 와 프로바이더는 SP 5-3 그대로다(P0). `<html lang='ko' data-scroll-behavior='smooth' data-palette='neutral' data-radius='micro' suppressHydrationWarning>`, `ThemeProvider` 가 `<Suspense>` 바깥, `AppUiProvider`(`TooltipProvider delayDuration={200}` · `VirtualScroll mode='window'` · `GoToTop ariaLabel={t.goToTop}` · `Toaster`).
- `app/(main)/layout.tsx`(묶음 A):

```tsx
<AuthProvider>
    <div className='flex min-h-dvh flex-col bg-background text-foreground'>
        <AppHeader />
        <main className='flex min-w-0 flex-1 flex-col'>{children}</main>
    </div>
</AuthProvider>
```

- `main` 이 `flex-1 flex-col` 이라 랜딩 · 마이페이지는 `flex-1` 로 남는 높이를 받는다. `/storage` 는 자체 높이(2-2절)를 쓴다.
- `(auth)`, 404, 오류는 헤더가 없다(지금과 같음, 5절).

### 1-2. 주 헤더 골격 (`widgets/header/app-header.tsx`)

```tsx
<header
    data-sticky-chrome='header'
    className='sticky top-0 z-30 flex h-header-mobile shrink-0 items-stretch justify-between border-b border-border bg-sidebar md:h-header'>
    <Link
        href='/'
        className='inline-flex h-full shrink-0 items-center gap-2 border-e border-border px-3 text-xs leading-none font-semibold tracking-tight text-foreground transition-colors outline-none hover:bg-muted/60 focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring md:w-rail'>
        <span aria-hidden='true' className='inline-flex size-5 shrink-0 items-center justify-center bg-foreground font-mono text-2xs font-semibold text-background'>
            B
        </span>
        <span>Storage</span>
    </Link>
    <div className='flex h-full shrink-0 items-stretch'>
        <ThemeCycleButton className='border-s border-border' />
        {isLoading ? (
            <span aria-hidden='true' className='w-10 border-s border-border' />
        ) : user ? (
            <UserDropdown className='border-s border-border' />
        ) : (
            <LocaleDropdown className='border-s border-border' />
        )}
    </div>
</header>
```

- 근거: RULES 5절(`sticky top-0 z-30`, `border-b` 만, 모바일 40 · 데스크톱 44px), `SC/widgets/theme-bar/theme-bar.tsx` 7 ~ 19행(헤더 · 브랜드 셀 클래스), DM 4절(헤더 유틸리티는 `bar-icon` 셀).
- 지금 값과 바뀌는 것: `z-50` → `z-30`, `bg-background/80 backdrop-blur-sm` → `bg-sidebar`(반투명 흐림은 Sharpening 표면 문법에 없음), `h-9`(36px) → 40/44px, 브랜드 `font-bold` → `font-semibold`(RULES 2절), 브랜드 셀 `px-2` → 바 셀(포커스는 바 셀 방식 `ring-1 ring-inset`, RULES 4절).
- 위 JSX 의 중첩 삼항은 설명용이다. 구현은 조기 반환 또는 작은 분기 함수로 쓴다(llm-rules 3.4).
- 세션 로딩 중 빈 셀(`w-10`)은 S-20(로그인 사용자에게 로케일 메뉴가 잠깐 보였다가 바뀜)을 없애려는 자리 맡김이다. `useAuth()` 의 `isLoading` 을 처음으로 쓴다(지금 미사용). 결정 대기(8-4 Q-10). 이 셀을 두지 않으면 지금처럼 로케일 메뉴가 먼저 보인다.
- 가로 스크롤 래퍼는 두지 않는다. 셀이 3개뿐이라 380px 에서도 넘치지 않는다(아래 1-4).

### 1-3. 셀 목록

| 순서 | 셀 | 컴포넌트 · 크기 | 표시 | 동작 · 근거 |
| --- | --- | --- | --- | --- |
| 1 | 브랜드 | `Link`(바 셀 클래스), `md:w-rail` | 전 구간 | `/` 이동(F-031). 글리프 `B` 는 `aria-hidden`, 접근 이름은 "Storage" 글자 |
| 2 | 테마 순환 | `ThemeCycleButton`(6절), `Button variant='ghost' size='bar-icon'` + `Tooltip` | 전 구간 | D-3. 새로 더하는 유일한 기능 |
| 3a | 로케일(비로그인) | `LocaleDropdown`, 트리거 `Button variant='ghost' size='bar-icon' aria-label={t.language}` + `GlobeIcon` | 세션 없음 | F-033. 내용은 1-5 |
| 3b | 사용자 메뉴(로그인) | `UserDropdown`, 트리거 `Button variant='ghost' size='bar-icon' aria-label={t.accountMenu}` 안 `Avatar className='size-6'` | 세션 있음 | F-034 ~ F-039. 내용은 1-5 |
| 3c | 자리 맡김 | `span.w-10.border-s` | 세션 확인 중 | S-20 |

- 셀 사이 간격 `gap-0`, 분할선은 `border-s` 하나(RULES 5절 바 무간격, LS 4절 "바 줄 끝 액션 클러스터 = 시작 쪽 `border-s` 만"). `bar-icon` 은 `h-full w-10 rounded-none border-0 ... relative`(`PKG/button.tsx` 31행).
- 트리거 `Button` 들은 `className` 을 props 로 받아 `border-s` 를 위젯이 준다(묶음 A 내부 계약).

### 1-4. 폭별 동작

- 380px: 브랜드(글리프 20 + 간격 8 + "Storage" 약 50 + 좌우 24 = 약 102px) + 테마 40 + 메뉴 40 = 약 182px. 남는 폭은 가운데 빈 공간(`justify-between`)이다. 숨기는 셀이 없다.
- 768px 이상: 브랜드 셀이 256px 로 고정돼 `/storage` 트리 경계와 세로선이 맞는다(0-5).
- 3840px: 셀 위치는 같다. 헤더는 바이므로 넓은 화면의 빈 공간은 바 트랙이다(RULES 6절은 본문 격자의 규칙).

### 1-5. 메뉴 내용 (`features/header/*`)

로케일 메뉴(`locale-dropdown.tsx`):

```tsx
<DropdownMenuContent align='end'>
    <DropdownMenuRadioGroup value={locale} onValueChange={(value) => isValidLocale(value) && setLocale(value)}>
        {SUPPORTED_LOCALES.map((option) => (
            <DropdownMenuRadioItem key={option} value={option} lang={LOCALE_HTML_LANG[option]}>
                {LOCALE_LABELS[option]}
            </DropdownMenuRadioItem>
        ))}
    </DropdownMenuRadioGroup>
</DropdownMenuContent>
```

사용자 메뉴(`user-dropdown.tsx`):

```tsx
<DropdownMenuContent align='end' className='w-56'>
    <div className='flex items-center gap-2.5 px-2 py-1.5'>
        <Avatar className='size-8'>
            <AvatarImage src={user.image ?? undefined} alt='' />
            <AvatarFallback>{fallbackInitial}</AvatarFallback>
        </Avatar>
        <div className='flex min-w-0 flex-col gap-0.5'>
            <span className='truncate text-xs leading-normal font-medium'>{user.name}</span>
            <span className='truncate text-2xs leading-normal text-muted-foreground'>{user.email}</span>
        </div>
    </div>
    <DropdownMenuSeparator />
    <DropdownMenuItem asChild>
        <Link href='/mypage'><UserIcon aria-hidden='true' />{t.myPage}</Link>
    </DropdownMenuItem>
    <DropdownMenuItem asChild>
        <Link href='/storage'><HardDrivesIcon aria-hidden='true' />{t.myStorage}</Link>
    </DropdownMenuItem>
    <DropdownMenuSeparator />
    <DropdownMenuLabel>{t.language}</DropdownMenuLabel>
    <DropdownMenuRadioGroup value={locale} onValueChange={(value) => isValidLocale(value) && setLocale(value)}>
        {/* 로케일 메뉴와 같은 RadioItem 3개 */}
    </DropdownMenuRadioGroup>
    <DropdownMenuSeparator />
    <DropdownMenuItem onClick={logout}><SignOutIcon aria-hidden='true' />{t.logout}</DropdownMenuItem>
</DropdownMenuContent>
```

- 위 JSX 블록 안의 `{/* */}` 는 이 문서의 설명 표기다. 코드에는 주석을 쓰지 않는다.
- 하위 메뉴(`DropdownMenuSub`)는 패키지에 없다. CM 2-1 A(펼치기)를 따른다. 선택 표시는 `RadioItem` 의 시작 쪽 사각 표식(`PKG/dropdown-menu.tsx` 75 ~ 89행)이라 포커스 배경과 구분된다(PITFALLS F-09). 지금의 `bg-muted` 선택 표시는 지운다.
- 이름 · 이메일 머리는 `DropdownMenuLabel` 을 쓰지 않는다. 라벨이 `uppercase` 라 이름까지 대문자가 된다(CM 1-10).
- `lang` 속성: 한국어 화면 안의 `日本語` 에 `lang='ja'` 를 줘 줄바꿈 규칙을 맞춘다(RULES 2절 "한국어 화면 안의 중국어 · 일본어 영역에는 `lang`"). 값은 P0 의 `LOCALE_HTML_LANG`(10절).
- `LOCALE_LABELS` 가 두 파일에 중복이다(feature-inventory 3.2). P0 에서 `shared/constant/locale.ts` 로 옮긴다(2회 이상 규칙).
- 메뉴 항목 아이콘의 `mr-2 size-4` 는 지운다(항목이 `gap-2`, svg `size-3.5` 강제, CM 1-10).
- `AvatarFallback` 은 패키지 기본(`font-mono text-2xs`, `PKG/avatar.tsx`)을 그대로 쓴다. 지금의 `text-xs font-medium` 은 지운다.

---

## 2. `/storage` 워크벤치

### 2-1. 영역 트리 · 깊이 · 경계 · 스크롤 주체

```
StorageLayout (div, 높이 = 100dvh - 헤더, flex-row, overflow-hidden, bg-background)
├─ TreeAside (aside, md 이상, w-rail 256px, bg-sidebar, border-e 소유)
│  └─ FileTree (flex-col)
│     ├─ 트리 머리 (h-sub-bar 40px, border-b 소유): 홈 셀 + 새 폴더 셀
│     ├─ 트리 본문 (flex-1, VirtualScroll container 스크롤 주체)
│     └─ 용량 영역 (border-t 소유, quota 가 있을 때만)
├─ ContentColumn (section, @container/content, flex-1 min-w-0, flex-col)
│  ├─ 서브 바 (h-sub-bar, bg-background, border-b 소유)
│  ├─ 전송 띠 (업로드 · 삭제 진행이 있을 때만, bg-background, border-b 소유)
│  ├─ DropZone (relative, flex-1 min-h-0)
│  │  ├─ 내용 스크롤 (VirtualScroll container 스크롤 주체, bg-background)
│  │  │  └─ 상태 분기: 스켈레톤 | 오류 Alert | Empty | 격자 매트릭스 | 목록
│  │  └─ 드롭 덮개 (파일을 끄는 동안만, absolute inset-0)
│  └─ 페이지 이동 바 (h-sub-bar, bg-background, border-t 소유, 2쪽 이상일 때)
└─ DetailRail (aside, lg 이상 + detailItem 있을 때, w-context-panel 320px, bg-card, border-s 소유)
   ├─ 머리 (h-sub-bar, border-b 소유): 제목 + 닫기 셀
   └─ 본문 (VirtualScroll container 스크롤 주체)

포털: 트리 Sheet(md 미만) · 상세 Sheet(lg 미만) · 폴더 생성 Dialog · 이름 변경 Dialog · 삭제 AlertDialog · 이미지 미리보기 Dialog · 컨텍스트 메뉴 · 메뉴 · 툴팁 · 토스트 · DragOverlay
```

| 영역 | 높이 | 배경 | 소유 선 | 스크롤 |
| --- | --- | --- | --- | --- |
| 셸 | `h-[calc(100dvh-var(--sp-dim-header-height-mobile))] md:h-[calc(100dvh-var(--sp-dim-header-height))]` | `bg-background` | 없음 | 없음(`overflow-hidden`) |
| 트리 `aside` | 셸 높이 | `bg-sidebar` | `border-e border-sidebar-border` | 본문만 |
| 트리 머리 | `h-sub-bar` | 상속 | `border-b border-sidebar-border` | - |
| 서브 바 | `h-sub-bar` | `bg-background` | `border-b` | - |
| 전송 띠 | 내용 높이(목록은 `max-h-36` 안에서 스크롤) | `bg-background` | `border-b` | 업로드 목록만 |
| 내용 스크롤 | 남은 높이 | `bg-background`(목록 모드는 목록 표면이 `bg-card`) | 없음 | 예 |
| 페이지 이동 바 | `h-sub-bar` | `bg-background` | `border-t` | - |
| 상세 레일 | 셸 높이 | `bg-card` | `border-s` | 본문만 |

- 헤더 높이 토큰: `--sp-dim-header-height-mobile` 2.5rem, `--sp-dim-header-height` 2.75rem, `--sp-dim-sub-bar-height` 2.5rem, `--sp-dim-context-panel-width` 20rem, `--sp-dim-sidebar-width` 16rem(`/Users/hyunseokbyun/development/sharpning/packages/css/tokens.css` 38 · 42 ~ 45행). Tailwind 이름 `w-rail` · `w-context-panel` · `h-sub-bar` · `h-header` · `h-header-mobile`(`PKG/../theme.css` 104 ~ 110행).
- 헤더 `border-b` 는 `box-sizing: border-box` 로 헤더 높이 안에 들어가므로 셸 높이 + 헤더 = `100dvh` 다. 지금의 1px 초과(SP 5-4)가 사라진다(화면 확인 항목).
- 스크롤 주체 세 곳은 패키지 `VirtualScroll mode='container'` 로 감싼다(`PKG/virtual-scroll.tsx` 27 ~ 40행 props, 720 ~ 748행 마크업: 루트 `relative min-w-0`, 뷰포트 `[scrollbar-width:none] [&::-webkit-scrollbar]:hidden` + `viewportClassName`). 사용: `<VirtualScroll mode='container' className='min-h-0 flex-1' viewportClassName='h-full'>`. 세로만 쓰면 드래그 스와이프가 켜지지 않아 dnd-kit 마우스 드래그와 겹치지 않는다(CM 1-19). `ScrollArea` 를 쓰지 않는 이유: Radix 뷰포트가 자식을 `display: table` 래퍼로 감싸 트리 행 · 카드의 `truncate` 가 듣지 않을 수 있다(Radix 동작, 이 저장소에서 화면 확인은 미확인). 뷰포트 `h-full` 이 flex 자식 안에서 높이를 얻는지는 화면 확인 항목이다. 얻지 못하면 같은 자리를 `div.h-full.overflow-y-auto.overscroll-contain` 으로 바꾼다(네이티브 막대가 보이는 것은 허용).

### 2-2. JSX 골격 (`widgets/storage/storage-layout.tsx`, 묶음 B)

```tsx
<DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
    <div className='flex h-[calc(100dvh-var(--sp-dim-header-height-mobile))] min-h-0 overflow-hidden bg-background md:h-[calc(100dvh-var(--sp-dim-header-height))]'>
        <aside aria-label={t.folders} className='hidden w-rail shrink-0 flex-col border-e border-sidebar-border bg-sidebar text-sidebar-foreground md:flex'>
            {treeContent}
        </aside>

        <section aria-label={t.myStorage} className='@container/content flex min-w-0 flex-1 flex-col'>
            <div className='flex h-sub-bar shrink-0 items-stretch border-b border-border bg-background'>
                <Button
                    variant='ghost'
                    size='bar-icon'
                    aria-label={t.openFolderTree}
                    onClick={() => setIsTreeSheetOpen(true)}
                    className='border-e border-border md:hidden'>
                    <TreeStructureIcon aria-hidden='true' />
                </Button>
                <FolderBreadcrumb breadcrumb={breadcrumb} onNavigate={setCurrentFolderId} className='min-w-0 flex-1' />
                <ActionBar items={items} />
                <div className={cn('flex shrink-0 items-stretch', selectedIds.size > 0 && 'hidden @2xl/content:flex')}>
                    <ViewToggle onUploadClick={handleUploadClick} />
                </div>
            </div>
            <TransferPanel />
            <DropZone onDrop={handleUpload} className='min-h-0 flex-1'>
                <VirtualScroll mode='container' className='h-full' viewportClassName='h-full'>
                    {contentBody}
                </VirtualScroll>
            </DropZone>
            {totalPages > 1 && <StoragePagination page={page} totalPages={totalPages} onPageChange={setPage} />}
        </section>

        {detailItem && (
            <FileDetailPanel detailItem={detailItem} fullImageUrl={fullImageUrl} onClose={() => setDetailItem(null)} onTogglePublic={handleToggleDetailPublic} />
        )}
    </div>

    <Sheet open={isTreeSheetOpen} onOpenChange={setIsTreeSheetOpen}>
        <SheetContent side='left' hasCloseButton={false} aria-describedby={undefined} className='w-72 bg-sidebar p-0 text-sidebar-foreground md:hidden'>
            <SheetHeader className='h-sub-bar shrink-0 flex-row items-center justify-between gap-2 border-sidebar-border py-0 ps-3 pe-0'>
                <SheetTitle className='min-w-0 truncate'>{t.folders}</SheetTitle>
                <SheetClose asChild>
                    <CloseBarButton label={t.close} className='border-sidebar-border' />
                </SheetClose>
            </SheetHeader>
            {treeContent}
        </SheetContent>
    </Sheet>

    <ImagePreview />
    <DeleteConfirmDialog open={isDeleteOpen} name={deleteName} onConfirm={handleDeleteConfirm} onCancel={() => setDeleteTarget(null)} />
    <RenameDialog userId={userId} />
    <CreateFolderDialog open={isCreateFolderOpen} onOpenChange={setIsCreateFolderOpen} onConfirm={handleCreateFolder} isPending={createFolderMutation.isPending} />
    <input ref={fileInputRef} type='file' multiple className='hidden' onChange={handleFileInputChange} />

    <DragOverlay>{dragItem && <DragPreview item={dragItem} />}</DragOverlay>
</DndContext>
```

- `TooltipProvider`(지금 281 · 396행)는 지운다. 루트 `AppUiProvider` 의 200ms 가 적용된다(CM 1-18, D-8).
- `section` 을 쓰는 이유: `(main)` 레이아웃이 이미 `main` 을 그린다(중첩 `main` 금지).
- `contentBody` 는 3절 상태 분기 그대로다(`isContentError` → `LoadErrorAlert`, 그 밖은 `viewMode` 에 따라 `FileGrid` / `FileList`, 둘 다 안에서 로딩 · 빈 상태를 그린다).
- `totalPages > 1` 조건은 지금과 같다. 빈 마지막 쪽에서 되돌아갈 수 없는 S-08 을 고치려면 `totalPages > 1 || page > 1` 로 둔다. 결정 대기(8-4 Q-5).
- 트리 Sheet 의 열림 상태(`isTreeSheetOpen`)는 위젯의 `useState` 다. 지금은 비제어 `SheetTrigger` 였다. 폴더로 이동해도 Sheet 를 닫지 않는 지금 동작(S-14)은 유지한다(8-4 Q-11).
- `aria-describedby={undefined}` 는 설명이 없는 대화상자에서 Radix 의 설명 누락 경고를 끄는 방법이다(Radix Dialog 문서의 안내로 알고 있으나 이 작업에서 문서를 다시 열어 확인하지 않음, 미확인. 경고가 남으면 `SheetDescription className='sr-only'` 를 두고 문구 키를 더한다). 새 문구 키를 만들지 않으려는 선택이다. 제목은 반드시 둔다(CM 1-16 기존 결함 해결).
- `DragPreview` 는 위젯 안 JSX 로 둬도 된다(한 번만 쓰임). 모양은 2-12절.
- 업로드 큐 · 삭제 실행 · 이동 · 공개 전환 · 단축키 로직은 바꾸지 않는다.
- 쓰지 않게 된 `userId` prop(`ActionBar`, S-33)은 함께 지운다.

### 2-3. 폭별 골격

| 구간 | 셸 가로 배치 | 서브 바 | 비고 |
| --- | --- | --- | --- |
| 모바일 `< 768` | 내용 열만(100%) | 트리 셀 + 브레드크럼 + (선택 시 선택 셀 / 아니면 보기 셀) | 트리 · 상세는 Sheet. 내용 열 = 뷰포트 폭이라 컨테이너 쿼리 `@2xl`(672px)에 닿지 않는다 |
| 태블릿 `768 ~ 1023` | 트리 256 + 내용 512 ~ 767 | 트리 셀 숨김. 내용 열 672px 미만(768 ~ 927px 뷰포트)은 선택 셀이 보기 셀을 대신하고, 그 이상은 둘 다 | 상세는 Sheet |
| 좁은 데스크톱 `1024 ~ 1279` | 트리 256 + 내용 448 ~ 703 + 상세 320(열렸을 때) | 상세가 열려 내용 열이 672px 미만이면 선택 셀이 대신한다 | |
| 넓은 데스크톱 `>= 1280` | 트리 256 + 내용 704 이상 + 상세 320 | 모든 셀. 내용 열 768px 이상(`@3xl`)에서 업로드 셀에 글자가 붙는다 | 2560 · 3840 에서는 격자 열 수가 늘어 가로를 채운다(2-10) |

- 380px 서브 바 폭 계산(격자 모드, 선택 없음): 트리 40 + 보기 셀(`ToggleGroup` 두 칸 약 68 + 축소 40 + 확대 40 + 정렬 40 + 필터 40 + 업로드 40 = 268) = 308px. 브레드크럼 72px(가로 스크롤, 2-7). 목록 모드는 확대 · 축소가 없어 브레드크럼 152px.
- 380px, 선택 있음: 트리 40 + 선택 수 약 40 + 선택 해제 · 다운로드 · 이름 변경 · 삭제 160 = 240px. 브레드크럼 140px.
- 1024px + 상세 열림(내용 448px), 선택 없음: 보기 셀 268px, 브레드크럼 180px.
- 3840px: 트리 · 상세 폭은 고정이고 내용 열이 3264px 이다. 격자는 `auto-fill` 이라 확대 3단계(120px)에서 약 27열로 채운다. 세로로 남는 높이는 내용 스크롤의 `bg-background` 바탕이다(RULES 6절 "카드 목록 격자는 늘리지 않음 ... 남는 높이는 페이지 바탕").

### 2-4. 사이드바: 패키지 `Sidebar` 를 쓰지 않고 직접 조립

판단 근거(`PKG/sidebar.tsx` 소스):

| 항목 | 패키지 동작 | storage 와 맞는가 |
| --- | --- | --- |
| 접기 | `onToggle` 을 넘길 때만 접기 버튼이 생기고 `w-64` ↔ `w-12` (58 ~ 73행) | 접기는 지금 없는 기능이다. 넘기지 않으면 접기 · 단축키 모두 없다 |
| 단축키 | `hasKeyboardShortcut` 이고 `onToggle` 이 있을 때만 Ctrl/Cmd+B (37 ~ 51행). 패키지 기본값은 `false` | 기본으로 켜지지 않는다. 켜면 새 기능(D-6) |
| 머리 | `h-sub-bar` 머리를 늘 그리고, `brand` 를 `div.truncate.text-sm.font-semibold` 로 넣는다(64 ~ 75행) | 홈 셀 · 새 폴더 셀(버튼 2개)을 담을 슬롯이 아니다. 문자열 제목만 넣으면 지금 없는 제목 칸이 생긴다(D-7) |
| 본문 | `nav aria-label='주 메뉴' overflow-y-auto` 안에 `children` (76 ~ 78행) | 파일 노드까지 든 트리라 `nav` 의미가 넓고, 접근 이름이 한국어 고정 |
| 바닥 | `footer` 를 `h-sub-bar` 한 줄(79행)로 감싼다 | 용량 막대(문구 + 막대 두 줄)가 40px 한 줄에 들어가지 않는다 |
| 모바일 | `onMobileOpenChange` 가 있을 때만 `Sheet`(82 ~ 101행), 제목 `brand ?? '메뉴'`, 설명 `'모바일 내비게이션 메뉴'`, 닫기 `aria-label='닫기'` 고정 | ko · en · jp 접근 이름을 맞출 수 없다 |

- 결론: CM 3-1 과 같이 로컬 `aside` 에 패키지 클래스 값을 쓴다(2-2 의 `aside` 클래스는 `PKG/sidebar.tsx` 59행 값에서 `transition-[width]` 를 뺀 것). 모바일 Sheet 머리는 패키지 모바일 Sheet 의 구조(84 ~ 95행)를 그대로 옮기고 문구만 `t()` 로 바꾼다. `MAIL/` 은 접기 기능을 이미 가져 패키지를 썼다(`MAIL/docs/memory/sharpening-redesign/decisions.md` D-5). storage 는 조건이 다르다.

### 2-5. 트리 패널 (`features/storage/file-tree/*`, 묶음 C)

`FileTree` 는 데스크톱 `aside` 와 모바일 Sheet 에서 같은 마크업을 쓴다.

```tsx
<div className='flex min-h-0 flex-1 flex-col'>
    <div className='flex h-sub-bar shrink-0 items-stretch border-b border-sidebar-border'>
        <button
            type='button'
            onClick={() => currentFolderId !== null && setCurrentFolderId(null)}
            aria-current={currentFolderId === null ? 'page' : undefined}
            className={cn(
                'flex min-w-0 flex-1 items-center gap-2 ps-3 pe-2 text-xs leading-none font-medium transition-colors focus-visible:-outline-offset-1',
                currentFolderId === null ? 'bg-sidebar-accent font-semibold text-sidebar-accent-foreground' : 'text-sidebar-foreground hover:bg-sidebar-accent/70',
            )}>
            <HouseIcon aria-hidden='true' className='size-4 shrink-0' />
            <span className='truncate leading-normal'>{t.home}</span>
        </button>
        <Button variant='ghost' size='bar' onClick={onCreateFolder} className='border-s border-sidebar-border'>
            <FolderPlusIcon aria-hidden='true' />
            {t.newFolder}
        </Button>
    </div>
    <VirtualScroll mode='container' className='min-h-0 flex-1' viewportClassName='h-full'>
        {treeBody}
    </VirtualScroll>
    {quota && <QuotaBar quota={quota} />}
</div>
```

- 포커스: 머리 홈 셀 · 폴더 행 · 파일 행은 테두리도 링도 없는 원시 `button` 이라 `reset.css` 의 전역 `:focus-visible` 아웃라인 한 줄을 쓰고, 패널 가장자리에서 잘리지 않게 `focus-visible:-outline-offset-1` 로 안쪽에 그린다(RULES 4절 셋째 항목, `MAIL/features/sidebar/folder-nav-item.tsx` 22행과 같은 방식). `outline-none` 을 넣으면 Tailwind 유틸리티가 base 층의 전역 아웃라인을 지워 포커스 표시가 사라지므로 넣지 않는다. 격자 카드(2-10) · 목록 행 버튼(2-11)도 같다.
- 머리 높이 `h-sub-bar` 는 서브 바와 같은 토큰이라 `y = 84px` 가로선이 이어진다(RULES 5절, LS 2절).
- 홈 셀: 지금 "홈" 은 현재 폴더가 있을 때만 트리 맨 위에 나오는 버튼(F-068)이다. 머리로 옮기고 늘 보이게 하며, 루트일 때 활성 모양(`SidebarNavItem` 활성 클래스, `PKG/sidebar.tsx` 149 ~ 152행)과 `aria-current='page'` 를 준다. 동작은 같다(`setCurrentFolderId(null)`). 단 루트에서 누르면 아무것도 하지 않는다. `setCurrentFolderId` 는 선택 · 상세 · 페이지를 함께 초기화하므로(`shared/store/storage-store.ts` 78행), 지금은 누를 수 없던 루트 상태에서 그대로 부르면 선택이 풀리는 새 동작이 생긴다(D-6). 늘 보이는 것은 모양 변화라 결정 대기(8-4 Q-4).
- 새 폴더: 지금 트리 바닥의 `Button ghost sm` 을 머리 줄 끝 셀로 옮긴다(동작 F-069 그대로). 바 줄 끝이라 `border-s` 만. jp 문구 "新しいフォルダ" 기준 셀 폭 약 128px, 홈 셀 128px(256 기준).
- 트리 본문 `treeBody`: `div.py-1` 안에 `TreeNode` · `TreeFileNode` 목록. 로딩 · 오류는 3절.
- 폴더 행(`tree-node.tsx`):

```tsx
<div ref={setNodeRef}>
    <FileContextMenu item={folderItem}>
        <button
            type='button'
            onClick={onClick}
            aria-expanded={isExpanded}
            aria-current={isActive ? 'page' : undefined}
            style={{ paddingInlineStart: `${depth * TREE_INDENT_PX + TREE_BASE_PADDING_PX}px` }}
            className={cn(
                'flex h-8 w-full min-w-0 items-center gap-1.5 pe-2 text-start text-xs leading-none transition-colors focus-visible:-outline-offset-1',
                isActive ? 'bg-sidebar-accent font-semibold text-sidebar-accent-foreground' : 'text-sidebar-foreground hover:bg-sidebar-accent/70',
                isOver && 'bg-sidebar-accent ring-1 ring-signal ring-inset',
            )}>
            <CaretRightIcon aria-hidden='true' className={cn('size-3 shrink-0 transition-transform duration-150', isExpanded && 'rotate-90')} />
            {isExpanded ? <FolderOpenIcon aria-hidden='true' weight='duotone' className='size-4 shrink-0' /> : <FolderIcon aria-hidden='true' weight='duotone' className='size-4 shrink-0' />}
            <span className='truncate leading-normal'>{folder.name}</span>
        </button>
    </FileContextMenu>
    {isExpanded && childRows}
</div>
```

- 파일 행(`tree-file-node.tsx`): 같은 클래스에서 캐럿 대신 들여쓰기 `+ 18px`(캐럿 12 + 간격 6, 지금 값), 선택은 `bg-sidebar-accent`, 아이콘 `getFileIcon(...)` `size-4 text-muted-foreground`. 선택 상태는 `data-selected` + 배경으로만 나타낸다(`aria-expanded` · `aria-current` 없음, 지금도 없음). 클릭 동작 F-065 그대로.
- 행 높이 32px(`h-8`): 패키지 `SidebarNavItem` 은 36px(`h-9`)이지만 트리는 깊이가 겹쳐 쌓이는 밀도 목록이라 한 단 낮춘다(`MAIL/` layout-spec 3-2 폴더 행 `h-8` 과 같음). 글자 `text-sm` → `text-xs`(CM 6-2).
- 들여쓰기 `paddingLeft` → `paddingInlineStart`(RULES 4절 `Trace` 깊이와 같음). 지금 리터럴(`16` · `8` · `12 + 6`)은 두 트리 파일이 함께 쓰므로 새 파일 `features/storage/file-tree/tree-indent.ts`(묶음 C 소유)에 `TREE_INDENT_PX = 16`, `TREE_BASE_PADDING_PX = 8`, `TREE_FILE_EXTRA_INDENT_PX = 18` 로 둔다(슬라이스 전용 상수, fsd 2.1).
- 폴더 아이콘 색 `text-primary` 는 지운다(`neutral` 팔레트에서 primary 는 전경과 거의 같아 의미가 없고, 색으로 종류를 나타내지 않음, RULES 3절). 종류는 아이콘 모양이 나타낸다.
- 드롭 대상 표시 `isOver`: 지금 `bg-primary/10` → `bg-sidebar-accent` + 1px 안쪽 `ring-signal`. signal 은 "선택 영역과 작은 상태 표식"(design-tokens 2절, `MAIL/` layout-spec 3-4 삽입선과 같은 색). 링은 포커스 표시가 아니므로 RULES 4절 포커스 한 줄 규칙과 겹치지 않는다(포커스는 아웃라인).
- 지금의 `ArrowLeftIcon` 홈 버튼(`file-tree.tsx` 32 ~ 39행)은 머리 홈 셀로 대체되어 지운다.

용량 영역(`quota-bar.tsx`):

```tsx
<div className='flex shrink-0 flex-col gap-1.5 border-t border-sidebar-border px-3 py-2.5'>
    <div className='flex items-baseline justify-between gap-2 text-2xs'>
        <span id={labelId} className='truncate font-mono tabular-nums text-muted-foreground'>
            {formatFileSize(quota.used)} / {formatFileSize(quota.total)}
        </span>
        <span className='shrink-0 font-mono tabular-nums text-foreground'>{pct}%</span>
    </div>
    <Progress value={pct} aria-label={t.storageUsage} aria-describedby={labelId} className={QUOTA_LEVEL_CLASS[level]} />
</div>
```

- `Progress`: `PKG/progress.tsx` 11 ~ 30행. 루트 `h-1.5 bg-muted`, 채움 `bg-primary` 고정이라 경고 색은 자식 선택자로 덮는다. `QUOTA_LEVEL_CLASS = { normal: '', warning: '[&>[data-slot=progress-indicator]]:bg-warning', critical: '[&>[data-slot=progress-indicator]]:bg-destructive' } as const`, `level` 은 `pct >= QUOTA_CRITICAL_PERCENT(95)` → critical, `>= QUOTA_WARNING_PERCENT(80)` → warning(조기 반환 함수, 지금의 템플릿 문자열 중첩 삼항 제거, CM 6-1). `bg-orange-500` 은 RULES 3절 위반이라 `bg-warning`(`theme.css` 28행 `--color-warning`).
- 숫자는 `font-mono tabular-nums`(RULES 2절 수량 · 파일 크기). 상태는 색과 함께 백분율 글자로도 전한다(RULES 3절).
- `QuotaBar` 가 `useT()` 를 쓰게 되어 `'use client'` 를 더한다(지금 지시어 없음).
- 용량이 없거나(`quota` null) 조회가 실패하면 영역을 그리지 않는다(지금과 같음, 3절).
- `transition-all` 은 지운다(패키지 채움이 `transition-transform duration-200`).

### 2-6. 모바일 트리 진입

- 지금의 화면 왼쪽 아래 고정 버튼(`fixed bottom-4 left-4 z-40`, 라벨 없음, `storage-layout.tsx` 286 ~ 295행)을 지우고 서브 바 첫 셀(`md:hidden`, `border-e`)로 옮긴다. 근거: `SC/features/paas-console/console-shell.client.tsx` 77 ~ 84행(모바일 사이드바 열기 셀이 서브 바 시작 쪽 `bar-icon border-e md:hidden`), CM 3-1 권장. 효과: 왼쪽 아래 겹침(SP 5-4)이 사라지고 접근 이름이 생긴다.
- Sheet 는 2-2 골격. 폭 `w-72`(288px, 패키지 모바일 Sheet 와 같음). 머리 `h-sub-bar` 아래에 `FileTree` 머리(홈 · 새 폴더)가 한 줄 더 놓인다. 380px 에서 288px Sheet + 오버레이 92px.
- 아이콘: 지금 `ListIcon` 은 목록 보기 전환과 같은 아이콘이라 헷갈린다. `TreeStructureIcon` 으로 바꾼다.

### 2-7. 서브 바 (묶음 B)

셀 순서(시작 → 줄 끝):

| # | 셀 | 컴포넌트 · 크기 | 표시 조건 | 선 | 근거 |
| --- | --- | --- | --- | --- | --- |
| 1 | 트리 열기 | `Button ghost bar-icon` + `aria-label={t.openFolderTree}` | `< md` | `border-e` | 2-6 |
| 2 | 브레드크럼 | `FolderBreadcrumb`(아래) `min-w-0 flex-1` | 전 구간 | 없음 | F-072 · F-073 |
| 3 | 선택 수 | `span` `flex items-center border-s border-border px-3 text-2xs font-medium tabular-nums` `t.selectedCount(n)` | 선택 있음 | `border-s` | F-074 |
| 4 | 선택 해제 | `Button ghost bar-icon` `aria-label={t.deselect}` + `Tooltip` | 선택 있음 | `border-s` | F-075 |
| 5 | 다운로드 | 같음 `aria-label={t.download}` | 선택 있음 | `border-s` | F-076 |
| 6 | 이름 변경 | 같음 `aria-label={t.rename}` | 정확히 1개 선택 | `border-s` | F-077 |
| 7 | 삭제 | 같음 `aria-label={t.delete}` `className='text-destructive'` | 선택 있음 | `border-s` | F-078 |
| 8 | 보기 전환 | `ToggleGroup type='single' variant='flush'` + `ToggleGroupItem value='grid' aria-label={t.gridView}` · `value='list' aria-label={t.listView}` | 선택 없음, 또는 내용 열 `@2xl`(672px) 이상 | 그룹이 `border-s`, 항목 사이 `border-e`, 마지막 항목 `last:border-e-0` | F-079, `PKG/toggle-group.tsx` 25 · 39행, DM 4절 "바 내부 `flush`" |
| 9 | 축소 | `Button ghost bar-icon` `aria-label={t.zoomOut}` + `Tooltip`, `disabled={isMinZoom}` | 격자 모드 + 8 과 같음 | `border-s` | F-080 |
| 10 | 확대 | 같음 `aria-label={t.zoomIn}`, `disabled={isMaxZoom}` | 같음 | `border-s` | F-080 |
| 11 | 정렬 | `DropdownMenu` + 트리거 `Button ghost bar-icon` `aria-label={t.sort}` + `ArrowsDownUpIcon` | 8 과 같음 | `border-s` | F-081 |
| 12 | 필터 | `DropdownMenu` + 트리거 `Button ghost bar-icon` `aria-label` = 아래, `FunnelIcon`(필터가 켜지면 `weight='fill'` + `bg-muted`) | 8 과 같음 | `border-s` | F-082 |
| 13 | 업로드 | `Button ghost bar` + `UploadSimpleIcon` + `span.hidden.@3xl/content:inline` `{t.upload}`, `aria-label={t.upload}`, `Tooltip` | 8 과 같음 | `border-s`(바 줄 끝, `border-e` 없음) | F-083 |

- 선택 셀(3 ~ 7)은 `ActionBar` 가 그린다. 선택이 없으면 `null`(지금과 같음). 보기 셀(8 ~ 13)은 `ViewToggle` 이 그리고, 위젯이 감싼 `div` 가 "선택 있음 + 내용 열 672px 미만"일 때 숨긴다(2-2 의 `hidden @2xl/content:flex`). 숨겨도 선택을 해제하면(셀 4, `Escape`) 다시 나와 기능을 잃지 않는다. 380px 에 두 묶음이 함께 들어가지 않아(선택 240 + 보기 268 + 트리 40) 고른 방식이다. `MAIL/` layout-spec 4-1 의 "선택 바가 일반 바 자리를 번갈아 쓴다" 와 같은 문법.
- 세로 `Separator`(지금 `action-bar.tsx` 39행, `view-toggle.tsx` 64 · 84 · 128행)는 지운다. 바 셀의 `border-s` 가 대신한다(CM 1-15).
- 모든 아이콘 셀에 `aria-label` 을 둔다(지금 없음, CM 9-2). `Tooltip` 은 지금 있던 곳(선택 해제 · 다운로드 · 이름 변경 · 삭제 · 축소 · 확대 · 업로드)에만 둔다. 툴팁 문구는 접근 이름과 같은 키다.
- 바 셀은 이미 바 높이를 채워 굵은 포인터 확장이 필요 없다(RULES 7절 예외 "바 높이를 채우는 셀", `bar-icon` 은 `relative` 만).
- 필터 트리거 이름: 필터가 켜지면 `` `${t.filter}: ${t[현재 라벨 키]}` ``, 꺼지면 `t.filter`. 색만으로 상태를 전하지 않도록 아이콘을 채움으로 바꾸고 이름에 값을 넣는다(RULES 3절, CM 3-9).
- 정렬 메뉴:

```tsx
<DropdownMenuContent align='end'>
    <DropdownMenuRadioGroup value={sortField} onValueChange={handleSortFieldChange}>
        <DropdownMenuRadioItem value='name'>{t.sortByName}</DropdownMenuRadioItem>
        <DropdownMenuRadioItem value='created'>{t.sortByDate}</DropdownMenuRadioItem>
        <DropdownMenuRadioItem value='size'>{t.sortBySize}</DropdownMenuRadioItem>
    </DropdownMenuRadioGroup>
    <DropdownMenuSeparator />
    <DropdownMenuRadioGroup value={sortOrder} onValueChange={handleSortOrderChange}>
        <DropdownMenuRadioItem value='asc'><SortAscendingIcon aria-hidden='true' className='size-3.5' />{t.ascending}</DropdownMenuRadioItem>
        <DropdownMenuRadioItem value='desc'><SortDescendingIcon aria-hidden='true' className='size-3.5' />{t.descending}</DropdownMenuRadioItem>
    </DropdownMenuRadioGroup>
</DropdownMenuContent>
```

- `RadioItem` 은 svg 크기를 강제하지 않아 `size-3.5` 를 남긴다(CM 1-10). `onValueChange` 의 문자열은 `as` 대신 판정 함수로 좁힌다(`value === 'name' || value === 'created' || value === 'size'`, common 5.4).
- 필터 메뉴: `DropdownMenuRadioGroup value={mimeFilter ?? MIME_FILTER_ALL_VALUE}` + 항목 5개. `MIME_FILTER_ALL_VALUE = 'all'` 은 `view-toggle.tsx` 상단 상수, 받을 때 `'all'` 이면 `null` 로 되돌린다(CM 1-10).
- `ToggleGroup` 의 `onValueChange` 는 같은 항목을 다시 누르면 빈 문자열을 준다. 빈 값은 무시하고 `'grid' | 'list'` 판정으로 좁힌다(CM 3-8).

브레드크럼(`features/storage/folder-breadcrumb.tsx`, 새 파일, 묶음 B):

```tsx
<Breadcrumb aria-label={t.breadcrumbLabel} className={cn('flex items-center overflow-x-auto overflow-y-hidden ps-3 pe-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden', className)}>
    <BreadcrumbList className='flex-nowrap whitespace-nowrap'>
        <BreadcrumbItem>
            {breadcrumb.length > 0 ? (
                <BreadcrumbLink asChild>
                    <button type='button' onClick={() => onNavigate(null)} className='max-w-32 truncate leading-normal'>{t.home}</button>
                </BreadcrumbLink>
            ) : (
                <BreadcrumbPage className='max-w-48 truncate leading-normal'>{t.home}</BreadcrumbPage>
            )}
        </BreadcrumbItem>
        {/* 크럼마다 BreadcrumbSeparator > CaretRightIcon + BreadcrumbItem(마지막은 Page, 나머지는 Link asChild + button) */}
    </BreadcrumbList>
</Breadcrumb>
```

- `href` 없는 `<a>`(지금 303 · 315행, 키보드로 갈 수 없음)를 `asChild` + `button` 으로 바꾼다(CM 1-4, `PKG/breadcrumb.tsx` 24 ~ 27행). 경로 상태가 URL 이 아니라 zustand 라 `Link` 가 아니다.
- 패키지 `BreadcrumbList` 는 `flex-wrap` 이다(`PKG/breadcrumb.tsx` 11행). 바 한 줄 유지(RULES 6절)를 위해 `flex-nowrap` 으로 덮고, 넘치면 가로 스크롤(`overflow-x-auto overflow-y-hidden`, RULES 5절 1px 트랩 방지). 크럼 하나는 `max-w-32`(128px) `truncate`. 말줄임 요소는 `leading-normal`(PITFALLS P-04, 목록이 `leading-none`).
- 포커스: 크럼 버튼은 테두리가 없는 글자 링크라 전역 아웃라인 한 줄(RULES 4절 셋째)을 그대로 쓴다(`outline-none` 을 넣지 않는다). 스크롤 래퍼(`overflow-x-auto`) 안이라 바깥 아웃라인이 잘리면 `focus-visible:-outline-offset-1` 로 안쪽에 그린다(화면 확인 항목).
- 구분 아이콘은 `CaretRightIcon`(phosphor, D-5)을 `BreadcrumbSeparator` 자식으로 넣는다. 크기는 패키지가 `size-3` 으로 강제한다(15 · 40 ~ 48행). RTL 회전은 넣지 않는다(RULES 4절 결정 대기 영역).
- 접근 이름: 패키지 기본 `aria-label='breadcrumb'`(영어)를 `t.breadcrumbLabel` 로 덮는다(props 가 뒤에 펼쳐짐, `PKG/breadcrumb.tsx` 6행).
- 폴더 상세 조회 실패 시 `breadcrumb` 가 빈 배열이라 "홈" 만 보인다(지금과 같음, 3절).

### 2-8. 전송 띠: 업로드 · 삭제 진행 (`widgets/storage/transfer-panel.tsx`, 묶음 B)

위치 결정: 서브 바 바로 아래에 붙는 띠(문서 흐름 안, 떠 있지 않음). 지금의 오른쪽 아래 떠 있는 패널(`fixed bottom-4 right-4 z-50 w-80 shadow-lg`)은 `Toaster`(`position='bottom-right'`, `PKG/toast.tsx` 10행) · `GoToTop`(`right-4 bottom-4`)과 같은 모서리라 겹친다(SP 5-4). 띠를 위쪽에 두면 어느 폭에서도 토스트(아래쪽)와 겹치지 않는다. sonner 는 600px 이하에서 아래쪽 전폭으로 바뀌는데(SP 9-17) 그때도 띠는 위에 있다. 근거: `MAIL/` layout-spec 4-5 동기화 배너(서브 바 아래 `border-b` 띠 + `Progress`).

```tsx
<div role='status' aria-live='polite' className='flex shrink-0 flex-col border-b border-border bg-background'>
    {deleteProgress && (
        <div className='flex flex-col'>
            <div className='flex h-9 items-center gap-2 px-3'>
                {isDeleteDone ? <CheckCircleIcon aria-hidden='true' className='size-3.5 shrink-0 text-success' /> : <Spinner label={t.loading} className='size-3.5 shrink-0' />}
                <span id={deleteLabelId} className='min-w-0 flex-1 truncate text-xs leading-normal tabular-nums'>{deleteLabel}</span>
            </div>
            {!isDeleteDone && <Progress value={deleteProgress.current} max={deleteProgress.total} aria-labelledby={deleteLabelId} className='h-1 [&>[data-slot=progress-indicator]]:bg-destructive' />}
        </div>
    )}
    {uploadQueue.length > 0 && (
        <div className={cn('flex flex-col', deleteProgress && 'border-t border-border')}>
            <div className='flex h-9 items-stretch'>
                <span className='flex min-w-0 flex-1 items-center ps-3 text-xs font-medium'>{t.upload}</span>
                {hasCompleted && (
                    <Button variant='ghost' size='bar-sm' onClick={clearCompletedUploads} className='border-s border-border'>{t.clearCompleted}</Button>
                )}
            </div>
            <ul className='max-h-36 overflow-y-auto border-t border-border [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>
                {uploadQueue.map((item) => (
                    <li key={item.id} className='flex flex-col border-b border-border last:border-b-0'>
                        <div className='flex h-9 items-stretch'>
                            <span className='flex w-8 shrink-0 items-center justify-center'>{statusIcon}</span>
                            <span className='flex min-w-0 flex-1 items-center text-xs'><span className='truncate leading-normal'>{item.fileName}</span></span>
                            <span className='flex shrink-0 items-center pe-3 text-2xs text-muted-foreground'>{statusText}</span>
                            {isFinished && (
                                <Button variant='ghost' size='bar-icon' aria-label={t.removeUploadItem(item.fileName)} onClick={() => removeUpload(item.id)} className='border-s border-border'>
                                    <XIcon aria-hidden='true' />
                                </Button>
                            )}
                        </div>
                        {item.status === 'uploading' && <Progress value={item.progress} aria-label={item.fileName} className='h-1' />}
                    </li>
                ))}
            </ul>
        </div>
    )}
</div>
```

- 상태 칸: `pending` = 아이콘 없음 + `t.uploadPending`, `uploading` = `Spinner label={t.loading} className='size-3.5'` + `` `${item.progress}%` ``(`font-mono tabular-nums`), `done` = `CheckCircleIcon text-success`(글자 없음), `error` = `XCircleIcon text-destructive` + `t.uploadFailedStatus`(`text-destructive`). 지금 `text-green-500` → `text-success`(RULES 3절, CM 6-1). 지금은 `pending` 에 표시가 없어 `uploading` 과 구분되지 않았고, `uploading` 은 막대만 있고 백분율 글자가 없었다(`widgets/storage/upload-toast.tsx` 57 ~ 71행). `t.uploadPending` 문구와 `uploading` 의 백분율 글자는 둘 다 표시만 더하는 것이다(8-4 Q-7). 고르지 않으면 `pending` 은 이름만, `uploading` 은 `Spinner` 와 막대만 둔다.
- 삭제 문구 `deleteLabel`: 진행 중 `t.deleting(current, total)`, 끝 `failed === 0` 이면 `t.deleteSuccess`, `failed > 0` 이면 `t.deletePartialFail(failed, total)`(기존 키) + 아이콘 `WarningCircleIcon text-destructive`. 지금은 실패가 있어도 "삭제되었습니다." 라 S-09 를 고친다. 결정 대기(8-4 Q-6). 고르지 않으면 지금처럼 `t.deleteSuccess` 만.
- 삭제 진행 표시 `animate-pulse` 휴지통 → `Spinner`(CM 3-15).
- 행 높이 36px(`h-9`)는 제거 셀(`bar-icon`)이 바 높이를 채우는 셀이 되게 하려는 값이다(RULES 7절 예외: 36px 이상 바 셀은 터치 확장 불필요). `icon-xs` 를 쓰면 이웃 행의 터치 영역이 겹친다.
- `Progress`(`PKG/progress.tsx`)는 `max` 를 받는다. 삭제는 `max={total}` 로 비율을 맞춘다(PITFALLS A-02 · A-11).
- 띠가 생기면 내용 스크롤 영역 높이가 줄어든다(목록은 `max-h-36` 으로 상한). 업로드 성공마다 `toast.success(t.uploadSuccess)` 도 나온다(Toaster 가 처음 생겨서, 합의 문서). 띠와 토스트가 같은 사실을 두 번 알리는 것은 결정 대기(8-4 Q-2). 이 문서는 토스트 호출을 바꾸지 않는다.
- 파일 이름을 `transfer-panel.tsx` / `TransferPanel` 로 바꾸고 `widgets/storage/upload-toast.tsx` 를 지운다(이름이 "토스트" 가 아니게 되므로). 같은 묶음 B 안의 일이다.

### 2-9. 드롭존 덮개 (`features/storage/drop-zone.tsx`, 묶음 B)

```tsx
<div onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop} className={cn('relative', className)}>
    {children}
    {isDragging && (
        <Empty
            title={t.dropFiles}
            icon={<CloudArrowUpIcon aria-hidden='true' className='size-6' />}
            hasReticle
            className='pointer-events-none absolute inset-0 z-10 min-h-0 bg-background/90'
        />
    )}
</div>
```

- `Empty hasReticle` 은 아이콘 칸에 `.sp-reticle size-20 text-signal`(4코너 시그널 프레임)을 준다(`PKG/empty.tsx` 21 ~ 24행). 근거: `SC/features/media-studio/scanner-studio.client.tsx` 227 ~ 242행 드롭존. CM 3-19 의 후보를 쓴다.
- `border-2 border-dashed border-primary`(RULES 4절 1px 위반)와 `z-50`(패키지 오버레이 층과 같음)을 지운다. 덮개는 내용 영역 안이라 `z-10`.
- `pointer-events-none` 은 덮개가 `dragleave` 를 받아 깜빡이는 것(S-28 일부)을 줄인다. `drop` 이벤트는 아래 요소에서 루트까지 올라와 같은 핸들러가 받는다. 트리 · 서브 바 밖 드롭 시 브라우저가 파일을 여는 문제(S-28 나머지)는 범위 밖이다.
- `className` prop 을 새로 받는다(지금 루트가 `relative flex-1` 고정). 위젯이 `min-h-0 flex-1` 을 준다.

### 2-10. 격자 (`features/storage/file-grid/file-grid.tsx` · `file-card.tsx`, 묶음 D)

카드 목록 격자 규칙: 같은 종류 카드를 나열하는 격자라 행을 늘리지 않는다(RULES 6절). 확대 단계 · 필터로 마지막 줄이 빌 수 있으므로 `gap-px bg-border` 대신 매트릭스(래퍼 `border-t border-s` + 칸 `border-e border-b`)를 쓴다(RULES 4절). 매트릭스를 `p-3` 안쪽에 둬 패널 경계선(트리 `border-e`, 상세 `border-s`, 서브 바 `border-b`)과 겹치지 않게 한다.

```tsx
<div className='p-3'>
    <div className='grid border-t border-s border-border' style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${minmax}, 1fr))` }}>
        {items.map((item) => <FileCard key={getItemId(item)} item={item} onNavigateFolder={onNavigateFolder} />)}
    </div>
</div>
```

카드:

```tsx
<FileContextMenu item={item}>
    <button
        ref={setNodeRef}
        {...attributes}
        {...listeners}
        type='button'
        onClick={onClick}
        aria-current={selected ? 'true' : undefined}
        data-selected={selected}
        className={cn(
            'relative flex w-full min-w-0 flex-col items-center gap-2 border-e border-b border-border bg-card p-3 text-center transition-colors hover:bg-muted/60 focus-visible:-outline-offset-1',
            selected && 'bg-muted ring-1 ring-signal ring-inset',
            isDragging && '*:opacity-50',
        )}>
        <span className={cn('flex shrink-0 items-center justify-center overflow-hidden', zoom.container, isPreparing && 'animate-pulse')}>
            {thumbnailOrIcon}
        </span>
        <span className='flex w-full min-w-0 flex-col gap-0.5'>
            <span className={cn('truncate leading-normal', zoom.text, isPreparing && 'text-muted-foreground')}>{name}</span>
            {item.kind === 'asset' && <span className={cn('truncate text-2xs leading-normal text-muted-foreground', statusClassName)}>{statusText}</span>}
        </span>
    </button>
</FileContextMenu>
```

- 표면: 구조 컨테이너라 반경 0, 그림자 없음(RULES 1 · 4절). 패키지 `Card` 는 `div` 라 상호작용 요소가 될 수 없어 쓰지 않는다(CM 3-11).
- 썸네일: 이미지이고 `thumbnail` 이 있으면 `next/image`(지금 그대로, 크기는 `zoom.container`), 폴더는 `FolderIcon weight='duotone'`, 그 밖은 `getFileIcon(name)`. 아이콘 색은 `text-muted-foreground`(폴더의 `text-primary` 는 2-5 와 같은 이유로 지움). 모두 `aria-hidden`(버튼 이름은 파일 이름 글자).
- 이름: 한 줄 말줄임(`truncate` + `leading-normal`, PITFALLS P-04 · P-05: `truncate` 는 flex 컨테이너가 아니라 자식 `span` 에, 감싼 요소에 `min-w-0`).
- 보조 줄(`statusText`): `preparing` · `uploading` → `t.uploadingStatus`, `failed` → `t.uploadFailedStatus`(`statusClassName = 'text-destructive'`), 그 밖 → `formatFileSize(sizeBytes)`(`statusClassName = 'font-mono tabular-nums'`). 지금 한국어 고정 문구(`'업로드 중...'` · `'업로드 실패'`, 87행)를 키로 옮긴다. 상태 문구는 한국어가 섞일 수 있어 `font-mono` 를 주지 않는다(RULES 2절 "값과 한글 안내 문구").
- 선택 표시: `bg-muted` + 안쪽 1px `ring-signal`. 지금 `border-primary bg-muted` 는 테두리를 바꿔 이웃 칸 선과 색이 달라진다(매트릭스에서 한 칸의 `border-e border-b` 만 바뀜). 링은 칸 안쪽 네 변을 같게 그린다. 포커스(아웃라인)와 모양이 달라 PITFALLS F-09 를 만족한다. 링이 그림자 유틸이라는 점은 8-2 C-9.
- 업로드 중: 지금 `opacity-60 animate-pulse`(카드 전체) → 아이콘 칸 `animate-pulse` + 이름 `text-muted-foreground`. 칸 전체 투명도를 주면 테두리까지 흐려진다(PITFALLS B-08 의 취지).
- 드래그 중 원본: `*:opacity-50`(직계 자식만, 테두리 · 배경 유지, PITFALLS B-08).
- `ZOOM_GRID_SIZES` 글자(`shared/constant/storage.ts` 6 · 7행 `text-[9px]` · `text-[10px]`)를 `text-2xs` 로 바꾼다. 5단계 `text-sm` 은 유지(RULES 2절 세 크기 안). 묶음 D 소유.
- 380px · 확대 3단계(120px): `(380 - 24) / 120` → 2열(칸 178px). 3840px: 약 27열. `auto-fill` 이라 가로 빈 칸이 생기지 않고, 마지막 줄의 빈 칸은 바탕(`bg-background`)이 보인다(매트릭스 규칙이 허용하는 형태).
- 모바일 탭 · 데스크톱 단일/더블 클릭 분기, 드래그, 컨텍스트 메뉴는 그대로(F-089 ~ F-094).

### 2-11. 목록 (`features/storage/file-grid/file-list.tsx` · `file-list-row.tsx`, 묶음 D)

패키지 `Table` 을 쓰지 않고 `ul` 행 목록으로 조립한다(CM 3-12 권장과 다름). 이유: 행 전체를 키보드로 고를 수 있어야 하는데(지금 `div onClick`, RULES 7절 "`div` 에 `onClick` 금지") `tr` 안에 행 전체를 덮는 `button` 을 두려면 `tr` 의 `position: relative` 에 기대야 하고, 체크박스와 이름 버튼이 같은 행의 형제가 되는 구조가 `ul` 에서 단순하다. 클래스 값은 `PKG/table.tsx`(머리 `h-8 bg-muted/45 text-2xs uppercase`, 행 `border-b hover:bg-muted/40`)를 따른다. DM 3절 "행 목록 = 풀폭 `border-b` 행" 과 맞는다.

```tsx
<div className='flex min-h-full flex-col bg-card'>
    <div className='sticky top-0 z-10 flex h-8 shrink-0 items-stretch border-b border-border bg-muted text-2xs font-medium tracking-[0.025em] text-muted-foreground uppercase'>
        <span aria-hidden='true' className='w-10 shrink-0' />
        <span className='flex min-w-0 flex-1 items-center gap-3 pe-3'>
            <span className='min-w-0 flex-1 truncate ps-7 leading-normal'>{t.columnName}</span>
            <span className='w-20 shrink-0 text-end'>{t.columnSize}</span>
            <span className='hidden w-28 shrink-0 text-end sm:block'>{t.columnModified}</span>
        </span>
    </div>
    <ul>
        {items.map((item) => <FileListRow key={getItemId(item)} item={item} onNavigateFolder={onNavigateFolder} />)}
    </ul>
</div>
```

```tsx
<FileContextMenu item={item}>
    <li data-selected={selected} className={cn('flex h-9 items-stretch border-b border-border transition-colors hover:bg-muted/40', selected && 'bg-muted')}>
        <span className='flex w-10 shrink-0 items-center justify-center'>
            <Checkbox checked={selected} onCheckedChange={() => toggleSelect(id)} aria-label={t.selectItem(name)} />
        </span>
        <button type='button' onClick={onClick} aria-current={selected ? 'true' : undefined} className='flex min-w-0 flex-1 items-center gap-3 pe-3 text-start text-xs focus-visible:-outline-offset-1'>
            {icon}
            <span className={cn('min-w-0 flex-1 truncate leading-normal', isPreparing && 'text-muted-foreground')}>{name}</span>
            <span className={cn('w-20 shrink-0 truncate text-end text-2xs leading-normal text-muted-foreground', sizeClassName)}>{sizeText}</span>
            <time dateTime={item.data.updatedAt} className='hidden w-28 shrink-0 text-end font-mono text-2xs tabular-nums text-muted-foreground sm:block'>{formattedDate}</time>
        </button>
    </li>
</FileContextMenu>
```

- 머리는 내용 스크롤 안에서 `sticky top-0` 이다(패널 안 고정이라 RULES 5절 문서 sticky 규칙과 무관). 알파 배경이면 아래 행이 비쳐 `bg-muted`(불투명)로 둔다.
- 열 정렬: 체크박스 칸 40px + 아이콘 16 + 간격 12 = 이름 시작 `ps-7`(28px). 크기 80px, 날짜 112px(`sm` 이상, 지금과 같은 숨김 기준). 숫자 열 `text-end`(RULES 4절).
- 크기 칸 `sizeText`: 폴더 `-`, 업로드 중 `t.uploadingStatus`, 실패 `t.uploadFailedStatus`(`text-destructive`), 그 밖 `formatFileSize`(`sizeClassName = 'font-mono tabular-nums'`). 지금 목록만 `'실패'` 로 짧았던 것을 격자와 같은 키로 맞춘다.
- 날짜: `toLocaleDateString(..., { year: 'numeric', month: '2-digit', day: '2-digit' })` 결과는 숫자와 구두점뿐이라(ko `2026. 12. 14.`, en `12/14/2026`, ja `2026/12/14`) `font-mono tabular-nums`(RULES 2절 시간).
- 체크박스: 접근 이름 `t.selectItem(name)`(지금 없음, CM 1-7). 행 클릭 전파 차단(`onClick={(e) => e.stopPropagation()}`)은 이제 형제 요소라 필요 없다.
- 선택 행 `bg-muted`, 호버 `bg-muted/40`. 업로드 중 행의 `opacity-60 animate-pulse` 는 이름 흐림으로 바꾼다(2-10 과 같은 이유).
- 마지막 행의 `border-b` 는 둔다. 목록 아래는 같은 `bg-card` 표면이 이어져 선이 목록 끝을 나타낸다. 내용이 스크롤 영역을 꽉 채운 채 끝까지 내리면 페이지 이동 바의 `border-t` 와 맞닿아 2px 가 될 수 있다(화면 확인 항목, 생기면 `last:border-b-0`).
- 목록 행은 드래그할 수 없다(지금과 같음, F-141).

### 2-12. 드래그 중 표시와 드롭 대상 표시

| 대상 | 표시 | 근거 |
| --- | --- | --- |
| 끌리는 원본 카드 | `*:opacity-50` | 2-10 |
| 떠 있는 미리보기(`DragOverlay`) | `inline-flex max-w-64 items-center gap-2 border border-ring bg-popover px-3 py-1.5 text-xs text-popover-foreground` + 이름 `span.truncate.leading-normal` | 지금 `shadow-lg` 는 RULES 4절 그림자 허용 목록(오버레이 · 메뉴 · 툴팁 · 플로팅 스크롤 버튼) 밖이라 지운다. 테두리 색 `ring` 으로 떠 있는 것을 나타낸다(CM 6-1 결정 항목을 이렇게 정함) |
| 드롭 가능한 트리 폴더 위 | `bg-sidebar-accent ring-1 ring-signal ring-inset` | 2-5 |

### 2-13. 페이지 이동 (`features/storage/storage-pagination.tsx`, 새 파일, 묶음 B)

```tsx
<nav aria-label={t.pagination} className='flex h-sub-bar shrink-0 items-stretch border-t border-border bg-background'>
    <p className='flex min-w-0 flex-1 items-center ps-3 font-mono text-2xs tabular-nums text-muted-foreground'>
        {page} / {totalPages}
    </p>
    <Button variant='ghost' size='bar-icon' aria-label={t.previousPage} disabled={page <= 1} onClick={() => onPageChange(page - 1)} className='border-s border-border'>
        <CaretLeftIcon aria-hidden='true' />
    </Button>
    <Button variant='ghost' size='bar-icon' aria-label={t.nextPage} disabled={page >= totalPages} onClick={() => onPageChange(page + 1)} className='border-s border-border'>
        <CaretRightIcon aria-hidden='true' />
    </Button>
</nav>
```

- 패키지 `Paginator` · `PaginationPrevious/Next` 는 쓰지 않는다(고정 한국어 문구, 링크 `<a>` 전제, CM 3-5). 상태형 페이지라 `button` 두 개다.
- 지금 `file-grid.tsx` · `file-list.tsx` 에 같은 블록이 두 번 있다. 내용 열 바닥 하나로 옮겨 격자 · 목록에서 지운다(묶음 D 는 지우기만, 11-3 계약).
- 바 줄 끝 클러스터라 셀마다 `border-s`, 끝 `border-e` 없음(LS 4절). `bar-icon` 이라 터치 확장 불필요.
- 위치 글자 `n / m` 은 `font-mono tabular-nums`(RULES 2절 위치 표시).
- 내용 스크롤 밖 바닥에 고정돼 짧은 목록에서도 화면 아래에 있다(지금은 목록 끝에 붙어 위아래로 움직임).

### 2-14. 상세 패널 (`features/storage/file-detail-panel.tsx` · 새 `file-detail-body.tsx`, 묶음 E)

`FileDetailPanel` 은 껍데기(레일 또는 Sheet)만, 내용은 `FileDetailBody` 로 나눈다(두 껍데기가 같은 내용을 쓰므로).

레일(`>= lg`):

```tsx
<aside aria-labelledby={titleId} className='hidden w-context-panel shrink-0 flex-col border-s border-border bg-card lg:flex'>
    <div className='flex h-sub-bar shrink-0 items-stretch border-b border-border'>
        <h2 id={titleId} className='flex min-w-0 flex-1 items-center ps-3 text-sm font-semibold'>
            <span className='truncate leading-normal'>{t.detailTitle}</span>
        </h2>
        <CloseBarButton label={t.close} onClick={onClose} />
    </div>
    <VirtualScroll mode='container' className='min-h-0 flex-1' viewportClassName='h-full'>
        <FileDetailBody detailItem={detailItem} fullImageUrl={fullImageUrl} onTogglePublic={onTogglePublic} />
    </VirtualScroll>
</aside>
```

Sheet(`< lg`):

```tsx
<Sheet open onOpenChange={(isOpen) => !isOpen && onClose()}>
    <SheetContent side='right' hasCloseButton={false} aria-describedby={undefined} className='w-80 bg-card p-0 lg:hidden'>
        <SheetHeader className='h-sub-bar shrink-0 flex-row items-center justify-between gap-2 py-0 ps-3 pe-0'>
            <SheetTitle className='min-w-0 truncate'>{t.detailTitle}</SheetTitle>
            <SheetClose asChild>
                <CloseBarButton label={t.close} />
            </SheetClose>
        </SheetHeader>
        <VirtualScroll mode='container' className='min-h-0 flex-1' viewportClassName='h-full'>
            <FileDetailBody detailItem={detailItem} fullImageUrl={fullImageUrl} onTogglePublic={onTogglePublic} />
        </VirtualScroll>
    </SheetContent>
</Sheet>
```

- 분기: `useMediaQuery(DETAIL_SHEET_MEDIA_QUERY)`(0-3). 서버 스냅샷이 `false` 라 첫 렌더는 레일이지만 레일에 `hidden lg:flex` 를 줘 1024px 미만에서 하이드레이션 전에 보이지 않는다(지금의 모바일 첫 화면 튐 완화).
- 폭: 레일 `w-context-panel`(320px), Sheet `w-80`(320px, 패키지 기본과 같음). 지금 288px(`w-72`)에서 32px 넓어진다.
- 머리: `h-sub-bar` 라 서브 바 · 트리 머리와 `y = 84px` 가로선이 이어진다(0-5). 닫기는 바 셀(`CloseBarButton`, 10절). 지금 Sheet 에서 닫기 버튼이 두 개 그려지던 결함(CM 1-16)이 `hasCloseButton={false}` 로 사라진다. 닫기는 `detailItem` 만 지운다(선택 유지, F-117 그대로).
- 외곽 무패딩 + 영역별 패딩(RULES 4절). 지금은 `p-4` 안에 `Separator` 를 둬 구분선이 좌우 끝에 닿지 않았다.

본문(`file-detail-body.tsx`):

```tsx
<div className='flex flex-col'>
    <div className='border-b border-border'>
        {previewSrc ? (
            <div className='relative aspect-video w-full bg-muted'>
                <Image src={previewSrc} alt={name} fill sizes='320px' unoptimized={Boolean(fullImageUrl)} className='object-contain' />
            </div>
        ) : (
            <div className='flex h-32 items-center justify-center bg-muted/40'>{largeIcon}</div>
        )}
        <p className='px-3 py-2.5 text-center text-xs font-medium wrap-anywhere'>{name}</p>
    </div>
    <dl className='flex flex-col'>
        <DetailRow label={t.detailType} value={typeLabel} />
        {isAsset && <DetailRow label={t.detailSize} value={formatFileSize(sizeBytes)} valueClassName='font-mono tabular-nums' />}
        {isAsset && mimeType && <DetailRow label='MIME' value={mimeType} valueClassName='font-mono' />}
        {isAsset && (
            <div className='flex items-center justify-between gap-3 border-b border-border px-3 py-2'>
                <dt><Label htmlFor={publicSwitchId} className='text-2xs text-muted-foreground'>{t.togglePublic}</Label></dt>
                <dd className='flex items-center gap-2'>
                    <span className='text-2xs text-muted-foreground'>{isPublic ? t.publicFile : t.privateFile}</span>
                    <Switch id={publicSwitchId} checked={isPublic} onCheckedChange={onTogglePublic} />
                </dd>
            </div>
        )}
        <DetailRow label={t.detailCreated} value={createdDate} valueClassName='tabular-nums' />
        <DetailRow label={t.detailModified} value={updatedDate} valueClassName='tabular-nums' />
        <DetailRow label='ID' value={String(id)} valueClassName='font-mono' />
    </dl>
</div>
```

`DetailRow`(`detail-row.tsx`, `valueClassName?: string` prop 추가):

```tsx
<div className='grid grid-cols-[5.5rem_minmax(0,1fr)] items-baseline gap-3 border-b border-border px-3 py-2 last:border-b-0'>
    <dt className='text-2xs font-medium text-muted-foreground'>{label}</dt>
    <dd className={cn('text-xs wrap-anywhere', valueClassName)}>{value}</dd>
</div>
```

| 항목 | 표시 | 근거 |
| --- | --- | --- |
| 미리보기 | 이미지: `aspect-video` 상자 + `next/image fill`, 원본 URL 이 오면 교체(지금 그대로). `object-cover` → `object-contain`(잘리지 않게, 모양 변경). 그 밖: 큰 아이콘 `size-16 weight='duotone' text-muted-foreground` | F-118 |
| 이름 | 가운데, `wrap-anywhere`(긴 파일 이름을 아무 데서나 줄바꿈). 지금 `break-all` 과 같은 결과. 좁은 범위에만 준다(PITFALLS P-03) | F-119 |
| 종류 · 크기 · MIME | `DetailRow` | F-120 ~ F-122 |
| 공개 전환 | `Switch`(`PKG/switch.tsx`) + 상태 글자(`t.publicFile` / `t.privateFile`, 기존 미사용 키) | F-123. 지금은 아이콘 색(`text-green-500`)으로만 상태를 보였다. 결정 대기(8-4 Q-9). 아이콘 버튼을 유지하면 `Button ghost icon-sm` + `aria-pressed={isPublic}` + `aria-label={t.togglePublic}` + 색 `text-success` |
| 생성 · 수정일 | `tabular-nums`. 긴 월 이름(ko `12월`)이 들어가 `font-mono` 를 주지 않는다(RULES 2절) | F-124 |
| ID | `font-mono`(식별자) | F-125 |
| 행 사이 | `border-b`, 마지막 `last:border-b-0`(RULES 4절 행 컴포넌트) | |

- 라벨 `text-[10px]`(지금 `detail-row.tsx` 11행 · `file-detail-panel.tsx` 78행) → `text-2xs`(RULES 2절).
- 상세에 동작 버튼이 없는 것(F-126)은 그대로다.
- 이름 변경 뒤 패널 값이 갱신되지 않는 S-11 은 범위 밖이다.

### 2-15. 대화상자 3종 (묶음 E)

폴더 생성(`create-folder-dialog.tsx`):

```tsx
<Dialog open={open} onOpenChange={handleOpenChange}>
    <DialogContent hasCloseButton={false}>
        <DialogHeader className='h-sub-bar flex-row items-center justify-between gap-2 py-0 ps-4 pe-0'>
            <DialogTitle className='min-w-0 truncate'>{t.newFolderTitle}</DialogTitle>
            <DialogDescription className='sr-only'>{t.folderName}</DialogDescription>
            <DialogClose asChild>
                <CloseBarButton label={t.close} />
            </DialogClose>
        </DialogHeader>
        <div className='p-4'>
            <Field>
                <FieldLabel htmlFor='folder-name-input'>{t.folderName}</FieldLabel>
                <Input id='folder-name-input' value={name} onChange={...} onKeyDown={...} placeholder={t.newFolder} autoFocus />
            </Field>
        </div>
        <DialogFooter>
            <Button variant='ghost' onClick={() => onOpenChange(false)}>{t.cancel}</Button>
            <Button onClick={handleSubmit} disabled={!name.trim() || isPending}>
                {isPending && <Spinner label={t.loading} className='size-3.5 text-current' />}
                {t.save}
            </Button>
        </DialogFooter>
    </DialogContent>
</Dialog>
```

- `DialogContent`: `fixed inset-0 m-auto h-fit max-w-md`, 패딩 0(`PKG/dialog.tsx` 35 ~ 38행). 머리 · 바닥의 구분선이 좌우 끝까지 닿도록 본문에 `p-4`(RULES 4절, CM 1-9).
- 닫기는 바 셀(CM 1-9 의 B 안과 같은 목적, 모양은 바 셀로 통일). 기본 닫기 버튼(`aria-label='닫기'` 고정, 45행)은 끈다. 머리를 `h-sub-bar` 한 줄로 두고 제목 옆에 닫기 셀.
- `VisuallyHidden.Root` 감싸기 → `DialogDescription className='sr-only'`. `radix-ui` 직접 import 가 사라진다(CM 1-9).
- `Field` · `FieldLabel`(`PKG/field.tsx` 19 ~ 25행). 단일 입력이라 `useState` 유지(frontend 8.4, CHECKLIST 16 은 다필드 대상).
- 진행 표시 `'...'` → `Spinner`(채운 버튼 위라 `text-current`, `MAIL/` 과 같음, CM 3-15). 버튼 폭이 흔들리는지는 화면 확인.
- 취소 `outline` → `ghost`(`AlertDialog` 패키지의 취소가 `ghost` 라 맞춤, DM 4절). 바닥은 패키지 `DialogFooter`(모바일 `flex-col-reverse`, `sm` 이상 가로, RULES 6절).

이름 변경(`rename-dialog.tsx` · `rename-form.tsx`): 머리는 위와 같은 구조(`t.renameTitle`, 설명 `t.newName` sr-only). `RenameForm` 이 `div.p-4` > `Field` + `DialogFooter` 를 그린다. Enter 제출 검사 없음(S-22)은 그대로.

삭제 확인(`delete-confirm-dialog.tsx`): 패키지 `AlertDialog` 를 그대로 쓴다. 실행 `destructive sm`, 취소 `ghost sm`(`PKG/alert-dialog.tsx` 66 ~ 76행, CM 1-1). 사용처 코드는 import 경로만 바뀐다.

### 2-16. 이미지 미리보기 (`features/storage/image-preview.tsx`, 묶음 E)

```tsx
<Dialog open={previewAsset !== null} onOpenChange={(isOpen) => !isOpen && setPreview(null, null)}>
    <DialogContent
        hasCloseButton={false}
        aria-describedby={undefined}
        className='max-w-5xl bg-sidebar p-0 sm:h-[90dvh] max-sm:h-dvh max-sm:max-h-dvh max-sm:w-full max-sm:border-0'>
        <div className='flex h-sub-bar shrink-0 items-stretch border-b border-border'>
            <DialogTitle className='flex min-w-0 flex-1 items-center ps-3 text-xs font-medium'>
                <span className='truncate leading-normal'>{previewAsset?.originalName}</span>
            </DialogTitle>
            {isLoading && (
                <span className='flex w-10 shrink-0 items-center justify-center border-s border-border'>
                    <Spinner label={t.loading} className='size-3.5' />
                </span>
            )}
            <DialogClose asChild>
                <CloseBarButton label={t.close} />
            </DialogClose>
        </div>
        <div className='grid min-h-0 flex-1 place-items-center p-4'>
            {src ? <Image src={src} alt={name} width={PREVIEW_WIDTH} height={PREVIEW_HEIGHT} unoptimized className='size-auto max-h-full max-w-full object-contain' /> : fallback}
        </div>
    </DialogContent>
</Dialog>
```

- 패키지 `ImageLightbox` 는 쓰지 않는다(고정 한국어 문구, 한 장 보기, CM 3-6). 같은 문법(머리 `h-sub-bar` + 바 셀 닫기, 캔버스 `bg-sidebar`)을 `Dialog` 로 조립한다.
- `createPortal` + `fixed inset-0 z-[100] bg-black/80` + 창 `keydown` 효과(21 ~ 28행)를 지운다. 오버레이(`bg-black/55`) · `Escape` · 포커스 가둠 · 포커스 복귀를 `Dialog` 가 맡는다(지금 없던 접근성, CM 9-1).
- 모바일(`< 640px`)은 전체 화면(지금 `h-dvh w-dvw` 와 같은 동작). 데스크톱은 `max-w-5xl`(1024px), 높이 90dvh. 지금은 이미지 크기에 맞춘 상자였다.
- 파일 이름은 바닥 글자(`text-white/80`)에서 머리 제목으로 옮긴다(접근 이름이 된다). `text-white` · `bg-white/20` · `border-white` 는 토큰 색으로 바뀐다(RULES 3절).
- 로딩: 썸네일을 먼저 보이고 원본이 오면 교체하는 지금 동작 유지. 원본을 받는 동안 머리에 `Spinner` 셀. `src` 가 없으면(`thumbnail` 없음 + 원본 전) 지금의 `'/favicon.ico'` 대체 대신 `fallback` = 로딩 중이면 `Spinner`, 조회 실패면 `p.text-xs.text-muted-foreground` `t.loadError`(3절).
- 배경 클릭 닫기: 오버레이 클릭으로 닫힌다(F-138). `Escape` 로 닫을 때 전역 단축키가 선택도 지우는 S-21 은 그대로다.
- `PREVIEW_WIDTH = 1200`, `PREVIEW_HEIGHT = 800` 은 지금 리터럴을 파일 상단 상수로(매직넘버 규칙).
- 인라인 쿼리 키(`['drive', 'preview', id]`, S-24)는 `entities` 범위라 이 문서에서 고치지 않는다(보고만).

### 2-17. 컨텍스트 메뉴 (`features/storage/file-context-menu.tsx`, 묶음 D)

```tsx
<ContextMenu>
    <ContextMenuTrigger asChild className='select-none'>{children}</ContextMenuTrigger>
    <ContextMenuContent>
        <ContextMenuItem onClick={() => setRenameTarget(item)}><PencilSimpleIcon aria-hidden='true' />{t.rename}</ContextMenuItem>
        {item.kind === 'asset' && <ContextMenuItem onClick={handleDownload}><DownloadSimpleIcon aria-hidden='true' />{t.download}</ContextMenuItem>}
        {isImageAsset(item) && <ContextMenuItem onClick={handlePreview}><EyeIcon aria-hidden='true' />{t.preview}</ContextMenuItem>}
        <ContextMenuSeparator />
        <ContextMenuItem onClick={() => setDeleteTarget([item])} className='text-destructive focus:bg-destructive/10 focus:text-destructive'>
            <TrashIcon aria-hidden='true' />{t.delete}
        </ContextMenuItem>
    </ContextMenuContent>
</ContextMenu>
```

- 항목 `h-7`, svg `size-3.5` 강제(`PKG/context-menu.tsx` 33 ~ 41행, RULES 5절 메뉴 행 고정). 아이콘 `mr-2 size-4` 삭제. 삭제 항목은 포커스 때 `focus:text-foreground` 에 덮이지 않게 포커스 색을 따로 준다(CM 1-8).
- `select-none` 은 우클릭 · 길게 누르기 때 글자 선택을 막는다(패키지 `Trigger` 에는 없음, CM 1-8).
- 대상 4곳(카드 · 목록 행 · 트리 폴더 · 트리 파일)은 그대로다. 목록 행은 이제 `li` 가 트리거다(2-11).

### 2-18. 토스트 · 맨 위로 · 고정 요소의 겹침 정리

| 요소 | 위치 | `/storage` 에서 |
| --- | --- | --- |
| `Toaster` | 오른쪽 아래(패키지 기본) | 그대로. 전송 띠는 위쪽이라 겹치지 않는다(2-8) |
| `GoToTop` | 오른쪽 아래 `right-4 bottom-4` | 창이 스크롤되지 않아 숨는다(`inert`). 패널 안 "맨 위로" 는 두지 않는다(8-1 N-6) |
| `VirtualScroll mode='window'` | 헤더 아래 오른쪽 트랙 | 창이 스크롤되지 않아 `data-scrollable='false'` 로 숨는다(SP 5-4) |
| 모바일 트리 버튼 | (지움) 서브 바 첫 셀로 | 왼쪽 아래 고정 요소가 없어진다 |
| 업로드 · 삭제 패널 | (지움) 서브 바 아래 띠로 | 오른쪽 아래 고정 요소가 없어진다 |

---

## 3. 상태 분기

데이터를 불러오는 블록마다 `로딩 → 오류 → 빈 상태 → 결과` 순서로 분기한다(RULES 7절, LS 3절). 지금 storage 에는 조회 오류 화면이 하나도 없다(`isError` 사용 0건, `entities/drive/query.ts` 는 `useQuery` 결과를 그대로 돌려줌). 새 오류 상태는 공용 조각 `LoadErrorAlert`(10절, 패키지 `Alert variant='destructive'` `role='alert'` + 재시도 `Button outline sm`)로 그린다.

| 블록 | 데이터 | 로딩 | 오류 | 빈 상태 | 결과 |
| --- | --- | --- | --- | --- | --- |
| `/storage` 첫 진입 | 서버 prefetch(`storage-content.tsx`) | `StorageLoading`(아래) | 서버 예외 → `app/error.tsx`(5-4) | - | 워크벤치 |
| 트리 루트 | `useFolderList(userId)` + `useAssetList(root, limit 100)` | 행 모양 `Skeleton` 6행(`h-8` 행 안 `Skeleton size-3` + `size-4` + `h-3 w-20` / `w-14`, 들여쓰기 0 · 16 · 32px 반복) | (새) 트리 본문에 `LoadErrorAlert` `className='p-2'`, 재시도 = 두 쿼리 `refetch` | 폴더 · 파일 0개면 아무것도 없음(지금과 같음. 머리 홈 · 새 폴더 셀이 동작을 맡아 `Empty` 를 두지 않음) | 2-5 |
| 트리 하위 노드 | 노드마다 하위 폴더 · 파일 | 표시 없음(지금과 같음) | 표시 없음(지금과 같음, 펼쳐도 자식이 안 보임). 범위 밖으로 기록 | 자식 없음 | 자식 행 |
| 용량 | `useQuota` | 영역 없음 | 영역 없음(지금과 같음) | - | 2-5 |
| 내용(격자) | `useFolderList(current)` + `useAssetList(current, page, 20)` | 매트릭스 안 칸 8개: `Skeleton` `zoom.container` 크기 + `h-3 w-16` + `h-2.5 w-10`, 칸 클래스는 카드와 같음 | (새) `LoadErrorAlert` `className='p-3'`, 재시도 = 두 쿼리 `refetch`, 재시도 중 `isFetching` 동안 스피너 | `Empty title={t.emptyFolder} icon={<FolderOpenIcon className='size-6' aria-hidden='true' />} className='min-h-full'`, 동작 없음(업로드 셀이 바에 이미 있음, CM 3-4) | 2-10 |
| 내용(목록) | 같음 | 목록 표면 안 행 6개: 머리 줄 + `h-9` 행(`Skeleton size-4` 체크 칸, `size-4` 아이콘, `h-3 flex-1`, `h-3 w-16`) | 같음 | 같음 | 2-11 |
| 브레드크럼 | `useFolderDetail` | "홈" 만(지금과 같음) | "홈" 만(지금과 같음) | - | 2-7 |
| 상세 원본 이미지 | `useAssetDetail` | 썸네일 표시 | 썸네일 표시(지금과 같음) | - | 원본 |
| 미리보기 원본 | 인라인 `useQuery` | 머리 `Spinner` 셀 | 썸네일이 있으면 썸네일, 없으면 `t.loadError` 글자 | - | 원본 |
| 마이페이지 | `useAuth()` 세션 | `MyPageLoading`(5-2) | 없음(세션 오류는 better-auth 가 `null` 로 줌) | 세션 없음 → 빈 화면(지금과 같음, S-17) | 5-2 |

- `isContentError` 는 `contentFolders` 쿼리와 `contentAssets` 쿼리 중 하나라도 `isError` 이고 그 데이터가 없을 때다(이전 데이터가 있으면 결과를 유지). 정확한 조건은 묶음 B 가 구현 때 정한다.
- 빈 상태 문구가 필터가 켜져도 "이 폴더는 비어 있습니다" 인 것(F-086)은 그대로다.
- `StorageLoading`(묶음 B): 2-2 셸과 같은 골격. 트리 `aside`(머리 `h-sub-bar` + 행 6개 + 바닥 `h-9`), 서브 바(`Skeleton h-3 w-24` 브레드크럼 자리 + 줄 끝 `bar-icon` 크기 `Skeleton size-6` 5개를 `border-s` 셀로), 매트릭스 칸 12개. 셸 높이 클래스도 2-2 와 같다(지금 `h-[calc(100svh-2.25rem)]`). `SkeletonBlock` → `Skeleton`, `border-r` → `border-e`, `pr-2` → `pe-2`, `paddingLeft` → `paddingInlineStart`, 중첩 삼항 폭 클래스(42행)는 lookup 배열로.

---

## 4. 랜딩 (`/`)

### 4-1. 섹션 구성과 골격

```tsx
<div className='flex flex-1 flex-col'>
    <HeroSection />
    <FeatureSection />
    <CtaSection />
    <LandingFooter />
    <GoToTopRail />
</div>
```

| 섹션 | 골격 | 깊이 · 선 |
| --- | --- | --- |
| Hero | `section` `flex min-h-[calc(100svh-var(--sp-dim-header-height-mobile))] flex-col items-center justify-center gap-6 px-6 py-16 text-center md:min-h-[calc(100svh-var(--sp-dim-header-height))]` | `bg-background`, 선 없음 |
| 기능 | `section` > 머리(`flex flex-col gap-1 border-b border-border px-6 py-6`) + `ul` 격자 | 섹션 `border-t`, 칸 `bg-card` |
| CTA | `section` `flex flex-col gap-4 border-t border-border px-6 py-10 md:flex-row md:items-center md:justify-between` | `bg-background` |
| 푸터 | `footer` `flex h-sub-bar shrink-0 items-center border-t border-border bg-sidebar px-6 text-2xs text-muted-foreground` | `bg-sidebar` |
| 문서 끝 레일 | 패키지 `GoToTopRail`(`h-15 border-t bg-sidebar`, 문서가 200px 넘게 스크롤될 때만 그림, `PKG/go-to-top.tsx` 109 ~ 145행) | 세로 `flex` 열의 마지막 자식(PITFALLS Y-12) |

- Hero 높이: 지금 `100svh - 3.5rem`(헤더를 56px 로 가정, S-34)을 헤더 토큰으로 맞춘다. 첫 화면을 Hero 하나로 채우는 지금 의도는 유지한다.
- `GoToTopRail` 은 지금 없는 요소지만 이미 있는 "맨 위로" 버튼이 문서 끝 내용을 가리지 않게 하는 짝이다(LS 2절 "문서 끝 레일"). 마이페이지 · 로그인은 짧아 두지 않는다(두어도 스크롤 거리가 모자라면 아무것도 그리지 않음).

### 4-2. 구역 격자와 폭별 동작

- 기능 격자: 같은 종류 카드 6개 → 카드 목록 격자라 늘리지 않는다(RULES 6절). 칸 수가 6이고 열 수가 1 · 2 · 3 · 6 이라 어느 폭에서도 마지막 줄이 비지 않는다. 그래서 `gap-px bg-border` 를 쓴다(RULES 4절의 매트릭스 구조는 빈 칸이 생길 수 있을 때의 규칙).

```tsx
<ul className='grid grid-cols-1 gap-px bg-border sm:grid-cols-2 lg:grid-cols-3 3xl:grid-cols-6'>
    {FEATURES.map((feature) => (
        <li key={feature.titleKey} className='flex flex-col gap-2 bg-card p-5'>
            <feature.icon aria-hidden='true' weight='duotone' className='size-5 text-muted-foreground' />
            <h3 className='text-sm font-semibold'>{t[feature.titleKey]}</h3>
            <p className='text-xs leading-relaxed text-muted-foreground'>{t[feature.descKey]}</p>
        </li>
    ))}
</ul>
```

- 격자는 화면 폭 끝까지 붙는다(풀블리드). 위는 섹션 머리 `border-b`, 아래는 CTA `border-t` 가 경계를 소유해 격자에 바깥 테두리를 두지 않는다.
- `3xl`(1920px, `theme.css` 101행 `--breakpoint-3xl: 120rem`) 이상에서 6열. 2560 · 3840 에서 칸이 넓어지지만 행 높이는 내용 높이다.
- 지금 `Card` + `CardHeader` 구조는 헤더만 있는 카드에서 2px 이중선이 된다(CM 1-6). 칸을 `li` 로 직접 조립해 문제를 없앤다. `motion.div` 래퍼도 사라진다.
- 380px: Hero 버튼은 세로로 쌓고 전폭(`flex w-full flex-col gap-2 sm:w-auto sm:flex-row`, RULES 6절 모바일 상하). CTA 는 `md` 미만에서 세로, 버튼 `w-full md:w-auto`.
- 3840px: Hero 는 가운데 문구 묶음(`max-w-2xl`)이라 좌우가 빈다. 채울 내용이 없어 장식을 더하지 않는다(8-2 C-7).

### 4-3. 타이포 위계 (RULES 2절)

| 요소 | 지금 | 새 값 |
| --- | --- | --- |
| Hero 태그라인 | `text-sm font-medium text-muted-foreground` | `text-xs font-medium text-muted-foreground` |
| Hero 제목 | `text-4xl font-bold sm:text-6xl`, 2번째 줄 `text-primary` | `Typography variant='display'`(`h1`, `text-2xl ... font-semibold sm:text-3xl`, `PKG/typography.tsx` 9행) + `max-w-2xl`. 2번째 줄은 `text-muted-foreground`(명도로 위계, 색 강조를 쓰지 않음) |
| Hero 설명 | `text-lg text-muted-foreground` | `max-w-md text-sm leading-relaxed text-muted-foreground` |
| 기능 섹션 제목 | `text-2xl font-bold sm:text-3xl` | `Typography variant='h2'`(`text-base font-semibold`) |
| 기능 섹션 부제 | `mt-3 text-muted-foreground`(기본 크기) | `text-xs text-muted-foreground` |
| 기능 칸 제목 | `CardTitle text-base` | `h3 text-sm font-semibold` |
| 기능 칸 설명 | `CardDescription` | `text-xs leading-relaxed text-muted-foreground` |
| CTA 제목 | `text-2xl font-bold` | `Typography variant='h2'` |
| CTA 설명 | 기본 크기 muted | `text-xs text-muted-foreground` |
| 푸터 | `text-xs` | `text-2xs` |

- `font-bold` 7곳이 모두 사라진다(RULES 2절, CM 6-1). 제목 계층 `h1`(Hero) → `h2`(기능 · CTA) → `h3`(칸).
- 버튼: Hero `Button asChild size='lg'` + `Link`(지금과 같음), CTA 도 같다.

### 4-4. framer-motion 애니메이션: 지운다

- 판단: RULES 5절 마이크로 모션은 "포털 오버레이 · 슬라이드 패널 · 펼침 · 플로팅 인디케이터" 의 `120 ~ 180ms` 감속 애니메이션만 정의한다. 지금 랜딩은 600ms(`MOTION_DURATION = 0.6`) · 800ms 페이드업 + 120ms 간격 stagger 이고 대상이 본문 섹션이다. `initial` 이 투명이라 하이드레이션 전에는 Hero 가 보이지 않는다(F-041). `prefers-reduced-motion` 처리도 없다(F-048). 규칙 범위 밖의 긴 입장 애니메이션이라 지운다.
- 지우는 것(묶음 F): `features/landing/{hero-section,feature-section,cta-section}.tsx` 의 `motion.*` 요소와 `framer-motion` import(같은 태그의 일반 요소로), `shared/constant/motion.ts` 파일(`git grep` 으로 확인한 사용처는 `hero-section.tsx` · `cta-section.tsx` 두 파일뿐이다. `feature-section.tsx` 는 `framer-motion` 만 import 하고 이 상수는 쓰지 않는다).
- P9(메인 세션): `package.json` 의 `framer-motion` 제거(`bun remove framer-motion`). 지금 import 하는 곳이 `features/landing/*` 세 파일뿐이다(SP 1-4 표, CM 7절 "랜딩 3개 파일").
- 결과로 Hero 가 서버 HTML 부터 보인다.

### 4-5. 로그인 여부에 따른 CTA

- 지금은 로그인 여부와 무관하게 같은 CTA 다("시작하기" → `/storage`, "회원가입" → `/login`, CTA "무료로 시작하기" → `/login`, F-042 · F-043 · F-046). 로그인 사용자에게 "회원가입" 을 보이는 것은 어색하지만(S-18) 분기를 더하면 새 동작이 된다(D-6). 이 문서는 바꾸지 않는다. 결정 대기(8-4 Q-3).

---

## 5. 로그인 · 마이페이지 · 404 · 오류 · 로딩

### 5-1. 로그인 (`app/(auth)/layout.tsx`, `features/auth/*`, 묶음 G)

```tsx
<div className='grid min-h-dvh grid-cols-1 bg-background text-foreground lg:grid-cols-2'>
    <AuthSidebar />
    <main className='grid place-items-center p-4'>{children}</main>
</div>
```

`AuthSidebar`:

```tsx
<aside className='hidden flex-col justify-between border-e border-border bg-sidebar p-8 lg:flex'>
    <span className='inline-flex items-center gap-2 text-xs font-semibold tracking-tight'>
        <span aria-hidden='true' className='inline-flex size-5 items-center justify-center bg-foreground font-mono text-2xs font-semibold text-background'>B</span>
        Storage
    </span>
    <p className='max-w-sm text-sm leading-relaxed text-muted-foreground'>{t.authLayoutDescription}</p>
</aside>
```

`LoginForm`:

```tsx
<section aria-labelledby={headingId} className='w-full max-w-sm border border-border bg-card'>
    <div className='flex h-10 items-center border-b border-border px-4'>
        <h1 id={headingId} className='text-sm font-semibold'>{t.login}</h1>
    </div>
    <div className='flex flex-col gap-3 p-4'>
        <p className='text-xs text-muted-foreground'>{t.loginSubtitle}</p>
        <Button variant='outline' size='lg' className='w-full' onClick={handleGithub}><GithubLogoIcon aria-hidden='true' />GitHub</Button>
        <Button variant='outline' size='lg' className='w-full' onClick={handleGoogle}><GoogleLogoIcon aria-hidden='true' />Google</Button>
    </div>
</section>
```

- 근거: `MAIL/app/[locale]/login/page.tsx`(가운데 카드: 머리 `h-10 border-b` + 본문 `p-4`), RULES 1 · 4절(반경 0, 그림자 없음, 풀블리드 구분선).
- 왼쪽 소개 패널: 지금 `lg` 이상만 보이고 `bg-muted` 가운데 정렬 + `B` 글리프 `text-2xl font-bold` + `h2 text-xl`. 새 값은 `bg-sidebar`(가장 깊은 크롬), 브랜드를 헤더 브랜드와 같은 모양으로, 소개 문구 `text-sm`. `h2` 를 두지 않는다(로그인 화면의 첫 제목이 폼의 `h1` 이 되게). 글리프 `font-bold` 제거(RULES 2절).
- `(auth)` 레이아웃이 `main` 을 소유한다(헤더가 없어 `(main)` 과 겹치지 않음).
- 폭: 1024px 이상 두 칸(각 50%). 3840px 에서도 두 칸이 반씩 채운다. 1024px 미만은 카드 하나(8-2 C-7).
- 아이콘 `size-5` 클래스는 지운다(버튼 기본 14px, CM 1-5). 브랜드명 `GitHub` · `Google` 은 문구 키로 옮기지 않는다(고유명사, feature-inventory 3.2).
- 로그인 화면의 로케일 · 테마 전환 수단 없음(F-054, S-35)은 그대로다(D-6, 8-4 Q-8).

### 5-2. 마이페이지 (`widgets/mypage/mypage-layout.tsx`, `features/mypage/*`, 묶음 G)

```tsx
<div className='flex flex-1 flex-col bg-background'>
    <div className='flex h-sub-bar shrink-0 items-center border-b border-border px-4'>
        <h1 className='truncate text-sm leading-normal font-semibold'>{t.myPage}</h1>
    </div>
    <div className='grid flex-1 grid-cols-1 gap-px bg-border lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]'>
        <section aria-labelledby={nameId} className='flex flex-col items-center justify-center gap-3 bg-card p-8 text-center'>
            <Avatar className='size-16'>
                <AvatarImage src={user.image ?? undefined} alt='' />
                <AvatarFallback className='text-sm'>{fallbackInitial}</AvatarFallback>
            </Avatar>
            <div className='flex max-w-full min-w-0 flex-col gap-1'>
                <h2 id={nameId} className='truncate text-sm leading-normal font-semibold'>{user.name}</h2>
                <p className='truncate text-xs leading-normal text-muted-foreground'>{user.email}</p>
            </div>
        </section>
        <section aria-labelledby={editId} className='flex flex-col justify-between bg-card'>
            <div className='flex flex-col'>
                <div className='flex flex-col gap-1 border-b border-border px-4 py-3'>
                    <h2 id={editId} className='text-sm font-semibold'>{t.profileEdit}</h2>
                    <p className='text-xs text-muted-foreground'>{t.profileEditDesc}</p>
                </div>
                <div className='grid grid-cols-1 gap-4 p-4 md:grid-cols-2'>
                    <Field><FieldLabel htmlFor='profile-name'>{t.name}</FieldLabel><Input id='profile-name' value={name} onChange={...} /></Field>
                    <Field><FieldLabel htmlFor='profile-email'>{t.email}</FieldLabel><Input id='profile-email' type='email' value={user.email} disabled /></Field>
                </div>
            </div>
            <div className='flex justify-end border-t border-border bg-muted/35 p-3'>
                <Button onClick={handleSave} disabled={!isDirty || isPending}>
                    {isPending && <Spinner label={t.loading} className='size-3.5 text-current' />}
                    {t.save}
                </Button>
            </div>
        </section>
    </div>
</div>
```

- 근거: DM 1절 "설정 · 프로필 폼 = 단일 `max-w-xl` 방치 금지, 다단 구역 격자 `gap-px bg-border flex-1`", RULES 6절 구역 격자는 `flex-1` 수직 채움 + 구역 아래 묶음은 `justify-between`, `SC/widgets/workspace-settings/workspace-settings.tsx` 15행.
- 지금 구조(`max-w-lg` 가운데 열 + `Separator` + `Card`)는 1920px 이상에서 화면 대부분이 빈다(RULES 6절). 두 구역 격자로 바꾸고, 편집 필드를 `md` 이상 2열로 둬 넓은 화면을 채운다. 구역이 2개뿐이라 3열을 만들지 않는다(D-7).
- 제목 계층: 페이지 `h1 t.myPage`(지금은 사용자 이름이 `h1`) → 구역 `h2`. 쇼케이스의 번호 표식(`01` 등)과 요약 지표 띠는 쓰지 않는다(8-1).
- 바닥 줄(`border-t bg-muted/35 p-3`)은 패키지 `CardFooter` · `DialogFooter` 와 같은 값이다. `Card` 컴포넌트는 쓰지 않는다(구역이 격자 칸이라 바깥 테두리가 이중선이 됨).
- 아바타: 원형 → 사각(패키지), `text-2xl` → `text-sm`(CM 1-2, 화면 확인).
- 380px: 두 구역이 세로로 쌓이고 필드도 1열. 제목 바는 문서 흐름(모바일 static, RULES 5절).
- 세션 로딩: `MyPageLayout` 이 `useAuth()` 의 `isLoading` 동안 `MyPageLoading` 을 그리고, `user` 가 있으면 `<ProfileCard key={user.id} />` 를 그린다. 지금 `ProfileCard` 의 `name` 상태가 첫 렌더의 빈 사용자로 고정되는 S-16 이 이 순서로 사라진다(세션이 온 뒤 마운트). 결정 대기(8-4 Q-12). 고르지 않으면 지금처럼 `ProfileCard` 만 그린다.
- `MyPageLoading`(묶음 G): 위 골격과 같은 칸에 `Skeleton`(제목 `h-3.5 w-20`, 아바타 `size-16`, 이름 `h-3.5 w-24`, 메일 `h-3 w-36`, 필드 라벨 `h-3 w-12` + 입력 `h-8 w-full` 2개, 저장 `h-8 w-14`). `rounded-full` · `ml-auto` · `space-y-6` 제거.

### 5-3. 404 (`app/not-found.tsx` + 새 `features/system/not-found-panel.tsx`, 묶음 G)

```tsx
<main className='grid min-h-dvh place-items-center bg-background p-4 text-foreground'>
    <section aria-labelledby={headingId} className='w-full max-w-sm border border-border bg-card'>
        <div className='flex h-10 items-center gap-2 border-b border-border px-4'>
            <span className='font-mono text-2xs tabular-nums text-muted-foreground'>404</span>
            <h1 id={headingId} className='truncate text-sm font-semibold'>{t.notFoundTitle}</h1>
        </div>
        <div className='flex justify-end p-4'>
            <Button asChild variant='outline' size='sm'><Link href='/'>{t.goHome}</Link></Button>
        </div>
    </section>
</main>
```

- `app/not-found.tsx` 는 서버 컴포넌트로 두고 문구를 쓰는 판을 클라이언트 조각으로 나눈다(`useT` 가 클라이언트 훅, AD 3절 리프 분리). 루트 `not-found` 는 루트 레이아웃 안에서 그려져 `I18nProvider` 의 자손이다(Next App Router 동작, 화면 확인은 미확인).
- 빈 상태 하나가 화면 전체라 `Empty` 를 쓰지 않고 `h1` 을 직접 둔다(PITFALLS A-12). `text-6xl font-bold` "404" → 보조 표식 `font-mono text-2xs`(RULES 2절). 한국어 고정 문구 2개를 키로 옮긴다.

### 5-4. 오류 (`app/error.tsx`, 묶음 G)

```tsx
<main className='grid min-h-dvh place-items-center bg-background p-4 text-foreground'>
    <section aria-labelledby={headingId} className='w-full max-w-sm border border-border bg-card'>
        <div className='flex h-10 items-center border-b border-border px-4'>
            <h1 id={headingId} className='truncate text-sm font-semibold'>{t.errorPageTitle}</h1>
        </div>
        <div className='flex flex-col gap-3 p-4'>
            <Alert variant='destructive'>
                <AlertDescription className='wrap-anywhere'>{error.message || t.errorUnknown}</AlertDescription>
            </Alert>
            <Button variant='outline' size='sm' className='self-end' onClick={reset}>{t.retry}</Button>
        </div>
    </section>
</main>
```

- LS 3절 오류 = `Alert destructive` + 재시도. `AlertTitle` 은 `h5` 라 화면 제목은 `Alert` 밖 `h1`(CM 3-22).
- `error.tsx` 는 이미 `'use client'` 다. 루트 `error.tsx` 는 루트 레이아웃의 자식(`LocaleResolver` → `I18nProvider` 안)을 감싸므로 `useT()` 를 쓸 수 있다(Next App Router 의 `error.js` 는 같은 세그먼트 `layout` 안쪽에 놓임, 화면 확인 미확인). 루트 레이아웃 자체의 오류는 `global-error` 범위라 이 화면이 아니다.
- `error.message || t.errorUnknown` 의 `||` 는 빈 문자열을 대체하려는 의도라 그대로 둔다(PITFALLS N-01 예외).
- 메시지가 길 수 있어 `wrap-anywhere`(좁은 범위, PITFALLS P-03).
- 헤더가 없는 것은 지금과 같다(`(main)` 레이아웃 밖에서 그려질 수 있어 `AuthProvider` 가 보장되지 않음).

### 5-5. 로딩 화면

| 화면 | 컴포넌트 | 골격 |
| --- | --- | --- |
| `/storage` | `StorageLoading`(Suspense 폴백) | 3절 |
| `/mypage` | `MyPageLoading`(Suspense 폴백 + 세션 로딩) | 5-2 |
| 그 밖 | 없음(지금과 같음) | - |

---

## 6. 테마

### 6-1. 순환 버튼 (`features/header/theme-cycle-button.tsx`, 새 파일, 묶음 A)

| 항목 | 값 |
| --- | --- |
| 위치 | 주 헤더 줄 끝 클러스터의 첫 셀(로케일 · 사용자 메뉴 앞), `border-s` |
| 컴포넌트 | `Button variant='ghost' size='bar-icon'` + `Tooltip`(`TooltipContent` = 접근 이름과 같은 문구) |
| 순환 | `light → dark → system → light`(`THEME_CYCLE = ['light', 'dark', 'system'] as const`) |
| 아이콘 | 현재 설정(`theme`) 기준. `light` = `SunIcon`, `dark` = `MoonIcon`, `system` = `MonitorIcon`(phosphor, 0-1 확인) |
| 접근 이름 | `t.themeCycleLabel(t[현재], t[다음])` 예: ko "테마: 라이트 (누르면 다크)" |
| 동작 | `onClick={() => setTheme(next)}`(`next-themes` `useTheme`) |

- 근거: RULES 5절 "Dark/Light 는 보편 아이콘 + 단일 아이콘 클릭 상태 순환", DM 4절 "아이콘 클릭 순환 버튼(`size='bar-icon'`)", `SC/features/theme-switcher/theme-switcher.client.tsx`(쇼케이스는 2단 순환, `bar-icon border-s`), `MAIL/features/header/theme-cycle-button.tsx`(3단 순환, 같은 구조). D-3 이 시스템을 포함한 3단을 정했다.
- 알 수 없는 값은 `system` 으로 본다(`THEME_CYCLE.find(...) ?? 'system'`).

### 6-2. 하이드레이션 주의점

- `next-themes` 의 `theme` 은 서버 · 하이드레이션 전에 `undefined` 다. 서버 HTML 과 첫 클라이언트 렌더를 같게 하려고 마운트 판정(`useSyncExternalStore(() => () => {}, () => true, () => false)`)이 `false` 인 동안 같은 크기의 비활성 셀을 그린다: `Button variant='ghost' size='bar-icon' disabled aria-label={t.theme}` 안 `span.size-3.5`(아이콘 자리). 마운트 뒤 실제 아이콘으로 바뀐다(`MAIL/` 과 같은 방식). 이 자리 맡김 셀의 이름 키 `theme` 을 9절에 둔다.
- `<html>` 의 `class` · `data-theme` 은 서버가 넣지 않는다(SP 3-1). 첫 페인트 전에 `ThemeProvider` 의 인라인 스크립트가 넣는다(`<Suspense>` 바깥 배치, SP 3-3). `suppressHydrationWarning` 유지.
- 토큰 기본값이 다크라 스크립트가 늦으면 라이트 사용자에게 다크가 잠깐 보일 수 있다(SP 9-10 미확인 항목).
- 로그인 · 404 · 오류 화면에는 헤더가 없어 테마 버튼이 없다. 저장된 값 또는 시스템 설정을 따른다.

---

## 7. 기능 보존 표

`feature-inventory.md` 1절의 모든 ID. "그대로" 는 위치 · 동작이 바뀌지 않음을 뜻한다. 절 번호는 이 문서의 절이다.

### 7-1. 라우팅 · 인증 · 전역

| ID | 기능 | 새 위치 | 비고 |
| --- | --- | --- | --- |
| F-001 | `/` 랜딩 | 4절 | 내용 같음, 모양 변경 |
| F-002 | `/login` | 5-1 | 리다이렉트 없음 그대로 |
| F-003 | `/register` → `/login` | 그대로 | 파일 변경 없음 |
| F-004 | `/storage` 인증 가드 · prefetch | 그대로(`storage-content.tsx`) | 변경 없음 |
| F-005 | `/storage` 로딩 폴백 | 3절 `StorageLoading` | 새 골격 |
| F-006 | `/mypage` 가드 없음 | 5-2 | 세션 없으면 빈 화면 그대로 |
| F-007 | 클라이언트 세션 | 그대로 | `isLoading` 을 헤더 · 마이페이지가 처음 씀(1-2, 5-2) |
| F-008 | 로그아웃 | 1-5 사용자 메뉴 마지막 항목 | |
| F-009 | 인증 만료 처리 | 그대로(`entities`) | |
| F-010 | robots · sitemap | 그대로 | |
| F-011 | 메타데이터 | 그대로(SP 5-3) | |
| F-012 | 서버 데이터 조회 경로 | 그대로 | |
| F-013 | 로케일 결정(proxy) | 그대로 | `proxy.ts` 는 SP 4절의 matcher `fonts` 예외 제거만 |
| F-014 | 보안 헤더 | 그대로 | CSP 변경 없음(SP 6절) |
| F-015 | 서버 로케일 | 그대로 | |
| F-016 | 클라이언트 로케일 | 그대로 | 로케일 메뉴가 `RadioGroup` 으로(1-5) |
| F-017 | 쿼리 클라이언트 | 그대로 | |
| F-018 | 스크롤 표시기 | 패키지 `VirtualScroll mode='window'`(SP 5-2) | 표시 조건 · 모양 변경(SP 5-4). `/storage` 는 패널마다 `container` 모드(2-1) |
| F-019 | 맨 위로 | 패키지 `GoToTop`(SP 5-2) | 표시 조건 `> 200px`. `/storage` 에서는 나오지 않음(8-1 N-6) |
| F-020 | 부드러운 스크롤 | `reset` + `data-scroll-behavior`(SP 2-4) | 줄임 동작 설정 존중 |
| F-021 | 글꼴 | Sharpening 글꼴 목록(D-2) | 의도된 변경 |
| F-022 | 테마 | 6절 | 라이트 고정 → 시스템 기본 + 순환 버튼(D-3) |
| F-023 | 토스트 | 패키지 `Toaster`(SP 5-2) | 처음으로 보임(합의 문서의 동작 변경) |
| F-024 | `Suspense` 루트 | 그대로(SP 5-3) | |
| F-025 | 루트 오류 화면 | 5-4 | 문구 i18n |
| F-026 | 404 | 5-3 | 문구 i18n |

### 7-2. 헤더

| ID | 기능 | 새 위치 | 비고 |
| --- | --- | --- | --- |
| F-030 | 헤더 껍데기 | 1-2 | 40/44px, `z-30`, `bg-sidebar` |
| F-031 | 로고 링크 | 1-3 셀 1 | |
| F-032 | 오른쪽 영역 분기 | 1-2 | 세션 확인 중 자리 맡김(Q-10) |
| F-033 | 로케일 메뉴(비로그인) | 1-3 셀 3a, 1-5 | `aria-label` 추가 |
| F-034 | 사용자 메뉴 열기 | 1-3 셀 3b | 트리거가 `bar-icon`, 포커스 표시 생김 |
| F-035 | 메뉴 머리(아바타 · 이름 · 메일) | 1-5 | `Label` 대신 `div` |
| F-036 | 마이페이지 이동 | 1-5 | |
| F-037 | 나의 스토리지 이동 | 1-5 | |
| F-038 | 로케일 하위 메뉴 | 1-5 `RadioGroup` 펼침 | 하위 메뉴 → 같은 메뉴 안 그룹(CM 2-1 A) |
| F-039 | 로그아웃 항목 | 1-5 | |

### 7-3. 랜딩

| ID | 기능 | 새 위치 | 비고 |
| --- | --- | --- | --- |
| F-040 | Hero 문구 | 4-1 · 4-3 | 높이 기준 헤더 토큰 |
| F-041 | Hero 입장 애니메이션 | 없앰 | 4-4. RULES 5절 범위 밖 긴 모션, 하이드레이션 전 투명 문제 |
| F-042 | "시작하기" | 4-1 Hero | |
| F-043 | "회원가입" | 4-1 Hero | 링크 그대로(Q-3) |
| F-044 | 기능 섹션 페이드 | 없앰(제목 · 부제는 4-1) | 4-4 |
| F-045 | 기능 카드 6개 | 4-2 격자 | 칸별 페이드 없앰. 1 → 2 → 3 열에 `3xl` 6열 추가 |
| F-046 | CTA 섹션 | 4-1 | 페이드 없앰 |
| F-047 | 푸터 | 4-1 | |
| F-048 | 모션 감소 설정 | 해당 없음 | 모션을 지워 남은 모션(오버레이 등)은 패키지가 처리 |

### 7-4. 로그인

| ID | 기능 | 새 위치 | 비고 |
| --- | --- | --- | --- |
| F-050 | 왼쪽 소개 패널 | 5-1 `AuthSidebar` | `lg` 이상 그대로 |
| F-051 | 폼 문구 | 5-1 카드 머리 · 본문 | |
| F-052 | GitHub 로그인 | 5-1 | |
| F-053 | Google 로그인 | 5-1 | |
| F-054 | 로케일 전환 수단 없음 | 그대로 | Q-8 |

### 7-5. 스토리지 — 트리 · 브레드크럼 · 툴바

| ID | 기능 | 새 위치 | 비고 |
| --- | --- | --- | --- |
| F-060 | 트리 표시 | 2-5 본문 | 스크롤 주체 `VirtualScroll` |
| F-061 | 노드 펼침/접힘 | 2-5 폴더 행 | `aria-expanded` 추가 |
| F-062 | 폴더 열기(더블클릭) | 2-5 | 그대로 |
| F-063 | 하위 항목 지연 조회 | 그대로 | S-13 범위 밖 |
| F-064 | 현재 폴더 강조 | 2-5 `bg-sidebar-accent` + `aria-current` | |
| F-065 | 트리 파일 선택 | 2-5 파일 행 | |
| F-066 | 트리 컨텍스트 메뉴 | 2-17 | |
| F-067 | 드롭 대상 | 2-5 · 2-12 | 표시 모양 변경 |
| F-068 | 루트로 돌아가기 | 2-5 트리 머리 홈 셀 | 늘 보이고 루트에서 활성(Q-4) |
| F-069 | 새 폴더 버튼 | 2-5 트리 머리 줄 끝 셀 | 바닥 → 머리 |
| F-070 | 용량 막대 | 2-5 용량 영역 | 패키지 `Progress`, 경고 색 토큰 |
| F-071 | 모바일 트리 시트 | 2-6 | 여는 버튼이 서브 바 첫 셀로 |
| F-072 | 경로 표시 | 2-7 브레드크럼 | 한 줄 + 가로 스크롤 |
| F-073 | 상위 경로 이동 | 2-7 | `button` 이라 키보드로 가능 |
| F-074 | 선택 액션 바 | 2-7 셀 3 ~ 7 | 좁은 내용 열에서 보기 셀을 대신 |
| F-075 | 선택 해제 | 2-7 셀 4, `Escape` | |
| F-076 | 일괄 다운로드 | 2-7 셀 5 | |
| F-077 | 선택 이름 변경 | 2-7 셀 6 | |
| F-078 | 선택 삭제 | 2-7 셀 7 | |
| F-079 | 보기 전환 | 2-7 셀 8 `ToggleGroup` | |
| F-080 | 확대/축소 | 2-7 셀 9 · 10 | |
| F-081 | 정렬 | 2-7 셀 11 `RadioGroup` 두 개 | 선택 표시가 사각 표식 |
| F-082 | MIME 필터 | 2-7 셀 12 `RadioGroup` | 켜짐 표시 = 채운 아이콘 + 이름 |
| F-083 | 업로드 버튼 | 2-7 셀 13 | 넓은 내용 열에서 글자 표시 |

### 7-6. 스토리지 — 내용 · 선택 · 메뉴 · 대화상자

| ID | 기능 | 새 위치 | 비고 |
| --- | --- | --- | --- |
| F-084 | 항목 구성(폴더 + 쪽 파일) | 그대로(위젯) | S-10 범위 밖 |
| F-085 | 로딩 스켈레톤 | 3절 | 결과와 같은 모양 |
| F-086 | 빈 상태 | 3절 `Empty` | 아이콘 추가 |
| F-087 | 페이지네이션 | 2-13 내용 열 바닥 바 | 격자 · 목록 중복 제거. Q-5 |
| F-088 | 업로드 중 파일 표시 | 2-10 · 2-11 | 문구 i18n |
| F-089 | 카드 표시 | 2-10 | |
| F-090 | 단일 선택 | 2-10 | |
| F-091 | 더블클릭 열기 | 2-10 | |
| F-092 | 모바일 탭 | 2-10 | 기준 767px(0-3) |
| F-093 | 드래그 시작 | 2-10 · 2-12 | |
| F-094 | 카드 컨텍스트 메뉴 | 2-17 | |
| F-095 | 목록 머리 | 2-11 | 패널 안 `sticky` |
| F-096 | 행 표시 | 2-11 | |
| F-097 | 체크박스 선택 | 2-11 | 접근 이름 추가 |
| F-098 | 행 클릭 | 2-11 이름 `button` | 키보드로 가능 |
| F-099 | 행 더블클릭 | 2-11 | |
| F-100 | 모바일 탭(목록) | 2-11 | |
| F-101 | 목록 컨텍스트 메뉴 | 2-17(트리거 `li`) | |
| F-102 | 전체 선택 단축키 | 그대로(위젯) | |
| F-103 | 삭제 단축키 | 그대로 | |
| F-104 | 이름 변경 단축키 | 그대로 | |
| F-105 | 선택 해제 단축키 | 그대로 | |
| F-106 | 단축키 제외 조건 | 그대로 | |
| F-107 | 미리보기 `Escape` 닫기 | 2-16 `Dialog` 기본 | 창 `keydown` 효과 삭제 |
| F-108 | 메뉴: 이름 변경 | 2-17 | |
| F-109 | 메뉴: 다운로드 | 2-17 | |
| F-110 | 메뉴: 미리보기 | 2-17 | |
| F-111 | 메뉴: 삭제 | 2-17 | 포커스 색 유지 |
| F-112 | 폴더 생성 | 2-15 | |
| F-113 | 이름 변경 | 2-15 | |
| F-114 | 삭제 확인 | 2-15 패키지 `AlertDialog` | 실행 버튼 destructive |
| F-115 | 삭제 실행 | 그대로(위젯) | |
| F-116 | 삭제 진행 표시 | 2-8 전송 띠 | 위치 변경. 실패 표시 Q-6 |

### 7-7. 스토리지 — 상세 · 업로드 · 다운로드 · 미리보기 · 이동

| ID | 기능 | 새 위치 | 비고 |
| --- | --- | --- | --- |
| F-117 | 상세 머리 · 닫기 | 2-14 머리 | 닫기 버튼 하나 |
| F-118 | 미리보기 영역 | 2-14 본문 | `object-contain` |
| F-119 | 이름 | 2-14 | |
| F-120 | 종류 | 2-14 | |
| F-121 | 크기 | 2-14 | `font-mono` |
| F-122 | MIME | 2-14 | |
| F-123 | 공개 전환 | 2-14 `Switch` + 상태 글자 | Q-9 |
| F-124 | 생성 · 수정일 | 2-14 | |
| F-125 | ID | 2-14 | |
| F-126 | 상세에 동작 없음 | 그대로 | |
| F-127 | 파일 선택 업로드 | 2-7 셀 13 + 숨김 입력(2-2) | |
| F-128 | 드롭존 업로드 | 2-9 | 덮개 모양 변경 |
| F-129 | 업로드 전 검증 | 그대로(위젯) | 토스트가 처음 보임 |
| F-130 | 업로드 큐 · 동시성 | 그대로 | |
| F-131 | 업로드 절차 | 그대로(`entities`) | |
| F-132 | 업로드 성공 | 그대로 + 2-8 표시 | Q-2 |
| F-133 | 업로드 실패 | 그대로 + 2-8 표시 | |
| F-134 | 업로드 진행 패널 | 2-8 전송 띠 | 오른쪽 아래 → 서브 바 아래 |
| F-135 | 삭제 · 업로드 공존 | 2-8 | 두 블록을 `border-t` 로 나눔 |
| F-136 | 다운로드 | 그대로(`entities`), 진입점 2-7 · 2-17 | |
| F-137 | 미리보기 열기 | 2-16 | |
| F-138 | 미리보기 닫기 | 2-16 | 배경 · 닫기 셀 · `Escape` |
| F-139 | 이전/다음 · 확대 없음 | 그대로 | |
| F-140 | 드래그 이동 | 2-12 | |
| F-141 | 이동 범위 한계 | 그대로 | S-15 범위 밖 |

### 7-8. 마이페이지 · 공통 UI

| ID | 기능 | 새 위치 | 비고 |
| --- | --- | --- | --- |
| F-150 | 프로필 요약 | 5-2 첫 구역 | 이름이 `h1` → `h2` |
| F-151 | 프로필 수정 카드 | 5-2 둘째 구역 | |
| F-152 | 이름 저장 | 5-2 바닥 줄 | `Spinner` |
| F-153 | 사진 · 비밀번호 · 계정 삭제 없음 | 그대로 | |
| F-154 | 로딩 스켈레톤 | 5-2 `MyPageLoading` | |
| F-160 | Tooltip | 루트 `TooltipProvider` 200ms(SP 5-2) | 위젯 안 provider 삭제 |
| F-161 | Dialog · AlertDialog · Sheet 닫기 문구 | `CloseBarButton` + `t.close`(10절) | 영어 "Close" 고정 해소. `AlertDialog` 는 닫기 버튼이 없다 |
| F-162 | Breadcrumb 링크 | 2-7 `button` | |
| F-163 | ScrollArea | 쓰지 않음 → `VirtualScroll container`(2-1) | `@radix-ui/react-scroll-area` 제거(P9) |
| F-164 | 쓰이지 않는 UI | P9 에서 `shared/ui` 원본 삭제 | |

없어지는 것: F-041 · F-044 의 입장 애니메이션(4-4, 이유: RULES 5절 범위 밖 긴 모션 + 하이드레이션 전 투명). 기능(조작)으로 없어지는 것은 없다.

---

## 8. 쓰지 않는 요소 · 충돌 · 의심점

### 8-1. 쓰지 않기로 한 Sharpening 요소

| ID | 요소 | 이유 |
| --- | --- | --- |
| N-1 | 패키지 `Sidebar` · `SidebarNavItem` | 2-4 표 |
| N-2 | `Table` | 2-11(행 전체 `button` 구조) |
| N-3 | `Pagination` · `Paginator` | 고정 한국어 문구, 링크 전제(CM 3-5) |
| N-4 | `ImageLightbox` · `MediaImage` | 고정 한국어 문구, 한 장 보기. 미리보기는 `next/image`(frontend 9절 기본)로 조립(2-16) |
| N-5 | `Card`(storage 화면 · 랜딩 · 마이페이지) | 카드는 `button` 이어야 하고(2-10), 랜딩 · 마이페이지는 격자 칸이라 바깥 테두리가 이중선이 됨 |
| N-6 | `/storage` 내용 패널 안 `GoToTop targetRef` | 지금 `/storage` 의 "맨 위로" 는 셸이 넘쳐 창이 스크롤되던 결함(S-12)의 부산물이다. 패널 스크롤에 버튼을 따로 두면 새 요소가 된다(D-7). 두지 않는다(CM 3-17 결정 항목) |
| N-7 | `Badge`(공개 · 업로드 실패 표시) | 카드 · 행에 공개 표시는 지금 없다. 넣으면 새 표시(D-6, CM 3-13). 업로드 실패는 글자로 이미 보인다 |
| N-8 | `ScrollArea` | 2-1(`display: table` 래퍼와 `truncate`) |
| N-9 | 쇼케이스 블루프린트 칸: KPI 격자, 실시간 쿼터 레일, 구역 번호(`01` · `02`), 요약 지표 띠, 인스펙터 `Accordion` · `Tabs`, `Marker`, `ScrollbarToc` · 레일, `Menubar` | storage 에 채울 내용이 없다(D-7). 용량은 이미 트리 바닥에 있어 별도 레일을 만들지 않는다 |
| N-10 | `ResizableSplit` | 지금 패널 크기 조절이 없다(새 기능) |
| N-11 | 팔레트 · 반경 선택 UI | D-3 |
| N-12 | `Drawer` | 상세 · 트리는 `Sheet` 로 충분(DM 4절 "보조 상세 패널 / 모바일 내비게이션 = Sheet") |

### 8-2. 규칙과의 충돌과 절충

| ID | 규칙 | storage 의 필요 | 절충 |
| --- | --- | --- | --- |
| C-1 | 모바일은 문서 스크롤 + 주 헤더 하나만 sticky, 서브 바 static(RULES 5절, LS 2절) | 트리 · 내용 · 상세가 각자 스크롤하는 워크벤치(D-4), 서브 바와 페이지 이동 바가 내용 위아래에 붙어 있어야 함 | 모바일도 고정 셸. 서브 바는 sticky 가 아니라 레이아웃상 스크롤 영역 밖에 놓인다. 모바일 고정 크롬 = 헤더 40 + 서브 바 40 = 80px(데스크톱 상한 84px 이하). 페이지 이동 바 40px 은 2쪽 이상일 때만 |
| C-2 | 워크벤치 높이 구속은 `lg:` 부터(RULES 5절 예시) | C-1 | `h-[calc(100dvh-...)]` 을 모든 폭에 준다(모바일 40px · `md` 이상 44px 두 값) |
| C-3 | 패키지 컴포넌트 우선 | 2-4 · 2-11 · 2-13 · 2-16 | 로컬 조립, 클래스 값은 패키지 소스에서 가져옴 |
| C-4 | `app/` · `widgets/` 는 Server Component, 리프만 `*.client.tsx`(RULES 7절, AD 3절) | storage 는 i18n 이 클라이언트 컨텍스트라 문구를 쓰는 위젯 · 화면 조각이 클라이언트다(`widgets/header/app-header.tsx`, `widgets/storage/storage-layout.tsx`, `widgets/mypage/mypage-layout.tsx` 모두 `'use client'`) | RSC 경계와 `*.client.tsx` 이름 관례를 바꾸지 않는다(`MAIL/` C-4 와 같음). 새 파일만 필요할 때 리프로 나눈다(5-3) |
| C-5 | 접근 이름 i18n | 패키지 고정 문구: sonner 닫기 `'Close toast'`, `Spinner` 기본 `'불러오는 중'`(항상 `label` 을 넘겨 해소), `Pagination`(미사용) | sonner 닫기 이름은 ko · jp 에서 영어로 남는다(CM 4-2). 패키지를 고치지 않는다(D-7) |
| C-6 | 아이콘 체계 | 앱 phosphor, 패키지 내부 lucide(체크박스 · 메뉴 표식 · 스피너 · `GoToTop` · 브레드크럼 기본 구분 아이콘) | D-5. 선 굵기 차이는 화면 확인 항목(CM 5-3) |
| C-7 | 380 ~ 3840px 빈 사분면 금지(RULES 6절) | 랜딩 Hero(가운데 문구), 로그인 1024px 미만 · 404 · 오류(가운데 카드 하나) | 채울 내용이 없어 장식을 더하지 않는다(`MAIL/` C-7 과 같음). 랜딩 기능 격자 · CTA 와 로그인 1024px 이상 두 칸은 폭을 채운다 |
| C-8 | 고정 높이 바 한 줄 유지(RULES 6절) | 브레드크럼 깊이 제한 없음, 서브 바 셀 최대 13개 | 브레드크럼 가로 스크롤 + 크럼 말줄임, 내용 열 폭에 따라 선택 셀이 보기 셀을 대신(2-7) |
| C-9 | 그림자 허용 목록(RULES 4절) | 격자 카드 선택 · 트리 드롭 대상 표시에 `ring-1 ring-inset`(Tailwind 링은 `box-shadow` 로 그림) | 떠 보이게 하는 그림자가 아니라 칸 안쪽 1px 선이다. 바 셀 포커스(`ring-1 ring-inset`)와 같은 기법. 허용되지 않는다고 판단되면 선택 표시를 `bg-muted` + 이름 `font-medium` 으로 바꾼다(화면 확인 후 결정) |
| C-10 | 데이터 블록마다 오류 상태 + 재시도(RULES 7절) | 트리 하위 노드 · 용량 · 브레드크럼 · 상세 원본은 지금 오류 표시가 없다 | 내용 · 트리 루트에만 새 오류 상태를 둔다(3절). 나머지는 지금처럼 조용히 대체 표시(범위 밖으로 기록) |
| C-11 | `Empty` 동작 최대 1개(LS 3절) | 빈 폴더 | 동작 0개(업로드 셀이 같은 바에 있음) |
| C-12 | 숫자 0 은 `text-muted-foreground`(RULES 2절) | 용량 0% · 선택 0개 | 선택 0개는 셀이 없다. 용량 0% 는 `text-foreground` 를 `pct === 0` 이면 `text-muted-foreground` 로(2-5 구현 때 적용) |

### 8-3. 재디자인 중 발견한 의심점 (고치지 않음, 점검 단계로 넘김)

feature-inventory 5절(S-01 ~ S-37)에 더해 이 설계에서 새로 본 것만 적는다.

- `app/(main)/page.tsx` 루트가 `min-h-svh` 라 헤더 높이만큼 문서가 늘 넘친다(헤더 + `100svh`). 랜딩은 Hero 가 이미 길어 드러나지 않는다. 새 골격(4-1)은 `flex-1` 로 바꿔 없앤다.
- `StorageLoading` 과 `StorageLayout` 이 같은 셸 높이 클래스를 각각 적는다. 새 높이 클래스도 두 곳에 같은 값이 필요하다(2회). 묶음 B 가 새 파일 `features/storage/storage-shell.ts` 에 `STORAGE_SHELL_CLASS`(2-2 셸 루트의 높이 · `overflow-hidden` 클래스 문자열)를 두고 두 파일이 import 한다(위젯 → features 방향이라 FSD 를 지킴).
- `file-card.tsx` 59행의 `iconSize = Number(zoom.icon.replace('size-', '')) * 4` 는 Tailwind 클래스 문자열을 숫자로 파싱한다. `ZOOM_GRID_SIZES` 에 픽셀 값을 따로 두는 편이 안전하다(묶음 D 가 클래스를 바꿀 때 함께 판단).
- 서브 바의 선택 수(`selectedIds.size`)와 실제 처리 대상(화면 안 항목)이 어긋나는 S-05 는 좁은 폭에서 보기 셀이 숨는 동안 더 눈에 띈다(페이지를 바꿔도 선택이 남아 보기 셀이 계속 숨음). 선택 해제로 풀린다.
- 모바일 트리 Sheet 안에서 폴더 행 한 번 탭은 펼침, 두 번 탭이 이동이다(S-14). 새 머리 홈 셀은 한 번 탭으로 루트 이동이라 동작이 섞인다.

### 8-4. 결정 대기 (메인 세션)

| Q | 주제 | 이 문서의 기본안 | 대안 |
| --- | --- | --- | --- |
| Q-1 | 상세를 1024px 미만에서 Sheet 로 | Sheet(0-3) | `md`(768px) 기준 유지 + 레일 `w-72` |
| Q-2 | 업로드 성공 토스트와 전송 띠 중복 | 둘 다 둠(토스트 호출 불변) | 성공 토스트만 지움 |
| Q-3 | 랜딩 CTA 의 로그인 분기 | 지금과 같음 | 로그인이면 "회원가입" 숨김 |
| Q-4 | 트리 머리 홈 셀이 늘 보임 | 늘 보임 + 루트에서 활성 | 현재 폴더가 있을 때만 |
| Q-5 | 빈 마지막 쪽에서 페이지 이동 바 표시(S-08) | `totalPages > 1 \|\| page > 1` | 지금처럼 `totalPages > 1` |
| Q-6 | 삭제 부분 실패를 띠에 표시(S-09) | `t.deletePartialFail` 표시 | 지금처럼 `t.deleteSuccess` |
| Q-7 | 업로드 대기 항목에 "대기 중" 글자, 업로드 중 항목에 백분율 글자 | 둘 다 표시 | 지금처럼 이름(+ 막대)만 |
| Q-8 | 로그인 화면의 로케일 · 테마 전환 | 없음(지금과 같음) | 로그인 카드 머리에 셀 추가 |
| Q-9 | 공개 전환을 `Switch` 로 | `Switch` + 상태 글자 | 아이콘 버튼 + `aria-pressed` |
| Q-10 | 헤더 세션 확인 중 자리 맡김(S-20) | 빈 셀 | 지금처럼 로케일 메뉴 먼저 |
| Q-11 | 모바일 트리 Sheet 를 폴더 이동 뒤 닫기 | 닫지 않음(지금과 같음) | 닫음 |
| Q-12 | 마이페이지 세션 로딩 동안 스켈레톤(S-16) | 스켈레톤 후 `ProfileCard key` 마운트 | 지금처럼 바로 `ProfileCard` |
| Q-13 | `framer-motion` 제거 | 제거(4-4) | 유지하고 모션 시간만 줄임 |

---

## 9. 새 문구 키

`shared/i18n/type.ts` 의 `TranslationKeys` 에 더하고 `ko.ts` · `en.ts` · `jp.ts` 에 같은 키를 넣는다. 함수형은 지금 형식(`selectedCount: (count: number) => string`, `ko.ts` 에서는 `(count) => ...`)을 따른다. `tests/shared/i18n/completeness.test.ts` 가 세 사전의 키 일치를 확인한다. 값은 제안이며 확정은 메인 세션이다.

| 키 | 타입 | ko | en | jp | 쓰는 곳 |
| --- | --- | --- | --- | --- | --- |
| `goToTop` | `string` | `맨 위로 이동` | `Back to top` | `ページの先頭へ` | `AppUiProvider`(SP 5-5) |
| `close` | `string` | `닫기` | `Close` | `閉じる` | `CloseBarButton` 사용처 6곳 |
| `loading` | `string` | `불러오는 중` | `Loading` | `読み込み中` | `Spinner label` 전부 |
| `retry` | `string` | `다시 시도` | `Retry` | `再試行` | `LoadErrorAlert`, `app/error.tsx`(하드코딩 `다시 시도` 이동) |
| `loadError` | `string` | `불러오지 못했습니다` | `Failed to load` | `読み込めませんでした` | 3절 오류 상태, 미리보기 |
| `loadErrorDescription` | `string` | `잠시 후 다시 시도해 주세요.` | `Please try again in a moment.` | `しばらくしてから再度お試しください。` | 3절 |
| `errorPageTitle` | `string` | `오류가 발생했습니다` | `Something went wrong` | `エラーが発生しました` | `app/error.tsx`(하드코딩 이동) |
| `notFoundTitle` | `string` | `페이지를 찾을 수 없습니다` | `Page not found` | `ページが見つかりません` | 404(하드코딩 이동) |
| `goHome` | `string` | `홈으로` | `Go home` | `ホームへ` | 404(하드코딩 이동) |
| `language` | `string` | `언어` | `Language` | `言語` | 로케일 트리거 이름, 사용자 메뉴 그룹 라벨 |
| `accountMenu` | `string` | `계정 메뉴` | `Account menu` | `アカウントメニュー` | 사용자 메뉴 트리거 |
| `theme` | `string` | `테마` | `Theme` | `テーマ` | 테마 셀 하이드레이션 전 이름 |
| `themeLight` | `string` | `라이트` | `Light` | `ライト` | 테마 순환 |
| `themeDark` | `string` | `다크` | `Dark` | `ダーク` | 테마 순환 |
| `themeSystem` | `string` | `시스템` | `System` | `システム` | 테마 순환 |
| `themeCycleLabel` | `(current: string, next: string) => string` | `` `테마: ${current} (누르면 ${next})` `` | `` `Theme: ${current} (click for ${next})` `` | `` `テーマ: ${current}(クリックで${next})` `` | 테마 셀 이름 · 툴팁 |
| `folders` | `string` | `폴더` | `Folders` | `フォルダ` | 트리 `aside` 이름, 트리 Sheet 제목 |
| `openFolderTree` | `string` | `폴더 목록 열기` | `Open folder list` | `フォルダ一覧を開く` | 서브 바 첫 셀 |
| `breadcrumbLabel` | `string` | `현재 위치` | `Current location` | `現在の場所` | 브레드크럼 `nav` |
| `gridView` | `string` | `격자 보기` | `Grid view` | `グリッド表示` | 보기 전환 |
| `listView` | `string` | `목록 보기` | `List view` | `リスト表示` | 보기 전환 |
| `sort` | `string` | `정렬` | `Sort` | `並べ替え` | 정렬 트리거 |
| `filter` | `string` | `필터` | `Filter` | `フィルター` | 필터 트리거 |
| `storageUsage` | `string` | `저장 공간 사용량` | `Storage usage` | `ストレージ使用量` | 용량 `Progress` |
| `pagination` | `string` | `페이지 이동` | `Pagination` | `ページ移動` | 페이지 이동 `nav` |
| `selectItem` | `(name: string) => string` | `` `${name} 선택` `` | `` `Select ${name}` `` | `` `${name}を選択` `` | 목록 체크박스 |
| `uploadingStatus` | `string` | `업로드 중` | `Uploading` | `アップロード中` | 카드 · 행(하드코딩 `업로드 중...` 이동) |
| `uploadFailedStatus` | `string` | `업로드 실패` | `Upload failed` | `アップロード失敗` | 카드 · 행 · 전송 띠(하드코딩 `업로드 실패` · `실패` 이동) |
| `uploadPending` | `string` | `대기 중` | `Waiting` | `待機中` | 전송 띠(Q-7) |
| `clearCompleted` | `string` | `완료 항목 지우기` | `Clear completed` | `完了項目を消去` | 전송 띠 |
| `removeUploadItem` | `(name: string) => string` | `` `${name} 목록에서 지우기` `` | `` `Remove ${name} from list` `` | `` `${name}を一覧から削除` `` | 전송 띠 항목 |

- 쓰기 시작하는 기존 키: `previousPage` · `nextPage`(페이지 이동 이름, 지금 미사용), `publicFile` · `privateFile`(상세 공개 상태, 지금 미사용), `deletePartialFail`(전송 띠, Q-6), `errorUnknown`(오류 화면 대체 문구).
- 키로 옮기지 않는 하드코딩: `MIME` · `ID`(공통 표기), `GitHub` · `Google` · `Storage` · `B`(고유명사 · 브랜드), `한국어` · `English` · `日本語`(자국어 표기, `LOCALE_LABELS` 상수로 이동), `app/layout.tsx` 메타데이터(범위 밖, SP 5-3).
- `'...'` 진행 표시 3곳은 `Spinner label={t.loading}` 으로 바뀌어 문구가 사라진다. `shared/ui` 의 `Close` · `More` 는 파일 삭제로 사라진다.

---

## 10. 공용 조각 (P0 에서 만들 것)

### 10-1. 새 파일

| 경로 | export | props · 값 | 쓰는 곳 |
| --- | --- | --- | --- |
| `shared/provider/theme-provider.tsx` | `ThemeProvider` | `FC<PropsWithChildren>`, 설정 고정(SP 3-2) | `app/layout.tsx` |
| `shared/provider/app-ui-provider.tsx` | `AppUiProvider` | `FC<PropsWithChildren>`(SP 5-2) | `app/layout.tsx` |
| `shared/ui/close-bar-button.tsx` | `CloseBarButton` | `type CloseBarButtonProps = Omit<ComponentProps<typeof Button>, 'variant' \| 'size' \| 'children' \| 'aria-label'> & { label: string }`. 렌더: `<Button type='button' variant='ghost' size='bar-icon' aria-label={label} className={cn('border-s border-border', className)} {...props}><XIcon aria-hidden='true' /></Button>`. `DialogClose` · `SheetClose` 의 `asChild` 자식이 될 수 있게 나머지 props 를 펼친다 | 트리 Sheet(B), 상세 레일 · 상세 Sheet · 미리보기 · 폴더 생성 · 이름 변경(E) |
| `shared/ui/load-error-alert.tsx` | `LoadErrorAlert` | `{ title: string; description?: string; retryLabel: string; loadingLabel: string; onRetry: () => void; isRetrying?: boolean; className?: string }`. 렌더: `div.cn('p-3', className)` > `Alert variant='destructive'` > `AlertTitle`(`WarningCircleIcon aria-hidden` + `title`) + `AlertDescription`(있을 때) + `div.mt-1.5` > `Button variant='outline' size='sm' onClick={onRetry} disabled={isRetrying}`(`isRetrying` 이면 `Spinner label={loadingLabel} className='size-3.5'`) + `retryLabel` | 내용 오류(B), 트리 오류(C) |
| `shared/constant/locale.ts` | `LOCALE_LABELS`, `LOCALE_HTML_LANG` | `LOCALE_LABELS: Record<Locale, string> = { ko: '한국어', en: 'English', jp: '日本語' }`, `LOCALE_HTML_LANG: Record<Locale, string> = { ko: 'ko', en: 'en', jp: 'ja' }` | 헤더 두 메뉴(A). `shared/provider/i18n-provider.tsx` 의 같은 매핑을 이 상수로 바꿀지는 범위 밖(보고만) |
| `shared/constant/breakpoint.ts` | `MOBILE_MEDIA_QUERY`, `DETAIL_SHEET_MEDIA_QUERY` | `'(max-width: 767px)'`, `'(max-width: 1023px)'` | `use-media-query.ts`(P0), 상세 패널(E) |

- `shared/ui` 두 파일은 i18n 을 import 하지 않고 문구를 props 로 받는다(공유 기반 레이어는 도메인 문구를 모름).
- `LoadErrorAlert` 의 `Alert` 는 `rounded-[var(--sp-radius-control)] border border-s-4 bg-popover`(`PKG/alert.tsx` 5 ~ 15행). 패널 안에 둬도 이중선이 생기지 않는다(패널 쪽 선과 `p-3` 만큼 떨어짐).

### 10-2. 바꾸는 shared 파일 (P0)

- `shared/hook/use-media-query.ts`: `useIsMobile = () => useMediaQuery(MOBILE_MEDIA_QUERY)`.
- `shared/i18n/{type,ko,en,jp}.ts`: 9절 키 전부를 한 번에 더한다(여러 묶음이 같은 파일을 고치지 않게).
- `app/globals.css` · `app/layout.tsx` · `shared/ui/{go-to-top,virtual-scroll}.tsx` 삭제 · `public/fonts` · `proxy.ts` matcher: SP 8절 단계 1 · 2a · 2b.

### 10-3. 남길 로컬 `shared/ui`

- 새로 만드는 `close-bar-button.tsx`, `load-error-alert.tsx` 두 파일만 남는다. 패키지 대응이 없는 shadcn 방식 보조 파일(하위 메뉴 등)은 만들지 않는다(CM 2-1 A 선택).

### 10-4. 지울 `shared/ui` (P9)

`alert-dialog.tsx`, `avatar.tsx`, `badge.tsx`, `breadcrumb.tsx`, `button.tsx`, `card.tsx`, `checkbox.tsx`, `context-menu.tsx`, `dialog.tsx`, `dropdown-menu.tsx`, `input.tsx`, `label.tsx`, `scroll-area.tsx`, `separator.tsx`, `sheet.tsx`, `skeleton-block.tsx`, `tooltip.tsx`(17개). `go-to-top.tsx` · `virtual-scroll.tsx` 는 P0(SP 단계 2b)에서 지운다. 게이트: `git grep -n "@shared/ui/" -- '*.ts' '*.tsx'` 결과가 10-3 의 두 파일 경로뿐.

---

## 11. 병렬 구현 묶음

### 11-1. 선행 (P0, 메인 세션 또는 단일 담당, 순차)

| 단계 | 파일 | 내용 |
| --- | --- | --- |
| P0-a 설치 | `package.json`, `bun.lock`, `vendor/sharpening/*.tgz` | SP 단계 1 |
| P0-b 테마 · 글꼴 | `app/globals.css`, `app/layout.tsx`, `shared/provider/theme-provider.tsx`(새), `public/fonts/*.woff2`(삭제), `proxy.ts`(matcher) | SP 단계 2a |
| P0-c 문구 | `shared/i18n/{type,ko,en,jp}.ts` | 9절 키 전부(`goToTop` 포함) |
| P0-d 전역 프로바이더 | `shared/provider/app-ui-provider.tsx`(새), `app/layout.tsx`, `shared/ui/{go-to-top,virtual-scroll}.tsx`(삭제) | SP 단계 2b. P0-c 뒤 |
| P0-e 공용 조각 | `shared/ui/close-bar-button.tsx`(새), `shared/ui/load-error-alert.tsx`(새), `shared/constant/locale.ts`(새), `shared/constant/breakpoint.ts`(새), `shared/hook/use-media-query.ts` | 10-1 · 10-2 |

순서: P0-a → P0-b → P0-c → P0-d · P0-e. P0 동안 화면 파일은 옛 `shared/ui` 를 계속 써서 동작한다(전환기 CSS import 유지, SP 2-2).

### 11-2. 병렬 묶음 (P0 뒤 동시에)

| 묶음 | 소유 파일 | 난이도 |
| --- | --- | --- |
| A 셸 · 헤더 | `app/(main)/layout.tsx`, `widgets/header/app-header.tsx`, `features/header/locale-dropdown.tsx`, `features/header/user-dropdown.tsx`, `features/header/theme-cycle-button.tsx`(새) | 하: 파일 5개, 패키지 메뉴 · `next-themes` 연결 |
| B 워크벤치 골격 · 서브 바 · 전송 | `widgets/storage/storage-layout.tsx`, `widgets/storage/transfer-panel.tsx`(새), `widgets/storage/upload-toast.tsx`(삭제), `features/storage/action-bar.tsx`, `features/storage/view-toggle.tsx`, `features/storage/folder-breadcrumb.tsx`(새), `features/storage/storage-pagination.tsx`(새), `features/storage/drop-zone.tsx`, `features/storage/storage-loading.tsx`, `features/storage/storage-shell.ts`(새) | 상: 400줄 조립 위젯, 컨테이너 쿼리, 상태 분기, 다른 묶음 props 계약의 소비자 |
| C 폴더 트리 | `features/storage/file-tree/file-tree.tsx`, `features/storage/file-tree/tree-node.tsx`, `features/storage/file-tree/tree-file-node.tsx`, `features/storage/file-tree/quota-bar.tsx`, `features/storage/file-tree/tree-indent.ts`(새) | 중: 머리 셀 재배치, 상태 분기, `Progress` 색 덮기 |
| D 내용(격자 · 목록 · 메뉴) | `features/storage/file-grid/file-grid.tsx`, `features/storage/file-grid/file-card.tsx`, `features/storage/file-grid/file-list.tsx`, `features/storage/file-grid/file-list-row.tsx`, `features/storage/file-context-menu.tsx`, `shared/constant/storage.ts` | 중: 매트릭스 경계, `div onClick` → 형제 구조, dnd 유지 |
| E 상세 · 오버레이 | `features/storage/file-detail-panel.tsx`, `features/storage/file-detail-body.tsx`(새), `features/storage/detail-row.tsx`, `features/storage/image-preview.tsx`, `features/storage/create-folder-dialog.tsx`, `features/storage/rename-dialog.tsx`, `features/storage/rename-form.tsx`, `features/storage/delete-confirm-dialog.tsx` | 중: 레일/Sheet 분기, `Dialog` 조립, 포털 삭제 |
| F 랜딩 | `app/(main)/page.tsx`, `features/landing/hero-section.tsx`, `features/landing/feature-section.tsx`, `features/landing/cta-section.tsx`, `features/landing/landing-footer.tsx`, `shared/constant/motion.ts`(삭제) | 하: 모션 제거, 격자 |
| G 로그인 · 마이페이지 · 404 · 오류 | `app/(auth)/layout.tsx`, `features/auth/auth-sidebar.tsx`, `features/auth/login-form.tsx`, `app/(main)/mypage/page.tsx`, `widgets/mypage/mypage-layout.tsx`, `features/mypage/profile-card.tsx`, `features/mypage/mypage-loading.tsx`, `app/not-found.tsx`, `features/system/not-found-panel.tsx`(새), `app/error.tsx` | 중: 화면 5개, 서버/클라이언트 분리 1곳 |

- 겹침 점검: 위 표의 파일은 서로 겹치지 않는다. feature-inventory 6.1(A 분류) 60개 중 `shared/ui` 19개(P0 · P9 삭제)와 `app/globals.css` · `app/layout.tsx`(P0)를 뺀 39개가 모두 A ~ G 중 정확히 한 묶음에 있다. `app/(main)/storage/page.tsx` · `features/storage/storage-content.tsx` 는 바꿀 것이 없어 어느 묶음도 소유하지 않는다(B 가 import 경로만 확인). `app/(auth)/login/page.tsx` · `register/page.tsx` 도 변경 없음.
- 상수 파일 소유: `shared/constant/storage.ts`(`ZOOM_GRID_SIZES` 글자 클래스)는 D, 트리 들여쓰기 `features/storage/file-tree/tree-indent.ts` 는 C(2-5), 셸 높이 `features/storage/storage-shell.ts` 는 B(8-3)가 소유해 같은 파일을 두 묶음이 고치지 않는다.

### 11-3. 묶음 사이 계약 (이 표대로 export 이름과 props 를 맞춘다)

| 제공 | 소비 | 계약 | 바뀌는 점 |
| --- | --- | --- | --- |
| C `FileTree` | B | `FileTree: FC<{ userId: string; folders: DriveFolder[]; assets: DriveAsset[]; quota?: DriveQuota \| null; isLoading: boolean; isError: boolean; onRetry: () => void; onCreateFolder: () => void }>`. 루트는 `flex min-h-0 flex-1 flex-col`(데스크톱 `aside` 와 Sheet 둘 다에서 남는 높이를 채움) | `isLoading` · `isError` · `onRetry` 추가, `onCreateFolder` 필수. B 가 `useFolderList` · `useAssetList` 의 `isLoading` · `isError` · `refetch` 를 넘긴다 |
| D `FileGrid` · `FileList` | B | `FC<{ items: DriveItem[]; onNavigateFolder: (folderId: string) => void; isLoading: boolean }>`. 둘 다 로딩 · 빈 상태를 안에서 그리고, 오류 · 페이지 이동은 그리지 않는다. 루트는 스크롤 뷰포트 안에서 `min-h-full` | `pagination` prop 삭제, 페이지 이동 블록 삭제, `onNavigateFolder` · `isLoading` 필수 |
| D `FileContextMenu` | C, D | `FC<PropsWithChildren<{ item: DriveItem }>>` 그대로. 자식은 `ref` 를 받는 단일 요소(`button` 또는 `li`) | 내부만 바뀜 |
| E `FileDetailPanel` | B | `FC<{ detailItem: DriveItem; fullImageUrl: string \| null; onClose: () => void; onTogglePublic: () => void }>` 그대로. 레일 `aside` 는 B 의 셸 가로 `flex` 의 마지막 자식으로 들어간다고 가정(자체 폭 · `border-s` 소유) | 없음 |
| E `ImagePreview` | B | `FC` props 없음 그대로(스토어를 읽음) | 없음 |
| E `CreateFolderDialog` | B | `FC<{ open: boolean; onOpenChange: (open: boolean) => void; onConfirm: (name: string) => void; isPending?: boolean }>` 그대로 | 없음 |
| E `RenameDialog` | B | `FC<{ userId: string }>` 그대로 | 없음 |
| E `DeleteConfirmDialog` | B | `FC<{ open: boolean; name: string; onConfirm: () => void; onCancel: () => void }>` 그대로 | 없음 |
| B `ActionBar` | B | `FC<{ items: DriveItem[] }>` | `userId` 삭제(미사용, S-33) |
| B `ViewToggle` | B | `FC<{ onUploadClick: () => void }>`. 셀만 그리고 숨김은 위젯 래퍼가 맡음 | `onUploadClick` 필수 |
| B `DropZone` | B | `FC<PropsWithChildren<{ onDrop: (files: File[]) => void; className?: string }>>` | `className` 추가 |
| B `FolderBreadcrumb`(새) | B | `FC<{ breadcrumb: { id: string; name: string }[]; onNavigate: (folderId: string \| null) => void; className?: string }>`. `breadcrumb` 의 실제 타입은 `useFolderDetail` 결과의 `breadcrumb` 원소 타입에서 유도(`entities/drive/type.ts`) | 새 파일 |
| B `StoragePagination`(새) | B | `FC<{ page: number; totalPages: number; onPageChange: (page: number) => void }>` | 새 파일 |
| B `TransferPanel`(새) | B | `FC` props 없음(스토어를 읽음). 아무것도 없으면 `null` | `UploadToast` 대체 |
| P0 `CloseBarButton` | B, E | 10-1 | 새 파일 |
| P0 `LoadErrorAlert` | B, C | 10-1 | 새 파일 |
| P0 `LOCALE_LABELS` · `LOCALE_HTML_LANG` | A | 10-1 | 새 파일 |
| P0 `DETAIL_SHEET_MEDIA_QUERY` | E | 10-1 | 새 파일 |
| A `ThemeCycleButton`(새) | A | `FC<{ className?: string }>` | 새 파일 |
| A `LocaleDropdown` · `UserDropdown` | A | `FC<{ className?: string }>`(트리거 `Button` 에 전달) | `className` 추가 |
| G `NotFoundPanel`(새) | G | `FC` props 없음 | 새 파일 |

- B 는 C · D · E 의 새 계약대로 호출부를 먼저 쓴다. 세 묶음이 늦게 끝나면 B 의 타입체크가 그 사이 실패할 수 있으므로, 통합 확인(`bunx tsc --noEmit`)은 B · C · D · E 가 모두 끝난 뒤 한 번 한다. 각 묶음은 자기 파일의 문법 · 규칙만 확인한다.
- D 가 `FileGrid` · `FileList` 에서 페이지 이동을 지우는 것과 B 가 `StoragePagination` 을 넣는 것은 같은 기능의 이동이다. 둘 중 하나만 끝난 상태에서는 페이지 이동이 두 번 또는 0번 보인다(중간 상태, 커밋하지 않음).

### 11-4. 마무리 (P9, 단일 담당)

- 삭제: 10-4 의 `shared/ui` 17개.
- 의존성 제거(메인 세션): `tw-animate-css`, `shadcn`, `@radix-ui/react-scroll-area`, `framer-motion`, 그리고 `components.json`(`git rm`). `app/globals.css` 를 SP 2-3(정리 뒤 판)으로. `@dnd-kit/sortable` · `@dnd-kit/utilities`(import 0건, S-33)는 이번 범위 밖이라 보고만.
- 게이트(모두 0건 또는 기대값): SP 2-5 의 네 게이트, `git grep -nE "framer-motion|@shared/constant/motion" -- '*.ts' '*.tsx'`, `git grep -n "upload-toast" -- '*.ts' '*.tsx'`.
- 금지 패턴 검색: `rounded-(md|lg|xl|2xl|3xl|full)`, `font-(bold|extrabold|black)`, `shadow-(sm|md|lg|xl|2xl)`(패키지 밖 앱 코드 0건), `#[0-9a-fA-F]{3,6}` · `rgb(` · `oklch(`, `-translate-[xy]-1/2`, `hover:border-foreground`, `text-\[[0-9]+px\]`, 물리 방향 `\b(ml|mr|pl|pr|left|right)-` · `border-[lr]\b` · `text-(left|right)\b`(뷰포트 고정 배치 예외 없음 — 새 구조에 고정 배치가 없다), `text-(green|orange|white|black)-`, `bg-black/`.
- 화면 확인(D-10): 380 · 768 · 1024 · 1280 · 1920 · 2560 · 3840px × 라이트 · 다크에서 `/storage` 의 `y = 84px` 가로선 정합, `x = 256px` 세로선 정합, 이중선, 바 한 줄 유지(브레드크럼 깊이 6 이상 · jp 문구), 문서 가로 넘침 0, 셸 높이 = 뷰포트(창 스크롤 없음), `VirtualScroll container` 뷰포트 높이(2-1), 토스트 · 전송 띠 비겹침, 목록 마지막 행과 페이지 이동 바의 선(2-11), 랜딩 기능 격자 행 높이, 마이페이지 구역 채움.
