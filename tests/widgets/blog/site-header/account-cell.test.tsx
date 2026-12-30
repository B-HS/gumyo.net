import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, createEvent, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QUERY_KEY } from '@shared/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'

const { showError } = setUpFakeToast()

const [push, replace, refresh] = [mock(), mock(), mock()]
const getSession = mock()
const signOut = mock()
const usePathname = mock(() => '/')
const useRouter = () => ({ push, replace, refresh, prefetch: mock() })

mock.module('next/navigation', () => ({ usePathname, useRouter }))
mock.module('@entities/auth/auth-client', () => ({ authClient: { getSession, signOut } }))

const { AccountCell } = await import('@widgets/blog/site-header/account-cell.client')
const { WriteCell } = await import('@widgets/blog/site-header/write-cell.client')

const COUNTS = { all: 9, public: 2, scheduled: 1, draft: 3, revising: 4, hidden: 5 }

const visit = (address: string) => {
    window.history.replaceState(null, '', address)
    usePathname.mockReturnValue(window.location.pathname)
}

const renderCells = (role: string | null) => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
    const user = { id: 'user-1', name: '김하늘', email: 'haneul@example.com', image: null, role }
    getSession.mockResolvedValue({ data: role === null ? null : { user }, error: null })
    queryClient.setQueryData(QUERY_KEY.VIEWER.ADMIN_POST_COUNTS, COUNTS)
    render(
        <>
            <WriteCell />
            <AccountCell />
        </>,
        { wrapper: createQueryWrapper(queryClient) },
    )
}

const openMenu = async () => {
    const trigger = await screen.findByRole('button', { name: '계정 메뉴, 김하늘' })
    await act(async () => fireEvent.keyDown(trigger, { key: 'Enter' }))
}

beforeEach(() => {
    ;[push, replace, refresh].forEach((method) => method.mockClear())
    signOut.mockReset()
    signOut.mockResolvedValue({ data: { success: true }, error: null })
    visit('/')
})

describe('비로그인', () => {
    test('세션을 기다리는 동안 이름 없는 빈 칸을 둔다', () => {
        renderCells(null)

        expect(screen.queryByRole('link')).toBeNull()
        expect(document.querySelector('[data-slot="login-cell"]')?.getAttribute('aria-hidden')).toBe('true')
    })

    test('누른 순간의 주소와 쿼리로 돌아온다', async () => {
        visit('/article')
        renderCells(null)
        const link = await screen.findByRole('link', { name: '로그인' })
        window.history.replaceState(null, '', '/article?page=2')

        fireEvent.click(link)

        expect(push).toHaveBeenCalledWith('/login?next=%2Farticle%3Fpage%3D2')
    })

    test('새 탭으로 여는 누르기는 막지 않는다', async () => {
        renderCells(null)
        const link = await screen.findByRole('link', { name: '로그인' })
        const click = createEvent.click(link, { metaKey: true })

        fireEvent(link, click)

        expect(push).not.toHaveBeenCalled()
        expect(click.defaultPrevented).toBe(false)
    })

    test('로그인 화면에서는 지금 화면으로 표시하고 이동하지 않는다', async () => {
        visit('/login?next=%2Flog')
        renderCells(null)
        const link = await screen.findByRole('link', { name: '로그인' })

        fireEvent.click(link)

        expect(link.getAttribute('aria-current')).toBe('page')
        expect(push).not.toHaveBeenCalled()
    })
})

describe('로그인', () => {
    test('관리자에게 글쓰기와 상태별 글 수, 설정을 보인다', async () => {
        visit('/article?status=draft')
        renderCells('admin')
        await openMenu()

        expect(document.querySelector('a[href="/write"]')).not.toBeNull()
        const draft = screen.getByRole('menuitem', { name: /초안/ })
        expect([draft.textContent, draft.getAttribute('aria-current')]).toEqual(['초안3편', 'page'])
        expect(screen.getByRole('menuitem', { name: '프로필과 링크' }).getAttribute('href')).toBe('https://gumyo.net/admin/blog/links')
        expect(screen.getByText('ADMIN')).toBeTruthy()
    })

    test('editor 는 일반 사용자와 같다', async () => {
        renderCells('editor')
        await openMenu()

        expect(document.querySelector('a[href="/write"]')).toBeNull()
        expect(screen.getAllByRole('menuitem').map(({ textContent }) => textContent)).toEqual(['로그아웃'])
    })

    test.each([
        ['/article/1', '/article/1', false],
        ['/edit/1', '/edit/1', true],
    ])('%s 에서 로그아웃하면 볼 수 없는 화면만 떠난다', async (_, address, isLeaving) => {
        visit(address)
        renderCells('admin')
        await openMenu()

        await act(async () => fireEvent.click(screen.getByRole('menuitem', { name: '로그아웃' })))

        await waitFor(() => expect(replace.mock.calls.length + refresh.mock.calls.length).toBe(1))
        expect(replace.mock.calls).toEqual(isLeaving ? [['/']] : [])
        expect(await screen.findByRole('link', { name: '로그인' })).toBeTruthy()
    })

    test('로그아웃하지 못하면 알리고 계정 메뉴를 남긴다', async () => {
        signOut.mockResolvedValue({ data: null, error: { status: 500, message: 'failed' } })
        renderCells('admin')
        await openMenu()

        await act(async () => fireEvent.click(screen.getByRole('menuitem', { name: '로그아웃' })))

        await waitFor(() => expect(showError).toHaveBeenCalledTimes(1))
        expect(screen.getByRole('button', { name: '계정 메뉴, 김하늘' })).toBeTruthy()
        expect(refresh).not.toHaveBeenCalled()
    })
})
