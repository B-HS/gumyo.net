import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { setUpFakeToast } from '@tests/support/fake-toast'

const SESSION = { user: { id: 'user-1', name: '홍길동', email: 'hong@example.com', image: null, role: 'user' } }

const respondToSession = mock<() => Promise<Response>>()
const respondToSignOut = mock<() => Promise<Response>>()
const usePathname = mock(() => '/')
const useSearchParams = mock(() => new URLSearchParams())
const authClient = createTestAuthClient((path) => (path === '/api/auth/sign-out' ? respondToSignOut() : respondToSession()))

mock.module('@entities/auth/auth-client', () => ({ authClient }))
mock.module('next/navigation', () => ({ ...navigation, usePathname, useSearchParams }))

const { showError } = setUpFakeToast()

const { StorageProviders } = await import('@shared/storage/providers/storage-providers.client')
const { getQueryClient } = await import('@shared/query/query-client')
const { StorageHeader } = await import('@widgets/storage/site-header/storage-header.client')

const replace = spyOn(window.location, 'replace').mockImplementation(() => {})

const renderHeader = () =>
    render(
        <StorageProviders initialLocale='ko'>
            <StorageHeader />
        </StorageProviders>,
    )

const openMenu = async (name: string) => fireEvent.keyDown(await screen.findByRole('button', { name }), { key: 'Enter' })

beforeEach(() => {
    respondToSession.mockReset().mockImplementation(async () => Response.json(null))
    respondToSignOut.mockReset().mockImplementation(async () => Response.json({ success: true }))
    replace.mockClear()
    getQueryClient().clear()
})

afterEach(() => {
    usePathname.mockReturnValue('/')
    useSearchParams.mockReturnValue(new URLSearchParams())
})

describe('로그인 칸', () => {
    test.each([
        ['/', '', '/login'],
        ['/sites/storage/storage', 'folder=folder-1', '/login?next=%2Fstorage%3Ffolder%3Dfolder-1'],
    ])('%s 에서는 보던 주소로 돌아오는 링크다', async (pathname, search, href) => {
        usePathname.mockReturnValue(pathname)
        useSearchParams.mockReturnValue(new URLSearchParams(search))
        renderHeader()

        expect((await screen.findByRole('link', { name: '로그인' })).getAttribute('href')).toBe(href)
    })

    test('로그인 화면에서는 지금 화면으로 표시하고 돌아갈 주소를 남긴다', async () => {
        usePathname.mockReturnValue('/login')
        useSearchParams.mockReturnValue(new URLSearchParams({ next: '/mypage' }))
        renderHeader()
        const link = await screen.findByRole('link', { name: '로그인' })

        expect([link.getAttribute('aria-current'), link.getAttribute('href')]).toEqual(['page', '/login?next=%2Fmypage'])
    })

    test('세션을 확인하는 동안에는 로그인도 계정도 보이지 않는다', () => {
        respondToSession.mockImplementation(() => new Promise(() => {}))
        renderHeader()

        expect(screen.queryByRole('link', { name: '로그인' })).toBeNull()
        expect(screen.queryByRole('button', { name: /계정 메뉴/ })).toBeNull()
    })
})

describe('계정 메뉴', () => {
    beforeEach(() => {
        respondToSession.mockImplementation(async () => Response.json(SESSION))
    })

    test('내 정보와 나의 스토리지로 간다', async () => {
        renderHeader()
        await openMenu('계정 메뉴, 홍길동')

        expect(screen.getAllByRole('menuitem').map((item) => [item.textContent, item.getAttribute('href')])).toEqual([
            ['마이페이지', '/mypage'],
            ['나의 스토리지', '/storage'],
            ['로그아웃', null],
        ])
    })

    test('로그아웃하면 문서를 새로 열어 이전 목록으로 돌아갈 수 없게 한다', async () => {
        renderHeader()
        await openMenu('계정 메뉴, 홍길동')
        fireEvent.click(screen.getByRole('menuitem', { name: '로그아웃' }))

        await waitFor(() => expect(replace).toHaveBeenCalledWith('/login'))
        expect(showError).not.toHaveBeenCalled()
    })

    test('로그아웃하지 못하면 알리고 화면에 남는다', async () => {
        respondToSignOut.mockImplementation(async () => Response.json({ message: 'failed' }, { status: 500 }))
        renderHeader()
        await openMenu('계정 메뉴, 홍길동')
        fireEvent.click(screen.getByRole('menuitem', { name: '로그아웃' }))

        await waitFor(() => expect(showError).toHaveBeenCalledWith('로그아웃하지 못했습니다'))
        expect(replace).not.toHaveBeenCalled()
        expect(screen.getByRole('button', { name: '계정 메뉴, 홍길동' })).toBeDefined()
    })
})

test('언어를 바꾸면 머리말의 문구가 바뀐다', async () => {
    renderHeader()
    await screen.findByRole('link', { name: '로그인' })
    await openMenu('언어: 한국어')
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'English' }))

    expect(screen.getByRole('link', { name: 'Log in' })).toBeDefined()
    expect(document.documentElement.lang).toBe('en')
})
