import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { SignupFormProps } from '@features/trip/auth/signup-form'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)

const { SignupForm } = await import('@features/trip/auth/signup-form')

const labels = ko.auth.signup
const VALUES = { username: 'haneul', email: 'haneul@example.test', password: 'sample-password', passwordConfirm: 'sample-password' }

const onSubmit = mock()

const renderForm = (props: Partial<SignupFormProps> = {}) =>
    render(<SignupForm errorMessage={null} isPending={false} onSubmit={onSubmit} {...props} />)

const fillInputs = () => {
    fireEvent.change(screen.getByLabelText(labels.usernameLabel), { target: { value: VALUES.username } })
    fireEvent.change(screen.getByLabelText(labels.emailLabel), { target: { value: VALUES.email } })
    fireEvent.change(screen.getByLabelText(labels.passwordLabel), { target: { value: VALUES.password } })
    fireEvent.change(screen.getByLabelText(labels.passwordConfirmLabel), { target: { value: VALUES.passwordConfirm } })
}

const submit = () => fireEvent.click(screen.getByRole('button', { name: labels.submit }))

beforeEach(() => onSubmit.mockClear())

describe('SignupForm', () => {
    test('빈 폼은 칸마다 번역한 오류를 보이고 보내지 않는다', async () => {
        renderForm()
        submit()

        const alerts = (await screen.findAllByRole('alert')).map(({ textContent }) => textContent)
        expect(alerts).toEqual([
            ko.validation.usernameTooShort,
            ko.validation.emailInvalid,
            ko.validation.passwordTooShort,
            ko.validation.passwordConfirmRequired,
            ko.validation.termsRequired,
            ko.validation.privacyRequired,
        ])
        expect(onSubmit).not.toHaveBeenCalled()
    })

    test('하나라도 동의하지 않으면 보내지 않고, 둘 다 동의하면 값을 넘긴다', async () => {
        renderForm()
        fillInputs()
        fireEvent.click(screen.getByRole('checkbox', { name: labels.termsAgreement }))
        submit()

        expect((await screen.findByRole('alert')).textContent).toBe(ko.validation.privacyRequired)
        expect(onSubmit).not.toHaveBeenCalled()

        fireEvent.click(screen.getByRole('checkbox', { name: labels.privacyAgreement }))
        submit()

        await waitFor(() => expect(onSubmit.mock.calls).toEqual([[{ ...VALUES, acceptTerms: true, acceptPrivacy: true }]]))
    })

    test('약관과 개인정보 링크가 있고 서버 오류는 처리 중에 숨는다', () => {
        const { rerender } = renderForm({ errorMessage: '서버 오류' })
        const readHref = (name: string) => screen.getByRole('link', { name }).getAttribute('href')

        expect([readHref(labels.termsLink), readHref(labels.privacyLink)]).toEqual(['/terms', '/privacy'])
        expect(screen.getByRole('alert').textContent).toBe('서버 오류')

        rerender(<SignupForm errorMessage='서버 오류' isPending onSubmit={onSubmit} />)
        expect(screen.queryByRole('alert')).toBeNull()
    })
})
