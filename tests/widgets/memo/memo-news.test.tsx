import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { JSONContent } from '@tiptap/core'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import { createMemoFolder, createMemoPage } from '@tests/support/create-memo-page'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { type FakeVersion, setUpFakeMemoHub } from '@tests/support/fake-memo-hub'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockMemoNavigation } from '@tests/support/memo-navigation'
import { mockNextIntl } from '@tests/support/next-intl'

const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com', role: 'admin' }

mock.module('@entities/auth/auth-client', () => ({
    authClient: { signOut: mock(), getSession: async () => ({ data: { user: USER, permissions: {} }, error: null }) },
}))
setUpFakeToast()
mockMemoNavigation()
mockNextIntl(memoKo)

const { MemoApp } = await import('@widgets/memo/memo-app/memo-app.client')

const paragraph = (text: string): JSONContent => ({ type: 'paragraph', content: [{ type: 'text', text }] })
const createVersion = (id: string, day: string, userName: string, texts: readonly string[]): FakeVersion => ({
    id,
    reason: 'auto',
    name: null,
    title: '여행',
    revision: 1,
    userName,
    createdAt: `2026-12-${day}T05:00:00.000Z`,
    content: texts.map(paragraph),
})
const EDITED_AT = '2026-12-29T03:00:00.000Z'

const start = async (path: string) => {
    window.history.replaceState(null, '', path)
    const hub = setUpFakeMemoHub({
        pages: [
            createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모' }),
            createMemoPage({ id: 'trip', title: '여행', parentId: 'notes', isShared: true, updatedBy: 'u1', updatedAt: EDITED_AT }),
            createMemoPage({ id: 'plan', title: '계획', parentId: 'notes', updatedBy: USER.id, updatedAt: EDITED_AT }),
        ],
        bodies: { trip: [paragraph('비행기 표')], plan: [paragraph('할 일')] },
        history: {
            trip: [
                createVersion('third', '28', '김서연', ['비행기 표', '숙소 두 밤', '우산']),
                createVersion('second', '27', USER.name, ['비행기 표', '숙소 두 밤']),
                createVersion('first', '26', '김서연', ['비행기 표']),
            ],
        },
    })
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
    await waitFor(() => expect(hub.calls.some(({ path: called }) => called.startsWith('/api/memo/changes'))).toBe(true))
    return hub
}
const list = () => screen.getByRole('region', { name: '메모 목록' })
const listDots = () => within(list()).queryAllByText('새로 바뀜')
const press = (element: HTMLElement) => act(async () => fireEvent.click(element))

beforeEach(() => {
    window.innerWidth = 1440
    window.localStorage.clear()
})
afterEach(() => {
    cleanup()
    mock.restore()
})

test('shows a dot on what others have changed until the user has had it open', async () => {
    const hub = await start('/app/f/notes')
    await waitFor(() => expect(listDots()).toHaveLength(1))
    expect(listDots()[0]?.closest('li')?.textContent).toContain('여행')

    await press(within(list()).getByRole('link', { name: /여행/ }))
    await waitFor(() => expect(hub.pageStates).toEqual([{ pageId: 'trip', body: { isVisited: true } }]))

    await press(within(list()).getByRole('link', { name: /계획/ }))
    await waitFor(() => expect(window.location.pathname).toBe('/app/p/plan'))
    expect(listDots()).toHaveLength(0)
    expect(hub.pageStates).toHaveLength(1)
})

test('lets the user choose which comments of a memo they are told of', async () => {
    const hub = await start('/app/p/trip?in=notes')
    await press(await screen.findByRole('button', { name: '댓글' }))
    const button = await screen.findByRole('button', { name: '이 메모의 알림' })
    button.focus()
    await act(async () => fireEvent.keyDown(button, { key: 'Enter' }))
    const usual = await screen.findByRole('menuitemradio', { name: '기본값 (모든 댓글)' })
    expect(usual.getAttribute('aria-checked')).toBe('true')

    await press(screen.getByRole('menuitemradio', { name: '나를 부른 것만' }))
    await waitFor(() => expect(hub.pageStates.map(({ body }) => body)).toContainEqual({ notify: 'mentions' }))
})

test('colors each line of a version with who has written it', async () => {
    await start('/app/p/trip?in=notes&history=third')
    const [button] = await screen.findAllByRole('switch', { name: '사람마다 색으로' })
    await press(button!)

    const lines = await waitFor(() => {
        const found = [...document.querySelectorAll<HTMLElement>('.memo-authored')]
        expect(found).toHaveLength(2)
        return found
    })
    expect(lines.map((line) => [line.textContent, line.title])).toEqual([
        ['숙소 두 밤', '김하늘'],
        ['우산', '김서연'],
    ])
    const [legend] = screen.getAllByRole('list', { name: '사람마다 색으로' })
    expect(legend?.textContent).toBe('김서연김하늘')
})
