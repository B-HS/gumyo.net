import { expect, test } from 'bun:test'
import { parseFeed } from '@scripts/trender/feed'

const FEED_URL = 'https://example.com/feed.xml'

const createRss = (item: string) =>
    `<?xml version="1.0"?><rss version="2.0" xmlns:content="c" xmlns:dc="d"><channel><title>채널</title><item>${item}</item></channel></rss>`

test('RSS 의 글을 읽는다', () => {
    const item =
        '<title>제목</title><link>https://example.com/1</link><pubDate>Wed, 01 Jul 2026 07:00:00 GMT</pubDate><description>요약</description><content:encoded><![CDATA[<p>본문</p>]]></content:encoded>'
    expect(parseFeed(createRss(item), FEED_URL)).toEqual([
        {
            url: 'https://example.com/1',
            title: '제목',
            published: 'Wed, 01 Jul 2026 07:00:00 GMT',
            summary: '요약',
            content: '<p>본문</p>',
        },
    ])
})

test('Atom 은 글의 주소를 고르고 발행 시각을 수정 시각보다 먼저 쓴다', () => {
    const xml =
        '<feed xmlns="a"><entry><title type="html">제목</title><link rel="self" href="/self"/><link rel="alternate" href="/post"/><updated>2026-07-02T00:00:00Z</updated><published>2026-07-01T00:00:00Z</published><content type="xhtml"><div><p>본문</p></div></content></entry></feed>'
    expect(parseFeed(xml, FEED_URL)).toEqual([
        {
            url: 'https://example.com/post',
            title: '제목',
            published: '2026-07-01T00:00:00Z',
            summary: null,
            content: '<div><p>본문</p></div>',
        },
    ])
})

test('RDF 의 dc:date 를 읽는다', () => {
    const xml =
        '<rdf:RDF xmlns:rdf="r" xmlns:dc="d"><channel><title>채널</title></channel><item><title>&#x306F;&#x3066;</title><link>https://example.com/1</link><dc:date>2026-06-22T04:16:12Z</dc:date></item></rdf:RDF>'
    expect(parseFeed(xml, FEED_URL)).toMatchObject([{ title: 'はて', published: '2026-06-22T04:16:12Z', content: null }])
})

test('두 겹인 제목은 한 겹만 푼다', () => {
    const [entry] = parseFeed(createRss('<title>A &amp;amp; B</title><link>https://example.com/1</link>'), FEED_URL)
    expect(entry?.title).toBe('A &amp; B')
})

test('두 번 이스케이프된 본문은 HTML 로 되돌린다', () => {
    const body = '<![CDATA[<![CDATA[&lt;p&gt;본문 &lt;strong&gt;굵게&lt;/strong&gt;&lt;/p&gt;]]>'
    const [entry] = parseFeed(createRss(`<title>t</title><link>https://example.com/1</link><content:encoded>${body}</content:encoded>`), FEED_URL)
    expect(entry?.content).toBe('<p>본문 <strong>굵게</strong></p>')
})

test('글이 없는 피드는 빈 배열이고, 피드가 아니면 실패다', () => {
    expect(parseFeed('<rss><channel></channel></rss>', FEED_URL)).toEqual([])
    for (const text of ['<!doctype html><html><body>차단</body></html>', '', '{"error":1}']) {
        expect(() => parseFeed(text, FEED_URL)).toThrow('피드가 아니다')
    }
})

test('주소가 없는 글은 뺀다', () => {
    expect(parseFeed(createRss('<title>제목</title>'), FEED_URL)).toEqual([])
})
