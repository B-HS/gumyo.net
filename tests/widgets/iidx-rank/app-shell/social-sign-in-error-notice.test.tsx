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
    ['access_denied', ko.auth.errors.SOCIAL_CANCELLED],
    ['account_not_linked', ko.auth.errors.SOCIAL_ACCOUNT_NOT_LINKED],
    ['BANNED_USER', ko.auth.errors.BANNED_USER],
    ['cookies_blocked', ko.auth.errors.COOKIES_BLOCKED],
    ['too_many_requests', ko.auth.errors.RATE_LIMITED],
    ['internal_error', ko.auth.errors.SERVICE_UNAVAILABLE],
    ['state_mismatch', ko.auth.errors.SOCIAL_ERROR],
    ['여기로 전화하세요', ko.auth.errors.SOCIAL_ERROR],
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
