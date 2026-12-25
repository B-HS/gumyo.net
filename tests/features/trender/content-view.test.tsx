import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { ContentView } from '@features/trender/content-view/content-view'

const SOURCE_URL = 'https://source.example.test/posts/1/'

const createNestedList = (depth: number) => `${'<ul><li>'.repeat(depth)}글${'</li></ul>'.repeat(depth)}`

let nextId = 1

const renderContent = (content: string | null, props: Partial<ComponentProps<typeof ContentView>> = {}) =>
    render(<ContentView type='article' id={nextId++} content={content} sourceUrl={SOURCE_URL} {...props} />)

afterEach(() => {
    mock.restore()
})

describe('기사와 리포트의 본문', () => {
    test('HTML 본문은 정화하고 상대 주소를 원문 기준으로 바꾼다', () => {
        const { container } = renderContent('<p>글 <a href="../2">다음</a></p><img src="/a.png" onerror="alert(1)"><script>alert(1)</script>')

        expect(screen.getByRole('link', { name: '다음' }).getAttribute('href')).toBe('https://source.example.test/posts/2')
        expect(container.querySelector('img')?.getAttribute('src')).toContain('https://source.example.test/a.png')
        expect(container.querySelector('script, [onerror]') === null).toBe(true)
    })

    test('마크다운 본문은 태그 이름을 닮은 글자가 있어도 마크다운으로 그리고 그림 높이를 줄이지 않는다', () => {
        const { container } = renderContent('## 제목\n\n- Array<string> 을 쓴다\n\n![그림](https://images.example.test/a.png)')

        expect(screen.getByRole('heading', { level: 3 }).textContent).toContain('제목')
        expect(container.querySelector('li')?.textContent).toContain('을 쓴다')
        expect(container.querySelector('img')?.style.maxHeight).toBe('')
    })

    test('마크다운 본문의 상대 링크와 그림을 원문 기준으로 바꾸고 쪽 안의 링크는 그대로 둔다', () => {
        const { container } = renderContent('[상대](/blog/x) [쪽 안](#c) ![그림](../b.png)')
        const link = screen.getByRole('link', { name: /상대/ })

        expect(link.getAttribute('href')).toBe('https://source.example.test/blog/x')
        expect(link.getAttribute('target')).toBe('_blank')
        expect(screen.getByRole('link', { name: '쪽 안' }).getAttribute('href')).toBe('#c')
        expect(container.querySelector('img')?.getAttribute('src')).toContain('https://source.example.test/posts/b.png')
    })

    test.each([
        ['&lt;p&gt;본문 &lt;strong&gt;굵게&lt;/strong&gt;&lt;/p&gt;'],
        ['<![CDATA[&lt;p&gt;본문 &lt;strong&gt;굵게&lt;/strong&gt;&lt;/p&gt;'],
    ])('두 번 이스케이프된 채 저장된 %s 를 한 번 푼다', (content) => {
        const { container } = renderContent(content)

        expect(container.querySelector('p > strong')?.textContent).toBe('굵게')
        expect(container.textContent).toBe('본문 굵게')
    })

    test('리포트는 HTML 을 닮아도 마크다운이고 인용 링크를 남긴다', () => {
        renderContent('<b>굵게</b> [\\[#1\\]](/article/101)', { type: 'report', sourceUrl: undefined })
        expect(screen.getByRole('link', { name: '[#1]' }).getAttribute('href')).toBe('/article/101')
    })

    test.each([[null], [' \n '], ['<script>alert(1)</script>']])('본문이 %j 이면 없다고 알린다', (content) => {
        renderContent(content)
        expect(screen.queryByText('본문이 없습니다.')).not.toBeNull()
    })

    test.each([[1000], [5000]])(
        '태그가 %i겹인 본문은 안내와 원문 링크를 보이고 다시 바꾸지 않는다',
        (depth) => {
            const consoleError = spyOn(console, 'error').mockImplementation(() => undefined)
            const id = nextId
            const content = createNestedList(depth)
            renderContent(content).unmount()
            renderContent(content, { id })

            expect(screen.queryByText('본문을 표시할 수 없습니다')).not.toBeNull()
            expect(screen.getByRole('link', { name: /원문 보기/ }).getAttribute('href')).toBe(SOURCE_URL)
            expect(consoleError).toHaveBeenCalledTimes(1)
        },
        20_000,
    )

    test('style 태그의 내용을 글자로 남기지 않는다', () => {
        const { container } = renderContent('<style>.a { color: red }</style><p>본문<style>.b {}</style></p>')
        expect(container.textContent).toBe('본문')

        renderContent('<style>.a { color: red }</style><div></div>')
        expect(screen.queryByText('본문이 없습니다.')).not.toBeNull()
    })

    test('깊은 목록은 여덟 겹 뒤로 더 들여 쓰지 않는다', () => {
        const { container } = renderContent(createNestedList(10))
        const prose = container.querySelector('[data-slot=prose]')
        const variant = [...(prose?.classList ?? [])].find((name) => name.endsWith(']:ps-0')) ?? ''
        const selector = variant.slice('[&'.length, -']:ps-0'.length).replaceAll('_', ' ').trim()

        expect(prose?.querySelectorAll(selector)).toHaveLength(2)
    })

    test('100겹인 목록은 그대로 그린다', () => {
        const { container } = renderContent(createNestedList(100))
        expect(container.querySelectorAll('li')).toHaveLength(100)
    })
})
