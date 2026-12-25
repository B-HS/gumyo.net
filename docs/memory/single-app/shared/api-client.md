# API 호출과 조회의 공통 코드

기준일: 2026-12-25. hub 와 자체 API 를 부르는 코드, 응답과 오류의 모양, Server Action, TanStack Query 설정을 앱 하나에서 함께 쓰게 만드는 작업 문서다. 파일 이름과 위치는 `structure.md` 의 공통 파일 이름표를 따른다. 이 문서와 `structure.md` 가 다르면 `structure.md` 를 따른다.

원본 경로는 병합 전의 `apps/` 기준이다. "확인할 것" 은 합칠 때 사라지기 쉬운 동작이다. 구현한 사람이 하나씩 실행하거나 테스트로 확인하고 체크한다.

## 만드는 순서

앞의 것이 없으면 뒤의 것을 옮길 수 없다.

1. `http-status.ts`, `api-error.ts`, `api-envelope.ts`, `parse-api-response.ts`
2. `hub-url.ts`, `create-request-init.ts`, `client-fetch.ts`, `hub-server-fetch.ts`
3. `action-result.ts`, `run-action.ts`, `run-hub-action.ts`, `route-handler.ts`
4. `query-client.ts`, `query-provider.tsx`, `query-key.ts`, `optimistic-mutation.ts`, `site-providers.client.tsx`
5. `send-to-upload-server.ts`, `auth-client.ts` 와 데이터별 `src/entities`

여러 문서에 걸치는 파일이 있다. `route-handler.ts` 는 서버 공통 코드, `send-to-upload-server.ts` 는 업로드, `auth-client.ts` 는 로그인, `site-providers.client.tsx` 는 화면 틀과 테마의 작업에서도 다룬다. 파일은 하나만 만들고 여기 적은 확인 항목을 함께 본다. `auth-client.ts` 의 모양은 [로그인 문서](./auth-session.md), `site-providers.client.tsx` 의 모양은 [셸 문서](./shell-navigation.md) 를 따른다.

## 응답 봉투와 응답 해석

새 파일:

- `src/shared/api/api-envelope.ts`
- `src/shared/api/parse-api-response.ts`

원본:

- `apps/blog/lib/api/api-response.schema.ts`
- `apps/blog/lib/api/parse-api-response.ts`
- `apps/iidx-rank/src/shared/lib/api-client.ts`
- `apps/resume/shared/lib/fetch.ts`
- `apps/storage/shared/api/fetch.ts`
- `apps/storage/entities/drive/type.ts` (응답 타입 세 개)
- `apps/trip/shared/lib/api-response.ts`
- `apps/calendar/entities/calendar/types.ts` (`ApiResponse`)
- `apps/calendar/entities/ai/types.ts` (봉투를 푸는 부분)
- `apps/trip/widgets/ai/ai-trip-assistant.tsx` (`ApiEnvelope`)

모양:

```ts
type ApiResponse<T> = { success: true; data: T } | { success: false; error: { code: string; message: string; details?: Record<string, unknown> } }
createApiDataSchema<S extends z.ZodType>(data: S)
createApiPageSchema<S extends z.ZodType>(item: S)
createSuccessBody<T>(data: T): { success: true; data: T }
createErrorBody(code: string, message: string, details?: Record<string, unknown>)
createPathIdSchema(maxLength: number, message?: string)
parseApiResponse<S extends z.ZodType>(response: Response, schema: S): Promise<z.output<S>>
```

- blog 방식을 기준으로 한다. 스키마는 `data` 가 아니라 본문 전체를 받는다. 본문이 없는 204 는 `z.void()`, 봉투가 없는 세션 조회는 자체 스키마를 넘기면 되므로 옵션이 늘지 않는다.
- `paginationSchema`, `entityIdSchema`, `countSchema`, `isoDateStringSchema`, `offsetIsoDateStringSchema` 도 `api-envelope.ts` 에 둔다. 주소에 넣는 문자 ID 는 `createPathIdSchema` 로 검사한다. 빈 값, 너무 긴 값, `.` 과 `..` 을 거절한다.
- 봉투 객체를 만드는 함수는 여기에만 둔다. Server Action 과 route handler 가 함께 쓴다.
- 실패는 `!response.ok` 이거나 본문이 객체이고 `success === false` 인 경우다.
- 실패 본문의 `error` 는 `{ code, message, details? }` 객체다. hub 는 `details` 대신 `error.fields` 와 `error.existing` 을 준다. `parseApiResponse` 가 `code` 와 `message` 를 뺀 나머지를 `ApiError.details` 에 담는다. 운영이 이전 버전 hub 를 부르는 동안은 배열도 `VALIDATION_ERROR` 로 받고, 새 hub 로 바뀐 뒤 지운다.
- 업로드 서버의 응답은 이 함수를 거치지 않는다. 오류가 문자열인 형식이라 `send-to-upload-server.ts` 가 따로 푼다.
- 본문에 코드가 있으면 코드와 문구를 그대로 넘긴다. 없으면 상태 400, 401, 403, 404, 409, 413, 429 를 공통 코드로 바꾸고, 나머지는 `INVALID_RESPONSE` 로 한다. 어느 경우든 실제 HTTP 상태를 오류에 담는다.
- 성공 응답이 스키마와 다르면 `INVALID_RESPONSE` 와 상태 500 으로 던지고 주소와 이유를 로그에 남긴다.

사이트마다 다른 것:

- 데이터 스키마만 다르다. 부르는 쪽이 인자로 넘긴다.
- trip, calendar, storage 는 응답 스키마를 새로 쓴다.

확인할 것:

- [x] 로그인하지 않은 세션 조회(200 에 본문 `null`)를 오류로 읽지 않는다
- [x] 상태가 200 이어도 `success` 가 `false` 면 오류다
- [x] hub 의 오류 코드와 문구가 화면까지 온다. blog 는 모르는 코드를 상태별 코드로 바꾸고 문구를 버렸다
- [x] 일정과 일정 그룹 삭제는 204 라서 `z.void()` 를 쓴다
- [x] 파일과 폴더 삭제, 파일 수정, AI 모델 갱신은 `data` 가 있는 200 이다. `z.void()` 를 넘기면 실패하므로 데이터 스키마나 `createApiDataSchema(z.unknown())` 를 쓴다
- [x] 쪽 정보의 `totalPages` 를 필수로 두고 storage 화면의 직접 계산을 지웠다
- [x] 봉투가 없는 AI 응답을 통과시키지 않는다. calendar 는 통과시켰다
- [x] trip 의 `AiMessage`, `AiJob` 은 타입이 `Date` 지만 JSON 으로 받으면 문자열이다. 스키마에서 변환하거나 타입을 문자열로 고쳤다
- [x] JSON 이 아닌 오류 응답(예: 게이트웨이의 HTML)에서 해석 오류가 그대로 나오지 않는다

## 오류 클래스와 공통 코드

새 파일:

- `src/shared/api/api-error.ts`
- `src/shared/constants/http-status.ts`

원본:

- `apps/blog/lib/api/api-error.ts`
- `apps/blog/lib/api/http-status.constant.ts`
- `apps/blog/lib/api/api-response.schema.ts` (오류 코드)
- `apps/trip/shared/lib/api-response.ts` (`ApiError`, 상태 표)
- `apps/iidx-rank/src/shared/lib/api-client.ts` (`getApiErrorCode`)
- `apps/iidx-rank/src/shared/server/http.ts` (`API_STATUS`)
- `apps/storage/entities/drive/error.ts`
- `apps/calendar/entities/ai/api.ts` (`createAiChatError`)

모양:

```ts
class ApiError extends Error { readonly code: string; readonly status: number; readonly details?: Record<string, unknown>; constructor(code: string, message?: string, options?: { status?: number; details?: Record<string, unknown> }) }
isApiError(error: unknown): error is ApiError
getServerMessage(error: ApiError): string | null
COMMON_ERROR_MESSAGE = { NETWORK: string, UNAUTHORIZED: string } as const
getErrorMessage(error: unknown, messageByCode: Record<string, string>, fallback: string): string
toLoggableError(error: unknown): unknown
COMMON_ERROR_STATUS: Record<CommonErrorCode, number>
HTTP_STATUS = { NETWORK_FAILURE: 0, OK: 200, BAD_REQUEST: 400, ... } as const
```

공통 코드와 상태는 아래만 둔다.

| 코드 | 상태 |
| --- | --- |
| `VALIDATION_ERROR` | 400 |
| `MALFORMED_JSON` | 400 |
| `UNAUTHORIZED` | 401 |
| `FORBIDDEN` | 403 |
| `NOT_FOUND` | 404 |
| `CONFLICT` | 409 |
| `PRECONDITION_FAILED` | 412 |
| `PAYLOAD_TOO_LARGE` | 413 |
| `PRECONDITION_REQUIRED` | 428 |
| `RATE_LIMITED` | 429 |
| `INTERNAL_ERROR` | 500 |
| `INVALID_RESPONSE` | 500 |
| `NETWORK` | 0 |

- `code` 는 닫힌 목록이 아니라 문자열이다. hub 와 iidx-rank 는 도메인마다 다른 코드를 쓴다.
- `status` 를 넘기지 않으면 표에서 찾고, 표에 없으면 500 이다. `message` 를 넘기지 않으면 코드가 들어간다. `getServerMessage` 는 서버가 보낸 문구를 주고, 코드만 있는 오류에는 `null` 을 준다. 화면에 코드가 그대로 나오지 않게 문구를 고를 때는 이 함수를 쓴다.
- `getErrorMessage` 는 코드의 문구, 서버의 문구, 기본 문구 순서로 고른다. 문구 표와 기본 문구는 부르는 쪽이 넘긴다. 일정과 AI 의 한국어 안내가 함께 쓰는 두 문장은 `COMMON_ERROR_MESSAGE` 에 두고 표에 펼쳐 넣는다.
- 서버 로그에 오류를 남길 때는 `toLoggableError` 를 거친다. Drizzle 의 오류는 문구, 스택의 첫머리, `params` 에 저장하던 값이 들어 있다. 오류나 그 원인이 여기에 들면 이름, 코드, 쿼리 문장, 스택의 위치만 남긴다. 나머지 오류는 그대로 남긴다. 화면을 그리는 서버 코드가 던진 오류는 이 함수를 거치지 않고 Next 가 기록하므로 `toApiError` 로 바꿔 던진다.
- `BLOG_*` 코드는 데이터마다 나눠 `post.schema.ts`, `post-comment.schema.ts`, `category.schema.ts`, `blog-image.schema.ts`, `site-settings.schema.ts` 에 둔다. gumyo 의 관리 화면도 쓰므로 blog 폴더에 두지 않는다.
- 로그인 만료는 `code === 'UNAUTHORIZED'` 로 가린다. hub 는 AI, 메일, Spotify 자격 증명 오류에도 401 을 준다.
- 요청 한도 초과는 `status === 429` 로 가린다. hub 의 코드는 `RATE_LIMIT_EXCEEDED` 이고 iidx-rank 와 trip 은 `RATE_LIMITED` 다.

사이트마다 다른 것:

- 문구는 사이트가 가진다. `NETWORK`, `INVALID_RESPONSE`, `INTERNAL_ERROR` 의 문구를 사이트마다 두고 화면에 보일 때 바꾼다. 예외는 `COMMON_ERROR_MESSAGE` 의 `NETWORK` 와 `UNAUTHORIZED` 두 문장이다. 한국어만 쓰는 `src/entities` 의 일정과 AI 가 함께 쓴다.
- trip 의 `UPLOAD_NOT_CONFIGURED` 처럼 한 사이트만 쓰는 코드는 던질 때 `status` 를 넘긴다.

확인할 것:

- [x] trip 공개 API 가 412, 428 을, 이미지 업로드가 503 을 그대로 돌려준다. 던지는 곳은 `apps/trip/entities/trip/trip.repository.ts` 5곳, `apps/trip/entities/ai/ai.repository.ts` 1곳, `apps/trip/shared/lib/developer-api-handler.ts` 2곳, `apps/trip/app/api/uploads/route.ts` 1곳, `apps/trip/shared/lib/r2.ts` 1곳이다
- [x] `apps/trip/shared/lib/api-rate-limit.ts` 의 셋째 인자를 `{ details }` 로 바꿨다
- [x] trip 에서 문구 없이 던진 오류가 코드 문자열이 아니라 번역된 문구로 보인다. 지금은 `message` 의 기본값이 번역 키다. `translateMessage` 가 코드도 번역 키 표에서 찾게 한다
- [x] iidx-rank 의 `getApiErrorCode` 를 남겼다. `ApiError` 가 아닌 오류, `NETWORK`, `INVALID_RESPONSE` 는 `REQUEST_FAILED` 로 바꾼다. 크롬 확장 프로그램과의 계약(`apps/iidx-rank/docs/E-AMUSEMENT.md`)이다
- [x] iidx-rank 서버가 보낸 `INTERNAL_ERROR` 는 `REQUEST_FAILED` 로 바꾸지 않는다
- [x] blog 에서 새 글 저장이 상태 0 이나 500 이상으로 실패하면 "저장 여부를 확인하지 못함" 으로 멈춘다. 코드로만 가리면 502, 503 에서 자동 저장이 다시 돌아 글이 두 번 만들어진다. 대상은 `apps/blog/features/editor/use-editor-controller.ts` 의 `UNCONFIRMED_CREATE_CODES` 다
- [x] blog 편집기가 코드 없는 409(`CONFLICT`)도 글 충돌로 다룬다. 지금은 409 를 `BLOG_POST_CONFLICT` 로 바꾼다
- [x] blog 의 문구 표에 없는 코드가 와도 기본 문구가 나온다. `EDITOR_ERROR_MESSAGE` 는 모든 코드가 있다고 가정한다
- [x] blog 에서 `ApiFailureCode` 를 쓰던 타입을 `string` 으로 고쳤다. 댓글, 로그, 글 관리, 사이트 설정, 편집기에 있다
- [x] blog 미리보기(`apps/blog/app/(editor)/preview/[id]/page.tsx`)가 401 과 403 을 상태로 가려 404 를 보인다
- [x] storage 는 `ApiError` 가 아닌 오류에 `errorUnknown` 을, `NETWORK` 에 `errorNetwork` 를 보인다. `apps/storage/app/error.tsx` 도 코드를 그대로 보이지 않는다
- [x] calendar 의 토스트에 `NETWORK` 같은 코드가 나오지 않는다. `apps/calendar/entities/calendar/query.ts` 8곳, `apps/calendar/entities/ai/query.ts`, `apps/calendar/widgets/ai-chat/ai-chat-widget.tsx` 가 `error.message` 를 그대로 쓴다

## hub 주소와 쿼리 조립

새 파일: `src/shared/api/hub-url.ts`

원본:

- `apps/blog/lib/api/api-url.ts`
- `apps/blog/lib/api/create-search-params.ts`
- `apps/resume/shared/constants/api.ts`
- `apps/storage/shared/constant/api.ts`
- `apps/storage/proxy.ts` (CSP 의 `connect-src`)
- `apps/calendar/shared/constant/ai.ts` (주소)
- `apps/calendar/entities/calendar/api.ts` (주소)
- `apps/calendar/proxy.ts` (주소)

이 주소를 가져다 쓰는 `apps/storage/entities/drive/upload.ts` 와 `apps/storage/entities/drive/download.ts` 도 함께 바꾼다.

로그인과 세션 요청은 브라우저에서 hub 주소를 쓰지 않는다. `apps/storage/entities/auth/auth-client.ts`, `apps/calendar/shared/lib/auth-client.ts`, `apps/resume/entities/session/session.api.ts` 에서는 주소를 바꾸지 않고 없앤다. `apps/blog/next.config.ts` 의 `/api/auth` 전달은 `src/proxy.ts` 로 옮기고, 넘길 주소는 `createServerHubUrl` 로 만든다.

모양:

```ts
type HubQuery = Record<string, string | number | boolean | undefined>
getHubUrl(): string
getHubUploadUrl(): string
createHubUrl(path: string, query?: HubQuery): string
createServerHubUrl(path: string, query?: HubQuery): string
```

- 브라우저 주소는 `NEXT_PUBLIC_HUB_API_URL` 하나다. 서버는 `HUB_API_URL` 을 먼저 읽고 없으면 공개 주소를 쓴다. 이미지는 서버 밖에서 만들고 `NEXT_PUBLIC_` 값은 빌드할 때 고정되므로, 실행할 때 바꿀 수 있는 서버 값을 남긴다.
- 업로드 서버 주소는 `NEXT_PUBLIC_HUB_UPLOAD_URL` 이고 비어 있으면 hub 주소를 쓴다.
- 개발 기본값은 `http://localhost:9999` 다. 운영에서 hub 주소가 없으면 부르는 순간 오류를 던진다. 상수로 두면 파일을 불러올 때 던지게 되고, proxy 가 이 파일을 가져오므로 hub 를 쓰지 않는 사이트까지 멈춘다.
- 빈 문자열과 `undefined` 인 쿼리는 주소에 넣지 않는다.
- 경로에 넣는 식별자는 형식을 검사하고 `encodeURIComponent` 로 감싼다. 문자 ID 는 `createPathIdSchema` 로 검사한 값을 넘긴다. `..` 이나 빈 값이면 요청하지 않고 `ZodError` 를 던진다.
- API 경로 상수는 이 파일에 모으지 않는다. 데이터마다 `src/entities` 에 둔다.

사이트마다 다른 것: 없다. 모든 사이트가 같은 hub 를 부른다.

확인할 것:

- [x] `process.env.NEXT_PUBLIC_HUB_API_URL` 을 코드에 그대로 적었다. 변수 이름을 조립하면 브라우저 코드에 값이 들어가지 않는다
- [x] hub 주소 없이 띄운 운영 서버는 hub 를 부르는 순간 이름을 알리는 오류를 낸다. 빌드는 끝나므로 배포 전에 막는 일은 `check:env` 가 맡는다
- [x] 환경변수 없이 blog 와 resume 를 개발로 띄워도 운영 API 를 부르지 않는다. 지금은 운영 주소가 기본값이다. `docs/HANDOFF.md`, `docs/ARCHITECTURE.md`, `docs/memory/development-pitfalls.md` 의 안내를 함께 고친다. 새 앱은 `http://localhost:9999` 가 기본값이다. `HANDOFF.md` 와 `development-pitfalls.md` 에 남은 안내는 옛 앱을 따로 띄울 때의 것이다
- [x] storage 의 CSP `connect-src` 가 새 환경변수의 hub 주소와 업로드 주소를 담는다. 이름만 바꾸고 CSP 를 놓치면 브라우저 요청이 막힌다
- [x] storage 내려받기에서 `/api/` 로 시작하는 주소 앞에 hub 주소가 붙는다
- [x] 글 목록의 `isNotice`, `tagIds` 같은 조건이 이전과 같은 쿼리로 나간다
- [x] `docs/utils/local-hub/stack.ts` 의 환경변수 이름을 바꿨다. 이름은 `sites.ts` 에 있다

## 브라우저에서 부르는 fetch

새 파일:

- `src/shared/api/client-fetch.ts`
- `src/shared/api/create-request-init.ts`

원본:

- `apps/blog/lib/api/client-fetch.ts`
- `apps/blog/lib/api/create-request-init.ts`
- `apps/iidx-rank/src/shared/lib/api-client.ts` (`apiRequest`)
- `apps/resume/shared/lib/fetch.ts`
- `apps/trip/shared/lib/fetch.ts`
- `apps/trip/widgets/ai/ai-trip-assistant.tsx` (직접 부르는 fetch 세 곳)
- `apps/calendar/entities/ai/api.ts`
- `apps/calendar/entities/calendar/api.ts`
- `apps/storage/shared/api/fetch.ts`
- `apps/storage/entities/drive/upload.ts` (준비 요청)
- `apps/storage/entities/drive/download.ts`
- `apps/trender/entities/article/article.client.ts`
- `apps/trender/entities/auth/auth.client.ts`

모양:

```ts
type ApiRequestInit = { method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; body?: unknown; headers?: HeadersInit; signal?: AbortSignal }
createRequestInit(init: ApiRequestInit): RequestInit & { headers: Headers }
sendBrowserRequest(url: string, init?: RequestInit): Promise<Response>
clientFetch<S extends z.ZodType>(url: string, schema: S, init?: ApiRequestInit): Promise<z.output<S>>
type HubRequest = <S extends z.ZodType>(path: string, schema: S, query?: HubQuery) => Promise<z.output<S>>
fetchHub: HubRequest
```

- `fetchHub` 는 브라우저에서 hub 를 읽을 때 쓴다. 서버가 첫 화면을 채우는 조회 함수는 `HubRequest` 를 인자로 받고, 서버에서는 같은 모양인 `fetchAsViewer` 를 넘긴다.

- `credentials` 는 항상 `include` 다. 같은 출처 요청에서는 `same-origin` 과 결과가 같다.
- `body` 가 `FormData` 면 그대로 보내고 `Content-Type` 을 넣지 않는다. 나머지는 JSON 으로 바꾼다.
- 연결 실패는 `ApiError('NETWORK')` 로 바꾼다. 취소는 바꾸지 않고 다시 던진다.

사이트마다 다른 것:

- 주소는 `url` 인자로 가른다. hub 를 부르는 사이트는 `createHubUrl(...)`, 자체 API 를 부르는 iidx-rank, keyboard-studio, trip 은 상대 경로를 넘긴다.
- 추가 머리글은 `headers` 로 받는다. iidx-rank 의 `X-Import-Channel` 이 쓴다.
- calendar 와 storage 의 조회와 변경은 Server Action 을 거치지 않고 이 함수로 hub 를 부른다. 비울 Next 캐시가 없고, 운영 빌드에서는 Server Action 이 던진 오류의 문구와 코드가 브라우저로 가지 않기 때문이다.
- trender 는 hub API 로 옮길 때 함께 바꾼다.

확인할 것:

- [x] iidx-rank 확장 프로그램 가져오기가 `X-Import-Channel: extension` 을 보내고 기록의 경로가 `extension` 으로 남는다
- [x] calendar AI 답변을 중지하거나 답변 중에 새 질문을 보내도 오류 토스트가 뜨지 않는다. 화면은 `error.name === 'AbortError'` 로 중지를 가린다
- [x] 연결 중일 때와 본문을 읽는 중일 때 취소해도 `AbortError` 가 남는다
- [x] 이미지 업로드(`FormData`)가 iidx-rank 와 trip 에서 된다
- [x] iidx-rank 의 `cache: 'no-store'` 를 뺐고, 서버 응답의 `private, no-store` 는 남아 있다
- [x] trip 의 `clientFetch` 호출 13곳과 AI 화면의 fetch 세 곳에 응답 스키마가 있다
- [x] calendar 의 요청 변환을 옮겼다: 종일 일정의 종료일 하루 더하기와 빼기, 그룹 해제를 `null` 로 보내기, 넘기지 않은 `groupId` 를 본문에서 빼기, 상태를 대문자로 보내기, 보내기 전 입력 검사
- [x] calendar 구독이 없으면(`CALENDAR_SUBSCRIPTION_NOT_FOUND`) 새로 만든다
- [x] calendar 의 AI 제공자와 모델 조회는 재시도하지 않고, 제공자가 없으면 모델을 조회하지 않는다
- [x] storage 에서 세션이 만료된 채 변경하면 로그인 화면으로 간다
- [x] storage 여러 개 삭제에서 일부만 실패하면 실패한 수가 나온다
- [x] 로컬에서는 `docs/utils/local-hub` 의 중계를 거친다. hub 는 localhost 출처를 받지 않는다. 새 개발 주소를 중계의 허용 목록에 넣었다

예외로 두는 요청:

- `streamAiChat` 은 스트림을 읽어야 하므로 `clientFetch` 를 쓰지 않는다. 연결만 `sendBrowserRequest` 로 하고 오류는 `ApiError` 로 던진다.
- 업로드 서버로 파일을 보내는 요청은 `send-to-upload-server.ts` 가 맡는다.
- trip 의 가입 요청은 응답이 봉투가 아니라 better-auth 형식이다. `sendBrowserRequest` 만 쓴다. 연결이 끊겨도 버튼의 처리 중 상태가 풀리는지 확인한다.

## 서버에서 부르는 hub fetch

새 파일: `src/shared/api/hub-server-fetch.ts`

원본:

- `apps/blog/lib/api/server-fetch.ts`
- `apps/blog/lib/api/viewer-fetch.ts`
- `apps/blog/lib/cache/revalidate.constant.ts`
- `apps/storage/shared/api/fetch.ts`
- `apps/resume/shared/lib/fetch.ts`
- `apps/calendar/entities/calendar/api.ts`

모양:

```ts
type PublicFetchOptions = { tags: readonly string[]; revalidate?: number; query?: HubQuery; isPerVisitor?: boolean }
fetchPublic<S extends z.ZodType>(path: string, schema: S, options: PublicFetchOptions): Promise<z.output<S>>
fetchPublicOrNull<S extends z.ZodType>(path: string, schema: S, options: PublicFetchOptions): Promise<z.output<S> | null>
requestAsViewer(path: string, init?: ApiRequestInit & { query?: HubQuery }): Promise<Response>
fetchAsViewer<S extends z.ZodType>(path: string, schema: S, query?: HubQuery): Promise<z.output<S>>
fetchAsViewerOrNull<S extends z.ZodType>(path: string, schema: S, query?: HubQuery): Promise<z.output<S> | null>
```

- `server-only` 파일이다. 경로나 요청 설정을 인자로 받는 함수를 `'use server'` 파일에서 내보내지 않는다.
- 공개 조회는 쿠키를 보내지 않고 태그와 재검증 주기로 캐시한다. 사용자 조회는 `cache: 'no-store'` 다.
- 글 검색처럼 hub 가 방문자마다 한도를 세는 공개 조회에는 `isPerVisitor` 를 넘긴다. 로그인해 있어도 쿠키 없이 방문자 주소만 보내고 캐시하지 않는다. `tags` 와 `revalidate` 는 쓰지 않는다. 검색어가 없는 목록은 계속 캐시한다.
- `fetchAsViewer` 는 관리자가 상태를 골랐을 때처럼 로그인한 사람의 결과가 필요할 때만 쓴다. hub 가 관리자에게는 초안과 숨긴 글까지 준다.
- hub 에는 이름에 `better-auth.` 가 들어간 쿠키만 넘긴다.
- 연결 실패는 `ApiError('NETWORK')` 로 바꾼다. 그 전에 `unstable_rethrow` 를 부른다.

사이트마다 다른 것:

| 사이트 | 재검증 주기 |
| --- | --- |
| blog | 300초. 함수의 기본값 |
| resume | 60초 |
| trender 목록과 홈 | 60초. [trender 스펙](../trender-hub-spec.md) 1절의 추천안 |
| trender 기사와 리포트 상세 | 600초 |

서버와 브라우저가 같은 조회 옵션을 쓰는 곳은 `queryFn` 을 인자로 받는다. iidx-rank 의 `apps/iidx-rank/src/entities/board/board.query-options.ts` 가 이 방식이다. 기본값은 `clientFetch` 를 쓰는 함수, 서버에서는 `fetchPublic` 이나 `fetchAsViewer` 를 쓰는 함수를 넘긴다.

확인할 것:

- [x] 조회 옵션 파일이 `hub-server-fetch.ts` 를 가져오지 않는다. 가져오면 브라우저 빌드가 실패한다
- [x] resume 의 서버 조회를 `src/entities/web-resume/web-resume.server.ts` 로 나눴다. 쓰는 곳은 언어별 화면, 언어별 레이아웃, sitemap 이다
- [x] resume 화면은 `prefetchQuery` 가 아니라 `fetchQuery` 로 받는다. 조회가 실패하면 빈 화면을 캐시하지 않고 오류가 난다
- [x] storage 첫 화면의 폴더, 파일, 용량과 calendar 첫 화면의 일정, 그룹이 서버에서 온다
- [x] 없는 글은 `fetchPublicOrNull` 이 `null` 을 돌려줘 404 화면이 된다
- [x] 서버의 조회와 action 에서는 다른 이름의 쿠키(테마, 언어, 사이드바)가 hub 로 가지 않는다. proxy 가 넘기는 `/api/auth` 는 브라우저가 보낸 쿠키를 그대로 전달한다
- [x] 쿠키 이름 앞에 `__Secure-` 가 붙은 운영에서도 로그인이 유지된다
- [x] 세션이 만료된 채 calendar 를 열면 오류 화면이 아니라 로그인 화면으로 간다
- [x] 글 검색에서 hub 의 방문자별 한도가 방문자마다 따로 계산된다. 검색 요청에만 방문자 주소를 `X-Forwarded-For` 로 넘기고 그 요청은 캐시하지 않는다
- [x] 검색이 429 를 받으면 목록을 유지하고 다시 시도하라고 안내한다(점검 blog-01)

## Server Action 실행기와 결과

새 파일:

- `src/shared/api/action-result.ts` (타입, `runServerAction`, `unwrapActionResult`. 브라우저에서도 쓴다)
- `src/shared/api/run-action.ts` (`runAction`. 서버 전용)
- `src/shared/api/run-hub-action.ts` (`runHubAction`. 서버 전용)

원본:

- `apps/blog/lib/api/action-result.type.ts`
- `apps/blog/lib/api/run-server-action.ts`
- `apps/blog/lib/api/run-viewer-action.ts`
- `apps/blog/features/editor/run-editor-action.ts`
- `apps/trip/shared/lib/action-result.ts`

모양:

```ts
type ActionResult<T> = { success: true; data: T } | { success: false; error: { code: string; message: string; status: number; details?: Record<string, unknown> } }
runServerAction<T>(action: () => Promise<ActionResult<T>>): Promise<ActionResult<T>>
unwrapActionResult<T>(result: ActionResult<T>): T
runAction<T>(handler: () => Promise<T>): Promise<ActionResult<T>>
runHubAction<I extends z.ZodType, R extends z.ZodType>(options: { input: unknown; inputSchema: I; request: (input: z.output<I>) => { path: string; method: 'POST' | 'PUT' | 'PATCH' | 'DELETE'; body?: unknown }; responseSchema: R; invalidate: (input: z.output<I>, data: z.output<R>) => readonly string[] }): Promise<ActionResult<z.output<R>>>
```

- `runAction` 은 `redirect` 와 `notFound` 를 다시 던지고, `ApiError` 와 `ZodError` 를 결과로 바꾸고, 나머지는 로그를 남긴 뒤 `INTERNAL_ERROR` 로 바꾼다. trip 의 구현이 기준이다.
- `runHubAction` 은 blog 의 `runViewerAction` 을 `runAction` 위에 다시 쓴 것이다. 입력 검사, `requestAsViewer`, 응답 검사, `updateTag` 를 차례로 한다.
- `runServerAction` 은 브라우저에서 action 호출이 실패했을 때 `NETWORK` 결과로 바꾼다.
- `status` 는 action 결과에만 넣는다. HTTP 응답의 봉투에는 넣지 않는다.
- `runEditorAction` 은 별칭이라 옮기지 않는다.

사이트마다 다른 것:

- 실제 작업은 `handler` 로 받는다. trip 은 자체 DB 함수를 넘긴다.
- hub 를 고치는 action 은 비울 태그를 `invalidate` 로 넘긴다.
- Server Action 은 `updateTag` 가 필요한 blog, gumyo, resume 과 자체 DB 를 쓰는 trip 에만 둔다. calendar 와 storage 에는 두지 않는다. 이력서 저장은 지금 브라우저가 hub 를 바로 부르므로 action 을 새로 만들어 `src/entities/web-resume/web-resume.action.ts` 에 둔다. 모양은 [나머지 공통 조각](./other.md) 에 있다.

확인할 것:

- [x] action 안의 `redirect` 와 `notFound` 가 오류 결과로 바뀌지 않는다
- [x] `updateTag` 는 hub 가 성공을 답한 뒤에만 부른다
- [x] hub 와 연결이 끊기면 `INTERNAL_ERROR` 가 아니라 `NETWORK` 다. blog 는 `TypeError` 를 바꿨으므로 `requestAsViewer` 가 먼저 바꿔야 한다
- [x] hub 응답을 `schema.parse` 로 검사하지 않는다. `ZodError` 가 사용자의 입력 오류로 바뀐다. `parseApiResponse` 를 쓴다
- [x] trip 의 입력 오류는 첫 번째 문구(번역 키)가 그대로 온다
- [x] trip 의 알 수 없는 오류와 문구 없는 오류가 번역된 문장으로 보인다
- [x] `unwrapActionResult` 가 던지는 오류에 코드와 상태가 있다
- [x] blog 에서 `result.ok` 와 `result.code` 를 쓰던 파일 8개를 `success` 와 `error.code` 로 바꿨다. 글 관리 메뉴, 댓글, 편집기 세 파일, 로그 두 파일, 사이트 설정이다
- [x] 오래된 화면에서 배포 뒤 action 을 불러도 처리 중 상태가 풀리고 연결 오류로 안내한다
- [x] 이력서를 저장한 뒤 새로 고치면 고친 내용이 나온다. 저장할 때 `web-resume` 태그를 비운다

## route handler 의 응답과 오류 변환

새 파일: `src/shared/server/route-handler.ts`

원본:

- `apps/trip/shared/lib/route-handler.ts`
- `apps/trip/shared/lib/action-result.ts` (`toErrorResponse`, `errorResponseStatus`)
- `apps/trip/shared/lib/api-response.ts` (`successResponse`, `errorResponse`, 문구 표)
- `apps/iidx-rank/src/shared/server/http.ts`
- `apps/keyboard-studio/app/api/kicad/render/route.ts` (`jsonError`)

모양:

```ts
successResponse<T>(data: T, status?: number, headers?: HeadersInit): Response
errorResponse(code: string, message: string, status?: number, headers?: HeadersInit): Response
createRouteErrorHandler(options: { messages: Record<string, string> }): <C>(handler: (request: Request, context: C) => Promise<Response>) => (request: Request, context: C) => Promise<Response>
```

- 모든 응답에 `Cache-Control: private, no-store` 를 기본으로 붙인다. `headers` 를 넘기면 그 값을 쓴다.
- `errorResponse` 의 상태 기본값은 400 이다.
- 오류의 상태는 던진 `ApiError` 의 `status` 를 쓴다. 문구 없이 던진 오류와 알 수 없는 오류는 사이트가 넘긴 `messages` 에서 문구를 찾는다.
- 알 수 없는 오류는 로그에 남기고 500 으로 답한다. 응답에는 오류 내용을 넣지 않는다.
- 오류의 상태가 0(`NETWORK`)이면 503, 1 이상 400 미만이면 500 으로 바꿔 답한다. hub 가 200 에 `success: false` 를 담아 거절한 것을 성공 상태로 내보내지 않기 위해서다.

사이트마다 다른 것:

- 문구가 다르다. iidx-rank 는 한국어 문장, trip 은 번역 키, keyboard-studio 는 영어 문장이다. 공통 파일에 문구를 넣지 않는다.
- iidx-rank 의 route 는 실패마다 다른 코드를 주므로 `successResponse` 와 `errorResponse` 를 직접 부르는 형태를 유지한다. 감싸는 함수는 쓰지 않아도 된다.

확인할 것:

- [x] 상태를 넘기지 않던 iidx-rank 다섯 곳이 400 을 준다. `apps/iidx-rank/src/app/api/profiles/me/route.ts`, `apps/iidx-rank/src/app/api/profiles/[handle]/follow/route.ts` 한 곳씩과 `apps/iidx-rank/src/shared/server/parse-json-input.ts` 세 곳이다
- [x] 오류 응답에도 `private, no-store` 가 붙는다
- [x] route 안의 `notFound` 와 `redirect` 가 오류 응답으로 바뀌지 않는다
- [x] trip 공개 API 의 429 에 `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`, `Retry-After` 가 붙는다
- [x] trip 공개 API 본문의 `code`, `message`, `details` 가 이전과 같고 `status` 칸이 새로 생기지 않는다
- [x] trip 의 `/api/v1/openapi.json` 은 `public, max-age=300` 을 유지한다
- [x] `try/catch` 를 반복하던 trip 의 route 11개를 감싸는 함수로 바꿨다

## QueryClient 와 QueryProvider

새 파일:

- `src/shared/query/query-client.ts`
- `src/shared/query/query-provider.tsx`

원본:

- `apps/blog/lib/query/query-provider.client.tsx`
- `apps/calendar/shared/lib/query-provider.tsx`
- `apps/calendar/shared/constant/query.ts`
- `apps/calendar/app/(app)/layout.tsx`
- `apps/iidx-rank/src/shared/providers/app-providers.tsx` (QueryClient 부분)
- `apps/iidx-rank/src/shared/constants/cache.ts`
- `apps/resume/app/tanstack-query-provider.tsx`
- `apps/storage/shared/provider/query-provider.tsx`
- `apps/trender/lib/get-query-client.ts`
- `apps/trender/lib/providers/tanstack-query-provider.tsx`
- `apps/trip/shared/lib/query-client.ts`
- `apps/trip/shared/lib/query-provider.tsx`
- `apps/trip/shared/constant/query.ts`

모양:

```ts
getQueryClient(): QueryClient
QueryProvider: FC<PropsWithChildren>
```

- 서버에서는 부를 때마다 새로 만들고 브라우저에서는 하나를 계속 쓴다. 서버 판정은 `environmentManager.isServer()` 로 한다. `isServer` 상수는 사용 중단 표시가 있다.
- 기본값은 `staleTime` 60초, 브라우저의 `retry` 1회다. `gcTime` 은 지정하지 않는다(라이브러리 기본값 5분).
- `retry` 는 서버에서 지정하지 않는다. 지정하면 서버의 미리 받기도 재시도해 응답이 늦어진다.
- 개발 도구와 `dehydrate` 설정은 넣지 않는다. trip 만 쓰던 것이고 trip 의 미리 받기는 모두 끝난 뒤 넘긴다.

사이트마다 다른 것은 기본값이 아니라 조회 옵션에 적는다.

| 사이트 | 조회 옵션에 적을 것 |
| --- | --- |
| hub 계정을 쓰는 사이트 | 세션: `staleTime` 5분, `refetchOnWindowFocus: 'always'` |
| calendar | AI 제공자와 모델: `retry: false` |
| iidx-rank | 곡 목록: `staleTime` 5분 |
| storage | 폴더와 파일: `staleTime` 30초 |
| trender | 기사 목록, 북마크, 읽음, 내 정보: `refetchOnWindowFocus: false` |

확인할 것:

- [x] resume 에서 두 요청이 같은 `QueryClient` 를 쓰지 않는다. 이력서를 고친 뒤 새로 고쳐도 hydration 오류가 없다(점검 resume-02)
- [x] 화면 파일에 `new QueryClient` 가 없다. iidx-rank 화면 9개, `apps/resume/app/[lang]/page.tsx`, `apps/storage/features/storage/storage-content.tsx` 를 `getQueryClient()` 로 바꿨다
- [x] calendar 의 첫 화면과 로그인 화면도 provider 안에 있다. 지금은 `(app)` 아래만 감싼다
- [ ] trender 창으로 돌아올 때 네 조회가 다시 나가지 않는다
- [x] blog, iidx-rank, resume, trender 의 재시도가 3회에서 1회로 줄어 오류 안내가 빨라진다. 의도한 변경이다
- [x] trip 은 보관 시간이 10분에서 5분으로 줄어, 그 사이에 떠난 화면으로 돌아오면 다시 조회한다. 의도한 변경이다

## 공통 조회 키

새 파일: `src/shared/query/query-key.ts`

원본:

- `apps/blog/lib/query/query-key.ts`
- `apps/resume/shared/constants/api.ts` (`QUERY_KEY`)
- `apps/calendar/entities/ai/query.ts` (`AI_QUERY_KEY`)
- `apps/calendar/entities/calendar/query.ts` (`CALENDAR_QUERY_KEY`)
- `apps/storage/entities/drive/query-options.ts` (`DRIVE_QUERY_KEY`)

모양:

```ts
QUERY_KEY = { AUTH: { SESSION: ['auth', 'session'] }, VIEWER, BLOG_MESSAGE, AI, HUB_CALENDAR, DRIVE, WEB_RESUME } as const
```

- 레이어 바로 아래의 공통 데이터(`src/entities/auth`, `ai`, `drive`, `hub-calendar`, `web-resume`, blog 데이터)의 키를 여기에 둔다. gumyo 의 관리 화면이 같은 조회를 쓰는데 다른 사이트 폴더는 가져올 수 없기 때문이다.
- 세션 키만 하나로 바꾼다. blog 의 `['session']` 을 `['auth', 'session']` 으로 맞춘다. 나머지는 키의 값을 바꾸지 않는다. 예외는 `BLOG_MESSAGE` 하나다. 조회의 인자가 늘어 `userId` 를 더한다. 이유는 [게시판과 댓글 문서](./community.md) 에 있다.
- 인자가 있는 키는 `as const` 튜플을 돌려준다.

사이트마다 다른 것: 없다. 사이트 전용 키는 "합치지 않는 것" 에 적은 자리에 둔다.

확인할 것:

- [x] blog 의 관리자 전용 조회(글 수, 이미지, 댓글)는 키가 모두 `viewer` 로 시작한다. 데이터별로 키를 나누더라도 이 앞부분을 유지한다. 로그아웃할 때 앞부분으로 한 번에 지운다
- [x] blog 에서 로그아웃하면 관리자용 캐시가 지워지고 세션이 비로그인으로 바뀐다. 세션을 다시 읽지 않고 바로 `null` 을 넣는다
- [x] storage 의 키는 사용자 ID 를 앞에 둔 채로 유지한다. 계정을 바꿔도 이전 사용자의 목록이 보이지 않는다
- [x] storage 의 이미지 미리보기가 상세 조회와 같은 키를 쓴다. 지금은 키를 직접 적어 무효화에서 빠진다. 조회를 widget 으로 올리고 상세 데이터를 props 로 넘긴다. 미리보기가 widget 이 되어 같은 조회 `useAssetDetail` 을 쓴다
- [x] trender 의 `['auth', 'me']` 는 hub 세션이 아니다. 로그인 방식이 정해질 때까지 합치지 않는다. 로그인을 hub 로 정해 이 키를 없애고 공통 세션 조회를 쓴다
- [x] storage 와 calendar 의 세션도 공통 세션 조회로 옮겼다. 옮기지 않으면 키를 합쳐도 두 사이트의 로그아웃에는 영향이 없다

## 사이트 전체를 감싸는 provider

새 파일: `src/shared/providers/site-providers.client.tsx`

원본, 속성의 모양, 사이트별 테마와 단축키와 알림 위치는 [셸 문서](./shell-navigation.md) 의 "화면 도구 provider" 절을 따른다. 테마만의 확인 항목은 [테마와 언어 문서](./theme-locale.md) 의 "테마 provider" 절에 있다. 여기에는 조회를 붙이는 방법과 합칠 때 놓치기 쉬운 동작만 적는다.

- 바깥부터 테마, 조회, 툴팁 순서로 감싸고 토스트 영역을 그 안에 둔다.
- `hasQuery` 를 켜면 `query-provider.tsx` 의 `QueryProvider` 로 감싼다.
- 창 스크롤 표시와 맨 위로 버튼은 `src/shared/ui/page-scroll-tools.tsx` 로 나눈다.

조회를 켜는 사이트는 [셸 문서](./shell-navigation.md) 의 사이트별 표에 있다.

확인할 것:

- [x] iidx-rank 의 저장 키와 dark 기본값이 그대로여서 방문자가 고른 테마가 유지된다
- [x] calendar 와 trip 에서 d 를 누르면 테마가 바뀌고, 입력창에서나 다른 조합키와 함께 누르면 바뀌지 않는다. calendar 에는 테마 버튼이 없어 유일한 방법이다
- [x] d 단축키가 다른 사이트에 생기지 않는다
- [x] iidx-rank 의 `apps/iidx-rank/src/widgets/app-shell/app-shell.tsx` 안에 있던 `TooltipProvider` 를 지웠다. 남기면 안쪽의 기본값 700ms 가 쓰인다
- [x] trip 과 iidx-rank 의 툴팁이 200ms 로 빨라진다. 의도한 변경이다
- [x] blog 의 토스트가 머리글을, storage 의 토스트가 아래 막대를 가리지 않는다. 데스크톱과 모바일의 간격 값이 따로 있다
- [x] iidx-rank 토스트 영역의 이름이 언어에 맞게 나온다
- [x] storage 의 맨 위로 버튼 이름이 언어를 바꾸면 바로 바뀐다
- [x] resume 과 scan-cropper 는 시스템이 어두운 테마여도 밝게 나온다

## 업로드 서버로 파일 보내기

새 파일: `src/entities/upload/send-to-upload-server.ts`

원본:

- `apps/blog/entities/image.client.ts` (`uploadBlogImage`)
- `apps/storage/entities/drive/upload.ts` (`uploadFileWithProgress`)

모양:

```ts
sendToUploadServer(input: { uploadUrl: string; ticket: { assetId: string | number; s3Key: string; uploadToken: string }; file: File; onProgress?: (percent: number) => void }): Promise<UploadServerResult>
type UploadServerResult = { ok: true; url?: string } | { ok: false; reason: 'network' | 'invalidResponse' } | { ok: false; reason: 'rejected'; status: number; message?: string }
```

- hub 에 준비 요청을 보내 받은 값과 파일을 `FormData` 로 보낸다. 칸 이름은 `file`, `assetId`, `s3Key`, `uploadToken` 이다.
- 진행률이 필요하므로 XHR 을 쓴다. 실패를 던지지 않고 결과로 돌려준다.
- 사이트의 어댑터는 실패한 결과를 같은 파일의 `toUploadError` 로 바꿔 던진다. `network` 는 `NETWORK`, `invalidResponse` 는 `INVALID_RESPONSE`, `rejected` 는 `UPLOAD_FAILED` 에 응답의 상태와 문구를 담는다.

사이트마다 다른 것:

- 보낼 주소: blog 는 준비 응답의 `uploadUrl`, storage 는 `getHubUploadUrl()` 에 `/upload` 를 붙인 주소다.
- 준비 요청: blog 는 본문 없이 `/api/blog/images/prepare`, storage 는 파일 정보와 폴더와 해시를 담아 `/api/drive/assets/prepare` 를 부른다. 어댑터는 각각 `src/entities/blog-image/blog-image.api.ts` 와 `src/entities/drive/drive.upload.ts` 다.
- 진행률: storage 만 쓴다.

확인할 것:

- [x] storage 가 파일의 SHA-256 해시를 보내고, 같은 파일을 다시 올리면 중복 안내가 나온다
- [x] storage 의 진행률이 0에서 100까지 오른다
- [x] 업로드 서버가 준 실패 문구가 storage 화면에 나온다. 하지 않음: 코드를 번역한 문구를 보이고 서버의 문장은 콘솔에만 남긴다(`sites/storage.md`)
- [x] blog 는 연결 실패와 로그인 만료를 다른 문구로 안내한다
- [x] 업로드 서버의 401 은 업로드 토큰 문제다. 로그인 만료로 안내하지 않는다
- [x] blog 는 업로드 뒤 목록을 다시 받아 이미지를 찾던 단계를 없앤다. 대신 성공 응답에 `url` 이 없으면 실패로 다룬다
- [x] 브라우저가 종류를 모르는 파일은 `application/octet-stream` 으로 보낸다(점검 storage-02)
- [x] storage 의 동시 업로드 수 제한과 대기열이 그대로 동작한다

## 낙관적 갱신과 되돌리기

새 파일: `src/shared/query/optimistic-mutation.ts`

원본:

- `apps/trip/shared/lib/like-mutation.ts`
- `apps/trip/entities/user-state/user-state.query.ts` (4곳)
- `apps/trip/entities/trip/trip.query.ts` (즐겨찾기, 날짜 순서)
- `apps/calendar/entities/calendar/query.ts` (일정 수정, 일정 삭제, 그룹 수정)
- `apps/trender/entities/article/article.client.ts` (읽음, 북마크)

모양:

```ts
snapshotQueries(queryClient: QueryClient, queryKeys: readonly QueryKey[]): Promise<() => void>
optimisticMutationOptions<Data, Input>(options: { queryClient: QueryClient; queryKey: QueryKey; mutationFn: (input: Input) => Promise<unknown>; update: (previous: Data, input: Input) => Data; onError?: (error: Error) => void })
```

- `snapshotQueries` 는 진행 중인 조회를 취소하고 이전 값을 보관한 뒤 되돌리는 함수를 돌려준다. 키의 앞부분만 넘겨도 된다. 보관한 조회가 캐시에 그대로 있을 때만 되돌린다. 로그아웃으로 지운 조회를 늦게 실패한 변경이 다시 만들면 다음 사용자에게 이전 사용자의 데이터가 보인다. 조회 키에 사용자가 없는 calendar 와 trip 이 해당한다.
- `optimisticMutationOptions` 는 키 하나를 고치는 9곳이 쓴다. 안에서 `snapshotQueries` 를 쓰고, 끝나면 성공과 실패에 관계없이 그 키를 다시 받는다. 같은 키의 변경이 겹치면 마지막에 끝난 것만 다시 받는다. 먼저 끝난 요청의 다시 받기가 아직 저장되지 않은 변경을 지우지 않게 하려는 것이다.
- 오프라인이면 다시 연결될 때까지 기다리지 않고 바로 실패한다(`networkMode: 'always'`). 기다리면 저장되지 않은 값이 화면에 남는다.
- 옵션을 펼친 뒤 `onMutate` 나 `onSettled` 를 바꾸는 곳은 원래 함수를 함께 부른다. 두 함수가 겹친 변경의 수를 센다.
- calendar 의 일정 수정, 일정 삭제, 그룹 수정은 `hub-calendar.query.ts` 의 `useCalendarMutation` 이 만든다. 일정은 기간이 다른 조회를 모두 고친다. `optimisticMutationOptions` 의 `onMutate` 와 `onSettled` 를 불러 겹친 변경의 처리를 함께 쓴다.
- trip 의 즐겨찾기는 `snapshotQueries` 를 직접 쓴다. 이때는 `onSettled` 에서 같은 키를 다시 받아야 한다. 취소한 첫 조회는 저절로 다시 시작하지 않는다. 겹친 변경의 처리는 적용되지 않으므로 옮길 때 정한다.

사이트마다 다른 것:

- 값을 바꾸는 식은 `update`, 오류 문구와 토스트는 `onError` 로 받는다.
- 성공 토스트는 부르는 쪽이 옵션을 펼친 뒤 더한다.

확인할 것:

- [x] 연속으로 눌러도 먼저 출발한 조회가 새 값을 덮지 않는다. trender 두 곳은 조회를 취소하지 않았다
- [x] 좋아요 수가 0 아래로 내려가지 않고, 이미 같은 상태면 수가 바뀌지 않는다
- [x] 받아 둔 값이 없으면 미리 고치지 않는다. trender 는 빈 목록에서 새로 만들었으므로, 목록이 오기 전에 누른 북마크가 요청이 끝난 뒤 보이는지 확인한다
- [x] 실패하면 화면이 이전 값으로 돌아가고 안내가 나온다
- [x] 로그아웃한 뒤에 변경이 실패해도 지운 조회가 되살아나지 않고, 다음 사용자가 같은 키로 받은 값을 덮지 않는다
- [x] calendar 는 받아 둔 모든 기간의 일정이 함께 바뀌고 함께 되돌아간다
- [x] calendar 그룹의 표시 여부가 응답 전에 바뀐다. 이름은 화면과 요청 모두 `isVisible` 이다
- [x] trip 의 즐겨찾기는 전체 목록과 즐겨찾기 목록이 함께 바뀐다
- [x] trender 의 저장 목록에서 북마크를 풀면 바로 사라진다

## KiCad 렌더 요청

keyboard-studio 만 쓰는 요청이지만 공통 봉투와 fetch 로 바꾼다. 새 공통 파일은 없다. 요청 함수는 `src/entities/keyboard-studio/pcb/render.api.ts` 에 두고 `client-fetch.ts` 와 `route-handler.ts` 를 쓴다.

원본:

- `apps/keyboard-studio/widgets/pcb-panel.tsx` (`handleRender`)
- `apps/keyboard-studio/app/api/kicad/render/route.ts`

모양:

```ts
renderKicad(input: { pcb: string; sch: string; pro: string; includeSwitchModels: boolean }): Promise<{ id: string; artifacts: { name: string; ok: boolean; error?: string }[] }>
```

확인할 것:

- [x] KiCad 가 없을 때 503 과 설치 안내 문구가 화면에 나온다. 화면에는 서버에서 쓸 수 없다는 안내가 나오고, 설정 방법은 서버 로그에 남긴다
- [x] 일부 산출물만 실패하면 요청은 성공이고 산출물마다 실패 이유가 나온다
- [x] 본문이 8MB 를 넘으면 413 이다
- [x] 연결이 끊기면 코드가 아니라 문장으로 안내하고 처리 중 상태가 풀린다
- [x] 변환이 오래 걸려도 브라우저 쪽에서 먼저 끊지 않는다

## hub 로그인 클라이언트

새 파일: `src/entities/auth/auth-client.ts`

원본:

- `apps/blog/lib/auth/auth-client.ts`
- `apps/storage/entities/auth/auth-client.ts`
- `apps/calendar/shared/lib/auth-client.ts`

모양:

```ts
authClient = createAuthClient() // better-auth/react
```

- 세 사이트가 같은 hub 를 부르므로 하나로 합친다. blog 가 쓰던 `better-auth/client` 는 React hook 을 주지 않으므로 `better-auth/react` 를 쓴다.
- 주소를 넘기지 않는다. 현재 도메인의 `/api/auth` 를 부르고 `proxy.ts` 가 hub 로 넘긴다. [로그인 문서](./auth-session.md) 를 따른다.
- hub 로 넘기는 사이트는 blog, calendar, gumyo, resume, storage 다. calendar 와 storage 는 hub 를 바로 부르던 것이 바뀐다.

사이트마다 다른 것: 로그아웃한 뒤 갈 곳과 지울 캐시다. `use-sign-out.ts` 가 인자로 받는다.

확인할 것:

- [x] blog, calendar, storage 에서 로그인, 로그아웃, 원래 주소로 돌아가기가 된다
- [x] calendar 와 storage 의 로그인, 세션, 로그아웃 요청이 hub 주소가 아니라 현재 도메인의 `/api/auth` 로 나간다
- [x] `/api/auth` 를 hub 로 넘기는 규칙이 iidx-rank 와 trip 의 자체 인증 주소에 걸리지 않는다
- [x] storage 에서 이름을 바꾸면 화면의 이름이 바로 바뀐다
- [x] calendar 와 storage 에서 다른 탭에서 로그아웃하고 돌아오면 로그아웃된 화면이 보인다. 두 사이트가 쓰던 better-auth 의 `useSession` 은 탭끼리 바로 맞췄지만, 공통 세션 조회는 창으로 돌아올 때 다시 읽는다. 두 사이트 모두 로그인 화면으로 간다
- [x] 로그아웃한 뒤 뒤로 가기를 눌러도 이전 목록이 보이지 않는다(점검 storage-08)

## 합치지 않는 것

아래는 공통으로 만들지 않는다. 오른쪽 자리에 두거나 지운다.

| 원본 | 둘 자리 |
| --- | --- |
| `apps/trip/shared/constant/query-key.ts` | `src/shared/trip/query/query-key.ts` |
| `apps/iidx-rank/src/shared/constants/query-key.ts` | `src/shared/iidx-rank/query/query-key.ts` |
| `apps/trender/lib/constants.ts` 의 조회 키 | `src/shared/trender/query/query-key.ts` |
| `apps/trender/lib/constants.ts` 의 나머지 | `src/shared/trender/constants/` |
| `apps/storage/entities/drive/error.ts` | `src/entities/drive/drive.error.ts` |
| `apps/storage/shared/constant/api.ts` 의 경로 | `src/entities/drive/drive.constant.ts` |
| `apps/resume/shared/constants/api.ts` 의 태그와 주기 | `src/entities/web-resume/web-resume.server.ts` |
| `apps/trip/shared/lib/api-response.ts` 의 문구 표 | `src/shared/trip/constants/error-message.ts` |
| `apps/iidx-rank/src/entities/board/board-error.ts` | `src/entities/iidx-rank/board/board-error.ts` |
| `apps/iidx-rank/src/entities/eamusement/eamusement-error.ts` | `src/entities/iidx-rank/eamusement/eamusement-error.ts` |
| `apps/trip/shared/lib/developer-api-handler.ts` | `src/entities/trip/developer-api/handler.ts` |

이유는 다음과 같다.

- **사이트 전용 조회 키**: 담는 데이터가 달라 합쳐도 줄어드는 코드가 없다. 이름은 `TRIP_QUERY_KEY`, `IIDX_QUERY_KEY`, `TRENDER_QUERY_KEY` 로 나눈다. 도메인이 다르면 문서가 새로 열려 브라우저 캐시가 섞이지 않으므로 키의 값에 사이트 이름을 넣지 않는다.
- **오류 문구**: 문장과 번역 방식이 사이트마다 다르다. 공통으로 남는 것은 고르는 순서(`getErrorMessage`)와 한국어 두 문장(`COMMON_ERROR_MESSAGE`)뿐이다.
- **파일 보관함과 이력서의 상수**: 한 데이터만 쓰는 값이다. 관리 화면도 쓰므로 사이트 폴더가 아니라 공통 데이터 폴더에 둔다.
- **trender 의 상수**: 한 사이트만 쓴다. `apps/trender/lib/ai/report.ts` 에 있는 같은 회사 이름표는 리포트 생성 코드와 함께 없어진다.
- **AI 답변 스트림 해석**(`apps/calendar/entities/ai/api.ts`): 쓰는 곳이 하나다. `src/entities/ai/ai.api.ts` 에 둔다.
- **trip 공개 API 의 응답 처리**: 요청 한도 머리글과 멱등 키까지 문서로 약속돼 있다. 봉투를 만드는 함수만 함께 쓴다.
- **trip 의 가입 요청과 route**(`apps/trip/widgets/auth/signup-widget.tsx`, `apps/trip/app/api/auth/sign-up/route.ts`): 응답이 better-auth 형식이고 쿠키를 함께 넘긴다.
- **iidx-rank 의 확장 프로그램 출처 확인**(`apps/iidx-rank/src/shared/server/http.ts`): 확장 프로그램을 받는 사이트가 하나다.
- **iidx-rank route 의 실패 코드**: 화면이 코드마다 다른 안내를 한다. 공통 코드로 줄이면 안내가 사라진다.
- **올리기 전 파일 검사와 해시**(`apps/storage/entities/drive/upload.ts`): 크기와 확장자 규칙이 보관함 전용이다.
- **외부 서비스를 부르는 fetch**(`apps/trip/entities/ai/ai.provider.ts`, `apps/trip/shared/lib/email.ts`, `apps/iidx-rank/src/entities/catalog/catalog.storage.ts`): 응답 봉투가 없고 인증과 시간 제한이 서비스마다 다르다. 받은 값은 각자 Zod 로 검사한다.
- **trender 의 수집 fetch**(`apps/trender/lib/crawl/fetch.ts`): 수집을 외부로 옮기므로 앱으로 가져오지 않는다.
- **badge 의 미리보기 fetch**(`apps/badge/public/client.ts`): 이미지를 받는 요청이고 badge 는 새 시안으로 다시 만든다.

## 함께 고칠 테스트

오류와 응답의 모양이 바뀌므로 아래 테스트는 옮기면서 기대 값을 고친다. 기대 값을 고친 이유가 이 문서의 어느 항목인지 커밋에 적는다.

| 원본 | 바뀌는 것 |
| --- | --- |
| `apps/storage/tests/entities/drive/error.test.ts` | 오류를 `ApiError` 로 만든다 |
| `apps/storage/tests/msw/handlers.ts` | 옮기지 않고 지운다. 이 응답을 쓰는 시험이 없다. `msw` 도 함께 뺀다 |
| `apps/iidx-rank/src/entities/board/__tests__/board-error.test.ts` | `cause` 대신 `ApiError` 의 코드를 읽는다 |
| `apps/calendar/tests/entities/ai/api.test.ts` | 고정 코드 대신 hub 의 코드가 온다. 봉투 없는 모델 응답은 거절한다 |
| `apps/calendar/tests/entities/ai/types.test.ts` | 봉투를 푸는 시험을 응답 해석 시험으로 옮긴다 |
| `apps/calendar/tests/entities/calendar/api.test.ts` | `next/headers` 모의를 지운다. `groupId` 시험 세 개는 유지한다 |
| `apps/trip/tests/shared/developer-api-handler.test.ts` | 본문 읽기가 `src/shared/server/read-json-body.ts` 로 옮겨 간다. 크기 초과의 코드는 그대로다 |

새로 쓸 테스트:

- [x] `parseApiResponse`: 200 과 `null`, 200 과 `success: false`, 204, 코드 없는 409 와 502, 계약과 다른 200
- [x] `sendBrowserRequest`: 연결 실패는 `NETWORK`, 취소는 `AbortError`
- [x] `runAction`: `ApiError`, `ZodError`, 알 수 없는 오류, `redirect`
- [x] `createHubUrl`: 빈 값 제외, 서버와 브라우저의 주소 선택
- [x] `snapshotQueries`: 앞부분 키로 여러 조회를 보관하고 되돌리기, 지운 조회는 되돌리지 않기
