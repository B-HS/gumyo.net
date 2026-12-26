import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { MailboxAccount } from '@entities/mailbox/mailbox.schema'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createMailboxAccount } from '@tests/support/mail/create-mailbox-data'
import { createMailQueryClient, createMailWrapper } from '@tests/support/mail/mail-wrapper'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const USER = { id: 'user-1', name: '홍길동', email: 'hong@example.com' }
const GMAIL_SCOPES = ['https://www.googleapis.com/auth/gmail.modify', 'https://www.googleapis.com/auth/gmail.send']
const GOOGLE_ACCOUNT = { id: 'linked-1', providerId: 'google', accountId: 'google-1', scopes: ['openid', ...GMAIL_SCOPES] }
const LIMITED_GOOGLE_ACCOUNT = { ...GOOGLE_ACCOUNT, id: 'linked-2', scopes: ['openid', 'email'] }
const GITHUB_ACCOUNT = { id: 'linked-3', providerId: 'github', accountId: '1', scopes: [] }
const SETTINGS_PATH = '/en/mail/settings'

const { showSuccess, showError } = setUpFakeToast()
const push = mock()
const listAccounts = mock<() => Response | Promise<Response>>()
const linkSocial = mock<(body: unknown) => Promise<Response>>()

mock.module('@entities/auth/auth-client', () => ({
    authClient: createTestAuthClient(async (path, body) => {
        if (path === '/api/auth/list-accounts') return listAccounts()
        if (path === '/api/auth/link-social') return linkSocial(body)
        return Response.json({ user: USER })
    }),
}))
mock.module('@shared/mail/i18n/navigation', () => ({ useRouter: () => ({ push }) }))

const { GmailConnectCard } = await import('@widgets/mail/gmail-connect/gmail-connect-card.client')

const renderCard = (accounts: MailboxAccount[], respondToCreate = () => createDataResponse({ id: 31 })) => {
    const calls = stubHub(({ method }) => (method === 'POST' ? respondToCreate() : createDataResponse(accounts)))
    const queryClient = createMailQueryClient()
    render(<GmailConnectCard />, { wrapper: createMailWrapper(queryClient) })
    const waitForData = () =>
        waitFor(() => {
            expect(listAccounts).toHaveBeenCalled()
            expect(calls).not.toHaveLength(0)
            expect(queryClient.isFetching()).toBe(0)
        })
    return { calls, waitForData }
}

beforeEach(() => {
    push.mockReset()
    linkSocial.mockReset()
    linkSocial.mockImplementation(async () => Response.json({ url: 'https://accounts.google.example/', redirect: false }))
    window.history.replaceState({}, '', SETTINGS_PATH)
    listAccounts.mockReset()
    listAccounts.mockImplementation(() => Response.json([GOOGLE_ACCOUNT]))
})

afterEach(() => {
    mock.restore()
    window.history.replaceState({}, '', '/')
})

const listButtons = () => screen.queryAllByRole('button').map(({ textContent }) => textContent)

test.each<[string, object[], MailboxAccount[], string, string[]]>([
    ['Google 이 없으면 연결 버튼만', [GITHUB_ACCOUNT], [], 'Not linked', ['Link Google account']],
    ['권한이 모자라면 허용과 연결을', [LIMITED_GOOGLE_ACCOUNT], [], 'No Gmail access', ['Allow Gmail access', 'Connect Gmail']],
    ['권한이 있으면 Gmail 연결만', [LIMITED_GOOGLE_ACCOUNT, GOOGLE_ACCOUNT], [], 'Linked', ['Connect Gmail']],
    ['Gmail 계정까지 있으면 상태만', [GOOGLE_ACCOUNT], [createMailboxAccount({ provider: 'gmail' })], 'Linked', []],
])('%s 보인다', async (_name, linkedAccounts, accounts, status, buttons) => {
    listAccounts.mockImplementation(() => Response.json(linkedAccounts))
    const { waitForData } = renderCard(accounts)

    await waitForData()

    expect(await screen.findByText(status)).toBeDefined()
    expect(listButtons()).toEqual(buttons)
})

test('연결 목록을 읽지 못하면 연결 안 됨으로 보이지 않고 다시 읽을 수 있다', async () => {
    listAccounts.mockImplementation(() => Response.json({ message: 'down' }, { status: 500 }))
    renderCard([])

    expect(await screen.findByText('Unknown')).toBeDefined()
    expect(listButtons()).toEqual(['Retry'])
    const { promise, resolve } = Promise.withResolvers<Response>()
    listAccounts.mockImplementation(() => promise)
    const button = screen.getByRole('button', { name: 'Retry' })
    button.focus()
    fireEvent.click(button)

    await waitFor(() => expect(button.getAttribute('aria-busy')).toBe('true'))
    expect(document.activeElement).toBe(button)
    resolve(Response.json([GOOGLE_ACCOUNT]))
    expect(await screen.findByText('Linked')).toBeDefined()
})

describe('Google 계정 연결', () => {
    test.each([
        ['Link Google account', [GITHUB_ACCOUNT]],
        ['Allow Gmail access', [LIMITED_GOOGLE_ACCOUNT]],
    ])('%s 는 로그인한 이메일과 돌아올 주소를 보낸다', async (name, linkedAccounts) => {
        listAccounts.mockImplementation(() => Response.json(linkedAccounts))
        renderCard([])

        const button = await screen.findByRole('button', { name })
        expect(screen.getByText(/hong@example\.com/)).toBeDefined()
        fireEvent.click(button)

        const { origin } = window.location
        await waitFor(() =>
            expect(linkSocial.mock.calls).toEqual([
                [
                    {
                        provider: 'google',
                        loginHint: USER.email,
                        callbackURL: `${origin}${SETTINGS_PATH}?linked=google`,
                        errorCallbackURL: `${origin}${SETTINGS_PATH}`,
                    },
                ],
            ]),
        )
        expect(button.getAttribute('aria-busy')).toBe('true')
    })

    test.each<[string, () => Promise<Response>, string]>([
        ['로그인이 끝났으면', async () => Response.json({ code: 'UNAUTHORIZED' }, { status: 401 }), 'Login required'],
        ['제공자가 꺼져 있으면', async () => Response.json({ code: 'PROVIDER_NOT_FOUND' }, { status: 404 }), 'Server OAuth configuration is missing'],
        ['요청이 많으면', async () => Response.json({ message: 'slow down' }, { status: 429 }), 'Too many requests. Please try again later'],
        ['서버에 닿지 못하면', () => Promise.reject(new TypeError('Failed to fetch')), 'Could not reach the server. Please try again later'],
    ])('%s 이유를 알리고 다시 누를 수 있다', async (_name, respond, message) => {
        listAccounts.mockImplementation(() => Response.json([]))
        linkSocial.mockImplementation(respond)
        renderCard([])
        const button = await screen.findByRole('button', { name: 'Link Google account' })

        fireEvent.click(button)

        await waitFor(() => expect(showError.mock.calls).toEqual([[message]]))
        await waitFor(() => expect(button.getAttribute('aria-busy')).toBeNull())
    })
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
