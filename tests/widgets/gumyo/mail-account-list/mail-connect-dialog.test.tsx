import { afterEach, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'
import { MailConnectDialog } from '@widgets/gumyo/mail-account-list/mail-connect-dialog.client'

const RETURN_PATH = '/manage/mail/accounts'
const SERVER = { host: null, port: 993, tls: true }
const PROVIDERS = [
    { id: 'gmail', method: 'oauth', isAvailable: true, imap: null, smtp: null },
    { id: 'naver', method: 'password', isAvailable: true, imap: { ...SERVER, host: 'imap.naver.com' }, smtp: { ...SERVER, host: 'smtp.naver.com' } },
    { id: 'daum', method: 'password', isAvailable: false, imap: SERVER, smtp: SERVER },
    { id: 'imap', method: 'password', isAvailable: true, imap: SERVER, smtp: { ...SERVER, port: 587 } },
]
const PASSED = { success: true, imap: { success: true }, smtp: { success: true } }
const FAILED = { success: false, error: 'login failed', imap: { success: true }, smtp: { success: false, error: 'login failed' } }
const PASSWORD = 'test-password'

const handleOpenChange = mock<(open: boolean) => void>()

const renderDialog = async ({
    respond = () => createDataResponse(PASSED),
    providers = PROVIDERS,
}: { respond?: (call: HubCall) => Response; providers?: typeof PROVIDERS } = {}) => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const calls = stubHub((call) => (call.path === '/api/mail/providers' ? createDataResponse(providers) : respond(call)))
    render(<MailConnectDialog open returnPath={RETURN_PATH} onOpenChange={handleOpenChange} />, { wrapper: createQueryWrapper(queryClient) })
    await screen.findByRole('radio', { name: 'Gmail' })

    return { queryClient, listSent: () => calls.filter(({ method }) => method === 'POST').map(({ path, body }) => ({ path, body })) }
}

const choose = (name: string) => fireEvent.click(screen.getByRole('radio', { name }))
const getInput = (label: string) => screen.getByLabelText<HTMLInputElement>(label)
const type = (label: string, value: string) => fireEvent.change(getInput(label), { target: { value } })
const press = (name: string) => act(async () => fireEvent.click(screen.getByRole('button', { name })))
const getSaveButton = () => screen.getByRole<HTMLButtonElement>('button', { name: '연결' })

beforeEach(() => handleOpenChange.mockClear())
afterEach(() => mock.restore())

test('고른 서비스에 필요한 칸만 보이고, 설정되지 않은 서비스는 막고 알린다', async () => {
    await renderDialog()

    expect(screen.queryByLabelText('비밀번호')).toBeNull()
    expect(screen.getByRole<HTMLButtonElement>('radio', { name: '다음 메일' }).disabled).toBe(true)
    expect(screen.getByText('아직 설정되지 않아 연결할 수 없습니다: 다음 메일')).toBeTruthy()

    choose('네이버 메일')
    expect(getInput('비밀번호').type).toBe('password')
    expect(getInput('비밀번호').autocomplete).toBe('new-password')
    expect(screen.queryByRole('group', { name: '받는 서버(IMAP)' })).toBeNull()

    type('비밀번호', PASSWORD)
    choose('직접 입력(IMAP)')
    expect(getInput('비밀번호').value).toBe('')
    expect(screen.getAllByLabelText<HTMLInputElement>('포트').map(({ value }) => value)).toEqual(['993', '587'])
})

test('Gmail 은 돌아올 절대 주소를 싣고 hub 의 연결 주소로 옮긴다', async () => {
    const assign = spyOn(window.location, 'assign').mockImplementation(() => undefined)
    const { listSent } = await renderDialog()

    choose('Gmail')
    expect(screen.queryByLabelText('이메일')).toBeNull()
    await press('Google 로 이동')

    const url = new URL(String(assign.mock.lastCall?.[0]))
    expect(url.pathname).toBe('/api/mail/accounts/connect/google')
    expect(url.searchParams.get('redirect')).toBe(`${window.location.origin}${RETURN_PATH}`)
    expect(listSent()).toEqual([])
})

test('확인을 통과한 값만 저장하고, 값을 고치면 다시 확인해야 한다', async () => {
    const { queryClient, listSent } = await renderDialog({
        respond: ({ path }) => createDataResponse(path.endsWith('/test') ? PASSED : { id: 9 }),
    })

    choose('네이버 메일')
    type('이메일', 'user@naver.com')
    type('비밀번호', PASSWORD)
    expect(getSaveButton().disabled).toBe(true)

    await press('연결 확인')
    expect(screen.getAllByText('성공')).toHaveLength(2)
    expect(getSaveButton().disabled).toBe(false)

    type('비밀번호', 'other-password')
    expect(screen.queryByText('성공')).toBeNull()
    expect(getSaveButton().disabled).toBe(true)

    await press('연결 확인')
    await press('연결')
    const body = { provider: 'naver', email: 'user@naver.com', credentials: { password: 'other-password' } }
    expect(listSent().slice(1)).toEqual([
        { path: '/api/mail/accounts/test', body },
        { path: '/api/mail/accounts', body },
    ])
    expect(handleOpenChange).toHaveBeenCalledWith(false)
    const kept = queryClient
        .getMutationCache()
        .getAll()
        .map(({ state }) => state)
    expect(JSON.stringify(kept)).not.toContain('password')
})

test('확인에 실패하면 받기와 보내기의 결과를 나누어 보이고 저장을 막는다', async () => {
    await renderDialog({ respond: () => createDataResponse(FAILED) })

    choose('네이버 메일')
    type('이메일', 'user@naver.com')
    type('비밀번호', PASSWORD)
    await press('연결 확인')

    expect(screen.getAllByRole('definition').map(({ textContent }) => textContent)).toEqual(['성공', '실패login failed'])
    expect(getSaveButton().disabled).toBe(true)
})

test('hub 가 거절한 칸 아래에 이유를 보이고 입력을 유지한다', async () => {
    await renderDialog({
        respond: () =>
            Response.json(
                { success: false, error: { code: 'VALIDATION_ERROR', message: 'invalid', fields: [{ path: 'smtpHost', reason: 'invalid_value' }] } },
                { status: 400 },
            ),
    })

    choose('직접 입력(IMAP)')
    type('이메일', 'user@example.com')
    type('비밀번호', PASSWORD)
    const [imapHost, smtpHost] = screen.getAllByLabelText<HTMLInputElement>('주소')
    if (!imapHost || !smtpHost) throw new Error('서버 주소 칸이 없다')
    fireEvent.change(imapHost, { target: { value: 'imap.example.com' } })
    fireEvent.change(smtpHost, { target: { value: 'smtp.example.com' } })
    await press('연결 확인')

    expect(screen.getByText('연결할 수 없는 주소입니다.')).toBeTruthy()
    expect(document.activeElement).toBe(smtpHost)
    expect(smtpHost.value).toBe('smtp.example.com')
    expect(getInput('비밀번호').value).toBe(PASSWORD)
})

test('이미 연결한 계정이면 창을 닫지 않고 이메일 아래에 알린다', async () => {
    await renderDialog({
        respond: ({ path }) =>
            path.endsWith('/test') ? createDataResponse(PASSED) : createErrorResponse(409, 'MAIL_ACCOUNT_ALREADY_EXISTS', 'already exists'),
    })

    choose('네이버 메일')
    type('이메일', 'user@naver.com')
    type('비밀번호', PASSWORD)
    await press('연결 확인')
    await press('연결')

    expect(screen.getByText('이미 연결한 메일 계정입니다.')).toBeTruthy()
    expect(getInput('이메일').getAttribute('aria-invalid')).toBe('true')
    expect(handleOpenChange).not.toHaveBeenCalled()
})
