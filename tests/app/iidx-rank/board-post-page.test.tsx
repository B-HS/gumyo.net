import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import type { FC, PropsWithChildren } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ko from '@shared/iidx-rank/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { IIDX_COOKIE, stubIidxHub, VIEWER } from '@tests/support/iidx-rank/stub-iidx-hub'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const BoardPostStub: FC<PropsWithChildren<{ initialUserId: string | null }>> = ({ children, initialUserId }) => (
    <main data-viewer={initialUserId}>{children}</main>
)

mockNextIntl(ko)
mock.module('@widgets/iidx-rank/board-post/board-post', () => ({ BoardPost: BoardPostStub }))
mock.module('@widgets/iidx-rank/board-post/board-comments', () => ({ BoardComments: () => null }))

const { default: BoardPostPage, generateMetadata } = await import('@app/sites/iidx-rank/[locale]/(shell)/board/[postId]/page')

const POST_ID = '11111111-1111-4111-8111-111111111111'
const MISSING_ID = '22222222-2222-4222-8222-222222222222'
const CREATED_AT = '2026-12-24T19:56:04.326Z'
const SESSION_PATH = '/auth/get-session'
const POST_PATH = `/board/posts/${POST_ID}`

const createRoute = (postId: string) => ({ params: Promise.resolve({ locale: 'ko', postId }), searchParams: Promise.resolve({}) })
const createPost = (node: object) => ({
    id: POST_ID,
    kind: 'general',
    title: '글  제목',
    author: { handle: 'player', name: '홍길동', avatarUrl: null, isPublic: true },
    commentCount: 0,
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
    content: { type: 'doc', content: [node] },
    canEdit: false,
    canDelete: false,
})
const stubPost = (node: object) =>
    stubIidxHub({ [SESSION_PATH]: () => Response.json({ user: VIEWER }), [POST_PATH]: () => createDataResponse(createPost(node)) })
const QueryWrapper = createQueryWrapper(new QueryClient())
const renderPage = async () => renderToStaticMarkup(<QueryWrapper>{await BoardPostPage(createRoute(POST_ID))}</QueryWrapper>)

afterEach(() => {
    mock.restore()
    delete process.env.HUB_API_URL
})

test.each([MISSING_ID, 'not-an-id'])('없는 글 %s 는 404 로 답하고 색인하지 않는다', async (postId) => {
    stubIidxHub({}, { hasCookie: false })

    await expect(BoardPostPage(createRoute(postId))).rejects.toMatchObject({ digest: 'NEXT_HTTP_ERROR_FALLBACK;404' })
    expect(await generateMetadata(createRoute(postId))).toEqual({ title: ko.navigation.board, robots: { index: false, follow: true } })
})

test('글을 읽지 못한 것은 404 로 답하지 않는다', async () => {
    stubIidxHub({ [POST_PATH]: () => createErrorResponse(503, 'SERVICE_UNAVAILABLE', '점검') }, { hasCookie: false })

    await expect(BoardPostPage(createRoute(POST_ID))).rejects.toMatchObject({ status: 503 })
    await expect(generateMetadata(createRoute(POST_ID))).rejects.toMatchObject({ status: 503 })
})

test('본문을 그리고 글의 정보로 메타데이터를 만든다', async () => {
    const { readRequests } = stubPost({ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: '큰 제목' }] })

    const html = await renderPage()
    expect(html).toContain('<h2 data-level="2">큰 제목</h2>')
    expect(html).toContain(`data-viewer="${VIEWER.id}"`)
    expect(await generateMetadata(createRoute(POST_ID))).toMatchObject({
        title: '글 제목',
        description: '큰 제목',
        openGraph: { type: 'article', publishedTime: CREATED_AT, modifiedTime: CREATED_AT },
        twitter: { card: 'summary_large_image', images: [{ url: '/og' }] },
    })
    expect(
        readRequests()
            .filter(({ path }) => path === POST_PATH)
            .map(({ cookie }) => cookie),
    ).toEqual([IIDX_COOKIE, null])
})

test('본문을 읽지 못해도 화면은 서고 안내만 보인다', async () => {
    stubPost({ type: 'unknown', attrs: {} })

    expect(await renderPage()).toContain(ko.board.contentUnavailable)
    expect(await generateMetadata(createRoute(POST_ID))).toMatchObject({
        description: ko.seo.postFallbackDescription.replace('{author}', '홍길동'),
    })
})
