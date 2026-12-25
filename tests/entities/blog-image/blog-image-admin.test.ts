import { describe, expect, test } from 'bun:test'
import { LOGIN_COOKIE, PAGINATION, setUpFakeHub, TIMESTAMP } from '@tests/support/fake-hub'

const { getAdminBlogImageList } = await import('@entities/blog-image/blog-image-admin')

const hub = setUpFakeHub()

const IMAGE = {
    id: 'image-1',
    r2Key: 'images/a.webp',
    url: 'https://image.test/a.webp',
    mimeType: 'image/webp',
    sizeBytes: 1024,
    width: 640,
    height: null,
    createdAt: TIMESTAMP,
    bucket: 'blog',
    uploadedBy: { id: 'user-1', email: null },
    usedBy: { posts: [{ postId: 7, title: '첫 글', isDraft: true }], messageCount: 1 },
}

describe('관리자의 블로그 이미지 목록', () => {
    test('검색어와 쓰임을 보내고 쓰는 곳과 올린 사람을 함께 받는다', async () => {
        const images = [IMAGE, { ...IMAGE, id: 'image-2', uploadedBy: null, usedBy: { posts: [], messageCount: 0 } }]
        hub.answerPage(images)

        expect(await getAdminBlogImageList({ page: 2, q: ' a.webp ', usage: 'unused' })).toEqual({ data: images, pagination: PAGINATION })
        expect(hub.requests[0]).toMatchObject({ url: '/api/blog/admin/images?page=2&q=a.webp&usage=unused', cookie: LOGIN_COOKIE })
        expect(hub.readFetchOptions()).toMatchObject({ cache: 'no-store' })
    })
})
