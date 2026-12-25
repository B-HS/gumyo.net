import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'
import { MailConnectionDialog } from '@widgets/gumyo/mail-account-detail/mail-connection-dialog.client'

const CONNECTION = {
    username: 'user@example.com',
    hasPassword: true,
    imapHost: 'imap.example.com',
    imapPort: 993,
    imapTls: true,
    smtpHost: 'smtp.example.com',
    smtpPort: 587,
    smtpTls: false,
}
const PATH = '/api/mail/accounts/7/connection'
const PASSWORD = 'test-password'
const WIPE_TITLE = '받아 둔 메일이 지워집니다'

const [handleOpenChange, handleSaved] = [mock<(open: boolean) => void>(), mock()]

const renderDialog = ({ connection = {}, respond = () => createDataResponse({ updated: true }) } = {}) => {
    const queryClient = new QueryClient()
    const calls = stubHub(respond)
    render(
        <MailConnectionDialog
            accountId={7}
            provider='imap'
            target={{ email: 'user@example.com', connection: { ...CONNECTION, ...connection } }}
            open
            onOpenChange={handleOpenChange}
            onSaved={handleSaved}
        />,
        { wrapper: createQueryWrapper(queryClient) },
    )
    return { queryClient, calls }
}

const getInput = (label: string, index = 0) => {
    const input = screen.getAllByLabelText<HTMLInputElement>(label)[index]
    if (!input) throw new Error(`${label} 칸이 없다`)
    return input
}
const type = (label: string, value: string, index = 0) => fireEvent.change(getInput(label, index), { target: { value } })
const getSaveButton = () => screen.getByRole<HTMLButtonElement>('button', { name: '저장' })
const save = () => act(async () => fireEvent.click(getSaveButton()))

beforeEach(() => {
    handleOpenChange.mockClear()
    handleSaved.mockClear()
})
afterEach(() => mock.restore())

test('저장된 값을 채우고 비밀번호는 저장됨으로만 보이며, 바뀐 것이 없으면 저장할 수 없다', () => {
    renderDialog()

    expect(getInput('사용자 이름').value).toBe('user@example.com')
    expect(getInput('주소').value).toBe('imap.example.com')
    expect(getInput('포트', 1).value).toBe('587')
    expect(getInput('비밀번호').value).toBe('')
    expect(screen.getByText(/^저장됨/)).toBeTruthy()
    expect(getSaveButton().disabled).toBe(true)
})

test.each([
    ['받는 서버의 주소', () => type('주소', 'imap.example.org'), '서버를 바꾸려면 비밀번호를 다시 입력하세요.', true],
    ['받는 서버의 포트', () => type('포트', '143'), '서버를 바꾸려면 비밀번호를 다시 입력하세요.', true],
    ['보내는 서버의 포트', () => type('포트', '465', 1), '서버를 바꾸려면 비밀번호를 다시 입력하세요.', false],
    ['TLS 끄기', () => fireEvent.click(getInput('TLS 로 연결')), 'TLS 를 끄려면 비밀번호를 다시 입력하세요.', false],
    ['사용자 이름', () => type('사용자 이름', 'other'), '사용자 이름을 바꾸려면 비밀번호를 다시 입력하세요.', true],
])('%s 는 비밀번호 없이 보내지 않고, 메일이 지워지는 변경만 미리 알린다', async (_, change, reason, isReplaced) => {
    const { calls } = renderDialog()
    change()

    expect(screen.getByText(reason)).toBeTruthy()
    expect(screen.queryByText(WIPE_TITLE) !== null).toBe(isReplaced)
    await save()
    expect(screen.getByText('비밀번호를 입력하세요.')).toBeTruthy()
    expect(calls).toEqual([])
})

test('대소문자만 다른 주소와 TLS 켜기는 비밀번호 없이 바뀐 값만 보낸다', async () => {
    const { calls } = renderDialog()
    type('주소', 'IMAP.example.com')
    fireEvent.click(getInput('TLS 로 연결', 1))

    expect(screen.queryByText(WIPE_TITLE)).toBeNull()
    await save()
    expect(calls.map(({ method, path, body }) => ({ method, path, body }))).toEqual([
        { method: 'PATCH', path: PATH, body: { imapHost: 'IMAP.example.com', smtpTls: true } },
    ])
    expect(handleSaved).toHaveBeenCalledTimes(1)
    expect(handleOpenChange).toHaveBeenCalledWith(false)
})

test('비밀번호만 바꾸면 사용자 이름은 그대로 두고, 보낸 비밀번호를 캐시에 남기지 않는다', async () => {
    const { calls, queryClient } = renderDialog()
    type('비밀번호', PASSWORD)

    expect(screen.queryByText(WIPE_TITLE)).toBeNull()
    await save()
    expect(calls[0]?.body).toEqual({ credentials: { password: PASSWORD } })
    const kept = queryClient
        .getMutationCache()
        .getAll()
        .map(({ state }) => state)
    expect(JSON.stringify(kept)).not.toContain(PASSWORD)
})

test('사용자 이름을 비우면 이메일로 돌아가도록 null 을 보낸다', async () => {
    const { calls } = renderDialog({ connection: { username: 'other' } })
    type('사용자 이름', '')
    type('비밀번호', PASSWORD)

    expect(screen.getByText(WIPE_TITLE)).toBeTruthy()
    await save()
    expect(calls[0]?.body).toEqual({ credentials: { password: PASSWORD, username: null } })
})

test.each([
    ['credentials', '비밀번호', '서버를 바꾸려면 비밀번호를 다시 입력하세요.'],
    ['imapHost', '주소', '연결할 수 없는 주소입니다.'],
])('hub 가 %s 를 거절하면 그 칸 아래에 알리고 창을 닫지 않는다', async (path, label, message) => {
    renderDialog({
        respond: () =>
            Response.json(
                { success: false, error: { code: 'VALIDATION_ERROR', message: 'invalid', fields: [{ path, reason: 'required' }] } },
                { status: 400 },
            ),
    })
    fireEvent.click(getInput('TLS 로 연결', 1))
    await save()

    expect(screen.getByText(message)).toBeTruthy()
    expect(getInput(label).getAttribute('aria-invalid')).toBe('true')
    expect(handleOpenChange).not.toHaveBeenCalled()
    expect(handleSaved).not.toHaveBeenCalled()
})
