import { zodResolver } from '@hookform/resolvers/zod'
import { expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import type { FC } from 'react'
import { useForm } from 'react-hook-form'
import { MAIL_ACCOUNT_FORM_LABELS } from '@features/gumyo/mail-account/mail-account-form-labels.constant'
import {
    type MailConnectionFormValues,
    createMailConnectionFormSchema,
    toMailServerValues,
} from '@features/mail-account-form/mail-connection-form.schema'
import { MailServerFields } from '@features/mail-account-form/mail-server-fields.client'
import { MailTestResult } from '@features/mail-account-form/mail-test-result'
import { createGmailConnectUrl } from '@features/gumyo/mail-account/mail-account-url'

const handleSubmit = mock<(values: MailConnectionFormValues) => void>()

const Form: FC = () => {
    const form = useForm<MailConnectionFormValues>({
        resolver: zodResolver(createMailConnectionFormSchema(MAIL_ACCOUNT_FORM_LABELS.invalid)),
        defaultValues: {
            provider: 'imap',
            email: 'user@example.com',
            displayName: '',
            username: '',
            password: 'test-password',
            ...toMailServerValues({ imap: { host: null, port: 993, tls: true }, smtp: { host: null, port: 587, tls: true } }),
        },
    })

    return (
        <form onSubmit={(event) => void form.handleSubmit(handleSubmit)(event)}>
            <MailServerFields control={form.control} labels={MAIL_ACCOUNT_FORM_LABELS} />
            <button type='submit'>확인</button>
        </form>
    )
}

const getServer = (name: string) => within(screen.getByRole('group', { name }))
const submit = () => act(async () => fireEvent.click(screen.getByRole('button', { name: '확인' })))

test('기본 포트를 채우고 두 서버의 입력을 따로 보낸다', async () => {
    render(<Form />)
    const imap = getServer('받는 서버(IMAP)')
    const smtp = getServer('보내는 서버(SMTP)')
    expect(imap.getByRole<HTMLInputElement>('textbox', { name: '포트' }).value).toBe('993')

    await submit()
    const host = imap.getByRole('textbox', { name: '주소' })
    expect(host.getAttribute('aria-invalid')).toBe('true')
    expect(document.activeElement).toBe(host)
    expect(handleSubmit).not.toHaveBeenCalled()

    fireEvent.change(host, { target: { value: ' imap.example.com ' } })
    fireEvent.change(smtp.getByRole('textbox', { name: '주소' }), { target: { value: 'smtp.example.com' } })
    fireEvent.change(smtp.getByRole('textbox', { name: '포트' }), { target: { value: '465' } })
    fireEvent.click(smtp.getByRole('switch', { name: 'TLS 로 연결' }))
    await submit()

    expect(handleSubmit.mock.lastCall?.[0]).toMatchObject({
        imapHost: 'imap.example.com',
        imapPort: '993',
        imapTls: true,
        smtpHost: 'smtp.example.com',
        smtpPort: '465',
        smtpTls: false,
    })
})

test('받기와 보내기의 결과와 서버가 준 이유를 따로 보인다', () => {
    render(
        <MailTestResult
            result={{ imap: { success: true }, smtp: { success: false, error: 'the mail server does not answer' } }}
            labels={MAIL_ACCOUNT_FORM_LABELS.result}
        />,
    )

    expect(screen.getAllByRole('definition').map(({ textContent }) => textContent)).toEqual(['성공', '실패the mail server does not answer'])
})

test('Gmail 연결 주소에 돌아올 절대 주소를 싣는다', () => {
    const url = new URL(createGmailConnectUrl('/manage/mail/accounts', 'https://example.com'))

    expect(url.pathname).toBe('/api/mail/accounts/connect/google')
    expect(url.searchParams.get('redirect')).toBe('https://example.com/manage/mail/accounts')
})
