import { beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import type { ComponentProps, FC } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { AppShell } from '@features/app-shell/app-shell'
import { useIdentityTransition } from '@shared/iidx-rank/hooks/use-identity-transition'
import ko from '@shared/iidx-rank/messages/ko.json'
import { IdentityTransitionProvider } from '@shared/iidx-rank/providers/identity-transition-provider'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'

const VIEWER = { id: '0b9f3c52-6a3e-4c53-9a53-0d8a6f1f2c11', name: 'player', email: 'player@example.com' }
const LABELS = { navigation: '', description: '', open: '', close: '', expand: '', collapse: '' }
const ACCOUNT_LABEL = ko.navigation.accountMenu.replace('{name}', VIEWER.name)

const respond = mock<(path: string) => Promise<Response>>()
const readProfile = mock()
const refresh = mock()
const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />

let authClient = createTestAuthClient(respond)

mockNextIntl(ko)
mock.module('@entities/auth/auth-client', () => ({
    authClient: { useSession: () => authClient.useSession(), signOut: () => authClient.signOut() },
}))
mock.module('@entities/iidx-rank/profile/profile.query', () => ({
    useMyProfile: (isEnabled: boolean) => ({ data: isEnabled ? readProfile() : undefined }),
}))
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub }))
mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ refresh }) }))
const { showSuccess, showError } = setUpFakeToast()

const { AccountControl } = await import('@widgets/iidx-rank/app-shell/account-control')

const TransitionState: FC = () => <output>{String(useIdentityTransition().isPending)}</output>

type AccountControlProps = ComponentProps<typeof AccountControl>

const open = (
    initialViewer: AccountControlProps['initialViewer'],
    answer: (path: string) => Promise<Response>,
    unchosenHubUser: AccountControlProps['unchosenHubUser'] = null,
) => {
    respond.mockImplementation(answer)
    authClient = createTestAuthClient(respond)
    render(
        <QueryClientProvider client={new QueryClient()}>
            <TooltipProvider>
                <IdentityTransitionProvider>
                    <AppShell
                        brand=''
                        nav=''
                        footer={<AccountControl initialViewer={initialViewer} unchosenHubUser={unchosenHubUser} />}
                        labels={LABELS}
                        cookieName='test_account'>
                        <TransitionState />
                    </AppShell>
                </IdentityTransitionProvider>
            </TooltipProvider>
        </QueryClientProvider>,
    )
}

const signedIn = async () => Response.json({ session: { id: 'session-1' }, user: VIEWER })
const failed = async () => Response.json({ code: 'FAILED_TO_GET_SESSION' }, { status: 500 })
const findAccount = () => screen.findByRole('button', { name: ACCOUNT_LABEL })
const openMenu = async () => fireEvent.keyDown(await findAccount(), { key: 'Enter' })

beforeEach(() => {
    respond.mockReset()
    readProfile.mockReset()
    refresh.mockReset()
})

test('세션을 확인하는 동안 이름 있는 로딩 칸을 보인다', () => {
    open(VIEWER, () => new Promise(() => {}))

    expect(screen.getByRole('status', { name: ko.auth.loadingSession })).toBeTruthy()
    expect(screen.queryByRole('button', { name: ko.navigation.signIn })).toBeNull()
})

test('세션을 읽지 못하면 서버가 읽은 이름을 남긴다', async () => {
    open(VIEWER, failed)

    expect(await findAccount()).toBeTruthy()
    expect(screen.queryByRole('button', { name: ko.navigation.signIn })).toBeNull()
})

test.each([
    ['서버가 비로그인으로 읽고 세션 조회가 실패하면', null, failed],
    ['서버도 세션을 읽지 못하면', undefined, failed],
    ['비로그인이면', null, async () => Response.json(null)],
])('%s 로그인 버튼이 대화상자를 연다', async (_name, initialViewer, answer) => {
    open(initialViewer, answer)
    fireEvent.click(await screen.findByRole('button', { name: ko.navigation.signIn }))

    expect(screen.getByRole('dialog', { name: ko.auth.signInTitle })).toBeTruthy()
})

test.each([
    ['같으면 내 페이지로 가고', VIEWER.id, '/u/player_1'],
    ['다르면 내 페이지를 막는다', 'another-user', null],
])('프로필의 사용자가 세션과 %s', async (_name, userId, href) => {
    readProfile.mockReturnValue({ userId, handle: 'player_1', avatarUrl: null })
    open(VIEWER, signedIn)
    await openMenu()

    const item = await screen.findByRole('menuitem', { name: ko.navigation.myPage })
    expect(item.getAttribute('href')).toBe(href)
    expect(item.getAttribute('aria-disabled')).toBe(href === null ? 'true' : null)
})

test('로그아웃하면 알리고 전환을 시작한다', async () => {
    open(VIEWER, signedIn)
    await openMenu()
    await act(async () => fireEvent.click(await screen.findByRole('menuitem', { name: ko.navigation.signOut })))

    await waitFor(() => expect(showSuccess.mock.calls).toEqual([[ko.navigation.signedOut]]))
    expect(screen.getByText('true')).toBeTruthy()
    expect(screen.getByRole('status', { name: ko.auth.loadingSession })).toBeTruthy()
})

test('로그아웃이 실패하면 알리고 계정을 남긴다', async () => {
    open(VIEWER, async (path) => (path.endsWith('/sign-out') ? new Response(null, { status: 500 }) : signedIn()))
    await openMenu()
    await act(async () => fireEvent.click(await screen.findByRole('menuitem', { name: ko.navigation.signOut })))

    await waitFor(() => expect(showError.mock.calls).toEqual([[ko.auth.signOutError]]))
    expect(await findAccount()).toBeTruthy()
    expect(screen.getByText('false')).toBeTruthy()
})

test('계정을 고르지 않은 사람에게는 고르는 화면과 로그아웃을 보인다', async () => {
    open(null, async (path) => Response.json(path.endsWith('/sign-out') ? { success: true } : null), {
        name: '홍길동',
        email: 'pl***@example.com',
        mark: '0123456789abcdef0123456789abcdef',
    })
    fireEvent.keyDown(await screen.findByRole('button', { name: ko.navigation.accountMenu.replace('{name}', ko.account.choose) }), { key: 'Enter' })

    expect((await screen.findByRole('menuitem', { name: ko.account.title })).getAttribute('href')).toBe('/connect')
    expect(screen.getByText('pl***@example.com')).toBeTruthy()
    expect(screen.queryByRole('button', { name: ko.navigation.signIn })).toBeNull()

    await act(async () => fireEvent.click(screen.getByRole('menuitem', { name: ko.navigation.signOut })))
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
    expect(showSuccess.mock.calls).toEqual([[ko.navigation.signedOut]])
    expect(screen.getByText('false')).toBeTruthy()
})
