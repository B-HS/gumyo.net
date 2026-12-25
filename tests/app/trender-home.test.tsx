import { afterAll, afterEach, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import * as navigation from 'next/navigation'
import * as server from 'next/server'
import type { getArticles, getArticleSummary } from '@entities/trender/article/article'
import { ApiError } from '@shared/api/api-error'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'

const readArticles = mock<typeof getArticles>()
const readSummary = mock<typeof getArticleSummary>()
const waitForRequest = mock<typeof server.connection>()

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ refresh: mock(), push: mock() }) }))
mock.module('next/server', () => ({ ...server, connection: waitForRequest }))
mock.module('@entities/auth/auth-client', () => ({ authClient: createTestAuthClient(async () => Response.json(null)) }))
mock.module('@entities/trender/trender.action', () => ({ refreshTrender: mock() }))
mock.module('@entities/trender/article/article', () => ({ getArticles: readArticles, getArticleSummary: readSummary }))

const { default: HomePage } = await import('@app/sites/trender/page')

const logError = spyOn(console, 'error')

const failToRead = async () => {
    throw new ApiError('HUB_UNAVAILABLE', undefined, { status: 502 })
}
const renderHome = async () => render(await HomePage({}), { wrapper: createQueryWrapper(new QueryClient()) })

const expectFrame = () => {
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('홈')
    expect(screen.getByRole('searchbox')).toBeDefined()
}

beforeEach(() => {
    logError.mockImplementation(() => {})
    waitForRequest.mockImplementation(async () => {})
    readArticles.mockClear()
    readSummary.mockClear()
    readArticles.mockImplementation(async () => [])
    readSummary.mockImplementation(async () => ({ days: 7, lastFetchedAt: '2026-12-25T00:30:00.000Z', vendorCounts: [] }))
})

afterEach(cleanup)
afterAll(() => mock.restore())

test('요청이 오기 전에는 hub 를 읽지 않아 빌드 중에 부르지 않는다', async () => {
    const request = Promise.withResolvers<void>()
    waitForRequest.mockImplementation(() => request.promise)
    const home = HomePage({})
    await Bun.sleep(0)
    expect(readArticles).not.toHaveBeenCalled()
    expect(readSummary).not.toHaveBeenCalled()

    request.resolve()
    await home
    expect(readArticles).toHaveBeenCalledTimes(3)
    expect(readSummary).toHaveBeenCalledTimes(1)
})

test('구역 하나만 실패하면 그 구역만 안내로 바뀐다', async () => {
    readArticles.mockImplementation(async ({ lang }) => (lang === 'ja' ? failToRead() : []))
    await renderHome()

    expectFrame()
    expect(screen.getAllByRole('button', { name: '다시 시도' })).toHaveLength(1)
    expect(screen.getAllByText('아직 수집된 기사가 없습니다')).toHaveLength(2)
    expect(screen.getByText('2026.12.25 09:30')).toBeDefined()
    expect(screen.getByText('최근 7일 기사 수')).toBeDefined()
})

test('수집한 적이 없거나 요약을 읽지 못하면 마지막 수집 시각을 뺀다', async () => {
    readSummary.mockImplementation(async () => ({ days: 7, lastFetchedAt: null, vendorCounts: [] }))
    const { unmount } = await renderHome()
    expect(screen.queryByText(/마지막 수집/)).toBeNull()
    unmount()

    readSummary.mockImplementation(failToRead)
    await renderHome()
    expect(screen.queryByText(/마지막 수집/)).toBeNull()
    expect(screen.getAllByText('아직 수집된 기사가 없습니다')).toHaveLength(3)
    expect(screen.getAllByRole('button', { name: '다시 시도' })).toHaveLength(1)
})

test('모두 실패하면 제목 막대와 거르기 아래에 안내 하나만 남는다', async () => {
    readArticles.mockImplementation(failToRead)
    readSummary.mockImplementation(failToRead)
    await renderHome()

    expectFrame()
    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual(['기사를 불러오지 못했습니다'])
    expect(screen.getAllByRole('button', { name: '다시 시도' })).toHaveLength(1)
})
