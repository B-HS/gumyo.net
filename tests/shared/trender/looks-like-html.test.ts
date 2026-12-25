import { expect, test } from 'bun:test'
import { looksLikeHtml } from '@shared/trender/lib/looks-like-html'

const LONG_INPUT_LENGTH = 1024 * 1024
const LONG_INPUT_LIMIT_MS = 2000
const LONGER_WHEN_LOWERED = String.fromCodePoint(0x130)

test.each<[string, string, boolean]>([
    ['긴 주소 img 로 시작하는 HTML', '<img src="https://e.test/' + 'a'.repeat(420) + '.png"><p>본문</p>', true],
    ['400자 뒤에 태그', '글 '.repeat(250) + '<a href="https://e.test">링크</a><ul><li>하나</li></ul>', true],
    ['Array<string> 이 있는 마크다운', '# 제목\n\nArray<string> 을 쓴다\n\n- 하나\n- 둘', false],
    ['자동 링크가 있는 마크다운', '<https://e.test> 를 본다\n\n**굵게**', false],
    ['보통 HTML', '<div><h2>제목</h2><p>글</p></div>', true],
    ['보통 마크다운', '## 제목\n\n글 [링크](https://e.test)\n\n```ts\nconst a = 1\n```', false],
    ['코드 블록에 HTML 이 있는 마크다운', '글이다\n\n```html\n<div><p>a</p><p>b</p></div>\n```', false],
    ['인라인 코드에 태그', '태그 `<p>글</p>` 를 설명한다', false],
    ['details 가 섞인 마크다운', '# 제목\n\n- 하나\n- 둘\n- 셋\n\n<details><summary>더</summary>\n\n글\n\n</details>', false],
    ['br 이 있는 마크다운', '# 제목\n\n첫 줄<br>둘째 줄\n\n- 하나\n- 둘', false],
    ['pre 안에 # 이 있는 HTML', '<p>글</p><pre><code># 주석\n# 주석\n- a\n- b</code></pre>', true],
    ['글자만', '그냥 글이다', false],
    ['글자와 br', '첫 줄<br />둘째 줄', true],
    ['요약의 a 하나', '요약이다 <a href="https://e.test">더 보기</a>', true],
    ['3 < 5 > 2', '3 <b 5> 2 이다', false],
    ['소문자로 바꾸면 길어지는 글자 뒤의 코드', LONGER_WHEN_LOWERED.repeat(20) + '`<p>글</p>` 를 설명한다', false],
])('%s', (_name, content, isHtml) => {
    expect(looksLikeHtml(content)).toBe(isHtml)
})

test.each(['<pre', '<code', '`', '`a', '`\n', '```', '~~~a', '<br', '<img ', '</p', '</p ', '[\n', '**a', '|a', '<pre></pre', '<code>a</code>'])(
    '1MiB 의 %j 를 오래 붙잡지 않는다',
    (unit) => {
        const content = unit.repeat(Math.floor(LONG_INPUT_LENGTH / unit.length))
        const startedAt = performance.now()
        looksLikeHtml(content)
        expect(performance.now() - startedAt).toBeLessThan(LONG_INPUT_LIMIT_MS)
    },
)
