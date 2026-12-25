import { afterEach, expect, mock, spyOn, test } from 'bun:test'
import { fireEvent, render } from '@testing-library/react'
import { GmailOAuthButton } from '@features/mail/gmail-oauth-button/gmail-oauth-button'
import { MailIntlWrapper } from '@tests/support/mail/mail-wrapper'

const { happyDOM } = globalThis as typeof globalThis & { happyDOM: { setURL: (url: string) => void } }
const originalUrl = window.location.href

afterEach(() => {
    mock.restore()
    happyDOM.setURL(originalUrl)
})

test('지금 주소의 쿼리를 빼고 현재 언어의 설정 화면 주소만 넘긴다', () => {
    happyDOM.setURL('http://localhost/en/mail/settings?token=secret#fragment')
    const assign = spyOn(window.location, 'assign').mockImplementation(() => undefined)
    const { getByRole } = render(<GmailOAuthButton />, { wrapper: MailIntlWrapper })

    fireEvent.click(getByRole('button', { name: 'Add Gmail Account' }))

    const target = new URL(String(assign.mock.calls[0]?.[0]))
    expect(target.pathname).toBe('/api/mail/accounts/connect/google')
    expect([...target.searchParams]).toEqual([['redirect', 'http://localhost/en/mail/settings']])
})
