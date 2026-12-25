import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { QUERY_KEY } from '@shared/query/query-key'
import { TRENDER_QUERY_KEY } from '@shared/trender/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'

type SignOutAnswer = { error: { status: number; message: string } | null }

const getSession = mock<() => Promise<{ data: unknown; error: null }>>()
const requestSignOut = mock<() => Promise<SignOutAnswer>>()
const usePathname = mock(() => '/')
const useSearchParams = mock(() => new URLSearchParams())
const refresh = mock()

mock.module('@entities/auth/auth-client', () => ({ authClient: { getSession, signOut: requestSignOut } }))
mock.module('next/navigation', () => ({ ...navigation, usePathname, useSearchParams, useRouter: () => ({ refresh }) }))

const { showError } = setUpFakeToast()
const { TrenderHeader } = await import('@widgets/trender/site-header/site-header')

const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com' }
const MENU_NAME = '계정 메뉴, 김하늘'
const MARKS_KEY = TRENDER_QUERY_KEY.MARKS.LIST(USER.id, { articleIds: [1] })

const renderHeader = () => {
    const queryClient = new QueryClient()
    queryClient.setQueryData(MARKS_KEY, ['표시'])
    render(
        <TooltipProvider>
            <TrenderHeader />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(queryClient) },
    )
    return queryClient
}
const readCurrent = (name: string) => screen.getByRole('link', { name }).getAttribute('aria-current')
const pressSignOut = async () => {
    fireEvent.keyDown(await screen.findByRole('button', { name: MENU_NAME }), { key: 'Enter' })
    await act(async () => fireEvent.click(screen.getByRole('menuitem', { name: '로그아웃' })))
}

beforeEach(() => {
    getSession.mockReset().mockResolvedValue({ data: { user: USER }, error: null })
    requestSignOut.mockReset().mockResolvedValue({ error: null })
    refresh.mockReset()
})

afterEach(() => {
    usePathname.mockReturnValue('/')
    useSearchParams.mockReturnValue(new URLSearchParams())
})

describe('메뉴', () => {
    test.each([
        ['/article', 'page', null],
        ['/article/1', 'true', null],
        ['/articles', null, null],
        ['/vendor/openai', null, 'true'],
        ['/report', null, null],
    ])('%s 에서 기사는 %p, 기업은 %p 다', (pathname, article, vendor) => {
        usePathname.mockReturnValue(pathname)
        renderHeader()

        expect([readCurrent('기사'), readCurrent('기업')]).toEqual([article, vendor])
        expect(screen.queryByRole('link', { name: '리포트' })).toBeNull()
    })

    test('테마는 시스템, 라이트, 다크를 오간다', () => {
        renderHeader()

        expect(screen.getByRole('button', { name: '테마: 시스템, 누르면 라이트' })).toBeDefined()
    })
})

describe('비로그인', () => {
    beforeEach(() => {
        getSession.mockResolvedValue({ data: null, error: null })
    })

    test('보던 주소로 돌아오는 로그인 링크가 있고 북마크는 없다', async () => {
        usePathname.mockReturnValue('/sites/trender/article')
        useSearchParams.mockReturnValue(new URLSearchParams({ lang: 'ja' }))
        renderHeader()

        expect((await screen.findByRole('link', { name: '로그인' })).getAttribute('href')).toBe('/login?next=%2Farticle%3Flang%3Dja')
        expect(screen.queryByRole('link', { name: '북마크' })).toBeNull()
    })

    test('로그인 화면에서는 지금 화면이고 돌아갈 주소를 남긴다', async () => {
        usePathname.mockReturnValue('/login')
        useSearchParams.mockReturnValue(new URLSearchParams({ next: '/bookmarks' }))
        renderHeader()
        const link = await screen.findByRole('link', { name: '로그인' })

        expect([link.getAttribute('aria-current'), link.getAttribute('href')]).toEqual(['page', '/login?next=%2Fbookmarks'])
    })
})

test('세션을 읽는 동안 로그인, 북마크, 계정이 없다', () => {
    getSession.mockReturnValue(new Promise(() => {}))
    renderHeader()

    expect(['로그인', '북마크'].map((name) => screen.queryByRole('link', { name }))).toEqual([null, null])
    expect(screen.queryByRole('button', { name: MENU_NAME })).toBeNull()
})

describe('로그인', () => {
    test('북마크 화면에서 북마크 칸이 지금 화면이다', async () => {
        usePathname.mockReturnValue('/bookmarks')
        renderHeader()
        const link = await screen.findByRole('link', { name: '북마크' })

        expect([link.getAttribute('href'), link.getAttribute('aria-current')]).toEqual(['/bookmarks', 'page'])
    })

    test('로그아웃하면 그 자리에서 북마크 칸과 읽음, 북마크 조회가 사라진다', async () => {
        const queryClient = renderHeader()
        await pressSignOut()

        await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
        expect(queryClient.getQueryData(QUERY_KEY.AUTH.SESSION)).toBeNull()
        expect(queryClient.getQueryData(MARKS_KEY)).toBeUndefined()
        expect(await screen.findByRole('link', { name: '로그인' })).toBeDefined()
        expect(screen.queryByRole('link', { name: '북마크' })).toBeNull()
    })

    test('로그아웃하지 못하면 알리고 그대로 둔다', async () => {
        requestSignOut.mockResolvedValue({ error: { status: 500, message: 'failed' } })
        const queryClient = renderHeader()
        await pressSignOut()

        await waitFor(() => expect(showError.mock.calls).toEqual([['로그아웃하지 못했습니다']]))
        expect(refresh).not.toHaveBeenCalled()
        expect(queryClient.getQueryData<string[]>(MARKS_KEY)).toEqual(['표시'])
        expect(screen.getByRole('button', { name: MENU_NAME })).toBeDefined()
    })
})
