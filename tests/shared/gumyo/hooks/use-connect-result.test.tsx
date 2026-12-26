import { afterEach, expect, test } from 'bun:test'
import { renderHook } from '@testing-library/react'
import { StrictMode } from 'react'
import { setUpFakeToast } from '@tests/support/fake-toast'

const { showSuccess, showError } = setUpFakeToast()
const { useConnectResult } = await import('@shared/gumyo/hooks/use-connect-result')

const PATHNAME = '/manage/connections/spotify'

const returnWith = (search: string, isConfirmed?: boolean) => {
    window.history.replaceState(null, '', `${PATHNAME}${search}`)
    renderHook(() => useConnectResult({ successMessage: '연결했습니다.', isConfirmed, errorMessageByCode: { STATE_INVALID: '만료됐습니다.' } }), {
        wrapper: StrictMode,
    })
    return `${window.location.pathname}${window.location.search}`
}

afterEach(() => window.history.replaceState(null, '', '/'))

test('연결 결과를 한 번 알리고 다른 값은 남긴 채 주소에서 지운다', () => {
    expect(returnWith('?tab=1&success=true')).toBe(`${PATHNAME}?tab=1`)
    expect(showSuccess.mock.calls).toEqual([['연결했습니다.']])
    expect(showError).not.toHaveBeenCalled()
})

test.each([
    ['oauth_denied', '연결을 취소했습니다.'],
    ['STATE_INVALID', '만료됐습니다.'],
    ['SERVICE_UNAVAILABLE', '지금은 사용할 수 없습니다. 잠시 뒤 다시 시도하세요.'],
    ['constructor', '연결하지 못했습니다. 잠시 뒤 다시 시도하세요.'],
])('실패 코드 %s 를 문장으로 알린다', (code, message) => {
    expect(returnWith(`?error=${code}`)).toBe(PATHNAME)
    expect(showError.mock.calls).toEqual([[message]])
})

test('오류의 설명도 주소에서 지운다', () => {
    expect(returnWith('?tab=1&error=STATE_INVALID&error_description=expired')).toBe(`${PATHNAME}?tab=1`)
    expect(showError.mock.calls).toEqual([['만료됐습니다.']])
})

test('연결이 확인되지 않으면 주소에서 지우기만 한다', () => {
    expect(returnWith('?tab=1&success=true', false)).toBe(`${PATHNAME}?tab=1`)
    expect(showSuccess).not.toHaveBeenCalled()
})

test('결과가 없는 주소에서는 알리지 않는다', () => {
    expect(returnWith('?tab=1')).toBe(`${PATHNAME}?tab=1`)
    expect(showSuccess).not.toHaveBeenCalled()
    expect(showError).not.toHaveBeenCalled()
})
