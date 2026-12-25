import { describe, expect, test } from 'bun:test'
import type { ArticleListFilter } from '@entities/trender/article/article.query'
import { setUpFakeHub, TIMESTAMP, VISITOR_ADDRESS } from '@tests/support/fake-hub'

const { getArticle, getArticleListState, getArticles, getArticleSourceOptions, getArticleSummary } = await import('@entities/trender/article/article')
const { articleListQueryOptions } = await import('@entities/trender/article/article.query')

const hub = setUpFakeHub()

const ARTICLE = { id: 1, title: '첫 기사', sourceValue: 'https://openai.com/news/rss.xml', vendor: null, publishedAt: TIMESTAMP }
const DETAIL = { id: 7, title: '기사', content: null, url: 'https://example.test/7', vendor: 'google', publishedAt: null, keywords: ['AI'] }

describe('기사 목록', () => {
    test('첫 쪽을 브라우저와 같은 키와 모양으로 넘기고 60초 저장한다', async () => {
        const page = { articles: [ARTICLE], nextCursor: '1798120800000_1' }
        const filter = { lang: 'ja', period: '3d', sourceIds: [1, 5], q: '' } satisfies ArticleListFilter
        hub.answer(page)

        const { queries } = await getArticleListState(filter)

        expect(queries).toHaveLength(1)
        expect(queries[0]?.queryKey).toEqual(articleListQueryOptions(filter).queryKey)
        expect(queries[0]?.state.data).toEqual({ pages: [page], pageParams: [''] })
        expect(hub.requests).toEqual([{ method: 'GET', url: '/api/trender/articles?lang=ja&period=3d&sourceIds=1%2C5', cookie: null, visitor: null }])
        expect(hub.readFetchOptions()).toMatchObject({ next: { tags: ['articles'], revalidate: 60 } })
    })

    test('검색은 방문자 주소와 함께 저장하지 않고 한 번만 보낸다', async () => {
        hub.reject('RATE_LIMIT_EXCEEDED', 429)

        await expect(getArticleListState({ vendor: 'openai', q: ' GPT ' })).rejects.toMatchObject({ status: 429 })
        expect(hub.requests).toEqual([{ method: 'GET', url: '/api/trender/articles?vendor=openai&q=GPT', cookie: null, visitor: VISITOR_ADDRESS }])
        expect(hub.readFetchOptions()).toMatchObject({ cache: 'no-store' })
    })

    test('홈은 정한 수만큼 받는다', async () => {
        hub.answer({ articles: [ARTICLE], nextCursor: null })

        expect(await getArticles({ lang: 'ko' }, 7)).toEqual([{ ...ARTICLE, vendor: null }])
        expect(hub.requests[0]?.url).toBe('/api/trender/articles?lang=ko&limit=7')
    })

    test.each([
        ['A &amp; B', 'A & B'],
        ['&amp;lt;b&amp;gt;', '&lt;b&gt;'],
        ['깨진 &#x110000; 제목', '깨진 &#x110000; 제목'],
    ])('제목 %p 의 문자 참조를 한 번만 푼다', async (title, expected) => {
        hub.answer({ articles: [{ ...ARTICLE, title }], nextCursor: null })

        expect((await getArticles({ lang: 'ko' }, 1))[0]?.title).toBe(expected)
    })
})

describe('소스와 요약', () => {
    test('이름이 같은 소스를 선택지 하나로 묶는다', async () => {
        hub.answer([
            { id: 6, value: 'https://www.aitimes.com/rss/allArticle.xml' },
            { id: 1, value: 'qiita:tag:ai' },
            { id: 5, value: 'qiita:tag:llm' },
        ])

        expect(await getArticleSourceOptions('ja')).toEqual([
            { value: '6', label: 'AI타임스' },
            { value: '1,5', label: 'Qiita' },
        ])
        expect(hub.requests[0]?.url).toBe('/api/trender/sources?lang=ja')
        expect(hub.readFetchOptions()).toMatchObject({ next: { tags: ['articles'], revalidate: 60 } })
    })

    test('기사가 없는 요약도 읽는다', async () => {
        const summary = { days: 7, lastFetchedAt: null, vendorCounts: [] }
        hub.answer(summary)

        expect(await getArticleSummary()).toEqual(summary)
        expect(hub.readFetchOptions()).toMatchObject({ next: { tags: ['articles'], revalidate: 60 } })
    })
})

describe('기사 상세', () => {
    test('자기 태그만 붙여 600초 저장한다', async () => {
        hub.answer(DETAIL)

        expect(await getArticle(7)).toMatchObject(DETAIL)
        expect(hub.requests[0]?.url).toBe('/api/trender/articles/7')
        expect(hub.readFetchOptions()).toMatchObject({ next: { tags: ['trender:article:7'], revalidate: 600 } })
    })

    test('없는 기사는 null 이다', async () => {
        hub.reject('TRENDER_ARTICLE_NOT_FOUND', 404)

        expect(await getArticle(8)).toBeNull()
    })
})
