import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClientProvider } from '@tanstack/react-query'
import { act, render, waitFor } from '@testing-library/react'
import { createTestQueryClient } from '@tests/support/create-query-wrapper'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { createDataResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

const readSession = mock<() => Promise<Response>>()

mock.module('@entities/auth/auth-client', () => ({ authClient: createTestAuthClient(readSession) }))

const { ArticleViewedMark } = await import('@widgets/trender/article-viewed-mark/article-viewed-mark.client')

notifyManager.setScheduler(queueMicrotask)

const USER = { id: 'user-1', name: '홍길동', email: 'hong@example.com', image: null, role: 'user' }
const SETTLE_MS = 50

const isView = ({ path }: HubCall) => path.endsWith('/view')
const createMarks = (viewedArticleIds: number[]) => ({ viewedArticleIds, bookmarkedArticleIds: [], bookmarkedReportIds: [] })

const renderMark = () =>
    render(
        <QueryClientProvider client={createTestQueryClient()}>
            <ArticleViewedMark articleId={1} />
        </QueryClientProvider>,
    )

const settle = () => act(async () => Bun.sleep(SETTLE_MS))

beforeEach(() => {
    readSession.mockReset()
    readSession.mockImplementation(async () => Response.json({ user: USER }))
})

afterEach(() => {
    mock.restore()
})

test('비로그인이면 hub 를 부르지 않는다', async () => {
    readSession.mockImplementation(async () => Response.json(null))
    const calls = stubHub(() => createDataResponse(createMarks([])))
    renderMark()
    await waitFor(() => expect(readSession).toHaveBeenCalled())
    await settle()

    expect(calls).toEqual([])
})

test('이미 읽은 기사는 다시 보내지 않는다', async () => {
    const calls = stubHub(() => createDataResponse(createMarks([1])))
    renderMark()
    await waitFor(() => expect(calls).toHaveLength(1))
    await settle()

    expect(calls.filter(isView)).toEqual([])
})

test.each([
    ['성공해도', () => createDataResponse({ viewed: true })],
    ['실패해도', () => new Response(null, { status: 500 })],
])('읽지 않은 기사는 한 번 보내고 %s 되풀이하지 않는다', async (_name, respondToView) => {
    const calls = stubHub((call) => (isView(call) ? respondToView() : createDataResponse(createMarks([]))))
    renderMark()
    await waitFor(() => expect(calls.filter(isView)).toHaveLength(1))
    await settle()

    expect(calls.filter(isView).map(({ method, path }) => [method, path])).toEqual([['PUT', '/api/trender/articles/1/view']])
})
