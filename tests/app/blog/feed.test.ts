import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { POST } from '@tests/support/post-fixture'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

const connection = mock(async () => undefined)
mock.module('next/server', () => ({ connection }))

const { GET } = await import('@app/sites/blog/feed.xml/route')

const ORIGIN = 'https://blog.gumyo.net'
const OLD = '2026-12-01T00:00:00.000Z'
const LATE = '2026-12-20T00:00:00.000Z'
const LONG_EXCERPT = `${'가'.repeat(198)}😀나다`
const LONG_DESCRIPTION = `${'가'.repeat(198)}😀…`

beforeEach(() => {
    process.env.HUB_API_URL = 'https://hub.test'
    connection.mockClear()
})

afterEach(() => {
    delete process.env.HUB_API_URL
    mock.restore()
})

const readFeed = async (posts: readonly unknown[]) => {
    const calls = stubHub(() => createDataResponse({ posts }))
    const response = await GET()

    return { calls, response, xml: await response.text() }
}

test('요청마다 최근 글 20개를 읽어 RSS 로 준다', async () => {
    const { calls, response, xml } = await readFeed([{ ...POST, title: '<첫> & 글', categoryName: 'R&D', publishedAt: OLD, updatedAt: LATE }])

    expect(connection).toHaveBeenCalledTimes(1)
    expect(calls.map(({ path }) => path)).toEqual(['/api/blog/posts/feed?limit=20'])
    expect(response.headers.get('Content-Type')).toBe('application/rss+xml; charset=utf-8')
    expect(xml).toContain('<title>&lt;첫&gt; &amp; 글</title>')
    expect(xml).toContain('<category>R&amp;D</category>')
    expect(xml).toContain(`<guid isPermaLink="true">${ORIGIN}/article/7</guid><pubDate>Tue, 01 Dec 2026 00:00:00 GMT</pubDate>`)
    expect(xml).toContain('<lastBuildDate>Sun, 20 Dec 2026 00:00:00 GMT</lastBuildDate>')
    expect(xml).toContain(`<atom:link href="${ORIGIN}/feed.xml" rel="self"`)
})

test('채널의 주소에 끝 슬래시가 없다', async () => {
    const { xml } = await readFeed([])

    expect(xml).toContain(`<link>${ORIGIN}</link>`)
    expect(xml).not.toContain('lastBuildDate')
})

test('설명문을 글자 단위로 자르고 줄바꿈을 한 칸으로 줄인다', async () => {
    const { xml } = await readFeed([
        { ...POST, excerpt: LONG_EXCERPT },
        { ...POST, excerpt: '첫 줄\n\n둘째 줄' },
    ])

    expect(xml).toContain(`<description>${LONG_DESCRIPTION}</description>`)
    expect(xml).toContain('<description>첫 줄 둘째 줄</description>')
})
