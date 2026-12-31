import { describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import type { MarkdownLabels } from '@features/markdown/markdown.type'
import { renderMarkdown } from '@features/markdown/render-markdown'

const LABELS: MarkdownLabels = {
    footnotes: 'Notes',
    footnoteBackLink: 'Back to reference {number}',
    headingLink: 'Link to {heading}',
    checked: 'Done',
    unchecked: 'Not done',
    imageFallback: 'Failed',
}
const ALLOWED_IMAGE = 'https://blogimg.gumyo.net/a.png'
const OTHER_IMAGE = 'https://images.example.test/b.png'

const renderBody = (markdown: string, options?: Partial<Parameters<typeof renderMarkdown>[1]>) => {
    const { content, toc } = renderMarkdown(markdown, { labels: LABELS, ...options })
    const { container, rerender } = render(<div>{content}</div>)

    return { container, rerender, toc }
}

describe('제목과 목차', () => {
    test('제목을 한 단계 내리고 원래 단계를 data-level 에 남긴다', () => {
        const { container, toc } = renderBody('# 하나\n\n## 둘\n\n###### 여섯')

        expect([...container.querySelectorAll('[data-level]')].map(({ tagName, id }) => [tagName, id])).toEqual([
            ['H2', 'user-content-하나'],
            ['H3', 'user-content-둘'],
            ['H6', 'user-content-여섯'],
        ])
        expect([...container.querySelectorAll('[data-level]')].map((heading) => heading.getAttribute('data-level'))).toEqual(['1', '2', '6'])
        expect(toc).toEqual([
            { id: 'user-content-하나', text: '하나', level: 2 },
            { id: 'user-content-둘', text: '둘', level: 3 },
            { id: 'user-content-여섯', text: '여섯', level: 6 },
        ])
    })

    test('같은 제목이 두 번 있어도 제목 링크와 목차가 자기 자리를 가리킨다', () => {
        const { toc } = renderBody('## 설치\n\n## 설치')
        const links = screen.getAllByRole('link', { name: 'Link to 설치' })

        expect(links.map((link) => decodeURI(link.getAttribute('href') ?? ''))).toEqual(toc.map(({ id }) => `#${id}`))
        expect(new Set(toc.map(({ id }) => id)).size).toBe(2)
        expect(toc.every(({ id }) => document.getElementById(id) !== null)).toBe(true)
    })

    test('본문 안 링크를 바뀐 id 에 맞춘다', () => {
        renderBody('[이동](#설치)\n\n## 설치')

        expect(decodeURI(screen.getByRole('link', { name: '이동' }).getAttribute('href') ?? '')).toBe('#user-content-설치')
    })
})

describe('링크', () => {
    test('바깥 주소만 새 탭으로 연다', () => {
        renderBody('[밖](https://example.com) [안](/article/1)')

        expect(screen.getByRole('link', { name: '밖' }).getAttribute('target')).toBe('_blank')
        expect(screen.getByRole('link', { name: '밖' }).getAttribute('rel')).toBe('nofollow noopener noreferrer')
        expect(screen.getByRole('link', { name: '안' }).hasAttribute('target')).toBe(false)
    })

    test('실행되는 주소와 적어 넣은 HTML 을 버린다', () => {
        const { container } = renderBody('[위험](javascript:alert(1))\n\n<img src=x onerror=alert(1)>\n\n<b>태그</b>')

        expect(container.querySelector('a')?.hasAttribute('href')).toBe(false)
        expect(container.querySelector('img, b') === null).toBe(true)
    })
})

describe('각주, 체크리스트, 표, 코드', () => {
    test('각주와 되돌아가기 링크의 문구를 받는다', () => {
        const { container } = renderBody('글[^1] 둘[^2]\n\n[^1]: 첫 각주\n[^2]: 둘째 각주')
        const backLink = screen.getByRole('link', { name: 'Back to reference 2' })

        expect(container.querySelector('section > p')?.textContent).toBe('Notes')
        expect(container.querySelector(backLink.getAttribute('href') ?? '')?.textContent).toBe('2')
        expect(container.querySelector(screen.getByRole('link', { name: '1' }).getAttribute('href') ?? '')?.textContent).toContain('첫 각주')
    })

    test('같은 각주를 두 번 부르면 되돌아가는 링크의 이름이 서로 다르다', () => {
        const { container } = renderBody('글[^a] 둘[^a] 셋[^b]\n\n[^a]: 하나\n[^b]: 둘')
        const backLinks = screen.getAllByRole('link', { name: /Back to reference/ })

        expect(backLinks.map((link) => link.getAttribute('aria-label'))).toEqual([
            'Back to reference 1',
            'Back to reference 1-2',
            'Back to reference 2',
        ])
        expect(backLinks.map((link) => container.querySelector(link.getAttribute('href') ?? '')?.textContent)).toEqual(['1', '1', '2'])
    })

    test('체크리스트의 상태를 글자로 읽는다', () => {
        renderBody('- [x] 끝난 일\n- [ ] 남은 일\n\n<!-- -->\n\n- [x] 문단이 든 일\n\n    둘째 문단')

        expect(screen.getAllByRole('listitem').map(({ textContent }) => textContent?.replace(/\s+/g, ' ').trim())).toEqual([
            'Done: 끝난 일',
            'Not done: 남은 일',
            'Done: 문단이 든 일 둘째 문단',
        ])
        expect(screen.queryByRole('checkbox') === null).toBe(true)
    })

    test('끝난 일의 글에만 취소선을 긋고 그 안의 목록은 자기 상태를 따른다', () => {
        const { container } = renderBody(
            '- [x] 끝난 **묶음**\n    - [ ] 남은 일\n    - [x] 끝난 일\n    - 그냥 글\n- [ ] 남은 묶음\n\n<!-- -->\n\n- [x] 첫 문단\n\n    둘째 문단\n\n    - [ ] 문단 아래 남은 일',
        )
        const struck = [...container.querySelectorAll('.line-through')]

        expect(struck.map(({ textContent }) => textContent?.replace(/\s+/g, ' ').trim())).toEqual([
            'Done: 끝난 묶음',
            'Done: 끝난 일',
            'Done: 첫 문단',
            '둘째 문단',
        ])
        expect(struck.every(({ classList }) => classList.contains('text-muted-foreground'))).toBe(true)
        expect(container.querySelector('.line-through ul, .line-through p') === null).toBe(true)
    })

    test('표를 감싸고 칸의 정렬을 옮긴다', () => {
        const { container } = renderBody('| 이름 | ms |\n| --- | ---: |\n| 기본 | 412 |')

        expect(container.querySelectorAll('.table-wrapper table').length).toBe(1)
        expect(screen.getByRole('columnheader', { name: 'ms' }).classList.contains('text-end')).toBe(true)
        expect(screen.getByRole('columnheader', { name: 'ms' }).classList.contains('uppercase')).toBe(false)
        expect(screen.getByRole('cell', { name: '412' }).classList.contains('text-end')).toBe(true)
    })

    test('코드 상자에 언어와 파일 이름을 보이고 언어를 모르면 강조하지 않는다', () => {
        const { container } = renderBody('```ts title="a.ts"\nconst a = 1\n```\n\n```\nconst b = 2\n```')
        const [known, unknown] = container.querySelectorAll('[data-slot=code-block]')

        expect(known.textContent).toContain('a.ts')
        expect(known.querySelector('.text-signal')?.textContent).toBe('const')
        expect(unknown.textContent).toStartWith('text')
        expect(unknown.querySelector('.text-signal') === null).toBe(true)
    })
})

describe('그림', () => {
    test('첫 그림만 바로 불러오고 허용한 호스트에만 최적화한 주소를 쓴다', () => {
        const { container } = renderBody(`![하나](${ALLOWED_IMAGE})\n\n![둘](${OTHER_IMAGE})`)
        const [first, second] = container.querySelectorAll('img')

        expect([first, second].map((image) => image.getAttribute('loading'))).toEqual(['eager', 'lazy'])
        expect(first.getAttribute('srcset')).toContain('/_next/image')
        expect(first.getAttribute('sizes')).toBe('(min-width: 1024px) calc(100vw - 344px), (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)')
        expect(second.getAttribute('src')).toBe(OTHER_IMAGE)
        expect(second.hasAttribute('srcset')).toBe(false)
    })

    test('alt 의 크기와 클래스 문법을 해석하고 글에서 지운다', () => {
        const { container } = renderBody(`![강{width:300 class:'mx-auto fixed'}](${OTHER_IMAGE})`)
        const image = container.querySelector('img')

        expect(image?.getAttribute('alt')).toBe('강')
        expect(image?.style.width).toBe('300px')
        expect(image?.style.maxHeight).toBe('')
        expect(container.querySelector('figure')?.classList.contains('mx-auto')).toBe(true)
        expect(container.querySelector('figure')?.classList.contains('fixed')).toBe(false)
    })

    test('크기를 모르면 높이 300px 로 줄이고 imageMeta 가 있으면 그 비율을 쓴다', () => {
        const markdown = `![강](${OTHER_IMAGE})`
        const unknown = renderBody(markdown).container.querySelector('img')
        const known = renderBody(markdown, { imageMeta: [{ url: OTHER_IMAGE, width: 1200, height: 600 }] }).container.querySelector('img')

        expect(unknown?.style.maxHeight).toBe('300px')
        expect([known?.getAttribute('width'), known?.getAttribute('height')]).toEqual(['600', '300'])
    })

    test('높이 제한을 바꾸거나 끌 수 있고 앞서 그린 본문의 제한이 섞이지 않는다', () => {
        const readSize = (options?: Partial<Parameters<typeof renderMarkdown>[1]>) => {
            const image = renderBody(`![강](${OTHER_IMAGE})`, options).container.querySelector('img')

            return [image?.style.maxHeight, image?.getAttribute('width'), image?.getAttribute('height')]
        }
        const imageMeta = [{ url: OTHER_IMAGE, width: 1200, height: 1600 }]

        expect(readSize({ maxImageHeight: null })).toEqual(['', null, null])
        expect(readSize({ maxImageHeight: 480 })).toEqual(['480px', null, null])
        expect(readSize()).toEqual(['300px', null, null])
        expect(readSize({ maxImageHeight: null, imageMeta })).toEqual(['', '1200', '1600'])
    })

    test('혼자 있는 그림은 figure 로 꺼내고 title 을 설명으로 쓴다', () => {
        const { container } = renderBody(`![강](${OTHER_IMAGE} '가모 강')`)

        expect(container.querySelector('p') === null).toBe(true)
        expect(container.querySelector('figure > figcaption')?.textContent).toBe('가모 강')
    })

    test('글과 같은 줄의 그림에만 틀을 주지 않는다', () => {
        const readFrames = (markdown: string) =>
            [...renderBody(markdown).container.querySelectorAll('[data-slot=markdown-image]')].map(({ tagName, classList }) => [
                tagName,
                classList.contains('border'),
            ])

        expect(readFrames(`글자 ![아이콘](${OTHER_IMAGE}) 글자`)).toEqual([['SPAN', false]])
        expect(readFrames(`윗줄\n![강](${OTHER_IMAGE})\n아랫줄`)).toEqual([['SPAN', true]])
        expect(readFrames(`[![강](${OTHER_IMAGE})](https://example.com)`)).toEqual([['SPAN', true]])
        expect(readFrames(`![강](${OTHER_IMAGE})\n![산](${OTHER_IMAGE})`)).toEqual([
            ['FIGURE', true],
            ['FIGURE', true],
        ])
    })

    test('같은 문구로 다시 그리면 이미 불러온 그림을 새로 만들지 않는다', () => {
        const { container, rerender } = renderBody(`![강](${OTHER_IMAGE})\n\n글`)
        const image = container.querySelector('img')

        rerender(<div>{renderMarkdown(`![강](${OTHER_IMAGE})\n\n글을 고쳤다`, { labels: { ...LABELS } }).content}</div>)

        expect(container.querySelector('img') === image).toBe(true)
        expect(container.textContent).toContain('글을 고쳤다')
    })
})

describe('카드로 쓴 인용', () => {
    test('제목, 설명, 출처가 있는 카드가 된다', () => {
        const { container } = renderBody('> [기사 \\[1\\]](https://example.com/news?id=1 "bookmark")\n>\n> 첫 줄\n> 둘째 줄')
        const card = screen.getByRole('link', { name: /기사 \[1\]/ })
        expect([card.getAttribute('href'), card.getAttribute('target'), card.textContent]).toEqual([
            'https://example.com/news?id=1',
            '_blank',
            '기사 [1]첫 줄 둘째 줄example.com/news',
        ])
        expect(container.querySelector('blockquote')).toBeNull()
    })

    test('다른 글이 더 있거나 갈 수 없는 주소면 보통 인용이다', () => {
        const quotes = [
            '> [기사](https://example.com/a "bookmark")\n>\n> 하나\n>\n> 둘',
            '> [기사](/a "bookmark")',
            '> [기사](javascript:alert(1) "bookmark")',
            '> [기사](https://example.com/a)',
        ]
        const { container } = renderBody(quotes.join('\n\n---\n\n'))
        expect(container.querySelectorAll('blockquote')).toHaveLength(quotes.length)
        expect(container.querySelectorAll('[data-slot=bookmark-card]')).toHaveLength(0)
    })
})
