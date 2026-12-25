import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { GET } from '@app/sites/blog/md/article/[id]/route'
import { POST_DETAIL } from '@tests/support/post-fixture'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const URL = 'https://blog.gumyo.net/article/7'
const OLD = '2026-12-01T00:00:00.000Z'
const LATE = '2026-12-20T00:00:00.000Z'
const LONG_EXCERPT = `첫\n줄 ${'가'.repeat(194)}😀나다`
const LONG_DESCRIPTION = `첫 줄 ${'가'.repeat(194)}😀…`

const readMarkdown = (id: string) => GET(new Request(`${URL}.md`), { params: Promise.resolve({ id }) })

beforeEach(() => {
    process.env.HUB_API_URL = 'https://hub.test'
})

afterEach(() => {
    delete process.env.HUB_API_URL
    mock.restore()
})

test('글의 정보와 본문을 마크다운으로 준다', async () => {
    const post = { ...POST_DETAIL, title: '"첫" 글', excerpt: LONG_EXCERPT, description: '\n본문\n', publishedAt: OLD, updatedAt: LATE }
    stubHub(() => createDataResponse({ post, prev: null, next: null }))
    const response = await readMarkdown('7')

    expect(response.headers.get('Content-Type')).toBe('text/markdown; charset=utf-8')
    expect(response.headers.get('X-Robots-Tag')).toBe('noindex')
    expect(response.headers.get('Link')).toBe(`<${URL}>; rel="canonical"`)
    expect(await response.text()).toBe(
        [
            '---',
            'title: "\\"첫\\" 글"',
            `description: "${LONG_DESCRIPTION}"`,
            `published: "${OLD}"`,
            `updated: "${LATE}"`,
            `url: "${URL}"`,
            'tags: ["bun"]',
            '---',
            '',
            '# "첫" 글',
            '',
            '본문',
            '',
        ].join('\n'),
    )
})

test('숨겼거나 없는 글은 404 이고 색인하지 않는다', async () => {
    stubHub(() => createErrorResponse(404, 'BLOG_POST_NOT_FOUND', '없음'))
    const response = await readMarkdown('7')

    expect(response.status).toBe(404)
    expect(response.headers.get('X-Robots-Tag')).toBe('noindex')
})

test('글 번호가 아니면 hub 에 묻지 않고 404 다', async () => {
    const calls = stubHub(() => createErrorResponse(500, 'INTERNAL', '오류'))

    expect((await readMarkdown('041')).status).toBe(404)
    expect(calls).toEqual([])
})
