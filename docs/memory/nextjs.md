# Next.js 에서 주의할 점

기준은 Next.js 16.4.6 이다.

## 대상 파일

- `next.config.ts`, `src/proxy.ts`, `deploy/container/cache-handler.mjs`
- `src/app` 의 `layout.tsx`, `page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`
- `src/shared/api/hub-server-fetch.ts`, `run-hub-action.ts`, `src/shared/server/revalidate-site-path.ts`

## 리포트

사이트 16개가 앱 하나를 쓰므로 `next.config.ts` 의 설정은 모든 사이트에 걸린다. 오류 없이 조용히 틀어지는 것을 모았다. 결정과 이유는 [앱 하나로 합친 결정](../acknowledge/2026-12-25-single-app.md)에, 주소와 컨테이너의 자세한 내용은 [구조 문서](./single-app/structure.md)에 있다.

## 그리기

- `cacheComponents` 를 쓰지 않는다. Next 의 문서는 다음 메이저 버전에서 이 기능이 늘 켜지고 설정이 없어진다고 적었다. 메이저를 올리기 전에 `dynamic`, `revalidate`, `unstable_cache` 를 쓰는 화면을 어떻게 바꿀지 먼저 정한다.
- 공개 내용은 서버가 완성된 HTML 로 보낸다. 보는 사람에 따라 달라지는 조각만 브라우저에서 그리고 같은 크기의 자리를 둔다.
- 빌드 때 만든 화면은 서버를 다시 시작하면 빌드 때의 값으로 돌아간다. 태그나 경로로 갱신하는 데이터를 읽는 화면은 `connection()` 을 먼저 기다려 요청 때 그린다. 빌드가 hub 나 DB 를 부르는 것도 막는다.
- 주소마다 처음 요청될 때 만들어 저장하려면 `generateStaticParams` 가 빈 배열을 돌려주게 한다. 값이 정해져 있으면 `dynamicParams = false` 를 함께 둔다. 없으면 만들어 낸 주소의 404 도 하나씩 저장된다.
- iidx-rank, mail, portfolio, rbms, trip 의 화면에는 `generateStaticParams` 를 두지 않는다. 요청 머리글로 문구를 고르므로 실행할 때 500 이 난다.
- 저장하는 화면에 `dynamic = 'error'` 를 두면 누군가 쿠키나 머리글을 읽는 코드를 넣었을 때 바로 실패한다.
- `export const revalidate` 는 숫자를 그대로 적는다. 상수나 계산식은 읽지 못한다.
- 저장하는 화면의 갱신 주기는 화면, layout, 안에서 부른 `fetch` 의 `revalidate` 가운데 가장 짧은 값이다. 화면에 3600을 적어도 `fetchPublic` 의 기본값 300이 이긴다.
- 저장하는 화면에서 `useSearchParams` 를 쓰면 가장 가까운 `Suspense` 까지 서버 HTML 에서 빠진다.
- 캐시는 개발 서버로 확인할 수 없다. 빌드한 서버로 확인한다.

## 데이터 캐시

- 공개 조회에는 쿠키를 보내지 않는다. `fetch` 의 캐시 키에 머리글이 모두 들어가 방문자마다 캐시가 갈리고, 관리자가 받은 응답이 섞일 수 있다. 공개 조회는 `fetchPublic`, 보는 사람의 조회는 `fetchAsViewer` 를 쓴다.
- DB 조회는 `unstable_cache` 로 감싼다. 세션은 그 밖에서 확인한다. 결과는 JSON 으로 저장되므로 `Date` 와 `Map` 을 돌려주지 않는다.
- 결과를 바꾸는 값은 모두 키에 넣는다. 사용자 id 와, 저장할 때마다 올라가는 번호가 여기에 든다. 안에서 쓰지 않는 값처럼 보여도 빼지 않는다.
- 키의 앞에는 사이트 이름을 넣는다. 새 태그도 사이트 이름으로 시작한다. 이미 있는 태그의 이름은 바꾸지 않는다.
- 저장된 결과의 모양을 바꾸면 키의 버전을 올린다. 옛 모양을 새 코드가 읽어 공개 화면이 500 이 된 적이 있다. trip 은 `src/shared/trip/constants/cache.ts` 에 있다.
- 사용자마다 다른 내용이 든 화면은 통째로 저장하지 않는다. 함께 쓰는 데이터만 저장한다.
- 캐시는 프로세스의 메모리에만 있다. 다시 시작하면 비고, 컨테이너가 둘이면 비우는 일이 다른 쪽에 가지 않는다.

## 캐시 비우기

| 부르는 곳 | 방법 |
| --- | --- |
| Server Action | `updateTag(tag)`. 다른 곳에서 부르면 오류가 난다 |
| Route Handler | `revalidateTag(tag, { expire: 0 })` |
| 경로로 비울 때 | `revalidateSitePath(site, path, type)` |

- `revalidateTag(tag, 'max')` 는 다음 방문자에게 옛 값을 한 번 더 준다. 저장한 사람이 바로 봐야 하는 데이터에는 쓰지 않는다. 인자가 하나인 형태는 없어질 예정이고 타입 오류가 난다.
- 경로는 공개 주소가 아니라 내부 경로로 비운다. `next/cache` 의 `revalidatePath` 를 바로 쓰면 ESLint 가 막는다. `[id]` 처럼 변수가 든 경로에는 `page` 나 `layout` 을 함께 넘기고, `(shell)` 처럼 괄호로 묶은 폴더 이름도 적는다. 빠뜨리면 오류 없이 갱신되지 않는다.
- 화면이 보낸 태그나 경로를 그대로 비우지 않는다. 종류와 id 만 받아 정해 둔 목록에서 고른다. 예: `src/entities/trender/trender.action.ts`.
- 서버의 캐시를 비워도 브라우저의 조회 결과는 남는다. 조회 키도 함께 비우거나 `router.refresh()` 를 부른다.
- 한 브라우저의 Server Action 은 하나씩 차례로 간다. `Promise.all` 로 묶어도 동시에 가지 않는다.

## Server Action 과 주소의 함정

- Server Action 이 던진 오류의 문구와 코드는 운영 빌드에서 브라우저로 가지 않는다. 던지지 않고 `runAction` 이나 `runHubAction` 으로 결과 객체를 돌려준다. 브라우저에서는 `runServerAction` 으로 부르고 `unwrapActionResult` 로 푼다. 연결 실패도 같은 모양이 된다.
- `request.url` 의 출처는 방문한 도메인이 아니라 `localhost` 와 포트다. 경로와 쿼리만 읽는다. 출처를 비교하거나 절대 주소를 만들 때는 `src/shared/server/site-origin.ts` 를 쓴다.
- proxy 가 hub 로 넘긴 응답에는 Next 가 hub 의 내부 주소를 머리글에 적는다. 앱에서 지울 수 없어 nginx 가 `x-middleware-rewrite` 와 `x-nextjs-rewrite` 를 지우고 `/_next/data/` 를 404 로 막는다. nginx 설정을 바꿀 때 빼지 않는다.

## 404 와 오류

- `notFound()` 는 응답을 보내기 시작하기 전에 불러야 404 가 된다. `loading.tsx` 나 `Suspense` 안에서 부르면 화면은 404 여도 상태는 200 이다.
- `loading.tsx` 는 같은 폴더의 `layout.tsx` 를 감싸지 않는다. 있는 글인지는 `layout.tsx` 에서 먼저 확인한다. 위 폴더의 `loading.tsx` 는 아래 화면을 모두 감싸므로 `(home)` 같은 폴더로 묶어 자기 화면만 감싸게 한다.
- 저장하는 화면은 404 도 저장한다. 아직 공개하지 않은 주소를 누가 먼저 열면 공개한 뒤에도 태그를 비우거나 주기가 지날 때까지 404 다.
- 없는 주소는 사이트의 `[...rest]/page.tsx` 가 `notFound()` 를 부른다. `cacheComponents` 를 켰을 때는 이 방법의 상태가 200 이었다.
- 오류 화면은 `retry` 를 부른다. 서버의 데이터를 다시 읽는다. `reset` 은 오류 표시만 지워서 서버 오류가 풀리지 않는다.
- `cookies()`, `notFound()`, `redirect()` 는 오류를 던져 동작한다. `try` 로 감싸면 `catch` 에서 `unstable_rethrow(error)` 를 먼저 부른다.

## 검색 엔진과 메타데이터

- 요청 때 그리는 화면의 메타데이터는 기본값이면 본문 뒤에 붙어 올 수 있다. Next 가 따로 다루는 봇 목록에 AI 크롤러가 없어서 `htmlLimitedBots: /.*/` 로 늘 `head` 에 넣는다. 이 값은 기본 목록에 더해지지 않고 목록을 통째로 바꾼다. 봇 이름 몇 개만 적으면 기본 목록의 메신저와 검색 엔진이 빠진다.
- 요청 때 그리는 공개 화면에는 `loading.tsx` 를 두지 않는다. 크롤러가 뼈대를 먼저 받는다. 이동 중 표시는 `src/shared/ui/link-pending.tsx` 를 쓴다.
- `src/app/sites` 아래에는 `robots`, `manifest`, `icon`, `opengraph-image` 파일을 두지 않는다. 내부 경로가 주소에 들어가거나 인식되지 않는다.

## 주소

- 화면 코드는 `usePathname` 대신 `src/shared/hooks/use-site-pathname.ts` 를 쓴다. 정적 화면의 서버에서는 내부 경로가 나와 hydration 오류가 난다.
- 필터나 탭처럼 서버에 다시 묻지 않을 상태는 history API 로 쿼리만 바꾼다. 라우터로 바꾸면 화면을 다시 읽고 스크롤이 움직인다.

## 그림

- `deviceSizes` 와 `imageSizes` 는 blog 본문과 작은 그림의 폭에 맞춰 늘린 값이다.
- 형식은 WebP 하나다. AVIF 는 만드는 데 오래 걸리고 형식마다 캐시가 따로 생긴다.
- `minimumCacheTTL` 은 기본값 4시간을 쓴다. 저장된 그림을 비우는 방법이 없어 길게 두면 지운 그림이 그만큼 남는다.
- `next/image` 의 `priority` 는 Next 16 에서 없어질 예정으로 바뀌었다. 새로 쓰지 않는다. 본문의 첫 그림처럼 먼저 받을 것은 `loading='eager'` 로 둔다. `preload` 는 첫 화면에 꼭 보이는 한 장에만 쓴다.
- 로컬 그림은 import 한다. 문자열 경로로 쓰면 내용을 바꿔도 만료까지 옛 그림이 나온다.
- 허용하지 않은 호스트의 주소를 `next/image` 에 넘기면 화면 전체가 오류가 난다. 사용자가 쓴 주소는 `src/shared/lib/image/get-image-source.ts` 로 확인하고 나머지는 `img` 로 그린다. 허용 주소에 `**` 를 쓰지 않는다.
- trip 의 그림 주소는 빌드할 때 `TRIP_R2_PUBLIC_BASE_URL` 에서 읽는다. 실행할 때만 넣으면 그림이 나오지 않는다.

## 쓰지 않는 응답 본문

실행하는 곳에 따라 방법이 반대다.

| 곳 | 방법 | 이유 |
| --- | --- | --- |
| Next 서버의 `fetch` | `await response.arrayBuffer()` 로 끝까지 읽는다 | Next 가 GET 응답의 본문을 둘로 나눈다. 한쪽의 `body.cancel()` 은 다른 쪽이 끝날 때까지 기다려 요청이 멈춘다 |
| 서비스 워커 | `await response.body?.cancel()` 로 닫는다 | 읽지 않고 두면 연결을 차지해 설치가 끝나지 않는다 |

`fetch` 의 두 번째 인자에 `signal` 을 넘긴 요청은 Next 가 본문을 나누지 않는다. `aws4fetch` 는 `signal` 을 `Request` 안에 넣으므로 여기에 들지 않는다. Next 밖에서 돌리는 스크립트로는 이 문제가 드러나지 않는다.

## 빌드와 검사

- 타입 검사 전에 `next typegen` 을 실행한다. `.next/types` 에 옛 라우트의 타입이 남으면 없는 화면 때문에 실패한다. `bun run typecheck` 가 함께 실행한다.
- `server-only` 를 가져온 파일을 브라우저 코드가 가져오면 빌드가 실패한다. 타입만 필요하면 `import type` 을 쓴다.
- `next.config.ts` 의 `agentRules: false` 를 지우지 않는다. 지우면 `next dev` 가 루트 `AGENTS.md` 에 안내문을 써 넣는다.
- Server Action 의 본문 상한은 앱 전체에 2MB 다. blog 의 긴 글 때문이다.
- 서버 HTML 과 브라우저의 언어, 날짜, 저장된 값이 다르면 hydration 오류가 난다. 피하는 방법은 [frontend-pitfalls.md](./frontend-pitfalls.md)에 있다.
