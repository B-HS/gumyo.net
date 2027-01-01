import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { MailboxAccount } from '@entities/mailbox/mailbox.schema'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createMailboxAccount } from '@tests/support/mail/create-mailbox-data'
import { createMailWrapper } from '@tests/support/mail/mail-wrapper'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

const { showSuccess, showError } = setUpFakeToast()
const push = mock()

const readAuth = mock<(path: string) => unknown>()

mock.module('@entities/auth/auth-client', () => ({ authClient: createTestAuthClient(async (path) => Response.json(readAuth(path))) }))
mock.module('@shared/mail/i18n/navigation', () => ({ useRouter: () => ({ push }), usePathname: () => '/mail/settings' }))

const { AccountManager } = await import('@widgets/mail/account-settings/account-manager.client')

const FAILED_ACCOUNT = createMailboxAccount({
    id: 7,
    email: 'err@example.com',
    displayName: null,
    lastSyncStatus: 'error',
    signature: 'My signature',
})
const WORK_ACCOUNT = createMailboxAccount({ id: 8, email: 'work@example.com', displayName: 'Work' })
const PASSED = { success: true, imap: { success: true }, smtp: { success: true } }
const SERVER = { host: null, port: 993, tls: true }
const PROVIDERS = (['gmail', 'naver', 'daum', 'imap'] as const).map((id) => ({
    id,
    method: id === 'gmail' ? 'oauth' : 'password',
    isAvailable: true,
    imap: SERVER,
    smtp: SERVER,
}))
const SETTINGS_PATH = '/en/mail/settings'
const GMAIL_SCOPES = ['https://www.googleapis.com/auth/gmail.modify', 'https://www.googleapis.com/auth/gmail.send']

const acknowledge = ({ method }: HubCall) => createDataResponse(method === 'DELETE' ? { deleted: true } : { updated: true })

const renderManager = (accounts: MailboxAccount[], respond: (call: HubCall) => Response | Promise<Response> = acknowledge) => {
    const calls = stubHub((call) => {
        if (call.method !== 'GET') return respond(call)
        return createDataResponse(call.path === '/api/mail/providers' ? PROVIDERS : accounts)
    })
    render(<AccountManager />, { wrapper: createMailWrapper() })
    const findChanges = () => calls.filter(({ method }) => method !== 'GET')
    return { calls, findChanges }
}

const clickButton = async (name: string) => fireEvent.click(await screen.findByRole('button', { name }))
const fill = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const waitForDialogToClose = () => waitFor(() => expect(screen.queryByRole('dialog') === null).toBe(true))
const pressDelete = async () => {
    await clickButton('Delete')
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete' }))
}

beforeEach(() => {
    push.mockReset()
    readAuth.mockReset()
    readAuth.mockReturnValue(null)
    window.history.replaceState({}, '', SETTINGS_PATH)
})

afterEach(() => {
    mock.restore()
    window.history.replaceState({}, '', '/')
})

describe('구역', () => {
    test('계정 수와 두 구역을 보인다', async () => {
        renderManager([FAILED_ACCOUNT, WORK_ACCOUNT])

        const section = await screen.findByRole('region', { name: 'Connected Accounts' })
        await waitFor(() => expect(section.querySelector('[data-slot=count-text]')?.textContent).toBe('2'))
        expect(screen.getByRole('region', { name: 'Add Account' })).toBeDefined()
    })
})

describe('줄의 동작', () => {
    test('다시 동기화하고 새 메일의 수를 알린다', async () => {
        const { findChanges } = renderManager([FAILED_ACCOUNT], () =>
            createDataResponse({ added: 3, updated: 0, deleted: 0, durationMs: 5, isSkipped: false }),
        )

        await clickButton('Retry sync')

        await waitFor(() => expect(showSuccess).toHaveBeenCalledWith('3 new messages'))
        expect(findChanges()).toMatchObject([{ path: '/api/mail/sync', body: { accountId: 7 } }])
    })

    test('다시 동기화하다 막히면 기다릴 시간을 함께 알린다', async () => {
        renderManager([FAILED_ACCOUNT], () => new Response(null, { status: 429, headers: { 'Retry-After': '37' } }))

        await clickButton('Retry sync')

        const description = 'Too many requests. Please try again in 37 seconds'
        await waitFor(() => expect(showError.mock.calls).toEqual([['Sync failed', { description }]]))
    })

    test('메일 서버가 거절하면 그 이유를 알린다', async () => {
        renderManager([WORK_ACCOUNT], () => createDataResponse({ ...PASSED, success: false, error: 'Bad login' }))

        await clickButton('Test Connection')

        await waitFor(() => expect(showError.mock.calls).toEqual([['Connection failed: Bad login']]))
    })

    test('두 계정을 함께 확인해도 결과를 모두 알리고 자기 줄의 표시만 끝낸다', async () => {
        const answers = new Map<string, (response: Response) => void>()
        renderManager([FAILED_ACCOUNT, WORK_ACCOUNT], ({ path }) => new Promise((resolve) => answers.set(path, resolve)))
        const buttons = await screen.findAllByRole('button', { name: 'Test Connection' })
        buttons.forEach((button) => fireEvent.click(button))
        await waitFor(() => expect(answers.size).toBe(2))

        answers.get('/api/mail/accounts/7/test')?.(createDataResponse(PASSED))

        await waitFor(() => expect(showSuccess).toHaveBeenCalledTimes(1))
        await waitFor(() => expect(buttons.map((button) => button.getAttribute('aria-busy'))).toEqual([null, 'true']))
        answers.get('/api/mail/accounts/8/test')?.(createDataResponse(PASSED))
        await waitFor(() => expect(showSuccess).toHaveBeenCalledTimes(2))
    })
})

describe('삭제', () => {
    test('확인한 계정만 지운다', async () => {
        const { findChanges } = renderManager([WORK_ACCOUNT])

        await pressDelete()

        await waitFor(() => expect(showSuccess).toHaveBeenCalledWith('Account removed'))
        expect(findChanges()).toMatchObject([{ method: 'DELETE', path: '/api/mail/accounts/8' }])
    })

    test('지우지 못하면 이유를 알리고 성공으로 알리지 않는다', async () => {
        renderManager([WORK_ACCOUNT], () => createErrorResponse(500, 'INTERNAL_ERROR', 'Server is busy'))

        await pressDelete()

        await waitFor(() => expect(showError.mock.calls).toEqual([['Failed: Something went wrong on the server']]))
        expect(showSuccess).not.toHaveBeenCalled()
        expect(screen.getByText('Work')).toBeDefined()
    })
})

describe('고치기', () => {
    test('저장된 값을 보이고 고친 값만 바꿔 저장한다', async () => {
        const { findChanges } = renderManager([createMailboxAccount({ id: 8, displayName: 'Work', signature: 'My signature' })])
        await clickButton('Edit Account')

        expect(screen.getByLabelText('ID')).toMatchObject({ disabled: true, value: 'test@example.com' })
        expect(screen.getByLabelText('Display Name')).toMatchObject({ value: 'Work', maxLength: 100 })
        expect(screen.getByLabelText('Signature')).toMatchObject({ value: 'My signature', maxLength: 10000 })
        fireEvent.click(screen.getByRole('switch', { name: 'Active' }))
        await clickButton('Save')

        await waitForDialogToClose()
        expect(findChanges()).toMatchObject([
            { method: 'PATCH', path: '/api/mail/accounts/8', body: { displayName: 'Work', signature: 'My signature', isActive: false } },
        ])
        expect(showSuccess).toHaveBeenCalledWith('Account updated')
    })

    test.each([true, false])('첨부의 자동 저장이 %p 이면 반대로 바꿔 저장한다', async (savesAttachments) => {
        const { findChanges } = renderManager([createMailboxAccount({ savesAttachments })])
        await clickButton('Edit Account')

        const toggle = screen.getByRole('switch', { name: 'Save attachments' })
        expect(toggle.getAttribute('aria-checked')).toBe(String(savesAttachments))
        fireEvent.click(toggle)
        await clickButton('Save')

        await waitFor(() => expect(findChanges()).toMatchObject([{ body: { isActive: true, savesAttachments: !savesAttachments } }]))
    })

    test('비운 칸은 null 로 보내 서버가 지우게 한다', async () => {
        const { findChanges } = renderManager([createMailboxAccount({ displayName: 'Work', signature: 'My signature' })])
        await clickButton('Edit Account')

        fill('Display Name', ' ')
        fill('Signature', '')
        await clickButton('Save')

        await waitFor(() => expect(findChanges()).toMatchObject([{ body: { displayName: null, signature: null, isActive: true } }]))
    })

    test('저장하지 못하면 입력한 값을 두고 알린다', async () => {
        renderManager([WORK_ACCOUNT], () => createErrorResponse(500, 'INTERNAL_ERROR', 'Server is busy'))
        await clickButton('Edit Account')

        fill('Display Name', 'Changed')
        await clickButton('Save')

        await waitFor(() => expect(showError.mock.calls).toEqual([['Failed: Something went wrong on the server']]))
        expect(screen.getByLabelText('Display Name')).toMatchObject({ value: 'Changed' })
    })

    test('닫았다가 다시 열면 저장된 값에서 시작한다', async () => {
        const { findChanges } = renderManager([WORK_ACCOUNT])
        await clickButton('Edit Account')
        fill('Display Name', 'Changed')

        await clickButton('Close')
        await waitForDialogToClose()
        await clickButton('Edit Account')

        expect(screen.getByLabelText('Display Name')).toMatchObject({ value: 'Work' })
        expect(findChanges()).toEqual([])
    })
})

describe('IMAP 계정', () => {
    const openForm = async (respond?: (call: HubCall) => Response) => {
        const manager = renderManager([], respond)
        await clickButton('Add IMAP Account')
        const dialog = within(screen.getByRole('dialog', { name: 'Add Mail Account' }))
        fireEvent.click(await dialog.findByRole('radio', { name: 'Naver Mail' }))
        return { ...manager, dialog }
    }

    test('연결을 확인한 값만 추가하고 새 계정을 연다', async () => {
        const { findChanges, dialog } = await openForm(({ path }) => createDataResponse(path.endsWith('/test') ? PASSED : { id: 42 }))
        const addButton = dialog.getByRole<HTMLButtonElement>('button', { name: 'Add Account' })
        expect(dialog.queryByRole('radio', { name: 'Gmail' })).toBeNull()
        expect(dialog.queryByRole('group', { name: 'Incoming server (IMAP)' })).toBeNull()

        fill('Email', 'me@example.com')
        fill('Password', 'test-password')
        expect(addButton.disabled).toBe(true)
        fireEvent.click(dialog.getByRole('button', { name: 'Test Connection' }))
        await waitFor(() => expect(addButton.disabled).toBe(false))
        fireEvent.click(addButton)

        await waitFor(() => expect(push).toHaveBeenCalledWith('/mail?accountId=42'))
        const body = { provider: 'naver', email: 'me@example.com', credentials: { password: 'test-password' } }
        expect(findChanges().map(({ path, body: sent }) => [path, sent])).toEqual([
            ['/api/mail/accounts/test', body],
            ['/api/mail/accounts', body],
        ])
        expect(showSuccess).toHaveBeenCalledWith('Account added')
        await waitForDialogToClose()
    })

    test('값이 틀리면 창을 두고 칸마다 알린다', async () => {
        const { findChanges, dialog } = await openForm()
        fireEvent.click(dialog.getByRole('radio', { name: 'Other (IMAP)' }))

        fireEvent.click(dialog.getByRole('button', { name: 'Test Connection' }))

        expect(await screen.findByText('Enter an email address.')).toBeDefined()
        expect(screen.getAllByText('Enter a server address.')).toHaveLength(2)
        expect(findChanges()).toEqual([])
    })

    test('이미 연결한 계정이면 이메일 아래에만 알린다', async () => {
        const { dialog } = await openForm(({ path }) =>
            path.endsWith('/test') ? createDataResponse(PASSED) : createErrorResponse(409, 'MAIL_ACCOUNT_ALREADY_EXISTS', 'exists'),
        )
        const addButton = dialog.getByRole<HTMLButtonElement>('button', { name: 'Add Account' })
        fill('Email', 'me@example.com')
        fill('Password', 'test-password')
        fireEvent.click(dialog.getByRole('button', { name: 'Test Connection' }))
        await waitFor(() => expect(addButton.disabled).toBe(false))
        fireEvent.click(addButton)

        await waitFor(() => expect(screen.getByLabelText('Email').getAttribute('aria-invalid')).toBe('true'))
        expect(showError).not.toHaveBeenCalled()
        expect(push).not.toHaveBeenCalled()
    })
})

describe('Google 에서 돌아왔을 때', () => {
    const renderReturn = (query: string, accounts: MailboxAccount[]) => {
        window.history.replaceState({}, '', `${SETTINGS_PATH}?${query}`)
        return renderManager(accounts)
    }

    test('목록에 있는 주소를 목록의 표기로 알리고 받은 적 없는 새 계정을 연다', async () => {
        renderReturn('success=true&email=Connected%40example.com', [
            FAILED_ACCOUNT,
            createMailboxAccount({ id: 9, email: 'connected@example.com', lastSyncAt: null }),
            createMailboxAccount({ id: 8, lastSyncAt: null }),
        ])

        await waitFor(() => expect(push.mock.calls).toEqual([['/mail?accountId=9']]))
        expect(showSuccess.mock.calls).toEqual([['connected@example.com connected']])
        expect(window.location.search).toBe('')
    })

    test('이미 받던 계정을 다시 인증하면 받은 적 없는 다른 계정을 열지 않는다', async () => {
        renderReturn('success=true&email=err%40example.com', [FAILED_ACCOUNT, createMailboxAccount({ id: 9, lastSyncAt: null })])

        await waitFor(() => expect(showSuccess).toHaveBeenCalledWith('err@example.com connected'))
        expect(push).not.toHaveBeenCalled()
    })

    test('목록에 없는 주소의 문구는 알림에 쓰지 않는다', async () => {
        renderReturn('success=true&email=forged%20message', [createMailboxAccount({ id: 9, lastSyncAt: null })])

        await waitFor(() => expect(push).toHaveBeenCalledWith('/mail?accountId=9'))
        expect(showSuccess).not.toHaveBeenCalled()
    })

    test('모두 받은 적이 있으면 설정 화면에 남는다', async () => {
        renderReturn('success=true&email=err%40example.com', [FAILED_ACCOUNT])

        await waitFor(() => expect(showSuccess).toHaveBeenCalledWith('err@example.com connected'))
        expect(push).not.toHaveBeenCalled()
    })

    test.each<[string, string[], string[][], string[][]]>([
        ['있으면 연결됐다고', GMAIL_SCOPES, [['Google account linked']], []],
        ['없으면 권한이 빠졌다고', ['openid', 'email'], [], [['Your Google account is linked, but Gmail access was not allowed']]],
    ])('연결된 Google 계정에 Gmail 권한이 %s 알린다', async (_name, scopes, successes, errors) => {
        readAuth.mockReturnValue([{ id: 'linked-1', providerId: 'google', scopes }])
        renderReturn('linked=google', [FAILED_ACCOUNT])

        await waitFor(() => expect([showSuccess.mock.calls, showError.mock.calls]).toEqual([successes, errors]))
        expect(push).not.toHaveBeenCalled()
        expect(window.location.search).toBe('')
    })

    test('주소에만 연결됐다고 적혀 있으면 알리지 않는다', async () => {
        readAuth.mockReturnValue([{ id: 'linked-1', providerId: 'github', scopes: [] }])
        renderReturn('linked=google', [FAILED_ACCOUNT])

        await waitFor(() => expect(readAuth).toHaveBeenCalledWith('/api/auth/list-accounts'))
        await Bun.sleep(0)
        expect(showSuccess).not.toHaveBeenCalled()
        expect(window.location.search).toBe('')
    })

    test.each([
        ['oauth_denied', 'Google authorization was cancelled'],
        ['access_denied', 'Google authorization was cancelled'],
        ['state_mismatch', 'Authorization expired. Please try again'],
        ['invalid_code', 'Google authorization failed'],
        ['MAIL_OAUTH_ACCOUNT_TAKEN', 'This Gmail account is already connected by another user'],
        ['MAIL_ACCOUNT_LIMIT_EXCEEDED', 'You cannot add any more mail accounts'],
        ['RATE_LIMIT_EXCEEDED', 'Too many requests. Please try again later'],
        ['SERVICE_UNAVAILABLE', 'The service is not available right now. Please try again later'],
        ["email_doesn't_match", 'Only the Google account with the same address as your login can be linked'],
        ['account_already_linked_to_different_user', 'This Google account is already linked to another user'],
        ['unable_to_link_account', 'A Google account without a verified email cannot be linked'],
        ['constructor', 'An unknown error occurred'],
        ['forged message', 'An unknown error occurred'],
    ])('오류 코드 %s 는 정해진 문구로만 알린다', (code, message) => {
        renderReturn(`error=${encodeURIComponent(code)}`, [FAILED_ACCOUNT])

        expect(showError.mock.calls).toEqual([[message]])
        expect(window.location.search).toBe('')
    })
})
