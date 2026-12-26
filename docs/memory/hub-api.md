# hub API

이 앱이 부르는 hub API 의 약속이다. 화면마다 부르는 API 의 입력과 출력은 [따로](./single-app/hub-api.md) 있다. 여기에는 부르는 쪽이 알아야 할 규칙만 적는다.

- 이 문서와 hub 의 코드가 다르면 hub 의 코드를 따른다. 응답의 모양은 `src/entities` 의 `*.schema.ts` 가 검사한다.
- 권한은 적지 않는다. hub 저장소의 `docs/memory/endpoint-permissions.md` 가 정본이다. hub 가 코드에서 만들어 내는 표다. 블로그의 관리용 주소는 전에 admin 만 썼지만 지금은 editor 도 쓴다. blog 의 화면은 admin 만 관리자로 본다.
- 메일은 [mail](./sites/mail.md), 파일은 [storage](./sites/storage.md), 기사는 [trender 의 스펙](./single-app/trender-hub-spec.md)에 있다.

## 부르는 방법

| 상황 | 함수 | 쿠키 | 저장 |
| --- | --- | --- | --- |
| 서버에서 공개 자료 | `fetchPublic`, `fetchPublicOrNull` | 없음 | 기본 300초와 태그 |
| 서버에서 방문자별 한도가 있는 조회 | `fetchPublic` 에 `isPerVisitor` | 없음 | 하지 않는다 |
| 서버에서 보는 사람의 자료 | `fetchAsViewer` | hub 로그인 쿠키만 | 하지 않는다 |
| Server Action 의 변경 | `runHubAction` | hub 로그인 쿠키만 | 성공하면 태그를 비운다 |
| 브라우저 | `clientFetch`, `fetchHub` | 브라우저가 붙인다 | TanStack Query |

- 공개 조회에 쿠키를 싣지 않는다. 관리자의 쿠키가 있으면 hub 가 초안과 숨긴 글까지 주고, 그 응답이 모두에게 저장된다.
- 운영의 공개 주소는 `https://api.gumyo.net` 이다. 옛 문서의 `hub.gumyo.net` 은 쓰지 않는 값이다. 개발의 기본값은 `http://localhost:9999` 이고, 운영에서 `NEXT_PUBLIC_HUB_API_URL` 이 없으면 오류가 난다.
- 서버는 `HUB_API_URL` 의 내부 주소로 부른다. 방문자의 주소를 `X-Forwarded-For` 로 넘기기 위해서다. 공개 주소로 부르면 이 값이 앱 서버의 주소로 바뀌어 모든 방문자가 한도 하나를 나눠 쓴다.
- 경로에 끼우는 글자 id 는 `createPathIdSchema` 로 검사하고 `encodeURIComponent` 로 감싼다. 인코딩만 하면 `..` 이 그대로 남아 다른 주소를 부른다. 숫자 id 는 `entityIdSchema` 로 검사한다.
- 서버에서 부르는 조회는 20초, 변경은 45초 안에 답이 끝나야 한다. 넘으면 끊고 `NETWORK` 로 다룬다. 더 오래 걸리는 주소는 `timeoutMs` 로 늘린다. luck 의 회차 조회는 45초, 세션 조회는 5초다. 20초는 hub 가 DB 접속(5초)과 조회(10초)를 포기하는 시간보다 길고, 45초는 nginx 의 60초보다 짧다. 화면이 실패하면 Next 가 오류 화면을 그리며 `generateMetadata` 를 한 번 더 부른다. 방문자마다의 조회는 같은 요청에서 답을 받지 못했으면 다시 부르지 않고 바로 실패하므로 기다리는 시간은 한 번이다. 저장하는 공개 조회는 요청을 알 수 없어 최대 두 배(40초)가 걸린다.
- AI 답변, 메일 동기화, 파일 올리기는 브라우저가 hub 를 바로 부르므로 이 제한에 걸리지 않는다. proxy 가 넘기는 요청은 Next 가 30초에 끊는다.
- 시간이 넘은 변경은 hub 에 저장됐을 수 있다. 저절로 다시 보내지 않는다. 다시 보낼지는 `isUnconfirmedStatus` 로 알고 저장된 내용을 확인한 뒤에 정한다.
- 저장해 둔 조회의 기한이 지나 Next 가 뒤에서 다시 읽을 때는 시간 제한이 빠진다. 방문자는 저장된 답을 바로 받는다.
- `fetch` 에 `signal` 을 주면 React 가 같은 조회를 합치지 않는다. `hub-server-fetch.ts` 가 렌더링 하나 안에서 같은 조회를 직접 합친다.
- 연결부(`hub-server-fetch.ts`, `parse-api-response.ts`)의 기록에는 `[hub] GET /api/... 의 답을 받지 못했다: NETWORK (0): ECONNREFUSED` 처럼 메서드, 경로, 원인의 코드만 남긴다. 주소의 앞부분, 쿼리, 머리글, 오류의 원래 문장은 남기지 않는다. 검색어와 내부 주소가 들어 있다. 경로에 쿼리를 붙여 넘겨도 `getUrlPath` 가 뗀다.
- 새 화면이 읽는 필드는 hub 에 먼저 있어야 한다. 스키마가 엄격해서 옛 hub 를 부르면 화면이 실패한다. hub 를 먼저 배포한다.

## 응답

| 종류 | 모양 |
| --- | --- |
| 성공 | `{ success: true, data }` |
| 쪽 목록 | `{ success: true, data: [], pagination: { page, limit, total, totalPages } }` |
| 실패 | `{ success: false, error: { code, message, fields? } }` |

- 입력이 틀리면 400 `VALIDATION_ERROR` 이고 `fields` 에 틀린 칸과 이유의 이름이 온다. 문장은 오지 않으므로 화면이 자기 언어로 바꾼다. 칸을 알 수 없는 오류에는 `fields` 가 없다.
- 숫자가 아닌 id 는 400 이다. 형식이 맞고 없는 것은 404 다.
- `/api/auth/*` 에는 봉투가 없다. 세션이 없으면 200 과 `null` 이다.
- 업로드 서버의 봉투는 다르다. [파일 올리기](./file-upload.md)에 있다.
- 블로그의 옛 로그 목록은 쪽 정보가 `data` 안에 있다: `{ content, totalElements, totalPages, prev, next }`.
- 시각은 UTC 의 ISO 8601 이고 블로그의 시각은 초 단위로 내린다. 입력에 시간대가 없으면 UTC 로 읽는다. 블로그의 발행 시각은 앱의 스키마가 시간대를 요구한다.
- `parse-api-response.ts` 는 오류 본문에서 `code` 와 `message` 를 뺀 나머지를 `details` 에 담는다.
- 한도 초과의 코드는 hub 가 `RATE_LIMIT_EXCEEDED`, 앱마다의 API 가 `RATE_LIMITED` 다. 응답 해석기가 `RATE_LIMITED` 하나로 바꾼다. 연결을 마치고 주소의 `error` 로 돌아온 코드는 바뀌지 않는다.
- 본문에 코드가 없는 502, 503, 504 는 `SERVICE_UNAVAILABLE` 이다. nginx 가 hub 에 닿지 못했을 때다. 브라우저가 다른 도메인의 hub 를 바로 부르는 사이트(calendar, gumyo, mail, storage)는 예외다. nginx 가 만든 답에 CORS 머리글이 없으면 브라우저가 상태를 알려 주지 않아 `NETWORK` 가 된다. 그래서 `NETWORK` 의 문구는 방문자의 네트워크만 탓하지 않고 서버에 연결하지 못했다고 적는다. hub 가 앱 하나를 껐거나 자리가 없을 때도 같은 코드와 503 을 준다. `SERVICE_NOT_CONFIGURED` 도 503 이지만 기다려도 풀리지 않으므로 따로 알린다.
- AI 답변은 SSE 로 온다. `done` 이벤트가 와야 끝난 답이다. 오지 않고 끊기면 오류로 다룬다. 앞에 둔 프록시가 응답을 모으면 답이 한꺼번에 나온다. nginx 예시는 `proxy_buffering off` 다.

세션(`GET /api/auth/get-session`)은 `user` 옆에 `permissions` 와 `timezone` 을 준다. `permissions` 는 `{ post: ['read', 'write'] }` 모양이고 권한이 없으면 `{}` 다. gumyo 는 역할의 이름이 아니라 이 값으로 화면을 정한다.

## 오류의 문구

- 요청 하나가 실패한 자리(저장, 목록, 로그인, 동기화)에서는 429 와 503 에 "언제 다시 하라" 를 함께 알린다. 화면 전체를 그리지 못한 오류 안내(`error.tsx`)는 이유를 받지 못해 시간을 적지 않는다. `Retry-After` 가 있으면 그 시간을, 없으면 "잠시 뒤" 를 적는다. 한국어는 `RETRY_LATER_ERROR_MESSAGE`(`api-error.ts`)를 펼쳐 넣고, 여러 언어의 문구는 `getRetryWait` 의 `unit` 과 `count` 를 받는 `select` 로 쓴다.
- 로그인 요청의 실패는 `toAuthRefusal` 이 같은 두 코드로 바꾼다. 200 이어도 제공자의 주소가 없는 답은 실패로 다룬다.
- hub 의 문장은 한국어뿐이다. 다른 언어가 있는 사이트는 코드로 문구를 고른다. mail 은 `requestErrors` 묶음과 `useMailErrorMessage`, rbms 는 `server.error` 와 `useApiErrorMessage`, storage 는 `getDriveErrorMessage`, rirekisyo 는 `getRetryMessage` 와 화면마다의 표다. hub 에 코드가 생기면 여기에 더한다.
- 다른 사용자가 연결한 계정을 연결하면 `MAIL_OAUTH_ACCOUNT_TAKEN` 이나 `SPOTIFY_OAUTH_ACCOUNT_TAKEN` 으로 돌아온다. 다른 연결 실패처럼 오류 토스트로 알린다.

## 요청 한도

글 검색, luck 의 조회, 댓글 쓰기와 고치기, AI 질문, 메일과 AI 의 연결에 한도가 있다. 넘으면 429 이고 `Retry-After` 에 기다릴 초가 온다. 응답 해석기가 429 와 503 의 이 값을 `details.retryAfterSeconds` 에 넣는다.

- 오류 화면으로 바꾸지 않는다. 목록 자리에만 안내를 보이고 거르기와 검색창은 남긴다. luck 은 예외다. 화면 전체가 결과라서 오류 안내(500)를 보이고, `/api` 와 `/og` 는 429 로 답한다.
- trip 의 조회에는 한도가 없고 그림 올리기만 한 시간에 30개다. 429 는 알림으로 보인다.
- 쓰던 내용을 지우지 않는다. 저절로 다시 보내지 않는다.
- 검색한 결과는 저장하지 않는다. 저장하면 한도에 걸린 응답과 다른 사람의 검색어가 남는다.

## 글의 상태

상태는 저장된 값이 아니라 발행 여부와 발행 시각에서 나온다.

| 상태 | 조건 |
| --- | --- |
| `draft` | 발행하지 않았다 |
| `scheduled` | 발행했고 시각이 아직 오지 않았거나 비어 있다 |
| `published` | 발행했고 시각이 지났다 |

- 방문자에게 보이는 글은 `published` 이면서 숨기지 않은 글이다. 숨김은 상태와 따로다.
- 목록을 거르는 값에는 `hidden`(발행했고 숨김), `revising`(작업본이 있음), `all` 이 더 있다. `revising` 은 다른 값과 겹친다. 관리자가 아니면 이 값은 무시된다.
- 발행 시각이 비어 있는 글은 보이지 않는 쪽으로 다룬다. 발행했는데 보이지 않으면 시각이 비었는지 본다.
- 목록은 발행 시각의 역순이다. 초안은 고친 시각, 작업본은 저장한 시각의 역순이다.

### 저장과 발행

| 주소 | 하는 일 |
| --- | --- |
| `POST /api/blog/posts` | 만든다. 처음에는 초안이다 |
| `PUT /api/blog/posts/{id}/draft` | 저장한다. 공개한 글이면 작업본에, 아니면 글에 쓴다. 응답의 `target` 이 알려 준다 |
| `DELETE /api/blog/posts/{id}/draft` | 작업본을 버린다. 없어도 성공이다 |
| `POST /api/blog/posts/{id}/publish` | 발행, 예약, 시각 변경, 고친 내용의 발행 |
| `POST /api/blog/posts/{id}/unpublish` | 발행이나 예약을 취소하고 초안으로 돌린다 |
| `PUT /api/blog/posts/{id}` | 공지, 숨김, 댓글 설정만 바꾼다. 관리 화면은 저장된 글의 발행 여부도 바꾼다 |

- **느슨한 검사**: 초안과 공개 글의 작업본은 제목, 본문, 카테고리가 비어도 저장된다.
- **엄격한 검사**: 발행할 때와 예약 글을 저장할 때는 제목, 본문, 카테고리가 모두 있어야 한다. 예약 글이 빈 채로 공개되는 것을 막는다. 어느 쪽인지는 요청이 아니라 저장하는 순간의 상태가 정한다.
- 제목은 255자, 본문은 300,000자, 태그는 50개까지다. 없는 태그는 조용히 빠지고 없는 카테고리는 404 다.
- 발행 시각은 2000년부터 지금에서 366일 뒤까지다. 지난 시각을 주면 그 날짜로 발행한다. 이미 공개한 글에 앞으로의 시각을 주면 400 이다.
- 시각을 주지 않고 발행하면 지금이다. 전에 공개한 적이 있는 초안은 처음 시각을 유지한다.
- 예약을 취소하면 시각이 지워지고, 발행을 취소하면 처음 시각이 남는다.
- 수정 시각은 내용이 바뀔 때만 바뀐다. 표시 설정, 조회, 작업본 저장으로는 바뀌지 않는다.

### 충돌

- 저장할 때마다 받은 `revision` 을 그대로 다시 보낸다. 모양을 해석하지 않는다. 다르면 409 `BLOG_POST_CONFLICT` 이고 아무것도 저장되지 않는다. `force` 를 보내면 덮어쓴다.
- 관리 화면에서 숨김이나 공지를 바꿔도 `revision` 이 오른다. 열려 있던 편집기는 다음 저장에서 409 를 받는다.
- 작업본을 만든 뒤 글이 바뀌면 작업본의 `isStale` 이 참이다. 이때 표시 설정은 공개본의 값을 쓴다. 편집기의 동작은 [blog 문서](./sites/blog.md)에 있다.
- 새 글은 `createKey` 를 함께 보낸다. 같은 값으로 다시 보내면 글이 하나만 생긴다.

## 글의 조회

- 목록은 `view=summary` 로 받는다. 본문 대신 요약, 읽는 시간, 댓글 수가 온다.
- 검색은 제목, 본문, 태그 이름을 보고 100자까지다.
- `tagIds` 는 쉼표로 이은 글자(`3,7`)만 받는다. 10개까지고 `tagMatch` 로 모두인지 하나라도인지 정한다.
- 상세는 이전 글(`prev`)과 다음 글(`next`)을 함께 준다. `prev` 가 더 오래된 글이고 언제나 공개한 글이다. `images` 는 본문 그림의 크기다. 다른 곳의 그림과 크기를 모르는 그림은 빠진다.
- 서버의 조회에는 `track=false` 를 붙인다. 조회수는 브라우저가 따로 보고한다.
- `/api/blog/posts/feed` 는 공개한 글을 본문 없이 5,000편까지 한 번에 준다. 사이트맵, 피드, `llms.txt` 가 쓴다.
- 카테고리와 태그의 글 수는 공개한 글만 센다. 관리자가 아니면 공개한 글이 있는 태그만 온다. 관리 화면의 목록은 쿠키를 싣는 조회로 받는다.
- 카테고리를 숨겨도 그 카테고리의 글은 계속 공개된다. 글을 감추려면 글마다 숨긴다.
- hub 가 그리는 글 썸네일은 3600초 저장된다. blog 는 쓰지 않고 공유 그림을 직접 그린다.

## 댓글과 로그

- 비밀 댓글은 쓴 사람과 관리자만 본문을 본다. 다른 사람에게는 본문이 빈 글자로 온다. 관리자의 숨김(`isModerated`)과 쓴 사람의 비밀(`isSecret`)은 다른 값이다.
- 공개하지 않은 글의 댓글은 읽기, 쓰기, 고치기가 모두 404 다. 남의 댓글을 고치려 해도 404 다. 댓글을 닫은 글에 쓰면 403 이다.
- 댓글을 바꾼 뒤 비울 태그는 요청이 아니라 응답의 `postId` 로 정한다. 화면이 보낸 번호를 믿으면 다른 글의 캐시를 비울 수 있다.
- 댓글은 5,000자까지다.
- 로그의 그림은 붙인 순서로 온다. 로그를 지우면 되돌릴 수 있게 표시만 남는다.

## 이미지

올리는 순서와 삭제는 [파일 올리기](./file-upload.md)에 있다. `GET /api/blog/images` 는 로그에 붙지 않은 그림만 준다. 글이 쓰는지는 알려 주지 않으므로 이 목록으로 지울 것을 고르지 않는다. 관리용 목록의 `usedBy` 를 본다.

## 사이트 설정

- 이름, 직함, 소개, 소개 링크, 도구 링크를 `/api/blog/site-settings` 에서 읽고 `/api/blog/admin/site-settings` 에 한 번에 저장한다. 블로그 이름과 설명은 코드에 있다.
- 읽지 못하면 기본 프로필과 빈 링크로 그린다. 이렇게 그린 화면은 `limitPageLifetime` 이 30초만 저장하게 한다. 기본값으로 대신하는 조회를 더 만들면 같은 함수를 부른다.
- 저장은 전체를 바꾼다. 요청에 없는 링크는 지워지고, `id` 가 `null` 이면 새로 생긴다. 배열의 순서가 화면의 순서다.
- `version` 이 다르면 409 `BLOG_SITE_LINK_CONFLICT` 다. `force` 로 덮어쓸 수 있다.
- 링크는 구역마다 30개까지다. 도구는 `https` 만, 소개는 `mailto` 도 받는다. 규칙에 맞지 않는 옛 링크는 관리용 응답의 `invalid` 에 따로 온다.
- 아이콘은 정해 둔 이름만 쓴다. 목록은 `src/entities/site-settings/site-link.schema.ts` 에 있다. 모르는 이름은 `link` 로 그린다. 아이콘을 더할 때는 hub 의 허용 목록을 먼저 고친다.
- `/site-links`, `/admin/site-links`, `/tools` 는 옛 blog 를 위한 주소다. 이 앱은 쓰지 않는다.
