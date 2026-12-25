import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import messages from '@shared/trip/messages/ko.json'
import { TRIP_QUERY_KEY } from '@shared/trip/query/query-key'
import { LEAVE_REQUEST_EVENT } from '@shared/ui/request-leave'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'

const USER = { name: '지수', email: 'jisu@example.com', username: 'jisu', image: null, role: 'user' }
const PUBLIC_KEY = ['posts']

const router = { push: mock(), replace: mock(), refresh: mock(), prefetch: mock() }
const respondToSignOut = mock<() => Promise<Response>>()

mock.module('next/navigation', () => ({ ...navigation, usePathname: () => '/trips', useRouter: () => router }))
mock.module('@entities/auth/auth-client', () => ({ authClient: createTestAuthClient(() => respondToSignOut()) }))
mockNextIntl(messages)

const { showError } = setUpFakeToast()
const { TripAccountMenu } = await import('@widgets/trip/app-shell/trip-account-menu')

type MenuProps = Parameters<typeof TripAccountMenu>[0]

const renderMenu = async (props: Partial<MenuProps> = {}) => {
    const queryClient = new QueryClient()
    queryClient.setQueryData(TRIP_QUERY_KEY.TRIP.FAVORITES('user-1'), ['trip'])
    queryClient.setQueryData(TRIP_QUERY_KEY.AI.CONVERSATION('chat-1'), ['message'])
    queryClient.setQueryData(PUBLIC_KEY, ['post'])
    render(
        <TooltipProvider>
            <TripAccountMenu user={USER} {...props} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(queryClient) },
    )
    await act(async () => fireEvent.keyDown(screen.getByRole('button', { name: '계정 메뉴 열기, 지수' }), { key: 'Enter' }))
    return queryClient
}

const readLinks = () => screen.getAllByRole('menuitem').map((item) => [item.textContent, item.getAttribute('href')])
const clickSignOut = () => act(async () => fireEvent.click(screen.getByRole('menuitem', { name: '로그아웃' })))

beforeEach(() => {
    window.localStorage.clear()
    Object.values(router).forEach((method) => method.mockReset())
    showError.mockClear()
    respondToSignOut.mockReset()
    respondToSignOut.mockImplementation(async () => Response.json({ success: true }))
})

describe('항목', () => {
    test('관리자이고 AI 를 쓸 수 있으면 모든 링크가 있다', async () => {
        await renderMenu({ user: { ...USER, role: 'admin' }, isAiEnabled: true })

        expect(readLinks()).toEqual([
            ['홈', '/'],
            ['내 프로필', '/u/jisu'],
            ['프로필 설정', '/settings/profile'],
            ['AI 설정', '/settings/ai'],
            ['API 토큰', '/settings/api'],
            ['신고 관리', '/admin/reports'],
            ['로그아웃', null],
        ])
    })

    test('일반 사용자에게 신고 관리가 없고, 사용자명과 AI 가 없으면 그 링크도 없다', async () => {
        await renderMenu({ user: { ...USER, username: null } })

        expect(readLinks().map(([label]) => label)).toEqual(['홈', '프로필 설정', 'API 토큰', '로그아웃'])
    })

    test('모션 줄이기는 메뉴 항목이고 눌러도 메뉴가 닫히지 않는다', async () => {
        await renderMenu()
        const readItem = () => screen.getByRole('menuitemcheckbox', { name: '모션 줄이기' })
        expect(readItem().getAttribute('aria-checked')).toBe('false')

        await act(async () => fireEvent.click(readItem()))
        expect(readItem().getAttribute('aria-checked')).toBe('true')
    })
})

describe('로그아웃', () => {
    test('앞 사람의 조회를 지우고 로그인 화면으로 간다', async () => {
        const queryClient = await renderMenu()
        await clickSignOut()

        await waitFor(() => expect(router.push).toHaveBeenCalledWith('/login'))
        expect(queryClient.getQueriesData({ queryKey: ['trip'] })).toEqual([])
        expect(queryClient.getQueryData<string[]>(PUBLIC_KEY)).toEqual(['post'])
    })

    test('실패하면 알리고 화면과 조회를 그대로 둔다', async () => {
        respondToSignOut.mockImplementation(async () => Response.json({ message: 'failed' }, { status: 500 }))
        const queryClient = await renderMenu()
        await clickSignOut()

        await waitFor(() => expect(showError).toHaveBeenCalled())
        expect(router.push).not.toHaveBeenCalled()
        expect(queryClient.getQueriesData({ queryKey: ['trip'] })).toHaveLength(2)
    })

    test('저장하지 않은 입력이 있으면 먼저 묻는다', async () => {
        const holdLeave = (event: Event) => event.preventDefault()
        window.addEventListener(LEAVE_REQUEST_EVENT, holdLeave)
        await renderMenu()
        await clickSignOut()
        window.removeEventListener(LEAVE_REQUEST_EVENT, holdLeave)

        expect(respondToSignOut).not.toHaveBeenCalled()
    })
})
