import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({ ...navigation, usePathname: () => '/manage/calendar/subscription' }))

setUpFakeToast()
const { SubscriptionDetail } = await import('@widgets/gumyo/subscription-detail/subscription-detail.client')

const SUBSCRIPTION = {
    token: 'sample-token',
    icsToken: 'sample-ics',
    name: '내 일정',
    caldavUrl: 'https://calendar.test/caldav/sample-token/',
    icsUrl: 'https://calendar.test/api/calendar/sample-ics',
    isActive: true,
    lastAccessedAt: null,
    createdAt: '2026-01-01T00:00:00.000Z',
}

const renderDetail = (initial: typeof SUBSCRIPTION | null) => {
    const state = { subscription: initial }
    const calls = stubHub(({ method, path }) => {
        if (path.endsWith('/regenerate')) return createDataResponse({ token: 'next' })
        if (path.endsWith('/regenerate-ics')) return createDataResponse({ icsToken: 'next' })
        if (method === 'POST') state.subscription = SUBSCRIPTION
        return state.subscription ? createDataResponse(state.subscription) : createErrorResponse(404, 'CALENDAR_SUBSCRIPTION_NOT_FOUND', 'not found')
    })
    render(
        <TooltipProvider>
            <SubscriptionDetail />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )
    return () => calls.filter(({ method }) => method !== 'GET').map(({ method, path, body }) => ({ method, path, body }))
}

const press = (name: string) => act(async () => void fireEvent.click(screen.getByRole('button', { name })))

afterEach(() => mock.restore())

test('화면을 여는 것만으로 만들지 않고, 이름을 받아 만든다', async () => {
    const listChanges = renderDetail(null)
    await screen.findByText('구독 주소가 없습니다')
    expect(listChanges()).toEqual([])

    await press('구독 주소 만들기')
    fireEvent.change(screen.getByRole('textbox', { name: '이름' }), { target: { value: ' 내 일정 ' } })
    await press('만들기')
    expect(await screen.findByLabelText('CalDAV 주소')).toBeTruthy()
    expect(listChanges()).toEqual([{ method: 'POST', path: '/api/calendar/subscription', body: { name: '내 일정' } }])
})

test('주소를 가리고, 두 주소를 확인한 뒤 따로 다시 만든다', async () => {
    const listChanges = renderDetail(SUBSCRIPTION)
    await screen.findByLabelText('CalDAV 주소')
    expect(screen.queryByDisplayValue(SUBSCRIPTION.caldavUrl)).toBeNull()
    expect(screen.queryByDisplayValue(SUBSCRIPTION.icsUrl)).toBeNull()

    await press('ICS 주소 다시 만들기')
    expect(screen.getByRole('alertdialog').textContent).toContain('연결한 기기에서 다시 등록해야 합니다.')
    await press('취소')
    expect(listChanges()).toEqual([])

    await press('ICS 주소 다시 만들기')
    await press('다시 만들기')
    await waitFor(() => expect(listChanges().map(({ path }) => path)).toEqual(['/api/calendar/subscription/regenerate-ics']))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())

    await press('CalDAV 주소 다시 만들기')
    await press('다시 만들기')
    await waitFor(() => expect(listChanges().at(-1)?.path).toBe('/api/calendar/subscription/regenerate'))
})

test('이름을 바꾼다', async () => {
    const listChanges = renderDetail(SUBSCRIPTION)
    await screen.findByLabelText('CalDAV 주소')
    await press('이름 바꾸기')
    fireEvent.change(screen.getByRole('textbox', { name: '이름' }), { target: { value: '새 이름' } })
    await press('바꾸기')
    await waitFor(() => expect(listChanges()).toEqual([{ method: 'PATCH', path: '/api/calendar/subscription', body: { name: '새 이름' } }]))
})

test('관리자가 끊었으면 알리고 켜는 단추를 두지 않는다', async () => {
    renderDetail({ ...SUBSCRIPTION, isActive: false })
    expect(await screen.findByText('관리자가 연동을 끊었습니다.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /켜기/ })).toBeNull()
    expect(screen.getByRole('button', { name: '등록 정보' }).hasAttribute('disabled')).toBe(true)
})
