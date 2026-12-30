import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import { createMemoFolder } from '@tests/support/create-memo-page'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { fakeIntersectionObserver } from '@tests/support/fake-intersection-observer'
import { setUpFakeMemoHub } from '@tests/support/fake-memo-hub'
import { createMemoNotification } from '@tests/support/fake-memo-notifications'
import { mockMemoNavigation } from '@tests/support/memo-navigation'
import { mockNextIntl } from '@tests/support/next-intl'

const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com', role: 'admin' }
const PATIENCE = { timeout: 10_000 }
const LONG_ENOUGH_MS = 300

mock.module('@entities/auth/auth-client', () => ({
    authClient: { signOut: mock(), getSession: async () => ({ data: { user: USER, permissions: {} }, error: null }) },
}))
mockMemoNavigation()
mockNextIntl(memoKo)
fakeIntersectionObserver({ isAlwaysVisible: true })

const { MemoApp } = await import('@widgets/memo/memo-app/memo-app.client')

const press = (element: HTMLElement) => act(async () => fireEvent.click(element))

afterEach(() => {
    cleanup()
    mock.restore()
    window.localStorage.clear()
    Reflect.deleteProperty(globalThis, 'indexedDB')
})

test('알림을 이어 읽지 못하면 한 번만 묻고, 다시 시도하면 이어 읽는다', async () => {
    window.innerWidth = 1440
    window.history.replaceState(null, '', '/app')
    const { notifications } = setUpFakeMemoHub({
        pages: [createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모' })],
        notifications: ['새 소식', '지난 소식', '오래된 소식'].map((pageTitle, index) =>
            createMemoNotification({ id: 3 - index, kind: null, pageTitle }),
        ),
    })
    Object.assign(notifications.paging, { size: 1, isBroken: true })
    const Wrapper = createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } }))
    render(
        <Wrapper>
            <SetLocaleContext value={() => undefined}>
                <TooltipProvider>
                    <MemoApp user={USER} renderedAddress='/app' defaultCollapsed={false} />
                </TooltipProvider>
            </SetLocaleContext>
        </Wrapper>,
    )
    await press(await screen.findByRole('button', { name: '알림, 읽지 않음 3개' }, PATIENCE))
    const box = within(await screen.findByRole('dialog', { name: '받은 알림' }))
    expect(await box.findByText('새 소식')).toBeTruthy()
    await waitFor(() => expect(notifications.paging.requestCount).toBeGreaterThan(0))
    await act(() => Bun.sleep(LONG_ENOUGH_MS))
    expect(notifications.paging.requestCount).toBe(1)

    notifications.paging.isBroken = false
    await press(await box.findByRole('button', { name: '다시 시도' }))
    expect(await box.findByText('오래된 소식')).toBeTruthy()
    expect(box.queryByRole('button', { name: '다시 시도' })).toBeNull()
})
