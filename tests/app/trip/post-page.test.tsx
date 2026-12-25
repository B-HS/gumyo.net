import { beforeEach, describe, expect, mock, test } from 'bun:test'
import type { PostDetail } from '@entities/trip/community/community.type'
import en from '@shared/trip/messages/en.json'
import { mockNextIntl } from '@tests/support/next-intl'
import { MOCK_POST } from '@tests/support/trip/community-repository-mock'

const POST: PostDetail = {
    ...MOCK_POST,
    body: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: '본문' }] }] },
    updatedAt: MOCK_POST.createdAt,
    board: { key: 'free', name: '자유게시판', kind: 'free' },
    trip: null,
}
const findPostDetail = mock<(postId: string, viewerId: string | null) => Promise<PostDetail | null>>()
const incrementPostView = mock<(postId: string) => Promise<void>>(async () => {})
const prefetchComments = mock(async () => {})
const prefetchPostLike = mock(async () => {})
let session: { user: { id: string; role: string } } | null = null

mockNextIntl(en, 'en')
mock.module('@entities/trip/auth/session.server', () => ({ getServerSession: async () => session }))
mock.module('@entities/trip/community/community.cache', () => ({ getPostDetail: findPostDetail }))
mock.module('@entities/trip/community/post.repository', () => ({ incrementPostView }))
mock.module('@entities/trip/community/community.prefetch', () => ({ prefetchComments, prefetchPostLike }))
mock.module('@widgets/trip/community/comments-widget', () => ({ CommentsWidget: () => null }))
mock.module('@widgets/trip/community/post-detail-widget', () => ({ PostDetailWidget: () => null }))

const { default: PostPage, generateMetadata } = await import('@app/sites/trip/[locale]/(shell)/boards/[key]/[postId]/page')

const createProps = (key = 'free') => ({
    params: Promise.resolve({ locale: 'en', key, postId: POST.id }),
    searchParams: Promise.resolve({}),
})

beforeEach(() => {
    session = null
    findPostDetail.mockReset()
    findPostDetail.mockResolvedValue(POST)
    incrementPostView.mockClear()
})

describe('PostPage', () => {
    test('메타데이터는 조회 수를 올리지 않고 화면은 한 번 올린다', async () => {
        expect(await generateMetadata(createProps())).toMatchObject({
            title: POST.title,
            description: POST.excerpt,
            openGraph: { type: 'article', url: expect.stringMatching(/\/en\/boards\/free\/post-1$/) },
        })
        expect(incrementPostView).not.toHaveBeenCalled()

        await PostPage(createProps())
        expect(incrementPostView.mock.calls).toEqual([[POST.id]])
    })

    test('글쓴이가 보면 조회 수가 오르지 않고, 차단을 거르도록 보는 사람을 넘긴다', async () => {
        session = { user: { id: POST.author.id, role: 'user' } }
        await PostPage(createProps())

        expect(incrementPostView).not.toHaveBeenCalled()
        expect(findPostDetail).toHaveBeenCalledWith(POST.id, POST.author.id)
        expect(prefetchComments).toHaveBeenLastCalledWith(expect.anything(), POST.id, POST.author.id)
    })

    test.each([
        ['없는 글', 'free', null],
        ['다른 게시판의 주소', 'qna', POST],
    ])('%s 은 404 이고 조회 수를 올리지 않으며 색인하지 않는다', async (_, key, post) => {
        findPostDetail.mockResolvedValue(post)

        await expect(PostPage(createProps(key))).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404')
        expect(incrementPostView).not.toHaveBeenCalled()
        expect(await generateMetadata(createProps(key))).toMatchObject({
            title: en.metadata.postNotFound.title,
            robots: { index: false, follow: false },
        })
    })
})
