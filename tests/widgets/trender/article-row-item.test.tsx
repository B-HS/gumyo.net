import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ArticleListItem } from '@entities/trender/article/article.schema'
import type { Marks } from '@entities/trender/mark/mark.schema'
import { createTestQueryClient } from '@tests/support/create-query-wrapper'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { createDataResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

const readSession = mock<() => Promise<Response>>()

mock.module('@entities/auth/auth-client', () => ({ authClient: createTestAuthClient(readSession) }))

const { ArticleRowItem } = await import('@widgets/trender/article-row-item/article-row-item.client')

notifyManager.setScheduler(queueMicrotask)

const USER = { id: 'user-1', name: '홍길동', email: 'hong@example.com', image: null, role: 'user' }
const MARKS: Marks = { viewedArticleIds: [2], bookmarkedArticleIds: [], bookmarkedReportIds: [] }
const IDS = [1, 2]

const createArticle = (id: number): ArticleListItem => ({ id, title: `기사 ${id}`, sourceValue: 'qiita:tag:ai', vendor: null, publishedAt: null })
const isView = ({ path }: HubCall) => path.endsWith('/view')
const respond = (call: HubCall) => createDataResponse(isView(call) ? { viewed: true } : MARKS)

const renderRows = () =>
    render(
        <QueryClientProvider client={createTestQueryClient()}>
            <ul onClick={(event) => event.preventDefault()}>
                {IDS.map((id) => (
                    <ArticleRowItem key={id} article={createArticle(id)} groupArticleIds={IDS} />
                ))}
            </ul>
        </QueryClientProvider>,
    )

const openArticle = (id: number) => act(async () => fireEvent.click(screen.getByRole('link', { name: `기사 ${id}` })))

beforeEach(() => {
    readSession.mockReset()
})

afterEach(() => {
    mock.restore()
})

describe('기사 행의 읽음', () => {
    test('비로그인이면 기사를 열어도 hub 를 부르지 않는다', async () => {
        readSession.mockImplementation(async () => Response.json(null))
        const calls = stubHub(respond)
        renderRows()
        await waitFor(() => expect(readSession).toHaveBeenCalled())
        await openArticle(1)

        expect(calls).toEqual([])
        expect(screen.queryByText('읽음')).toBeNull()
    })

    test('로그인하면 묶음에 요청 하나로 표시를 받고, 읽지 않은 기사를 열 때만 읽음을 보낸다', async () => {
        readSession.mockImplementation(async () => Response.json({ user: USER }))
        const calls = stubHub(respond)
        renderRows()
        await waitFor(() => expect(screen.getAllByText('읽음')).toHaveLength(2))
        expect(calls).toHaveLength(1)
        expect(screen.getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual(['기사 1 북마크', '기사 2 북마크'])

        await openArticle(2)
        await openArticle(1)
        await waitFor(() => expect(calls.filter(isView).map(({ method, path }) => [method, path])).toEqual([['PUT', '/api/trender/articles/1/view']]))
    })
})
