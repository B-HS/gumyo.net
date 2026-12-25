import { afterEach, expect, mock, spyOn, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import ko from '@shared/iidx-rank/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'

mockNextIntl(ko)

const { useSaveDisplayPreferences } = await import('@entities/iidx-rank/preferences/preferences.query')

const { showSuccess, showError } = setUpFakeToast()

const VIEWER_ID = '11111111-1111-4111-8111-111111111111'
const INPUT = { versionDisplay: 'title', logoOpacity: 25 } as const

const save = async (response: Response) => {
    const request = spyOn(globalThis, 'fetch').mockResolvedValue(response)
    const { result } = renderHook(() => useSaveDisplayPreferences(VIEWER_ID), { wrapper: createQueryWrapper(new QueryClient()) })
    await act(() => result.current.mutateAsync(INPUT).catch(() => undefined))

    return request.mock.calls
}

afterEach(() => mock.restore())

test('표시 설정은 화면의 사용자를 함께 보내고 성공을 알리지 않는다', async () => {
    const [[url, init] = []] = await save(createDataResponse({ userId: VIEWER_ID, preferences: INPUT }))

    expect(url).toBe('/api/preferences/display')
    expect(init?.body).toBe(JSON.stringify(INPUT))
    expect(new Headers(init?.headers).get('X-Viewer-Id')).toBe(VIEWER_ID)
    expect(showSuccess).not.toHaveBeenCalled()
    expect(showError).not.toHaveBeenCalled()
})

test('저장하지 못하면 알리고, 계정이 바뀌었으면 그 이유를 알린다', async () => {
    await save(createErrorResponse(500, 'SAVE_FAILED', '저장 실패'))
    await save(createErrorResponse(409, 'VIEWER_CHANGED', '계정이 바뀜'))

    expect(showError.mock.calls).toEqual([[ko.display.saveError], [ko.auth.viewerChanged]])
})
