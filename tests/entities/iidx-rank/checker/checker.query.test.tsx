import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import ko from '@shared/iidx-rank/messages/ko.json'
import { IIDX_QUERY_KEY } from '@shared/iidx-rank/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'

mockNextIntl(ko)

const { useChecker, useRefreshChecker, useSaveRecord } = await import('@entities/iidx-rank/checker/checker.query')

const { showSuccess, showError } = setUpFakeToast()

const VIEWER_ID = '11111111-1111-4111-8111-111111111111'
const INPUT = { chartId: 'chart-0123456789abcdef0123456789abcdef', lamp: 'CLEAR' } as const
const RECORD = { ...INPUT, memo: '', updatedAt: '2026-10-07T10:05:00.000Z' }

let queryClient: QueryClient

const save = async (response: Response, shouldNotifySuccess?: boolean) => {
    const request = spyOn(globalThis, 'fetch').mockResolvedValue(response)
    const { result } = renderHook(() => useSaveRecord(VIEWER_ID, shouldNotifySuccess), { wrapper: createQueryWrapper(queryClient) })
    await act(() => result.current.mutateAsync(INPUT).catch(() => undefined))

    return request.mock.calls
}

beforeEach(() => {
    queryClient = new QueryClient()
    queryClient.setQueryData(IIDX_QUERY_KEY.CHECKER.RECORDS(VIEWER_ID), { userId: VIEWER_ID, records: [] })
})

afterEach(() => mock.restore())

describe('램프 기록 저장', () => {
    test('화면의 사용자를 함께 보내고 기록을 다시 읽게 한다', async () => {
        const [[url, init] = []] = await save(createDataResponse(RECORD))

        expect(url).toBe('/api/records')
        expect(init?.method).toBe('PATCH')
        expect(init?.body).toBe(JSON.stringify(INPUT))
        expect(new Headers(init?.headers).get('X-Viewer-Id')).toBe(VIEWER_ID)
        expect(queryClient.getQueryState(IIDX_QUERY_KEY.CHECKER.RECORDS(VIEWER_ID))?.isInvalidated).toBe(true)
    })

    test('상세 창에서 저장하면 한 번 알리고 카드로 저장하면 알리지 않는다', async () => {
        await save(createDataResponse(RECORD), false)
        expect(showSuccess).not.toHaveBeenCalled()

        await save(createDataResponse(RECORD))
        expect(showSuccess.mock.calls).toEqual([[ko.checker.recordSaveSuccess]])
        expect(showError).not.toHaveBeenCalled()
    })

    test('카드로 저장해도 실패는 알리고, 계정이 바뀌었으면 그 이유를 알린다', async () => {
        await save(createErrorResponse(500, 'SAVE_FAILED', '저장 실패'), false)
        await save(createErrorResponse(409, 'VIEWER_CHANGED', '계정이 바뀜'), false)

        expect(showError.mock.calls).toEqual([[ko.checker.recordSaveError], [ko.auth.viewerChanged]])
        expect(showSuccess).not.toHaveBeenCalled()
    })
})

describe('기록 다시 불러오기', () => {
    const refresh = async (recordsResponse: () => Response) => {
        spyOn(globalThis, 'fetch').mockImplementation(
            Object.assign(
                async (_input: RequestInfo | URL, init?: RequestInit) =>
                    init?.method === 'POST' ? createDataResponse({ userId: VIEWER_ID, records: [] }) : recordsResponse(),
                {
                    preconnect: fetch.preconnect,
                },
            ),
        )
        const useScreen = () => ({ checker: useChecker(VIEWER_ID, true), refresh: useRefreshChecker(VIEWER_ID) })
        const { result } = renderHook(useScreen, { wrapper: createQueryWrapper(queryClient) })
        await act(() => result.current.refresh.mutateAsync().catch(() => undefined))
    }

    beforeEach(() => {
        queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Number.POSITIVE_INFINITY } } })
        queryClient.setQueryData(IIDX_QUERY_KEY.CHECKER.RECORDS(VIEWER_ID), { userId: VIEWER_ID, records: [] })
    })

    test('기록까지 다시 읽으면 성공을 알린다', async () => {
        await refresh(() => createDataResponse({ userId: VIEWER_ID, records: [] }))

        expect(showSuccess.mock.calls).toEqual([[ko.checker.refreshRecordsSuccess]])
        expect(showError).not.toHaveBeenCalled()
    })

    test('새로 고침은 됐지만 기록을 읽지 못하면 성공을 알리지 않는다', async () => {
        await refresh(() => createErrorResponse(500, 'RECORDS_UNAVAILABLE', '조회 실패'))

        expect(queryClient.getQueryState(IIDX_QUERY_KEY.CHECKER.RECORDS(VIEWER_ID))?.status).toBe('error')
        expect(showSuccess).not.toHaveBeenCalled()
    })
})
