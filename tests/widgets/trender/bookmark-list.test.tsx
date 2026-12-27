import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { notifyManager } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { getQueryClient } from '@shared/query/query-client'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

const readSession = mock<() => Promise<Response>>()

mock.module('next/navigation', () => ({ ...navigation, usePathname: () => '/bookmarks', useRouter: () => ({ refresh: mock() }) }))
mock.module('@entities/auth/auth-client', () => ({ authClient: createTestAuthClient(readSession) }))

const { showError } = setUpFakeToast()
const { default: BookmarksPage } = await import('@app/sites/trender/bookmarks/page')

notifyManager.setScheduler(queueMicrotask)

const USER = { id: 'user-1', name: '홍길동', email: 'hong@example.com', image: null, role: 'user' }
const NO_MARKS = { viewedArticleIds: [], bookmarkedArticleIds: [], bookmarkedReportIds: [] }
const EMPTY_TITLE = '북마크한 기사가 없습니다'

const createPage = (ids: readonly number[], nextCursor: string | null = null) =>
    createDataResponse({
        articles: ids.map((id) => ({ id, title: `기사 ${id}`, sourceValue: 'qiita:tag:ai', vendor: null, publishedAt: null })),
        nextCursor,
    })
const isList = ({ path }: HubCall) => path.startsWith('/api/trender/bookmarks')
const isMarks = ({ path }: HubCall) => path.startsWith('/api/trender/marks')

const renderPage = () => render(<BookmarksPage />, { wrapper: createQueryWrapper(getQueryClient()) })
const readTitles = () => screen.queryAllByRole('heading', { name: /^기사 / }).map(({ textContent }) => textContent)
const press = (name: string) => act(async () => fireEvent.click(screen.getByRole('button', { name })))

beforeEach(() => {
    readSession.mockReset()
    readSession.mockImplementation(async () => Response.json({ user: USER }))
})

afterEach(() => {
    getQueryClient().clear()
    mock.restore()
})

describe('북마크 화면', () => {
    test('비로그인이면 제목과 이 화면으로 돌아오는 로그인 링크를 보이고 hub 를 부르지 않는다', async () => {
        readSession.mockImplementation(async () => Response.json(null))
        const calls = stubHub(() => createPage([]))
        renderPage()

        const link = await screen.findByRole('link', { name: '로그인' })
        expect(link.getAttribute('href')).toBe('/login?next=%2Fbookmarks')
        expect(screen.getByRole('heading', { level: 1, name: '북마크' })).toBeDefined()
        expect(screen.getByText('로그인 후 북마크를 확인할 수 있습니다')).toBeDefined()
        expect(calls).toEqual([])
    })

    test('로그인했는지 확인하지 못하면 로그인을 권하지 않고 다시 확인하게 한다', async () => {
        readSession.mockImplementation(async () => Response.json({ message: 'down' }, { status: 500 }))
        stubHub((call) => (isMarks(call) ? createDataResponse(NO_MARKS) : createPage([1])))
        renderPage()
        expect(await screen.findByText('로그인 상태를 확인하지 못했습니다')).toBeDefined()
        expect(screen.queryByRole('link', { name: '로그인' })).toBeNull()

        readSession.mockImplementation(async () => Response.json({ user: USER }))
        await press('다시 시도')
        await waitFor(() => expect(readTitles()).toEqual(['기사 1']))
    })

    test('더 불러오기를 누르면 다음 쪽을 잇고 불러온 수와 끝 문구를 보인다', async () => {
        stubHub((call) => {
            if (isMarks(call)) return createDataResponse(NO_MARKS)
            return call.path.includes('cursor=next') ? createPage([1]) : createPage([3, 2], 'next')
        })
        renderPage()
        expect((await screen.findByText(/개 표시/)).textContent).toBe('기사 2개 표시')
        await press('더 불러오기')

        await screen.findByText('마지막 기사입니다')
        expect(screen.getByText(/개 표시/).textContent).toBe('기사 3개 표시')
        expect(readTitles()).toEqual(['기사 3', '기사 2', '기사 1'])
    })

    test('해제하면 응답 전에 행이 사라지고 저장한 뒤 빈 안내가 남는다', async () => {
        const removal = Promise.withResolvers<Response>()
        const state = { ids: [1] }
        const calls = stubHub((call) => {
            if (call.method === 'DELETE') return removal.promise
            if (isMarks(call)) return createDataResponse({ ...NO_MARKS, bookmarkedArticleIds: state.ids })
            return createPage(state.ids)
        })
        renderPage()
        await screen.findByRole('button', { name: '기사 1 북마크' })
        await press('기사 1 북마크')

        await screen.findByText(EMPTY_TITLE)
        state.ids = []
        await act(async () => removal.resolve(createDataResponse({ bookmarked: false })))
        await waitFor(() => expect(calls.filter(isList)).toHaveLength(2))
        expect(calls.filter(({ method }) => method === 'DELETE').map(({ path }) => path)).toEqual(['/api/trender/articles/1/bookmark'])
        expect(screen.getByText(EMPTY_TITLE)).toBeDefined()
    })

    test('해제에 실패하면 행이 돌아오고 알린다', async () => {
        stubHub((call) => {
            if (call.method === 'DELETE') return createErrorResponse(500, 'FAILED', '거절')
            return isMarks(call) ? createDataResponse({ ...NO_MARKS, bookmarkedArticleIds: [1] }) : createPage([1])
        })
        renderPage()
        await screen.findByRole('button', { name: '기사 1 북마크' })
        await press('기사 1 북마크')

        await waitFor(() => expect(showError.mock.calls.map(([message]) => message)).toEqual(['북마크 처리에 실패했습니다']))
        await waitFor(() => expect(readTitles()).toEqual(['기사 1']))
    })

    test('조회에 실패하면 빈 목록이 아니라 실패로 알리고, 다시 시도하면 목록이 나온다', async () => {
        const state = { hasFailed: true }
        stubHub((call) => {
            if (isMarks(call)) return createDataResponse(NO_MARKS)
            return state.hasFailed ? createErrorResponse(400, 'FAILED', '거절') : createPage([1])
        })
        renderPage()

        await screen.findByText('기사를 불러오지 못했습니다', undefined, { timeout: 3000 })
        expect(screen.queryByText(EMPTY_TITLE)).toBeNull()
        expect(screen.getByRole('heading', { level: 1, name: '북마크' })).toBeDefined()
        state.hasFailed = false
        await press('다시 시도')
        await waitFor(() => expect(readTitles()).toEqual(['기사 1']))
    })
})
