import { describe, expect, test } from 'bun:test'
import { summarizeArticle } from '@entities/hub-article/summarize-article'

describe('기사의 앞부분', () => {
    test('HTML 의 문단을 띄어 잇고 제목, 코드, 표, 스크립트는 뺀다', () => {
        const html =
            '<h2>들어가며</h2><p>첫 <b>문장</b>이다.</p><script>run()</script><pre><code>const a = 1</code></pre><ul><li>하나</li><li>둘</li></ul><table><tr><td>칸</td></tr></table>'
        expect(summarizeArticle(html)).toBe('첫 문장이다. 하나 둘')
    })

    test('마크다운은 표시를 빼고 읽는다', () => {
        const markdown =
            '# 제목\n\n**굵은** 말과 [링크](https://example.com)\n\n- 하나\n- 둘\n\n```js\nrun()\n```\n\n![그림](https://example.com/a.png)'
        expect(summarizeArticle(markdown)).toBe('굵은 말과 링크 하나 둘')
    })

    test('두 번 이스케이프된 본문도 글만 읽는다', () => {
        expect(summarizeArticle('&lt;p&gt;첫 문장&lt;/p&gt;&lt;p&gt;둘째&lt;/p&gt;')).toBe('첫 문장 둘째')
    })

    test('길면 200자에서 줄인다', () => {
        const summary = summarizeArticle(`<p>${'가'.repeat(300)}</p>`) ?? ''
        expect(Array.from(summary)).toHaveLength(200)
        expect(summary.endsWith('…')).toBe(true)
    })

    test.each([null, '', '  ', '<h1>제목만</h1><img src="a.png">'])('읽을 글이 없으면 비운다: %o', (content) => {
        expect(summarizeArticle(content)).toBeNull()
    })
})
