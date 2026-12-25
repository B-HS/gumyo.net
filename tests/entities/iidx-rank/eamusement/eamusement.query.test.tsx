import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { ImportInput } from '@entities/iidx-rank/eamusement/eamusement.dto'
import ko from '@shared/iidx-rank/messages/ko.json'
import { IIDX_QUERY_KEY } from '@shared/iidx-rank/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'

mockNextIntl(ko)

const { useImportRecords } = await import('@entities/iidx-rank/eamusement/eamusement.query')

const { showSuccess, showError } = setUpFakeToast()

const VIEWER_ID = '11111111-1111-4111-8111-111111111111'
const INPUT: ImportInput = {
    version: 2,
    kind: 'iidx-rank-import',
    generatedAt: '2026-10-07T10:05:00.000Z',
    gameVersion: 34,
    style: 0,
    player: null,
    notesRadar: null,
    charts: [],
}
const RESULT = {
    importId: 1,
    channel: 'file',
    importedAt: '2026-10-07T10:05:03.000Z',
    receivedCount: 0,
    matchedCount: 0,
    changedCount: 0,
    changes: [],
    unmatched: [],
}
const REFRESHED_KEYS = [
    IIDX_QUERY_KEY.CHECKER.RECORDS(VIEWER_ID),
    IIDX_QUERY_KEY.PROFILE.ME,
    IIDX_QUERY_KEY.USERS.LIST(1),
    IIDX_QUERY_KEY.EAMUSEMENT.STATUS,
]

let queryClient: QueryClient

const importRecords = async (response: Response, options: Omit<Parameters<typeof useImportRecords>[0], 'viewerId'> = {}) => {
    const request = spyOn(globalThis, 'fetch').mockResolvedValue(response)
    const { result } = renderHook(() => useImportRecords({ viewerId: VIEWER_ID, ...options }), { wrapper: createQueryWrapper(queryClient) })
    await act(() => result.current.mutateAsync(INPUT).catch(() => undefined))

    return request.mock.calls
}

beforeEach(() => {
    queryClient = new QueryClient()
    REFRESHED_KEYS.forEach((queryKey) => queryClient.setQueryData(queryKey, {}))
})

afterEach(() => mock.restore())

describe('기록 가져오기', () => {
    test('설정에서는 화면의 사용자를 함께 보내고 한 번 알린 뒤 관련 조회를 다시 읽게 한다', async () => {
        const [[url, init] = []] = await importRecords(createDataResponse(RESULT))
        const headers = new Headers(init?.headers)

        expect(url).toBe('/api/import/records')
        expect(init?.method).toBe('POST')
        expect(init?.body).toBe(JSON.stringify(INPUT))
        expect(headers.get('X-Viewer-Id')).toBe(VIEWER_ID)
        expect(headers.has('X-Import-Channel')).toBe(false)
        expect(showSuccess.mock.calls).toEqual([[ko.settings.eamusementImportSuccess]])
        expect(REFRESHED_KEYS.map((queryKey) => queryClient.getQueryState(queryKey)?.isInvalidated)).toEqual([true, true, true, true])
    })

    test('넘겨받기에서는 경로를 알리는 머리글을 보내고 성공을 알리지 않는다', async () => {
        const [[, init] = []] = await importRecords(createDataResponse(RESULT), { channelHint: 'extension', isSuccessToastEnabled: false })

        expect(new Headers(init?.headers).get('X-Import-Channel')).toBe('extension')
        expect(showSuccess).not.toHaveBeenCalled()
    })

    test('실패는 화면 안에서 보여 주므로 알림을 띄우지 않고 조회도 그대로 둔다', async () => {
        await importRecords(createErrorResponse(409, 'VIEWER_CHANGED', '계정이 바뀜'))

        expect(showSuccess).not.toHaveBeenCalled()
        expect(showError).not.toHaveBeenCalled()
        expect(REFRESHED_KEYS.map((queryKey) => queryClient.getQueryState(queryKey)?.isInvalidated)).toEqual([false, false, false, false])
    })
})
