import { afterEach, expect, mock, test } from 'bun:test'
import { render } from '@testing-library/react'
import * as navigation from 'next/navigation'
import ko from '@shared/iidx-rank/messages/ko.json'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)
mock.module('next/navigation', () => ({ ...navigation, useSearchParams: () => new URLSearchParams(window.location.search) }))
const { showError } = setUpFakeToast()

const { SocialSignInErrorNotice } = await import('@widgets/iidx-rank/app-shell/social-sign-in-error-notice')

const open = (address: string) => {
    window.history.replaceState(null, '', address)
    render(<SocialSignInErrorNotice />)
}

afterEach(() => window.history.replaceState(null, '', '/'))

test.each([
    ['access_denied', '로그인을 취소했습니다.'],
    ['BANNED_USER', '이용이 정지된 계정입니다.'],
    ['여기로 전화하세요', '로그인을 끝내지 못했습니다. 잠시 뒤 다시 시도해 주세요.'],
])('%s 의 이유를 알리고 그 값만 지운다', (code, message) => {
    open(`/board?page=3&error=${encodeURIComponent(code)}`)

    expect(showError.mock.calls.map(([text]) => text)).toEqual([message])
    expect(window.location.pathname + window.location.search).toBe('/board?page=3')
})

test('오류가 없으면 알리지 않는다', () => {
    open('/board?page=3')

    expect(showError).not.toHaveBeenCalled()
    expect(window.location.search).toBe('?page=3')
})
