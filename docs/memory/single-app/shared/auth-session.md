# 로그인과 세션

기준일: 2026-12-25. 로그인 화면, 세션 조회, 접근 제한, 자체 인증 서버의 코드를 공통으로 만드는 방법이다. 경로와 이름은 [구조 문서](../structure.md) 의 이름표를 따른다. 원본 경로와 동작은 2026-12-25 의 `dev` 에서 확인했다.

## 계정이 두 종류다

- hub 계정: blog, calendar, gumyo, resume, storage 가 같은 hub 세션을 쓴다. trender 는 로그인 방식이 정해진 뒤에 들어온다.
- 자체 계정: iidx-rank 와 trip 은 앱 안에 better-auth 서버가 있고 DB 도 다르다.
- badge, keyboard-studio, luck, scan-cropper 에는 로그인이 없다.

두 종류를 한 함수로 합치지 않는다. 화면 조각, 오류 키, 상수, 서버의 작은 조각만 함께 쓴다.

만드는 때는 아래와 같다.

| 단계 | 만드는 것 |
| --- | --- |
| 2단계 | proxy, 보안 머리글 |
| 4단계 | 상수, 돌아올 주소, 자체 인증의 서버 조각, 세션 확인 HOF, cron, 출처 검사 |
| 5단계 | 비밀번호 입력칸, 사용자 요약 |
| 6단계 | hub 세션, 접근 제한, 인증 클라이언트, 로그아웃, 로그인 화면 |
| 9단계 | iidx-rank 와 trip 의 연결 |
| 11단계 | trender |

## 실행해서 확인한 것

Next 16.4.6 으로 작은 시험 앱을 만들어 `next build` 와 `next start` 로 확인했다. standalone 이미지와 nginx 를 거친 상태는 2단계와 3단계에서 다시 확인한다.

- proxy 가 `/sites/<사이트>` 를 붙여 다시 써도 route handler 의 `request.url` 경로는 공개 경로 그대로다. better-auth 가 경로를 찾는 데 문제가 없으므로 주소를 되돌리는 코드를 넣지 않는다.
- `request.url` 의 출처는 방문한 도메인이 아니라 `localhost:<포트>` 다. proxy 와 route handler 가 같다. 출처를 비교하거나 절대 주소를 만들 때 `request.url` 을 쓰지 않고 사이트 표를 쓴다.
- `NextResponse.redirect(new URL('/login', request.url))` 의 `Location` 은 상대 경로로 나간다. 방문한 도메인이 유지된다.
- proxy 가 다른 서버 주소로 rewrite 하면 본문, 쿠키, `Origin`, `X-Forwarded-For` 가 그대로 전달된다. 여러 개의 `Set-Cookie` 와 302 `Location` 도 그대로 돌아온다.
- 이때 응답에 `x-middleware-rewrite` 머리글이 붙고 값에 hub 주소가 들어간다. `/_next/data/<아무 값>/api/auth/get-session.json` 으로 부르면 `x-nextjs-rewrite` 에도 같은 주소가 나온다. 앞의 것은 Next 가 다시 쓸 주소로 읽고 뒤의 것은 proxy 가 끝난 뒤에 Next 가 붙이므로 코드에서 지울 수 없다. nginx 에서 두 머리글을 지우고 `/_next/data/` 를 404 로 막는다. App Router 만 쓰는 앱에는 필요 없는 주소다.

## 사이트별 proxy

### 새 파일

- `src/proxy.ts`: 진입점. 사이트를 고르고 아래 단계를 순서대로 부른다.
- `src/shared/proxy/site-proxy-config.ts`: 사이트별 설정표.
- `src/shared/proxy/locale-step.ts`: 언어 처리.
- `src/shared/proxy/session-step.ts`: 세션 쿠키가 없을 때의 이동.

언어 경로 자체는 `src/shared/i18n/routing.ts` 와 `src/shared/i18n/rewrite-locale.ts` 가 맡는다.

### 원본 파일

- `apps/calendar/proxy.ts`
- `apps/iidx-rank/src/proxy.ts`
- `apps/scan-cropper/src/proxy.ts`
- `apps/storage/proxy.ts`
- `apps/trip/proxy.ts`
- `apps/blog/next.config.ts` 의 `rewrites`

### 모양

```ts
type LocaleStepResult = { kind: 'redirect'; response: NextResponse } | { kind: 'continue'; locale: Locale; pathname: string; localePrefix: string; localeSegment: string; responseHeaders: [string, string][] }
type SessionStepConfig = { cookiePrefix?: string; protectedPatterns: readonly RegExp[]; loginPath: string }
type SiteProxyConfig = { resolveLocale?: (request: NextRequest) => LocaleStepResult; dottedPagePattern?: RegExp; session?: SessionStepConfig; isHubAuthForwarded?: boolean; hasSubdomainsOutsideApp?: boolean; rewrites?: readonly { pattern: RegExp; destination: string }[]; getResponseHeaders?: (context: { pathname: string; isProductionHost: boolean }) => Record<string, string> }
export const proxy = (request: NextRequest) => NextResponse
```

처리 순서는 Host 확인, `/sites` 와 인코딩이 깨진 주소 막기, 끝 슬래시 떼기, hub 전달, 언어, 로그인 이동, 내부 경로 붙이기, 보안 머리글이다. `pathname` 은 언어를 뗀 공개 경로, `localePrefix` 는 공개 주소의 접두사(기본 언어면 빈 문자열), `localeSegment` 는 내부 경로에 넣을 `/ko` 같은 칸이다. 호스트 이름은 `src/shared/constants/site.ts` 에서 읽고 이 표에 다시 적지 않는다.

### 사이트마다 다른 것

- 언어: iidx-rank 와 trip 은 next-intl 의 처리를 쓴다. 기본 언어는 `ko` 이고 `ko`, `ja`, `en` 을 쓴다. scan-cropper 는 기본이 `en` 이고 `/en` 으로 오면 접두사를 뗀 주소로 308 이동한다. storage 는 주소가 아니라 쿠키 `storage-locale` 과 요청 머리글 `x-locale` 을 쓴다.
- 점이 있는 화면: 점이 있는 주소는 파일로 보고 언어와 로그인 처리를 건너뛴다. trip 의 `/u/<이름>` 은 이름에 점을 쓸 수 있어 `dottedPagePattern` 에 적어 화면으로 다룬다.
- 로그인 이동: calendar 는 `/calendar` 아래, trip 은 여행, 설정, 글쓰기, 글 수정 주소다. trip 의 쿠키 접두사는 `trip` 이고 calendar 는 기본값이다.
- 로그인한 사용자를 로그인과 가입 화면에서 돌려보내는 일은 proxy 에서 하지 않는다. proxy 는 쿠키가 있는지만 알아서, 만료된 쿠키를 가진 사람이 로그인 화면을 열 수 없게 된다. 지금 trip 이 그렇다. trip 의 두 화면을 옮길 때 서버 코드에서 세션을 확인하고 돌려보낸다.
- hub 전달: `/api/auth/*` 를 hub 로 넘기는 사이트는 blog, calendar, gumyo, resume, storage 다. iidx-rank 와 trip 은 자기 route 가 답한다.
- 주소 연결: blog 는 `/article/<번호>.md` 를 `/md/article/<번호>` 로 잇는다.

### 확인할 것

- [x] `/api` 와 점이 있는 경로에는 언어 처리를 하지 않지만 사이트 경로는 붙는다. trip 의 `/u/<이름>` 은 예외다
- [x] 언어 쿠키와 `Link` 머리글이 마지막 응답에도 있다. 언어 요청 머리글은 next-intl 의 것 대신 `x-locale` 을 쓴다
- [x] `Link` 머리글의 언어별 주소가 공개 주소다. `localhost` 나 `/sites/` 가 들어 있지 않다
- [x] iidx-rank 와 trip 에서 `/ko/...` 로 열면 접두사 없는 주소로 한 번만 이동한다
- [x] scan-cropper 의 `/en` 이동은 308 이고 쿼리가 남는다
- [x] scan-cropper 는 브라우저 언어를 보고 이동하지 않는다
- [ ] storage 에 처음 들어온 방문자는 브라우저 언어에 맞는 화면을 보고 쿠키가 1년으로 저장된다
- [x] storage 의 언어 쿠키는 운영에서만 `Secure` 다
- [x] trip 의 보호된 주소를 비로그인으로 열면 언어 접두사와 쿼리가 든 `next` 를 가지고 로그인 화면으로 간다
- [x] calendar 의 `/calendar` 를 비로그인으로 열면 `next` 를 가지고 로그인 화면으로 간다
- [ ] hub 사이트에서 만료된 쿠키를 가진 채 `/login` 을 열면 로그인 화면이 나온다
- [ ] trip 에서 만료된 쿠키를 가진 사용자가 다시 로그인할 수 있다
- [x] proxy 는 hub 를 부르지 않는다. 세션이 살아 있는지는 화면의 서버 코드가 확인한다
- [ ] blog 의 `/api/auth/*` 와 `.md` 주소가 이전과 같이 답한다. `next.config` 의 `rewrites` 에는 남아 있지 않다
- [ ] hub 의 요청 수 제한이 방문자마다 따로 센다. `X-Forwarded-For` 는 nginx 가 실제 접속 주소로 새로 쓰고 앱은 그대로 넘긴다
- [ ] 브라우저가 받은 응답에 `x-middleware-rewrite` 와 `x-nextjs-rewrite` 가 없고 `/_next/data/` 는 404 다. 14단계의 nginx 설정에서 확인한다
- [x] 등록되지 않은 Host 는 404 다
- [x] `/100%` 처럼 인코딩이 깨진 주소는 보안 헤더가 있는 404 다. 막지 않으면 Next 가 동적 라우트의 주소를 풀다가 헤더도 기록도 없는 500 을 보낸다

## 보안 응답 머리글

### 새 파일

- `src/shared/proxy/security-headers.ts`: 모든 사이트의 공통 묶음과 CSP 문자열을 만드는 함수.
- 사이트별 CSP 는 `src/shared/proxy/site-proxy-config.ts` 에 값으로 둔다.

### 원본 파일

- `apps/calendar/next.config.mjs`
- `apps/scan-cropper/next.config.ts`
- `apps/storage/proxy.ts`
- `apps/trip/next.config.ts`
- `apps/luck/app.ts`

### 모양

```ts
export const COMMON_SECURITY_HEADERS: Readonly<Record<string, string>>
export const createStrictTransportSecurity = (options: { shouldIncludeSubDomains: boolean }) => string
export const createContentSecurityPolicy = (sources: Partial<Record<CspSource, readonly string[]>>, options?: { shouldUpgradeInsecureRequests?: boolean }) => string
```

값과 CSP 의 세부는 [서버 공통 문서](./server-infra.md) 의 "보안 헤더와 CSP" 를 따른다. 여기에는 proxy 와 이어지는 부분을 적는다.

공통 묶음은 calendar 와 trip 이 쓰는 여섯 값이다: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-DNS-Prefetch-Control: on`, `Permissions-Policy`(카메라, 마이크, 위치 차단), `Strict-Transport-Security`.

### 사이트마다 다른 것

- storage, scan-cropper, luck 의 CSP 값을 옮긴다. luck 은 Next 가 넣는 인라인 스크립트가 실행되도록 값을 고친다. 다른 사이트의 CSP 는 화면을 확인하면서 정한다. gumyo 의 관리 화면은 [관리 화면 문서](../admin.md), trender 는 [trender 스펙](../trender-hub-spec.md) 의 요구사항을 따른다.
- storage 의 CSP 는 hub 주소와 업로드 서버 주소를 허용한다. 개발에서만 `unsafe-eval` 을 넣는다.
- scan-cropper 의 CSP 는 운영에서도 `unsafe-eval` 과 `blob:` worker 를 허용한다. Vercel 통계 주소는 뺀다.
- scan-cropper 의 `/sw.js` 와 `/sw-assets.json` 에는 캐시 머리글과 `Service-Worker-Allowed` 가 따로 있다.
- `gumyo.net` 에서는 HSTS 의 `includeSubDomains` 를 빼고 시작한다.

### 확인할 것

- [x] 사이트마다 받은 머리글이 표와 같고 다른 사이트의 CSP 가 섞이지 않는다
- [x] 이동 응답에도 공통 묶음이 붙는다
- [x] HSTS 와 scan-cropper 의 `upgrade-insecure-requests` 가 운영 호스트에서만 켜진다. 조건에 `VERCEL` 을 쓰지 않는다
- [x] `/sw.js` 는 `max-age=0, must-revalidate`, `/sw-assets.json` 은 `no-store` 다
- [ ] storage 에서 아바타, 미리보기, 업로드가 CSP 에 막히지 않는다
- [ ] `_next/static` 과 `_next/image` 는 proxy 를 거치지 않는다. 이 응답의 `X-Content-Type-Options` 와 HSTS 는 nginx 에서 붙인다
- [x] `next.config` 의 `headers` 에 사이트 머리글이 남아 있지 않다

## hub 세션의 서버 조회와 스키마

### 새 파일

- `src/entities/auth/session.server.ts`
- `src/entities/auth/session.schema.ts`

### 원본 파일

- `apps/blog/lib/auth/session.ts`
- `apps/blog/lib/auth/session.schema.ts`
- `apps/storage/entities/auth/api.ts`
- `apps/storage/entities/auth/type.ts`
- `apps/resume/entities/session/session.type.ts`
- `apps/calendar/entities/calendar/api.ts` 의 `requireAuth`

### 모양

```ts
export const sessionUserSchema = z.object({ id: z.string(), name: z.string(), email: z.string(), image: z.string().nullish(), role: z.string().nullish() })
export const sessionSchema = z.object({ user: sessionUserSchema }).nullable()
export const parseSessionOrNull = (value: unknown) => z.infer<typeof sessionSchema>
export const getHubSession = cache(async () => Session | null)
```

- 서버의 조회는 5초 안에 끝나지 않으면 비로그인으로 다룬다. hub 가 답하지 않을 때 화면이 함께 멈추지 않게 하려는 것이다.
- 서버는 세션을 연장하지 말라고 요청한다(`disableRefresh=true`). 서버에서 새로 받은 쿠키는 브라우저로 가지 않는다. 쿠키는 브라우저의 세션 조회가 연장하므로, hub 로그인을 쓰는 화면마다 `useViewer` 나 세션 조회를 한 번 부른다.

blog 의 구현을 바탕으로 한다. hub 요청은 `src/shared/api/hub-server-fetch.ts` 의 `requestAsViewer` 가 보낸다. hub 주소는 `src/shared/api/hub-url.ts` 에서만 읽는다.

### 사이트마다 다른 것

- storage 는 사용자만 돌려받아 썼다. 부르는 쪽에서 `session?.user` 를 읽는다.
- resume 은 역할만 쓴다. 브라우저에서 읽으므로 스키마만 함께 쓴다.
- calendar 의 `requireAuth` 는 세션이 아니라 쿠키 문자열을 돌려줬다. 쿠키 전달은 `requestAsViewer` 가 맡으므로 요청마다 하던 앞선 세션 조회는 없앤다. hub 가 요청마다 세션을 확인한다.

### 확인할 것

- [x] 세션 쿠키가 없으면 hub 를 부르지 않는다. 쿠키 이름은 `better-auth.session_token` 으로 끝나는지 본다. HTTPS 에서는 앞에 `__Secure-` 가 붙는다
- [x] 한 요청에서 여러 번 불러도 hub 요청은 한 번이다
- [x] hub 의 응답이 스키마와 다르면 null 이고 서버 로그에 이유가 남는다. 로그에 이름과 이메일을 넣지 않는다
- [x] `catch` 는 `unstable_rethrow` 를 먼저 부른다. 빼면 동적 렌더링 신호가 사라진다
- [ ] calendar 에서 세션이 없으면 일정 조회와 변경이 실패로 끝나고, 화면은 오류 대신 로그인으로 안내한다
- [x] 세션 조회 함수는 `server-only` 파일에 있다. `'use server'` 파일에서 내보내지 않는다
- [x] storage 의 서버 로그아웃 함수와 `AUTH_API_PATH` 는 쓰는 곳이 없어 지웠다
- [x] 이름만 다른 hub 주소 변수 세 개가 하나로 합쳐졌다

## hub 접근 제한

### 새 파일

- `src/entities/auth/require-viewer.server.ts`

### 원본 파일

- `apps/blog/widgets/editor/require-editor-admin.ts`
- `apps/blog/app/(editor)/layout.tsx`
- `apps/blog/app/(editor)/preview/[id]/page.tsx`
- `apps/storage/features/storage/storage-content.tsx`
- `apps/calendar/proxy.ts`

### 모양

```ts
export const requireHubUser = async (options: { nextPath: string; loginPath?: string }) => SessionUser
export const requireHubAdmin = async () => SessionUser
```

`requireHubUser` 는 세션이 없으면 `createLoginHref(nextPath, { loginPath })` 로 이동한다. `loginPath` 를 넘기지 않으면 `/login` 이다. gumyo 는 `/admin/login` 이나 `/manage/login` 을 넘긴다. `requireHubAdmin` 은 관리자가 아니면 `notFound()` 를 부른다.

### 사이트마다 다른 것

- blog 편집 화면은 비로그인도 404 다. `requireHubAdmin` 만 부른다.
- calendar 와 storage 는 `requireHubUser` 를 부른다.
- `gumyo.net/admin` 은 `requireHubUser` 다음에 화면마다 필요한 권한을 `permissions` 로 확인한다. editor 와 operator 도 여는 화면이 있어 `requireHubAdmin` 을 쓰지 않는다. 비로그인은 로그인으로, 권한이 없는 사람은 이유를 보이는 로그인 화면으로 간다. 권한 표는 [관리 화면 문서](../admin.md) 에 있다.
- `gumyo.net/manage` 는 `requireHubUser` 만 부른다. 역할을 보지 않는다.
- trip 은 자체 세션과 언어별 이동을 쓰므로 자기 `requireUser` 를 유지한다.

### 확인할 것

- [ ] 데이터를 읽는 화면마다 데이터를 읽기 전에 부른다. 레이아웃과 페이지는 함께 그려지므로 레이아웃에서 한 번 부르는 것으로 대신하지 않는다
- [ ] blog 에서 부르는 곳은 편집 레이아웃, 글 수정의 레이아웃과 페이지, 설정, 미리보기 다섯 곳이다
- [ ] blog 의 글 목록은 막지 않는다. 관리자가 아니면 상태 필터를 무시하고 공개 목록을 보인다
- [ ] calendar 는 일정과 그룹을 읽기 전에 부른다. 만료된 세션으로 열면 오류 화면이 아니라 로그인 화면이 나온다
- [ ] storage 의 `/mypage` 를 비로그인으로 열면 로그인 화면으로 간다
- [ ] `storage-content.tsx` 는 세션과 목록을 읽으므로 `src/widgets/storage` 로 옮긴다
- [ ] 메뉴를 숨기는 것으로 권한 확인을 대신한 곳이 없다

## 인증 클라이언트, 세션 조회, 로그아웃

### 새 파일

- `src/entities/auth/auth-client.ts`
- `src/entities/auth/session.query.ts`: `sessionQueryOptions` 와 `useViewer`
- `src/entities/auth/use-sign-out.ts`
- 조회 키는 `src/shared/query/query-key.ts` 의 `QUERY_KEY.AUTH.SESSION` 이다. 값은 resume 과 같은 `['auth', 'session']` 이다.

### 원본 파일

- `apps/blog/lib/auth/auth-client.ts`
- `apps/blog/entities/session.client.ts`
- `apps/blog/features/state/use-viewer.client.ts`
- `apps/calendar/shared/lib/auth-client.ts`
- `apps/calendar/widgets/home/home-widget.tsx`
- `apps/iidx-rank/src/entities/auth/auth.api.ts`
- `apps/iidx-rank/src/widgets/app-shell/app-shell.tsx` 의 로그아웃
- `apps/resume/entities/session/session.api.ts`
- `apps/resume/entities/session/session.query.ts`
- `apps/storage/entities/auth/auth-client.ts`
- `apps/storage/shared/provider/auth-provider.tsx`
- `apps/trip/widgets/app-shell/app-shell.tsx` 의 로그아웃

### 모양

```ts
export const authClient = createAuthClient()
export const useViewer = () => { status: 'pending' | 'guest' | 'user' | 'admin'; user: SessionUser | null }
export const useSignOut = (options: { client: Pick<typeof authClient, 'signOut'>; viewerQueryKeys: readonly QueryKey[]; onSignedOut: () => void; onError: () => void }) => { isPending: boolean; signOut: () => void }
```

- `createAuthClient` 는 `better-auth/react` 에서 가져온다. blog 가 쓰던 `better-auth/client` 는 `useSession` 이 hook 이 아니라서 iidx-rank 가 깨진다.
- 주소를 넘기지 않는다. 브라우저는 항상 지금 도메인의 `/api/auth` 를 부르고, 답하는 서버는 proxy 가 Host 로 정한다.
- iidx-rank 도 옵션이 같으므로 이 클라이언트를 쓴다. 세션은 `authClient.useSession` 으로 계속 읽는다.

### 사이트마다 다른 것

| 사이트 | 로그아웃 뒤 | 지울 조회 |
| --- | --- | --- |
| blog | 새로고침. 편집 화면이면 홈 | `['viewer']` |
| calendar | 로그인 화면 | 일정, 그룹, 구독, AI |
| storage | 로그인 화면 | `['drive']` |
| iidx-rank | 계정 전환 표시를 시작 | 없음. 전환 처리가 모두 비운다 |
| trip | 로그인 화면으로 가고 새로고침 | `trip`, `user-state`, `community`, `report` |
| gumyo | 로그인 화면 | 관리 화면의 모든 키 |

- 성공 알림은 iidx-rank 에만 있다. `onSignedOut` 안에서 띄운다.
- 실패 문구는 사이트가 `onError` 에서 정한다.
- storage 의 사용자 메뉴와 프로필 카드는 `features` 다. `src/widgets/storage` 의 머리글과 내 정보 화면이 `user`, `onSignOut`, `onSave` 를 넘긴다. `AuthProvider` 는 없앤다.

### 확인할 것

- [x] 첫 그림에서는 `pending` 이고 hydration 경고가 없다. 응답이 먼저 와도 hydration 이 끝난 뒤에 바뀐다
- [x] 세션 요청이 한 번 실패하면 바로 `guest` 로 보이고 재시도는 한 번이다
- [x] 세션 조회의 유효 시간은 5분이고, 창으로 돌아오면 유효 시간과 관계없이 다시 읽는다. TanStack Query 의 `refetchOnWindowFocus: 'always'` 를 쓴다
- [ ] calendar 와 storage 에서 다른 탭에서 로그아웃하고 돌아오면 로그아웃된 화면이 보인다
- [ ] storage 에서 이름을 저장하면 머리글과 카드의 이름이 바로 바뀐다. 저장한 뒤 세션 조회를 무효화한다
- [ ] 이름 저장이 실패하면 오류 알림이 뜬다. `updateUser` 는 던지지 않고 `error` 를 돌려준다
- [x] 로그아웃도 `error` 를 확인한다. 실패하면 화면을 옮기지 않고 알린다
- [ ] 로그아웃한 뒤 뒤로 가기를 눌러도 이전 사용자의 목록이 보이지 않는다
- [ ] blog 에서 로그아웃하면 관리자용 조회가 지워지고 공개 조회는 남는다
- [ ] blog 의 글쓰기, 수정, 미리보기, 설정 화면에서 로그아웃하면 홈으로 간다
- [ ] resume 은 세션 요청이 실패해도 이력서가 그대로 보이고 편집 버튼만 숨는다
- [ ] `useViewer` 를 쓰는 모든 화면이 `QueryClientProvider` 안에 있다. calendar 는 홈과 로그인 화면도 포함한다
- [ ] `NEXT_PUBLIC_AUTH_URL`, `NEXT_PUBLIC_BETTER_AUTH_URL`, `BASE_URL` 을 환경변수로 두지 않는다. better-auth 가 이 이름을 스스로 읽어 주소가 바뀐다

## 소셜 로그인 버튼과 시작 hook

### 새 파일

- `src/features/auth/social-sign-in-buttons.tsx`: 버튼 묶음
- `src/entities/auth/use-social-sign-in.ts`: 요청

### 원본 파일

- `apps/blog/features/login/login-github-button.client.tsx`
- `apps/blog/features/login/use-github-sign-in.client.ts`
- `apps/blog/features/comment/comment-sign-in-prompt.client.tsx`
- `apps/calendar/widgets/login/login-widget.tsx`
- `apps/iidx-rank/src/features/auth-dialog/social-sign-in-buttons.tsx`
- `apps/storage/features/auth/login-form.tsx`
- `apps/trip/features/auth/login-form.tsx`
- `apps/trip/widgets/auth/login-widget.tsx`

### 모양

```ts
export type AuthFailure = { kind: 'network' } | { kind: 'response'; code?: string; status: number }
SocialSignInButtons: FC<{ providers: readonly SocialProvider[]; pendingProvider: SocialProvider | null; getLabel: (provider: SocialProvider) => string; pendingLabel: string; onSignIn: (provider: SocialProvider) => void } & Pick<ComponentProps<typeof Button>, 'size' | 'variant'>>
export const useSocialSignIn = (options: { client: Pick<typeof authClient, 'signIn'>; getCallbackPath: () => string; getErrorPath: () => string }) => { pendingProvider: SocialProvider | null; failure: AuthFailure | null; signIn: (provider: SocialProvider) => Promise<void> }
```

`AuthFailure` 는 `src/entities/auth/auth-error.ts` 에 둔다. 버튼은 props 만 받고 요청은 widget 이 연결한다.

### 사이트마다 다른 것

- 제공자: blog 는 github, calendar 와 storage 는 github 와 google, iidx-rank 와 trip 은 환경변수로 켠 github 와 naver.
- 돌아올 주소: iidx-rank 는 버튼을 누른 순간의 주소와 쿼리, 나머지는 `next` 값이다. 그래서 함수로 받는다.
- 실패한 뒤 갈 주소: iidx-rank 는 지금 주소, 나머지는 `next` 를 붙인 로그인 주소다.
- 실패 표시: iidx-rank 와 trip 은 버튼 아래 문구, hub 사이트는 토스트다. hook 은 `failure` 만 돌려준다.
- 버튼 모양: blog 만 기본 변형이고 나머지는 `outline` 이다. calendar 와 storage 는 `lg` 크기다.
- 제공자가 없을 때: iidx-rank 는 구분선까지 숨기고 trip 은 안내 문구를 보인다. 부모가 정한다.

Google 아이콘은 `lucide-react` 에 없다. calendar 의 SVG 를 `social-sign-in-buttons.tsx` 안에 둔다. GitHub 는 `src/shared/ui/github-icon.ts` 를 쓴다.

### 확인할 것

- [x] 돌아올 주소와 실패 주소를 지금 도메인의 절대 주소로 넘긴다. 상대 주소를 넘기면 hub 의 도메인으로 간다
- [ ] iidx-rank 와 trip 의 서버 설정이 지금 도메인을 신뢰하는 출처로 받는다. 개발 주소도 확인한다
- [ ] 네트워크가 끊겼을 때와 서버가 거절했을 때 문구가 다르다
- [ ] 이동하는 동안 모든 제공자 버튼이 눌리지 않는다
- [ ] 진행 중 표시에 읽어 주는 이름이 있다. `pendingLabel` 을 `Spinner` 의 `label` 로도 넘긴다
- [x] 제공자 화면에서 뒤로 돌아오면 버튼을 다시 누를 수 있다
- [ ] blog 댓글의 로그인 안내는 링크로 남는다. 새 탭으로 열기와 보조 키를 누른 클릭은 가로채지 않는다
- [ ] `src/features/comment/comment-sign-in-prompt.tsx` 는 로그인 링크를 `action` 으로 받는다. 요청은 `src/widgets/blog/comment` 의 링크가 `useSocialSignIn` 으로 한다
- [ ] iidx-rank 의 `newUserCallbackURL` 은 뺐다. 없으면 better-auth 가 `callbackURL` 을 쓴다

## 소셜 로그인 화면

### 새 파일

- `src/widgets/login/social-login-panel.tsx`

라우트는 `src/app/sites/{blog,calendar,storage}` 의 로그인 페이지에 각각 둔다. gumyo 의 로그인 주소는 `/admin/login` 과 `/manage/login` 이고 화면은 [관리 화면 문서](../admin.md) 를 따른다.

### 원본 파일

- `apps/blog/app/login/page.tsx`
- `apps/blog/widgets/login/login-auth-panel.tsx`
- `apps/blog/features/login/login-retry-button.client.tsx`
- `apps/blog/features/login/login-sign-out-button.client.tsx`
- `apps/calendar/app/login/page.tsx`
- `apps/calendar/widgets/login/login-widget.tsx`
- `apps/storage/app/(auth)/login/page.tsx`
- `apps/storage/app/(auth)/register/page.tsx`
- `apps/storage/features/auth/login-form.tsx`

### 모양

```ts
SocialLoginPanel: FC<{ user: SessionUser | null; nextPath: string; errorMessage: string | null; providers: readonly SocialProvider[]; labels: SocialLoginLabels }>
type SocialLoginLabels = { description: string; providers: Partial<Record<SocialProvider, string>>; redirecting: string; errorTitle: string; signInFailed: string; networkFailed: string; signedInTitle: string; signedInDescription: string; back: string; signOut: string; signingOut: string; signOutFailed: string }
```

hook 을 쓰므로 클라이언트 컴포넌트다. 서버 페이지가 주소의 `error` 코드를 문구로 바꿔 `errorMessage` 로 넘긴다. `labels` 에는 함수를 넣을 수 없으므로 이름이 든 문장도 완성해서 넘긴다.

### 사이트마다 다른 것

- 바깥 틀: 제목과 틀은 패널에 넣지 않는다. calendar 와 storage 는 `AuthCard` 로 감싼다. blog 는 통계와 최근 글이 있는 격자 화면과 큰 제목을 유지한다.
- 기본 도착 주소: blog 는 `/`, calendar 는 `/calendar`, storage 는 `/storage` 다.
- 문구: blog 와 calendar 는 한국어, storage 는 세 언어다. storage 는 문구를 화면의 언어 provider 에서 읽으므로 `src/widgets/storage` 에 얇은 연결 컴포넌트를 둔다.
- storage 의 2열 배치와 `/register` 이동은 storage 라우트에 남긴다.

### 확인할 것

- [ ] 로그인한 채로 열면 누구로 로그인했는지, 돌아가기, 로그아웃이 보인다
- [ ] 로그인에 실패하고 돌아오면 이유가 보이고 `next` 가 남아 있다
- [ ] 제목과 이어진 영역 이름(`aria-labelledby`)이 세 사이트 모두에 있다
- [ ] blog 의 `AUTH` 막대는 `src/shared/ui/section-bar.tsx` 로 그린다
- [ ] blog 의 다시 시도 버튼은 지웠다. 바로 아래 로그인 버튼과 같은 동작이다
- [ ] blog 의 로그인 페이지는 `noindex` 를 유지한다
- [ ] storage 의 `/register` 가 `/login` 으로 간다
- [ ] calendar 와 storage 의 소개 화면에서 로그인으로 가는 링크가 동작한다
- [ ] `https://gumyo.net` 에서 로그인하고 돌아온다. hub 의 신뢰하는 출처 설정이 필요하다

## 인증 카드 틀

### 새 파일

- `src/features/auth/auth-card.tsx`

### 원본 파일

- `apps/trip/features/auth/auth-card.tsx`
- `apps/calendar/widgets/login/login-widget.tsx`
- `apps/storage/features/auth/login-form.tsx`

### 모양

```ts
AuthCard: FC<PropsWithChildren<{ title: string; description?: string; footer?: ReactNode }>>
```

Sharpening 의 `Card`, `CardHeader`, `CardContent`, `CardFooter` 로 만든다. `CardTitle` 은 `h3` 로 고정돼 있어 제목은 `Typography` 의 `h1` 로 쓴다.

### 사이트마다 다른 것

- calendar 의 제목은 앱 이름, storage 와 trip 은 화면 이름이다.
- 꼬리말은 trip 의 로그인, 가입, 메일 인증에만 있다.
- 화면 가운데에 놓는 틀은 넣지 않는다. storage 는 레이아웃이, trip 과 calendar 는 라우트가 맡는다.

### 확인할 것

- [ ] 카드가 이름 있는 영역이다. `Card` 는 이름 없는 `div` 이므로 `role='region'` 과 `aria-labelledby` 를 주고, 제목 id 는 `useId` 로 만든다
- [ ] 화면마다 `h1` 이 하나다
- [ ] trip 의 꼬리말은 문장과 링크가 한 줄로 이어진다. `CardFooter` 는 가로 배치라 두 조각으로 떨어질 수 있다
- [ ] trip 세 화면의 여백이 24px 에서 12px 로 줄고 제목 모양이 바뀐 것을 화면으로 확인했다
- [ ] trip 메일 인증 화면의 설명은 결과에 따라 바뀐다

## 로그인 폼과 비밀번호 입력칸

### 새 파일

- `src/features/auth/login-form.tsx`
- `src/shared/ui/password-input.tsx`
- 사이트별 조립: `src/widgets/iidx-rank/auth/auth-dialog.tsx`, `src/widgets/trip/auth/login-widget.tsx`

### 원본 파일

- `apps/iidx-rank/src/features/auth-dialog/auth-dialog.tsx`
- `apps/trip/features/auth/login-form.tsx`
- `apps/trip/features/auth/signup-form.tsx` 의 비밀번호 칸
- `apps/trip/widgets/auth/login-widget.tsx`
- `apps/trip/entities/auth/auth.validate.ts`
- `apps/trip/app/[locale]/(public)/login/page.tsx`

### 모양

```ts
type LoginValues = { identifier: string; password: string }
type LoginFormLabels = { identifier: string; identifierPlaceholder?: string; password: string; showPassword: string; hidePassword: string; submit: string; submitting: string }
LoginForm: FC<{ schema: z.ZodType<LoginValues, LoginValues>; identifierType: 'email' | 'text'; labels: LoginFormLabels; errorMessage: string | null; isPending: boolean; onSubmit: (values: LoginValues) => void }>
PasswordInput: FC<Omit<ComponentProps<'input'>, 'type'> & { showLabel: string; hideLabel: string }>
```

- 비밀번호 칸은 Sharpening 의 `InputGroup`, `InputGroupAddon`, `Input`, `Button` 으로 만든다.
- 폼은 번역 함수를 부르지 않는다. 위젯이 번역한 문구로 `schema` 와 `labels` 를 만든다.
- 소셜 버튼, 구분선, 가입 화면으로 가는 버튼은 부모가 폼 밖에 놓는다.

### 사이트마다 다른 것

- 식별자: iidx-rank 는 이메일만, trip 은 이메일이나 사용자명이다. `@` 로 나누는 판단은 trip 위젯에 둔다.
- 자동 완성: `email` 이면 `autoComplete='email'`, `text` 면 `username` 이다.
- 성공한 뒤: iidx-rank 는 대화상자를 닫고 알림을 띄운다. trip 은 돌아올 주소로 간다.
- 검증: 비밀번호는 두 사이트 모두 8자에서 128자다. trip 은 식별자의 앞뒤 공백을 지운다.
- 비밀번호 보기 버튼은 iidx-rank 에 새로 생긴다. trip 가입 폼은 버튼 하나로 두 칸을 바꿨지만 칸마다 하나씩 생긴다.

### 확인할 것

- [ ] `login-form.tsx` 첫머리에 `'use no memo'` 가 있다. React Compiler 가 `register()` 를 기억해 두면 값이 저장되지 않은 적이 있다. 근거는 `apps/trip/docs/acknowledge/0018-rhf-register-react-compiler-opt-out.md` 다
- [ ] 입력 오류가 번역된 문구로 보인다. `validation.` 으로 시작하는 키가 화면에 나오지 않는다
- [ ] 입력칸과 오류 문구가 `aria-describedby` 로 이어진다. 오류가 없으면 붙이지 않는다
- [ ] 서버 오류는 `role='alert'` 로 읽힌다
- [ ] 다시 제출하면 이전 서버 오류가 지워진다
- [ ] 네트워크 실패 문구가 보인다. 위젯이 요청을 `try` 로 감싸고 `errorMessage` 로 넘긴다
- [ ] 비밀번호 보기 버튼은 `type='button'` 이고 이름이 상태에 따라 바뀐다. 눌러도 폼이 제출되지 않는다
- [ ] 비밀번호 관리자가 로그인 칸은 `current-password`, 가입 칸은 `new-password` 로 알아본다
- [ ] iidx-rank 의 대화상자를 닫으면 다음에 열 때 로그인 화면부터 나온다
- [ ] iidx-rank 의 대화상자는 바깥에서 여는 방식과 자식 버튼으로 여는 방식이 모두 동작한다. 쓰는 파일은 9개다
- [ ] iidx-rank 의 대화상자 아래에 개인정보처리방침 링크가 있다
- [ ] trip 로그인 성공 뒤 새로고침으로 서버 화면이 로그인 상태가 된다

## 인증 오류 코드와 문구 키

### 새 파일

- `src/entities/auth/auth-error.ts`

문구는 `src/shared/iidx-rank/messages` 와 `src/shared/trip/messages` 의 사이트 파일에 남긴다. 공통 파일은 오류를 키로 바꾸는 일만 한다.

### 원본 파일

- `apps/iidx-rank/src/entities/auth/auth-error.ts`
- `apps/iidx-rank/src/shared/constants/auth.ts` 의 `AUTH_ERROR_STATUS`
- `apps/trip/entities/auth/auth.error.ts`

### 모양

```ts
export const getAuthErrorKey = (failure: AuthFailure) => AuthErrorKey
export const getSocialAuthErrorKey = (code: string) => SocialAuthErrorKey
export const AUTH_ERROR_KEYS // 두 함수가 돌려줄 수 있는 모든 키
```

- 키는 모두 `auth.errors.` 로 시작한다. trip 의 번역 함수가 이 접두사를 보고 번역한다.
- 확인 순서는 네트워크 실패, 상태 429, 아는 코드, 상태 500 이상, 나머지다. trip 의 동의 저장 실패는 상태 500 과 코드를 함께 돌려주므로 코드를 먼저 본다.

### 사이트마다 다른 것

iidx-rank 의 문구 키를 아래처럼 옮긴다. 문장은 바꾸지 않는다.

| 지금 키 | 새 키 |
| --- | --- |
| `auth.networkError` | `auth.errors.NETWORK_ERROR` |
| `auth.rateLimited` | `auth.errors.RATE_LIMITED` |
| `auth.serviceUnavailable` | `auth.errors.SERVICE_UNAVAILABLE` |
| `auth.originRejected` | `auth.errors.INVALID_ORIGIN` |
| `auth.emailExists` | `auth.errors.USER_ALREADY_EXISTS` |
| `auth.invalidCredentials` | `auth.errors.INVALID_EMAIL_OR_PASSWORD` |
| `auth.authError` | `auth.errors.fallback` |
| `auth.socialAccountNotLinked` | `auth.errors.SOCIAL_ACCOUNT_NOT_LINKED` |
| `auth.socialCancelled` | `auth.errors.SOCIAL_CANCELLED` |
| `auth.socialEmailMissing` | `auth.errors.SOCIAL_EMAIL_MISSING` |
| `auth.socialError` | `auth.errors.SOCIAL_ERROR` |

- 네트워크, 429, 500 이상, 출처, 소셜 로그인 문구는 trip 에 없던 것이다. 세 언어로 새로 쓴다.
- 키의 모음은 두 사이트가 같다. iidx-rank 의 파일에도 trip 에만 있던 사용자명과 동의 키를 넣는다. 공통 함수가 돌려줄 수 있는 키가 빠지면 화면에 키가 그대로 보인다.
- iidx-rank 가 여러 코드에 같은 문장을 쓰던 것은 새 키마다 그 문장을 넣는다. 비밀번호 오류와 계정 생성 실패가 여기에 든다.
- `auth.emailInvalid`, `auth.passwordTooShort`, `auth.passwordTooLong` 은 입력 검증에도 쓰므로 지우지 않는다.

### 확인할 것

- [ ] 두 사이트의 세 언어 파일에 `auth.errors` 의 키가 모두 있다. 빠진 키를 찾는 테스트가 있다
- [ ] trip 가입에서 동의 저장이 실패하면 일반 서버 오류가 아니라 동의 문구가 보인다
- [ ] trip 가입 위젯은 응답의 상태도 함께 넘긴다. 코드가 없는 429 와 500 도 맞는 문구가 나온다
- [ ] trip 로그인 화면이 주소의 `error` 값을 읽어 첫 오류 문구로 보인다
- [ ] iidx-rank 의 e-amusement 오류 파일이 쓰는 출처와 서비스 문구 키도 함께 바꿨다. 파일은 `apps/iidx-rank/src/entities/eamusement/eamusement-error.ts` 다
- [ ] 소셜 로그인의 계정 연결 불가, 취소, 이메일 없음이 서로 다른 문구다
- [ ] 문구에 환경변수 이름 같은 서버 설정이 들어 있지 않다

## 돌아올 주소와 로그인 링크

### 새 파일

- `src/shared/lib/login-path.ts`

### 원본 파일

- `apps/blog/features/login/resolve-next-path.ts`
- `apps/blog/entities/session.client.ts` 의 `toSameOriginUrl`
- `apps/blog/features/site-header/login-cell.client.tsx`
- `apps/blog/features/comment/comment-sign-in-prompt.client.tsx`
- `apps/trip/widgets/auth/login-widget.tsx`
- `apps/trip/proxy.ts`

### 모양

```ts
export const NEXT_PATH_PARAM = 'next'
export const resolveNextPath = (value: string | string[] | undefined, options: { fallback: string; loginPaths?: readonly string[]; rootPath?: string }) => string
export const createLoginHref = (nextPath: string, options?: { loginPath?: string; homePath?: string }) => string
export const toSameOriginUrl = (path: string) => string
```

- 기본 로그인 주소는 `/login` 하나다. trip 은 `/login`, `/en/login`, `/ja/login` 을 넘긴다.
- `rootPath` 를 넘기면 그 구역 밖의 주소도 기본 주소로 바꾼다. `/admin/login` 과 `/manage/login` 이 따로 있는 gumyo 가 쓴다.
- `toSameOriginUrl` 은 브라우저에서만 부른다.

### 사이트마다 다른 것

- 기본 도착 주소는 blog `/`, calendar `/calendar`, storage `/storage`, trip 은 언어별 홈이다.
- `next` 에는 항상 언어 접두사까지 든 공개 주소와 쿼리를 넣는다. trip 의 링크 네 곳도 이 규칙으로 바꾼다.

`createLoginHref` 로 바꿀 곳은 아래와 같다.

- blog: 머리글의 로그인 칸, 댓글의 로그인 안내, 소셜 로그인의 실패 주소
- storage: `apps/storage/entities/drive/query.ts` 의 401 처리, `apps/storage/features/storage/storage-content.tsx`
- trip: `apps/trip/proxy.ts`, `apps/trip/shared/lib/session.ts`, `apps/trip/widgets/community/board-list.tsx`, `apps/trip/widgets/community/comments-widget.tsx`, `apps/trip/widgets/community/post-detail-widget.tsx`, `apps/trip/widgets/trip-viewer/trip-like-button.tsx`

### 확인할 것

- [x] 다른 도메인으로 가는 값은 기본 주소로 바뀐다. 문자열 모양이 아니라 URL 로 해석한 출처로 판단한다
- [x] 로그인 화면으로 되돌아가는 값은 기본 주소로 바뀐다. 언어 접두사가 붙은 로그인 주소도 같다
- [x] 값이 여러 개이거나 `/` 로 시작하지 않으면 기본 주소를 쓴다
- [x] 홈에서 누른 로그인 링크에는 `next` 가 붙지 않는다
- [ ] trip 의 영어 화면에서 로그인하면 `/en/trips` 로 돌아온다. next-intl 의 `useRouter` 는 접두사를 한 번 더 붙이므로 `next/navigation` 의 것을 쓴다
- [ ] trip 의 로그인 링크를 누르고 돌아왔을 때 언어가 바뀌지 않는다
- [ ] blog 의 로그인 칸은 누른 순간의 주소와 쿼리를 쓰고, 새 탭으로 열기를 막지 않는다
- [ ] storage 에서 작업하다 세션이 끝나면 로그인한 뒤 보던 화면으로 돌아온다
- [x] 모든 사이트의 쿼리 이름이 `next` 다

## 인증 상수와 역할

### 새 파일

- `src/shared/constants/auth.ts`
- `src/shared/lib/is-admin-role.ts`
- 사이트 전용 값: `src/shared/iidx-rank/constants/auth.ts`, `src/shared/trip/constants/auth.ts`

### 원본 파일

- `apps/iidx-rank/src/shared/constants/auth.ts`
- `apps/iidx-rank/src/shared/constants/user-role.ts`
- `apps/trip/shared/constant/auth.ts`
- `apps/trip/entities/auth/auth.role.ts`

### 모양

```ts
export const USER_ROLE = { ADMIN: 'admin', USER: 'user' } as const
export const SOCIAL_PROVIDERS = ['github', 'google', 'naver'] as const
export type SocialProvider = (typeof SOCIAL_PROVIDERS)[number]
export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 128
export const isAdminRole = (role: string | null | undefined) => boolean
```

### 사이트마다 다른 것

- 쓸 제공자는 사이트가 고른다. iidx-rank 와 trip 은 `['github', 'naver'] as const satisfies readonly SocialProvider[]` 와 그 타입을 자기 상수 파일에 둔다. 공통 타입을 그대로 쓰면 google 이 들어와 문구 표의 타입이 깨진다.
- trip 에만 남는 값: 쿠키 접두사, 사용자명 길이와 규칙, 역할 칸의 길이.
- iidx-rank 에만 남는 값: 운영 출처 목록. `vercel.app` 주소와 `oAuthProxy` 플러그인은 도메인을 옮긴 뒤 뺀다.

### 확인할 것

- [ ] `'admin'` 을 직접 적은 비교가 없다. blog 는 `load-article-list.ts` 와 `use-viewer.client.ts`, resume 은 `resume.tsx` 다. 편집 화면의 두 곳은 `requireHubAdmin` 이 맡는다
- [ ] iidx-rank 의 네 곳도 `isAdminRole` 을 쓴다: `board.server.ts`, 곡 목록 동기화 route, 기록표 페이지, 글쓰기 페이지
- [x] 역할이 없거나 모르는 값이면 관리자가 아니다. trip 의 테스트를 그대로 옮겼다
- [ ] iidx-rank 와 trip 의 로그인 화면에 google 버튼이 나오지 않는다
- [ ] DB 스키마와 관리자 지정 스크립트가 같은 역할 상수를 쓴다

## 자체 인증 서버의 공통 조각

### 새 파일

- `src/shared/server/create-auth-route.ts`
- `src/shared/server/create-session-reader.ts`
- `src/shared/server/pick-social-credentials.ts`

### 원본 파일

- `apps/iidx-rank/src/app/api/auth/[...all]/route.ts`
- `apps/iidx-rank/src/shared/server/auth.ts` 의 `getSession`
- `apps/iidx-rank/src/shared/server/social-providers.ts`
- `apps/trip/app/api/auth/[...all]/route.ts`
- `apps/trip/app/api/auth/sign-up/route.ts` 의 응답 처리
- `apps/trip/shared/lib/session.ts`
- `apps/trip/shared/lib/auth-capabilities.ts`

### 모양

```ts
export const createAuthRoute = (getAuth: () => { handler: (request: Request) => Promise<Response> }) => { GET: RouteHandler; POST: RouteHandler }
export const withPrivateAuthHeaders = (response: Response) => Response
export const createSessionReader = <T>(options: { getAuth: () => { api: { getSession: (input: { headers: Headers; query: { disableRefresh: true } }) => Promise<T | null> } }; cookiePrefix?: string }) => () => Promise<T | null>
export const pickSocialCredentials = (pairs: Partial<Record<SocialProvider, { clientId?: string; clientSecret?: string }>>) => Partial<Record<SocialProvider, { clientId: string; clientSecret: string }>>
```

- `withPrivateAuthHeaders` 는 `create-auth-route.ts` 에서 함께 내보낸다. trip 의 가입 route 도 쓴다. 가입 route 는 `auth.api` 를 직접 부르므로 실패한 쿼리의 오류가 그대로 던져진다. 처리 함수를 `createAuthRoute` 에 `handler` 로 넘겨 같은 503 과 기록을 쓴다.
- 인증 서버를 만드는 `getAuth` 는 사이트마다 `src/entities/<사이트>/auth/auth.server.ts` 에 있다.
- `createSessionReader` 는 세션을 연장하지 말라고 요청한다(`disableRefresh: true`). 화면을 그리는 서버 코드는 쿠키를 쓸 수 없어 DB 의 세션만 연장된다. 그러면 뒤이은 브라우저의 조회는 연장할 때가 아니라고 보고 쿠키를 다시 주지 않아, 매일 방문해도 처음 받은 쿠키의 기한에 로그아웃된다. 원본 두 앱에 있던 결함이다. `nextCookies` 는 `RSC: 1` 머리글이 있는 요청만 막아 주소로 처음 여는 화면에는 효과가 없다.
- 그래서 쿠키는 브라우저의 세션 조회(`/api/auth/get-session`)만 연장한다. 로그인한 사용자가 쓰는 셸마다 이 조회가 한 번 있어야 한다. iidx-rank 는 `ViewerIdentitySync` 의 `useSession` 이 한다.
- better-auth 는 실패한 DB 쿼리를 인자까지 기록한다. 이메일, 비밀번호 해시, 세션 토큰, 소셜 로그인의 `codeVerifier` 가 들어 있다. 사이트의 인증 설정에 아래 두 가지를 모두 넣어 막는다. 본보기는 `tests/support/create-test-auth-server.ts` 에 있다.
    - `onAPIError: { throw: true }`: 오류가 `createAuthRoute` 까지 올라와 503 과 줄인 기록으로 바뀐다. 넣지 않으면 better-auth 안의 better-call 이 먼저 잡아 `console.error` 로 직접 기록하고 본문 없는 500 을 보낸다. 이 기록은 `logger` 를 거치지 않는다. 틀린 비밀번호의 401 은 이 설정과 관계없이 그대로다.
    - `logger.log`: better-auth 가 스스로 잡아 남기는 오류가 따로 있다. 세션 조회의 실패가 여기에 들고, `/get-session` 은 503 이 아니라 better-auth 의 500(`FAILED_TO_GET_SESSION`)으로 답한다. 받은 인자를 `src/shared/api/api-error.ts` 의 `toLoggableError` 로 줄여 기록하는 함수를 넣는다.
- `createSessionReader` 는 조회가 실패하면 `toApiError` 로 바꿔 던진다. 화면을 그리다 던진 오류는 Next 가 원인까지 기록하는데, 실패한 쿼리의 인자에 세션 토큰이 있다.

### 사이트마다 다른 것

- 쿠키 접두사: trip 은 `trip`, iidx-rank 는 기본값이다. iidx-rank 의 이름을 바꾸면 모든 로그인이 풀린다.
- 환경변수 이름: 비밀 값의 이름이 `*_SECRET_KEY` 와 `*_CLIENT_SECRET` 으로 다르다. 부르는 쪽이 값을 넘긴다.
- trip 의 메일 인증 사용 여부는 `src/entities/trip/auth` 에 남긴다.
- trip 의 `requireUser` 도 `src/entities/trip/auth` 에 남기고 `next` 를 붙인다. 언어는 지금처럼 요청에서 읽고, 읽지 못하면 기본 언어를 쓴다.

### 확인할 것

- [ ] 인증 서버는 요청이 왔을 때 만든다. trip 환경변수 없이 전체 빌드가 끝난다
- [ ] 서버마다 `baseURL` 과 비밀 값을 설정에 직접 넘긴다. `request.url` 의 출처에 기대지 않는다
- [ ] 응답의 쿠키가 여러 개여도 하나씩 따로 나간다. `getSetCookie()` 로 읽는다. trip 의 가입 응답도 같다
- [x] 인증 응답에 `Cache-Control: private, no-store` 와 `Pragma: no-cache` 가 붙는다
- [x] 인증 서버를 만들지 못하면 503 이다. 본문에는 코드만 넣고 문구는 화면이 정한다
- [x] `createSessionReader` 는 조회가 실패하면 `ApiError` 를 던진다. null 은 비로그인일 때만이다. iidx-rank 는 이 차이로 장애 때 로그인한 화면을 유지한다
- [x] 세션 쿠키가 없으면 DB 를 읽지 않는다
- [x] 한 화면을 그리는 동안 세션을 여러 번 읽어도 DB 조회는 한 번이다
- [x] 서버가 세션을 먼저 읽어도 뒤이은 브라우저의 조회가 쿠키를 연장한다. 실제 better-auth 와 메모리 DB 로 7일과 30일 설정을 시험한다
- [ ] trip 의 로그인한 셸(`apps/trip/widgets/app-shell/app-frame.tsx`)에서 브라우저의 세션 조회를 한 번 부른다. 지금은 공개 머리글에만 있어, 그대로 옮기면 로그인한 화면만 쓰는 사람의 쿠키를 연장할 곳이 없다
- [x] 두 설정을 넣으면 가입, 로그인, 소셜 로그인 시작의 DB 쿼리가 실패했을 때 인증 route 가 503 과 코드만 답하고, 로그에 쿼리의 인자가 없다. 실제 better-auth 와 libSQL 로 시험한다
- [x] 두 설정을 넣으면 DB 가 끊겨 세션을 읽지 못해도 `createSessionReader` 가 던진 오류와 로그에 세션 토큰이 없다
- [ ] iidx-rank 와 trip 의 인증 설정에 `onAPIError: { throw: true }` 와 `logger` 를 모두 넣었다. DB 를 끊고 가입, 로그인, 로그인한 화면 열기를 해도 로그에 이메일, 비밀번호 해시, 세션 토큰이 없다
- [x] 아이디와 비밀 값이 모두 있는 제공자만 켜진다. 순서는 github, naver 다
- [x] 쓰는 곳이 없던 `isSocialProvider` 는 지웠다

## API route 의 세션 확인

### 새 파일

- `src/shared/server/with-session.ts`
- 사이트별 연결: `src/entities/iidx-rank/auth/with-session.server.ts`, `src/entities/trip/auth/with-session.server.ts`

### 원본 파일

iidx-rank 는 13개 파일의 16곳이다.

- `apps/iidx-rank/src/app/api/blocks/route.ts`
- `apps/iidx-rank/src/app/api/blocks/[handle]/route.ts`
- `apps/iidx-rank/src/app/api/board/board-http.ts`
- `apps/iidx-rank/src/app/api/board/mine/route.ts`
- `apps/iidx-rank/src/app/api/cache/refresh/route.ts`
- `apps/iidx-rank/src/app/api/catalog/sync/route.ts`
- `apps/iidx-rank/src/app/api/files/route.ts`
- `apps/iidx-rank/src/app/api/import/records/route.ts`
- `apps/iidx-rank/src/app/api/import/status/route.ts`
- `apps/iidx-rank/src/app/api/preferences/display/route.ts`
- `apps/iidx-rank/src/app/api/profiles/me/route.ts`
- `apps/iidx-rank/src/app/api/profiles/[handle]/follow/route.ts`
- `apps/iidx-rank/src/app/api/records/route.ts`

trip 은 12개 파일의 13곳이다.

- `apps/trip/app/api/admin/reports/route.ts`
- `apps/trip/app/api/ai/conversations/[conversationId]/route.ts`
- `apps/trip/app/api/ai/jobs/[jobId]/route.ts`
- `apps/trip/app/api/ai/models/route.ts`
- `apps/trip/app/api/developer-tokens/route.ts`
- `apps/trip/app/api/developer-tokens/[tokenId]/route.ts`
- `apps/trip/app/api/trips/route.ts`
- `apps/trip/app/api/trips/favorites/route.ts`
- `apps/trip/app/api/trips/[tripId]/route.ts`
- `apps/trip/app/api/trips/[tripId]/members/route.ts`
- `apps/trip/app/api/trips/[tripId]/user-state/route.ts`
- `apps/trip/app/api/uploads/route.ts`

### 모양

```ts
export const createWithSession = <S>(options: { getSession: () => Promise<S | null>; onUnauthorized: () => Response }) => <C>(handler: (request: Request, context: C, session: S) => Promise<Response>) => (request: Request, context: C) => Promise<Response>
```

바깥은 `src/shared/server/route-handler.ts` 가 감싸 오류를 응답으로 바꾼다. `onUnauthorized` 는 응답을 돌려주거나 `ApiError` 를 던진다.

### 사이트마다 다른 것

- 401 의 코드와 문구: iidx-rank 는 `AUTH_REQUIRED`, trip 은 `UNAUTHORIZED` 다. 앱 밖의 확장 프로그램이 iidx-rank 의 코드를 읽으므로 바꾸지 않는다.
- iidx-rank 의 쓰기 요청은 출처를 먼저 본다. `src/entities/iidx-rank/auth/require-writer.ts` 가 출처 검사와 세션 확인을 묶는다. 모양은 [서버 공통 문서](./server-infra.md) 에 있다.
- 관리자 확인은 HOF 에 넣지 않고 처리 함수 안에서 `isAdminRole` 로 한다.

### 확인할 것

- [ ] 세션 조회가 실패하면 401 이 아니라 각 route 가 돌려주던 장애 코드가 나온다. `records`, `cache/refresh`, `import`, `catalog/sync` 는 503 `AUTH_UNAVAILABLE` 이고 나머지는 자기 코드다
- [ ] 장애 문구에 환경변수 이름이 들어 있지 않다
- [ ] 비로그인도 볼 수 있는 route 는 감싸지 않는다. iidx-rank 의 공개 프로필과 기록, 확장 프로그램 세션, trip 의 좋아요와 댓글 조회다
- [ ] 확장 프로그램 세션 route 는 비로그인에 200 과 빈 사용자를 돌려준다
- [ ] iidx-rank 의 기록 가져오기는 확장 프로그램 출처도 받으므로 `require-writer.ts` 를 쓰지 않는다
- [ ] 출처 거절 코드는 `ORIGIN_NOT_ALLOWED` 하나다. 동기화 route 의 `ORIGIN_FORBIDDEN` 을 바꾼다
- [ ] trip 의 개발자 토큰 route 두 개도 공통 오류 처리를 쓰고 `unstable_rethrow` 를 거친다
- [ ] iidx-rank 의 응답은 지금처럼 `private, no-store` 다

## cron 호출 인증

### 새 파일

- `src/shared/server/cron-auth.ts`

### 원본 파일

- `apps/iidx-rank/src/app/api/catalog/sync/route.ts` 의 `GET`
- `apps/trip/app/api/cron/ai-dispatch/route.ts`

### 모양

```ts
export const isCronAuthorized = (request: Request, secret: string | undefined) => boolean
```

`Authorization: Bearer <비밀 값>` 을 확인한다. 길이를 먼저 비교하고 `timingSafeEqual` 을 쓴다.

### 사이트마다 다른 것

- 비밀 값은 `IIDX_CRON_SECRET` 과 `TRIP_CRON_SECRET` 으로 나눈다. 부르는 쪽이 넘긴다.
- 거절 응답의 모양은 각 route 의 형식을 유지한다. 둘 다 401 이다.
- 실행할 작업은 route 에 남긴다.

### 확인할 것

- [x] 비밀 값이 설정되지 않았으면 모두 거절한다
- [ ] 값이 틀리거나 머리글이 없으면 401 이다
- [ ] 비밀 값은 두 사이트 모두 32자 이상이어야 한다
- [ ] iidx-rank 의 cron 은 같은 날 이미 동기화했으면 다시 하지 않는다
- [ ] iidx-rank 의 관리자 수동 동기화(`POST`)는 그대로 동작한다
- [ ] trender 의 cron route 두 개는 옮기지 않았다

## 요청 출처 검사

### 새 파일

- `src/shared/server/trusted-origin.ts`

### 원본 파일

- `apps/iidx-rank/src/shared/server/http.ts` 의 `isTrustedOrigin`
- `apps/iidx-rank/src/shared/server/auth-origins.ts`
- `apps/calendar/entities/calendar/api.ts` 의 `verifyCsrf`

### 모양

```ts
export const isTrustedOrigin = (origin: string | null, allowedOrigins: readonly string[]) => boolean
export const assertTrustedOrigin = (request: Request, allowedOrigins: readonly string[]) => void
```

허용 목록과 정확히 비교하고 `Origin` 이 없으면 거절한다. `assertTrustedOrigin` 은 거절할 때 상태 403 의 `ApiError` 를 던진다. 출처에 따라 처리를 나누는 기록 가져오기는 `isTrustedOrigin` 을 쓴다. 허용 목록은 `src/shared/server/site-origin.ts` 의 `getTrustedOrigins(site)` 로 만든다. 운영에서는 그 사이트의 주소 하나, 개발에서는 `<사이트>.localhost:3000` 도 받는다.

### 사이트마다 다른 것

- iidx-rank 와 trip 은 쓰기 route 에서 쓴다.
- calendar 의 함수는 옮기지 않는다. Server Action 의 출처는 Next 가 `Origin` 과 `Host` 를 비교해 확인하고, 브라우저에서 hub 로 바로 보내는 요청은 hub 의 CORS 설정을 따른다.
- 확장 프로그램 출처를 확인하는 `isExtensionOrigin` 은 iidx-rank 에 남긴다.

### 확인할 것

- [x] 한 사이트의 출처로 다른 사이트의 쓰기 route 를 부르면 403 이다
- [x] 허용 목록을 `request.url` 로 만들지 않는다
- [x] 개발 주소 `<사이트>.localhost:3000` 에서 쓰기 요청이 통과한다
- [ ] nginx 가 `Host` 를 그대로 넘겨 calendar, blog, trip 의 Server Action 이 거절되지 않는다
- [ ] 크롬 확장 프로그램으로 iidx-rank 기록을 가져올 수 있다

## 계정 메뉴의 사용자 요약

### 새 파일

- `src/shared/ui/user-identity.tsx`
- `src/shared/lib/get-initials.ts`

아바타 `src/shared/ui/user-avatar.tsx` 와 신원 묶음은 [프로필 문서](./profile-user.md), 메뉴 틀 `src/features/account-menu/account-menu.tsx` 는 [셸 문서](./shell-navigation.md) 를 따른다. 여기에는 세션과 이어지는 부분만 적는다.

### 원본 파일

- `apps/blog/features/site-header/viewer-menu.client.tsx`
- `apps/iidx-rank/src/widgets/app-shell/app-shell.tsx`
- `apps/storage/features/header/user-dropdown.tsx`
- `apps/trip/features/app-shell/user-menu.tsx`

### 모양

```ts
UserIdentity: FC<{ name: string; avatarUrl: string | null; title?: ReactNode; badge?: ReactNode; description?: ReactNode; avatarClassName?: string; className?: string }>
export const getInitials = (name: string) => string
```

이름의 머리글자는 낱말마다 첫 글자를 따서 두 글자까지, 대문자로 쓴다.

### 사이트마다 다른 것

- 이름: trip 은 사용자명을 먼저 보이고 없으면 이름이다. iidx-rank 는 이름, 이메일, 메뉴 이름 순서로 있는 것을 쓴다.
- 배지: blog 의 관리자에게만 `ADMIN` 이 붙는다.
- 사진: hub 사이트와 trip 은 세션의 이미지를, iidx-rank 는 프로필의 사진을 쓴다.
- 로그아웃: `useSignOut` 을 widget 에서 연결하고 메뉴에는 `onSignOut` 만 넘긴다.
- calendar 와 gumyo 에는 계정 표시와 로그아웃이 새로 생긴다.

### 확인할 것

- [ ] iidx-rank 는 프로필의 사용자와 세션의 사용자가 같을 때만 프로필 값을 보인다
- [ ] iidx-rank 는 세션을 읽는 동안 이름 있는 로딩 표시를 보인다
- [ ] 이메일이 대문자로 바뀌어 보이지 않는다
- [ ] storage 는 세션을 읽는 동안 메뉴 자리를 비워 두어 머리글이 밀리지 않는다
- [ ] storage 의 비로그인 머리글에는 언어 선택이 나온다
- [ ] 메뉴를 여는 버튼에 이름이 있다. 메뉴의 아바타는 장식이라 대체 문구가 비어 있다

## iidx-rank 의 로그인 안내

### 새 파일

- `src/widgets/iidx-rank/auth/sign-in-prompt.tsx`

한 사이트 안의 중복이라 사이트 폴더에 둔다.

### 원본 파일

- `apps/iidx-rank/src/widgets/board-editor/board-sign-in-prompt.tsx`
- `apps/iidx-rank/src/widgets/profile-settings/profile-settings.tsx`
- `apps/iidx-rank/src/widgets/eamusement-handoff/eamusement-handoff-upload.tsx`

### 모양

```ts
SignInPrompt: FC<{ title: string; description: string }>
```

### 사이트마다 다른 것

- 제목과 설명만 다르다. 버튼 문구는 `navigation.signIn` 으로 같다.
- 뒤의 두 파일은 안내 조각만 바꾸고 나머지 화면은 그대로 둔다.
- `apps/iidx-rank/src/widgets/board-post/board-comments.tsx` 의 안내는 한 줄 배치라 넣지 않는다.

### 확인할 것

- [ ] 세 화면에서 버튼을 누르면 로그인 대화상자가 열린다
- [ ] 로그인하면 화면을 옮기지 않고 안내가 원래 내용으로 바뀐다
- [ ] 계정을 확인하는 동안에는 안내 대신 뼈대가 보인다. 로그인한 사용자에게 안내가 잠깐 보이지 않는다
- [ ] 기록 가져오기 화면은 로그인한 뒤 전송을 한 번만 시작한다

## trender 의 세션

로그인 방식을 사용자가 정한 뒤에 진행한다. 아래는 hub 계정으로 바꿀 때의 내용이다.

### 새 파일

- `src/widgets/trender/site-header/account-nav.tsx`
- 세션은 `src/entities/auth` 의 공통 파일을 쓴다.

### 원본 파일

- `apps/trender/app/api/auth/login/route.ts`
- `apps/trender/app/api/auth/logout/route.ts`
- `apps/trender/app/api/auth/me/route.ts`
- `apps/trender/entities/auth/auth.client.ts`
- `apps/trender/entities/auth/auth.repo.ts`
- `apps/trender/lib/auth/session.ts`
- `apps/trender/widgets/layout/auth-nav.tsx`

세션을 읽는 곳도 먼저 바꿔야 위 파일을 지울 수 있다.

- `apps/trender/app/bookmarks/page.tsx`
- `apps/trender/app/api/favorites/route.ts`
- `apps/trender/app/api/views/route.ts`
- `apps/trender/features/article/article-row.tsx`
- `apps/trender/features/article/mark-viewed.tsx`
- `apps/trender/features/common/bookmark-button.tsx`

### 모양

```ts
AccountNav: FC
```

`useViewer` 로 상태를 읽는다. 비로그인은 로그인 링크, 로그인은 북마크 링크와 로그아웃 버튼을 보인다.

### 사이트마다 다른 것

- 로그인 대화상자가 없어지고 공통 로그인 화면으로 간다. 로그인 라우트를 새로 만든다.
- 로그아웃할 때 지울 조회는 북마크와 읽음 기록이다. 지금은 모든 조회를 다시 읽는다.
- `features` 세 개는 세션뿐 아니라 북마크와 읽음 조회도 직접 한다. 데이터를 props 로 받게 바꾼다.

### 확인할 것

- [ ] 지금 계정에 묶인 북마크와 읽음 기록을 옮길지, 새로 시작할지 정하고 안내 문구를 만들었다
- [ ] trender 의 `/api/auth/*` route 가 남아 있지 않다. hub 로 넘기는 주소와 겹친다
- [ ] 비로그인으로 북마크 화면을 열면 로그인 안내가 보인다
- [ ] 로그아웃하면 목록의 북마크와 읽음 표시가 사라진다
- [ ] 비로그인에서는 읽음 기록을 보내지 않는다

## 합치지 않는 것

- trip 의 인증 클라이언트(`apps/trip/shared/lib/auth-client.ts`): `src/entities/trip/auth/auth-client.ts` 로 옮긴다. 사용자명 플러그인이 타입을 바꾸므로 공통에 넣으면 다른 사이트에 없는 함수가 보인다. 쓰는 곳이 없는 `adminClient` 는 뺀다.
- trip 의 가입, 약관 동의, 메일 인증: 입력칸과 서버 절차가 iidx-rank 와 달라 합치면 조건 속성만 늘어난다. 가입은 약관 동의를 기록하는 경로로만 되어야 한다.
  - `apps/trip/features/auth/signup-form.tsx`
  - `apps/trip/widgets/auth/signup-widget.tsx`
  - `apps/trip/widgets/auth/verify-email-widget.tsx`
  - `apps/trip/app/api/auth/sign-up/route.ts`
  - `apps/trip/entities/auth/auth.consent.ts`
  - `apps/trip/app/[locale]/(public)/signup/page.tsx`
  - `apps/trip/app/[locale]/(public)/verify-email/page.tsx`
- iidx-rank 의 가입 폼: `src/features/iidx-rank/auth/sign-up-form.tsx` 로 나눈다. 칸이 세 개이고 trip 과 필드가 다르다.
- better-auth 서버 설정(`apps/iidx-rank/src/shared/server/auth.ts`, `apps/trip/shared/lib/auth.ts`): DB, 플러그인, 가입 뒤에 하는 일, naver 연결 방식이 다르다. naver 를 하나로 맞추면 콜백 주소와 계정 연결이 바뀔 수 있다.
- 인증 테이블(`apps/iidx-rank/src/shared/server/db/auth-schema.ts`, `apps/trip/shared/db/schema/auth.ts`): DB 종류가 달라 Drizzle 정의를 함께 쓸 수 없다.
- 관리자 지정 스크립트(`apps/iidx-rank/scripts/seed-admins.ts`, `apps/trip/scripts/set-admin.ts`): 입력과 실행 시점이 다르다. iidx-rank 는 마이그레이션 다음, 서버 시작 전에 실행하는 순서를 지킨다.
- iidx-rank 의 계정 전환 동기화: 화면을 옮기지 않고 로그인하는 사이트가 하나다. 다른 탭의 로그아웃까지 받아 캐시를 비우므로 `authClient.useSession` 을 계속 쓴다. 파일의 새 자리는 아래 표에 있다.
- iidx-rank 의 제공자 Context 와 콜백 오류 알림: 로그인 대화상자를 9개 파일에서 열어 Context 가 필요하고, 오류는 아무 주소로나 돌아와 토스트로 알린 뒤 주소에서 지운다. 로그인 페이지가 있는 사이트에는 필요 없다. 파일의 새 자리는 아래 표에 있다.
- storage 의 인증 화면 2열 배치(`apps/storage/app/(auth)/layout.tsx`, `apps/storage/features/auth/auth-sidebar.tsx`): 쓰는 사이트가 하나다. 관리 화면 시안이 같은 배치를 쓰면 그때 올린다.
- trip 의 개발자 API 토큰 화면과 route: 토큰 테이블이 trip 에만 있다. 관리 화면에 토큰 화면이 생기면 목록 화면을 함께 쓸지 다시 본다.
  - `apps/trip/app/[locale]/(shell)/settings/api/page.tsx`
  - `apps/trip/app/api/developer-tokens/route.ts`
  - `apps/trip/app/api/developer-tokens/[tokenId]/route.ts`

### iidx-rank 전용 파일의 새 자리

계정 전환 동기화, 제공자 Context, 콜백 오류 알림의 파일이다. 파일 이름은 바꾸지 않는다.

| 원본 | 새 자리 |
| --- | --- |
| `apps/iidx-rank/src/entities/auth/use-viewer-identity.ts` | `src/entities/iidx-rank/auth/` |
| `apps/iidx-rank/src/shared/hooks/use-identity-transition.ts` | `src/shared/iidx-rank/hooks/` |
| `apps/iidx-rank/src/shared/hooks/use-social-providers.ts` | `src/shared/iidx-rank/hooks/` |
| `apps/iidx-rank/src/shared/providers/identity-transition-context.ts` | `src/shared/iidx-rank/providers/` |
| `apps/iidx-rank/src/shared/providers/identity-transition-provider.tsx` | `src/shared/iidx-rank/providers/` |
| `apps/iidx-rank/src/shared/providers/social-providers-context.ts` | `src/shared/iidx-rank/providers/` |
| `apps/iidx-rank/src/shared/providers/social-providers-provider.tsx` | `src/shared/iidx-rank/providers/` |
| `apps/iidx-rank/src/widgets/app-shell/social-sign-in-error-notice.tsx` | `src/widgets/iidx-rank/app-shell/` |
| `apps/iidx-rank/src/widgets/app-shell/viewer-identity-boundary.tsx` | `src/widgets/iidx-rank/app-shell/` |
| `apps/iidx-rank/src/widgets/app-shell/viewer-identity-sync.tsx` | `src/widgets/iidx-rank/app-shell/` |

- `IdentityTransitionProvider` 와 `SocialProvidersProvider` 는 iidx-rank 의 layout 에서 `SiteProviders` 안쪽에 둔다. 앞의 것은 `apps/iidx-rank/src/shared/providers/app-providers.tsx` 안에 있던 것을 꺼낸다.
- 제공자 타입은 `src/shared/iidx-rank/constants/auth.ts` 의 것을 쓴다.

## 테스트

옮길 때 함께 고치는 테스트다.

| 원본 | 할 일 |
| --- | --- |
| `apps/iidx-rank/src/entities/auth/__tests__/auth-error.test.ts` | 새 키로 기대값 수정 |
| `apps/trip/tests/entities/auth/auth.role.test.ts` | 공통으로 이동 |
| `apps/trip/tests/entities/auth/auth.validate.test.ts` | trip 에 유지 |
| `apps/trip/tests/entities/auth/auth.consent.test.ts` | trip 에 유지 |
| `apps/trip/tests/shared/auth-capabilities.test.ts` | 제공자와 메일 인증으로 나눔 |
| `apps/trip/tests/features/auth/auth-form-errors.test.tsx` | 로그인과 가입으로 나눔 |
| `apps/trip/tests/widgets/app-shell/public-header-actions.test.tsx` | 모의 대상의 경로 수정 |
| `apps/trip/tests/app/boards-page.test.tsx` | 모의 대상의 경로 수정 |

새로 쓰는 테스트다.

- [x] `resolveNextPath`: 다른 도메인, 로그인 주소, 언어 접두사가 붙은 로그인 주소, 여러 값
- [x] `getAuthErrorKey`: 확인 순서. 상태 500 과 아는 코드가 함께 온 경우
- [x] `createSessionReader`: 쿠키가 없을 때 null, 서버 오류일 때 `ApiError` 를 던짐, 기록에 세션 토큰이 없음
- [x] `createAuthRoute`: 쿠키 두 개, 503, 캐시 머리글, 실제 better-auth 의 DB 실패
- [x] `isTrustedOrigin` 과 `isCronAuthorized`: 값이 없을 때와 다를 때
- [x] `session-step.ts`: 언어 접두사와 쿼리가 든 `next`, 세션 쿠키가 있을 때 통과
- [x] `useSignOut`: 실패하면 조회를 지우지 않고 `onError` 를 부름
