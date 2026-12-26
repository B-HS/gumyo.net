import { beforeEach, describe, expect, mock, test } from 'bun:test'
import type { PostDetail } from '@entities/trip/community/community.type'
import { ApiError } from '@shared/api/api-error'
import en from '@shared/trip/messages/en.json'
import { mockNextIntl } from '@tests/support/next-intl'
import { HUB_POST_DETAIL as POST } from '@tests/support/trip/hub-community'

const getPostDetail = mock<(postId: string) => Promise<PostDetail | null>>()
const countPostView = mock<(postId: string) => Promise<void>>(async () => {})
const prefetchComments = mock(async () => {})
const prefetchPostLike = mock(async () => {})
let session: { user: { id: string; role: string } } | null = null

mockNextIntl(en, 'en')
mock.module('@entities/trip/auth/session.server', () => ({ getServerSession: async () => session }))
mock.module('@entities/trip/community/community.server', () => ({ countPostView, getPostDetail }))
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
    getPostDetail.mockReset()
    getPostDetail.mockResolvedValue(POST)
    countPostView.mockClear()
})

describe('PostPage', () => {
    test('메타데이터는 조회 수를 올리지 않고 화면은 한 번 올린다', async () => {
        expect(await generateMetadata(createProps())).toMatchObject({
            title: POST.title,
            description: POST.excerpt,
            openGraph: { type: 'article', url: expect.stringMatching(new RegExp(`/en/boards/free/${POST.id}$`)) },
        })
        expect(countPostView).not.toHaveBeenCalled()

        await PostPage(createProps())
        expect(countPostView.mock.calls).toEqual([[POST.id]])
    })

    test('글쓴이가 보면 조회 수를 세지 않는다', async () => {
        session = { user: { id: POST.author.id, role: 'user' } }
        await PostPage(createProps())

        expect(countPostView).not.toHaveBeenCalled()
        expect(prefetchComments).toHaveBeenLastCalledWith(expect.anything(), POST.id)
    })

    test('hub 가 답하지 않으면 404 로 바꾸지 않는다', async () => {
        getPostDetail.mockRejectedValue(new ApiError('SERVICE_UNAVAILABLE', 'error.internal', { status: 503 }))

        await expect(PostPage(createProps())).rejects.toMatchObject({ status: 503 })
        await expect(generateMetadata(createProps())).rejects.toMatchObject({ status: 503 })
    })

    test.each([
        ['없는 글', 'free', null],
        ['다른 게시판의 주소', 'qna', POST],
    ])('%s 은 404 이고 조회 수를 올리지 않으며 색인하지 않는다', async (_, key, post) => {
        getPostDetail.mockResolvedValue(post)

        await expect(PostPage(createProps(key))).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404')
        expect(countPostView).not.toHaveBeenCalled()
        expect(await generateMetadata(createProps(key))).toMatchObject({
            title: en.metadata.postNotFound.title,
            robots: { index: false, follow: false },
        })
    })
})
