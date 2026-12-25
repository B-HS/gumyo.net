import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { AccountForm } from '@features/mail/account-form/account-form'
import { createMailboxAccount } from '@tests/support/mail/create-mailbox-data'
import { MailIntlWrapper } from '@tests/support/mail/mail-wrapper'

const renderForm = (props: Partial<ComponentProps<typeof AccountForm>> = {}) => {
    const onSubmit = mock<ComponentProps<typeof AccountForm>['onSubmit']>()
    const { container } = render(<AccountForm onSubmit={onSubmit} {...props} />, { wrapper: MailIntlWrapper })
    return { container, onSubmit }
}

const getInput = (label: string) => screen.getByLabelText<HTMLInputElement>(label)
const fill = (label: string, value: string) => fireEvent.change(getInput(label), { target: { value } })
const submit = (container: HTMLElement) => {
    const form = container.querySelector('form')
    if (form === null) throw new Error('폼이 없다')
    fireEvent.submit(form)
}

const account = createMailboxAccount({ email: 'user@example.com', displayName: null })

describe('처음 값', () => {
    test('포트와 TLS 는 채워 두고 이름의 길이를 서버와 같게 막는다', () => {
        renderForm()

        expect(getInput('IMAP Port').value).toBe('993')
        expect(getInput('SMTP Port').value).toBe('587')
        expect(screen.getAllByRole('switch', { checked: true })).toHaveLength(2)
        expect(getInput('Display Name').maxLength).toBe(100)
        expect(getInput('App Password').type).toBe('password')
        expect(getInput('App Password').required).toBe(true)
    })

    test('계정을 주면 주소와 이름을 채운다', () => {
        renderForm({ account: createMailboxAccount({ email: 'user@example.com', displayName: 'My Name' }) })

        expect(getInput('ID').value).toBe('user@example.com')
        expect(getInput('Display Name').value).toBe('My Name')
        expect(screen.getByRole('button', { name: 'Edit Account' })).toBeDefined()
    })
})

describe('보내기', () => {
    test('보낸 뒤 고쳐서 다시 보내면 고친 값이 간다', async () => {
        const { container, onSubmit } = renderForm({ account })
        fill('Provider', 'daum')
        fill('App Password', 'first')
        submit(container)
        await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
        expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({ smtpHost: 'smtp.daum.net', smtpPort: 465 })

        fill('App Password', 'second')
        submit(container)
        await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(2))
        expect(onSubmit.mock.calls[1]?.[0]).toMatchObject({ credentials: { password: 'second' } })
    })

    test('register 를 쓰는 폼이라 React Compiler 에서 뺀다', async () => {
        const source = await Bun.file(Bun.fileURLToPath(import.meta.resolve('@features/mail/account-form/account-form'))).text()

        expect(source).toStartWith("'use client'\n'use no memo'\n")
    })

    test.each([
        { provider: 'naver', smtpPort: 587 },
        { provider: 'daum', smtpPort: 465 },
    ] as const)('$provider 를 고르면 서버 주소와 포트를 채워 보내고 빈 칸은 뺀다', async ({ provider, smtpPort }) => {
        const { container, onSubmit } = renderForm({ account })
        const domain = provider === 'naver' ? 'naver.com' : 'daum.net'
        fill('Provider', provider)
        fill('App Password', 'test-password')
        expect(getInput('IMAP Host').value).toBe(`imap.${domain}`)

        submit(container)

        await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
        expect(onSubmit.mock.calls[0]?.[0]).toEqual({
            provider,
            email: 'user@example.com',
            displayName: undefined,
            credentials: { username: undefined, password: 'test-password' },
            imapHost: `imap.${domain}`,
            imapPort: 993,
            imapTls: true,
            smtpHost: `smtp.${domain}`,
            smtpPort,
            smtpTls: true,
        })
    })

    test('직접 적은 서버와 끈 TLS 를 그대로 보낸다', async () => {
        const { container, onSubmit } = renderForm()
        fill('ID', ' user@example.com ')
        fill('Username', 'login-name')
        fill('Display Name', 'Alice')
        fill('App Password', 'test-password')
        fill('IMAP Host', 'imap.example.com')
        fill('IMAP Port', '143')
        fill('SMTP Host', 'smtp.example.com')
        fill('SMTP Port', '465')
        fireEvent.click(screen.getByRole('switch', { name: 'IMAP SSL/TLS' }))

        submit(container)

        await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
        expect(onSubmit.mock.calls[0]?.[0]).toEqual({
            provider: 'imap',
            email: 'user@example.com',
            displayName: 'Alice',
            credentials: { username: 'login-name', password: 'test-password' },
            imapHost: 'imap.example.com',
            imapPort: 143,
            imapTls: false,
            smtpHost: 'smtp.example.com',
            smtpPort: 465,
            smtpTls: true,
        })
    })

    test('틀린 칸의 오류를 한꺼번에 보이고 보내지 않는다', async () => {
        const { container, onSubmit } = renderForm()
        fill('ID', 'not-an-email')
        fill('IMAP Port', '70000')

        submit(container)

        const error = await screen.findByText('Enter a valid email address')
        expect(screen.getAllByText('Enter a server address')).toHaveLength(2)
        expect(screen.getAllByText('Port must be between 1 and 65535')).toHaveLength(1)
        expect(getInput('ID').getAttribute('aria-describedby')).toBe(error.id)
        expect(container.querySelector('label[for="email"]')?.getAttribute('data-invalid')).toBe('true')
        expect(['IMAP Host', 'IMAP Port', 'SMTP Host', 'SMTP Port'].map((label) => getInput(label).getAttribute('aria-invalid'))).toEqual([
            'true',
            'true',
            'true',
            'false',
        ])
        expect(onSubmit).not.toHaveBeenCalled()
    })
})

describe('보내기 버튼', () => {
    test('저장하는 동안 막고 문구를 바꾼다', () => {
        renderForm({ isSubmitting: true })
        expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Saving...' }).disabled).toBe(true)
    })

    test('창의 버튼을 쓸 때는 폼 id 만 준다', () => {
        const { container } = renderForm({ id: 'account-add-form', hasSubmitButton: false })
        expect(container.querySelector('form')?.id).toBe('account-add-form')
        expect(screen.queryByRole('button', { name: 'Add Account' })).toBeNull()
    })
})
