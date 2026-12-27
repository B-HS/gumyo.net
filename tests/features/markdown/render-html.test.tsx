import { describe, expect, spyOn, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import type { MarkdownLabels } from '@features/markdown/markdown.type'
import { renderHtml } from '@features/markdown/render-html'

const LABELS: MarkdownLabels = {
    footnotes: 'Notes',
    footnoteBackLink: 'Back to reference {number}',
    headingLink: 'Link to {heading}',
    checked: 'Done',
    unchecked: 'Not done',
    imageFallback: 'Failed',
}
const IMAGE = 'https://images.example.test/a.png'

const renderBody = (html: string) => {
    const { content, toc } = renderHtml(html, { labels: LABELS })

    return { container: render(<div>{content}</div>).container, toc }
}

describe('정화', () => {
    test('실행되는 코드와 꾸밈을 버린다', () => {
        const { container } = renderBody(
            `<script>alert(1)</script><p style="color:red" class="lead" onclick="alert(1)">글</p><a href="javascript:alert(1)">링크</a><img src="${IMAGE}" style="width:9999px" onerror="alert(1)" class="hero w-fit"><iframe src="https://example.com"></iframe><span class="hljs-keyword">const</span>`,
        )

        expect(container.querySelector('script, iframe, [style*=color], [onclick], [onerror], .lead, .hero, .hljs-keyword') === null).toBe(true)
        expect(container.querySelector('a')?.hasAttribute('href')).toBe(false)
        expect(container.querySelector('img')?.style.width).toBe('')
    })

    test('폼의 입력칸은 지우고 체크리스트는 남긴다', () => {
        const { container } = renderBody(
            '<form><input type="email"><input type="checkbox"> 동의</form><ul><li class="task-list-item"><input type="checkbox" checked> 끝난 일</li></ul>',
        )

        expect(container.querySelector('input') === null).toBe(true)
        expect(container.querySelector('li')?.textContent?.replace(/\s+/g, ' ')).toBe('Done: 끝난 일')
        expect(container.querySelectorAll('.sr-only').length).toBe(1)
    })

    test('표의 제목이 표 밖으로 밀려나지 않는다', () => {
        const consoleError = spyOn(console, 'error').mockImplementation(() => undefined)
        const { container } = renderBody('<table><caption>표 1</caption><colgroup><col></colgroup><tbody><tr><td>칸</td></tr></tbody></table>')

        expect(container.querySelector('table > caption')?.textContent).toBe('표 1')
        expect(consoleError).not.toHaveBeenCalled()
        consoleError.mockRestore()
    })
})

describe('제목과 링크', () => {
    test.each([
        ['<h2 id="a">제목 <a class="anchor" href="#a" aria-hidden="true">#</a></h2>'],
        ['<h2 id="a"><a href="#a"><span class="octicon"></span></a>제목</h2>'],
        ['<h2 id="a">제목<a class="hash-link" href="#a">&#8203;</a></h2>'],
    ])('%s 의 원래 제목 링크를 지운다', (html) => {
        const { container, toc } = renderBody(html)

        expect([...container.querySelectorAll('h3 a')].map((link) => link.getAttribute('aria-label'))).toEqual(['Link to 제목'])
        expect(toc).toEqual([{ id: 'user-content-a', text: '제목', level: 3 }])
    })

    test('제목에 있는 글자 링크는 남기고 글자가 없는 제목은 목차에서 뺀다', () => {
        const { container, toc } = renderBody('<h2 id="a"><a href="#b">표 보기</a></h2><h2><br></h2><h2 id="c"></h2>')

        expect(container.querySelector('h3 a')?.textContent).toBe('표 보기')
        expect(toc.map(({ text }) => text)).toEqual(['표 보기'])
    })

    test('바깥 주소는 새 탭으로 열고 주소가 없는 자리 표시는 링크로 만들지 않는다', () => {
        const { container } = renderBody('<a id="top"></a><a href="https://example.com" rel="opener">밖</a><a href="/docs">원문 경로</a>')

        expect(container.querySelector('#user-content-top')?.hasAttribute('href')).toBe(false)
        expect(screen.getByRole('link', { name: '밖' }).getAttribute('target')).toBe('_blank')
        expect(screen.getByRole('link', { name: '밖' }).getAttribute('rel')).toBe('nofollow noopener noreferrer')
        expect(screen.getByRole('link', { name: '원문 경로' }).getAttribute('href')).toBe('/docs')
    })

    test('각주가 아닌 section 에 각주 모양을 주지 않는다', () => {
        const { container } = renderBody('<ul><li><section>글</section></li></ul>')

        expect(container.querySelector('section')?.hasAttribute('class')).toBe(false)
    })
})

describe('본문 안 링크가 가리키는 자리', () => {
    const readTarget = (container: HTMLElement, name: string) => {
        const href = screen.getByRole('link', { name }).getAttribute('href') ?? ''
        const targets = [...container.querySelectorAll('[id]')].filter(({ id }) => `#${id}` === decodeURIComponent(href))

        return targets.map(({ tagName, textContent }) => [tagName, textContent])
    }

    test.each([
        ['<a id="s"></a><h2>제목</h2>', 's'],
        ['<a name="s"></a><h2>제목</h2>', 's'],
        ['<div id="s"></div><h2>제목</h2>', 's'],
        ['<div id="s"></div><h2 id="own">제목</h2>', 's'],
        ['<section id="s"><h2 id="own">제목</h2></section>', 's'],
        ['<h2><a id="s" class="header-link" href="#s"><i></i></a><span>제목</span></h2>', 's'],
        ['<h2 id="own"><a id="s" href="#s"></a>제목</h2>', 's'],
        ['<h2><span id="제목"></span><a href="#%EC%A0%9C%EB%AA%A9"><i></i></a>제목</h2>', '제목'],
        ['<h2><span id="s">제목</span></h2>', 's'],
    ])('%s 의 id 를 제목으로 옮긴다', (html, target) => {
        const { container, toc } = renderBody(`<p><a href="#${target}">이동</a></p>${html}<p>글</p>`)
        const ids = [...container.querySelectorAll('[id]')].map(({ id }) => id)

        expect(readTarget(container, '이동')).toEqual([['H3', '제목']])
        expect(new Set(ids).size).toBe(ids.length)
        expect(toc.map(({ id, text }) => [ids.includes(id), text])).toEqual([[true, '제목']])
    })

    test('뒤에 블록이 없는 자리 표시는 마지막 블록에 붙인다', () => {
        const { container } = renderBody('<p><a href="#end">이동</a></p><p>끝</p><a id="end"></a>')

        expect(readTarget(container, '이동')).toEqual([['P', '끝']])
    })
})

describe('블록을 품은 인라인 요소', () => {
    const readBlocks = (container: HTMLElement) => [...(container.firstElementChild?.children ?? [])].map(({ tagName }) => tagName)

    test('제목을 감싼 링크를 블록마다 나누어 링크 안에 링크를 만들지 않는다', () => {
        const consoleError = spyOn(console, 'error').mockImplementation(() => undefined)
        const { container, toc } = renderBody('<a id="card" href="https://example.com"><h3>카드 제목</h3><p>카드 설명</p>덧글</a>')

        expect(container.querySelector('a a') === null).toBe(true)
        expect(readBlocks(container)).toEqual(['H4', 'P', 'P'])
        expect(screen.getAllByRole('link').map((link) => link.getAttribute('aria-label') ?? link.textContent)).toEqual([
            '카드 제목',
            'Link to 카드 제목',
            '카드 설명',
            '덧글',
        ])
        expect(toc.map(({ id }) => id)).toEqual(['user-content-card'])
        expect(consoleError).not.toHaveBeenCalled()
        consoleError.mockRestore()
    })

    test('목록과 표 안의 카드 링크도 나누고 이미 있는 링크는 다시 감싸지 않는다', () => {
        const { container } = renderBody(
            '<ul><li><a href="https://example.com/1"><h3>목록 카드</h3><div>설명</div></a></li></ul><a href="https://example.com/2"><table><tbody><tr><td>칸</td><td><a href="https://example.com/3">안쪽</a></td></tr></tbody></table></a><a href="https://example.com/4">밖<object><a href="https://example.com/5">속</a></object></a>',
        )

        expect(container.querySelector('a a') === null).toBe(true)
        expect(container.querySelector('li > h4 > a')?.textContent).toBe('목록 카드')
        expect(['칸', '안쪽', '밖', '속'].map((name) => screen.getByRole('link', { name }).getAttribute('href')?.at(-1))).toEqual([
            '2',
            '3',
            '4',
            '5',
        ])
    })

    test('상자를 품은 그림 링크와 강조를 문단으로 바꾼다', () => {
        const { container } = renderBody(
            `<p>앞</p><figure><a href="https://example.com"><div><picture><img src="${IMAGE}" width="640" height="360"></picture><div></div></div></a><figcaption>설명</figcaption></figure><strong><p>굵은 문단</p></strong>`,
        )

        expect(readBlocks(container)).toEqual(['P', 'P', 'P', 'P'])
        expect(container.querySelector('p > a > [data-slot=markdown-image]')?.classList.contains('border')).toBe(true)
        expect(container.querySelector('p > strong')?.textContent).toBe('굵은 문단')
    })
})

describe('감싼 상자', () => {
    test('본문의 블록을 상자에서 꺼내고 글자만 있는 줄은 문단으로 만든다', () => {
        const { container } = renderBody(
            '<div><p>하나</p><div>둘<br>둘째 줄<center>셋</center></div><style>p{}</style></div><blockquote><div>넷</div></blockquote>',
        )

        expect([...(container.firstElementChild?.children ?? [])].map(({ tagName, textContent }) => [tagName, textContent])).toEqual([
            ['P', '하나'],
            ['P', '둘둘째 줄'],
            ['P', '셋'],
            ['BLOCKQUOTE', '넷'],
        ])
        expect(container.querySelector('blockquote > p')?.textContent).toBe('넷')
    })

    test('상자의 id 를 첫 블록에 옮겨 본문 안 링크를 지킨다', () => {
        const { container } = renderBody('<p><a href="#setup">설치로</a></p><section id="setup"><h2>설치</h2><p>글</p></section>')

        expect(container.querySelector(screen.getByRole('link', { name: '설치로' }).getAttribute('href') ?? '')?.textContent).toBe('설치')
    })

    test('목록 안의 글은 문단으로 바꾸지 않는다', () => {
        expect(renderBody('<ul><li>글</li></ul>').container.querySelector('p') === null).toBe(true)
    })
})

describe('그림과 코드', () => {
    test('적힌 크기를 지키고 높이를 줄이지 않으며 alt 의 중괄호를 남긴다', () => {
        const { container } = renderBody(`<img src="${IMAGE}" width="640" height="360" alt="{width:300} 그림"><p>글</p><img src="${IMAGE}?2">`)
        const [sized, unsized] = container.querySelectorAll('img')

        expect([sized.getAttribute('width'), sized.getAttribute('height'), sized.getAttribute('alt')]).toEqual(['640', '360', '{width:300} 그림'])
        expect(unsized.style.maxHeight).toBe('')
        expect(container.querySelectorAll('figure').length).toBe(2)
    })

    test('figure 의 글자뿐인 설명을 그림의 설명으로 옮기고 img 의 title 은 쓰지 않는다', () => {
        const { container } = renderBody(
            `<figure><picture><source srcset="x"><img src="${IMAGE}" title="IMG_01.png"></picture><figcaption>그림 <em>하나</em></figcaption></figure>`,
        )

        expect(container.querySelectorAll('figure').length).toBe(1)
        expect(container.querySelector('figcaption')?.textContent).toBe('그림 하나')
        expect(container.textContent).not.toContain('IMG_01')
    })

    test('링크가 있는 설명은 본문 글로 남긴다', () => {
        const { container } = renderBody(`<figure><img src="${IMAGE}"><figcaption>출처 <a href="https://example.com">예시</a></figcaption></figure>`)

        expect(container.querySelector('figure')?.classList.contains('border')).toBe(true)
        expect(container.querySelector('figcaption') === null).toBe(true)
        expect(screen.getByRole('link', { name: '예시' }).closest('p')?.textContent).toBe('출처 예시')
    })

    test('글자 사이의 그림에는 틀이 없다', () => {
        const { container } = renderBody(`<div>글자 <img src="${IMAGE}" width="16" height="16"> 글자</div>`)

        expect(container.querySelector('[data-slot=markdown-image]')?.classList.contains('border')).toBe(false)
    })

    test('강조 태그와 br 로 나뉜 코드를 줄대로 옮긴다', () => {
        const { container } = renderBody(
            '<pre><code class="language-ts"><span class="hljs-keyword">const</span> a = 1<br>const b = 2</code></pre><pre>plain\nlines</pre>',
        )
        const [highlighted, plain] = container.querySelectorAll('[data-slot=code-block]')

        expect([...highlighted.querySelectorAll('.whitespace-pre')].map(({ textContent }) => textContent)).toEqual(['const a = 1', 'const b = 2'])
        expect([...plain.querySelectorAll('.whitespace-pre')].map(({ textContent }) => textContent)).toEqual(['plain', 'lines'])
    })

    test.each([
        ['<div class="line">const a = 1</div><div class="line">const b = 2</div>'],
        ['<div>const a = 1</div>\n<div>const b = 2</div>\n'],
        ['<div>const a = 1\n</div><div>const b = 2\n</div>'],
        ['<div><div>const a = 1</div></div><span>const b = 2</span>'],
        ['<ol><li>const a = 1</li><li>const b = 2</li></ol>'],
        ['<table><tbody><tr><td>const a = 1</td></tr><tr><td>const b = 2</td></tr></tbody></table>'],
        ['<span class="line">const a = 1</span>\n<span class="line">const b = 2</span>\n'],
    ])('%j 로 나뉜 코드를 두 줄로 옮긴다', (code) => {
        const { container } = renderBody(`<pre><code class="language-ts">${code}</code></pre>`)

        expect([...container.querySelectorAll('.whitespace-pre')].map(({ textContent }) => textContent)).toEqual(['const a = 1', 'const b = 2'])
        expect(container.querySelector('[data-slot=code-block]')?.textContent).toStartWith('ts')
    })

    test('줄마다 나눈 코드의 빈 줄을 지킨다', () => {
        const { container } = renderBody('<pre><code><div>a</div><div><br></div><div>b</div></code></pre>')

        expect([...container.querySelectorAll('.whitespace-pre')].map(({ textContent }) => textContent?.trim())).toEqual(['a', '', 'b'])
    })
})

describe('다른 사이트의 코드', () => {
    const readBlocks = (container: HTMLElement) =>
        [...container.querySelectorAll('[data-slot=code-block]')].map((block) => ({
            head: [...block.querySelectorAll('.font-mono:not(pre)')].map(({ textContent }) => textContent),
            lines: [...block.querySelectorAll('.whitespace-pre')].map(({ textContent }) => textContent),
        }))
    const code = 'const a = 1'

    test.each([
        ['Qiita', `<div class="code-frame" data-lang="js"><div class="highlight"><pre><code>${code}</code></pre></div></div>`, 'js'],
        ['Hatena', `<pre class="code lang-js" data-lang="js" data-unlink>${code}</pre>`, 'js'],
        ['GitHub', `<div class="highlight highlight-source-js"><pre>${code}</pre></div>`, 'js'],
        ['GitHub 의 셸', `<div class="highlight highlight-source-shell"><pre>${code}</pre></div>`, 'bash'],
        [
            'Rouge',
            `<div class="language-js highlighter-rouge"><div class="highlight"><pre class="highlight"><code>${code}</code></pre></div></div>`,
            'js',
        ],
        ['MDN', `<div class="code-example"><p>js</p><pre class="brush: js notranslate"><code>${code}</code></pre></div>`, 'js'],
        ['Shiki', `<pre class="shiki" data-language="js"><code>${code}</code></pre>`, 'js'],
        ['언어를 적지 않은 코드', `<pre class="shiki"><code>${code}</code></pre>`, 'text'],
    ])('%s 의 언어를 읽는다', (_, html, language) => {
        const { container } = renderBody(`<p>앞</p>${html}<p>뒤</p>`)

        expect(readBlocks(container)).toEqual([{ head: [language], lines: [code] }])
        expect(container.querySelector('.text-signal') !== null).toBe(language !== 'text')
        expect([...container.querySelectorAll('p')].map(({ textContent }) => textContent)).toEqual(['앞', '뒤'])
    })

    test.each([
        [`<div class="code-frame" data-lang="js"><div class="code-lang"><span>src/a.js</span></div><div><pre><code>${code}</code></pre></div></div>`],
        [`<div><div class="code-block-filename-container"><span>src/a.js</span></div><pre class="shiki"><code>${code}</code></pre></div>`],
    ])('%j 의 파일 이름을 상자의 머리에 옮긴다', (html) => {
        const { container } = renderBody(html)

        expect(readBlocks(container)).toEqual([{ head: ['js', 'src/a.js'], lines: [code] }])
        expect(container.querySelector('p') === null).toBe(true)
    })

    test('복사 버튼의 글자는 지우고 설명은 남긴다', () => {
        const { container } = renderBody(
            `<div><a><span>Copy Code</span><span>Copied</span><span>Use a different Browser</span></a><pre><code>${code}</code></pre></div>
             <div><span>목록 1. 예시</span><pre><code>${code}</code></pre></div>`,
        )

        expect(readBlocks(container).length).toBe(2)
        expect([...container.querySelectorAll('p')].map(({ textContent }) => textContent)).toEqual(['목록 1. 예시'])
    })

    test('줄마다 code 로 나눈 코드를 한 상자에 모은다', () => {
        const { container } = renderBody('<pre class="shiki"><code>a</code><code>b</code></pre>')

        expect(readBlocks(container)).toEqual([{ head: ['text'], lines: ['a', 'b'] }])
    })
})

describe('문장 속 코드까지 pre 로 저장된 옛 본문', () => {
    const readBody = (html: string) => {
        const { container } = renderBody(html)
        return {
            blocks: [...container.querySelectorAll('[data-slot=code-block] pre')].map(({ textContent }) => textContent),
            texts: [...container.querySelectorAll('p, li, td, h2')].map(({ textContent }) => textContent),
            words: [...container.querySelectorAll('code')].filter((word) => !word.closest('pre')).map(({ textContent }) => textContent),
        }
    }

    test('목록, 표, 제목 안의 코드를 글자 사이에 둔다', () => {
        const { blocks, texts, words } = readBody(
            '<h2>① <pre>await</pre> を忘れる</h2><ul><li><pre>Send</pre> 境界</li></ul><table><tbody><tr><td><pre>spawn</pre> で分離</td></tr></tbody></table>',
        )

        expect(blocks).toEqual([])
        expect(words).toEqual(['await', 'Send', 'spawn'])
        expect(texts).toContain('Send 境界')
    })

    test.each([
        ['<p>2024 年に</p><pre>tokio</pre>は安定し、<pre>async-std</pre>との<strong>棲み分け</strong>も進みました。<p>次。</p>'],
        ['<p>2024 年に</p><pre>tokio</pre><p>は安定し、</p><pre>async-std</pre><p>との<strong>棲み分け</strong>も進みました。</p><p>次。</p>'],
    ])('%j 의 끊긴 문장을 잇는다', (html) => {
        expect(readBody(html)).toEqual({
            blocks: [],
            texts: ['2024 年にtokioは安定し、async-stdとの棲み分けも進みました。', '次。'],
            words: ['tokio', 'async-std'],
        })
    })

    test('코드로 시작하는 문장을 앞 문장과 섞지 않는다', () => {
        const { texts, words } = readBody('<p>終わり。</p><p></p><pre>tokio</pre><p>のランタイムです。</p>')

        expect(texts).toEqual(['終わり。', 'tokioのランタイムです。'])
        expect(words).toEqual(['tokio'])
    })

    test('여러 줄의 코드와 설명 뒤에 따로 선 한 줄은 상자로 남긴다', () => {
        const { blocks, texts, words } = readBody('<p>エラー:</p><pre>error[E0277]</pre><p></p><pre>spawn</pre><p>は要求します。</p><pre>a\nb</pre>')

        expect(blocks).toEqual(['1error[E0277]', '1a2b'])
        expect(words).toEqual(['spawn'])
        expect(texts).toEqual(['エラー:', 'spawnは要求します。'])
    })

    test('code 를 구분해 쓴 본문은 그대로 둔다', () => {
        const { blocks, words } = readBody('<p>먼저 <code>npm</code> 을 쓰고</p><pre>npm i</pre><p>는 설치다</p>')

        expect(blocks).toEqual(['1npm i'])
        expect(words).toEqual(['npm'])
    })
})

test('원문 주소를 넘기면 상대 주소를 절대 주소로 바꾸고 쪽 안의 링크는 그대로 둔다', () => {
    const { content } = renderHtml('<a href="../b">글</a><a href="#c">쪽 안</a><a href="http://[">깨짐</a><img src="/a.png">', {
        labels: LABELS,
        baseUrl: 'https://source.example.test/posts/1/',
    })
    const { container } = render(<div>{content}</div>)

    expect([...container.querySelectorAll('a')].map((link) => link.getAttribute('href'))).toEqual([
        'https://source.example.test/posts/b',
        '#c',
        'http://[',
    ])
    expect(container.querySelector('img')?.getAttribute('src')).toContain('https://source.example.test/a.png')
})
