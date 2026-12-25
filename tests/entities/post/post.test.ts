import { describe, expect, test } from 'bun:test'
import { PAGINATION, setUpFakeHub, VISITOR_ADDRESS } from '@tests/support/fake-hub'
import { POST, POST_DETAIL, POST_FACETS } from '@tests/support/post-fixture'

const { getPostDetail, getPostFacets, getPostFeed, getPostList } = await import('@entities/post/post')

const hub = setUpFakeHub()

describe('공개 글 목록', () => {
    test('조건을 이전과 같은 쿼리로 보내고 posts 태그로 캐시한다', async () => {
        hub.answerPage([POST])
        const query = { page: 2, limit: 24, categoryId: 5, tagId: 9, tagIds: '1,2', tagMatch: 'all', isNotice: 'false' } as const

        expect(await getPostList(query)).toEqual({ data: [POST], pagination: PAGINATION })
        expect(hub.requests).toEqual([
            {
                method: 'GET',
                url: '/api/blog/posts?page=2&limit=24&view=summary&categoryId=5&tagId=9&tagIds=1%2C2&tagMatch=all&isNotice=false',
                cookie: null,
                visitor: null,
            },
        ])
        expect(hub.readFetchOptions()).toMatchObject({ next: { tags: ['posts'] } })
    })

    test('관리자 조건은 변수에 담아 넘겨도 hub 로 가지 않는다', async () => {
        hub.answerPage([])
        const query = { page: 1, status: 'draft', isPublished: 'false', isHide: 'true' }
        await getPostList(query)

        expect(hub.requests[0]?.url).toBe('/api/blog/posts?page=1&view=summary')
    })

    test('검색은 앞뒤 공백을 빼고 방문자 주소와 함께 캐시 없이 보낸다', async () => {
        const found = { ...POST, match: { in: 'body', excerpt: '앞 bun test 뒤' } }
        hub.answerPage([found])
        expect(await getPostList({ keyword: ' bun test ' })).toMatchObject({ data: [found] })

        expect(hub.requests).toEqual([
            { method: 'GET', url: '/api/blog/posts?view=summary&keyword=bun+test', cookie: null, visitor: VISITOR_ADDRESS },
        ])
        expect(hub.readFetchOptions()).toMatchObject({ cache: 'no-store' })
    })

    test.each(['', '   '])('검색어 %p 는 검색이 아니다', async (keyword) => {
        hub.answerPage([])
        await getPostList({ keyword })

        expect(hub.requests[0]).toMatchObject({ url: '/api/blog/posts?view=summary', visitor: null })
        expect(hub.readFetchOptions()).toMatchObject({ next: { tags: ['posts'] } })
    })

    test('검색 한도를 넘으면 상태 429 로 가릴 수 있다', async () => {
        hub.reject('RATE_LIMIT_EXCEEDED', 429)

        await expect(getPostList({ keyword: 'bun' })).rejects.toMatchObject({ code: 'RATE_LIMIT_EXCEEDED', status: 429 })
    })
})

describe('조건별 글 수', () => {
    test('목록과 같은 조건을 쿠키 없이 보내고 글, 카테고리, 태그가 바뀌면 다시 받는다', async () => {
        hub.answer(POST_FACETS)

        expect(await getPostFacets({ categoryId: 5, tagIds: '1,2', tagMatch: 'all', isNotice: 'false' })).toEqual(POST_FACETS)
        expect(hub.requests).toEqual([
            {
                method: 'GET',
                url: '/api/blog/posts/facets?categoryId=5&tagIds=1%2C2&tagMatch=all&isNotice=false',
                cookie: null,
                visitor: null,
            },
        ])
        expect(hub.readFetchOptions()).toMatchObject({ next: { tags: ['posts', 'categories', 'tags'] } })
    })

    test('검색어가 있으면 방문자 주소와 함께 캐시 없이 보낸다', async () => {
        hub.answer(POST_FACETS)
        await getPostFacets({ keyword: ' bun ' })

        expect(hub.requests[0]).toMatchObject({ url: '/api/blog/posts/facets?keyword=bun', cookie: null, visitor: VISITOR_ADDRESS })
        expect(hub.readFetchOptions()).toMatchObject({ cache: 'no-store' })
    })
})

describe('글 한 건과 피드', () => {
    test('글은 조회수를 세지 않고 받아 목록과 그 글의 태그로 캐시한다', async () => {
        const detail = {
            post: POST_DETAIL,
            prev: null,
            next: { postId: 8, title: '다음', categoryId: 1, categoryName: '개발', publishedAt: POST.createdAt },
        }
        hub.answer(detail)

        expect(await getPostDetail(7)).toEqual(detail)
        expect(hub.requests[0]?.url).toBe('/api/blog/posts/7?track=false')
        expect(hub.readFetchOptions()).toMatchObject({ next: { tags: ['posts', 'post:7'] } })
    })

    test('첫 글에는 이전 글이, 최신 글에는 다음 글이 없다', async () => {
        const detail = { post: POST_DETAIL, prev: null, next: null }
        hub.answer(detail)

        expect(await getPostDetail(7)).toEqual(detail)
    })

    test('없는 글은 null 이다', async () => {
        hub.reject('BLOG_POST_NOT_FOUND', 404)

        expect(await getPostDetail(7)).toBeNull()
    })

    test('피드는 배열만 돌려주고 개수를 넘길 수 있다', async () => {
        const { postId, title, excerpt, categoryId, categoryName, tags, updatedAt, publishedAt } = POST
        hub.answer({ posts: [POST] })

        expect(await getPostFeed(5)).toEqual([{ postId, title, excerpt, categoryId, categoryName, tags, updatedAt, publishedAt: publishedAt ?? '' }])
        await getPostFeed()
        expect(hub.requests.map(({ url }) => url)).toEqual(['/api/blog/posts/feed?limit=5', '/api/blog/posts/feed'])
        expect(hub.readFetchOptions()).toMatchObject({ next: { tags: ['posts'] } })
    })
})
