import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { COMMON_MESSAGES } from '@shared/i18n/common-messages'
import type { Locale } from '@shared/i18n/locale'
import en from '@shared/trip/messages/en.json'
import ja from '@shared/trip/messages/ja.json'
import ko from '@shared/trip/messages/ko.json'
import { TRIP_QUERY_KEY } from '@shared/trip/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'

const MESSAGES = { ko, en, ja }
const SESSION = { user: { id: 'user-1', name: '홍길동', email: 'hong@example.com', image: null, role: 'user' } }
const PUBLIC_KEY = ['posts']

const router = { push: mock(), replace: mock(), refresh: mock(), prefetch: mock() }
const respondToSession = mock<() => Promise<Response>>()
const respondToSignOut = mock<() => Promise<Response>>()
const client = createTestAuthClient((path) => (path === '/api/auth/sign-out' ? respondToSignOut() : respondToSession()))

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => window.location.pathname,
    useSearchParams: () => new URLSearchParams(window.location.search),
    useRouter: () => router,
}))
mock.module('@entities/auth/auth-client', () => ({ authClient: client }))

const { TripSiteHeader } = await import('@widgets/trip/site-header/trip-site-header')

const renderHeader = (address = '/', locale: Locale = 'ko') => {
    window.history.replaceState(null, '', address)
    const queryClient = new QueryClient()
    render(
        <NextIntlClientProvider locale={locale} messages={{ ...MESSAGES[locale], ui: COMMON_MESSAGES[locale] }}>
            <TooltipProvider>
                <TripSiteHeader />
            </TooltipProvider>
        </NextIntlClientProvider>,
        { wrapper: createQueryWrapper(queryClient) },
    )
    return queryClient
}

const openMenu = async (name: string | RegExp) => {
    const trigger = await screen.findByRole('button', { name })
    await act(async () => fireEvent.keyDown(trigger, { key: 'Enter' }))
}

const readItems = () =>
    screen.getAllByRole('menuitem').map((item) => [item.textContent, item.getAttribute('href'), item.getAttribute('aria-current')])

beforeEach(() => {
    Object.values(router).forEach((method) => method.mockReset())
    respondToSession.mockReset()
    respondToSession.mockImplementation(async () => Response.json(null))
    respondToSignOut.mockReset()
    respondToSignOut.mockImplementation(async () => Response.json({ success: true }))
})

describe('메뉴', () => {
    test('이름이 있는 주 메뉴에 탐색과 게시판이 있다', () => {
        renderHeader('/explore')

        expect(screen.getByRole('navigation', { name: '주요 메뉴' }).textContent).toBe('탐색게시판')
        expect(screen.getByRole('link', { name: '탐색' }).getAttribute('aria-current')).toBe('page')
    })

    test.each([
        ['/boards', ['page', null, null, null]],
        ['/boards/free/post-1', [null, 'true', null, null]],
        ['/explore', [null, null, null, null]],
    ])('%s 에서 보고 있는 게시판만 표시한다', async (address, currents) => {
        renderHeader(address)
        await openMenu('게시판')

        expect(readItems()).toEqual([
            ['게시판 전체', '/boards', currents[0]],
            ['자유게시판', '/boards/free', currents[1]],
            ['질문게시판', '/boards/qna', currents[2]],
            ['여행 후기', '/boards/review', currents[3]],
        ])
    })
})

describe('로그인하지 않은 사람', () => {
    test('세션을 기다리는 동안에는 로그인, 시작하기, 계정 메뉴를 그리지 않는다', () => {
        respondToSession.mockReturnValue(new Promise(() => {}))
        renderHeader()

        expect(screen.queryByRole('link', { name: '로그인' })).toBeNull()
        expect(screen.queryByRole('link', { name: '시작하기' })).toBeNull()
        expect(screen.queryByRole('button', { name: /계정 메뉴/ })).toBeNull()
    })

    test('만료된 쿠키처럼 세션이 없으면 로그인과 시작하기를 그린다', async () => {
        renderHeader()

        expect((await screen.findByRole('link', { name: '로그인' })).getAttribute('href')).toBe('/login')
        expect(screen.getByRole('link', { name: '시작하기' }).getAttribute('href')).toBe('/signup')
    })

    test.each([
        ['/explore?sort=popular', 'ko', '로그인', '/login?next=%2Fexplore%3Fsort%3Dpopular'],
        ['/en/explore?page=2', 'en', 'Log in', '/en/login?next=%2Fen%2Fexplore%3Fpage%3D2'],
        ['/en', 'en', 'Log in', '/en/login'],
        ['/signup', 'ko', '로그인', '/login'],
        ['/verify-email', 'ko', '로그인', '/login'],
    ] as const)('%s 의 로그인 링크는 보던 화면으로 돌아온다', async (address, locale, name, expected) => {
        renderHeader(address, locale)

        expect((await screen.findByRole('link', { name })).getAttribute('href')).toBe(expected)
    })
})

describe('로그인한 사람', () => {
    beforeEach(() => respondToSession.mockImplementation(async () => Response.json(SESSION)))

    test('계정 메뉴의 첫 항목이 홈이고 로그인과 시작하기는 없다', async () => {
        renderHeader('/developers')
        await openMenu('계정 메뉴 열기, 홍길동')

        expect(readItems().map(([label, href]) => [label, href])).toEqual([
            ['홈', '/'],
            ['프로필 설정', '/settings/profile'],
            ['API 토큰', '/settings/api'],
            ['로그아웃', null],
        ])
        expect(screen.queryByRole('link', { name: '로그인' })).toBeNull()
        expect(screen.queryByRole('link', { name: '시작하기' })).toBeNull()
    })

    test('로그아웃하면 앞 사람의 조회를 지우고 로그인 화면으로 간다', async () => {
        const queryClient = renderHeader('/developers')
        queryClient.setQueryData(TRIP_QUERY_KEY.TRIP.FAVORITES('user-1'), ['trip'])
        queryClient.setQueryData(TRIP_QUERY_KEY.AI.CONVERSATION('chat-1'), ['message'])
        queryClient.setQueryData(PUBLIC_KEY, ['post'])
        await openMenu('계정 메뉴 열기, 홍길동')
        fireEvent.click(screen.getByRole('menuitem', { name: '로그아웃' }))

        await waitFor(() => expect(router.push).toHaveBeenCalledWith('/login'))
        expect(queryClient.getQueriesData({ queryKey: ['trip'] })).toEqual([])
        expect(queryClient.getQueryData<string[]>(PUBLIC_KEY)).toEqual(['post'])
    })
})

test('언어를 바꿔도 쿼리가 남고 지금 언어가 표시된다', async () => {
    renderHeader('/explore?sort=popular')
    await openMenu('언어 선택, 지금 한국어')
    expect(screen.getByRole('menuitemradio', { name: '한국어' }).getAttribute('aria-checked')).toBe('true')

    fireEvent.click(screen.getByRole('menuitemradio', { name: 'English' }))

    expect(router.replace.mock.calls).toEqual([['/en/explore?sort=popular']])
})
