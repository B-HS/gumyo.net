import { beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import messages from '@shared/trip/messages/ko.json'
import { TRIP_QUERY_KEY } from '@shared/trip/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { mockNextIntl } from '@tests/support/next-intl'

const USER = { id: 'user-1', name: '지수', email: 'jisu@example.com', username: 'jisu', image: null, role: 'user' }
const COLLAPSE_LABEL = '사이드바 접기'
const EXPAND_LABEL = '사이드바 펼치기'

const readPathname = mock(() => '/')
const answerSession = async (path: string) => Response.json(path === '/api/auth/get-session' ? { user: USER } : null)
const respond = mock(answerSession)
const router = { push: mock(), replace: mock(), refresh: mock(), prefetch: mock() }

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: readPathname,
    useSearchParams: () => new URLSearchParams(),
    useRouter: () => router,
}))
mock.module('@entities/auth/auth-client', () => ({ authClient: createTestAuthClient(respond) }))
mock.module('@entities/trip/trip/trip-favorite.action', () => ({ toggleFavoriteAction: mock() }))
mockNextIntl(messages)

const { TripAppShell } = await import('@widgets/trip/app-shell/trip-app-shell')

notifyManager.setScheduler(queueMicrotask)

const renderShell = async (pathname = '/', defaultCollapsed = false) => {
    readPathname.mockReturnValue(pathname)
    const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
    queryClient.setQueryData(TRIP_QUERY_KEY.TRIP.FAVORITES(USER.id), [])
    await act(async () =>
        render(
            <TooltipProvider>
                <TripAppShell user={USER} isAiEnabled={false} defaultCollapsed={defaultCollapsed}>
                    <div role='textbox' contentEditable suppressContentEditableWarning aria-label='본문' />
                </TripAppShell>
            </TooltipProvider>,
            { wrapper: createQueryWrapper(queryClient) },
        ),
    )
}

const readCurrent = () =>
    screen
        .getAllByRole('link')
        .filter((link) => link.hasAttribute('aria-current'))
        .map((link) => link.getAttribute('href'))

beforeEach(() => {
    respond.mockReset()
    respond.mockImplementation(answerSession)
})

test.each([
    ['/', ['/']],
    ['/trips', ['/trips']],
    ['/trips/new', ['/trips/new']],
    ['/boards', ['/boards']],
    ['/boards/qna/post-1', ['/boards/qna']],
    ['/settings/api', []],
])('%s 에서 켜지는 메뉴는 하나까지다', async (pathname, expected) => {
    await renderShell(pathname)

    expect(readCurrent()).toEqual(expected)
})

test('접히면 게시판의 하위 주소에서 게시판이 켜지고 쿠키에 남는다', async () => {
    await renderShell('/boards/qna/post-1', true)

    expect(readCurrent()).toEqual(['/boards'])
    expect(document.cookie).toContain('trip_sidebar_state=collapsed')
})

test('브라우저에서 세션을 한 번 조회해 로그인 기간을 늘린다', async () => {
    await renderShell()

    expect(respond.mock.calls.map(([path]) => path)).toEqual(['/api/auth/get-session'])
})

test('다른 탭에서 계정을 바꾸면 화면을 새로 읽는다', async () => {
    const reload = spyOn(window.location, 'reload').mockImplementation(() => undefined)
    await renderShell()
    expect(reload).not.toHaveBeenCalled()

    respond.mockImplementation(async () => Response.json({ user: { ...USER, id: 'user-2' } }))
    await act(async () => void window.dispatchEvent(new Event('visibilitychange')))
    await waitFor(() => expect(reload).toHaveBeenCalledTimes(1))
    reload.mockRestore()
})

test('편집기가 굵게로 처리한 Ctrl+B 로는 접히지 않고, 밖에서는 접힌다', async () => {
    await renderShell()
    const editor = screen.getByRole('textbox', { name: '본문' })
    editor.addEventListener('keydown', (event) => event.preventDefault())

    await act(async () => fireEvent.keyDown(editor, { key: 'b', ctrlKey: true }))
    expect(screen.getByRole('button', { name: new RegExp(COLLAPSE_LABEL) })).toBeDefined()

    await act(async () => fireEvent.keyDown(document.body, { key: 'b', ctrlKey: true }))
    expect(screen.getByRole('button', { name: new RegExp(EXPAND_LABEL) })).toBeDefined()
})
