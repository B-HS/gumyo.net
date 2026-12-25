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

test('로그인에서 돌아온 주소면 이유를 알리고 세 값만 지운다', () => {
    open('/board?page=3&authError=social&error=access_denied&error_description=no')

    expect(showError.mock.calls.map(([message]) => message)).toEqual([ko.auth.errors.SOCIAL_CANCELLED])
    expect(window.location.pathname + window.location.search).toBe('/board?page=3')
})

test.each(['/board?error=access_denied', '/board?authError=other&error=access_denied', '/board?authError=social'])(
    '표식이나 오류가 없는 %s 에서는 알리지 않는다',
    (address) => {
        open(address)

        expect(showError).not.toHaveBeenCalled()
        expect(window.location.pathname + window.location.search).toBe(address)
    },
)
