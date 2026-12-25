# 서버 공통 코드

기준일: 2026-12-25. 앱 11개를 하나로 합칠 때 서버에서 쓰는 코드를 어떻게 합치는지 적는다. route 응답, 환경변수, DB 연결, 파일 저장소, 요청 검사, 응답 헤더, 배포 전 작업이 들어간다. 경로와 이름은 `structure.md` 의 공통 파일 이름표를 따른다.

원본 코드와 설치된 Next 16.4.6 의 문서를 읽고 적었다. 빌드와 실행은 하지 않았다. 실행해야 알 수 있는 것은 그렇게 적었다.

## 읽는 법

- "원본" 은 지금 레포의 경로다. 옮긴 뒤에는 없어진다.
- "확인할 것" 은 합치면서 잃기 쉬운 동작이다. 구현한 사람이 하나씩 확인하고 체크한다.
- 다른 문서와 겹치는 묶음은 아래처럼 나눈다. 이 문서에는 서버 코드에 필요한 점만 적는다.

| 묶음 | 자세한 문서 |
| --- | --- |
| 응답 봉투, 오류 클래스, hub 호출, Server Action | `shared/api-client.md` |
| 세션 읽기, 요청 출처 검사, 인증 route, proxy 의 순서 | `shared/auth-session.md` |
| 업로드 절차, 이미지 형식 규칙, 최적화 주소 | `shared/upload-media.md` |
| 번역 설정과 언어 | `shared/theme-locale.md` |
| trip 의 AI 작업 | `shared/ai.md` |
| OG 이미지 | `shared/seo-metadata.md`, `shared/canvas-graphics.md` |

## 이 문서에서 정한 것

KiCad 는 서버에 설치하지 않는다. 사용자가 정할 것은 luck 의 기준 마이그레이션이고 `structure.md` 의 "남은 결정" 에 있다.

- trip 이 올린 그림의 호스트는 빌드할 때 `TRIP_R2_PUBLIC_BASE_URL` 에서 읽는다.
- 최적화한 그림의 보관 시간은 Next 의 기본값 4시간이다.
- nginx 는 `/og/` 이미지 응답만 저장한다. 화면과 API 응답은 저장하지 않는다.
- luck 의 회차 화면은 요청마다 그린다.

## server-only 를 넣지 않는 파일

서버 파일은 `server-only` 를 가져오는 것이 원칙이다. 아래 파일은 예외다. `drizzle.config.ts` 와 `scripts/` 가 Next 밖에서 가져오는데, `server-only` 가 있으면 그 자리에서 오류가 난다.

- `src/shared/server/create-env.ts`
- `src/shared/<사이트>/server/env.ts`
- `src/shared/server/db/create-libsql-db.ts`
- `src/shared/<사이트>/server/db/` 의 연결과 스키마

확인할 것:

- [x] 위 파일을 가져오는 브라우저 코드가 없다. 예외는 `src/shared/lib/image/is-optimizable-image-src.ts` 다. `create-env.ts` 로 `IMAGE_DEV_ORIGIN` 을 읽고, 브라우저에서는 값이 없는 것으로 본다
- [x] `server-only` 가 든 파일을 쓰는 스크립트는 `bun --conditions=react-server` 로 실행한다. 지금 trip 의 `db:seed` 와 `admin:set` 이 그렇다

## route 응답과 오류 변환

새 파일: `src/shared/server/route-handler.ts`

원본:

- `apps/iidx-rank/src/shared/server/http.ts`
- `apps/trip/shared/lib/route-handler.ts`
- `apps/trip/shared/lib/api-response.ts`
- `apps/trip/shared/lib/action-result.ts`
- `apps/keyboard-studio/app/api/kicad/render/route.ts` 의 오류 응답 함수

모양:

```ts
successResponse<T>(data: T, status?: number, headers?: HeadersInit): Response
errorResponse(code: string, message: string, status?: number, headers?: HeadersInit): Response
createRouteErrorHandler(options: { messages: Readonly<Record<string, string>> }): <Context>(handler: (request: Request, context: Context) => Promise<Response>) => (request: Request, context: Context) => Promise<Response>
```

- 봉투 객체를 만드는 함수는 `src/shared/api/api-envelope.ts`, 오류 클래스는 `src/shared/api/api-error.ts`, 상태 상수는 `src/shared/constants/http-status.ts` 에 둔다. 이 파일은 그것으로 `Response` 를 만든다.
- 상태 코드는 던진 `ApiError` 의 값을 쓴다. 상태 0(`NETWORK`)은 503, 400 미만은 500 으로 바꾼다. 오류에 담긴 `details` 는 봉투에 그대로 넣는다.
- `headers` 를 넘기면 기본 헤더 대신 그 값을 쓴다.

사이트마다 다른 것:

- 코드별 문구. trip 은 번역 키, keyboard-studio 는 영어 문장이다. 사이트가 자기 문구 표로 `createRouteErrorHandler` 를 한 번 부르고, route 는 그 결과를 쓴다. trip 의 표는 `src/shared/trip/constants/error-message.ts` 에 둔다.
- iidx-rank 는 `successResponse` 와 `errorResponse` 만 쓴다. route 마다 실패 코드가 `CATALOG_UNAVAILABLE`, `USERS_UNAVAILABLE`, `PREFERENCES_UNAVAILABLE` 처럼 달라서 각 route 의 `try/catch` 를 남긴다.
- iidx-rank 의 화면별 오류 코드는 공통 코드 표에 넣지 않는다.

같은 `try/catch` 를 직접 적은 trip route 는 11개 파일이다. 옮기는 것은 모두 새 함수로 바꾼다.

- `apps/trip/app/api/trips/route.ts`
- `apps/trip/app/api/trips/favorites/route.ts`
- `apps/trip/app/api/trips/[tripId]/route.ts`
- `apps/trip/app/api/trips/[tripId]/members/route.ts`
- `apps/trip/app/api/trips/[tripId]/user-state/route.ts`
- `apps/trip/app/api/ai/models/route.ts`
- `apps/trip/app/api/ai/jobs/[jobId]/route.ts`. `shared/ai.md` 에 따라 옮기지 않고 지운다
- `apps/trip/app/api/ai/conversations/[conversationId]/route.ts`
- `apps/trip/app/api/uploads/route.ts`
- `apps/trip/app/api/developer-tokens/route.ts`
- `apps/trip/app/api/developer-tokens/[tokenId]/route.ts`

확인할 것:

- [x] `redirect` 와 `notFound` 는 `unstable_rethrow` 로 먼저 다시 던진다
- [x] `ZodError` 는 `VALIDATION_ERROR` 400 이 되고 첫 문구가 `message` 로 나간다. trip 은 이 문구가 번역 키다
- [x] 문구 없이 던진 `ApiError` 도 사이트 문구로 나간다. trip 에 28곳 있다. 공통 파일에는 trip 의 번역 키를 넣지 않는다
- [x] 모르는 오류는 서버 로그에 남고 응답은 `INTERNAL_ERROR` 500 이다. 응답에 원래 오류 문구를 넣지 않는다
- [x] DB 쿼리의 오류를 로그에 남길 때 쿼리의 인자를 넣지 않는다. 이메일과 세션 토큰이 들어 있다
- [x] iidx-rank 와 trip 에서 화면을 그리며 DB 를 읽는 서버 조회도 `unstable_rethrow` 다음에 `toApiError` 로 바꿔 던진다. 서버 컴포넌트가 던진 오류는 이 파일을 거치지 않고 Next 가 `cause` 와 `params` 까지 기록한다. 세션은 `create-session-reader.ts` 가 이렇게 한다
- [x] trip 의 412, 428, 503 상태가 그대로다. `PRECONDITION_FAILED`, `PRECONDITION_REQUIRED`, `UPLOAD_NOT_CONFIGURED` 가 쓴다
- [x] `errorResponse` 의 기본 상태는 400 이다. iidx-rank 다섯 곳이 상태를 넘기지 않는다
- [x] 성공과 오류 응답 모두 기본으로 `Cache-Control: private, no-store` 가 붙는다. trip 에는 새로 생기는 헤더다
- [x] trip 의 `/api/v1/openapi.json` 은 `public, max-age=300` 을 유지한다
- [x] trip 의 공개 API 응답은 이 함수로 만들지 않는다. 이유는 "trip 공개 API" 절에 있다
- [x] trip 의 가입 route(`apps/trip/app/api/auth/sign-up/route.ts`)는 better-auth 의 응답 모양을 유지한다

## 크기를 제한한 JSON 본문 읽기

새 파일: `src/shared/server/read-json-body.ts`

원본:

- `apps/iidx-rank/src/shared/server/parse-json-input.ts`
- `apps/trip/shared/lib/developer-api-handler.ts` 의 `parseJson`
- `apps/trip/tests/shared/developer-api-handler.test.ts` 의 본문 크기 시험

모양:

```ts
readJsonBody(request: Request, maxBytes: number): Promise<unknown>
```

상한을 넘으면 `PAYLOAD_TOO_LARGE` 413, 본문이 없거나 JSON 이 아니면 `MALFORMED_JSON` 400 을 `ApiError` 로 던진다. Zod 검사는 부르는 쪽이 한다. 구현은 trip 쪽을 바탕으로 한다.

사이트마다 다른 것:

| 사이트 | 상한 |
| --- | --- |
| iidx-rank | 기본 4,096바이트, 기록 가져오기 2MB, 게시글은 `BOARD_POST_MAX_REQUEST_BYTES` |
| trip | 1,000,000바이트 |
| keyboard-studio | 20MB. "KiCad 렌더 요청" 절 참고 |

- `Content-Type` 검사는 iidx-rank 의 `src/shared/iidx-rank/server/parse-json-input.ts` 에 남긴다. 공통에 넣으면 이 헤더 없이 부르던 trip 공개 API 사용자가 막힌다.
- iidx-rank 는 받은 오류 코드를 지금의 한국어 문구와 상태로 바꾼다.
- trip 은 `MALFORMED_JSON` 을 `VALIDATION_ERROR` 와 `error.invalidJson` 으로 바꾸는 함수를 하나 둔다. `apps/trip/app/api/v1/trips/route.ts`, `apps/trip/app/api/v1/trips/[tripId]/route.ts`, `apps/trip/app/api/developer-tokens/route.ts` 가 함께 쓴다.

확인할 것:

- [x] `Content-Length` 가 없거나 숫자가 아니어도 실제로 읽은 바이트로 상한을 지킨다
- [x] 상한을 넘으면 나머지를 읽지 않고 멈춘다. 읽기 취소가 실패해도 응답은 413 이다
- [x] 상한과 크기가 같은 본문은 통과한다
- [x] 여러 조각으로 나뉘어 온 본문을 바르게 합친다. 한글이 조각 사이에서 잘려도 깨지지 않는다
- [ ] 잘못된 UTF-8 은 400 이다. trip 공개 API 에서는 바뀌는 동작이므로 공개 API 문서와 변경 기록에 적는다
- [x] iidx-rank 의 415 응답(`UNSUPPORTED_MEDIA_TYPE`)이 그대로다

## cron 요청 확인

새 파일: `src/shared/server/cron-auth.ts`

원본:

- `apps/iidx-rank/src/app/api/catalog/sync/route.ts`
- `apps/trip/app/api/cron/ai-dispatch/route.ts`

모양:

```ts
isCronAuthorized(request: Request, secret: string | undefined): boolean
```

사이트마다 다른 것: 비밀 값과 실행할 작업. 비밀 값의 이름은 `IIDX_CRON_SECRET` 과 `TRIP_CRON_SECRET` 이고 각 route 가 넘긴다.

확인할 것:

- [x] 비밀 값이 없거나 비어 있으면 거절한다
- [x] `Authorization` 이 `Bearer <비밀 값>` 과 정확히 같을 때만 통과한다
- [x] 비교에 `node:crypto` 의 `timingSafeEqual` 을 쓴다. 길이가 다르면 이 함수가 오류를 던지므로 길이를 먼저 본다
- [x] 두 사이트의 환경변수 스키마가 32자 이상을 요구한다. 운영 값이 짧으면 새 값을 만든다
- [x] iidx-rank 의 `GET` 은 UTC 날짜로 하루 한 번만 수집한다. 같은 날 다시 부르면 수집하지 않고 지금 상태를 돌려준다
- [x] iidx-rank 의 `POST`(관리자 수동 실행)와 60초 대기는 그대로다. 출처 오류 코드 `ORIGIN_FORBIDDEN` 만 `ORIGIN_NOT_ALLOWED` 로 맞춘다
- [x] `maxDuration` 은 Vercel 용이라 뺀다

## 환경변수 읽기

새 파일: `src/shared/server/create-env.ts`. 스키마는 `src/shared/<사이트>/server/env.ts` 에 둔다.

원본:

- `apps/iidx-rank/src/shared/server/env.ts`
- `apps/trip/shared/lib/env.ts`
- `apps/luck/app.ts`, `apps/luck/db/seed.ts`, `apps/luck/drizzle.config.ts` 의 직접 읽기
- `apps/keyboard-studio/lib/server/kicad.ts` 의 직접 읽기

모양:

```ts
createEnv<Shape extends z.ZodRawShape>(prefix: string, shape: Shape): () => z.infer<z.ZodObject<Shape>>
export const getEnv = createEnv('TRIP_', { DATABASE_URL: z.string().min(1) })
```

스키마의 키에는 접두사를 적지 않는다. 함수가 `TRIP_DATABASE_URL` 처럼 붙여 읽는다.

- 변수를 하나씩 검사한 뒤 전체 스키마로 한 번 더 읽는다. `transform` 은 두 번 실행된다.
- 쉼표로 나눈 목록은 `transform` 안에서 `parse` 하지 않고 `pipe` 로 검사한다.

사이트마다 다른 것:

- iidx-rank: 쉼표로 나눈 목록은 배열로 바꾸고 형식을 검사한다. `EXTENSION_ORIGINS` 가 그 예다.
- trip: 선택 항목은 앞뒤 공백을 지우고, 공백뿐이면 없는 값으로 본다. 스키마 밖에서 읽는 `AI_PROVIDER_MOCK` 도 스키마에 넣는다. 이 값은 시험용이라 운영에 두지 않는다.
- luck: `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `ALLOWED_ORIGIN`.
- keyboard-studio: `KICAD_CLI` 하나다. 테스트만 읽던 `PCB_SCRATCH_DIR` 은 없앤다.

확인할 것:

- [x] 처음 부를 때 검사하고 결과를 보관한다. 한 사이트의 값이 빠져도 다른 사이트는 동작한다
- [x] 오류 문구에 빠진 이름을 접두사까지 붙여 모두 적는다. 값은 적지 않는다
- [x] 빈 문자열은 없는 값으로 본다
- [x] 공통 함수는 앞뒤 공백을 지우지 않는다. 인증 비밀 값이 달라지면 로그인이 풀리고, iidx-rank 는 암호화해 둔 OAuth 토큰도 읽지 못한다
- [x] `NODE_ENV` 에는 접두사를 붙이지 않는다. trip 스키마의 `NODE_ENV` 는 읽는 곳이 없으므로 뺀다
- [x] `NEXT_PUBLIC_` 값은 이 함수로 읽지 않는다. 이름을 그대로 적어야 빌드할 때 브라우저 코드에 들어간다
- [x] trip 의 인증 route(`apps/trip/app/api/auth/[...all]/route.ts`)는 요청 안에서 인증 서버를 만든다. 모듈을 불러올 때 만들면 비밀 값 없이 컨테이너 이미지를 만들 수 없다. iidx-rank 의 같은 route 를 따른다
- [x] 운영에서 DB 주소와 인증 주소가 없으면 실패한다. iidx-rank 의 로컬 기본값은 개발에서만 쓴다
- [x] `Env` 타입을 `ReturnType<typeof getEnv>` 로 내보낸다. trip 의 `apps/trip/shared/lib/auth-capabilities.ts` 와 `apps/trip/shared/lib/ai-capabilities.ts` 가 쓴다
- [x] trip 의 `NEXT_PUBLIC_APP_URL` 이 없어진다. `apps/trip/shared/lib/auth-client.ts` 는 `baseURL` 을 빼고 같은 출처로 부른다
- [ ] `apps/trip/features/trip-editor/share-panel.tsx` 의 공유 주소는 서버에서 정해 속성으로 받는다. 개발에서는 로컬 주소가 나온다
- [x] trip 의 `VERCEL_ENV` 와 `VERCEL_QUEUE_*` 네 개가 없다
- [ ] trip 의 `APP_ENCRYPTION_KEY` 는 이름만 바꾸고 값은 그대로 옮긴다. 값이 바뀌면 저장한 AI 키를 풀 수 없다
- [x] 배포 전에 모든 사이트의 스키마를 검사하는 `bun run check:env` 가 있다. 파일은 `scripts/check-env.ts` 다

## 파일 저장소

새 파일: `src/shared/server/object-storage.ts`. 설정은 `src/shared/iidx-rank/server/storage.ts` 와 `src/shared/trip/server/storage.ts` 에 둔다.

원본:

- `apps/iidx-rank/src/shared/server/r2.ts`
- `apps/trip/shared/lib/r2.ts`

모양:

```ts
createObjectStorage(config: { bucketUrl: string; accessKeyId: string; secretAccessKey: string }): ObjectStorage
type ObjectStorage = { put: (key: string, body: ArrayBuffer, options: { contentType: string; cacheControl?: string }) => Promise<void>; get: (key: string) => Promise<Response>; delete: (key: string) => Promise<void> }
```

iidx-rank 가 쓰는 `aws4fetch` 로 합치고 `@aws-sdk/client-s3` 를 뺀다. trip 에서 이 SDK 를 쓰는 곳은 원본 파일 하나다.

저장과 삭제가 거절되거나 연결이 끝내 되지 않으면 `FILE_STORAGE_UNAVAILABLE` 503 을 던지고 원인을 한 번 기록한다. 부르는 쪽은 다시 기록하지 않는다. 이 코드의 문구는 trip 의 세 언어에 넣는다. 읽기의 실패 응답은 기록하지 않으므로 iidx-rank 의 파일 route 가 404 가 아닌 상태를 기록한다. 요청의 시간 제한은 없다. trip 은 DB 트랜잭션 안에서 파일을 지우므로 옮길 때 정한다.

사이트마다 다른 것:

- 버킷 주소. iidx-rank 는 버킷까지 든 주소 하나를 받는다. trip 은 계정과 버킷 이름을 이어 만든다.
- 캐시 헤더. iidx-rank 는 `public, max-age=31536000, immutable` 을 넘긴다. trip 은 넘기지 않는다. trip 은 첨부를 지우면 파일도 지우는데, 긴 캐시를 붙이면 지운 그림이 공개 주소에 오래 남는다.
- 읽는 방법. iidx-rank 는 자기 route 로 내보내고, trip 은 공개 주소를 쓴다. 공개 주소를 만드는 함수는 trip 에 남긴다.
- 설정이 없을 때. iidx-rank 는 503 으로 답하고 trip 은 업로드 화면을 끈다. 사이트 파일의 `getIidxStorage` 와 `getTripStorage` 가 `null` 을 돌려주는 것으로 판정한다.

확인할 것:

- [x] `delete` 는 실패하면 반드시 오류를 던진다. trip 은 DB 트랜잭션 안에서 파일을 지우고, 실패하면 행을 남겨 정리 작업이 다시 시도한다(`apps/trip/entities/trip/trip.repository.ts` 의 `purgeTripUploadObjects`)
- [x] 없는 파일을 지울 때의 404 는 성공으로 본다
- [x] `put` 은 응답이 성공이 아니면 오류를 던진다. `get` 은 응답을 그대로 돌려주고 route 가 404 와 503 을 나눈다
- [x] 429 와 5xx 응답은 두 번까지 다시 시도한다. `aws4fetch` 는 연결 실패를 다시 시도하지 않으므로 공통 함수에서 감싼다
- [x] 버킷 주소 끝의 빗금을 정리한다
- [x] 클라이언트는 사이트마다 한 번만 만든다
- [x] trip 은 설정 다섯 개가 모두 있을 때만 업로드를 켠다. 화면 네 곳과 정리 작업이 이 판정을 읽는다
- [x] iidx-rank 의 파일 route(`apps/iidx-rank/src/app/api/files/[...key]/route.ts`)는 업로드와 같은 캐시 상수를 쓰고 `Content-Length` 와 `X-Content-Type-Options` 를 붙인다
- [x] trip 의 결정 기록 `apps/trip/docs/acknowledge/0026-r2-server-upload.md` 가 SDK 를 정해 두었으므로 바꾼 사실을 문서에 적는다

## libSQL 연결

새 파일: `src/shared/server/db/create-libsql-db.ts`. 스키마와 `getDb` 는 `src/shared/iidx-rank/server/db/get-db.ts` 와 `src/shared/luck/server/db/get-db.ts` 에 둔다.

원본:

- `apps/iidx-rank/src/shared/server/db/get-db.ts`
- `apps/luck/db/index.ts`

모양:

```ts
createLibsqlDb<Schema extends Record<string, unknown>>(options: { schema: Schema; url: string; authToken?: string }): LibSQLDatabase<Schema> & { $client: Client }
```

사이트마다 다른 것: 스키마, 주소, 토큰. 연결을 한 번만 만드는 일은 사이트의 `getDb` 가 한다.

확인할 것:

- [x] `$client` 를 함께 돌려준다. iidx-rank 의 스크립트 네 개가 끝날 때 `$client.close()` 를 부른다
- [x] 주소가 `file:` 로 시작하면 그 파일이 들어갈 폴더를 만든다. 폴더 이름을 `data` 로 고정하지 않는다
- [x] luck 도 로컬 파일 DB 로 뜬다. 지금은 http 전용 클라이언트라 뜨지 않는다
- [x] `@libsql/client` 는 0.18 하나다. luck 은 0.17 에서 올라가고 클라이언트 종류도 바뀌므로 조회와 저장을 시험한다
- [x] luck 의 `DrizzleDb` 타입은 `ReturnType<typeof getDb>` 로 만든다
- [x] standalone 결과물에 libSQL 의 네이티브 파일이 들어 있다

## 내부 경로 재검증

새 파일: `src/shared/server/revalidate-site-path.ts`

원본:

- `apps/trip/entities/community/community.action.ts`
- `apps/trip/entities/trip/trip.action.ts`
- `apps/trip/entities/ai/ai.action.ts`
- `apps/trip/entities/profile/profile.action.ts`
- `apps/trender/lib/revalidate.action.ts`

모양. `SiteId` 는 사이트 표에 있는 폴더 이름이다.

```ts
revalidateSitePath(site: SiteId, routePath: string, type?: 'page' | 'layout'): void
```

`/sites/<사이트>` 를 앞에 붙여 `revalidatePath` 를 부른다. trip 의 열 곳은 아래처럼 바꾸고 `page` 를 함께 넘긴다.

| 지금 경로 | 곳 | 새 경로 |
| --- | --- | --- |
| `/boards/<게시판>` | 1 | `/[locale]/(shell)/boards/[key]` |
| `/boards/<게시판>/<글>` | 2 | `/[locale]/(shell)/boards/[key]/[postId]` |
| `/s/<공유 이름>` | 1 | `/[locale]/(shell)/s/[slug]` |
| `/settings/ai` | 2 | `/[locale]/(shell)/settings/ai` |
| `/settings/profile` | 2 | `/[locale]/(shell)/settings/profile` |
| `/u/<사용자>` | 2 | `/[locale]/(shell)/u/[username]` |

확인할 것:

- [x] 정적 화면을 `/sites/<사이트>/...` 로 부르면 그 화면만 갱신된다. 경로 형식과 `page` 를 넘기면 그 라우트의 모든 화면이 갱신된다. 임시 화면으로 확인했다
- [x] `(shell)` 처럼 괄호로 묶은 폴더 이름까지 적는다. Next 는 라우트 파일의 폴더 경로로 화면을 찾는다. 빠뜨리면 오류 없이 아무것도 갱신되지 않는다
- [x] 대괄호가 든 경로에는 `page` 나 `layout` 을 넘긴다. 없으면 경고만 남고 갱신되지 않는다
- [ ] 글을 고친 뒤 세 언어 화면이 모두 바뀌는지 실행해서 확인한다
- [x] 경로 형식으로 부르면 같은 라우트의 모든 화면이 갱신된다. 부담이 되면 언어마다 실제 경로를 넘기는 방식으로 바꾼다 (하지 않음: 언어마다 넘기지 않고 경로 형식으로 둔다)
- [x] trip 의 공유 화면은 `updateTag` 도 함께 부른다 (route 에서도 부르므로 `revalidateTag` 를 `expire: 0` 으로 쓴다)
- [x] `next/cache` 의 `revalidatePath` 를 이 파일 밖에서 가져오면 ESLint 오류가 난다

## 보안 헤더와 CSP

새 파일: `src/shared/proxy/security-headers.ts`. 사이트별 CSP 는 `src/shared/proxy/site-proxy-config.ts` 에 둔다.

원본:

- `apps/calendar/next.config.mjs`
- `apps/trip/next.config.ts`
- `apps/scan-cropper/next.config.ts`
- `apps/storage/proxy.ts`
- `apps/luck/app.ts`

모양:

```ts
COMMON_SECURITY_HEADERS: Readonly<Record<string, string>>
createStrictTransportSecurity(options: { shouldIncludeSubDomains: boolean }): string
createContentSecurityPolicy(sources: Partial<Record<'script' | 'style' | 'img' | 'connect' | 'font' | 'media' | 'worker' | 'child' | 'manifest', readonly string[]>>, options?: { shouldUpgradeInsecureRequests?: boolean }): string
```

모든 사이트에 붙이는 값은 calendar 와 trip 의 여섯 개다. 마지막 값은 호스트에 따라 달라 함수로 만들고, 나머지 다섯 개는 상수로 둔다.

| 헤더 | 값 |
| --- | --- |
| `X-Frame-Options` | `DENY` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `X-DNS-Prefetch-Control` | `on` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` |

`default-src`, `base-uri`, `form-action` 은 `'self'`, `object-src` 와 `frame-ancestors` 는 `'none'` 으로 함수 안에 둔다. 넘긴 항목에는 `'self'` 를 항상 먼저 넣는다. 빈 배열을 넘기면 `'self'` 만 남는다.

사이트마다 다른 CSP:

- storage: `img` 와 `connect` 에 지금의 외부 주소를 그대로 둔다. `connect` 에는 hub 주소와 업로드 서버 주소가 들어간다. `'unsafe-eval'` 은 개발에서만 쓴다.
- scan-cropper: HEIC 해석 코드 때문에 운영에서도 `'unsafe-eval'` 이 필요하다. `media`, `worker`, `child` 의 `blob:` 을 유지한다. `connect` 의 통계 주소 두 개는 뺀다.
- luck: Next 가 넣는 인라인 스크립트가 실행되도록 `script` 를 storage 와 같게 둔다. `img` 의 블로그 주소는 파비콘 때문에 있던 것이라 파비콘을 옮기면 뺀다.
- 다른 사이트의 CSP 는 화면 확인과 함께 정한다. trender 는 `trender-hub-spec.md`, gumyo 는 `admin.md` 의 요구를 따른다. 두 사이트는 요청마다 만든 nonce 를 `script` 에 넣으므로 CSP 문자열도 요청마다 만든다.

확인할 것:

- [x] 이동 응답, 404, `/api` 응답에도 헤더가 붙는다. hub 로 넘긴 응답에도 붙는다
- [x] `next.config.ts` 에는 헤더를 두지 않는다. 다른 사이트에 scan-cropper 의 CSP 가 붙지 않는다
- [x] HSTS 와 `upgrade-insecure-requests` 는 운영 호스트에서만 붙인다. `VERCEL` 로 갈리던 조건을 바꾼 것이다. 로컬에서 운영 모드로 띄웠을 때는 붙지 않아야 화면이 열린다. 환경변수로 넣은 시험 호스트에도 붙지 않는다
- [x] `upgrade-insecure-requests` 는 지금처럼 scan-cropper 에만 있다
- [x] `gumyo.net` 의 HSTS 에는 `includeSubDomains` 가 없다. 넣으면 이 앱 밖의 하위 도메인까지 1년 동안 HTTPS 로만 열린다
- [x] storage 의 CSP 주소는 빌드할 때 정해진다. `NEXT_PUBLIC_HUB_API_URL` 과 `NEXT_PUBLIC_HUB_UPLOAD_URL` 이 컨테이너 이미지를 만드는 환경에 있다. 이름을 함께 바꾸지 않으면 브라우저 요청이 막힌다
- [x] scan-cropper 의 `/sw.js` 에 `Cache-Control: public, max-age=0, must-revalidate` 와 `Service-Worker-Allowed: /`, `/sw-assets.json` 에 `Cache-Control: no-store` 가 붙는다. 다른 사이트에는 붙지 않는다
- [x] `/_next/static` 과 `/_next/image` 는 proxy 를 거치지 않는다. `X-Content-Type-Options` 와 HSTS 를 nginx 가 붙인다
- [x] luck 의 `/api` 와 `/og` 는 `LUCK_ALLOWED_ORIGIN` 의 출처에 `GET` 만 허용하는 CORS 헤더를 유지한다. 기본값은 `https://luck.gumyo.net` 이다
- [x] luck 의 응답 헤더는 공통 여섯 개로 맞춘다. 이전 응답과 비교할 때 의도한 차이로 적는다 (이 줄로 차이를 남긴다)
- [x] scan-cropper 의 `interest-cohort=()` 는 뺀다
- [x] gumyo 와 trender 의 CSP 를 화면과 함께 넣는다. 지금은 공통 헤더만 있다

## 이미지 허용 호스트

새 파일: `src/shared/constants/remote-image-hosts.ts`

원본:

- `apps/blog/lib/image/remote-image-hosts.ts`
- `apps/blog/lib/image/is-optimizable-image-src.ts`
- `apps/blog/next.config.ts`
- `apps/storage/next.config.ts`
- `apps/trip/next.config.ts`
- `apps/trender/next.config.ts`

모양:

```ts
BLOG_IMAGE_HOST: string
```

허용하는 호스트는 `blogimg.gumyo.net` 과 trip 이 올린 그림의 호스트 둘이다. `next.config.ts` 가 상수와 `TRIP_R2_PUBLIC_BASE_URL` 을 합쳐 `remotePatterns` 를 만든다. 4단계에서 넣었고, 임시 빌드로 개발용 주소의 그림이 최적화되고 쿼리가 붙은 주소와 다른 호스트는 400 인 것을 확인했다. blog 의 주소 판정 함수는 blog 호스트만 쓴다. 판정 함수와 주소 만들기는 `shared/upload-media.md` 에 있다.

확인할 것:

- [x] 컨테이너 이미지를 만드는 환경에 `TRIP_R2_PUBLIC_BASE_URL` 이 있다. 없으면 trip 의 그림이 나오지 않는다. `check:env` 가 확인한다 (확인은 `check:env` 대신 `image.yml` 이 한다)
- [x] GitHub 와 Google 의 프로필 사진 주소는 넣지 않는다. 이 사진은 `next/image` 로 그리지 않는다. storage 의 CSP 에는 남긴다
- [x] `**` 가 없다. trender 에는 `next/image` 를 쓰는 파일이 없다
- [x] 쿼리가 붙은 주소는 거절한다(`search: ''`). storage 의 썸네일은 data 주소이고 원본은 최적화하지 않으므로 걸리지 않는다
- [x] 개발용 주소 `IMAGE_DEV_ORIGIN` 은 값이 있을 때만 허용한다. `VERCEL` 조건은 지우고 `NODE_ENV` 조건으로 바꾸지 않는다. blog 의 로컬 검증은 운영 모드로 빌드하면서 이 값을 쓴다
- [x] 운영용 컨테이너 이미지를 만들 때 `IMAGE_DEV_ORIGIN` 이 비어 있고 `dangerouslyAllowLocalIP` 가 꺼져 있다. `check:env` 가 확인한다 (`Dockerfile` 이 이 값을 받지 않아 `check:env` 의 확인은 필요 없다)
- [x] `minimumCacheTTL` 을 적지 않는다. blog 의 31일은 옮기지 않고 기본값 4시간을 쓴다
- [ ] trip 에서 첨부를 지운 뒤 최적화 주소를 다시 불러 본다. Next 는 원본을 다시 받지 못하면 이전 그림을 계속 준다. 지운 그림이 남으면 trip 의 첨부는 최적화하지 않고 공개 주소로 그린다

## next.config.ts

새 파일: 루트의 `next.config.ts`

원본:

- `apps/blog/next.config.ts`
- `apps/calendar/next.config.mjs`
- `apps/iidx-rank/next.config.ts`
- `apps/keyboard-studio/next.config.ts`
- `apps/resume/next.config.ts`
- `apps/scan-cropper/next.config.ts`
- `apps/storage/next.config.ts`
- `apps/trender/next.config.ts`
- `apps/trip/next.config.ts`

모양: `const nextConfig: NextConfig`. next-intl 플러그인으로 감싸고 요청 설정 파일은 `src/app/i18n/request.ts` 를 넘긴다.

| 설정 | 값 | 온 곳 |
| --- | --- | --- |
| `reactCompiler` | `true` | Next 앱 전체 |
| `output` | `'standalone'` | blog |
| `poweredByHeader` | `false` | scan-cropper |
| `agentRules` | `false` | trip |
| `allowedDevOrigins` | `127.0.0.1`, `[::1]` | trip |
| `serverExternalPackages` | `mysql2`. trip 을 옮길 때 넣는다 | trip |
| `htmlLimitedBots` | `/.*/` | blog |
| `experimental.globalNotFound` | `true` | iidx-rank |
| `experimental.serverActions.bodySizeLimit` | `'2mb'` | blog |
| `skipTrailingSlashRedirect` | `true`. 끝 슬래시는 proxy 가 처리한다 | 새로 넣음 |
| `compress` | `false`. 압축은 nginx 가 한다 | 새로 넣음 |
| `cacheHandler` | `deploy/container/cache-handler.mjs`. 조회 결과와 화면을 메모리에만 저장한다 | 새로 넣음 |
| `experimental.turbopackFileSystemCacheForBuild` | `false`. 켜면 이미지를 만들 때 메모리가 모자란다 | 새로 넣음 |
| `experimental.imgOptMaxInputPixels` | 1,250만. 넘는 그림은 줄이지 않고 원본을 보낸다. 기본값에서는 작은 파일로 메모리를 채울 수 있다 | 새로 넣음 |
| `experimental.imgOptOperationCache` | `false`. sharp 가 쓴 결과를 메모리에 남기지 않는다. 최적화한 그림은 디스크 캐시에 있다 | 새로 넣음 |
| `images` | blog 의 크기와 형식. 보관 시간은 기본값, 디스크 상한은 512MB. 허용 호스트는 "이미지 허용 호스트" 절을 따른다 | blog |
| `outputFileTracingIncludes` | OG 글꼴은 `/sites/*/og/**` 로 넣었다. keyboard-studio 의 원본 파일은 그 사이트를 옮길 때 넣는다 | blog |

넣지 않는 것: `experimental.proxyClientMaxBodySize`, `cacheComponents`, `partialPrefetching`, `typedRoutes`, `withWorkflow`, scan-cropper 의 `turbopack` CSS 규칙, `headers`, `rewrites`.

확인할 것:

- [x] `agentRules` 를 빼면 `next dev` 가 루트 `AGENTS.md` 에 안내문을 써 넣는다. `apps/iidx-rank/AGENTS.md` 에 그 예가 있다
- [x] `<사이트>.localhost` 는 `allowedDevOrigins` 에 적지 않아도 열린다. Next 가 `localhost` 와 그 아래 이름을 이미 허용한다
- [x] `proxyClientMaxBodySize` 의 기본값은 10MB 다. proxy 를 거친 요청의 본문이 이보다 크면 오류 없이 잘린 채 route 로 간다. 10MB 를 넘는 본문은 KiCad 렌더에만 있고 운영 서버에 KiCad 를 설치하지 않으므로 설정하지 않는다
- [x] nginx 의 본문 크기 제한은 10MB 를 넘지 않는다. 예시의 기본값은 2MB 이고 `/api/files`, `/api/uploads`, `/api/kicad/render` 만 10MB 다. 2MB 를 넘는 본문을 받는 주소가 생기거나 바뀌면 `deploy/nginx/app-locations.example.conf` 의 location 과 그 안의 `$request_uri` 검사를 함께 고친다 (`/api/import/records` 는 3MB 로 따로 연다)
- [ ] Server Action 의 본문 제한 2MB 와 `htmlLimitedBots` 는 모든 사이트에 걸린다. 첫 화면이 늦어지는 사이트가 없는지 본다
- [x] `outputFileTracingIncludes` 의 키를 `/sites/<사이트>/...` 로 고친다. OG 글꼴 파일이 컨테이너 이미지 안에 있다
- [x] keyboard-studio 의 렌더 route 에 `vendor/keyboard-studio/3dmodels` 가 들어 있다. `process.cwd()` 로 읽는 경로도 함께 고친다
- [x] luck 의 OG 이미지는 공통 OG 글꼴로 그린다. 글꼴을 읽지 못하면 실패한다. 지금은 글꼴 없이 그린 그림이 정상 응답으로 나간다(`apps/luck/services/og-image.tsx`)
- [x] blog 의 `/api/auth/*` 와 `.md` 주소 연결은 `src/proxy.ts` 로 옮긴다. iidx-rank 와 trip 의 `/api/auth` 가 hub 로 가지 않는다
- [x] 설정 파일은 공통 상수를 상대 경로로 가져온다

## 상태 확인 주소

새 파일: `src/app/api/health/route.ts`

원본:

- `apps/badge/routes/health.ts`
- `apps/badge/index.ts`

모양:

```ts
GET(): Response // { status: 'ok', timestamp: string }
```

확인할 것:

- [x] 모든 호스트와 등록되지 않은 Host 에서 200 이다. Host 가 없는 요청도 같다
- [x] `timestamp` 가 요청마다 바뀐다. 빌드할 때의 값으로 굳지 않는다
- [x] 응답에 `Cache-Control: no-store` 가 있다
- [x] DB 와 hub 를 확인하지 않는다. 한 사이트의 DB 장애로 컨테이너가 다시 시작되면 모든 사이트가 멈춘다. DB 장애는 다른 방법으로 확인한다
- [x] badge 응답에 있던 `cache` 항목은 뺀다. 그림 캐시는 hub 가 가진다
- [x] `apps/badge/tests/routes/image.test.ts` 의 상태 확인 시험을 옮긴다

## hub 주소

새 파일: `src/shared/api/hub-url.ts`. 함수의 모양은 `shared/api-client.md` 에 있다.

원본:

- `apps/blog/lib/api/api-url.ts`
- `apps/resume/shared/constants/api.ts`
- `apps/resume/entities/session/session.api.ts`
- `apps/calendar/shared/constant/ai.ts`
- `apps/calendar/shared/lib/auth-client.ts`
- `apps/calendar/entities/calendar/api.ts`
- `apps/calendar/proxy.ts`
- `apps/storage/shared/constant/api.ts`
- `apps/storage/entities/auth/auth-client.ts`
- `apps/storage/entities/drive/upload.ts`
- `apps/storage/entities/drive/download.ts`
- `apps/storage/proxy.ts`

| 새 이름 | 읽는 곳 |
| --- | --- |
| `HUB_API_URL` | 서버 |
| `NEXT_PUBLIC_HUB_API_URL` | 브라우저, 서버의 대체값 |
| `NEXT_PUBLIC_HUB_UPLOAD_URL` | storage 의 업로드 |

확인할 것:

- [x] 서버 코드는 `HUB_API_URL` 을 먼저 읽고 없으면 공개 주소를 쓴다. 실행할 때 값을 바꿀 수 있다
- [x] 개발 기본값은 `http://localhost:9999` 다. 운영에서 값이 없으면 hub 를 쓰는 요청이 이유를 기록하고 실패한다. 빌드를 막는 일은 `check:env` 에서 한다
- [ ] blog 와 resume 이 값 없이 운영 API 를 읽던 동작은 없어진다. `docs/ARCHITECTURE.md` 와 `docs/memory/development-pitfalls.md` 의 안내를 함께 고친다
- [x] 업로드 주소가 비어 있으면 hub 주소를 쓴다

## 공개 데이터의 재검증 주기

새 파일: `src/shared/api/hub-server-fetch.ts` 의 인자로 넣는다. 상수 파일은 따로 두지 않는다.

원본:

- `apps/blog/lib/cache/revalidate.constant.ts`
- `apps/blog/lib/api/server-fetch.ts`

모양:

```ts
fetchPublic<Schema extends z.ZodType>(path: string, schema: Schema, options: { tags: readonly string[]; query?: HubQuery; revalidate?: number; isPerVisitor?: boolean }): Promise<z.output<Schema>>
```

기본값은 300초다.

| 사이트 | 초 | 넘기는 곳 |
| --- | --- | --- |
| blog | 300 | 기본값 |
| resume | 60 | 웹 이력서 조회 |
| trender | 60 | 목록, 홈, 기업 리포트. [trender 스펙](../trender-hub-spec.md) 1절의 추천안 |
| trender | 600 | 기사 상세, 리포트 상세 |

확인할 것:

- [x] 404 를 `null` 로 바꾸는 `fetchPublicOrNull` 도 같은 인자를 받는다
- [x] 화면 파일의 `export const revalidate` 는 숫자로 직접 적는다. 가져온 상수는 Next 가 읽지 못한다
- [x] blog 기사 OG 이미지의 3600초(`apps/blog/app/og/article/[id]/[variant]/route.tsx`)가 그대로다

## 업로드 이미지의 형식 판별

새 파일: `src/shared/lib/image-file.ts`. 올리기 전 검사까지 포함한 전체 모양은 `shared/upload-media.md` 에 있다.

원본:

- `apps/iidx-rank/src/entities/file/file-signature.ts`
- `apps/trip/shared/lib/upload-validation.ts`
- `apps/trip/shared/constant/upload.ts`

모양:

```ts
detectImageMime(bytes: Uint8Array): ImageMime | null
```

사이트마다 다른 것: 허용하는 형식, 최대 크기, 파일 키의 모양, 문구, 올리는 횟수 제한. 모두 사이트에 남긴다.

확인할 것:

- [x] PNG 는 앞 8바이트, GIF 는 `87a` 와 `89a` 까지 본다. iidx-rank 의 기준이다
- [x] AVIF 를 더한다. 다섯 번째 바이트부터 `ftypavif` 인지 본다. trip 의 기준이다
- [x] iidx-rank 는 AVIF 를 계속 거절한다. `apps/iidx-rank/src/entities/file/file.dto.ts` 의 `ImageExtensionSchema` 가 형식 표 전체에서 만들어지므로 허용 목록에서 만들게 바꾼다
- [x] trip 은 선언한 형식과 실제 내용이 다르면 전용 문구(`validation.uploadContentMismatch`)를 낸다
- [x] `apps/trip/tests/shared/upload-validation.test.ts` 의 PNG 와 GIF 표본은 4바이트라 새 기준을 통과하지 못한다. 표본을 늘린다
- [x] 브라우저도 쓰는 파일이므로 `server-only` 를 넣지 않는다

## 서버 cron 일정과 배포 전 작업

새 파일. 공통 파일 이름표는 `src/` 만 다루므로 루트에 둘 파일의 이름은 여기서 정한다.

| 파일 | 내용 | 명령 |
| --- | --- | --- |
| `deploy/crontab` | 서버 cron 일정 | 없음 |
| `scripts/strip-build-key.ts` | 결과물에서 Server Action 키 지우기. `Dockerfile` 이 부른다 | 없음 |
| `scripts/check-env.ts` | 모든 사이트의 환경변수 검사 | `check:env` |
| `scripts/prepare-deploy.ts` | 배포 전 작업을 차례로 실행 | `prepare:deploy` |
| `scripts/iidx-rank/migrate.ts` | iidx-rank 마이그레이션 | `db:migrate:iidx-rank` |
| `scripts/iidx-rank/seed-admins.ts` | iidx-rank 관리자 지정 | `db:seed-admins:iidx-rank` |
| `scripts/trip/migrate.ts` | trip 마이그레이션 | `db:migrate:trip` |

배포 설정은 루트의 `deploy/` 에 모은다. nginx 설정은 `deploy/nginx/`, 컨테이너 이미지를 만드는 파일은 루트의 `Dockerfile` 이다. hub 저장소와 같은 배치다. 이 레포는 공개이므로 비밀 값과 서버의 내부 주소를 이 파일들에 적지 않는다.

원본:

- `apps/iidx-rank/vercel.json`
- `apps/trip/vercel.json`
- `apps/trender/vercel.json`
- `apps/iidx-rank/scripts/migrate.ts`
- `apps/iidx-rank/scripts/seed-admins.ts`
- `apps/trip/scripts/migrate.ts`

실행 주기가 `vercel.json` 에만 있어 파일을 지우면 사라진다. 아래 표로 옮긴다.

| 주소 | 호스트 | 지금 주기(UTC) | 새 주기 |
| --- | --- | --- | --- |
| `GET /api/catalog/sync` | `iidx.hyns.dev` | 매일 18:00 | 같음 |
| `GET /api/cron/ai-dispatch` | `trip.gumyo.net` | 5분마다 | 1분마다 |

trip 의 주기를 줄이는 이유는 `shared/ai.md` 에 있다. trender 의 매시간 수집은 옮기지 않는다.

배포 전 작업은 서버를 바꾸기 전에 `bun run prepare:deploy` 로 한 번만 실행한다. 순서는 아래와 같다.

1. 모든 사이트의 환경변수 검사
2. iidx-rank 마이그레이션
3. iidx-rank 관리자 지정
4. trip 마이그레이션

확인할 것:

- [ ] cron 의 시간대가 UTC 다. iidx-rank 가 하루 한 번인지 보는 기준도 UTC 날짜다
- [x] 요청마다 사이트의 Host 와 그 사이트의 비밀 값을 넣는다. 비밀 값은 서버의 환경변수에서 읽고 `deploy/crontab` 에는 적지 않는다
- [x] trip 의 주소 하나가 AI 작업 재시도, 멱등 키 정리, 버려진 업로드 정리를 모두 한다. 앞 실행이 끝나기 전에 다시 불러도 같은 작업을 두 번 처리하지 않는다
- [x] 실패한 cron 을 알 수 있다. 200 이 아닌 응답을 기록한다
- [x] 관리자 지정은 마이그레이션 다음, 서버 시작 전에 실행한다. 가입을 마치고 본인을 확인한 계정에만 역할을 준다
- [x] trip 의 마이그레이션은 지금 손으로 실행한다. 배포 전 작업에 넣은 것을 문서에 적는다
- [ ] 앞 단계가 실패하면 새 서버로 바꾸지 않는다
- [ ] standalone 결과물에는 `scripts` 와 `drizzle` 이 없다. 별도 이미지나 별도 명령으로 실행한다

## 마이그레이션과 drizzle 설정

사이트마다 따로 둔다. DB 와 드라이버가 달라 합치면 조건문만 남는다.

| 사이트 | 설정 파일 | 종류 |
| --- | --- | --- |
| iidx-rank | `drizzle/iidx-rank/drizzle.config.ts` | `turso` 또는 `sqlite` |
| luck | `drizzle/luck/drizzle.config.ts` | `turso` |
| trip | `drizzle/trip/drizzle.config.ts` | `mysql` |

원본:

- `apps/iidx-rank/drizzle.config.ts`, `apps/iidx-rank/scripts/migrate.ts`
- `apps/luck/drizzle.config.ts`
- `apps/trip/drizzle.config.ts`, `apps/trip/scripts/migrate.ts`

스크립트는 `scripts/iidx-rank/migrate.ts` 와 `scripts/trip/migrate.ts` 로 옮긴다.

확인할 것:

- [x] trip 의 `tablesFilter` 를 유지한다. 같은 DB 에 있는 다른 테이블을 건드리지 않게 한다. `strict` 와 `verbose` 도 유지한다
- [x] trip 의 기록 테이블 이름과 iidx-rank 의 기본 기록 테이블을 바꾸지 않는다. 바꾸면 이미 적용한 마이그레이션을 다시 실행한다
- [x] 스크립트가 찾는 폴더를 `drizzle/<사이트>` 로 고친다. 지금은 실행 위치 기준의 `drizzle` 이다
- [x] trip 의 마이그레이션은 `TRIP_DATABASE_URL` 하나만 있어도 실행된다. 지금은 앱의 환경변수 전체를 검사한다
- [x] trip 의 스크립트는 실패하면 원인을 출력하고 0 이 아닌 코드로 끝난다
- [x] iidx-rank 의 설정은 주소가 `libsql://` 로 시작하는지에 따라 종류를 고른다. luck 도 로컬 파일 DB 를 쓰려면 같은 처리가 필요하다
- [x] 설정 파일은 스키마와 환경변수 파일을 상대 경로로 가져온다
- [x] trip 의 파일 이름 방식은 옮기기 전에 `structure.md` 의 "DB 와 배포 전 작업" 대로 바꾼다
- [ ] luck 의 기준 마이그레이션은 사용자 확인을 받고 만든다

## iidx-rank 의 쓰기 요청 검사

iidx-rank 안에서만 합친다.

새 파일:

- `src/entities/iidx-rank/auth/require-writer.ts`
- `src/shared/iidx-rank/server/parse-json-input.ts`
- `src/app/sites/iidx-rank/api/board/board-http.ts`

원본. 출처와 로그인 검사가 반복되는 파일이다.

- `apps/iidx-rank/src/app/api/board/board-http.ts`
- `apps/iidx-rank/src/app/api/files/route.ts`
- `apps/iidx-rank/src/app/api/profiles/me/route.ts`
- `apps/iidx-rank/src/app/api/profiles/[handle]/follow/route.ts`
- `apps/iidx-rank/src/app/api/preferences/display/route.ts`
- `apps/iidx-rank/src/app/api/blocks/[handle]/route.ts`
- `apps/iidx-rank/src/app/api/records/route.ts`
- `apps/iidx-rank/src/app/api/cache/refresh/route.ts`

모양:

```ts
requireWriter(request: Request): Promise<{ session: Session } | { response: Response }>
```

`src/shared/server/trusted-origin.ts` 와 `src/shared/server/with-session.ts` 를 조립해 만든다. 세션 조회가 프로필 데이터를 읽으므로 `shared` 에 두지 않는다.

확인할 것:

- [x] `requireWriter` 는 예외를 잡지 않고 던진다. 장애 때의 코드는 route 가 정한다
- [x] 기록 저장과 캐시 새로고침은 세션 조회가 실패하면 503 `AUTH_UNAVAILABLE` 을 준다. 나머지는 `PROFILE_UNAVAILABLE`, `PREFERENCES_UNAVAILABLE`, `INTERNAL_ERROR` 로 지금과 같다
- [x] 응답 문구에 환경변수 이름을 넣지 않는다
- [x] 로그인하지 않은 것(401)과 인증 장애(503)를 구분한다
- [x] 기록 가져오기(`apps/iidx-rank/src/app/api/import/records/route.ts`)는 확장 프로그램의 출처도 받으므로 `requireWriter` 를 쓰지 않는다
- [x] 게시판에는 세션에서 만든 `userId` 와 `role` 을 넘긴다
- [x] `parseJsonInput` 의 검증 실패 코드를 `VALIDATION_ERROR` 로 바꾸면 `parseBoardInput` 을 지울 수 있다 (하지 않음: 기록 가져오기의 `INVALID_INPUT` 을 지키려고 `parseBoardInput` 을 남겼다)
- [x] 기록 가져오기는 `INVALID_INPUT` 을 유지한다. 확장 프로그램과 맺은 계약이다(`apps/iidx-rank/docs/E-AMUSEMENT.md`)

## 자체 인증 서버의 자리

iidx-rank 와 trip 의 better-auth 서버는 합치지 않고 자리만 옮긴다. 지금은 `shared` 가 `entities` 를 가져와 의존 방향이 거꾸로다.

새 자리: `src/entities/iidx-rank/auth/`, `src/entities/trip/auth/`

원본:

- `apps/iidx-rank/src/shared/server/auth.ts`
- `apps/iidx-rank/src/shared/server/social-providers.ts`
- `apps/trip/shared/lib/auth.ts`
- `apps/trip/shared/lib/session.ts`
- `apps/trip/shared/lib/auth-capabilities.ts`
- `apps/trip/shared/db/accept-invites.ts`

아이디와 비밀 키가 모두 있을 때만 제공자를 켜는 판정은 `src/shared/server/pick-social-credentials.ts`, 제공자 목록은 `src/shared/constants/auth.ts` 로 뺀다. 자세한 모양은 `shared/auth-session.md` 에 있다.

확인할 것:

- [x] 쿠키 이름이 바뀌지 않는다. trip 은 `trip` 접두사를 쓰고 iidx-rank 는 기본값을 쓴다
- [x] 네이버 로그인의 연결 방식을 바꾸지 않는다. iidx-rank 는 기본 제공자, trip 은 `genericOAuth` 라서 콜백 주소가 다르다
- [x] 이 자리를 먼저 정한 뒤 쓰기 요청 검사, cron, 업로드 route 를 옮긴다

## KiCad 렌더 요청

keyboard-studio 에만 둔다. 본문 읽기와 오류 응답만 공통 함수를 쓴다.

새 파일:

- `src/app/sites/keyboard-studio/api/kicad/render/route.ts`
- `src/app/sites/keyboard-studio/api/kicad/artifact/[id]/[name]/route.ts`
- `src/shared/keyboard-studio/server/kicad.ts`

원본:

- `apps/keyboard-studio/app/api/kicad/render/route.ts`
- `apps/keyboard-studio/app/api/kicad/artifact/[id]/[name]/route.ts`
- `apps/keyboard-studio/lib/server/kicad.ts`
- `apps/keyboard-studio/widgets/pcb-panel.tsx` 의 요청 부분

모양:

```ts
renderInputSchema: z.ZodType<{ pcb: string; sch?: string; pro?: string; includeSwitchModels?: boolean }>
```

확인할 것:

- [x] 본문을 읽기 전에 `kicad-cli` 가 있는지 본다. 없으면 503 이고 화면에 안내가 나온다. 문구의 환경변수 이름은 `KEYBOARD_KICAD_CLI` 로 고친다
- [x] `pcb` 가 비었는지만 검사하고 앞뒤 공백은 지우지 않는다. 스키마에 `trim` 대신 `refine` 을 쓴다
- [x] 필드마다 다른 오류 문구 네 개를 스키마에 넣는다. 화면의 알림에 그대로 나온다
- [x] 세 파일의 합계가 8MB 를 넘으면 413 이다. JSON 에서는 따옴표와 줄바꿈이 두 글자가 되므로 본문 상한은 20MB 로 따로 둔다
- [x] 성공도 공통 봉투로 바꾸고 `pcb-panel.tsx` 의 읽는 부분을 함께 고친다. 화면의 요청 함수는 `shared/api-client.md` 에 있다
- [x] 산출물 일부만 실패하면 200 으로 답하고, 실패한 것의 이름과 이유를 알린다
- [x] 산출물 route 는 id 와 파일 이름을 허용 목록으로 검사하고 `no-store` 로 답한다
- [x] 한 시간이 지난 작업 폴더를 지운다
- [x] 산출물은 컨테이너의 임시 폴더에 있다. 컨테이너를 여러 개 띄우면 다른 컨테이너의 산출물을 찾지 못한다 (서버에 KiCad 를 설치하지 않으므로 그대로 둔다)
- [x] 렌더는 한 번에 하나만 실행하고 nginx 가 요청 수를 제한한다

## trip AI 대기열

작업의 상태, 재시도, 임대 시간은 `shared/ai.md` 의 "trip 의 AI 작업 실행" 을 따른다. 여기에는 서버 구성과 이어지는 점만 적는다.

새 파일:

- `src/entities/trip/ai/ai-job.runner.ts`
- `src/app/sites/trip/api/cron/ai-dispatch/route.ts`

원본:

- `apps/trip/shared/lib/ai-queue.ts`
- `apps/trip/app/api/queues/ai-job/route.ts`
- `apps/trip/app/api/cron/ai-dispatch/route.ts`
- `apps/trip/entities/ai/ai.repository.ts` 의 `processAiJob`

모양:

```ts
runTripAiJob(jobId: string): Promise<'done' | 'busy' | 'failed'>
runPendingTripAiJobs(limit?: number): Promise<{ attempted: number; completed: number }>
```

`@vercel/queue` 와 콜백 route 를 없애고 서버 안에서 실행한다. `trip_ai_dispatch` 의 행이 대기열이다. 원본은 `shared` 에서 `entities` 를 가져와 의존 방향이 거꾸로이므로 `entities` 로 옮긴다.

확인할 것:

- [x] 작업이 끝난 뒤에 완료로 기록한다. 지금 Vercel 밖에서는 시작하자마자 기록해 프로세스가 죽으면 작업을 잃는다
- [x] 다른 실행이 처리하고 있어 건너뛴 작업은 완료로 기록하지 않는다. 이미 끝난 작업의 대기열 행은 완료로 바꾼다
- [x] Server Action 과 cron route 는 작업이 끝나기를 기다리지 않고 응답한다
- [x] 한꺼번에 실행하는 작업 수에 상한이 있다
- [x] 종료 신호를 받으면 새 작업을 시작하지 않는다. 끊긴 작업은 임대 시간이 지난 뒤 cron 이 다시 실행한다
- [x] 콜백 route 에만 있던 재시도 상한을 옮겼다
- [x] trip 의 환경변수 스키마에 `VERCEL_ENV` 와 `VERCEL_QUEUE_*` 가 없다

## trip 공개 API

trip 에만 둔다. DB 를 읽으므로 `shared` 가 아니라 `entities` 로 옮긴다.

새 파일: `src/entities/trip/developer-api/` 의 `handler.ts`, `token.ts`, `idempotency.ts`, `rate-limit.ts`, `dto.ts`, `openapi.ts`

원본:

- `apps/trip/shared/lib/developer-api-handler.ts`
- `apps/trip/shared/lib/developer-api-token.ts`
- `apps/trip/shared/lib/api-idempotency.ts`
- `apps/trip/shared/lib/api-rate-limit.ts`
- `apps/trip/shared/lib/developer-api-dto.ts`
- `apps/trip/shared/api/openapi.ts`

모양:

```ts
withDeveloperApi<T>(request: Request, handler: (context: DeveloperApiContext) => Promise<T>): Promise<Response>
runIdempotentMutation<T>(tokenId: string, key: string, requestHash: string, mutation: (tx: TripTransaction, claimNonce: string) => Promise<IdempotentMutationResult<T>>)
checkDeveloperApiRateLimit(tokenId: string, method: string): Promise<{ limit: number; remaining: number; reset: number }>
```

확인할 것:

- [x] 성공 응답과 429 응답에 `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset` 이 있다. 429 에는 `Retry-After` 도 있다. 공통 `errorResponse` 로 바꾸면 사라진다
- [x] 토큰마다 1분에 읽기 60회, 쓰기 20회를 DB 에서 센다
- [x] 오류 응답의 `code` 와 `message` 가 지금과 같다
- [x] 옮기기 전에 저장한 멱등 키로 같은 요청을 다시 보내면 저장한 응답이 온다. `requestFingerprint` 는 `request.url` 의 경로를 지문에 넣으므로 이 값이 공개 경로여야 한다. `shared/auth-session.md` 의 시험에서는 proxy 를 거쳐도 공개 경로였다. 키는 30일 보관한다
- [x] 토큰 접두사, 권한 이름, 테이블을 바꾸지 않는다. 이미 발급한 토큰이 그대로 동작한다
- [x] `ETag` 는 `revision` 으로 만들고 `If-Match` 와 `X-Trip-Confirm` 을 검사한다
- [x] 저장이 끝난 뒤에만 첨부 파일을 지운다(`afterCommit`)
- [x] `pruneExpiredIdempotency` 는 남긴다. cron 이 부른다
- [x] 쓰는 곳이 없는 `claimIdempotency`, `completeIdempotency`, `releaseIdempotency` 를 지운다
- [x] `etagForUpdatedAt` 과 `requireIfMatch` 의 날짜 인자는 시험만 쓴다. 지우고 시험을 `revision` 기준으로 고친다

## trip 의 비밀 값 암호화와 인증 메일

새 파일: `src/shared/trip/server/crypto.ts`, `src/shared/trip/server/ai-capabilities.ts`, `src/shared/trip/server/email.ts`

원본:

- `apps/trip/shared/lib/crypto.ts`
- `apps/trip/shared/lib/ai-capabilities.ts`
- `apps/trip/shared/lib/email.ts`

모양:

```ts
encryptSecret(secret: string): EncryptedSecret
decryptSecret(value: Pick<EncryptedSecret, 'ciphertext' | 'iv' | 'tag'>): string
sendVerificationEmail(data: { user: User; url: string }): Promise<void>
```

확인할 것:

- [x] 옮기기 전에 저장한 AI 키를 옮긴 뒤에 풀 수 있다
- [x] 키 형식 검사(`isAiEncryptionKeyValid`)는 AI 메뉴를 켤지 정하는 곳도 쓴다. 키가 없으면 AI 화면이 나오지 않는다
- [x] 쓰는 곳이 없는 `isEncryptionConfigured` 는 옮기지 않는다
- [x] 메일 설정 세 개 중 하나라도 없으면 보내지 않고 오류를 던진다. 가입할 때 메일 인증을 요구하는 조건과 같다
- [x] 메일 본문의 이름과 주소를 HTML 로 이스케이프한다. `src/shared/lib/escape-markup.ts` 를 쓴다
- [x] 브라우저용 `auth-client` 에도 `sendVerificationEmail` 이 있다. `apps/trip/widgets/auth/verify-email-widget.tsx` 는 브라우저용을 가져온다

## luck 의 캐시와 요청 제한

luck 에만 둔다. 화면은 새로 만들고 `/api` 와 `/og` 의 주소와 응답은 유지한다.

새 파일: `src/shared/luck/server/lru-cache.ts`, `src/shared/luck/lib/cache-header.ts`. 요청 제한은 nginx 로 옮긴다.

원본:

- `apps/luck/lib/lru-cache.ts`
- `apps/luck/lib/cache-header.ts`
- `apps/luck/lib/rate-limiter.ts`
- `apps/luck/app.ts`
- `apps/luck/router/api.ts`, `apps/luck/router/og.ts`, `apps/luck/router/pages.tsx`
- `apps/luck/services/og-image.tsx`, `apps/luck/services/lotto-service.ts`

모양:

```ts
createLruCache<T>(maxSize: number): { get(key: string): T | undefined; set(key: string, value: T): void; size(): number }
FRESH_CACHE_HEADER: string
getCacheHeader(episode: number, latestEpisode: number): string
```

| 응답 | `Cache-Control` |
| --- | --- |
| 최신 회차, 회차 목록 | `public, max-age=0, s-maxage=300, stale-while-revalidate=60` |
| 지난 회차 | `public, max-age=86400, s-maxage=604800` |
| `/og` | `public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400` |

캐시에서 확인할 것:

- [x] `/api` 와 `/og` 응답이 위 표와 같다. `s-maxage` 는 앞에서 응답을 저장하는 서버가 있을 때만 효과가 있다
- [x] 당첨 결과는 메모리에 30건까지 둔다
- [x] OG 이미지는 메모리에 쌓지 않는다. 저장 방법은 `shared/seo-metadata.md` 를 따른다
- [x] 같은 회차를 동시에 조회해도 외부 API 는 한 번만 부른다
- [x] 결과가 없는 회차 화면은 저장하지 않는다. 저장하면 추첨 직후에 결과가 늦게 나온다
- [x] 화면의 재검증 주기는 라우트마다 하나라서 지난 회차 7일과 최신 회차 5분을 함께 표현하지 못한다. 결과가 메모리와 DB 에 있으므로 요청마다 그린다
- [x] 회차 화면을 빌드할 때 만들지 않는다. 조회가 외부 API 를 부르고 DB 에 쓴다

오류 응답에서 확인할 것:

- [x] `/api` 의 오류는 공통 봉투가 아니라 `{ error: string }` 이다. 이미 공개한 형식이다
- [x] `/api` 와 `/og` route 가 오류를 스스로 처리한다. 500 응답도 JSON 이고, 로그에는 줄바꿈을 지운 200자까지만 남긴다
- [x] 없는 `/api` 주소는 JSON 404 로 답한다
- [x] 잘못된 회차는 `/api` 에서 400, `/og` 에서 404 다

요청 제한에서 확인할 것:

- [x] nginx 가 주소마다 1분에 60회를 넘는 요청을 거절한다. 짧은 시간에 몰린 정상 요청을 받도록 `burst` 를 함께 정한다
- [x] 거절 상태는 429 다. nginx 의 기본값은 503 이라 `limit_req_status` 를 적는다
- [x] `Retry-After` 와 `{ "error": "Too many requests" }` 본문을 유지한다. nginx 의 429 오류 응답에 두 값을 적는다
- [x] 방문자 주소는 nginx 가 받은 접속의 주소를 쓴다. 앱에 넘기는 `X-Forwarded-For` 도 그 값으로 덮어쓴다
- [x] 정적 파일은 세지 않는다

## trender 의 새로고침 버튼

trender 에만 둔다.

새 파일:

- `src/features/trender/revalidate-button/revalidate-button.tsx`
- `src/entities/trender/trender.action.ts`

원본:

- `apps/trender/features/common/revalidate-button.tsx`
- `apps/trender/features/common/page-bar.tsx`
- `apps/trender/lib/revalidate.action.ts`

모양:

```ts
RevalidateButton: FC<{ onRefresh: () => Promise<void> }>
refreshTrender(target: { type: 'articles' | 'reports'; id?: number }): Promise<void>
```

확인할 것:

- [x] 버튼은 action 을 직접 부르지 않고 속성으로 받는다. 연결은 `widgets` 에서 한다. 제목 막대도 경로와 태그 대신 `onRefresh` 를 받는다 (제목 막대는 `end` 로 버튼을 받는다)
- [x] action 은 정해진 대상만 받는다. 경로나 태그 문자열을 인자로 받지 않는다
- [x] action 은 `run-action.ts` 를 거쳐 부른 사람과 입력을 서버에서 확인한다
- [x] 상세 화면은 그 글만 갱신한다. 상세 조회에 `trender:article:<id>` 와 `trender:report:<id>` 태그를 붙인다
- [x] 목록 태그 `articles` 와 `reports` 는 이름을 유지한다. 홈과 기업 리포트의 hub 조회에도 붙인다. 지금 이 두 화면은 경로로만 갱신한다
- [x] 태그를 붙일 수 없는 화면만 `revalidateSitePath` 를 쓴다 (그런 화면이 없어 쓰지 않는다)
- [x] 누르는 동안 버튼이 비활성이고, 끝나면 화면이 새 데이터로 바뀌고 결과 알림이 나온다

## 옮기지 않고 지우는 것

- `apps/trender/entities/db/client.ts`, `apps/trender/drizzle.config.ts`, `apps/trender/lib/env.ts`: DB 를 hub 가 가진다. 화면을 hub API 로 바꾼 뒤에 trender 를 옮긴다. 이 연결은 파일을 불러오는 순간 DB 주소를 요구해 빌드를 막는다.
- `apps/trender/entities/lock/lock.repo.ts`: 수집이 겹치지 않게 하는 일은 외부 수집기가 맡는다. 같은 기사가 두 번 저장되는 것은 `articles.url` 의 유일 키가 막는다. 수집기 문서에 겹침 방지를 적는다.
- `apps/trender/app/api/cron/crawl/route.ts`, `apps/trender/app/api/cron/report/[kind]/route.ts`: 수집과 리포트 생성을 서버에서 하지 않는다.
- `apps/badge/services/cache.ts`: 배지 그림을 hub 가 그린다.
- `apps/luck/lib/rate-limiter.ts`: nginx 가 대신한다.
- `apps/scan-cropper/src/instrumentation.ts`: Vercel 에서만 도는 코드다. `apps/scan-cropper/src/app/[locale]/layout.tsx` 의 같은 조건과 통계 컴포넌트도 함께 지운다.
- `apps/trip/app/api/queues/ai-job/route.ts`: 서버 안의 대기열이 대신한다.
- `apps/luck/scripts/build-vercel.ts`: standalone 결과물을 쓴다.

확인할 것:

- [x] `package.json` 에 `@aws-sdk/client-s3`, `@vercel/otel`, `@vercel/queue`, `workflow`, `lru-cache`, `hono` 가 없다 (`catalog` 에 남은 줄은 옛 앱의 것이라 `apps/` 와 함께 지운다)
- [x] `src` 에서 `process.env.VERCEL` 을 검색하면 0건이다

## 합치지 않는 것

- iidx-rank 의 쓰기 요청 검사: 출처, 로그인, 한국어 문구를 한 번에 다루는 사이트가 하나다.
- 자체 인증 서버: DB, 플러그인, 네이버 연결 방식, 쿠키 이름이 달라 합치면 로그인이 풀린다.
- trip 의 MySQL 연결(`apps/trip/shared/db/client.ts` 를 `src/shared/trip/server/db/client.ts` 로 옮긴다): trender 의 DB 가 hub 로 가면 MySQL 을 직접 쓰는 사이트가 하나다. 연결 5개와 시간대 `Z` 를 유지한다.
- drizzle 설정과 마이그레이션 스크립트: DB 종류와 드라이버가 다르다.
- luck 의 메모리 캐시: badge 의 캐시가 없어지면 쓰는 사이트가 하나다.
- luck 의 `Cache-Control` 함수: 회차를 비교하는 luck 의 규칙이다.
- luck 과 trip 의 요청 수 제한: 세는 기준이 접속 주소와 토큰으로 다르고, 저장 위치와 응답도 다르다.
- trip 의 공개 API: 공개 API 를 가진 사이트가 하나다.
- trip 의 AI 대기열: AI 작업을 자체 DB 로 처리하는 사이트가 하나다.
- trip 의 비밀 값 암호화: 쓰는 곳이 AI 키 저장 하나다.
- trip 의 인증 메일: 메일을 보내는 사이트가 하나이고 문구가 trip 전용이다.
- 파일을 내려주는 route 두 개: 키 검사, 읽는 곳, 캐시, 오류 응답이 모두 달라 합치면 코드가 더 길어진다.
- KiCad 렌더 요청: 렌더 작업을 하는 사이트가 하나다.
- trender 의 새로고침 버튼: iidx-rank 의 새로고침은 자기 기록을 다시 받는 API 라 동작이 다르다.
- iidx-rank 의 `create-cached-query.ts`: 다른 사이트가 쓰기 전까지 iidx-rank 에 둔다.
