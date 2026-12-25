import { afterAll, beforeAll, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import type { FC, PropsWithChildren } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ko from '@shared/iidx-rank/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setFixedEnv } from '@tests/support/iidx-rank/fixed-env'
import { mockNextIntl } from '@tests/support/next-intl'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { createTestDb } = await import('@tests/support/iidx-rank/create-test-db')
const { createUserRows, USER_A } = await import('@tests/support/iidx-rank/create-user-rows')
const { db, url, close } = await createTestDb()
setFixedEnv({ IIDX_DATABASE_URL: url })

const BoardPostStub: FC<PropsWithChildren> = ({ children }) => <main>{children}</main>

mockNextIntl(ko)
mock.module('@entities/iidx-rank/auth/auth.server', () => ({ getSession: async () => null }))
mock.module('@widgets/iidx-rank/board-post/board-post', () => ({ BoardPost: BoardPostStub }))
mock.module('@widgets/iidx-rank/board-post/board-comments', () => ({ BoardComments: () => null }))

const { default: BoardPostPage, generateMetadata } = await import('@app/sites/iidx-rank/[locale]/(shell)/board/[postId]/page')
const { ensureUserProfile } = await import('@entities/iidx-rank/profile/user-summary.server')
const { getDb } = await import('@shared/iidx-rank/server/db/get-db')
const { boardPost } = await import('@shared/iidx-rank/server/db/board-schema')

const POST_ID = '11111111-1111-4111-8111-111111111111'
const MISSING_ID = '22222222-2222-4222-8222-222222222222'
const CREATED_AT = '2026-12-24T19:56:04.326Z'

const createRoute = (postId: string) => ({ params: Promise.resolve({ locale: 'ko', postId }), searchParams: Promise.resolve({}) })
const createPost = (node: object) =>
    db.insert(boardPost).values({
        id: POST_ID,
        authorId: USER_A,
        kind: 'general',
        title: '글  제목',
        content: JSON.stringify({ type: 'doc', content: [node] }),
        createdAt: CREATED_AT,
        updatedAt: CREATED_AT,
    })
const QueryWrapper = createQueryWrapper(new QueryClient())
const renderPage = async () => renderToStaticMarkup(<QueryWrapper>{await BoardPostPage(createRoute(POST_ID))}</QueryWrapper>)

beforeAll(async () => {
    await createUserRows(db)
    await ensureUserProfile(USER_A)
})
beforeEach(async () => {
    await db.delete(boardPost)
})
afterAll(() => {
    getDb().$client.close()
    close()
})

test.each([MISSING_ID, 'not-an-id'])('없는 글 %s 는 404 로 답하고 색인하지 않는다', async (postId) => {
    await expect(BoardPostPage(createRoute(postId))).rejects.toMatchObject({ digest: 'NEXT_HTTP_ERROR_FALLBACK;404' })
    expect(await generateMetadata(createRoute(postId))).toEqual({ title: ko.navigation.board, robots: { index: false, follow: true } })
})

test('본문을 그리고 글의 정보로 메타데이터를 만든다', async () => {
    await createPost({ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: '큰 제목' }] })

    expect(await renderPage()).toContain('<h2 data-level="2">큰 제목</h2>')
    expect(await generateMetadata(createRoute(POST_ID))).toMatchObject({
        title: '글 제목',
        description: '큰 제목',
        openGraph: { type: 'article', publishedTime: CREATED_AT, modifiedTime: CREATED_AT },
        twitter: { card: 'summary' },
    })
})

test('본문을 읽지 못해도 화면은 서고 안내만 보인다', async () => {
    await createPost({ type: 'unknown', attrs: {} })

    expect(await renderPage()).toContain(ko.board.contentUnavailable)
    expect(await generateMetadata(createRoute(POST_ID))).toMatchObject({
        description: ko.seo.postFallbackDescription.replace('{author}', '홍길동'),
    })
})
