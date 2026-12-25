import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const replace = mock()

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/admin/calendar/subscriptions',
    useRouter: () => ({ push: mock(), replace }),
}))
const toast = setUpFakeToast()

const { parseListQuery } = await import('@shared/gumyo/lib/list-query')
const { calendarSubscriptionListSchema } = await import('@widgets/gumyo/calendar-admin/calendar-list-query')
const { CalendarSubscriptionList } = await import('@widgets/gumyo/calendar-admin/calendar-subscription-list.client')

const TIMESTAMP = '2026-12-25T01:00:00.000Z'
const ACTIVE = {
    id: 'subscription-1',
    userId: 'user-1',
    userEmail: 'member@example.com',
    name: '내 달력',
    isActive: true,
    lastAccessedAt: null,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
}
const INACTIVE = { ...ACTIVE, id: 'subscription-2', userId: 'user-2', userEmail: 'other@example.com', isActive: false }

const openList = async ({ canWrite = true, change = () => createDataResponse({ id: ACTIVE.id, isActive: false }) } = {}) => {
    const calls = stubHub(({ method }) =>
        method === 'PATCH'
            ? change()
            : Response.json({ success: true, data: [ACTIVE, INACTIVE], pagination: { page: 1, limit: 20, total: 2, totalPages: 1 } }),
    )
    render(
        <TooltipProvider>
            <CalendarSubscriptionList query={parseListQuery(calendarSubscriptionListSchema, '')} canWrite={canWrite} canOpenUsers={false} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )
    await screen.findByText(ACTIVE.userEmail)
    return calls
}

const ask = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const press = (name: string) => fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name }))
const waitForClose = () => waitFor(() => expect(screen.queryByRole('alertdialog') === null).toBe(true))

beforeEach(() => replace.mockClear())
afterEach(() => mock.restore())

test('끊기는 멈춘다고 알리고, 확인한 뒤에만 그 구독을 끈다', async () => {
    const calls = await openList()

    ask('member@example.com 연동 끊기')
    expect(screen.getByRole('alertdialog').textContent).toContain('이 사용자의 휴대폰 달력 연동이 멈춥니다.')
    press('취소')
    await waitForClose()
    expect(calls.some(({ method }) => method === 'PATCH')).toBe(false)

    ask('member@example.com 연동 끊기')
    press('연동 끊기')
    await waitForClose()
    expect(calls.filter(({ method }) => method === 'PATCH').map(({ path, body }) => ({ path, body }))).toEqual([
        { path: '/api/calendar/admin/subscriptions/subscription-1', body: { isActive: false } },
    ])
    expect(toast.showSuccess).toHaveBeenCalledWith('달력 연동을 끊었습니다.')
})

test('켜기는 주소가 바뀐다고 알린 뒤 켠다', async () => {
    const calls = await openList({ change: () => createDataResponse({ id: INACTIVE.id, isActive: true }) })

    ask('other@example.com 다시 켜기')
    expect(screen.getByRole('alertdialog').textContent).toContain('주소가 새로 만들어져 사용자가 다시 등록해야 합니다.')
    press('다시 켜기')
    await waitForClose()
    expect(calls.find(({ method }) => method === 'PATCH')).toMatchObject({
        path: '/api/calendar/admin/subscriptions/subscription-2',
        body: { isActive: true },
    })
})

test('실패하면 창을 열어 두고, 이미 없는 구독이면 닫고 목록을 다시 읽는다', async () => {
    const answers = [createErrorResponse(500, 'INTERNAL_ERROR', 'failed'), createErrorResponse(404, 'CALENDAR_SUBSCRIPTION_NOT_FOUND', 'missing')]
    const calls = await openList({ change: () => answers.shift() ?? createDataResponse({}) })

    ask('member@example.com 연동 끊기')
    press('연동 끊기')
    await waitFor(() => expect(toast.showError).toHaveBeenCalledTimes(1))
    await waitFor(() =>
        expect(within(screen.getByRole('alertdialog')).getByRole('button', { name: '연동 끊기' }).hasAttribute('aria-busy')).toBe(false),
    )
    press('연동 끊기')
    await waitForClose()
    expect(toast.showError).toHaveBeenLastCalledWith('이미 없는 항목입니다.')
    await waitFor(() => expect(calls.filter(({ method }) => method === 'GET')).toHaveLength(2))
})

test('바꿀 권한이 없으면 버튼이 없다', async () => {
    await openList({ canWrite: false })
    expect(screen.queryAllByRole('button', { name: /연동 끊기|다시 켜기/ })).toHaveLength(0)
})
