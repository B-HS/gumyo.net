import { describe, expect, test } from 'bun:test'
import { readMarkdownNodes } from '@entities/memo/transfer/markdown-nodes'
import { parseHtml, readHtml } from '@entities/memo/transfer/read-html'
import { writeMarkdown } from '@entities/memo/transfer/write-markdown'

const convert = (html: string) => writeMarkdown(readHtml(parseHtml(html), { resolve: (address) => (address.startsWith('lost') ? null : address) }))

describe('HTML 을 마크다운으로', () => {
    test('제목, 문단, 글의 모양', () => {
        const html = `<html><head><title>창</title><style>p{}</style></head><body><h2>여행 <em>준비</em></h2>
            <p>이틀  뒤에 <b>꼭</b> <u>챙긴다</u>.<br>둘째 줄 <span style="font-weight: 700">굵게</span><code>a*b</code></p>
            <p>   </p>그냥 글 <a href="https://example.com/a (1)">주소</a> <a href="lost.html">잃은 곳</a><script>x()</script></body></html>`
        expect(convert(html)).toBe(
            '## 여행 *준비*\n\n이틀 뒤에 **꼭** <u>챙긴다</u>.\\\n둘째 줄 **굵게**`a*b`\n\n그냥 글 [주소](<https://example.com/a (1)>) 잃은 곳\n',
        )
    })

    test('목록, 할 일, 안쪽 목록', () => {
        const html = `<ul><li>하나<ul><li>안쪽</li></ul></li><li><p>둘</p></li></ul><ol start="3"><li>셋</li><li>넷</li></ol>
            <ul><li><input type="checkbox" checked>우유</li><li><input type="checkbox"> 버터</li></ul>`
        expect(convert(html)).toBe('- 하나\n  - 안쪽\n- 둘\n\n3. 셋\n4. 넷\n\n- [x] 우유\n- [ ] 버터\n')
    })

    test('목록이 항목 밖에 바로 들어 있어도 앞 항목의 아래로 간다', () => {
        expect(convert('<ul><li>하나</li><ul><li>안쪽</li></ul></ul>')).toBe('- 하나\n  - 안쪽\n')
    })

    test('표, 코드, 인용, 접기, 그림', () => {
        const html = `<table><thead><tr><th>이름</th><th>값</th></tr></thead><tbody><tr><td>a|b</td><td><p>한 줄</p><p>두 줄</p></td></tr></tbody></table>
            <pre><code class="language-ts">const a = 1\n\nconst b = \`x\`</code></pre><blockquote><p>인용</p></blockquote>
            <details><summary>더 보기</summary><p>속</p></details><p>앞<img src="cat.png" alt="고양이">뒤</p><img src="lost.png"><hr>`
        expect(convert(html)).toBe(
            [
                '| 이름 | 값 |\n| --- | --- |\n| a\\|b | 한 줄<br>두 줄 |',
                '```ts\nconst a = 1\n\nconst b = `x`\n```',
                '> 인용',
                '<details>\n<summary>더 보기</summary>\n\n속\n\n</details>',
                '앞',
                '![고양이](cat.png)',
                '뒤',
                '---\n',
            ].join('\n\n'),
        )
    })

    test('Notion 의 콜아웃, 할 일, 단, 수식', () => {
        const html = `<figure class="block-color-gray callout" style="display:flex"><div><span class="icon">🧳</span></div><div><p>짐을 챙긴다</p></div></figure>
            <ul class="to-do-list"><li><div class="checkbox checkbox-on"></div>끝낸 일</li><li><div class="checkbox checkbox-off"></div>할 일</li></ul>
            <div class="column-list"><div class="column"><p>왼쪽</p></div><div class="column"><p>오른쪽</p></div></div>
            <figure class="equation"><span class="katex"><math><annotation encoding="application/x-tex">a^2</annotation></math></span></figure>`
        expect(convert(html)).toBe(
            '> 🧳 짐을 챙긴다\n\n- [x] 끝낸 일\n- [ ] 할 일\n\n<columns>\n\n<column>\n\n왼쪽\n\n</column>\n\n<column>\n\n오른쪽\n\n</column>\n\n</columns>\n\n$$\na^2\n$$\n',
        )
    })
})

describe('카드를 적은 인용', () => {
    const read = (markdown: string) => readMarkdownNodes(markdown, (address) => (address.startsWith('lost') ? null : address))
    const card = (rest = '') => `> [기사](https://example.com/a "bookmark")${rest}`

    test('제목과 설명이 있는 북마크로 읽는다', () => {
        expect(read(card('\n>\n> 요약 https://example.com/b 까지'))).toEqual([
            { type: 'bookmark', attrs: { url: 'https://example.com/a', title: '기사', description: '요약 https://example.com/b 까지' } },
        ])
        expect(read('> [https://example.com/a](https://example.com/a "bookmark")')).toEqual([
            { type: 'bookmark', attrs: { url: 'https://example.com/a', title: null } },
        ])
    })

    test('적은 것을 다시 읽으면 같다', () => {
        const markdown = '> [기사 \\[1\\]](<https://example.com/a(b)> "bookmark")\n>\n> 요약 \\#여행 1~2\n'
        expect(writeMarkdown(read(markdown))).toBe(markdown)
    })

    test('다른 글이 더 있으면 인용 안의 북마크가 된다', () => {
        const [quote] = read(card('\n>\n> 하나\n>\n> 둘'))
        expect([quote?.type, quote?.content?.map(({ type }) => type)]).toEqual(['blockquote', ['bookmark', 'paragraph', 'paragraph']])
    })

    test.each(['> [기사](https://example.com/a)', card(' 뒤'), '> [기사](lost.html "bookmark")', '[기사](https://example.com/a "bookmark")'])(
        '카드가 아닌 것은 그대로 둔다: %s',
        (markdown) => {
            expect(JSON.stringify(read(markdown))).not.toContain('"type":"bookmark"')
        },
    )
})
