# storage 기능 목록 (재디자인 전 기준선)

> 재디자인 전인 2026-12-14 의 기록이다. 그 뒤 화면은 [decisions.md](./decisions.md) 의 결정대로 바뀌었고, 코드는 `apps/storage` 로 옮겼다([PROCESS.md](../../PROCESS.md) 작업 7).

작성 기준: 2026-12-14. 대상은 /Users/hyunseokbyun/development/Storage 의 `app/`, `widgets/`, `features/`, `entities/`, `shared/`(ui 포함), `proxy.ts`, `tests/msw/handlers.ts` 의 .ts/.tsx/.css 전부와 `next.config.ts`, `package.json` 이다. 코드를 읽고 확인한 것만 적었다. 화면을 직접 띄워 보지는 않았으므로 런타임 동작이 필요한 판단은 "미확인" 으로 표시했다. 재디자인 뒤에 "기존 기능을 전부 쓸 수 있는지" 대조하는 기준 문서다. 코드는 고치지 않았다.

경로 약어: 파일 경로는 저장소 루트 아래의 상대 경로다. `widgets/storage/storage-layout.tsx:283` 은 /Users/hyunseokbyun/development/Storage/widgets/storage/storage-layout.tsx 283줄이다. 줄 번호는 2026-12-14 시점 파일 기준이다.

용어: "기본 폭 분기" 는 Tailwind 기본 `sm` 640px, `md` 768px, `lg` 1024px 이상(min-width)이다. "모바일" 은 아래 2절의 `useIsMobile()`(max-width 768px)이다.

화면 구성 요약:

| 경로 | 그룹 | 렌더링 | 헤더 |
| --- | --- | --- | --- |
| `/` | `(main)` | 서버 + 클라이언트 섹션 | 있음 |
| `/login` | `(auth)` | 클라이언트 폼 | 없음 |
| `/register` | `(auth)` | `/login` 으로 redirect | 없음 |
| `/storage` | `(main)` | 서버에서 세션 확인 · prefetch 후 클라이언트 워크벤치 | 있음 |
| `/mypage` | `(main)` | 클라이언트 | 있음 |
| 404 | 루트 | `app/not-found.tsx` | 없음 |
| 오류 | 루트 | `app/error.tsx`(클라이언트) | 없음 |

---

## 1. 화면 · 영역별 기능

### 1.1 라우팅과 인증

| ID | 기능 | 일으키는 방법 | 결과 | 근거 |
| --- | --- | --- | --- | --- |
| F-001 | `/` 랜딩 | URL 진입 | `(main)` 레이아웃(AuthProvider + AppHeader + main) 안에 Hero · Feature · CTA · Footer 렌더. 로그인 여부와 무관하게 같은 내용 | `app/(main)/page.tsx:6-13`, `app/(main)/layout.tsx:5-11` |
| F-002 | `/login` | URL 진입, 랜딩 링크 | `(auth)` 레이아웃(좌 AuthSidebar + 우 폼). 헤더 없음. 이미 로그인한 사용자도 리다이렉트 없이 폼을 본다 | `app/(auth)/layout.tsx:6-8`, `app/(auth)/login/page.tsx:3`, `features/auth/login-form.tsx` 전체(리다이렉트 코드 없음) |
| F-003 | `/register` | URL 진입 | `/login` 으로 redirect. 회원가입 화면 없음 | `app/(auth)/register/page.tsx:3` |
| F-004 | `/storage` 인증 가드 | URL 진입 | 서버에서 `connection()` 후 `getSession()`. 세션 없으면 `redirect('/login')`. 있으면 폴더 목록 · 루트 파일 목록 · 용량을 prefetch 하고 `HydrationBoundary` 로 `StorageLayout` 에 전달 | `features/storage/storage-content.tsx:9-25`, `entities/auth/api.ts:12-21`(실패 시 null) |
| F-005 | `/storage` 로딩 폴백 | 서버 prefetch 대기 | `StorageLoading` 스켈레톤 표시(Suspense 폴백) | `app/(main)/storage/page.tsx:5-9`, `features/storage/storage-loading.tsx` |
| F-006 | `/mypage` 가드 없음 | URL 진입 | 서버 가드가 없다. 비로그인이면 `ProfileCard` 가 `null` 을 반환해 헤더만 있는 빈 화면이 된다(리다이렉트 없음). Suspense 폴백 `MyPageLoading` 은 자식이 동기 클라이언트 컴포넌트라 사실상 순간만 보인다 | `app/(main)/mypage/page.tsx:5-9`, `features/mypage/profile-card.tsx:21`, `widgets/mypage/mypage-layout.tsx:5` |
| F-007 | 세션 조회(클라이언트) | `(main)` 레이아웃 마운트 | better-auth `useSession` 으로 사용자 · 로딩 상태를 context 에 제공. `isLoading` 을 노출하지만 소비하는 곳이 없다 | `shared/provider/auth-provider.tsx:19-36`, `entities/auth/auth-client.ts:4-8` |
| F-008 | 로그아웃 | 사용자 메뉴 "로그아웃" 클릭 | `signOut()`(better-auth 클라이언트) 후 `router.push('/login')`. 실패하면 `toast.error(errorUnknown)` | `shared/provider/auth-provider.tsx:27-34`, `features/header/user-dropdown.tsx:87-90` |
| F-009 | 인증 만료 처리(변경 작업) | 폴더 생성 · 이름 변경 · 이동 등 mutation 이 `UNAUTHORIZED` 로 실패 | `router.push('/login')`. 다른 오류는 `toast.error`(서버 메시지 또는 번역 문구). 업로드 · 삭제 루프 · 목록 조회의 인증 만료는 같은 처리가 없다 | `entities/drive/query.ts:22-35`, `entities/drive/error.ts:20-37`, `widgets/storage/storage-layout.tsx:154-170,234-238` |
| F-010 | 크롤러 정책 | 자동 | robots: `/storage`, `/mypage` 차단. sitemap: `/`, `/login` 두 개(도메인 `https://storage.gumyo.net` 하드코딩) | `app/robots.ts:3-11`, `app/sitemap.ts:3-16` |
| F-011 | 메타데이터 | 자동 | 제목 `Storage` / 템플릿 `%s | Storage`, 설명 · OG 는 한국어 고정, `html lang='ko'` 고정(이후 클라이언트에서 로케일에 맞게 바뀜, F-016) | `app/layout.tsx:11-21,36` |
| F-012 | 서버 데이터 조회 경로 | 자동 | 목록 · 상세 · 용량 · 변경은 `'use server'` 액션(`shared/api/fetch.ts`, `entities/drive/api.ts`)이 쿠키를 `Cookie` 헤더로 중계해 API 서버(`NEXT_PUBLIC_API_BASE_URL`, 기본 `http://localhost:9999`)를 호출한다. 다운로드 · 업로드 · 로그인은 브라우저가 직접 호출한다 | `shared/api/fetch.ts:10-23`, `entities/drive/download.ts:4`, `entities/drive/upload.ts:50-61,103`, `shared/constant/api.ts:1-2` |

### 1.2 전역(루트 레이아웃 · proxy)

| ID | 기능 | 일으키는 방법 | 결과 | 근거 |
| --- | --- | --- | --- | --- |
| F-013 | 로케일 결정(proxy) | 모든 요청(정적 자원 · `_next/image` · favicon · fonts 제외) | `storage-locale` 쿠키가 유효하면 사용, 아니면 `accept-language` 첫 항목 앞 2글자(`ja` 는 `jp`, `en` 은 `en`, 그 외 `ko`). 요청 헤더 `x-locale` 설정. 쿠키가 없거나 무효이면 1년 쿠키(path `/`, lax, 운영만 secure)를 심는다 | `proxy.ts:4-5,28-58,60-62` |
| F-014 | 보안 헤더 | 모든 응답(matcher 범위) | CSP(`default-src 'self'`, script `'self' 'unsafe-inline'` + 개발에서만 `'unsafe-eval'`, style `'self' 'unsafe-inline'`, img `'self' blob: data:` + `blogimg.gumyo.net` · `*.r2.cloudflarestorage.com` · `avatars.githubusercontent.com` · `lh3.googleusercontent.com`, font `'self'`, connect `'self'` + API URL + 업로드 서버 URL + 위 두 R2 도메인, object `'none'`, frame-ancestors `'none'`, base-uri · form-action `'self'`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin` | `proxy.ts:7-26,43-46` |
| F-015 | 서버 로케일 확정 | 첫 렌더 | `LocaleResolver`(서버 컴포넌트)가 `storage-locale` 쿠키를 읽어 유효하지 않으면 `ko`. `x-locale` 헤더는 쓰지 않는다 | `shared/provider/locale-resolver.tsx:9-15`, `app/layout.tsx:38-42` |
| F-016 | 클라이언트 로케일 | 첫 클라이언트 로드, 로케일 메뉴 선택 | 모듈 로드 시 쿠키 → `navigator.language` 순으로 결정, 쿠키가 없으면 즉시 기록. `setLocale` 은 쿠키 기록 후 구독자 갱신(서버 재요청 없음). `document.documentElement.lang` 을 `ko`/`en`/`ja` 로 갱신 | `shared/provider/i18n-provider.tsx:20-70` |
| F-017 | 쿼리 클라이언트 | 루트 | staleTime 60초, retry 1. 목록 · 상세 옵션은 staleTime 30초, 용량 60초 | `shared/provider/query-provider.tsx:9-16`, `entities/drive/query-options.ts:16-49` |
| F-018 | 스크롤 표시기(VirtualScroll) | 문서(window) 스크롤 · 리사이즈 · 경로 변경 | 문서가 스크롤 가능할 때만 우측 끝 폭 0.75 단위(3px 근처)의 얇은 막대를 고정 표시. 스크롤 시 보이고 1초 뒤 투명. 최소 높이 10%. 클라이언트 전용(`ssr: false`). 전역 CSS 가 네이티브 스크롤바를 숨긴다 | `shared/ui/virtual-scroll.tsx:7-9,18-80`, `app/globals.css:131-138`, `app/layout.tsx:43` |
| F-019 | 맨 위로(GoToTop) | 문서 스크롤이 0 이 아님 → 우하단 버튼 클릭 | `window.scrollTo({top:0, behavior:'smooth'})`. 위치 `fixed bottom-9 right-9 z-50`. 스크롤 리스너를 `window.onscroll` 에 직접 할당하고 effect 에 의존성 배열이 없어 매 렌더마다 재등록 | `shared/ui/go-to-top.tsx:9-29`, `app/layout.tsx:44` |
| F-020 | 부드러운 스크롤 | 전역 | `html, body` 에 `scroll-behavior: smooth !important` | `app/globals.css:131-135` |
| F-021 | 글꼴 | 전역 | `next/font/local` M PLUS 1 Code(가변, `--font-sans`)와 Nanum Gothic(regular · bold, `--font-korean`). `--font-korean` 을 쓰는 CSS 는 없다(globals 는 `--font-sans` 만 `html` 에 적용) | `app/layout.tsx:23-33`, `app/globals.css:8-9,126-128` |
| F-022 | 테마 | 전역 | `:root` 라이트, `.dark` 다크 변수가 정의돼 있지만 `.dark` 클래스를 붙이는 코드가 없다(next-themes 는 의존성만 있고 import 0건). 화면은 라이트 고정. `--radius: 2px` | `app/globals.css:50-117`, `package.json`(next-themes), `grep next-themes` 0건 |
| F-023 | 토스트(sonner) | 코드에서 `toast.*` 호출 | `<Toaster />` 가 어디에도 없어 화면에 나오지 않는다(5절 S-01) | `grep Toaster` 0건, 호출처는 5절 |
| F-024 | `Suspense` 루트 | 첫 렌더 | `LocaleResolver` 와 `QueryProvider` 가 폴백 없는 `Suspense` 안에 있다 | `app/layout.tsx:38-42` |
| F-025 | 루트 오류 화면 | 렌더 중 예외 | `app/error.tsx` 가 제목 "오류가 발생했습니다", 메시지(`error.message` 또는 "알 수 없는 오류"), "다시 시도" 버튼(`reset`) 표시. 헤더 없음. 문구는 한국어 고정 | `app/error.tsx:5-11` |
| F-026 | 404 화면 | 없는 경로 | "404" 큰 글씨, "페이지를 찾을 수 없습니다", "홈으로" 버튼(`/` 링크). 헤더 없음. 한국어 고정 | `app/not-found.tsx:4-12` |

### 1.3 헤더(`widgets/header/app-header.tsx`, `features/header/*`)

| ID | 기능 | 일으키는 방법 | 결과 | 근거 |
| --- | --- | --- | --- | --- |
| F-030 | 헤더 껍데기 | 항상(`(main)` 라우트) | `sticky top-0 z-50`, 높이 `h-9`(2.25rem), 하단 테두리, 배경 `bg-background/80` + 흐림 | `widgets/header/app-header.tsx:12-13` |
| F-031 | 로고 링크 | 클릭 | `/` 이동. 정사각 `B` 글리프 + "Storage" 텍스트(텍스트 고정) | `widgets/header/app-header.tsx:14-19` |
| F-032 | 우측 영역 분기 | 세션 상태 | 사용자 있음 → `UserDropdown`, 없음 → `LocaleDropdown`. 세션 로딩 중에도 `user` 가 null 이라 로그인 사용자에게 로케일 메뉴가 잠깐 보였다가 사용자 메뉴로 바뀐다(`isLoading` 미사용) | `widgets/header/app-header.tsx:9,20`, `shared/provider/auth-provider.tsx:23-25,36` |
| F-033 | 로케일 메뉴(비로그인) | 지구 아이콘 버튼 클릭 → 항목 선택 | 한국어 / English / 日本語 중 선택 시 `setLocale`. 현재 항목은 `bg-muted`. 아이콘 버튼에 aria-label · tooltip 없음 | `features/header/locale-dropdown.tsx:10-35` |
| F-034 | 사용자 메뉴 열기 | 아바타 버튼 클릭 | 드롭다운(폭 `w-56`, 오른쪽 정렬). 트리거 아바타 `size-8`, 이미지 없으면 이름 첫 글자 대문자 | `features/header/user-dropdown.tsx:34-46` |
| F-035 | 사용자 메뉴 라벨 | (표시) | 아바타 `size-9` + 이름 + 이메일 | `features/header/user-dropdown.tsx:47-58` |
| F-036 | 마이페이지 이동 | 메뉴 항목 클릭 | `/mypage` 링크 | `features/header/user-dropdown.tsx:60-65` |
| F-037 | 나의 스토리지 이동 | 메뉴 항목 클릭 | `/storage` 링크 | `features/header/user-dropdown.tsx:66-71` |
| F-038 | 로케일 서브메뉴 | "현재 언어명" 항목 → 서브메뉴 선택 | 3개 언어 중 선택, 현재 항목 `bg-muted` | `features/header/user-dropdown.tsx:73-85` |
| F-039 | 로그아웃 항목 | 클릭 | F-008 | `features/header/user-dropdown.tsx:87-90` |

헤더에 테마 · 검색 · 업로드 · 알림 기능은 없다.

### 1.4 랜딩(`/`)

| ID | 기능 | 일으키는 방법 | 결과 | 근거 |
| --- | --- | --- | --- | --- |
| F-040 | Hero 문구 | (표시) | 태그라인, 2줄 제목(2번째 줄 `text-primary`), 설명. 높이 `min-h-[calc(100svh-3.5rem)]` 로 헤더 높이를 3.5rem 으로 가정(실제 헤더는 2.25rem) | `features/landing/hero-section.tsx:13-31` |
| F-041 | Hero 입장 애니메이션 | 마운트 즉시 | framer-motion. 자식이 `FADE_UP`(opacity 0 → 1, y 20 → 0) 을 0.6초, 0.12초 간격 stagger. `initial` 이 투명이라 하이드레이션 전에는 내용이 보이지 않는다 | `features/landing/hero-section.tsx:13-20`, `shared/constant/motion.ts:1-10` |
| F-042 | Hero "시작하기" | 클릭 | `/storage` 이동(비로그인이면 서버에서 `/login` 으로 redirect) | `features/landing/hero-section.tsx:33-35` |
| F-043 | Hero "회원가입" | 클릭 | `/login` 이동(라벨은 회원가입이지만 가입 화면은 없음) | `features/landing/hero-section.tsx:36-38`, `shared/i18n/ko.ts:35` |
| F-044 | 기능 소개 섹션 | 스크롤로 진입 | 섹션 전체 opacity 0 → 1(0.8초, 뷰포트 `-100px`, 1회). 제목 · 부제 | `features/landing/feature-section.tsx:29-38` |
| F-045 | 기능 카드 6개 | 스크롤로 진입 | 넉넉한 스토리지 · 보안 암호화 · 빠른 업로드 · 폴더 관리 · 빠른 검색 · 모바일 지원. 아이콘(duotone) + 제목 + 설명. 카드마다 fade-up(delay `i * 0.1`, 0.5초, 1회). 그리드 1열 → `sm` 2열 → `lg` 3열 | `features/landing/feature-section.tsx:16-23,39-56` |
| F-046 | CTA 섹션 | 스크롤로 진입 | 제목 · 설명 · "무료로 시작하기" 버튼(`/login`). stagger fade-up 1회 | `features/landing/cta-section.tsx:13-26` |
| F-047 | 푸터 | (표시) | 저작권 문구 한 줄. 링크 없음 | `features/landing/landing-footer.tsx:9-11` |
| F-048 | 모션 감소 설정 | - | `prefers-reduced-motion` 처리 코드 없음 | `grep useReducedMotion` 0건 |

### 1.5 로그인(`/login`)

| ID | 기능 | 일으키는 방법 | 결과 | 근거 |
| --- | --- | --- | --- | --- |
| F-050 | 좌측 소개 패널 | (표시, `lg` 이상만) | `B` 글리프 · "Storage" · 설명 문구. `lg` 미만에서는 숨김 | `features/auth/auth-sidebar.tsx:9-15` |
| F-051 | 로그인 폼 문구 | (표시) | 제목 "로그인", 부제. 이메일 · 비밀번호 입력은 없고 소셜 버튼만 있다 | `features/auth/login-form.tsx:17-21` |
| F-052 | GitHub 로그인 | 버튼 클릭 | `signIn.social({provider:'github', callbackURL: <origin>/storage})`. 오류 처리 없음 | `features/auth/login-form.tsx:11-13,23-26` |
| F-053 | Google 로그인 | 버튼 클릭 | `signIn.social({provider:'google', ...})` 동일 | `features/auth/login-form.tsx:14,27-30` |
| F-054 | 로케일 전환 수단 | - | `(auth)` 레이아웃에 헤더가 없어 로그인 화면에서 언어를 바꿀 수 없다(쿠키 · 브라우저 언어로 결정) | `app/(auth)/layout.tsx` |

### 1.6 스토리지(`/storage`)

화면 골격: 헤더 아래 `div.flex.h-[calc(100svh-2.25rem)]` 가로 배치. 좌 폴더 트리 `aside`(`md` 이상, 폭 `w-64`) · 중앙 컬럼(브레드크럼 + 툴바 / 드롭존 / 콘텐츠) · 우 상세 패널(선택 시, `md` 이상 `w-72`). 그 위에 이미지 미리보기 · 삭제 확인 · 이름 변경 · 폴더 생성 다이얼로그, 업로드/삭제 진행 토스트, 숨김 파일 입력, 드래그 오버레이 (`widgets/storage/storage-layout.tsx:280-396`). 콘텐츠 영역에 자체 스크롤 컨테이너(overflow)가 없다(5절 S-12).

#### 1.6.1 폴더 트리(좌측)

| ID | 기능 | 일으키는 방법 | 결과 | 근거 |
| --- | --- | --- | --- | --- |
| F-060 | 트리 표시 | (표시) | 루트 폴더 목록 + 루트 파일 목록(최대 100개, 이름 오름차순). 폴더가 먼저, 파일이 뒤. 스크롤은 Radix `ScrollArea` | `widgets/storage/storage-layout.tsx:108-109,270-278`, `features/storage/file-tree/file-tree.tsx:30-47` |
| F-061 | 폴더 노드 펼침/접힘 | 폴더 노드 한 번 클릭 | 즉시 `isExpanded` 토글, 캐럿 90도 회전, 폴더 아이콘이 열린 폴더로 바뀜 | `features/storage/file-tree/tree-node.tsx:21,32-35,48-53` |
| F-062 | 폴더 열기(현재 폴더 변경) | 폴더 노드 더블클릭(250ms 내 두 번째 클릭) | `setCurrentFolderId(folder.id)`. 선택 · 상세 해제, 페이지 1 로. 첫 클릭의 펼침 토글은 되돌려지지 않아 더블클릭하면 한 번 토글된 상태로 남는다 | `features/storage/file-tree/tree-node.tsx:32-35`, `shared/hook/use-double-click.ts:13-24`, `shared/constant/storage.ts:1`, `shared/store/storage-store.ts:78` |
| F-063 | 하위 항목 지연 조회 | 노드 마운트 | 각 `TreeNode` 가 마운트되자마자(접힌 상태에서도) 자기 하위 폴더 · 하위 파일(100개) 쿼리를 날린다. 펼치면 자식 `TreeNode` · `TreeFileNode` 를 들여쓰기(`depth * 16 + 8` px)로 표시 | `features/storage/file-tree/tree-node.tsx:27-28,57-66` |
| F-064 | 현재 폴더 강조 | (표시) | 현재 폴더 노드 `bg-muted` | `features/storage/file-tree/tree-node.tsx:23,44` |
| F-065 | 트리 파일 노드 선택 | 파일 노드 클릭 | `select(id)` 후 `setDetailItem` → 상세 패널 열림. 더블클릭 동작 없음(미리보기 불가) | `features/storage/file-tree/tree-file-node.tsx:22-25` |
| F-066 | 트리 컨텍스트 메뉴 | 폴더 · 파일 노드 우클릭(모바일 길게 누르기는 미확인, Radix 기본) | 1.6.8 의 메뉴 | `features/storage/file-tree/tree-node.tsx:39-56`, `tree-file-node.tsx:28-36` |
| F-067 | 드롭 대상 | 폴더 카드를 트리 폴더 노드 위로 드래그 | 노드 `bg-primary/10` 하이라이트, 놓으면 이동(1.6.13) | `features/storage/file-tree/tree-node.tsx:25,45` |
| F-068 | 루트로 돌아가기 | 트리 상단 "홈" 버튼(현재 폴더가 있을 때만) 클릭 | `setCurrentFolderId(null)`. 부모가 아니라 루트로 이동한다 | `features/storage/file-tree/file-tree.tsx:26,32-39` |
| F-069 | 새 폴더 버튼 | 트리 하단 "새 폴더" 클릭 | 폴더 생성 다이얼로그 열기(1.6.9) | `features/storage/file-tree/file-tree.tsx:49-52`, `widgets/storage/storage-layout.tsx:276` |
| F-070 | 용량 막대 | (표시, quota 가 있을 때) | 사용량/총량 막대, `pct = round(used/total*100)` 최대 100. 80% 이상 주황, 95% 이상 destructive 색. 텍스트 `사용 / 총량 (pct%)` | `features/storage/file-tree/quota-bar.tsx:9-25` |
| F-071 | 모바일 트리 시트 | `md` 미만에서 좌하단 사각 버튼(목록 아이콘) 클릭 | 좌측 Sheet(`w-72`)에 같은 트리 표시. 버튼 `fixed bottom-4 left-4 z-40 md:hidden`, 라벨 · tooltip 없음. 폴더 이동 후에도 시트는 닫히지 않는다 | `widgets/storage/storage-layout.tsx:286-295` |

#### 1.6.2 브레드크럼

| ID | 기능 | 일으키는 방법 | 결과 | 근거 |
| --- | --- | --- | --- | --- |
| F-072 | 경로 표시 | (표시) | "홈" > 폴더 경로. 서버가 준 `breadcrumb` 배열 사용. 현재 폴더가 루트면 "홈" 이 현재 페이지 표시(링크 아님) | `widgets/storage/storage-layout.tsx:173,299-327` |
| F-073 | 상위 경로로 이동 | 홈 또는 중간 크럼 클릭 | `setCurrentFolderId(null 또는 id)`. 마지막 크럼은 링크가 아닌 현재 페이지 | `widgets/storage/storage-layout.tsx:189-191,302-322` |

#### 1.6.3 툴바(ActionBar + ViewToggle, 브레드크럼 오른쪽)

| ID | 기능 | 일으키는 방법 | 결과 | 근거 |
| --- | --- | --- | --- | --- |
| F-074 | 선택 액션 바 표시 | `selectedIds.size > 0` | 구분선 + X(선택 해제) + "N개" + 다운로드 + (단일 선택 시) 이름 변경 + 삭제. 선택이 없으면 렌더하지 않음. 모두 tooltip(지연 0)만 있고 aria-label 없음 | `features/storage/action-bar.tsx:20-24,37-76` |
| F-075 | 선택 해제 | X 버튼, `Escape` | 선택과 상세 패널을 모두 닫는다(`clearSelection` 이 `detailItem` 도 null 로) | `features/storage/action-bar.tsx:42`, `shared/store/storage-store.ts:108` |
| F-076 | 선택 일괄 다운로드 | 다운로드 버튼 | 선택 항목 중 파일만 순차로 `downloadAsset`(폴더는 조용히 건너뜀, 폴더만 선택하면 아무 일도 없음). 실패 시 `toast.error(errorNetwork)` | `features/storage/action-bar.tsx:29-35` |
| F-077 | 선택 이름 변경 | 연필 버튼(단일 선택일 때만) | 이름 변경 다이얼로그 | `features/storage/action-bar.tsx:57-66` |
| F-078 | 선택 삭제 | 휴지통 버튼 | 삭제 확인 다이얼로그(선택 전부) | `features/storage/action-bar.tsx:67-74` |
| F-079 | 보기 전환 | 격자 / 목록 아이콘 버튼 | `viewMode` 전환. 현재 모드 버튼은 `secondary`. tooltip · aria-label 없음. 새로고침하면 `grid` 로 초기화(저장 안 함) | `features/storage/view-toggle.tsx:55-60`, `shared/store/storage-store.ts:80-81` |
| F-080 | 확대/축소(격자만) | 돋보기 +/- 버튼 | `zoomLevel` 1~5(기본 3). 경계에서 비활성. `localStorage['storage-zoom-level']` 저장. 목록 모드에서는 버튼 숨김. 레벨별 격자 최소 폭 80 · 100 · 120 · 160 · 200px | `features/storage/view-toggle.tsx:41-49,62-82`, `shared/store/storage-store.ts:15-26,82-86`, `shared/constant/storage.ts:5-11` |
| F-081 | 정렬 | 정렬 아이콘 → 이름순 / 날짜순 / 크기순, 오름차순 / 내림차순 | `sortField`(name · created · size), `sortOrder`. 변경 시 page 1. 현재 항목 `bg-muted`(체크 아이콘 없음). 기본 created desc. 정렬은 파일 목록 요청에만 전달되고 폴더 순서는 서버 응답 그대로. 저장 안 함 | `features/storage/view-toggle.tsx:51,86-108`, `widgets/storage/storage-layout.tsx:112-119` |
| F-082 | MIME 필터 | 깔때기 아이콘 → 전체 / 이미지(`image/`) / 문서(`application/`) / 비디오(`video/`) / 오디오(`audio/`) | `mimeFilter` 를 `mimeType` 쿼리로 전달. 변경 시 page 1. 필터 활성이면 버튼 `secondary`. 폴더는 필터되지 않는다. "문서" 가 `application/` 전체(zip · json 포함) | `features/storage/view-toggle.tsx:28-34,110-126`, `widgets/storage/storage-layout.tsx:118`, `entities/drive/api.ts:63` |
| F-083 | 업로드 버튼 | 업로드 아이콘 클릭(tooltip "업로드") | 숨김 `<input type=file multiple>` 클릭 → 선택한 파일 업로드 시작(1.6.11). 입력값은 선택 후 비움 | `features/storage/view-toggle.tsx:129-136`, `widgets/storage/storage-layout.tsx:248,379-389` |

#### 1.6.4 콘텐츠 영역: 공통

| ID | 기능 | 일으키는 방법 | 결과 | 근거 |
| --- | --- | --- | --- | --- |
| F-084 | 항목 구성 | (표시) | 현재 폴더의 하위 폴더 전체 + 파일(페이지당 20개) 을 한 배열로(폴더 먼저). 폴더 목록은 페이지네이션 대상이 아니라 모든 페이지에서 반복 표시된다 | `widgets/storage/storage-layout.tsx:111-119,179-182` |
| F-085 | 로딩 스켈레톤 | 폴더 또는 파일 쿼리 로딩 중 | 격자 8칸 / 목록 6행 `animate-pulse`. 폴더 이동 · 페이지 변경마다 쿼리 키가 바뀌어 다시 보인다(placeholderData 없음) | `widgets/storage/storage-layout.tsx:177`, `features/storage/file-grid/file-grid.tsx:27-38`, `file-list.tsx:24-37` |
| F-086 | 빈 상태 | 항목 0개 | 중앙 문구 "이 폴더는 비어 있습니다"만 표시. 아이콘 · 안내 · 업로드 버튼 없음. 필터가 켜져 있어도 같은 문구. 이 분기에서는 페이지네이션도 그려지지 않는다 | `features/storage/file-grid/file-grid.tsx:40-42`, `file-list.tsx:39-41` |
| F-087 | 페이지네이션 | 하단 이전/다음 아이콘 버튼 | `totalPages = ceil(total/limit)` 가 2 이상일 때 `page / totalPages` 와 버튼 표시. 경계에서 비활성. 파일 총수만 기준 | `features/storage/file-grid/file-grid.tsx:25,53-65`, `file-list.tsx:22,57-69` |
| F-088 | 업로드 중 파일 표시 | 서버가 `uploadStatus` `preparing`/`uploading` 로 내려준 파일 | 카드 · 행이 `opacity-60 animate-pulse`, 보조 문구 "업로드 중..."(격자) / "업로드 중..."(목록). `failed` 는 "업로드 실패"(격자) / "실패"(목록). 모두 한국어 고정 | `features/storage/file-grid/file-card.tsx:31,72,84-88`, `file-list-row.tsx:31,66,73-76` |

#### 1.6.5 콘텐츠 영역: 격자 카드(`file-card.tsx`)

| ID | 기능 | 일으키는 방법 | 결과 | 근거 |
| --- | --- | --- | --- | --- |
| F-089 | 카드 표시 | (표시) | 폴더는 폴더 아이콘, 이미지 파일은 `thumbnail` 이 있으면 `next/image`(`iconSize` 로 계산한 크기), 그 외는 확장자별 아이콘. 이름 한 줄 말줄임, 파일은 크기(`formatFileSize`) 보조 문구. 선택 시 `border-primary bg-muted`, 드래그 중 `opacity-50` | `features/storage/file-grid/file-card.tsx:29-34,59,68-90` |
| F-090 | 단일 선택 | 카드 클릭(데스크톱) | `select(id)`(기존 선택을 교체) + `setDetailItem`. 폴더도 선택되어 상세 패널에 표시. 격자에서는 클릭으로 다중 선택을 만들 수 없다(Ctrl/Shift 처리 없음). 다중 선택은 `Ctrl/Cmd+A` 로만 가능 | `features/storage/file-grid/file-card.tsx:38-50`, `shared/store/storage-store.ts:99` |
| F-091 | 더블클릭 열기 | 카드 더블클릭(데스크톱, 250ms) | 폴더 → 해당 폴더로 이동. 이미지 파일 → 미리보기(`setPreview(asset, thumbnail)`). 비이미지 파일 → 아무 일 없음 | `features/storage/file-grid/file-card.tsx:51-57` |
| F-092 | 모바일 탭 | 카드 탭(모바일) | 폴더 → 즉시 이동(선택 · 상세 없음). 파일 → 선택 + 상세 시트. 더블탭 동작 없음 | `features/storage/file-grid/file-card.tsx:38-46,51-52` |
| F-093 | 드래그 시작 | 카드를 마우스로 8px 이동 또는 터치로 200ms 누른 뒤(tolerance 5) 이동 | dnd-kit 드래그. 오버레이에 이름만 표시한 사각 박스. 카드 전체가 `button` + `listeners` | `features/storage/file-grid/file-card.tsx:36,63-67`, `widgets/storage/storage-layout.tsx:77-80,392-394` |
| F-094 | 컨텍스트 메뉴 | 카드 우클릭 | 1.6.8 | `features/storage/file-grid/file-card.tsx:62` |

#### 1.6.6 콘텐츠 영역: 목록 행(`file-list-row.tsx`, `file-list.tsx`)

| ID | 기능 | 일으키는 방법 | 결과 | 근거 |
| --- | --- | --- | --- | --- |
| F-095 | 목록 헤더 | (표시) | 이름 · 크기 · 수정일(수정일은 `sm`(640px) 이상만). 앞 두 칸은 빈 자리(전체 선택 체크박스 없음) | `features/storage/file-grid/file-list.tsx:46-52` |
| F-096 | 행 표시 | (표시) | 체크박스 + 아이콘 + 이름 + 크기(폴더는 `-`) + 수정일(`toLocaleDateString`, ko-KR / en-US / ja-JP, 연 · 월 · 일 2자리). 선택 시 `bg-muted` | `features/storage/file-grid/file-list-row.tsx:55-77` |
| F-097 | 체크박스 선택 | 체크박스 클릭 | `toggleSelect(id)`(다중 선택 가능). 행 클릭 전파는 막음. 선택 시 상세 패널은 열지 않는다 | `features/storage/file-grid/file-list-row.tsx:67` |
| F-098 | 행 클릭 | 행 클릭(데스크톱) | `toggleSelect(id)` + `setDetailItem`(클릭할 때마다 선택이 토글되지만 상세는 유지됨). 다중 선택은 체크박스 또는 행을 여러 번 클릭 | `features/storage/file-grid/file-list-row.tsx:34-46` |
| F-099 | 행 더블클릭 | 더블클릭(데스크톱) | F-091 과 같음(폴더 이동 / 이미지 미리보기) | `features/storage/file-grid/file-list-row.tsx:47-52` |
| F-100 | 모바일 탭 | 행 탭(모바일) | 폴더 → 이동. 파일 → 토글 선택 + 상세 시트. 체크박스는 항상 보여 폴더도 체크박스로 선택 가능 | `features/storage/file-grid/file-list-row.tsx:36-41` |
| F-101 | 컨텍스트 메뉴 | 행 우클릭 | 1.6.8. 목록 행은 드래그할 수 없다(`useDraggable` 없음) | `features/storage/file-grid/file-list-row.tsx:63` |

#### 1.6.7 전체 선택 · 키보드 단축키

| ID | 기능 | 일으키는 방법 | 결과 | 근거 |
| --- | --- | --- | --- | --- |
| F-102 | 전체 선택 | `Ctrl+A` / `Cmd+A` | 현재 화면의 모든 항목(폴더 + 현재 페이지 파일) 선택. `preventDefault` 로 브라우저 기본 전체 선택을 막는다 | `widgets/storage/storage-layout.tsx:184,260,266`, `shared/hook/use-keyboard-shortcut.ts:11-22` |
| F-103 | 삭제 단축키 | `Delete` 또는 `Backspace` | 선택 항목이 있으면 삭제 확인 다이얼로그 | `widgets/storage/storage-layout.tsx:254-256,263-264` |
| F-104 | 이름 변경 단축키 | `F2` | 정확히 1개 선택 시 이름 변경 다이얼로그 | `widgets/storage/storage-layout.tsx:257-259,265` |
| F-105 | 선택 해제 단축키 | `Escape` | `clearSelection`(상세 패널도 닫힘) | `widgets/storage/storage-layout.tsx:267` |
| F-106 | 단축키 제외 조건 | - | 입력 · textarea 포커스 중에는 무시. 수식키가 필요 없는 단축키는 Ctrl/Cmd 가 눌리면 무시. 다이얼로그가 열려 있는지는 확인하지 않는다 | `shared/hook/use-keyboard-shortcut.ts:12,15` |
| F-107 | 이미지 미리보기 닫기 | `Escape` | 미리보기 닫기(F-105 와 동시에 실행됨) | `features/storage/image-preview.tsx:21-28` |

#### 1.6.8 컨텍스트 메뉴(`file-context-menu.tsx`)

대상: 격자 카드, 목록 행, 트리 폴더 노드, 트리 파일 노드. 항목은 우클릭한 항목 하나에만 작용한다(다중 선택 중이어도 선택 전체가 아님, 우클릭이 선택을 바꾸지도 않음).

| ID | 메뉴 항목 | 조건 | 결과 | 근거 |
| --- | --- | --- | --- | --- |
| F-108 | 이름 변경 | 항상 | 이름 변경 다이얼로그 | `features/storage/file-context-menu.tsx:29-32` |
| F-109 | 다운로드 | 파일만 | `downloadAsset`. 실패 시 `toast.error(errorNetwork)` | `features/storage/file-context-menu.tsx:21-23,33-38` |
| F-110 | 미리보기 | 이미지 파일만 | `setPreview(asset, thumbnail)` | `features/storage/file-context-menu.tsx:39-44` |
| F-111 | 삭제 | 항상(구분선 아래, destructive 색) | 해당 항목 하나로 삭제 확인 다이얼로그 | `features/storage/file-context-menu.tsx:45-49` |

#### 1.6.9 다이얼로그

| ID | 기능 | 일으키는 방법 | 결과 | 근거 |
| --- | --- | --- | --- | --- |
| F-112 | 폴더 생성 | 트리 "새 폴더" | 제목 "폴더 생성", "폴더 이름" 입력(autoFocus, placeholder "새 폴더"), 취소 / 저장. 저장은 공백 제거 후 빈 값이면 비활성, Enter 로도 제출. 제출하면 곧바로 닫히고(입력 초기화) 현재 폴더(`currentFolderId`)를 부모로 생성 요청. 성공 시 `folders` 쿼리 무효화 | `features/storage/create-folder-dialog.tsx:22-27,43-60`, `widgets/storage/storage-layout.tsx:187,250-252`, `entities/drive/query.ts:55-62` |
| F-113 | 이름 변경 | 컨텍스트 메뉴 · 액션 바 · F2 | 제목 "이름 변경", "새 이름" 입력(초기값 현재 이름, autoFocus), 취소 / 저장. 폴더는 `name`, 파일은 `originalName` 으로 PATCH. 저장하면 곧바로 닫힌다. 저장 버튼은 빈 값이면 비활성이지만 Enter 는 검사 없이 제출한다. 입력은 trim 하지 않는다 | `features/storage/rename-dialog.tsx:24-29,35-45`, `features/storage/rename-form.tsx:17-40` |
| F-114 | 삭제 확인 | 삭제 진입점(F-078, F-103, F-111) | AlertDialog: 제목 "파일 삭제", 설명 `"이름"을(를) 정말로 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.`(여러 개면 이름 자리에 "N개"). 취소 / 삭제 | `features/storage/delete-confirm-dialog.tsx:27-38`, `widgets/storage/storage-layout.tsx:138-140` |
| F-115 | 삭제 실행 | 삭제 확인에서 "삭제" | 다이얼로그 닫고 선택 해제, 항목을 순차로 삭제(폴더 `deleteFolder`, 파일 `deleteAsset`). 실패는 세어 둠. 끝나면 `drive/{userId}` 전체와 용량 쿼리 무효화. 실패가 있으면 `toast.error("N개 중 M개 삭제에 실패했습니다.")`. 2초 뒤 진행 표시 제거 | `widgets/storage/storage-layout.tsx:142-171` |
| F-116 | 삭제 진행 표시 | 삭제 중 | 우하단 패널에 휴지통(pulse) + `삭제 중... (현재/전체)` + destructive 색 진행 막대. 끝나면(`current === total`) 체크 아이콘 + "삭제되었습니다." (실패가 있어도 같은 문구, 5절 S-09) | `widgets/storage/upload-toast.tsx:18-43` |

#### 1.6.10 상세 패널(`file-detail-panel.tsx`)

열림 조건: `detailItem` 이 있을 때(`widgets/storage/storage-layout.tsx:353-360`). 폭 기준: 데스크톱은 우측 고정 `aside`(`hidden md:block w-72`), 모바일(`useMediaQuery('(max-width: 768px)')`)은 우측 Sheet(`w-72`).

| ID | 항목 | 내용 | 근거 |
| --- | --- | --- | --- |
| F-117 | 헤더 | 제목 "상세 정보" + 닫기(X) 버튼. 닫기는 `detailItem` 만 null(선택은 유지) | `features/storage/file-detail-panel.tsx:44-49`, `widgets/storage/storage-layout.tsx:357` |
| F-118 | 미리보기 영역 | 이미지는 `aspect-video` 박스(`next/image fill`). 원본 URL(`assetDetail.url`)이 오면 그것(`unoptimized`), 그 전에는 썸네일. 이미지가 아니면 폴더 · 파일 아이콘(`size-16`, duotone) | `features/storage/file-detail-panel.tsx:33-34,53-64`, `widgets/storage/storage-layout.tsx:123-126` |
| F-119 | 이름 | 가운데 정렬, `break-all` | `features/storage/file-detail-panel.tsx:63` |
| F-120 | 종류 | 폴더면 "폴더", 파일이면 "<확장자 대문자> 파일"(마지막 `.` 뒤, 점이 없으면 파일명 전체 대문자) | `features/storage/file-detail-panel.tsx:32,69-73` |
| F-121 | 크기 | 파일만. `formatFileSize` | `features/storage/file-detail-panel.tsx:74` |
| F-122 | MIME | 파일이고 `mimeType` 이 있을 때. 라벨 "MIME" 고정 | `features/storage/file-detail-panel.tsx:75` |
| F-123 | 공개 전환 | 파일만. "공개 전환" 라벨 옆 아이콘 버튼 클릭 | `isPublic` 반전 PATCH. 공개면 초록 지구본, 비공개면 자물쇠. 성공 시 상세 항목의 `isPublic` 만 로컬 갱신. 버튼에 tooltip · aria-label 없음. 공개 URL 표시나 링크 복사는 없다 | `features/storage/file-detail-panel.tsx:76-87`, `widgets/storage/storage-layout.tsx:128-136` |
| F-124 | 생성일 · 수정일 | 둘 다 | `toLocaleDateString` 에 연 · 월(long) · 일 · 시 · 분 옵션, 로케일별 ko-KR / en-US / ja-JP | `features/storage/file-detail-panel.tsx:36-39,88-89` |
| F-125 | ID | 둘 다. 라벨 "ID" 고정 | `features/storage/file-detail-panel.tsx:90` |
| F-126 | 상세 패널에 없는 것 | - | 다운로드 · 이름 변경 · 삭제 · 링크 복사 · 미리보기 열기 버튼이 없다. 이 동작은 액션 바 · 컨텍스트 메뉴로만 가능 | `features/storage/file-detail-panel.tsx` 전체 |

#### 1.6.11 업로드

| ID | 기능 | 일으키는 방법 | 결과 | 근거 |
| --- | --- | --- | --- | --- |
| F-127 | 파일 선택 업로드 | 업로드 버튼(F-083) | 선택한 파일 배열을 `handleUpload` 로 전달 | `widgets/storage/storage-layout.tsx:379-389` |
| F-128 | 드롭존 업로드 | OS 파일을 콘텐츠 영역(브레드크럼 아래)으로 드래그 앤 드롭 | 드래그 중 `bg-background/90` + 점선 테두리 + 구름 아이콘 + "여기에 파일을 놓으세요" 오버레이. 놓으면 `handleUpload`. 드롭 후 폴더 구조는 보존하지 않는다 | `features/storage/drop-zone.tsx:12-43`, `widgets/storage/storage-layout.tsx:334` |
| F-129 | 업로드 전 검증 | 업로드 시작 시 파일마다 | 크기 > `NEXT_PUBLIC_MAX_UPLOAD_SIZE_BYTES`(기본 100GiB) → "파일 크기가 업로드 제한을 초과했습니다.", 0바이트 → "빈 파일은 업로드할 수 없습니다.", 차단 확장자(`.exe .bat .cmd .scr .msi .pif .vbs .js .ps1 .sh .com .jar .dll .wsf .hta .cpl .reg`) → "허용되지 않는 확장자입니다." 모두 `toast.error` 후 해당 파일 건너뜀 | `entities/drive/upload.ts:4-32`, `widgets/storage/storage-layout.tsx:204-216` |
| F-130 | 업로드 큐 · 동시성 | 업로드 시작 | 파일마다 `crypto.randomUUID()` id 로 큐 항목(`pending`) 추가, 동시 5개까지 실행(`MAX_CONCURRENT_UPLOADS = 5`), 끝나면 다음 항목 | `widgets/storage/storage-layout.tsx:193-202,218-245` |
| F-131 | 업로드 절차 | 항목 실행 | (1) 브라우저에서 SHA-256 계산(`file.arrayBuffer()` 로 전체 읽기) (2) `POST {API}/api/drive/assets/prepare`(이름 · MIME · 크기 · 폴더 · 해시) (3) XHR 로 `POST {UPLOAD_SERVER}/upload`(FormData: file · assetId · s3Key · uploadToken), 진행률 이벤트로 0~100 갱신 | `entities/drive/upload.ts:41-105` |
| F-132 | 업로드 성공 | 완료 | 항목 `done`, `toast.success("업로드가 완료되었습니다.")`, 파일 · 용량 쿼리 무효화 | `widgets/storage/storage-layout.tsx:228-233` |
| F-133 | 업로드 실패 | 오류 | 항목 `error`, `toast.error(번역된 서버 오류 또는 원문 메시지)`, 파일 쿼리 무효화. 용량 쿼리는 무효화하지 않음 | `widgets/storage/storage-layout.tsx:234-238`, `entities/drive/error.ts:23-33` |
| F-134 | 업로드 진행 패널 | 큐에 항목이 있을 때 | 우하단 고정(`bottom-4 right-4 z-50 w-80`) 패널. 제목 "업로드". 항목마다 파일명 + 상태(완료 체크 / 실패 X 아이콘) + 진행 중이면 막대(%). `pending` 상태는 파일명만 보인다. 완료 · 실패 항목에 개별 X 버튼, 완료 항목이 하나라도 있으면 상단 X 로 완료 항목 일괄 제거. 자동으로 사라지지 않는다. 실패 사유는 패널에 표시되지 않는다(토스트에만, 토스트는 안 보임) | `widgets/storage/upload-toast.tsx:45-75`, `shared/store/storage-store.ts:7-13,122-133` |
| F-135 | 삭제 · 업로드 패널 공존 | 동시 진행 | 같은 패널에 삭제 블록과 업로드 블록을 위아래로 표시 | `widgets/storage/upload-toast.tsx:16-22,45` |

#### 1.6.12 다운로드 · 이미지 미리보기

| ID | 기능 | 일으키는 방법 | 결과 | 근거 |
| --- | --- | --- | --- | --- |
| F-136 | 다운로드 | 액션 바 · 컨텍스트 메뉴(파일) | 브라우저에서 `GET {API}/api/drive/assets/{id}`(쿠키 포함)로 `url`, `originalName` 을 받아 `<a download>` 를 만들어 클릭. `url` 이 `/api/` 로 시작하면 API 도메인을 붙임. 앵커는 DOM 에 붙이지 않는다. 실패 시 `toast.error(errorNetwork)` | `entities/drive/download.ts:3-22` |
| F-137 | 이미지 미리보기 열기 | 이미지 더블클릭(F-091, F-099), 컨텍스트 메뉴 "미리보기" | 전체 화면 포털(`z-[100]`, 검정 80% 배경). 썸네일을 먼저 보이고(`previewAsset.thumbnail`) 원본 URL(`getAssetDetail`)이 오면 교체. 둘 다 없으면 `/favicon.ico` | `features/storage/image-preview.tsx:12-32,34-61` |
| F-138 | 미리보기 닫기 | 배경 클릭, X 버튼, `Escape` | `setPreview(null, null)`. 콘텐츠 클릭은 닫지 않음. 파일명을 하단에 표시. 모바일은 `h-dvh w-dvw` 전체, `md` 이상은 최대 90dvh/90dvw | `features/storage/image-preview.tsx:35-44,58` |
| F-139 | 이전/다음 · 확대 | - | 없음(단일 이미지 보기만) | `features/storage/image-preview.tsx` 전체 |

#### 1.6.13 드래그 이동(dnd-kit)

| ID | 기능 | 일으키는 방법 | 결과 | 근거 |
| --- | --- | --- | --- | --- |
| F-140 | 이동 | 격자 카드(파일 · 폴더)를 트리의 폴더 노드로 드롭 | 파일 → `PATCH assets/{id} {folderId}`, 폴더 → `PATCH folders/{id} {parentId}`. 성공 시 `toast.success("이동되었습니다.")` + `drive/{userId}` 전체 무효화. 실패는 `toast.error`(순환 참조 · 이름 중복 등 번역 문구) | `widgets/storage/storage-layout.tsx:85-106`, `entities/drive/query.ts:91-107` |
| F-141 | 이동 범위의 한계 | - | 드래그 가능: 격자 카드만(목록 행 · 트리 노드는 불가). 드롭 가능: 트리 폴더 노드만(루트, 브레드크럼, 콘텐츠 폴더 카드는 드롭 대상이 아니라 루트로 이동할 방법이 없음). 모바일은 트리가 Sheet 안이라 현실적으로 이동 불가 | `features/storage/file-grid/file-card.tsx:36`, `file-list-row.tsx`(useDraggable 없음), `features/storage/file-tree/tree-node.tsx:25`, `widgets/storage/storage-layout.tsx:98-99` |

#### 1.6.14 스토어 정리: 폴더 이동 시 초기화

폴더를 바꾸면(`setCurrentFolderId`) 선택 · 상세 · 페이지가 초기화된다. 정렬 · 필터 · 보기 모드 · 확대는 유지된다. 정렬 · 필터 변경은 페이지만 1로 되돌리고 선택은 유지한다. 페이지 변경(`setPage`)은 선택을 유지한다(`shared/store/storage-store.ts:78,90-93,96`).

### 1.7 마이페이지(`/mypage`)

| ID | 기능 | 일으키는 방법 | 결과 | 근거 |
| --- | --- | --- | --- | --- |
| F-150 | 프로필 요약 | (표시) | 아바타 `size-20`(이미지 없으면 이름 첫 글자), 이름(`h1`), 이메일 | `features/mypage/profile-card.tsx:41-50` |
| F-151 | 프로필 수정 카드 | (표시) | 제목 "프로필 수정", 설명, 이름 입력(수정 가능), 이메일 입력(비활성), 저장 버튼 | `features/mypage/profile-card.tsx:54-72` |
| F-152 | 이름 저장 | 저장 클릭 | 변경이 있고 공백이 아닐 때만(`isDirty`) 활성. `updateUser({name: trim})` → `toast.success("이름이 변경되었습니다.")`, 실패 시 `toast.error(errorUnknown)`. 저장 중 버튼 "..." 표시. Enter 키 제출은 없음(폼 아님) | `features/mypage/profile-card.tsx:24-37,68-70` |
| F-153 | 프로필 사진 · 비밀번호 · 계정 삭제 | - | 없음 | `features/mypage/profile-card.tsx` 전체 |
| F-154 | 로딩 스켈레톤 | Suspense 폴백 | 아바타 원 · 텍스트 · 입력 2개 · 버튼 모양 | `features/mypage/mypage-loading.tsx:3-21` |

### 1.8 공통 UI 컴포넌트가 가진 동작(`shared/ui`)

| ID | 컴포넌트 | 동작 | 근거 |
| --- | --- | --- | --- |
| F-160 | Tooltip | `TooltipProvider` 는 `StorageLayout` 안에서만 감싼다. 기본 지연 0ms. `ActionBar`, `ViewToggle` 이 사용. 헤더 · 랜딩 · 마이페이지에는 provider 가 없어 거기서 쓰면 오류가 난다(현재 쓰지 않음) | `shared/ui/tooltip.tsx:8-10`, `widgets/storage/storage-layout.tsx:281` |
| F-161 | Dialog / AlertDialog / Sheet | Radix. 닫기 X 버튼의 sr-only 문구 "Close" 가 영어 고정 | `shared/ui/dialog.tsx:58-65`, `shared/ui/sheet.tsx:61-68` |
| F-162 | Breadcrumb | `BreadcrumbLink` 는 `<a>` 이지만 `href` 없이 `onClick` 으로 이동 | `shared/ui/breadcrumb.tsx:25-35`, `widgets/storage/storage-layout.tsx:303,315-317` |
| F-163 | ScrollArea | 직접 `@radix-ui/react-scroll-area` import(`radix-ui` 통합 패키지와 별개 의존성). 트리 · 상세 패널에서만 사용 | `shared/ui/scroll-area.tsx:4`, `features/storage/file-tree/file-tree.tsx:30`, `file-detail-panel.tsx:42` |
| F-164 | 쓰이지 않는 UI | `Badge`, `AvatarGroup`, `AvatarBadge`, `BreadcrumbEllipsis`, `SheetHeader` 등은 정의만 있다 | `grep` 결과 앱 코드 import 없음 |

---

## 2. 반응형 분기

폭별 동작은 두 방식이 섞여 있다. CSS 는 Tailwind 기본 `min-width` 분기이고, JS 는 `useMediaQuery('(max-width: 768px)')` 다.

| 기준 폭 | 방식 | 대상 | 동작 | 근거 |
| --- | --- | --- | --- | --- |
| `max-width: 768px`(JS, "모바일") | `useIsMobile()` / `useMediaQuery` | 카드 · 목록 행 클릭 | 폴더 탭은 즉시 이동, 파일 탭은 선택 + 상세. 더블클릭 열기 비활성(F-092, F-100) | `shared/hook/use-media-query.ts:16`, `features/storage/file-grid/file-card.tsx:24,38-57`, `file-list-row.tsx:23,34-53` |
| `max-width: 768px`(JS) | `useMediaQuery` | 상세 패널 | 데스크톱 aside 대신 우측 Sheet(`open` 항상 true, 닫으면 `onClose`) | `features/storage/file-detail-panel.tsx:27,96-104` |
| `md`(768px, CSS) | `hidden md:block` | 트리 aside | 768px 이상에서만 보임(폭 `w-64`) | `widgets/storage/storage-layout.tsx:284` |
| `md` 미만(CSS) | `md:hidden` | 트리 열기 FAB + 좌측 Sheet | 좌하단 버튼 → Sheet 로 트리 | `widgets/storage/storage-layout.tsx:286-295` |
| `md`(CSS) | `hidden md:block` | 상세 aside | 768px 이상에서만 aside 레이아웃(JS 분기와 함께 쓰여 모바일은 Sheet) | `features/storage/file-detail-panel.tsx:106` |
| `md`(CSS) | `md:h-auto md:max-h-[90dvh] md:w-auto md:max-w-[90dvw]` | 이미지 미리보기 | 모바일은 `h-dvh w-dvw` 전체 화면, `md` 이상은 이미지 크기에 맞춤 | `features/storage/image-preview.tsx:37` |
| `md`(CSS) | `md:flex md:flex-col` | 로딩 스켈레톤 트리 | 768px 이상에서만 | `features/storage/storage-loading.tsx:6` |
| `sm`(640px, CSS) | `hidden sm:block` | 목록의 수정일 열(헤더 · 행) | 640px 미만에서 숨김 | `features/storage/file-grid/file-list.tsx:51`, `file-list-row.tsx:77` |
| `sm` | `sm:text-6xl`, `sm:text-3xl`, `sm:grid-cols-2` | 랜딩 제목 · 기능 그리드 | Hero 제목 4xl → 6xl, 기능 제목 2xl → 3xl, 카드 1열 → 2열 | `features/landing/hero-section.tsx:24`, `feature-section.tsx:36,39` |
| `lg`(1024px, CSS) | `hidden ... lg:flex` | 로그인 좌측 소개 패널 | 1024px 이상에서만 | `features/auth/auth-sidebar.tsx:9` |
| `lg` | `lg:grid-cols-3` | 랜딩 기능 카드 | 3열 | `features/landing/feature-section.tsx:39` |

주의: JS "모바일" 은 768px 이하(포함)이고 CSS `md` 는 768px 이상(포함)이라, 폭이 정확히 768px 이면 두 기준이 동시에 참이 된다(트리 aside 가 보이면서 카드는 모바일 동작, 상세는 Sheet). SSR 에서 `useMediaQuery` 의 서버 스냅샷은 `false` 라 모바일 첫 하이드레이션에서 데스크톱 구조로 시작했다가 바뀐다(`shared/hook/use-media-query.ts:11-13`).

헤더 · 툴바에는 폭별 접힘 처리가 없다(툴바는 한 줄 고정, 브레드크럼은 `flex-wrap`).

---

## 3. i18n

### 3.1 구조

- 지원 로케일 `ko`, `en`, `jp`. 사전은 `shared/i18n/{ko,en,jp}.ts`, 타입은 `shared/i18n/type.ts`(키 115개, 함수형 문구 5개: `selectedCount`, `detailFileType`, `deleteConfirmDescription`, `deleting`, `deletePartialFail`). 세 사전은 키가 같다(키 이름 diff 일치, `tests/shared/i18n/completeness.test.ts` 도 존재).
- 사용법: 클라이언트 컴포넌트에서 `const { t, locale, setLocale } = useT()` 후 `t.키` 또는 `t.키(인자)`. 서버 컴포넌트에서 번역을 쓰는 곳은 없다(`LocaleResolver` 는 provider 만 제공). `features/landing/feature-section.tsx` 와 `features/storage/view-toggle.tsx` 는 키 이름을 데이터로 들고 `t[키]` 로 조회한다.
- 키가 쓰이는 방식: 서버가 쿠키로 정한 로케일을 `serverLocale` 로 주고, 클라이언트는 모듈 전역 `cachedLocale` + `useSyncExternalStore` 로 구독한다. `setLocale` 은 쿠키를 쓰고 구독자에게 알린다. 날짜 로케일은 `locale === 'jp' ? 'ja-JP' : locale === 'en' ? 'en-US' : 'ko-KR'` 를 두 파일이 각각 계산한다(`features/storage/file-detail-panel.tsx:36`, `file-grid/file-list-row.tsx:55`).
- 쿠키 이름 `storage-locale` 이 `proxy.ts:4`, `shared/i18n/index.ts:9`, `shared/provider/locale-resolver.tsx:11` 세 곳에 따로 적혀 있다.
- 서버 헬퍼 `getServerLocale`, `setServerLocale`(`shared/i18n/server.ts`)은 호출처가 없다.

### 3.2 키가 아닌 하드코딩 문구 전체

| 파일:줄 | 문구 | 언어 | 비고 |
| --- | --- | --- | --- |
| `app/layout.tsx:13` | `빠르고 안전한 클라우드 스토리지. 파일을 한 곳에서 깔끔하게 관리하세요.` | ko | 메타 description |
| `app/layout.tsx:16` | `빠르고 안전한 클라우드 스토리지` | ko | OG description |
| `app/layout.tsx:18` | `ko_KR` | - | OG locale 고정 |
| `app/layout.tsx:12,15` | `Storage` | en | 제목 · OG 제목(브랜드) |
| `app/error.tsx:7` | `오류가 발생했습니다` | ko | |
| `app/error.tsx:8` | `알 수 없는 오류` | ko | `error.message` 가 비었을 때 |
| `app/error.tsx:9` | `다시 시도` | ko | |
| `app/not-found.tsx:6` | `404` | - | |
| `app/not-found.tsx:7` | `페이지를 찾을 수 없습니다` | ko | |
| `app/not-found.tsx:9` | `홈으로` | ko | |
| `features/storage/file-grid/file-card.tsx:87` | `업로드 중...` / `업로드 실패` | ko | |
| `features/storage/file-grid/file-list-row.tsx:75` | `업로드 중...` / `실패` | ko | |
| `features/header/locale-dropdown.tsx:11-13` | `한국어` / `English` / `日本語` | 각 언어 | 의도된 자국어 표기. 같은 맵이 `features/header/user-dropdown.tsx:23-25` 에도 중복 |
| `widgets/header/app-header.tsx:16,18` | `B`, `Storage` | en | 로고 글리프 · 브랜드 |
| `features/auth/auth-sidebar.tsx:11,12` | `B`, `Storage` | en | |
| `features/auth/login-form.tsx:25,29` | `GitHub`, `Google` | en | 브랜드명 |
| `features/storage/file-detail-panel.tsx:75` | `MIME` | en | 라벨 |
| `features/storage/file-detail-panel.tsx:90` | `ID` | en | 라벨 |
| `features/storage/create-folder-dialog.tsx:59` | `...` | - | 저장 중 표시 |
| `features/storage/rename-form.tsx:38` | `...` | - | 저장 중 표시 |
| `features/mypage/profile-card.tsx:69` | `...` | - | 저장 중 표시 |
| `shared/ui/dialog.tsx:62,88` | `Close` | en | sr-only 및 `showCloseButton` 푸터 |
| `shared/ui/sheet.tsx:65` | `Close` | en | sr-only |
| `shared/ui/breadcrumb.tsx:67` | `More` | en | sr-only(미사용 컴포넌트) |
| `entities/drive/download.ts:6,11` | `Failed to get asset detail` | en | 내부 오류 객체. 화면에는 `errorNetwork` 로 대체됨 |
| `entities/drive/upload.ts:90-101` | `Upload failed ...`, `Upload failed`, `Failed to parse server response`, `Network error` | en | `UPLOAD_FAILED` 등은 `ERROR_MESSAGE_MAP` 에 없어 `getDriveErrorMessage` 가 이 영어 원문을 그대로 토스트에 쓴다 |
| `app/sitemap.ts:5,11` | `https://storage.gumyo.net` | - | 도메인 하드코딩 |

아이콘 버튼에 접근성 이름이 없는 곳(문구 자체가 없음): 로케일 아이콘 버튼, 사용자 아바타 버튼, 보기 전환 2개, 정렬 · 필터 버튼, 확대/축소 이외의 툴바 버튼, 페이지네이션 이전/다음, 상세 패널 닫기 · 공개 전환, 업로드 패널 X 버튼, 모바일 트리 FAB, 미리보기 X 버튼.

### 3.3 사용되지 않는 키(17개)

`password`, `loginLoading`, `register`, `registerSubtitle`, `registerLoading`, `confirmPassword`, `noAccount`, `hasAccount`, `namePlaceholder`, `exportZip`, `deleteFile`, `errorLoginFailed`, `errorRegisterFailed`, `publicFile`, `privateFile`, `previousPage`, `nextPage`. 검색 방법: `t.키` 와 `'키'` 문자열을 앱 코드(i18n 제외)에서 찾아 0건(정규식 스크립트, 동적 조회 `t[...]` 는 landing · view-toggle 두 곳이며 이 키들은 해당 목록에 없음).

---

## 4. 상태 관리

### 4.1 zustand 스토어(`shared/store/storage-store.ts`, 137줄)

단일 전역 스토어 `useStorageStore`. 소비자는 거의 모두 `useStorageStore()` 를 인자 없이 호출해 스토어 전체를 구독한다(선택자 없음).

| 상태 | 액션 | 설명 | 비고 |
| --- | --- | --- | --- |
| `currentFolderId` | `setCurrentFolderId(id)` | 현재 폴더(null 은 루트). 호출 시 선택 · 상세 해제, page 1 | URL 과 동기화되지 않음. 새로고침 · 뒤로가기로 복원 불가 |
| `viewMode` (`grid`/`list`) | `setViewMode` | 보기 모드 | 저장 안 함 |
| `zoomLevel` (1~5) | `setZoomLevel` | 격자 크기 | `localStorage['storage-zoom-level']` 에 저장. 초기값 읽기는 스토어 생성 시점(서버 · 클라이언트 값이 다를 수 있음) |
| `sortField` / `sortOrder` | `setSortField`, `setSortOrder` | 정렬 | 변경 시 page 1. 저장 안 함 |
| `mimeFilter` | `setMimeFilter` | MIME 접두어 필터 | 변경 시 page 1. 저장 안 함 |
| `page` | `setPage` | 현재 페이지 | 폴더 · 정렬 · 필터 변경 시 1 |
| `selectedIds` (`Set<string>`) | `select`, `toggleSelect`, `selectAll`, `clearSelection`, `isSelected` | 선택 id. 폴더는 uuid 문자열, 파일은 `String(number)` | `clearSelection` 은 `detailItem` 도 null |
| `detailItem` | `setDetailItem` | 상세 패널 대상 | 항목의 복사본을 들고 있어 이름 변경 후 갱신되지 않음(S-11) |
| `previewAsset`, `previewUrl` | `setPreview(asset, url)` | 이미지 미리보기 대상 | `previewUrl` 은 쓰이지 않고 `previewAsset` 만 읽힘(`features/storage/image-preview.tsx:13`) |
| `deleteTarget` | `setDeleteTarget` | 삭제 확인 대상 목록 | |
| `renameTarget` | `setRenameTarget` | 이름 변경 대상 | |
| `uploadQueue` (`id, fileName, progress, status, error?`) | `addUpload`, `updateUploadProgress`, `updateUploadStatus`, `removeUpload`, `clearCompletedUploads` | 업로드 진행 목록 | `status`: `pending`/`uploading`/`done`/`error`. `error` 필드는 쓰이지 않음 |
| `deleteProgress` (`current,total,failed`) | `setDeleteProgress` | 삭제 진행 | |

### 4.2 읽고 쓰는 컴포넌트

| 컴포넌트 | 읽기 | 쓰기 |
| --- | --- | --- |
| `widgets/storage/storage-layout.tsx` | 거의 전부(`store` 객체 전체) | `setCurrentFolderId`, `selectAll`, `clearSelection`, `setDeleteTarget`, `setDeleteProgress`, `setRenameTarget`, `setDetailItem`, `addUpload`, `updateUploadStatus`, `updateUploadProgress` |
| `widgets/storage/upload-toast.tsx` | `uploadQueue`, `deleteProgress` | `removeUpload`, `clearCompletedUploads` |
| `features/storage/view-toggle.tsx` | `viewMode`, `zoomLevel`, `sortField`, `sortOrder`, `mimeFilter` | `setViewMode`, `setZoomLevel`, `setSortField`, `setSortOrder`, `setMimeFilter` |
| `features/storage/action-bar.tsx` | `selectedIds` | `clearSelection`, `setDeleteTarget`, `setRenameTarget` |
| `features/storage/file-grid/file-grid.tsx` | `zoomLevel`, `page` | `setPage` |
| `features/storage/file-grid/file-list.tsx` | `page` | `setPage` |
| `features/storage/file-grid/file-card.tsx` | `isSelected`, `zoomLevel` | `select`, `setDetailItem`, `setPreview` |
| `features/storage/file-grid/file-list-row.tsx` | `isSelected` | `toggleSelect`, `setDetailItem`, `setPreview` |
| `features/storage/file-tree/file-tree.tsx` | `currentFolderId` | `setCurrentFolderId` |
| `features/storage/file-tree/tree-node.tsx` | `currentFolderId` | `setCurrentFolderId` |
| `features/storage/file-tree/tree-file-node.tsx` | `isSelected` | `select`, `setDetailItem` |
| `features/storage/file-context-menu.tsx` | - | `setDeleteTarget`, `setRenameTarget`, `setPreview` |
| `features/storage/rename-dialog.tsx` | `renameTarget` | `setRenameTarget` |
| `features/storage/image-preview.tsx` | `previewAsset` | `setPreview` |

그 밖의 상태: 서버 상태는 TanStack Query(키 `['drive', userId, ...]`, `entities/drive/query-options.ts:5-14`), 폼 · 다이얼로그 로컬 상태는 `useState`(`createFolderOpen`, `dragItem`, 이름 입력, 트리 `isExpanded`, 드롭존 `isDragging`). 인증은 `AuthContext`(better-auth 세션), 로케일은 `I18nContext`.

테스트: `tests/shared/store/storage-store.test.ts`, `tests/features/storage/storage-store.test.ts` 가 스토어를 검증한다(두 파일). `bun test` 기준선 102 pass.

---

## 5. 의심점 (지금도 동작하지 않거나 이상해 보이는 것, 고치지 않음)

심각도는 재디자인에서 영향도 기준 임의 분류다. "확정"은 코드만으로 확인된 것, "미확인"은 실행해 봐야 알 수 있는 것.

| ID | 구분 | 내용 | 근거 |
| --- | --- | --- | --- |
| S-01 | 확정 | `<Toaster />` 가 없어 모든 `toast.*` 가 화면에 나오지 않는다. 영향: 업로드 성공 · 실패, 업로드 전 검증 오류, 폴더 생성 · 이름 변경 · 이동 성공, 이름 중복 · 순환 이동 · 쿼터 초과 오류, 삭제 부분 실패, 다운로드 실패, 로그아웃 실패, 프로필 저장 결과. 호출처 17곳: `widgets/storage/storage-layout.tsx:168,214,230,236`, `features/storage/file-context-menu.tsx:22`, `features/storage/action-bar.tsx:32`, `features/mypage/profile-card.tsx:31,33`, `entities/drive/query.ts:32,59,68,77,86,95,104,113`, `shared/provider/auth-provider.tsx:32` | `grep Toaster` 0건. 재디자인에서 Toaster 를 넣으면 이 모두가 처음으로 보인다(동작 변경) |
| S-02 | 확정 | 공개 전환 성공 토스트가 "이름이 변경되었습니다."(`renameSuccess`)로 나간다. `useUpdateAsset` 의 `onSuccess` 가 항상 이 문구를 쓰기 때문(Toaster 가 생기면 노출됨) | `entities/drive/query.ts:82-89`, `widgets/storage/storage-layout.tsx:132-135` |
| S-03 | 확정 | SSR prefetch 한 파일 목록이 클라이언트 쿼리와 키가 달라 쓰이지 않는다. prefetch 는 `{folderId:'root', page:1, limit:100, sort:'created', order:'desc'}`, 콘텐츠 쿼리는 `limit:20`, 트리 쿼리는 `limit:100, sort:'name', order:'asc'`. 폴더 목록과 용량은 키가 같아 유효 | `features/storage/storage-content.tsx:17`, `widgets/storage/storage-layout.tsx:109,112-119`, `entities/drive/query-options.ts:11` |
| S-04 | 확정 | 목록 모드에는 전체 선택 체크박스가 없고, 격자 모드에서는 클릭으로 다중 선택을 만들 수 없다(`select` 가 교체). 다중 선택 수단은 목록 체크박스와 `Ctrl/Cmd+A` 뿐. 모바일 격자는 폴더를 탭하면 이동해 폴더를 선택할 방법이 컨텍스트 메뉴(길게 누르기, 미확인)뿐 | `shared/store/storage-store.ts:99`, `features/storage/file-grid/file-card.tsx:38-50`, `file-list.tsx:46-52` |
| S-05 | 확정 | 선택 개수와 실제 선택 항목이 어긋날 수 있다. 액션 바는 `selectedIds.size`(스토어 전체)를 보여주지만 삭제 · 이름 변경 · 다운로드 대상은 현재 화면의 `items` 와 교집합이다. 페이지 · 정렬 · 필터를 바꿔도 선택이 유지되어, 화면 밖 항목이 "N개" 에 포함된다 | `features/storage/action-bar.tsx:26-27,48`, `shared/store/storage-store.ts:90-96`, `widgets/storage/storage-layout.tsx:185` |
| S-06 | 확정 | 컨텍스트 메뉴의 삭제 · 이름 변경 · 다운로드는 우클릭한 항목 하나에만 적용된다. 다중 선택 중 선택 항목이 아닌 것을 우클릭해도 선택은 바뀌지 않아 사용자가 의도한 대상과 다를 수 있다 | `features/storage/file-context-menu.tsx:29-49` |
| S-07 | 확정 | 목록 모드 행 클릭은 선택을 토글한다. 이미 선택된 행을 다시 클릭하면 선택만 풀리고 상세 패널은 남는다. 선택된 행을 더블클릭하면 첫 클릭에서 선택이 풀린다 | `features/storage/file-grid/file-list-row.tsx:34-46`, `shared/hook/use-double-click.ts:13-24` |
| S-08 | 확정 | 마지막 페이지의 항목을 모두 지우면 `page` 가 그대로라 빈 상태가 되고, 빈 상태 분기가 먼저 반환돼 페이지네이션이 그려지지 않아 이전 페이지로 돌아갈 수 없다(폴더 이동 · 정렬 · 필터 변경으로만 복구) | `features/storage/file-grid/file-grid.tsx:40-42,53`, `file-list.tsx:39-41,57` |
| S-09 | 확정 | 삭제가 일부 실패해도 진행 패널은 완료 시 "삭제되었습니다." 로 표시한다(실패 수는 토스트에만, 토스트 미표시). 삭제는 순차 실행이고 인증 만료(`UNAUTHORIZED`)를 리다이렉트로 처리하지 않는다. 현재 폴더 자체를 삭제해도 `currentFolderId` 를 바꾸지 않는다 | `widgets/storage/upload-toast.tsx:18,31`, `widgets/storage/storage-layout.tsx:142-171` |
| S-10 | 확정 | 폴더 목록은 파일 페이지네이션과 무관하게 모든 페이지에서 전부 반복 표시된다. MIME 필터 · 정렬도 폴더에는 적용되지 않는다 | `widgets/storage/storage-layout.tsx:111,179-182` |
| S-11 | 확정 | 상세 패널은 항목의 복사본(`detailItem`)을 표시한다. 이름 변경 · 서버 갱신 후에도 패널의 이름 · 값이 갱신되지 않는다(공개 전환만 로컬로 수동 갱신) | `shared/store/storage-store.ts:111-112`, `features/storage/rename-dialog.tsx:24-29`, `widgets/storage/storage-layout.tsx:134` |
| S-12 | 확정(레이아웃) | 중앙 콘텐츠 컬럼과 `DropZone` 에 `overflow` 지정이 없다. 최상위 컨테이너는 `h-[calc(100svh-2.25rem)]` 고정이라, 항목이 많으면 콘텐츠가 컨테이너를 넘쳐 문서(window) 스크롤이 생기고 `VirtualScroll` · `GoToTop` 이 /storage 에서 쓰일 수 있다. 의도한 패널별 스크롤이 아니다 | `widgets/storage/storage-layout.tsx:283,297,334`, `features/storage/drop-zone.tsx:34` (실제 화면은 미확인) |
| S-13 | 확정 | `TreeNode` 가 접힌 상태에서도 하위 폴더 · 파일 쿼리를 마운트 즉시 날린다. 폴더 수만큼 요청이 생기고(파일은 limit 100), 트리에 루트 파일은 최대 100개만 나온다 | `features/storage/file-tree/tree-node.tsx:27-28`, `widgets/storage/storage-layout.tsx:109` |
| S-14 | 확정 | 모바일 트리 Sheet 안에서 폴더를 열려면 더블탭(250ms)이 필요하다(`TreeNode` 의 `useDoubleClick` 이 모바일 분기를 모름). 한 번 탭하면 펼침만 된다. 이동해도 Sheet 가 닫히지 않는다. 모바일에서 드래그 이동은 불가 | `features/storage/file-tree/tree-node.tsx:32-35`, `widgets/storage/storage-layout.tsx:286-295` |
| S-15 | 확정 | 드래그 이동으로 루트(홈)로 옮길 수 없다. 드롭 대상은 트리 폴더 노드뿐이고 루트 · 브레드크럼 · 콘텐츠 폴더 카드는 드롭 대상이 아니다. 목록 모드에서는 드래그 자체가 없다 | `features/storage/file-tree/tree-node.tsx:25`, `widgets/storage/storage-layout.tsx:98-99` |
| S-16 | 확정 | `ProfileCard` 의 `name` 상태가 첫 렌더의 `user?.name ?? ''` 로 한 번만 초기화된다. 세션이 클라이언트에서 늦게 도착하면(첫 렌더 `user` 가 null) 입력이 빈 값으로 남고 `isDirty` 가 참이 되어 저장 버튼이 활성화될 수 있다. 실제 발생 여부는 세션 캐시 상태에 따라 다르므로 실행 확인 필요 | `features/mypage/profile-card.tsx:16-24`, `shared/provider/auth-provider.tsx:19-25` (미확인) |
| S-17 | 확정 | `/mypage` 는 비로그인 접근을 막지 않는다(빈 화면). `/login` 은 로그인 사용자의 접근을 막지 않는다 | F-002, F-006 |
| S-18 | 확정 | 랜딩 Hero 의 "회원가입" 이 `/login` 으로 가고, `/register` 도 `/login` 으로 redirect 된다. 이메일 가입이 없고 소셜 로그인뿐인데 `register` 계열 번역 키 · "비밀번호" 키가 남아 있다 | `features/landing/hero-section.tsx:36-38`, `shared/i18n/ko.ts:19-25` |
| S-19 | 확정 | 랜딩이 "빠른 검색(파일명, 확장자로 검색)", "엔드투엔드 암호화" 를 소개하지만 앱에 검색 UI 는 없다. ZIP 내보내기(`exportZip`), 링크 복사, 공개 URL 표시도 없다 | `shared/i18n/ko.ts:41-48,67`, `grep clipboard` 0건 |
| S-20 | 확정 | 헤더의 `AuthProvider.isLoading` 이 쓰이지 않아 세션 로딩 중 로그인 사용자에게도 로케일 메뉴가 먼저 나오고 곧 사용자 메뉴로 바뀐다(깜빡임) | `widgets/header/app-header.tsx:9,20` |
| S-21 | 확정 | `useKeyboardShortcut` 의 `Escape` 와 `ImagePreview` 의 `Escape` 가 동시에 실행돼 미리보기를 닫으면 선택 · 상세 패널도 함께 닫힌다. 다이얼로그가 열려 있어도 단축키가 동작하는지(다이얼로그 Esc 가 선택까지 지우는지)는 미확인 | `widgets/storage/storage-layout.tsx:262-268`, `features/storage/image-preview.tsx:21-28` |
| S-22 | 확정 | `RenameForm` 의 Enter 는 빈 값 · 진행 중 검사 없이 제출하고 값을 trim 하지 않는다(저장 버튼은 검사함). 폴더 생성은 trim 한다 | `features/storage/rename-form.tsx:29,37` |
| S-23 | 확정 | `useKeyboardShortcut([...])` 의 배열이 렌더마다 새로 만들어져 effect 가 매 렌더 리스너를 재등록한다. `GoToTop` 도 `window.onscroll` 을 매 렌더 재할당한다 | `shared/hook/use-keyboard-shortcut.ts:26`, `shared/ui/go-to-top.tsx:12-17` |
| S-24 | 확정 | `ImagePreview` 의 로딩 분기 `isLoading && !src` 는 `src` 가 항상 truthy(`/favicon.ico` 폴백)라 도달하지 않는다. 미리보기 쿼리 키가 인라인 `['drive','preview',id]` 로 `DRIVE_QUERY_KEY` 와 다르다 | `features/storage/image-preview.tsx:15-18,32,46` |
| S-25 | 확정 | `formatFileSize` 는 2MiB 미만을 KB(`2048.0 KB` 까지)로, 1GiB 미만을 MB 로 표시한다. 테스트가 이 동작을 고정하고 있어 의도된 것으로 보이나 일반적 단위 전환과 다르다 | `shared/util/format-file-size.ts:2`, `tests/shared/util/format-file-size.test.ts:19-27` |
| S-26 | 확정 | 업로드 시 해시 계산이 `file.arrayBuffer()` 로 파일 전체를 메모리에 올린다. 업로드 제한 기본값은 100GiB 라 큰 파일에서 실패할 수 있다(실제 한계는 미확인). 해시 실패는 `errorUnknown` 으로 표시 | `entities/drive/upload.ts:4,41-47`, `widgets/storage/storage-layout.tsx:225-238` |
| S-27 | 확정 | 업로드 항목 `error` 의 사유는 패널에 표시되지 않고(`UploadItem.error` 를 아무도 설정 · 표시하지 않음), 업로드 서버 오류 코드 `UPLOAD_FAILED` 는 번역 매핑이 없어 영어 원문이 토스트에 쓰인다 | `shared/store/storage-store.ts:12,128-131`, `entities/drive/upload.ts:90-101`, `entities/drive/error.ts:6-18` |
| S-28 | 확정 | `DropZone` 은 `dragleave` 가 자식 요소 경계에서도 발생해 오버레이가 깜빡일 수 있고, 콘텐츠 영역 밖(트리 · 툴바)에 파일을 놓으면 브라우저가 파일을 열어 버린다(전역 `preventDefault` 없음). 폴더를 드롭하면 0바이트 항목으로 "빈 파일" 오류가 날 수 있다(미확인) | `features/storage/drop-zone.tsx:16-31`, `widgets/storage/storage-layout.tsx:334` |
| S-29 | 확정 | 다운로드는 앵커를 DOM 에 붙이지 않고 `click()` 한다. 응답 URL 이 다른 출처(R2 등)이면 `download` 속성이 무시돼 새 탭 이동 · 인라인 열림이 될 수 있다(미확인) | `entities/drive/download.ts:19-22` |
| S-30 | 확정 | `next/image` 로 쓰는 썸네일 · 아바타 도메인과 `next.config.ts` 의 `remotePatterns` 가 CSP `img-src` 와 다르다. CSP 는 `*.r2.cloudflarestorage.com` 을 허용하지만 `remotePatterns` 에는 없다. 썸네일 URL 이 그 도메인이면 `next/image` 가 거부한다(썸네일 실제 호스트는 미확인; mock 은 `data:` URI) | `proxy.ts:15`, `next.config.ts:6-10`, `features/storage/file-grid/file-card.tsx:76` |
| S-31 | 확정 | 아이콘만 있는 버튼 대부분이 접근성 이름이 없다(3.2 마지막 목록). 업로드 패널 · 상세 패널 닫기도 동일 | 3.2 |
| S-32 | 확정 | `Tooltip` 기본 지연이 0ms(로컬 컴포넌트 기본값). `TooltipProvider` 가 스토리지 레이아웃에만 있다 | `shared/ui/tooltip.tsx:8`, `widgets/storage/storage-layout.tsx:281` |
| S-33 | 확정 | 죽은 코드: `entities/auth/api.ts` 의 `signOut`(서버 액션), `shared/i18n/server.ts` 의 `getServerLocale` · `setServerLocale`, `useDeleteFolder` · `useDeleteAsset`, `--font-korean` 변수, `next-themes` · `@dnd-kit/sortable` · `@dnd-kit/utilities` 의존성(import 0건), 미사용 번역 키 17개, `previewUrl` 상태, `.dark` 변수(적용 수단 없음), `ActionBar` 의 `userId` prop(구조 분해에서 제외돼 미사용) | `grep` 결과 각 0건 |
| S-34 | 확정(레이아웃) | 랜딩 Hero 높이가 `100svh - 3.5rem` 인데 실제 헤더는 2.25rem 이라 1.25rem 만큼 어긋난다 | `features/landing/hero-section.tsx:17`, `widgets/header/app-header.tsx:13` |
| S-35 | 확정 | 로그인 화면에 헤더가 없어 언어를 바꿀 수 없다. 소셜 로그인 실패 시 오류 표시가 없다(`errorLoginFailed` 키는 미사용) | `app/(auth)/layout.tsx`, `features/auth/login-form.tsx:13-14` |
| S-36 | 미확인 | `zoomLevel` 초기값을 스토어 생성 시 `localStorage` 에서 읽는다. 서버에서는 3, 클라이언트에서는 저장값이라 SSR 이후 하이드레이션 불일치 가능성(격자 `style`). 격자는 `StorageLayout` 이 클라이언트 렌더에서만 의미가 있어 실제 경고 여부는 실행 확인 필요 | `shared/store/storage-store.ts:17-26,82` |
| S-37 | 확정(테스트 데이터) | MSW 모의 핸들러에 `GET /assets/:id`, `POST /assets/prepare`, 업로드 서버 핸들러가 없고, 모의 파일에 `uploadStatus` · `storageTiers` 필드가 없다. 현재 테스트가 의존하는 범위만 있음 | `tests/msw/handlers.ts:12-35,72-86` |

---

## 6. 재디자인 때 손대야 하는 파일 전체 목록과 줄 수

`wc -l` 로 잰 줄 수. 대상은 앱 소스와 설정(약 106개). 분류는 이 문서 작성자의 예상이며 결정이 아니다.

- A: 반드시 손댄다(화면 · 스타일 · 마크업 · UI 컴포넌트). 60개 3,853줄.
- B: 조건부로 손댄다(의존성 · CSP · 문구 이동 · 폴백 · 기준 폭 정렬 등). 16개 872줄.
- C: 변경 없음(로직 · 데이터 · 라우팅 메타 · 모의 서버). 30개 1,172줄.
- 합계 106개 5,897줄(`.ts/.tsx/.css/.json/.mjs` 앱 소스와 설정 중 이 문서 범위).

### 6.1 A: 반드시 손댄다

| 파일 | 줄 | 사유 |
| --- | --- | --- |
| `app/globals.css` | 138 | 테마 토큰 · 글꼴 · 스크롤바 숨김 규칙 교체 |
| `app/layout.tsx` | 49 | 글꼴 제거, ThemeProvider · Toaster 연결, 표시기 컴포넌트 교체 |
| `app/(auth)/layout.tsx` | 13 | 로그인 화면 골격 |
| `app/(main)/layout.tsx` | 14 | 헤더 + main 골격(문서 스크롤 vs 워크벤치) |
| `app/(main)/page.tsx` | 15 | 랜딩 골격 |
| `app/not-found.tsx` | 14 | 404 마크업 |
| `app/error.tsx` | 13 | 오류 마크업 |
| `widgets/header/app-header.tsx` | 26 | 헤더(테마 버튼 추가 지점) |
| `widgets/mypage/mypage-layout.tsx` | 7 | 마이페이지 골격 |
| `widgets/storage/storage-layout.tsx` | 400 | 워크벤치 골격 · 패널 스크롤 · 시트 · 다이얼로그 배치 |
| `widgets/storage/upload-toast.tsx` | 80 | 진행 패널 |
| `features/auth/auth-sidebar.tsx` | 19 | 로그인 소개 패널 |
| `features/auth/login-form.tsx` | 36 | 로그인 폼 |
| `features/header/locale-dropdown.tsx` | 37 | 로케일 메뉴 |
| `features/header/user-dropdown.tsx` | 96 | 사용자 메뉴 |
| `features/landing/cta-section.tsx` | 31 | CTA |
| `features/landing/feature-section.tsx` | 61 | 기능 소개 |
| `features/landing/hero-section.tsx` | 44 | Hero |
| `features/landing/landing-footer.tsx` | 15 | 푸터 |
| `features/mypage/mypage-loading.tsx` | 24 | 로딩 스켈레톤 |
| `features/mypage/profile-card.tsx` | 77 | 프로필 카드 |
| `features/storage/action-bar.tsx` | 79 | 선택 액션 바 |
| `features/storage/create-folder-dialog.tsx` | 67 | 폴더 생성 다이얼로그 |
| `features/storage/delete-confirm-dialog.tsx` | 42 | 삭제 확인 |
| `features/storage/detail-row.tsx` | 17 | 상세 행 |
| `features/storage/drop-zone.tsx` | 46 | 드롭존 오버레이 |
| `features/storage/file-context-menu.tsx` | 55 | 컨텍스트 메뉴 |
| `features/storage/file-detail-panel.tsx` | 109 | 상세 패널 |
| `features/storage/file-grid/file-card.tsx` | 96 | 격자 카드 |
| `features/storage/file-grid/file-grid.tsx` | 70 | 격자 컨테이너 · 페이지네이션 |
| `features/storage/file-grid/file-list-row.tsx` | 83 | 목록 행 |
| `features/storage/file-grid/file-list.tsx` | 74 | 목록 컨테이너 |
| `features/storage/file-tree/file-tree.tsx` | 59 | 트리 컨테이너 |
| `features/storage/file-tree/quota-bar.tsx` | 29 | 용량 막대 |
| `features/storage/file-tree/tree-file-node.tsx` | 40 | 트리 파일 노드 |
| `features/storage/file-tree/tree-node.tsx` | 71 | 트리 폴더 노드 |
| `features/storage/image-preview.tsx` | 65 | 이미지 미리보기 |
| `features/storage/rename-dialog.tsx` | 49 | 이름 변경 다이얼로그 |
| `features/storage/rename-form.tsx` | 45 | 이름 변경 폼 |
| `features/storage/storage-loading.tsx` | 53 | 스토리지 로딩 스켈레톤 |
| `features/storage/view-toggle.tsx` | 141 | 보기 · 정렬 · 필터 · 업로드 툴바 |
| `shared/ui/alert-dialog.tsx` | 161 | Sharpening 컴포넌트로 교체 또는 재도색 |
| `shared/ui/avatar.tsx` | 86 | 동일 |
| `shared/ui/badge.tsx` | 38 | 동일(미사용 컴포넌트) |
| `shared/ui/breadcrumb.tsx` | 72 | 동일 |
| `shared/ui/button.tsx` | 55 | 동일 |
| `shared/ui/card.tsx` | 58 | 동일 |
| `shared/ui/checkbox.tsx` | 27 | 동일 |
| `shared/ui/context-menu.tsx` | 186 | 동일 |
| `shared/ui/dialog.tsx` | 109 | 동일 |
| `shared/ui/dropdown-menu.tsx` | 212 | 동일 |
| `shared/ui/go-to-top.tsx` | 30 | 동일(전역 맨 위로) |
| `shared/ui/input.tsx` | 19 | 동일 |
| `shared/ui/label.tsx` | 21 | 동일 |
| `shared/ui/scroll-area.tsx` | 39 | 동일 |
| `shared/ui/separator.tsx` | 20 | 동일 |
| `shared/ui/sheet.tsx` | 90 | 동일 |
| `shared/ui/skeleton-block.tsx` | 9 | 동일 |
| `shared/ui/tooltip.tsx` | 38 | 동일(지연 기본값 포함) |
| `shared/ui/virtual-scroll.tsx` | 84 | 동일(전역 스크롤 표시기) |

### 6.2 B: 조건부

| 파일 | 줄 | 조건 |
| --- | --- | --- |
| `package.json` | 58 | tarball · lucide-react · tailwindcss 등 의존성 변경, 미사용 의존성 정리 시 |
| `postcss.config.mjs` | 8 | Tailwind 설정 변경 시 |
| `components.json` | 25 | shadcn 설정 정렬 시 |
| `next.config.ts` | 15 | 이미지 도메인 · 패키지 트랜스파일 필요 시 |
| `proxy.ts` | 62 | CSP `font-src` · `style-src` 가 Sharpening 글꼴 · 스타일 방식과 충돌할 때 |
| `app/(main)/mypage/page.tsx` | 11 | Suspense 폴백 교체 시 |
| `app/(main)/storage/page.tsx` | 11 | Suspense 폴백 교체 시 |
| `features/storage/storage-content.tsx` | 28 | 래핑 구조 변경 시 |
| `shared/constant/motion.ts` | 10 | 랜딩 애니메이션 변경 시 |
| `shared/constant/storage.ts` | 11 | 격자 크기 · 아이콘 클래스 변경 시(`ZOOM_GRID_SIZES` 가 Tailwind 클래스 문자열) |
| `shared/hook/use-media-query.ts` | 16 | 모바일 기준 폭을 CSS `md` 와 맞출 때 |
| `shared/util/file-icon-map.ts` | 65 | 아이콘 교체 시 |
| `shared/i18n/ko.ts` | 138 | 하드코딩 문구를 키로 옮길 때 |
| `shared/i18n/en.ts` | 138 | 동일 |
| `shared/i18n/jp.ts` | 138 | 동일 |
| `shared/i18n/type.ts` | 138 | 동일(키 추가 시 4개 파일 동시) |

### 6.3 C: 변경 없음

| 파일 | 줄 |
| --- | --- |
| `app/(auth)/login/page.tsx` | 5 |
| `app/(auth)/register/page.tsx` | 5 |
| `app/robots.ts` | 13 |
| `app/sitemap.ts` | 18 |
| `entities/auth/api.ts` | 25 |
| `entities/auth/auth-client.ts` | 8 |
| `entities/auth/type.ts` | 6 |
| `entities/drive/api.ts` | 86 |
| `entities/drive/download.ts` | 23 |
| `entities/drive/error.ts` | 37 |
| `entities/drive/query-options.ts` | 49 |
| `entities/drive/query.ts` | 117 |
| `entities/drive/type.ts` | 95 |
| `entities/drive/upload.ts` | 106 |
| `entities/drive/util.ts` | 5 |
| `shared/api/fetch.ts` | 41 |
| `shared/constant/api.ts` | 15 |
| `shared/hook/use-double-click.ts` | 27 |
| `shared/hook/use-keyboard-shortcut.ts` | 27 |
| `shared/i18n/index.ts` | 20 |
| `shared/i18n/server.ts` | 25 |
| `shared/provider/auth-provider.tsx` | 45 |
| `shared/provider/i18n-provider.tsx` | 78 |
| `shared/provider/locale-resolver.tsx` | 17 |
| `shared/provider/query-provider.tsx` | 22 |
| `shared/store/storage-store.ts` | 137 |
| `shared/util/format-file-size.ts` | 17 |
| `shared/util/utils.ts` | 4 |
| `tests/msw/handlers.ts` | 94 |
| `tests/msw/server.ts` | 5 |

테마 버튼(D-3)을 헤더에 더하려면 `widgets/header/app-header.tsx`(A)와 `app/layout.tsx`(A)에서 `next-themes` ThemeProvider 를 연결하면 되고, 새 파일이 필요할 수 있다. `shared/provider/` 아래에 두는 새 provider 파일은 위 표에 없다.

### 6.4 재디자인 기능 대조 때 확인할 핵심 사용 흐름(요약)

대조 체크리스트 초안이다(ID 는 1절).

1. 인증: F-002 ~ F-009, F-052, F-053.
2. 헤더: F-031 ~ F-039(로케일 3종 전환, 로그아웃, 두 페이지 이동).
3. 탐색: F-060 ~ F-073(트리 펼침 · 더블클릭 이동 · 브레드크럼 · 홈).
4. 선택 · 상세: F-090, F-097, F-098, F-102, F-117 ~ F-125.
5. 변경: F-112 ~ F-116(폴더 생성 · 이름 변경 · 삭제 · 진행 표시), F-123(공개 전환), F-140(드래그 이동).
6. 보기: F-079 ~ F-082, F-087(격자 · 목록 · 확대 · 정렬 · 필터 · 페이지).
7. 업로드 · 다운로드 · 미리보기: F-083, F-127 ~ F-139.
8. 키보드: F-102 ~ F-105.
9. 반응형: 2절(모바일 탭 · 트리 시트 · 상세 시트).
10. 전역: F-013, F-014, F-018, F-019, F-023(Toaster 추가에 따른 동작 변경), F-025, F-026.
11. 마이페이지: F-150 ~ F-152.
