import { afterEach, beforeEach, describe, expect, type Mock, spyOn, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { RichTextContent } from '@features/rich-text/rich-text-content'
import { EMPTY_RICH_TEXT_DOCUMENT, type RichTextDocument } from '@shared/lib/rich-text/rich-text-document'
import { FILE_POLICY, WEB_POLICY } from '@tests/support/rich-text-test-policy'

const FILE_SOURCE = '/api/files/board/0123abcd-0123-0123-0123-0123456789ab.png'
const WEB_SOURCE = 'https://cdn.example.com/a.png'
const YOUTUBE_URL = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'

const text = (value: string, marks?: RichTextDocument['marks']): RichTextDocument => ({ type: 'text', text: value, ...(marks && { marks }) })
const paragraph = (...content: RichTextDocument[]): RichTextDocument => ({ type: 'paragraph', content })
const link = (href: string) => paragraph(text('링크', [{ type: 'link', attrs: { href } }]))
const heading = (level: number) => ({ type: 'heading', attrs: { level }, content: [text('제목')] })
const image = (src: string, attrs = {}) => ({ type: 'image', attrs: { src, ...attrs } })
const youtube = (src: string, attrs = {}) => ({ type: 'youtube', attrs: { src, ...attrs } })

const renderBody = (content: RichTextDocument[], policy = WEB_POLICY) => {
    const container = document.createElement('div')
    container.innerHTML = renderToStaticMarkup(<RichTextContent content={{ type: 'doc', content }} policy={policy} />)
    return container.firstElementChild ?? container
}

let consoleError: Mock<typeof console.error>

beforeEach(() => {
    consoleError = spyOn(console, 'error')
})

afterEach(() => {
    const warnings = consoleError.mock.calls.map(([message]) => String(message))
    consoleError.mockRestore()
    expect(warnings).toEqual([])
})

describe('RichTextContent', () => {
    test('본문 스타일과 전달한 클래스를 함께 붙이고 서버에서 그려진다', () => {
        const html = renderToStaticMarkup(<RichTextContent content={EMPTY_RICH_TEXT_DOCUMENT} policy={WEB_POLICY} className='mt-4' />)

        expect(html).toBe('<div data-slot="prose" class="sp-prose prose-body min-w-0 mt-4"><p></p></div>')
    })

    test('제목은 정책의 태그와 단계로, 모르는 단계는 첫 단계로 그린다', () => {
        const getHeadings = (policy: typeof WEB_POLICY) =>
            [...renderBody([heading(2), heading(3), heading(1)], policy).children].map(
                (element) => `${element.tagName.toLowerCase()}:${element.getAttribute('data-level')}`,
            )

        expect(getHeadings(WEB_POLICY)).toEqual(['h2:2', 'h3:3', 'h2:2'])
        expect(getHeadings(FILE_POLICY)).toEqual(['h3:2', 'h4:3', 'h3:2'])
    })

    test('서식, 목록, 인용을 그대로 그린다', () => {
        const item = { type: 'listItem', content: [paragraph(text('항목'))] }
        const body = renderBody(
            [
                paragraph(text('굵게', [{ type: 'bold' }, { type: 'italic' }]), { type: 'hardBreak' }, text('밑줄', [{ type: 'underline' }])),
                { type: 'bulletList', content: [item, item] },
                { type: 'orderedList', attrs: { start: 3, type: null }, content: [item] },
                { type: 'blockquote', content: [paragraph(text('인용'))] },
            ],
            FILE_POLICY,
        )

        expect(body.querySelector('p')?.innerHTML).toBe('<strong><em>굵게</em></strong><br><u>밑줄</u>')
        expect(body.querySelectorAll('ul > li > p')).toHaveLength(2)
        expect(body.querySelector('ol')?.getAttribute('start')).toBe('3')
        expect(body.querySelector('blockquote')?.textContent).toBe('인용')
    })

    test('유튜브는 쿠키 없는 주소의 이름 있는 영상이 된다', () => {
        const player = renderBody([youtube(YOUTUBE_URL, { start: 30, width: 100, height: 100 })]).querySelector('iframe')

        expect(player?.getAttributeNames().toSorted()).toEqual(['allowfullscreen', 'height', 'src', 'title', 'width'])
        expect(player?.getAttribute('src')).toStartWith('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?')
        expect(player?.getAttribute('src')).toContain('start=30')
        expect(['title', 'width', 'height'].map((name) => player?.getAttribute(name))).toEqual(['YouTube', '640', '360'])
    })

    test('허용한 유튜브 주소가 아니면 영상만 뺀다', () => {
        const sources = ['https://evil.example.com/embed/x', 'https://www.youtube.com.evil.example.com/embed/x', 'https://www.youtube.com/feed', '']
        const body = renderBody([...sources.map((src) => youtube(src)), paragraph(text('본문'))])

        expect(body.innerHTML).toBe('<p>본문</p>')
        expect(
            renderBody([youtube('https://www.youtube.com/embed/abc')])
                .querySelector('iframe')
                ?.getAttribute('src'),
        ).toBe('https://www.youtube.com/embed/abc')
    })

    test('그림은 정책을 거치고 허용하지 않으면 그 그림만 뺀다', () => {
        const getSources = (policy: typeof WEB_POLICY) =>
            [
                ...renderBody([image(WEB_SOURCE), image(FILE_SOURCE), image('data:image/png;base64,AAAA'), image('javascript:alert(1)')], policy)
                    .children,
            ].map((frame) => frame.querySelector('img')?.getAttribute('src'))

        expect(getSources(WEB_POLICY)).toEqual([WEB_SOURCE])
        expect(getSources(FILE_POLICY)).toEqual([FILE_SOURCE])
        expect(renderBody([image('HTTPS://cdn.example.com/a.png')]).querySelector('img')).not.toBeNull()
    })

    test('그림에는 늦게 불러오기와 대체 텍스트, 저장한 크기가 있다', () => {
        const [sized, bare] = renderBody([image(WEB_SOURCE, { alt: '강둑길', width: 960, height: 540 }), image(WEB_SOURCE)]).querySelectorAll('img')

        expect(['alt', 'loading', 'width', 'height'].map((name) => sized?.getAttribute(name))).toEqual(['강둑길', 'lazy', '960', '540'])
        expect(['alt', 'width', 'height'].map((name) => bare?.getAttribute(name))).toEqual(['', null, null])
    })

    test('http 주소만 새 탭 링크가 되고 나머지는 글자만 남는다', () => {
        const body = renderBody([link('https://example.com'), link('HTTPS://example.com'), link('mailto:a@example.com'), link('javascript:alert(1)')])

        expect(body.innerHTML).toBe(
            [
                '<p><a href="https://example.com" target="_blank" rel="noopener noreferrer nofollow">링크</a></p>',
                '<p><a href="HTTPS://example.com" target="_blank" rel="noopener noreferrer nofollow">링크</a></p>',
                '<p>링크</p>',
                '<p>링크</p>',
            ].join(''),
        )
    })

    test('문서에서 온 class 는 링크와 코드 블록에 남지 않는다', () => {
        const unsafeClass = 'fixed inset-0 z-50'
        const body = renderBody([
            paragraph(text('링크', [{ type: 'link', attrs: { href: 'https://example.com', class: unsafeClass } }])),
            { type: 'codeBlock', attrs: { language: unsafeClass }, content: [text('x')] },
        ])

        expect(body.querySelector('a')?.hasAttribute('class')).toBe(false)
        expect(body.innerHTML).not.toContain(unsafeClass)
        expect(body.querySelector('[data-slot=code-block] pre')?.textContent).toContain('x')
    })

    test('코드 블록은 언어를 보이고 모르면 text 로 둔다', () => {
        const getLanguage = (language: string | null) =>
            renderBody([{ type: 'codeBlock', attrs: { language }, content: [text('const a = 1')] }]).querySelector('[data-slot=code-block] span')
                ?.textContent

        expect([getLanguage('ts'), getLanguage(null), getLanguage('a'.repeat(50))]).toEqual(['ts', 'text', 'text'])
    })

    test('글자는 이스케이프하고 스키마에 없는 노드와 서식은 내용만 남긴다', () => {
        const body = renderBody([
            paragraph(text('<script>alert(1)</script>')),
            { type: 'callout', content: [paragraph(text('안내', [{ type: 'highlight' }]))] },
        ])

        expect(body.innerHTML).toBe('<p>&lt;script&gt;alert(1)&lt;/script&gt;</p><p>안내</p>')
    })
})
