import { describe, expect, test } from 'bun:test'
import { TAG_ERROR_CODE } from '@entities/tag/tag.schema'
import { LOGIN_COOKIE, setUpFakeHub } from '@tests/support/fake-hub'

const { getAdminTagList, getTagList } = await import('@entities/tag/tag')
const { createTagAction, deleteTagAction, renameTagAction } = await import('@entities/tag/tag.action')

const hub = setUpFakeHub()

const TAGS = [{ tagId: 3, tag: 'bun', postCount: 0 }]

describe('태그 조회', () => {
    test('공개 목록은 캐시하고 관리자 목록은 같은 주소를 쿠키와 함께 부른다', async () => {
        hub.answer({ tags: TAGS })

        expect(await getTagList()).toEqual(TAGS)
        expect(hub.readFetchOptions()).toMatchObject({ next: { tags: ['tags'] } })
        expect(await getAdminTagList()).toEqual(TAGS)
        expect(hub.readFetchOptions()).toMatchObject({ cache: 'no-store' })
        expect(hub.requests.map(({ url, cookie }) => [url, cookie])).toEqual([
            ['/api/blog/tags', null],
            ['/api/blog/tags', LOGIN_COOKIE],
        ])
    })
})

describe('태그 변경', () => {
    test('이름의 앞뒤 공백을 빼고 만들고 태그 목록을 비운다', async () => {
        hub.answer({ tagId: 3, tag: 'bun' })

        expect(await createTagAction(' bun ')).toEqual({ success: true, data: { tagId: 3, tag: 'bun' } })
        expect(hub.requests[0]).toMatchObject({ method: 'POST', url: '/api/blog/tags', body: { tag: 'bun' } })
        expect(hub.readExpiredTags()).toEqual(['tags'])
    })

    test('이름은 255자까지 받는다', async () => {
        hub.answer({ tagId: 3, tag: 'bun' })

        expect(await createTagAction('a'.repeat(255))).toMatchObject({ success: true })
    })

    test.each(['', 'a'.repeat(256)])('비었거나 긴 이름은 보내지 않는다', async (name) => {
        expect(await createTagAction(name)).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } })
        expect(hub.requests).toEqual([])
    })

    test('이름은 글에도 붙어 나오므로 바꾸면 글 캐시까지 비운다', async () => {
        hub.answer({ tagId: 3, tag: 'deno' })

        expect(await renameTagAction(3, ' deno ')).toEqual({ success: true, data: { tagId: 3, tag: 'deno' } })
        expect(hub.requests[0]).toMatchObject({ method: 'PATCH', url: '/api/blog/admin/tags/3', body: { tag: 'deno' } })
        expect(hub.readExpiredTags()).toEqual(['tags', 'posts'])
    })

    test('이미 있는 이름으로 바꾸면 코드를 돌려주고 캐시를 비우지 않는다', async () => {
        hub.reject('BLOG_TAG_DUPLICATE', 409)

        expect(await renameTagAction(3, 'deno')).toMatchObject({ success: false, error: { code: TAG_ERROR_CODE.DUPLICATE } })
        expect(hub.readExpiredTags()).toEqual([])
    })

    test('지우면 글에서도 빠지므로 글 캐시까지 비운다', async () => {
        hub.answer({ tagId: 3, removedFromPosts: 2 })

        expect(await deleteTagAction(3)).toEqual({ success: true, data: { tagId: 3, removedFromPosts: 2 } })
        expect(hub.requests[0]).toMatchObject({ method: 'DELETE', url: '/api/blog/admin/tags/3' })
        expect(hub.readExpiredTags()).toEqual(['tags', 'posts'])
    })
})
