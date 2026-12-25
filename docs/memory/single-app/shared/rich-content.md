# 본문 렌더링과 편집기 공통화

기준일: 2026-12-25. 마크다운, 외부 HTML, Tiptap 본문을 그리는 코드와 편집기, 그 안에서 쓰는 작은 함수를 합치는 방법이다. 파일 이름과 자리는 [구조 문서](../structure.md) 의 이름표를 따른다. 원본 경로는 모두 지금 레포에 있는 파일이다.

코드로 확인한 내용이다. 화면을 띄워 비교하지 않았고 저장된 글과 기사도 보지 않았다. 데이터로 확인할 것은 체크박스에 따로 적었다.

## 만드는 순서

| 단계 | 만드는 것 |
| --- | --- |
| 4단계 | `truncate-text.ts`, `decode-html-entities.ts`, `is-mac-platform.ts` |
| 5단계 | `prose.css`, `prose.tsx`, `bar-icon-button.tsx`, `plain-text.tsx` |
| 8단계 | `src/features/markdown/`, `ai-chat-message.tsx` |
| 9단계 | `src/shared/lib/rich-text/`, `src/features/rich-text/` |
| 11단계 | `render-html.ts` |

- 단계 번호는 구조 문서의 구현 순서다.
- 9단계 안에서는 문서 규칙, 본문 출력, 편집기 순서로 만든다.
- Sharpening 을 바로 쓰지 못한 이유는 구조 문서의 대조표에 적는다. 이 문서에서 나온 것은 도구 모음 컴포넌트가 없는 것, `Tooltip` 안에서 `Toggle` 의 눌린 모양이 사라지는 것, `CodeBlock` 의 복사 문구가 한국어로 고정된 것, `MediaImage` 가 불러오기 전에 투명한 것, `Markdown` 이 중첩 목록과 각주를 지원하지 않는 것이다.
- 외부 HTML 을 받는 곳은 trender 뿐이라 `render-html.ts` 는 trender 를 옮길 때 만든다. 두 입구가 함께 쓰는 단계는 8단계에서 미리 파일로 나눈다.

## 마크다운과 외부 HTML 본문

새 파일:

- `src/features/markdown/render-markdown.ts`
- `src/features/markdown/render-html.ts`
- `src/features/markdown/rehype-body-steps.ts`: 두 입구가 함께 쓰는 정화 뒤의 단계 묶음
- `src/features/markdown/markdown-sanitize-schema.constant.ts`: 정화 목록
- `src/features/markdown/markdown-image-sizes.ts`: 본문 그림의 `sizes` 계산과 기본 높이
- `src/features/markdown/rehype-*.ts`, `src/features/markdown/markdown-*.tsx`, `src/features/markdown/toc.type.ts`
- `src/features/trender/content-view/content-view.tsx`: trender 의 형식 판별과 빈 본문 문구

원본:

- `apps/blog/features/markdown/render-markdown.ts`
- `apps/blog/features/markdown/markdown-components.tsx`
- `apps/blog/features/markdown/markdown-code-block.tsx`
- `apps/blog/features/markdown/markdown-heading.tsx`
- `apps/blog/features/markdown/markdown-image-element.tsx`
- `apps/blog/features/markdown/markdown-image.client.tsx`
- `apps/blog/features/markdown/markdown-link.tsx`
- `apps/blog/features/markdown/markdown-list-item.tsx`
- `apps/blog/features/markdown/markdown-task-checkbox.tsx`
- `apps/blog/features/markdown/markdown-sanitize-schema.constant.ts`
- `apps/blog/features/markdown/rehype-collect-toc.ts`
- `apps/blog/features/markdown/rehype-demote-headings.ts`
- `apps/blog/features/markdown/rehype-process-images.ts`
- `apps/blog/features/markdown/rehype-resolve-hash-links.ts`
- `apps/blog/features/markdown/rehype-unwrap-images.ts`
- `apps/blog/features/markdown/rehype-wrap-tables.ts`
- `apps/blog/entities/toc.type.ts`
- `apps/blog/lib/image/create-body-image-sizes.ts`
- `apps/blog/lib/image/image-sizes.constant.ts`: `BODY_IMAGE_*` 만 옮긴다
- `apps/blog/lib/image/is-optimizable-image-src.ts`
- `apps/blog/lib/image/remote-image-hosts.ts`
- `apps/blog/lib/layout/touch-target.constant.ts`
- `apps/trender/lib/render/content.ts`
- `apps/trender/features/common/content-view.tsx`
- `apps/trender/app/article/[id]/page.tsx`
- `apps/trender/app/report/[id]/page.tsx`

모양:

```ts
type BodyImageMeta = { url: string; width: number; height: number }
renderMarkdown(markdown: string, options?: { imageMeta?: readonly BodyImageMeta[] }): { content: ReactNode; toc: TocItem[] }
renderHtml(html: string): { content: ReactNode; toc: TocItem[] }
ContentView: FC<{ content: string | null; isMarkdown?: boolean }>
```

합치는 방법:

- 결과는 React 노드로 통일한다. trender 가 HTML 문자열을 만들어 넣던 방식은 없앤다.
- 지금 blog 의 순서를 지킨다. 제목 id, 외부 링크, 그림 처리, 정화, 본문 안 링크, 제목 내리기, 제목 링크, 목차, 표 감싸기, 그림 꺼내기다. 정화까지는 입구마다 두고 그 뒤는 `rehype-body-steps.ts` 에 둔다.
- `renderHtml` 은 `rehype-parse` 로 읽는다. 그림 처리 대신 원래 있던 제목 링크를 지운다. `server-only` 를 가져온다.
- `renderMarkdown` 은 blog 편집기의 미리보기처럼 브라우저에서도 실행된다. 이 파일과 공통 단계 파일은 `rehype-parse` 를 가져오지 않는다.
- `PostImageMeta` 대신 같은 모양의 `BodyImageMeta` 를 이 폴더에 둔다. blog 의 데이터 타입을 가져오지 않게 하려는 것이다.
- 제목 단계를 찾는 정규식이 `rehype-collect-toc.ts` 와 `rehype-demote-headings.ts` 에 똑같이 있다. 한 곳으로 모은다.
- 정화 목록은 두 입구가 하나를 쓴다. `img` 의 `style`, `picture`, `source`, `span` 의 `hljs` 는 허용하지 않는다. `img` 의 `className` 은 `w-fit`, `mx-auto`, `border-0` 만 허용한다.
- 본문 그림의 크기 계산은 blog 의 여백 값이지만 이 폴더에 둔다. 공통 마크다운 코드가 쓰는데, 공통 코드는 사이트 폴더를 가져올 수 없다.
- `MarkdownImageElement` 는 `src/shared/lib/image/get-image-source.ts` 를 쓴다. 최적화할 주소의 판정과 허용 호스트도 구조 문서의 공통 파일을 쓴다. trender 의 그림 때문에 허용 호스트를 늘리지 않는다.
- 코드 강조는 Sharpening 의 `CodeBlock` 이 맡는다. trender 의 `rehype-highlight`, `highlight.js`, `rehype-stringify` 와 쓰는 곳이 없는 `rehype-raw` 는 지운다.
- 문구(`각주`, `섹션 링크`, `완료`, `이미지를 불러올 수 없습니다`)는 한국어 상수로 둔다. 쓰는 두 사이트가 한국어뿐이다. 다른 언어의 사이트가 쓰게 되면 옵션으로 뺀다.
- Sharpening 의 `Markdown` 으로 대신하지 않는다. 중첩 목록이 한 단계로 펴지고 각주, HTML 입력, 제목 내리기, `srcSet` 이 없다.

사이트마다 다른 것:

- 그림 크기 목록(`imageMeta`)은 blog 의 글 상세와 초안 미리보기만 넘긴다. 편집기의 미리보기는 넘기지 않는다.
- 그림 alt 의 `{width:300}`, `class:'w-fit'` 문법은 `renderMarkdown` 에서만 해석한다. `rehype-process-images.ts` 를 `renderHtml` 에 넣지 않는다.
- 크기를 모르는 그림의 높이 제한(300px)은 `MarkdownImage` 의 `maxHeight` 속성으로 받는다. `renderMarkdown` 만 값을 넘긴다.
- 리포트는 항상 마크다운이므로 `isMarkdown` 을 켠다. 기사는 앞 400자를 보고 HTML 인지 가린다. hub 의 기사 테이블에는 본문 형식 칸을 두지 않으므로 이 판정을 화면에 남긴다.
- `linkifyCitations` 는 trender 에 남긴다. 결과를 `renderMarkdown` 에 넘긴다.
- `LOG_THUMBNAIL_IMAGE_SIZES` 와 `AVATAR_IMAGE_SIZE` 는 blog 에 남긴다.

합칠 때 잃기 쉬운 동작:

- [ ] 기사 그림에 적힌 `width` 와 `height` 가 그대로 남는다
- [ ] 크기가 없는 기사 그림의 높이를 300px 로 자르지 않는다
- [ ] 기사 그림의 alt 에 중괄호가 있어도 글자가 빠지지 않는다
- [ ] 기사 안의 `section` 이 각주 모양으로 바뀌지 않는다. 각주 모양은 `dataFootnotes` 가 있을 때만 준다
- [ ] 제목 안에 원래 있던 글자 없는 `#` 링크를 지워 제목 링크가 둘이 되지 않는다. class 이름은 정화에서 사라지므로 정화하기 전에 지운다
- [ ] 외부 HTML 안의 `/` 로 시작하는 링크를 `next/link` 로 그리지 않는다. 원문 사이트의 경로라서 미리 불러오면 없는 주소를 요청한다
- [ ] 리포트의 `[#1]` 인용이 `/article/<번호>` 로 이동한다
- [ ] 리포트와 기사 모두 본문이 없으면 `본문이 없습니다.` 가 나온다
- [ ] blog 의 첫 그림은 `eager`, 나머지는 `lazy` 다
- [ ] blog 의 그림에 `srcSet` 과 `sizes` 가 있고, 불러오기 전에도 투명하지 않다
- [ ] blog 의 각주, 되돌아가기 링크, 체크리스트, 표 정렬, 코드 블록의 파일 이름이 나온다
- [ ] 같은 제목이 두 번 있어도 목차 링크가 맞는 곳으로 간다
- [ ] 로컬에서 운영 모드로 빌드해도 개발용 그림 주소(`IMAGE_DEV_ORIGIN`)가 허용된다. `VERCEL` 조건은 `NODE_ENV` 로 바꾸지 말고 지운다. 운영 서버에는 이 환경변수를 넣지 않는다
- [ ] 브라우저 묶음에 `rehype-parse` 가 들어 있지 않다

사용자에게 보일 화면 변화:

- trender 의 문단 안 줄바꿈이 화면에 나타난다. blog 처럼 `remark-breaks` 를 쓰기 때문이다. 저장된 리포트와 기사 몇 개로 먼저 확인한다.
- trender 의 본문 제목이 한 단계 내려간다. 화면 제목이 이미 `h1` 이다.
- trender 의 외부 링크가 새 탭으로 열린다.
- trender 의 긴 코드는 줄이 바뀌지 않고 가로로 스크롤된다. 언어별 강조도 단순해진다.

## 본문 글 스타일

새 파일:

- `src/shared/styles/prose.css`
- `src/shared/ui/prose.tsx`
- `src/shared/constants/prose-class-name.ts`

원본:

- `apps/blog/widgets/post-prose/post-prose.tsx`
- `apps/iidx-rank/src/features/rich-text-content/rich-text-typography.ts`
- `apps/trender/app/globals.css` 의 `.prose`
- `apps/trip/app/globals.css` 의 `.rich-text`
- `apps/trip/shared/constant/rich-text.ts` 의 `RICH_TEXT_CLASS`

모양:

```ts
export const PROSE_CLASS_NAME = 'sp-prose prose-body min-w-0'
Prose: FC<ComponentProps<'div'>>
```

합치는 방법:

- Sharpening 의 `sp-prose` 를 바탕으로 한다. 이 클래스는 글자 크기, 문단 간격, 제목 굵기, 인라인 코드만 정한다. 목록, 인용, 링크, 코드, 그림, 표, `iframe` 규칙을 `prose-body` 로 더한다.
- 색은 Sharpening 토큰만 쓴다. `pre` 는 `sp-code-block` 과 같은 모양으로 한다.
- 규칙은 모두 `@layer components` 안에 둔다. 레이어 밖에 두면 blog 의 마크다운 요소가 가진 Tailwind 클래스를 덮는다.
- 제목 크기는 태그가 아니라 `data-level` 로 정한다. 사이트마다 제목 태그가 달라도 같은 크기가 된다. 값은 `markdown-heading.tsx` 의 단계별 클래스에서 옮긴다.
- `data-level` 은 마크다운 제목에만 붙어 있다. Tiptap 의 본문 출력과 편집기에서도 붙인다.
- 편집기의 본문은 React 컴포넌트가 아니므로 `PROSE_CLASS_NAME` 을 직접 쓴다.
- trip 은 `@sharpening/css/components` 를 새로 가져온다. reset 은 계속 쓰지 않는다.
- `@tailwindcss/typography` 와 trender 의 전역 `.prose` 는 지운다. 이름이 같아 한 앱에서 부딪힌다.

사이트마다 다른 것:

- 바깥 여백과 배경은 `className` 으로 받는다. trip 의 글 상세는 `bg-card p-3` 을 넘긴다.

합칠 때 잃기 쉬운 동작:

- [ ] 목차로 이동했을 때 제목이 머리글에 가리지 않는다. 제목에 `scroll-margin-top` 을 준다
- [ ] 띄어쓰기 없는 긴 글자와 긴 링크가 390px 화면에서 줄이 바뀐다
- [ ] 넓은 표는 표만 가로로 스크롤되고 페이지는 넘치지 않는다
- [ ] 그림이 본문 폭을 넘지 않고 비율을 유지한다
- [ ] trip 의 유튜브 영상이 16:9 이고 폭이 640px 을 넘지 않는다
- [ ] 목록의 점과 번호가 보인다. 색은 흐린 글자색이다
- [ ] `pre`, `img`, `table` 규칙이 `[data-slot='code-block']`, `[data-slot='markdown-image']`, `.table-wrapper` 안에는 걸리지 않는다. 걸리면 테두리와 배경이 두 겹이 된다
- [ ] blog 글의 제목, 목록, 인용 간격이 옮기기 전과 같다
- [ ] 두 테마 모두에서 인용과 코드의 글자가 읽힌다

사용자에게 보일 화면 변화:

- iidx-rank 의 큰 제목과 작은 제목이 한 단계씩 작아진다. trip 의 제목 크기는 그대로다.
- trip 의 문단 간격이 12px 에서 16px 로 넓어진다.

## 편집기와 막대의 아이콘 버튼

새 파일:

- `src/shared/ui/bar-icon-button.tsx`
- `src/shared/hooks/use-is-mac-platform.ts`
- `src/shared/lib/is-mac-platform.ts`

원본:

- `apps/blog/features/editor/editor-toolbar-button.client.tsx`
- `apps/blog/features/editor/use-is-mac-platform.ts`
- `apps/blog/features/editor/is-mac-platform.ts`
- `apps/iidx-rank/src/features/rich-text-editor/rich-text-toolbar-button.tsx`
- `apps/storage/shared/ui/bar-icon-button.tsx`
- `apps/trip/features/editor/rich-editor-toolbar.tsx` 의 버튼과 툴팁 조합

모양:

```ts
type BarIconButtonProps = Omit<ComponentProps<typeof Button>, 'variant' | 'size' | 'aria-label'> & { label: string; hint?: string; isActive?: boolean; shortcut?: ComponentProps<typeof ShortcutKbd> }
BarIconButton: FC<BarIconButtonProps>
```

합치는 방법:

- Sharpening 의 `Button`(`ghost`, `bar-icon`)과 `Tooltip` 으로 그린다. 켜진 상태는 `aria-pressed` 로 알리고 모양은 blog 의 버튼을 따른다.
- `Toggle` 은 쓰지 않는다. `Tooltip` 이 넘긴 `data-state` 가 `Toggle` 의 값을 덮어 눌린 색이 나오지 않는다. 렌더링해서 확인했다.
- 나머지 속성과 `ref` 를 안쪽 `Button` 에 모두 넘긴다. 그래야 `PopoverTrigger`, `SheetClose`, `Toolbar.Button` 의 `asChild` 로 감쌀 수 있다.
- 편집기 도구 모음에서는 radix-ui 의 `Toolbar.Button` 으로 감싼다. Sharpening 에는 화살표 키로 이동하는 도구 모음이 없다.
- 단축키는 `src/shared/ui/shortcut-kbd.tsx` 로 그린다.
- `is-mac-platform.ts` 는 blog 의 `use-keyboard-handler.ts` 도 쓰므로 `lib` 에 따로 둔다.

사이트마다 다른 것:

- 막힌 이유(`hint`)와 단축키는 선택 속성이다.
- 칸 사이의 선은 버튼이 정하지 않는다. storage 는 `border-s border-border` 를 부르는 곳에서 준다.
- storage 의 `icon` 은 `children`, `isDisabled` 는 `disabled` 로 바꾼다.

합칠 때 잃기 쉬운 동작:

- [ ] blog 편집기에서 버튼을 눌러도 본문 선택이 풀리지 않는다. blog 가 `onMouseDown` 에 `preventDefault` 를 넘긴다. 공통 버튼에는 넣지 않는다
- [ ] 여러 줄로 접히는 도구 모음에서 버튼 높이가 아이콘만큼 줄어들지 않는다. `bar-icon` 은 부모 높이를 따르므로 `h-9` 를 준다
- [ ] 터치 기기에서 누르는 영역이 44px 이다. `bar-icon` 에는 터치 영역이 없으므로 `src/shared/constants/touch-target.ts` 를 더한다
- [ ] 이유가 있는 막힘은 `aria-disabled` 로 막고 툴팁에 이유를 보인다. `disabled` 를 주면 툴팁과 포커스가 사라진다
- [ ] `aria-disabled` 인 버튼은 눌러도 동작하지 않는다
- [ ] 그 밖의 막힘은 `Toolbar.Button` 에 `disabled` 를 준다. 화살표 키로 이동할 때 막힌 버튼을 건너뛴다
- [ ] 켜지고 꺼지는 버튼만 `aria-pressed` 를 가진다
- [ ] Mac 과 다른 기기에서 단축키 표기가 맞다
- [ ] 쓰는 사이트 모두에 `TooltipProvider` 가 있다

대화상자와 시트의 닫기 버튼은 툴팁이 없는 `src/shared/ui/close-bar-button.tsx` 를 쓴다. 툴팁이 있으면 열리자마자 툴팁이 뜨고 Escape 를 두 번 눌러야 닫힌다.

## Tiptap 문서 규칙

새 파일:

- `src/shared/lib/rich-text/rich-text.constant.ts`: 제목 단계, 링크 규칙, 유튜브 크기와 허용 주소, 대체 텍스트 길이
- `src/shared/lib/rich-text/rich-text-document.ts`: 문서 타입, 빈 문서, 평문과 그림 추출
- `src/shared/lib/rich-text/rich-text-policy.ts`: 정책 타입과 만드는 함수
- `src/shared/lib/rich-text/parse-rich-text-document.ts`: 검증
- `src/entities/iidx-rank/board/board-rich-text-policy.ts`
- `src/entities/trip/community/community-rich-text-policy.ts`

원본:

- `apps/iidx-rank/src/entities/board/rich-text.ts`
- `apps/iidx-rank/src/entities/board/rich-text.extensions.ts`
- `apps/iidx-rank/src/entities/board/rich-text-summary.ts`
- `apps/iidx-rank/src/entities/board/board.dto.ts` 의 `RICH_TEXT_*`
- `apps/iidx-rank/src/features/rich-text-editor/rich-text-document.ts`
- `apps/trip/shared/constant/rich-text.ts`
- `apps/trip/shared/lib/rich-text-document.ts`
- `apps/trip/shared/lib/rich-text-extensions.ts`

모양:

```ts
type RichTextPolicy = { extensions: Extensions; schema: Schema; headingTags: Record<2 | 3, 'h2' | 'h3' | 'h4'>; resolveImageSource: (src: string) => string | null; maxBytes: number; maxImages?: number }
createRichTextPolicy(options: Omit<RichTextPolicy, 'schema'>): RichTextPolicy
parseRichTextDocument(input: unknown, policy: RichTextPolicy): { ok: true; document: RichTextDocument } | { ok: false; reason: RichTextFailureReason }
getRichTextPlainText(document: RichTextDocument): string
getRichTextImageSources(document: unknown): string[]
isRichTextEmpty(document: unknown): boolean
toPlainDocument(document: RichTextDocument): RichTextDocument
omitDisallowedRichText(document: RichTextDocument, policy: RichTextPolicy): RichTextDocument
getRichTextHeadingTag(headingTags: RichTextPolicy['headingTags'], level: unknown): 'h2' | 'h3' | 'h4'
export const EMPTY_RICH_TEXT_DOCUMENT: RichTextDocument
```

- `omitDisallowedRichText` 는 지금 허용하지 않는 그림, 영상, 링크를 뺀 문서를 준다. 예전에 저장한 글을 편집기로 불러올 때 쓴다. 링크의 글자는 남는다.
- `getRichTextHeadingTag` 는 저장된 제목 단계를 사이트의 태그로 바꾼다. 모르는 단계는 첫 단계로 본다.
- 정책 파일은 StarterKit 의 `link` 에 `RICH_TEXT_LINK_OPTIONS`, Youtube 에 `RICH_TEXT_YOUTUBE_OPTIONS` 를 넘긴다.

합치는 방법:

- 검증은 iidx-rank 의 것을 바탕으로 한다. 깊이, 크기, 스키마, 속성, 그림 수, 빈 문서를 차례로 본다.
- 유튜브 노드의 속성(`src`, `start`, `width`, `height`)을 속성 표에 더한다. 빠지면 유튜브가 든 글이 모두 거절된다.
- 그림과 유튜브를 묶은 `RICH_TEXT_MEDIA_NODE_TYPES` 하나를 두고 검증과 `isRichTextEmpty` 가 함께 쓴다.
- 스키마는 `createRichTextPolicy` 가 한 번만 만든다. 검증할 때마다 다시 만들지 않는다.
- 평문은 블록을 줄바꿈으로 잇는다. trip 의 요약은 `truncateText` 가 줄바꿈을 한 칸으로 줄인다.
- 링크의 `rel` 은 `noopener noreferrer nofollow` 로 통일한다. 편집 중에 링크를 눌러도 열리지 않게 `openOnClick` 은 끈다.
- 정책에는 함수와 확장이 들어 있어 서버 컴포넌트에서 클라이언트 컴포넌트로 넘길 수 없다. 편집기를 쓰는 폼이 정책 파일을 직접 가져온다. 정책 파일은 `server-only` 를 쓰지 않는다.
- `resolveImageSource` 는 저장할 주소를 돌려주고 허용하지 않으면 `null` 이다. 서버 검증에서도 쓰므로 `window` 를 읽지 않는다.

사이트마다 다른 것:

| 항목 | iidx-rank | trip |
| --- | --- | --- |
| 확장 | StarterKit 전체, 그림 | 인라인 코드, 가로줄, 밑줄을 뺀 StarterKit, 그림, 유튜브 |
| 그림 주소 | `/api/files/board/` 의 파일 | http(s) 주소 |
| 크기 | 204,800바이트 | 600,000바이트 |
| 그림 수 | 20장 | 제한 없음 |
| 본문 제목 | `h3`, `h4` | `h2`, `h3` |

- trip 의 지금 제한은 JSON 200,000자다. 한글 한 글자가 3바이트라 600,000바이트로 두면 이미 저장된 글을 계속 고칠 수 있다.
- trip 의 오류 문구 키 `validation.richTextInvalid` 와 `validation.bodyRequired` 는 `community.validate.ts` 에 남긴다. `EMPTY` 는 뒤의 것, 나머지는 앞의 것이다.
- 실패 이유를 iidx-rank 의 오류 코드로 바꾸는 일도 사이트에 남긴다.

합칠 때 잃기 쉬운 동작:

- [ ] 유튜브만 든 trip 글이 저장된다
- [ ] 그림만 든 글이 두 사이트에서 저장된다
- [ ] 빈칸만 있는 글은 저장되지 않고 본문을 넣으라는 문구가 나온다
- [ ] trip 은 글을 보여 줄 때 글 전체를 거절하지 않는다. 허용하지 않는 그림이나 링크는 본문 출력이 그 부분만 뺀다
- [ ] iidx-rank 는 지금처럼 보여 줄 때도 검증하고, 실패하면 `contentUnavailable` 문구를 보인다
- [ ] 저장된 trip 글 전체를 새 검증에 넣어 거절되는 글이 있는지 센다. 있어도 저장된 값은 고치지 않는다. 보여 줄 때와 편집기로 불러올 때 허용하지 않는 부분만 빼고, 글쓴이가 고쳐 저장하면 빠진 채 저장한다
- [ ] 서버 액션으로 보내는 문서가 `toPlainDocument` 를 거친다. ProseMirror 의 속성 객체에는 프로토타입이 없어 그대로 보내면 속성이 깨진다
- [ ] trip 의 요약이 300자를 넘지 않는다. DB 칸의 길이와 같다
- [x] 코드 블록의 언어, 번호 목록의 시작 번호, 그림 크기가 저장 뒤에도 남는다
- [ ] 두 사이트의 기존 테스트가 새 모양으로 통과한다: `rich-text.test.ts` 14개, `rich-text-document.test.ts` 7개와 16개, `rich-text-summary.test.ts` 6개

## Tiptap 본문 출력

새 파일: `src/features/rich-text/rich-text-content.tsx`

원본:

- `apps/iidx-rank/src/features/rich-text-content/rich-text-content.tsx`
- `apps/iidx-rank/src/features/rich-text-content/rich-text-heading.ts`
- `apps/trip/features/editor/rich-text-content.tsx`
- `apps/trip/shared/lib/rich-text-html.ts`
- `apps/trip/shared/lib/rich-text-sanitize.ts`
- `apps/trip/widgets/community/post-detail-widget.tsx`
- `apps/trip/app/[locale]/(shell)/boards/[key]/[postId]/page.tsx`
- `apps/iidx-rank/src/app/[locale]/(shell)/board/[postId]/page.tsx`

모양:

```ts
RichTextContent: FC<{ content: RichTextDocument; policy: RichTextPolicy; className?: string }>
```

합치는 방법:

- 저장된 JSON 을 React 요소로 그린다. HTML 문자열을 만들지 않는다.
- trip 이 정화 단계에서 하던 일을 노드와 마크의 매핑으로 옮긴다. 제목, 그림, 유튜브, 링크, 코드 블록이 대상이다. 매핑하지 않은 노드는 확장의 기본 속성이 그대로 나온다.
- 유튜브 노드의 `src` 는 `watch?v=` 같은 원래 주소다. `getEmbedUrlFromYoutubeUrl` 에 `nocookie`, `controls`, `modestBranding`, `startAt` 을 넘겨 바꾼 뒤 허용 주소로 시작하는지 본다. 바꾸기 전에 검사하면 영상이 모두 사라진다.
- trip 의 `PostDetailWidget` 은 클라이언트 컴포넌트다. HTML 문자열 대신 본문을 `children` 으로 받는다. 서버의 `page.tsx` 가 `RichTextContent` 를 넘긴다. iidx-rank 의 `BoardPost` 가 이미 이 방식이다.
- 다 바꾼 뒤 `dompurify`, `jsdom`, `@types/jsdom`, `@tiptap/html` 을 지운다. `jsdom` 의 버전 고정도 필요 없어진다.
- 서버에서 정화하기로 한 결정(`apps/trip/docs/acknowledge/0027-tiptap-editor-with-youtube.md`)을 바꾸는 일이다. 바꾼 이유를 `docs/acknowledge` 에 적는다.

사이트마다 다른 것:

- 본문 제목의 태그는 `policy.headingTags` 로 받는다. iidx-rank 는 글 제목이 `h2`, trip 은 `h1` 이다. 공통 글 머리글을 만들면서 제목 태그가 같아지면 이 항목을 지운다.

합칠 때 잃기 쉬운 동작:

- [ ] 유튜브가 `youtube-nocookie.com` 의 영상으로 나온다. 크기는 640×360 이고 전체 화면이 된다
- [ ] 유튜브 `iframe` 에 `title` 이 있다. 세 언어에서 같은 `YouTube` 로 둔다
- [ ] 유튜브를 그릴 때 React 경고가 없다. `iframe` 의 속성은 필요한 것만 적는다
- [ ] 허용한 유튜브 주소가 아니면 `iframe` 을 그리지 않는다
- [ ] 그림은 `policy.resolveImageSource` 를 거치고 `null` 이면 그리지 않는다
- [ ] 그림에 `loading='lazy'` 와 alt 가 있다
- [ ] http(s) 링크에만 `href`, `target`, `rel` 이 있다. 나머지는 속성 없는 `a` 나 글자로 그린다. 빈 `href` 를 남기지 않는다
- [ ] 대문자로 쓴 `HTTPS://` 주소도 허용한다
- [ ] 코드 블록과 링크에 문서에서 온 class 를 남기지 않는다
- [ ] 제목에 `data-level` 이 있다
- [ ] 허용하지 않은 제목 단계는 첫 단계의 태그로 그린다
- [ ] iidx-rank 의 `rich-text-heading.test.ts` 3개가 정책의 `headingTags` 로 통과한다
- [ ] trip 의 `rich-text-html.test.ts` 8개와 `rich-text-sanitize.test.ts` 11개의 입력을 이 컴포넌트의 출력으로 다시 검사한다. `rel` 의 기대값에는 `nofollow` 를 더한다

## Tiptap 편집기

새 파일:

- `src/features/rich-text/rich-text-editor.tsx`
- `src/features/rich-text/rich-text-toolbar.tsx`
- `src/features/rich-text/rich-text-url-popover.tsx`
- `src/features/rich-text/rich-text-image-alt-popover.tsx`
- `src/features/rich-text/rich-text-heading-view.ts`
- `src/features/rich-text/pasted-html.ts`
- `src/features/rich-text/create-event-channel.ts`

원본:

- `apps/iidx-rank/src/features/rich-text-editor/rich-text-editor.tsx`
- `apps/iidx-rank/src/features/rich-text-editor/rich-text-toolbar.tsx`
- `apps/iidx-rank/src/features/rich-text-editor/rich-text-link-popover.tsx`
- `apps/iidx-rank/src/features/rich-text-editor/rich-text-image-alt-popover.tsx`
- `apps/iidx-rank/src/features/rich-text-editor/rich-text-image-alt-form.tsx`
- `apps/iidx-rank/src/features/rich-text-editor/rich-text-heading-view.ts`
- `apps/iidx-rank/src/features/rich-text-editor/pasted-html.ts`
- `apps/iidx-rank/src/features/rich-text-editor/create-event-channel.ts`
- `apps/trip/features/editor/rich-editor.tsx`
- `apps/trip/features/editor/rich-editor-toolbar.tsx`
- `apps/trip/features/editor/rich-editor-url-dialog.tsx`
- `apps/trip/features/editor/rich-editor-link-dialog.tsx`
- `apps/trip/features/editor/rich-editor-youtube-dialog.tsx`

모양:

```ts
type RichTextImageUpload = { mimeTypes: readonly string[]; maxBytes: number; isUploading: boolean; upload: (file: File) => Promise<string | null>; onReject: (reason: 'type' | 'size' | 'count') => void }
type RichTextUrlLabels = { trigger: string; description: string; field: string; placeholder: string; invalid: string; apply: string }
type RichTextEditorLabels = { toolbar: string; loading: string; uploading: string; uploadDisabled: string; actions: Record<RichTextAction, string>; link: RichTextUrlLabels; youtube?: RichTextUrlLabels; imageAlt: { trigger: string; field: string; hint: string; apply: string } }
RichTextEditor: FC<{ content: RichTextDocument; label: string; labels: RichTextEditorLabels; policy: RichTextPolicy; imageUpload: RichTextImageUpload | null; isDisabled?: boolean; isInvalid?: boolean; describedBy?: string; onChange: (document: RichTextDocument) => void }>
RichTextUrlPopover: FC<{ labels: RichTextUrlLabels; icon: LucideIcon; initialUrl: string; isActive?: boolean; isDisabled?: boolean; isValidUrl: (url: string) => boolean; onApply: (url: string) => void }>
createRichTextHeadingView(headingTags: RichTextPolicy['headingTags']): Extension
keepAllowedImages(html: string, resolveImageSource: RichTextPolicy['resolveImageSource']): string
```

`RichTextAction` 은 버튼 이름의 union 이다: 굵게, 기울임, 밑줄, 취소선, 큰 제목, 작은 제목, 목록, 번호 목록, 인용, 코드 블록, 링크 해제, 그림, 실행 취소, 다시 실행.

합치는 방법:

- iidx-rank 의 편집기를 바탕으로 한다.
- 밑줄과 유튜브 버튼은 `editor.schema` 에 그 마크나 노드가 있을 때만 보인다. 버튼을 켜는 속성을 따로 만들지 않는다.
- 서식 버튼은 trip 처럼 `can()` 으로 막는다.
- 링크와 유튜브 입력은 `RichTextUrlPopover` 하나를 쓴다. 폼을 쓰지 않으므로 바깥 글 폼이 함께 제출되지 않는다.
- 링크 해제는 별도 버튼으로 둔다. `비워 두고 확인하면 해제` 라는 설명은 지운다.
- 선택한 글자가 없으면 주소를 글자로 넣는다. iidx-rank 의 동작이다.
- 대체 텍스트 입력은 `rich-text-image-alt-popover.tsx` 안의 내보내지 않는 컴포넌트로 둔다. 열 때마다 새로 그려 처음 값을 다시 읽는다.
- 입력칸의 고정된 DOM id 는 `useId` 로 바꾼다. Enter 판정은 `src/shared/lib/keyboard.ts` 를 쓴다.
- 도구 모음이 붙는 위치는 공통 CSS 변수 `--rich-text-toolbar-top` 과 `--rich-text-toolbar-z` 로 받는다. 지금은 iidx-rank 의 `--rail-chrome-height` 와 `--z-rail` 에 묶여 있다. 값은 사이트의 `globals.css` 가 정한다.
- 확장 목록은 `useState` 의 처음 값으로 한 번만 만든다. 배열이 바뀌면 Tiptap 이 설정을 다시 적용한다.
- Sharpening 의 `Editor` 는 마크다운 원문 편집기라 쓸 수 없다.

사이트마다 다른 것:

- 문구는 `labels` 로 받는다. 편집기는 번역 함수를 부르지 않는다. iidx-rank 의 `board.editor*` 와 trip 의 `richEditor.*` 를 화면이 번역해서 넘긴다. 뜻이 같은 문구는 `src/shared/messages/common` 의 `ui` 아래에 둔다.
- trip 에는 불러오는 중, 대체 텍스트, 링크 해제, 형식과 크기 거절 문구가 세 언어로 새로 필요하다.
- iidx-rank 에는 링크 입력의 설명 문구가 세 언어로 새로 필요하다.
- 그림의 형식과 크기는 `imageUpload` 로 받는다. iidx-rank 는 4종 4MB, trip 은 5종 3MB 다. 그림 수는 `policy.maxImages` 를 쓴다.
- trip 은 저장소가 설정되지 않으면 `null` 을 넘긴다.
- trip 의 올리기 함수는 `{ id, url }` 을 돌려준다. `post-form-widget.tsx` 에서 `url` 만 넘긴다.

합칠 때 잃기 쉬운 동작:

- [ ] 저장소가 없거나 올리는 중이면 그림 버튼이 막히고 툴팁에 이유가 나온다
- [ ] 올리는 중에는 두 사이트 모두 본문 아래에 상태 문구가 나온다
- [ ] iidx-rank 는 올리는 중에 글을 제출할 수 없다
- [ ] 다른 iidx-rank 글에서 복사한 그림을 붙여넣으면 남는다. `pasted-html.ts` 가 같은 출처의 전체 주소를 경로로 바꾼 뒤 `resolveImageSource` 에 넘긴다
- [ ] trip 에 외부 http(s) 그림을 붙여넣으면 남는다. 이 주소는 경로로 바꾸지 않는다
- [ ] 글자와 그림을 함께 붙여넣으면 글자가 들어가고 그림 파일을 따로 올리지 않는다
- [ ] 끌어 놓은 그림이 놓은 자리에 들어간다
- [ ] 버튼으로 여러 장을 고르면 차례로 올라가고 마지막 그림이 선택된 채 대체 텍스트 입력이 열린다
- [ ] 올리기에 실패하면 본문이 바뀌지 않고 `onChange` 도 불리지 않는다
- [ ] 올리는 동안 화면을 떠나도 오류가 나지 않는다
- [ ] `onChange` 가 항상 `toPlainDocument` 를 거친 문서를 넘긴다
- [ ] 링크와 유튜브 입력에 설명 문구와 잘못된 주소 문구가 있다
- [ ] 한글을 조합하는 중의 Enter 로 링크나 대체 텍스트가 적용되지 않는다
- [ ] 대문자로 쓴 `HTTPS://` 주소를 받는다
- [ ] 편집기의 제목이 본문 출력과 같은 태그와 `data-level` 을 쓴다. 저장되는 단계는 바뀌지 않는다
- [ ] 편집기가 준비되기 전에 같은 높이의 자리가 있고 불러오는 중이라고 읽힌다
- [ ] 오류가 있으면 본문에 `aria-invalid` 와 `aria-describedby` 가 붙는다
- [ ] 화살표 키로 도구 모음을 이동할 수 있다
- [ ] trip 의 `rich-editor.test.tsx` 12개를 옮긴다. 대화상자를 찾던 부분과 버튼 수는 새 화면에 맞춘다

사용자에게 보일 화면 변화:

- trip 편집기에 그림 붙여넣기, 끌어 놓기, 여러 장 올리기, 대체 텍스트가 생긴다.
- trip 의 링크와 유튜브 입력이 대화상자에서 Popover 로 바뀐다.
- trip 글의 링크에 `nofollow` 가 붙는다.

## 사용자가 쓴 평문

새 파일: `src/shared/ui/plain-text.tsx`

원본:

- `apps/blog/features/comment/comment-item.client.tsx`
- `apps/blog/features/log/log-entry-row.tsx`
- `apps/calendar/features/calendar/calendar-event-detail.tsx`
- `apps/iidx-rank/src/features/profile-header/profile-header.tsx`
- `apps/iidx-rank/src/widgets/board-post/board-comment-item.tsx`
- `apps/trip/features/community/comment-item.tsx`
- `apps/trip/features/community/report-row.tsx`
- `apps/trip/features/profile/profile-header.tsx`

모양:

```ts
PlainText: FC<ComponentProps<'p'>>
```

- 기본 클래스는 `min-w-0 whitespace-pre-wrap wrap-anywhere` 다.
- 글자 크기, 색, 줄 간격은 `className` 으로 받는다. trip 은 `break-keep` 을 함께 넘긴다.
- 댓글과 프로필 머리글을 공통으로 만들 때 그 안에서 쓴다.

합칠 때 잃기 쉬운 동작:

- [ ] 줄바꿈과 이어진 빈칸이 그대로 보인다
- [ ] 띄어쓰기 없는 긴 주소가 390px 화면에서 넘치지 않는다
- [ ] trip 의 한국어 낱말이 줄 끝에서 나뉘지 않는다
- [ ] 값이 없으면 빈 `p` 를 그리지 않는다. 확인은 부르는 곳에 남긴다
- [ ] blog 의 가려진 댓글은 대신 보이는 문구와 흐린 색을 유지한다

## 글자 수로 자르기

새 파일: `src/shared/lib/truncate-text.ts`

원본:

- `apps/iidx-rank/src/entities/board/comment-excerpt.ts`
- `apps/iidx-rank/src/shared/lib/seo.ts` 의 `truncateSeoText`, `normalizeSeoText`
- `apps/trip/shared/lib/rich-text-document.ts` 의 `richTextPlainText`
- `apps/blog/lib/seo/article-metadata.ts` 의 `toArticleDescription`

모양:

```ts
truncateText(text: string, maxLength: number, options?: { ellipsis?: string }): string
```

- 이어진 공백과 줄바꿈을 한 칸으로 줄이고 앞뒤를 다듬은 뒤 코드 포인트 수로 자른다.
- `maxLength` 에는 말줄임표의 길이가 들어간다. 자른 끝의 빈칸은 지운다.
- 검색 설명문은 부르는 쪽이 `…` 를 넘긴다. 검색용 함수를 따로 만들지 않는다.

사이트마다 다른 것:

| 쓰는 곳 | 길이 | 말줄임표 |
| --- | --- | --- |
| iidx-rank 댓글 발췌 | 80 | 없음 |
| iidx-rank 검색 설명 | 160 | 있음 |
| iidx-rank JSON-LD 본문 | 5000 | 있음 |
| trip 글 요약 | 300 | 없음 |
| blog 글 설명 | 200 | 있음 |

합칠 때 잃기 쉬운 동작:

- [x] 이모지 가운데에서 잘리지 않는다
- [x] 길이가 상한과 같으면 자르지 않고 말줄임표도 붙이지 않는다
- [x] 말줄임표를 포함한 길이가 상한을 넘지 않는다
- [x] iidx-rank 의 `comment-excerpt.test.ts` 와 `seo.test.ts` 의 기대값이 그대로 통과한다
- [ ] blog 의 메타데이터, RSS, JSON-LD, `llms.txt`, 마크다운 원문의 설명이 모두 같은 함수를 쓴다. 줄바꿈이 한 칸으로 바뀌는 것은 의도한 변화다

## HTML 문자 참조 풀기

새 파일: `src/shared/lib/decode-html-entities.ts`

원본:

- `apps/trender/lib/utils.ts` 의 `decodeEntities`
- `apps/keyboard-studio/features/keyboard/key-legends.tsx` 의 `decodeEntities`

모양:

```ts
decodeHtmlEntities(text: string): string
```

- `amp`, `lt`, `gt`, `quot`, `apos`, `nbsp` 와 10진수, 16진수 참조를 정규식 하나로 한 번에 바꾼다.
- 태그를 지우고 `br` 을 줄바꿈으로 바꾸는 `toLabelLines` 는 keyboard-studio 에 남긴다. 태그를 먼저 지우고 참조를 푸는 순서를 지킨다.

합칠 때 잃기 쉬운 동작:

- [x] 한 번만 푼다. `&amp;#39;` 는 `&#39;` 가 되고 작은따옴표까지 가지 않는다
- [x] 글자가 될 수 없는 숫자는 원문을 그대로 둔다. 키캡 글자는 사용자가 입력하면서 바로 그려지므로 오류가 나면 화면이 멈춘다
- [x] 모르는 이름의 참조는 원문을 그대로 둔다
- [ ] keyboard-studio 의 키 글자에서 숫자 참조가 새로 풀린다. 미리 만든 배열 몇 개로 화면을 확인한다
- [ ] trender 에 저장된 제목 표본에서 풀리지 않은 참조가 남지 않는다. 지금은 수집할 때와 보여 줄 때 두 번 푼다. 수집을 밖으로 옮긴 뒤에는 보여 줄 때 한 번만 푼다

## AI 말풍선

새 파일: `src/features/ai-chat/ai-chat-message.tsx`

원본:

- `apps/calendar/features/ai-chat/ai-chat-message.tsx`
- `apps/calendar/shared/constant/ai.ts` 의 `AI_MARKDOWN_*`
- `apps/trip/widgets/ai/ai-trip-assistant.tsx` 의 메시지 목록

모양:

```ts
type AiChatMessageItem = { id: string; role: 'user' | 'assistant'; content: string }
AiChatMessage: FC<{ message: AiChatMessageItem; roleLabel: string }>
```

- calendar 의 것을 바탕으로 Sharpening 의 `Bubble` 과 `Markdown` 을 쓴다. calendar 가 이미 `Markdown` 을 바로 쓰므로 `renderMarkdown` 으로 바꾸지 않는다.
- 여기에는 말풍선 하나만 적는다. 목록, 기다리는 표시, 스크롤은 AI 대화를 다루는 문서를 따른다.

사이트마다 다른 것:

- 역할 이름은 `roleLabel` 로 받아 화면 읽기 프로그램만 읽는 글자(`sr-only`)로 넣는다. trip 은 세 언어의 `messageRoleUser` 와 `messageRoleAssistant` 를 넘긴다.

합칠 때 잃기 쉬운 동작:

- [ ] 답변의 그림 문법을 지워 외부 그림을 불러오지 않는다. trip 에도 같이 적용한다
- [ ] 겹쳐 쓴 그림 문법도 남지 않을 때까지 지운다
- [ ] 질문의 줄바꿈이 보이고 긴 주소가 말풍선을 넘지 않는다
- [ ] 답변의 제목 옆에 섹션 링크가 보이지 않는다
- [ ] trip 의 역할 이름이 세 언어로 읽힌다

제약: `Markdown` 안의 코드 복사 버튼과 체크리스트 문구는 한국어로 고정돼 있다. trip 의 영어와 일본어 화면에도 한국어로 나온다. Sharpening 에 문구 속성을 추가할지 정하면 함께 고친다.

## 합치지 않는 것

- blog 의 마크다운 원문 편집기(`apps/blog/features/editor/markdown-editor.client.tsx` 를 비롯한 17개 파일): 쓰는 곳이 blog 글쓰기 하나다. `src/features/blog/markdown-editor/` 에 둔다. 파일 목록은 [site-notes.md](../site-notes.md) 의 blog 절에 있다.
- Sharpening 의 `Editor`: 본문 끝에서 Enter 를 누르면 보이지 않는 글자가 값에 섞이고, 붙여넣기 처리와 오류 표시와 바깥에서 블록을 넣는 방법이 없어 위 편집기를 대신하지 못한다.
- 편집 기록(`apps/blog/features/editor/use-editor-history.ts` 와 `apps/keyboard-studio/widgets/keeb-studio.tsx` 의 되돌리기): 앞은 글자 입력을 시간으로 묶고 뒤는 조작 하나씩 쌓는다.
- blog 의 접이식 목차(`apps/blog/features/post-detail/post-toc-collapsible.client.tsx`): 쓰는 곳이 blog 의 글 상세와 미리보기뿐이다. `src/features/blog/post-detail/` 에 두고 `TocItem` 만 `src/features/markdown/toc.type.ts` 에서 가져온다.
- 하이픈 낱말을 끊지 않는 제목(`apps/blog/features/post-detail/hyphen-safe-title.tsx`): 다른 사이트에 같은 처리가 없다. `src/features/blog/post-detail/` 에 둔다.
- 배지 결과 막대(`apps/badge/components/output-bar.tsx`): badge 는 새 시안으로 다시 만들고 쓰는 곳도 하나다. Sharpening 컴포넌트를 화면에서 바로 조합한다.
- JSON 편집기(`apps/keyboard-studio/widgets/json-editor-panel.tsx`): CodeMirror 를 쓰는 곳이 keyboard-studio 하나이고 정리와 상태 줄이 키보드 배열 형식에 묶여 있다. `src/widgets/keyboard-studio/` 에 둔다.
- 글 요약과 첫 그림(`getRichTextSummary`): iidx-rank 의 메타데이터와 JSON-LD 만 쓴다. `src/entities/iidx-rank/board/` 에 두고 첫 그림은 `getRichTextImageSources` 로 찾는다.
- trip 인쇄 화면의 메모(`apps/trip/features/trip-print/trip-print-document.tsx`): 이어진 빈칸을 줄이는 `whitespace-pre-line` 이라 `PlainText` 와 다르다.
- 그림 파일의 형식과 크기 검사: 편집기만의 일이 아니므로 업로드 문서에서 정한다.

위의 것을 옮길 때 함께 고칠 것:

- [ ] blog 편집기에서 그림 앞뒤에 빈 줄이 들어간다. 지금은 윗줄 글과 한 문단이 된다(`apps/blog/features/editor/create-block-insertion.ts`)
- [ ] blog 편집기의 도구 모음을 화살표 키로 이동할 수 있다
- [ ] 폭이 1024px 이상인 터치 기기에서 접이식 목차가 보인다. Sharpening 의 `ScrollbarToc` 는 터치 기기에서 숨겨진다
- [ ] badge 의 형식 고르기에 이름이 있는 하나 고르기 의미가 남는다. `Tabs` 를 쓰면 형식마다 `TabsContent` 를 둔다
- [ ] badge 의 복사 결과가 화면 읽기 프로그램에 전해진다
- [ ] keyboard-studio 의 줄 모양 자리 표시(`json-editor-panel.tsx` 와 `apps/keyboard-studio/app/page.tsx`)를 한 컴포넌트로 만든다. 줄만 그리고 배치는 감싸는 쪽이 정한다. 편집기 위에 겹치는 쪽은 `pointer-events-none` 을 유지한다
