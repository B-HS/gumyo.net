import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient, useQuery } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const { myOverviewQueryOptions } = await import('@entities/gumyo/my-overview/my-overview.query')
const { useIssueWeatherKey, useRevokeMyWeatherKey } = await import('@entities/gumyo/weather/weather.query')

const { showSuccess, showError } = setUpFakeToast()

const counts = {
    apiTokens: 0,
    weatherKeys: 1,
    spotifyKeys: 0,
    widgetTokens: 0,
    spotifyAccounts: 0,
    events: 0,
    calendarGroups: 0,
    folders: 0,
    assets: 0,
    resumes: 0,
}
const overview = {
    services: { ai: { isConfigured: false }, spotify: { isConfigured: false }, googleMail: { isConfigured: false } },
    ai: [],
    mail: [],
    drive: { used: 0, total: 0 },
    counts,
    expiring: [{ kind: 'weatherKey', id: 1, name: null, expiresAt: '2026-12-30T00:00:00.000Z' }],
}
const issued = {
    key: 'weather-secret',
    id: 1,
    name: null,
    dailyLimit: 1000,
    expiresAt: null,
    createdAt: '2026-12-25T00:30:00.000Z',
}

let queryClient: QueryClient

const render = <Result,>(hook: () => Result) => renderHook(hook, { wrapper: createQueryWrapper(queryClient) }).result

beforeEach(() => {
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
})

afterEach(() => {
    queryClient.clear()
    mock.restore()
})

describe('내 현황', () => {
    test('연결이 하나도 없는 사용자의 현황을 읽는다', async () => {
        const calls = stubHub(() => createDataResponse(overview))
        const result = render(() => useQuery(myOverviewQueryOptions()))

        await waitFor(() => expect(result.current.isSuccess).toBe(true))
        expect(result.current.data?.counts).toEqual(counts)
        expect(calls[0]?.path).toBe('/api/me/overview')
    })

    test('이미 폐기된 키를 다시 폐기하면 알리고 현황을 다시 읽는다', async () => {
        const calls = stubHub(({ method }) => (method === 'DELETE' ? createErrorResponse(404, 'NOT_FOUND', 'missing') : createDataResponse(overview)))
        const result = render(() => ({ overview: useQuery(myOverviewQueryOptions()), revoke: useRevokeMyWeatherKey() }))
        await waitFor(() => expect(result.current.overview.isSuccess).toBe(true))

        act(() => result.current.revoke.mutate(1))
        await waitFor(() => expect(showError).toHaveBeenCalledWith('이미 폐기된 항목입니다.'))
        await waitFor(() => expect(calls.filter(({ path }) => path === '/api/me/overview')).toHaveLength(2))
        expect(showSuccess).not.toHaveBeenCalled()
    })
})

describe('발급', () => {
    test('원문은 부른 쪽에만 주고 조회와 변경의 기록에 남기지 않는다', async () => {
        stubHub(() => createDataResponse(issued))
        queryClient.setQueryData(CONSOLE_QUERY_KEY.WEATHER_KEYS.LIST({}), [])
        const result = render(() => useIssueWeatherKey())

        expect(await act(() => result.current.submit({}))).toEqual(issued)
        await waitFor(() => expect(queryClient.getMutationCache().getAll()).toEqual([]))
        expect(
            JSON.stringify(
                queryClient
                    .getQueryCache()
                    .getAll()
                    .map(({ state }) => state),
            ),
        ).not.toContain(issued.key)
        expect(queryClient.getQueryState(CONSOLE_QUERY_KEY.WEATHER_KEYS.LIST({}))?.isInvalidated).toBe(true)
        expect(result.current.isPending).toBe(false)
    })

    test('실패하면 이유를 던지고 알림을 띄우지 않는다', async () => {
        stubHub(() => createErrorResponse(400, 'CREDENTIAL_LIMIT_EXCEEDED', 'limit'))
        const result = render(() => useIssueWeatherKey())

        await act(async () => expect(result.current.submit({})).rejects.toMatchObject({ code: 'CREDENTIAL_LIMIT_EXCEEDED' }))
        expect(showError).not.toHaveBeenCalled()
    })
})
