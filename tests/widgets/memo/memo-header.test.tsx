import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import { createMemoFolder, createMemoPage } from '@tests/support/create-memo-page'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeMemoHub } from '@tests/support/fake-memo-hub'
import { mockMemoNavigation } from '@tests/support/memo-navigation'
import { mockNextIntl } from '@tests/support/next-intl'

const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com', role: 'admin' }

mock.module('@entities/auth/auth-client', () => ({
    authClient: { signOut: mock(), getSession: async () => ({ data: { user: USER, permissions: {} }, error: null }) },
}))
mockMemoNavigation()
mockNextIntl(memoKo)

const { MemoApp } = await import('@widgets/memo/memo-app/memo-app.client')

const PAGES = [
    createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모', position: 'a0' }),
    createMemoPage({ id: 'week', title: '주간 회의', parentId: 'notes' }),
]
const MOVED = ['질문하기', '캘린더', '첨부', '받은 알림']

const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const start = (path: string) => {
    window.history.replaceState(null, '', path)
    setUpFakeMemoHub({ pages: PAGES })
    const Wrapper = createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } }))
    render(
        <Wrapper>
            <SetLocaleContext value={() => undefined}>
                <TooltipProvider>
                    <MemoApp user={USER} renderedAddress={path} defaultCollapsed={false} />
                </TooltipProvider>
            </SetLocaleContext>
        </Wrapper>,
    )
}
const findHeader = async () => within(await screen.findByRole('navigation', { name: '앱의 도구' }))

beforeEach(() => {
    window.innerWidth = 1440
})

afterEach(() => {
    cleanup()
    window.localStorage.clear()
    Reflect.deleteProperty(globalThis, 'indexedDB')
})

describe('앱의 헤더', () => {
    test('메모가 아닌 것은 사이드바가 아니라 헤더에 있다', async () => {
        start('/app')
        const header = await findHeader()
        expect(header.getAllByRole('link').map((link) => link.getAttribute('aria-label'))).toEqual(['질문하기', '캘린더', '첨부'])
        expect(header.getByRole('button', { name: '알림' })).toBeDefined()

        const sidebar = within(screen.getByRole('complementary', { name: '메모 메뉴' }))
        expect(MOVED.flatMap((name) => sidebar.queryAllByRole('link', { name: new RegExp(`^${name}`) }))).toEqual([])
        expect(await sidebar.findByRole('link', { name: /^모든 메모/ })).toBeDefined()
    })

    test('지금 열린 화면을 표시한다', async () => {
        start('/app')
        const header = await findHeader()
        await press(header.getByRole('link', { name: '첨부' }))
        expect(window.location.pathname).toBe('/app/files')
        expect(header.getByRole('link', { name: '첨부' }).getAttribute('aria-current')).toBe('page')
        await press(header.getByRole('link', { name: '질문하기' }))
        expect(window.location.pathname).toBe('/app/ask')
        expect(header.getByRole('link', { name: '첨부' }).getAttribute('aria-current')).toBeNull()
        expect(header.getByRole('link', { name: '질문하기' }).getAttribute('aria-current')).toBe('page')
    })

    test('메모를 보고 있으면 질문하기가 메모 옆에 칸을 연다', async () => {
        start('/app/p/week')
        const header = await findHeader()
        const button = await header.findByRole('button', { name: '질문하기' })
        await press(button)
        expect(button.getAttribute('aria-pressed')).toBe('true')
        const pane = within(await screen.findByRole('complementary', { name: '질문하기' }))
        expect(pane.getByRole('link', { name: '지난 질문' }).getAttribute('href')).toBe('/app/ask')
        await press(button)
        expect(screen.queryByRole('complementary', { name: '질문하기' }) === null).toBe(true)
        expect(window.location.pathname).toBe('/app/p/week')
    })

    test('휴대전화에서는 폴더 화면의 막대에 같은 단추가 있다', async () => {
        window.innerWidth = 390
        start('/app')
        const ask = await screen.findByRole('link', { name: '질문하기' })
        expect(ask.getAttribute('href')).toBe('/app/ask')
        const bar = ask.closest<HTMLElement>('[data-slot=page-bar]')
        if (bar === null) throw new Error('no bar')
        const folders = within(bar)
        expect(folders.getByRole('link', { name: '캘린더' })).toBeDefined()
        expect(folders.getByRole('link', { name: '첨부' })).toBeDefined()
        expect(folders.getByRole('button', { name: '알림' })).toBeDefined()
        expect(screen.queryByRole('navigation', { name: '앱의 도구' }) === null).toBe(true)
    })
})
