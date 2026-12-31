import { afterEach, describe, expect, test } from 'bun:test'
import { cleanup, render, screen, within } from '@testing-library/react'
import type { PublicNode } from '@entities/memo/publication/public-page.schema'
import { listHeadings } from '@features/memo/public-body/list-headings'
import { PublicBody } from '@features/memo/public-body/public-body'

const LABELS = {
    unnamed: '새 메모',
    file: '파일',
    picture: '사진',
    drawing: '그림',
    video: '영상',
    audio: '소리',
    contents: '목차',
    getCheckbox: (text: string) => `완료: ${text}`,
}

const write = (text: string, marks?: PublicNode['marks']): PublicNode => ({ type: 'text', text, marks })
const paragraph = (...content: PublicNode[]): PublicNode => ({ type: 'paragraph', content })
const heading = (id: string, level: number, text: string): PublicNode => ({ type: 'heading', attrs: { id, level }, content: [write(text)] })

const show = (...nodes: PublicNode[]) =>
    render(<PublicBody nodes={nodes} slug='weekly-notes' headings={listHeadings(nodes)} labels={LABELS} renderViews={() => null} />).container

afterEach(cleanup)

describe('배포한 메모의 본문', () => {
    test('글자 모양과 링크를 그린다', () => {
        show(
            paragraph(
                write('굵게', [{ type: 'bold' }]),
                write('숙소', [{ type: 'link', attrs: { href: '/app/p/hotels?in=all' } }]),
                write('지도', [{ type: 'link', attrs: { href: 'https://example.com/map' } }]),
                { type: 'pageMention', attrs: { pageId: 'trip', title: '제주 3일' } },
                { type: 'tag', attrs: { name: '여행' } },
            ),
        )
        expect(screen.getByText('굵게').tagName).toBe('STRONG')
        expect(screen.getByRole('link', { name: '숙소' }).getAttribute('href')).toBe('/p/weekly-notes/hotels')
        expect(screen.getByRole('link', { name: '제주 3일' }).getAttribute('href')).toBe('/p/weekly-notes/trip')
        const outside = screen.getByRole('link', { name: '지도' })
        expect([outside.getAttribute('target'), outside.getAttribute('rel')]).toEqual(['_blank', 'noopener noreferrer nofollow'])
        expect(screen.getByText('#여행')).toBeTruthy()
    })

    test('실행되는 주소는 링크로 만들지 않는다', () => {
        const container = show(
            paragraph(write('눌러 보세요', [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }])),
            { type: 'bookmark', attrs: { url: 'javascript:alert(1)', title: '나쁜 것' } },
            { type: 'image', attrs: { url: 'data:text/html,x' } },
        )
        expect(container.querySelector('a')).toBeNull()
        expect(container.textContent).toBe('눌러 보세요')
    })

    test('북마크는 제목, 설명, 주소가 있는 카드로 그린다', () => {
        show({ type: 'bookmark', attrs: { url: 'https://example.com/hills', title: '한국의 산', description: '이름과 높이' } })
        const card = screen.getByRole('link')
        expect([card.getAttribute('href'), card.getAttribute('rel')]).toEqual(['https://example.com/hills', 'noopener noreferrer nofollow'])
        expect(card.textContent).toBe('한국의 산이름과 높이example.com/hills')
    })

    test('목록, 체크, 접는 글, 표를 그린다', () => {
        const container = show(
            { type: 'taskList', content: [{ type: 'taskItem', attrs: { checked: true }, content: [paragraph(write('예약'))] }] },
            {
                type: 'details',
                content: [
                    { type: 'detailsSummary', content: [write('비용')] },
                    { type: 'detailsContent', content: [paragraph(write('27,500'))] },
                ],
            },
            {
                type: 'table',
                content: [
                    {
                        type: 'tableRow',
                        content: [
                            { type: 'tableHeader', content: [paragraph(write('이름'))] },
                            { type: 'tableCell', attrs: { colspan: 2 }, content: [paragraph(write('값'))] },
                        ],
                    },
                ],
            },
            { type: 'codeBlock', content: [write('bun test')] },
            { type: 'somethingNew', content: [write('모르는 것')] },
        )
        expect(screen.getByRole('checkbox', { name: '완료: 예약' }).getAttribute('aria-checked')).toBe('true')
        expect(container.querySelector('details')?.textContent).toBe('비용27,500')
        expect(within(screen.getByRole('table')).getByRole('cell').getAttribute('colspan')).toBe('2')
        expect(container.querySelector('pre')?.textContent).toBe('bun test')
        expect(container.textContent).not.toContain('모르는 것')
    })

    test('그림과 파일은 배포한 주소에서 읽는다', () => {
        show(
            { type: 'image', attrs: { fileId: 'photo', caption: '숙소 앞', width: 0.5 } },
            { type: 'file', attrs: { fileId: 'report', name: '화면 흐름.pdf' } },
            { type: 'childPage', attrs: { pageId: 'below', title: '아래 메모' } },
        )
        expect(screen.getByRole('img', { name: '숙소 앞' }).getAttribute('src')).toEndWith('/api/memo/public/weekly-notes/files/photo')
        expect(screen.getByRole('link', { name: '화면 흐름.pdf' }).getAttribute('href')).toEndWith('/api/memo/public/weekly-notes/files/report')
        expect(screen.getByRole('link', { name: '아래 메모' }).getAttribute('href')).toBe('/p/weekly-notes/below')
    })

    test('목차에는 이름이 있는 큰 제목 세 가지만 넣는다', () => {
        const nodes = [
            heading('one', 1, '첫째'),
            heading('empty', 2, ' '),
            { type: 'columnList', content: [{ type: 'column', content: [heading('two', 2, '둘째')] }] },
            heading('four', 4, '넷째'),
        ]
        expect(listHeadings(nodes)).toEqual([
            { id: 'one', level: 1, text: '첫째' },
            { id: 'two', level: 2, text: '둘째' },
        ])
        show(...nodes, { type: 'tableOfContents' })
        const contents = screen.getByRole('navigation', { name: '목차' })
        expect(
            within(contents)
                .getAllByRole('link')
                .map((link) => link.getAttribute('href')),
        ).toEqual(['#one', '#two'])
    })

    test('수식, 색이 있는 코드, 넣은 화면, 쓰는 방향을 그린다', () => {
        const container = show(
            { ...paragraph(write('שלום'), { type: 'inlineMath', attrs: { latex: 'x^2' } }), attrs: { dir: 'rtl' } },
            { type: 'blockMath', attrs: { latex: '\\frac{1}{2}' } },
            { type: 'codeBlock', attrs: { language: 'ts', isWrapped: true, caption: '첫 줄' }, content: [write('const a = 1')] },
            { type: 'embed', attrs: { url: 'https://vimeo.com/76979871', height: 5000 } },
            { type: 'embed', attrs: { url: 'https://example.com/a' } },
        )
        expect(container.querySelector('p')?.getAttribute('dir')).toBe('rtl')
        expect(container.querySelectorAll('.katex')).toHaveLength(2)
        expect(container.querySelector('.hljs-keyword')?.textContent).toBe('const')
        expect(container.querySelector('pre')?.classList.contains('is-wrapped')).toBe(true)
        expect(screen.getByText('첫 줄')).toBeTruthy()
        const frame = container.querySelector('iframe')
        expect([frame?.getAttribute('src'), frame?.style.height]).toEqual(['https://player.vimeo.com/video/76979871?dnt=1', '1200px'])
        expect(screen.getByRole('link', { name: 'example.com/a' }).getAttribute('href')).toBe('https://example.com/a')
    })

    test('수식은 링크나 다른 페이지의 그림을 넣지 못한다', () => {
        const container = show({ type: 'blockMath', attrs: { latex: '\\href{javascript:alert(1)}{x} \\includegraphics{https://example.com/a.png}' } })
        expect(container.querySelector('a, img')).toBeNull()
    })
})
