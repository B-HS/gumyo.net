const PICTURE = '11111111-1111-4111-8111-111111111111.webp'
const SECOND_PICTURE = 'blog/22222222-2222-4222-8222-222222222222.webp'
const ROW_COUNT = 12
const LONG_LINK = `https://example.test/${'very-long-path/'.repeat(12)}end?name=value`
const PARAGRAPH = '문단의 줄바꿈과 여백을 비교하려고 두 줄이 넘게 적었다. 좁은 화면에서는 줄이 더 늘어난다. '.repeat(3).trim()
const LONG_CODE_LINE = `const message = '${'한 줄이 화면보다 길어서 가로로 밀거나 줄을 바꿔야 하는 코드다. '.repeat(4).trim()}'`
const CODE = `type Item = { id: number; name: string }

const findItem = (items: Item[], id: number) => {
    const item = items.find((candidate) => candidate.id === id)
    return item ?? null
}
${LONG_CODE_LINE}`
const COMMANDS = 'bun install --frozen-lockfile\nbun run build && bun run start'

const COLUMNS = ['항목', '이전 값', '바뀐 값', '차이', '확인한 날', '설명']
const rows = Array.from({ length: ROW_COUNT }, (_, index) => {
    const order = index + 1
    return [`항목 ${order}`, `${order * 120}`, `${order * 95}`, `-${order * 25}`, '2026-02-01', '좁은 화면에서 표가 옆으로 밀리는지 본다']
})

const toMarkdownRow = (cells: string[]) => `| ${cells.join(' | ')} |`
const MARKDOWN_TABLE = [COLUMNS, ['---', '---:', '---:', '---:', ':---:', '---'], ...rows].map(toMarkdownRow).join('\n')

const toHtmlRow = (tag: 'th' | 'td', cells: string[]) => `<tr>${cells.map((cell) => `<${tag}>${cell}</${tag}>`).join('')}</tr>`
const HTML_TABLE = `<table><thead>${toHtmlRow('th', COLUMNS)}</thead><tbody>${rows.map((cells) => toHtmlRow('td', cells)).join('')}</tbody></table>`

const createMarkdownSections = (pictureUrl: string) => `## 코드

${PARAGRAPH}

### 언어를 적은 코드

\`\`\`ts
${CODE}
\`\`\`

### 언어를 적지 않은 코드

\`\`\`
${COMMANDS}
\`\`\`

## 표와 목록

${MARKDOWN_TABLE}

### 목록

- 첫째 항목
- 둘째 항목
    - 안쪽 항목 하나
    - 안쪽 항목 둘
- 셋째 항목은 길어서 다음 줄로 넘어간다. ${PARAGRAPH}

1. 먼저 할 일
2. 다음에 할 일

- [x] 끝낸 일
- [ ] 남은 일

## 그림과 인용

![가운데에 놓인 그림](${pictureUrl}/${PICTURE} "그림 제목")

> ${PARAGRAPH}
>
> 인용의 둘째 문단이다.

### 링크

[이름이 있는 링크](https://example.test/a)와 긴 주소를 함께 적는다. ${LONG_LINK}

---

## 마무리

**굵은 글자**, *기울인 글자*, ~~지운 글자~~, \`코드 글자\` 를 한 줄에 적는다.`

export const createLongPost = (pictureUrl: string) => `${PARAGRAPH}

${createMarkdownSections(pictureUrl)}

![둘째 그림](${pictureUrl}/${SECOND_PICTURE})

${PARAGRAPH}
`

export const createLongReport = (pictureUrl: string) => `# 이번 주 요약

첫 소식 [#1], 이어지는 소식 [#2][#3][#4]. 연결된 기사가 없는 번호 [#99] 는 글자로 남는다. ${PARAGRAPH}

- 목록 안의 인용 [#5]
- 두 기사를 함께 인용 [#6][#1]

${createMarkdownSections(pictureUrl)}
`

const toHtmlText = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')

export const createLongArticle = (pictureUrl: string) => `<p>${PARAGRAPH}</p>
<h2>코드</h2>
<h3>언어를 적은 코드</h3>
<pre><code class="language-ts">${toHtmlText(CODE)}</code></pre>
<h3>언어를 적지 않은 코드</h3>
<pre><code>${toHtmlText(COMMANDS)}</code></pre>
<h2>표와 목록</h2>
${HTML_TABLE}
<h3>목록</h3>
<ul><li>첫째 항목</li><li>둘째 항목<ul><li>안쪽 항목 하나</li><li>안쪽 항목 둘</li></ul></li><li>셋째 항목. ${PARAGRAPH}</li></ul>
<ol><li>먼저 할 일</li><li>다음에 할 일</li></ol>
<h2>그림과 인용</h2>
<figure><img src="${pictureUrl}/${PICTURE}" alt="가운데에 놓인 그림"><figcaption>그림 설명</figcaption></figure>
<blockquote><p>${PARAGRAPH}</p><p>인용의 둘째 문단이다.</p></blockquote>
<h3>링크</h3>
<p><a href="https://example.test/a">이름이 있는 링크</a>와 긴 주소를 함께 적는다. <a href="${LONG_LINK}">${LONG_LINK}</a></p>
<hr>
<h2>마무리</h2>
<p><strong>굵은 글자</strong>, <em>기울인 글자</em>, <del>지운 글자</del>, <code>코드 글자</code> 를 한 줄에 적는다.</p>`
