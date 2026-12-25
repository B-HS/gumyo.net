import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { MailboxAccount } from '@entities/mailbox/mailbox.schema'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createMailboxAccount } from '@tests/support/mail/create-mailbox-data'
import { createMailQueryClient, createMailWrapper } from '@tests/support/mail/mail-wrapper'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const USER = { id: 'user-1', name: '홍길동', email: 'hong@example.com' }
const GOOGLE_ACCOUNT = { id: 'linked-1', providerId: 'google', accountId: 'google-1' }

const { showSuccess, showError } = setUpFakeToast()
const push = mock()
const listAccounts = mock<() => Response>()

mock.module('@entities/auth/auth-client', () => ({
    authClient: createTestAuthClient(async (path) => (path.endsWith('/list-accounts') ? listAccounts() : Response.json({ user: USER }))),
}))
mock.module('@shared/mail/i18n/navigation', () => ({ useRouter: () => ({ push }) }))

const { GmailConnectCard } = await import('@widgets/mail/gmail-connect/gmail-connect-card.client')

const renderCard = (accounts: MailboxAccount[], respondToCreate = () => createDataResponse({ id: 31 })) => {
    const calls = stubHub(({ method }) => (method === 'POST' ? respondToCreate() : createDataResponse(accounts)))
    const queryClient = createMailQueryClient()
    const { container } = render(<GmailConnectCard />, { wrapper: createMailWrapper(queryClient) })
    const waitForData = () =>
        waitFor(() => {
            expect(listAccounts).toHaveBeenCalled()
            expect(calls).not.toHaveLength(0)
            expect(queryClient.isFetching()).toBe(0)
        })
    return { calls, container, waitForData }
}

beforeEach(() => {
    push.mockReset()
    listAccounts.mockReset()
    listAccounts.mockImplementation(() => Response.json([GOOGLE_ACCOUNT]))
})

afterEach(() => {
    mock.restore()
})

test.each<[string, () => Response, MailboxAccount[]]>([
    ['Google 로 로그인한 적이 없으면', () => Response.json([]), []],
    ['Gmail 계정이 이미 있으면', () => Response.json([GOOGLE_ACCOUNT]), [createMailboxAccount({ provider: 'gmail' })]],
    ['연결 목록을 읽지 못하면', () => Response.json({ message: 'down' }, { status: 500 }), []],
])('%s 아무것도 그리지 않는다', async (_name, respond, accounts) => {
    listAccounts.mockImplementation(respond)
    const { container, waitForData } = renderCard(accounts)

    await waitForData()

    expect(container.innerHTML).toBe('')
})

test('로그인한 주소로 Gmail 을 연결하고 새 계정을 연다', async () => {
    const { calls } = renderCard([])

    fireEvent.click(await screen.findByRole('button', { name: 'Connect Gmail' }))

    await waitFor(() => expect(push).toHaveBeenCalledWith('/mail?accountId=31'))
    expect(calls.find(({ method }) => method === 'POST')).toMatchObject({
        path: '/api/mail/accounts',
        body: { provider: 'gmail', email: USER.email, betterAuthAccountId: GOOGLE_ACCOUNT.id },
    })
    expect(showSuccess).toHaveBeenCalledWith('Gmail connected')
})

test('연결에 실패하면 서버의 문구를 보이고 화면에 남는다', async () => {
    renderCard([], () => createErrorResponse(409, 'CONFLICT', 'Already connected'))

    fireEvent.click(await screen.findByRole('button', { name: 'Connect Gmail' }))

    await waitFor(() => expect(showError.mock.calls).toEqual([['Already connected']]))
    expect(push).not.toHaveBeenCalled()
})
