import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { WelcomeFormProps } from '@features/trip/auth/welcome-form'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)

const { WelcomeForm } = await import('@features/trip/auth/welcome-form')

const labels = ko.auth.welcome

const onSubmit = mock()

const renderForm = (props: Partial<WelcomeFormProps> = {}) =>
    render(<WelcomeForm errorMessage={null} isPending={false} onSubmit={onSubmit} {...props} />)

const submit = () => fireEvent.click(screen.getByRole('button', { name: labels.submit }))

beforeEach(() => onSubmit.mockClear())

describe('WelcomeForm', () => {
    test('빈 폼은 칸마다 번역한 오류를 보이고 보내지 않는다', async () => {
        renderForm()
        submit()

        const alerts = (await screen.findAllByRole('alert')).map(({ textContent }) => textContent)
        expect(alerts).toEqual([ko.validation.usernameTooShort, ko.validation.termsRequired, ko.validation.privacyRequired])
        expect(onSubmit).not.toHaveBeenCalled()
    })

    test('하나라도 동의하지 않으면 보내지 않고, 둘 다 동의하면 소문자로 바꾼 사용자명을 넘긴다', async () => {
        renderForm()
        fireEvent.change(screen.getByLabelText(labels.usernameLabel), { target: { value: ' Haneul ' } })
        fireEvent.click(screen.getByRole('checkbox', { name: labels.termsAgreement }))
        submit()

        expect((await screen.findByRole('alert')).textContent).toBe(ko.validation.privacyRequired)
        expect(onSubmit).not.toHaveBeenCalled()

        fireEvent.click(screen.getByRole('checkbox', { name: labels.privacyAgreement }))
        submit()

        await waitFor(() => expect(onSubmit.mock.calls).toEqual([[{ username: 'haneul', acceptTerms: true, acceptPrivacy: true }]]))
    })

    test('약관과 개인정보는 입력이 남도록 새 탭으로 열고 서버 오류는 처리 중에 숨는다', () => {
        const { rerender } = renderForm({ errorMessage: '서버 오류' })
        const readHref = (name: string) => screen.getByRole('link', { name }).getAttribute('href')

        expect([readHref(labels.termsLink), readHref(labels.privacyLink)]).toEqual(['/terms', '/privacy'])
        expect(screen.getAllByRole('link').map((link) => link.getAttribute('target'))).toEqual(['_blank', '_blank'])
        expect(screen.getByRole('alert').textContent).toBe('서버 오류')

        rerender(<WelcomeForm errorMessage='서버 오류' isPending onSubmit={onSubmit} />)
        expect(screen.queryByRole('alert')).toBeNull()
    })
})
