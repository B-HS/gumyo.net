import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { Webhook, WebhookDelivery } from '@entities/memo/webhook/webhook.schema'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import { createMemoFolder } from '@tests/support/create-memo-page'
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

const WEBHOOK: Webhook = {
    id: 'bot',
    name: '회의 봇',
    url: 'https://bot.example.com/hooks/memo',
    events: ['page.created', 'page.updated', 'page.later'],
    pageId: 'work',
    isActive: true,
    failingSince: null,
    createdAt: '2026-12-20T03:00:00.000Z',
}
const createDelivery = (id: string, delivery: Partial<WebhookDelivery>): WebhookDelivery => ({
    id,
    event: 'page.updated',
    payload: { event: 'page.updated', page: { title: id } },
    status: 'delivered',
    attempts: 1,
    nextAt: null,
    responseStatus: 200,
    failure: null,
    durationMs: 120,
    createdAt: '2026-12-28T03:00:00.000Z',
    ...delivery,
})
const DELIVERIES = [
    createDelivery('kept', {}),
    createDelivery('lost', { event: 'page.trashed', status: 'failed', attempts: 8, responseStatus: null, failure: 'connection refused' }),
]

const copied: string[] = []

const start = (path: string, webhooks: readonly Webhook[] = [WEBHOOK]) => {
    window.history.replaceState(null, '', path)
    const hub = setUpFakeMemoHub({
        pages: [
            createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모', position: 'a0' }),
            createMemoFolder({ id: 'work', title: '업무', position: 'a1' }),
            createMemoFolder({ id: 'server', title: '서버', parentId: 'work' }),
        ],
        webhooks,
        deliveries: DELIVERIES,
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
    return hub
}

const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const chooseAction = async (name: string) => {
    await act(async () => fireEvent.keyDown((await screen.findAllByRole('button', { name: '더 보기' }))[0]!, { key: 'Enter' }))
    await press(await screen.findByRole('menuitem', { name }))
}

beforeEach(() => {
    copied.length = 0
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (text: string) => void copied.push(text) } })
})

afterEach(() => {
    cleanup()
    mock.restore()
})

describe('웹훅', () => {
    test('만들면 비밀을 한 번 보이고, 복사하지 않으면 닫을 때 묻는다', async () => {
        const hub = start('/app/settings/webhooks', [])
        expect(await screen.findByText('웹훅이 없습니다')).toBeTruthy()
        await press(screen.getByRole('button', { name: '새 웹훅' }))

        const dialog = within(await screen.findByRole('dialog', { name: '새 웹훅' }))
        const submit = dialog.getByRole('button', { name: '만들기' })
        fireEvent.change(dialog.getByRole('textbox', { name: '이름' }), { target: { value: '회의 봇' } })
        fireEvent.change(dialog.getByRole('textbox', { name: '받는 주소' }), { target: { value: 'http://bot.example.com' } })
        expect(submit.hasAttribute('disabled')).toBe(true)
        fireEvent.change(dialog.getByRole('textbox', { name: '받는 주소' }), { target: { value: 'https://bot.example.com/hooks' } })
        await press(dialog.getByRole('checkbox', { name: '휴지통에 넣음' }))
        await dialog.findByRole('option', { name: '업무 / 서버' })
        fireEvent.change(dialog.getByRole('combobox', { name: '범위' }), { target: { value: 'server' } })
        await press(submit)

        const secret = within(await screen.findByRole('dialog', { name: '서명 비밀' }))
        expect(secret.getByText('whsec_first')).toBeTruthy()
        expect([...hub.webhooks.values()]).toMatchObject([
            { name: '회의 봇', url: 'https://bot.example.com/hooks', events: ['page.created', 'page.updated'], pageId: 'server' },
        ])
        await press(secret.getByText('닫기', { selector: 'button' }))
        expect(secret.getByRole('status').textContent).toContain('아직 복사하지 않았습니다')
        await press(secret.getByRole('button', { name: '복사' }))
        expect(copied).toEqual(['whsec_first'])
        await press(secret.getByText('닫기', { selector: 'button' }))
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
        expect(window.location.pathname).toBe('/app/settings/webhooks/webhook-1')
    })

    test('설정과 보낸 기록을 보이고 상태로 거른다', async () => {
        start('/app/settings/webhooks/bot')
        expect(await screen.findByText('메모를 만듦, 메모를 고침, page.later')).toBeTruthy()
        expect(screen.getByText('https://bot.example.com/hooks/memo')).toBeTruthy()
        const list = await screen.findByRole('list', { name: '보낸 기록' })
        expect(within(list).getAllByRole('listitem')).toHaveLength(2)

        await press(screen.getByRole('button', { name: '실패' }))
        const row = within(await screen.findByRole('list', { name: '보낸 기록' }))
        expect(row.getAllByRole('listitem')).toHaveLength(1)
        await press(row.getByRole('button', { name: /휴지통에 넣음/ }))
        expect(row.getByText('connection refused')).toBeTruthy()
        expect(row.getByLabelText('보낸 내용').textContent).toContain('"title": "lost"')
        await press(row.getByRole('button', { name: '다시 보내기' }))
        expect(await screen.findByText('보낸 기록이 없습니다')).toBeTruthy()
    })

    test('시험으로 보낸 것이 기록에 나온다', async () => {
        const hub = start('/app/settings/webhooks/bot')
        await screen.findByRole('list', { name: '보낸 기록' })
        hub.setReceiver(500)
        await press(screen.getByRole('button', { name: '시험 보내기' }))
        await waitFor(() => expect(within(screen.getByRole('list', { name: '보낸 기록' })).getByText('500')).toBeTruthy())
    })

    test('끄고, 비밀을 바꾸고, 지운다', async () => {
        const hub = start('/app/settings/webhooks/bot')
        await press(await screen.findByRole('switch', { name: '알림 보내기' }))
        await waitFor(() => expect(hub.webhooks.get('bot')?.isActive).toBe(false))
        expect(hub.webhooks.get('bot')?.events).toEqual(WEBHOOK.events)

        await chooseAction('비밀 새로 만들기')
        await press(within(await screen.findByRole('alertdialog')).getByRole('button', { name: '새로 만들기' }))
        const secret = within(await screen.findByRole('dialog', { name: '서명 비밀' }))
        expect(secret.getByText('whsec_second')).toBeTruthy()
        await press(secret.getByRole('button', { name: '복사' }))
        await press(secret.getByText('닫기', { selector: 'button' }))

        await chooseAction('지우기')
        await press(within(await screen.findByRole('alertdialog')).getByRole('button', { name: '지우기' }))
        await waitFor(() => expect(window.location.pathname).toBe('/app/settings/webhooks'))
        expect(await screen.findByText('웹훅이 없습니다')).toBeTruthy()
        expect(hub.webhooks.size).toBe(0)
    })

    test('설정에서 연다', async () => {
        start('/app/all')
        await act(async () => fireEvent.keyDown((await screen.findAllByRole('button', { name: /계정 메뉴/ }))[0]!, { key: 'Enter' }))
        await press(await screen.findByRole('menuitem', { name: '설정' }))
        expect(window.location.pathname).toBe('/app/settings')
        await press(within(await screen.findByRole('list', { name: '설정' })).getByRole('link', { name: '웹훅' }))
        expect(window.location.pathname).toBe('/app/settings/webhooks')
        expect(await screen.findByText('회의 봇')).toBeTruthy()
    })
})
