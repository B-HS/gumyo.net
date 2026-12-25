import { afterEach, beforeEach, describe, expect, mock, setSystemTime, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import { getSeverityName } from '@entities/gumyo/log-event/log-event.schema'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const { logEventListQueryOptions, logEventQueryOptions, logStatsQueryOptions, useReopenLogEvent, useResolveLogEvent, useResolveLogEvents } =
    await import('@entities/gumyo/log-event/log-event.query')

notifyManager.setScheduler(queueMicrotask)

const { showError } = setUpFakeToast()

const LOG_EVENT = {
    id: 7,
    service: 'b-hub',
    errorCode: 'INTERNAL_ERROR',
    errorDescription: null,
    severity: 40,
    category: 'http',
    deviceId: null,
    firmwareVersion: null,
    source: 'server',
    correlationId: null,
    sessionId: null,
    retryCount: null,
    occurredAt: null,
    resolvedAt: null,
    details: { path: '/api/blog/posts', userId: 'u1' },
    ingestIp: null,
    createdAt: '2026-12-25T00:30:00.000Z',
}
const PAGINATION = { page: 1, limit: 30, total: 1, totalPages: 1 }
const LIST_KEY = CONSOLE_QUERY_KEY.LOG_EVENTS.LIST({})

let queryClient: QueryClient

const stubList = () => stubHub(() => Response.json({ success: true, data: [LOG_EVENT], pagination: PAGINATION }))

const readSearch = (path: string) => Object.fromEntries(new URL(path, 'http://hub.test').searchParams)

const renderMutation = <Result>(hook: () => Result) => renderHook(hook, { wrapper: createQueryWrapper(queryClient) }).result

const isListInvalidated = () => queryClient.getQueryState(LIST_KEY)?.isInvalidated

beforeEach(() => {
    setSystemTime(new Date('2026-12-24T15:30:00.000Z'))
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    queryClient.setQueryData(LIST_KEY, { data: [], pagination: PAGINATION })
})

afterEach(() => {
    setSystemTime()
    mock.restore()
})

describe('목록', () => {
    test('쪽 번호를 offset 으로 바꾸고 날짜를 한국의 하루로 보낸다', async () => {
        const calls = stubList()
        const query = { state: 'unresolved', severityGte: 40, from: '2026-12-01', to: '2026-12-25', page: 3 } as const
        const { data } = await queryClient.fetchQuery(logEventListQueryOptions(query))

        expect(data).toEqual([LOG_EVENT])
        expect(readSearch(calls[0].path)).toEqual({
            state: 'unresolved',
            severityGte: '40',
            from: '2026-12-01T00:00:00+09:00',
            to: '2026-12-25T23:59:59.999+09:00',
            limit: '30',
            offset: '60',
        })
    })

    test('주소나 사용자로 찾을 때 시작하는 날이 없으면 7일을 넣는다', async () => {
        const calls = stubList()
        await queryClient.fetchQuery(logEventListQueryOptions({ userId: 'u1' }))
        await queryClient.fetchQuery(logEventListQueryOptions({ path: '/api', to: '2026-12-10' }))
        await queryClient.fetchQuery(logEventListQueryOptions({ path: '/api', from: '2026-11-01' }))
        await queryClient.fetchQuery(logEventListQueryOptions({ service: 'b-hub' }))

        expect(calls.map(({ path }) => new URL(path, 'http://hub.test').searchParams.get('from'))).toEqual([
            '2026-12-19T00:00:00+09:00',
            '2026-12-04T00:00:00+09:00',
            '2026-11-01T00:00:00+09:00',
            null,
        ])
    })
})

test('한 건과 집계를 읽는다', async () => {
    const stat = { key: 'b-hub', count: 3, errorCount: 1, firstAt: LOG_EVENT.createdAt, lastAt: LOG_EVENT.createdAt }
    const calls = stubHub(({ path }) => createDataResponse(path.includes('stats') ? [stat] : LOG_EVENT))

    expect(await queryClient.fetchQuery(logEventQueryOptions(7))).toEqual(LOG_EVENT)
    expect(await queryClient.fetchQuery(logStatsQueryOptions({ groupBy: 'service', from: '2026-12-01' }))).toEqual([stat])
    expect(calls[0].path).toBe('/api/logs/7')
    expect(readSearch(calls[1].path)).toEqual({ from: '2026-12-01T00:00:00+09:00', groupBy: 'service' })
})

describe('해결', () => {
    test('해결, 되돌리기, 여러 건의 해결을 보내고 목록을 다시 읽게 한다', async () => {
        const calls = stubHub(({ method }) => createDataResponse({ resolved: method === 'POST' ? 2 : method === 'PATCH' }))
        const handleSuccess = mock()
        const { current } = renderMutation(() => ({
            resolve: useResolveLogEvent({ onSuccess: handleSuccess }),
            reopen: useReopenLogEvent(),
            resolveAll: useResolveLogEvents(),
        }))

        await act(() => current.resolve.mutateAsync(7))
        expect(isListInvalidated()).toBe(true)
        expect(handleSuccess).toHaveBeenCalledWith({ resolved: true }, 7)

        await act(() => current.reopen.mutateAsync(7))
        expect(await act(() => current.resolveAll.mutateAsync([7, 8]))).toEqual({ resolved: 2 })
        expect(calls.map(({ method, path, body }) => ({ method, path, body }))).toEqual([
            { method: 'PATCH', path: '/api/logs/7/resolve', body: {} },
            { method: 'DELETE', path: '/api/logs/7/resolve', body: undefined },
            { method: 'POST', path: '/api/logs/resolve', body: { ids: [7, 8] } },
        ])
    })

    test('이미 지워진 기록이면 알리고 목록을 다시 읽게 한다', async () => {
        stubHub(() => createErrorResponse(404, 'LOG_EVENT_NOT_FOUND', 'Log event not found'))
        const { current } = renderMutation(() => useResolveLogEvent())
        await act(async () => {
            await current.mutateAsync(7).catch(() => undefined)
        })

        expect(showError).toHaveBeenCalledWith('이미 없는 항목입니다.')
        expect(isListInvalidated()).toBe(true)
    })
})

test('단계 사이의 심각도는 아래 단계로 읽는다', () => {
    expect([0, 10, 29, 30, 45, 50, 100].map(getSeverityName)).toEqual(['DEBUG', 'DEBUG', 'INFO', 'WARN', 'ERROR', 'FATAL', 'FATAL'])
})
