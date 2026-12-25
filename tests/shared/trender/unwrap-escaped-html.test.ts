import { expect, test } from 'bun:test'
import { unwrapEscapedHtml } from '@shared/trender/lib/unwrap-escaped-html'

const HTML = '<p>본문 <strong>굵게</strong> A &amp; B</p>'
const ESCAPED_HTML = '&lt;p&gt;본문 &lt;strong&gt;굵게&lt;/strong&gt; A &amp;amp; B&lt;/p&gt;'

test.each([
    ['이스케이프된 본문', ESCAPED_HTML],
    ['앞에 CDATA 가 남은 본문', `<![CDATA[${ESCAPED_HTML}`],
    ['앞뒤에 CDATA 가 남은 본문', ` <![CDATA[${ESCAPED_HTML}]]> `],
    ['CDATA 까지 이스케이프된 본문', `&lt;![CDATA[${ESCAPED_HTML}]]&gt;`],
    ['CDATA 만 남은 HTML', `<![CDATA[${HTML}]]>`],
])('%s 은 HTML 로 돌아온다', (_name, content) => {
    expect(unwrapEscapedHtml(content)).toBe(HTML)
})

test.each([
    ['보통 HTML', HTML],
    ['HTML 을 설명하는 HTML', '<p>태그 &lt;p&gt;글&lt;/p&gt; 를 쓴다</p>'],
    ['인라인 코드의 태그', '태그 `&lt;p&gt;글&lt;/p&gt;` 를 설명한다'],
    ['마크다운 안의 태그', '# 제목\n\n- &lt;b&gt;굵게&lt;/b&gt;\n- 둘'],
    ['비교식', '3 &lt; 5 &gt; 2 이다'],
    ['글자만', '그냥 글이다'],
    ['여는 태그 하나', '&lt;div&gt; 를 쓰는 법'],
])('%s 은 그대로 둔다', (_name, content) => {
    expect(unwrapEscapedHtml(content)).toBe(content)
})
