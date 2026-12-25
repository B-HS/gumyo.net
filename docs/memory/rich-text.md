# 본문의 저장과 표시

사용자나 외부가 쓴 본문을 저장하고 그리는 방법이다. 본문은 세 종류다. 어느 것도 HTML 문자열을 그대로 화면에 넣지 않는다.

| 본문 | 쓰는 사이트 | 저장하는 모양 | 그리는 코드 |
| --- | --- | --- | --- |
| 편집기로 쓴 글 | iidx-rank, trip | Tiptap JSON | `src/features/rich-text/rich-text-content.tsx` |
| 마크다운 | blog, trender | 원문 | `src/features/markdown/render-markdown.ts` |
| 외부 HTML | trender | 원문 | `src/features/markdown/render-html.ts` |

메일 본문은 규칙이 달라 [mail 문서](./sites/mail.md)에 있다. blog 의 마크다운 문법은 [blog 문서](./sites/blog.md)에 있다.

## Tiptap 본문

- 저장하는 것은 편집기의 JSON 이다. 브라우저가 만든 HTML 을 저장하면 그 HTML 을 믿어야 한다.
- 화면에는 `@tiptap/static-renderer` 로 React 요소를 만든다. trip 은 전에 서버에서 HTML 로 바꾸고 `jsdom` 과 `dompurify` 로 정화했다. 이 결정은 대체됐다. `jsdom` 이 실행 환경과 맞지 않아 글 상세가 500 이 된 적이 있고, HTML 문자열을 만들지 않으면 둘 다 필요 없다.
- 확장과 검사 규칙은 사이트마다 `createRichTextPolicy` 로 한 번 만든다. 편집기, 서버 검사, 표시가 같은 것을 쓴다. 한쪽만 고치면 저장한 글이 보이지 않는다.
- 규칙에는 함수와 확장이 들어 있어 서버 컴포넌트에서 브라우저 컴포넌트로 넘길 수 없다. 편집기를 쓰는 폼이 규칙 파일을 직접 가져온다. 그래서 규칙 파일에 `server-only` 를 넣지 않고, 서버의 검사에서도 부르는 `resolveImageSource` 는 `window` 를 읽지 않는다.
- 새 노드나 서식을 받으려면 규칙의 확장과 함께 `parse-rich-text-document.ts` 의 속성 표, `rich-text-content.tsx` 의 그리는 표에 더한다. 속성이 있는데 속성 표에 없으면 그것이 든 글이 모두 거절된다. 그림이나 영상처럼 글자가 없는 노드는 `RICH_TEXT_MEDIA_NODE_TYPES` 에도 더한다. 빠지면 그것만 든 글을 빈 글로 본다.

| 규칙 | iidx-rank | trip |
| --- | --- | --- |
| 정의 | `src/entities/iidx-rank/board/board-rich-text-policy.ts` | `src/entities/trip/community/community-rich-text-policy.ts` |
| 그림 주소 | 자기 게시판에 올린 `/api/files/board/` 만 | http 와 https. 외부 그림도 된다 |
| 유튜브 | 받지 않는다 | 받는다. `youtube-nocookie.com` 재생기로 연다 |
| 크기와 그림 수 | 200KB, 20개 | 600,000바이트, 그림 수 제한 없음 |
| 뺀 서식 | 없음 | 인라인 코드, 가로줄, 밑줄 |

- 제목은 2단계와 3단계만 저장한다. 링크는 http 와 https 만 받고 새 창으로 연다. `rel` 은 저장된 값을 쓰지 않고 정해 둔 값을 붙인다.
- 외부 그림을 받는 것은 trip 의 결정이다. 그림 서버가 본 사람의 주소를 알 수 있는 것을 감수한다.

### 서버의 검사

`src/shared/lib/rich-text/parse-rich-text-document.ts` 가 아래 순서로 본다.

1. 중첩 깊이(100)와 바이트 크기. 큰 입력을 해석하기 전에 막는다.
2. ProseMirror 스키마의 구조. 모르는 노드와 서식이 있으면 거절한다.
3. 노드마다의 속성. 그림과 링크의 주소가 틀리면 거절하고, 코드 언어나 크기 같은 표시용 값은 안전한 값으로 바꾼다.
4. 그림 수와 빈 글.

저장할 때 거절하는 것과 별도로 표시할 때도 그림, 유튜브, 링크의 주소를 다시 확인한다. 맞지 않는 것만 빼고 나머지는 그린다. 편집기로 옛 글을 열 때는 `omitDisallowedRichText` 가 지금 받지 않는 그림과 링크를 뺀다.

유튜브는 `watch?v=` 같은 원래 주소로 저장한다. `get-youtube-embed-source.ts` 가 재생기 주소로 바꾼 뒤에 허용하는 주소인지 본다. 바꾸기 전에 보면 영상이 모두 빠진다.

### 편집기의 함정

- **`toPlainDocument`**: 편집기의 값은 서버로 보내기 전에 일반 객체로 복사한다. ProseMirror 의 속성 객체에는 프로토타입이 없어 Server Action 이 제대로 보내지 못한다. 시험에서 일반 객체만 쓰면 드러나지 않는다.
- **팝업 안의 폼**: 제출 이벤트가 React 트리를 따라 바깥 글쓰기 폼까지 올라간다. `stopPropagation` 을 부른다.
- **링크의 허용 주소**: Tiptap 의 `protocols` 는 허용할 것을 더하기만 한다. 막는 일은 `isAllowedUri` 로 한다.
- **`StarterKit`**: 링크와 밑줄이 이미 들어 있다. 링크 확장을 따로 등록하지 않고 `StarterKit.configure({ link })` 로 설정한다.
- **서버 렌더**: `immediatelyRender: false` 를 둔다. 없으면 hydration 이 어긋난다.
- **처음 값**: `content` 와 `policy` 는 처음에 한 번만 읽는다. 다른 글을 열려면 `key` 로 다시 만든다.
- **붙여넣은 HTML**: 허용하지 않는 그림을 먼저 뺀다. 글자가 함께 있으면 클립보드의 그림 파일을 따로 올리지 않는다.
- **버전**: `@tiptap/*` 패키지는 모두 같은 버전으로 둔다.

## 마크다운과 외부 HTML

- 외부 HTML 은 원문 그대로 저장하고 그릴 때 정화한다. 저장할 때 정화하면 규칙을 고쳐도 옛 글이 그대로다.
- 외부 HTML 을 바꾸는 곳은 `render-html.ts` 하나다. 마크다운과 같은 허용 목록(`src/features/markdown/markdown-sanitize-schema.constant.ts`)을 쓴다.
- 허용 목록은 주소와 그림을 고친 뒤에 적용한다. 순서를 바꾸면 고치면서 넣은 값이 검사를 거치지 않는다. 새 단계를 정화 뒤에 넣을 때는 외부 값을 그대로 속성에 넣지 않는다.
- 마크다운에 섞인 HTML 태그는 그리지 않는다.
- 태그와 컴포넌트를 잇는 표는 같은 설정이면 같은 객체를 쓴다(`markdown-components.tsx`). 그릴 때마다 새로 만들면 편집기의 미리보기에서 글자를 칠 때마다 그림과 복사 버튼이 다시 만들어진다.
- 본문 그림의 `sizes` 는 blog 글 상세의 칸 폭으로 계산한다. 1024px 이상은 화면에서 344px, 640px 이상은 48px, 그 아래는 32px 을 뺀다. 상세의 왼쪽 칸이나 안쪽 여백을 바꾸면 `markdown-image-sizes.ts` 도 고친다.
- 그림은 hydration 전에 이미 불러왔거나 실패했을 수 있다. 이때는 `onLoad` 와 `onError` 가 오지 않으므로 `markdown-image.client.tsx` 가 `complete` 와 `naturalWidth` 를 한 번 확인한다.
- `render-markdown.ts` 는 blog 편집기의 미리보기처럼 브라우저에서도 돈다. 이 파일과 `rehype-body-steps.ts` 처럼 함께 쓰는 단계에 `rehype-parse` 나 `server-only` 를 넣지 않는다. 외부 HTML 을 읽는 코드는 `render-html.ts` 에만 둔다.
- 외부 HTML 의 링크는 `/` 로 시작해도 `next/link` 로 그리지 않는다. 원문 사이트의 경로라 이 앱에 없는 주소를 미리 부른다. 그림의 대체 글에 적는 크기 문법도 마크다운에서만 읽는다.
- trender 의 저장된 본문은 HTML 과 마크다운이 섞여 있다. 고르는 방법은 [trender 문서](./sites/trender.md)의 함정에 있다.
- calendar, trip, rirekisyo 의 AI 답변은 목록만 `src/features/ai-chat/ai-chat-markdown.tsx` 가 그리고 나머지는 Sharpening 의 `Markdown` 이 그린다. `Markdown` 은 중첩 목록을 풀고 번호를 늘 1 부터 매긴다.
- calendar, trip, rirekisyo 의 AI 답변에서는 그림 구문을 뺀다(`src/features/ai-chat/ai-chat-message.tsx`). 일정 내용이 그림 주소에 실려 밖으로 나갈 수 있다. 마크다운 출력을 합칠 때 빠뜨리지 않는다.

## 넘치는 본문

긴 코드, 넓은 표, 큰 그림, 긴 주소는 페이지를 가로로 민다. 스크롤바를 숨긴 화면에서는 눈에 띄지 않으므로 문서 폭과 화면 폭을 견준다.

- 모양은 공통 `Prose`(`src/shared/ui/prose.tsx`)와 `src/shared/styles/prose.css` 가 맡는다. 긴 단어는 줄을 바꾸고 코드와 표는 자기 안에서 가로로 스크롤한다.
- `prose.css` 의 규칙은 `@layer components` 안에 둔다. 밖에 두면 본문 조각이 가진 Tailwind 클래스를 덮는다. `CodeBlock`, 본문 그림, 표를 감싼 칸처럼 테두리를 스스로 그리는 조각은 규칙에서 뺀다. 빼지 않으면 테두리가 두 겹이 된다.
- 본문 제목의 크기는 태그가 아니라 `data-level` 로 정한다. 사이트마다 제목의 태그가 다르다. 제목을 그리는 새 조각에도 이 속성을 붙인다.
- flex 안의 본문에는 `min-w-0` 이 필요하다. `PROSE_CLASS_NAME` 에 들어 있다. 바깥에 감싼 칸이 더 있으면 그 칸에도 준다.
- 크기를 모르는 그림은 불러오기 전에 자리를 잡아 둔다.
