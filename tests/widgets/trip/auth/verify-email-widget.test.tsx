import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import ko from '@shared/trip/messages/ko.json'
import { createTestUsernameAuthClient } from '@tests/support/create-test-auth-client'
import { mockNextIntl } from '@tests/support/next-intl'

const EMAIL = 'haneul@example.test'
const labels = ko.verification

const respond = mock<(path: string, body: unknown) => Promise<Response>>()

mockNextIntl(ko)
mock.module('@entities/trip/auth/auth-client', () => ({ authClient: createTestUsernameAuthClient(respond) }))

const { VerifyEmailWidget } = await import('@widgets/trip/auth/verify-email-widget')
const { default: VerifyEmailPage } = await import('@app/sites/trip/[locale]/(public)/verify-email/page')

const requestMail = () => {
    fireEvent.change(screen.getByLabelText(labels.emailLabel), { target: { value: EMAIL } })
    fireEvent.click(screen.getByRole('button', { name: labels.resend }))
}

beforeEach(() => {
    respond.mockReset()
    respond.mockImplementation(async () => Response.json({ status: true }))
})

describe('메일 확인 page', () => {
    test.each([
        [{ sent: '1' }, labels.checkInbox],
        [{ verified: '1' }, labels.success],
        [{ verified: '1', error: 'TOKEN_EXPIRED' }, labels.invalid],
        [{}, labels.neutral],
    ])('%j 의 안내를 보인다', async (query, expected) => {
        render(await VerifyEmailPage({ params: Promise.resolve({ locale: 'ko' }), searchParams: Promise.resolve(query) }))

        const descriptions = [labels.checkInbox, labels.success, labels.invalid, labels.neutral]
        expect(descriptions.filter((text) => screen.queryByText(text) !== null)).toEqual([expected])
    })
})

describe('인증 메일 다시 받기', () => {
    test('지금 주소와 관계없이 고정된 주소로 돌아오게 하고 보냈다고 알린다', async () => {
        window.history.replaceState(null, '', '/verify-email?error=TOKEN_EXPIRED')
        render(<VerifyEmailWidget />)
        requestMail()

        expect((await screen.findByRole('status')).textContent).toBe(labels.sent)
        expect(respond.mock.calls).toEqual([
            ['/api/auth/send-verification-email', { email: EMAIL, callbackURL: `${window.location.origin}/verify-email?verified=1` }],
        ])
    })

    test('보내지 못하면 이유를 알리고 다시 누를 수 있다', async () => {
        respond.mockImplementationOnce(async () => Response.json({ code: 'VERIFICATION_EMAIL_NOT_ENABLED' }, { status: 400 }))
        render(<VerifyEmailWidget />)
        requestMail()

        const alert = await screen.findByRole('alert')
        expect(alert.textContent).toBe(`${labels.sendFailed}${ko.auth.errors.VERIFICATION_EMAIL_NOT_ENABLED}`)
        expect(screen.queryByRole('status')).toBeNull()

        requestMail()
        await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
        expect((await screen.findByRole('status')).textContent).toBe(labels.sent)
    })
})
