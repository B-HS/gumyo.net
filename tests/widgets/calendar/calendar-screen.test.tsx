import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { notifyManager } from '@tanstack/react-query'
import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { ApiError } from '@shared/api/api-error'
import { renderWithCalendar } from '@tests/support/calendar/render-with-calendar'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

mock.module('@entities/auth/auth-client', () => ({ authClient: { getSession: async () => ({ data: null, error: null }) } }))
mock.module('next/navigation', () => ({ useRouter: () => ({ replace: mock(), refresh: mock() }), usePathname: () => '/calendar' }))

const { CalendarScreen } = await import('@widgets/calendar/calendar-screen/calendar-screen')

notifyManager.setScheduler(queueMicrotask)

const PROVIDER = {
    id: 1,
    provider: 'ollama',
    authType: 'none',
    status: 'active',
    statusDetail: null,
    displayName: 'Ollama',
    lastUsedAt: null,
    createdAt: '2026-12-25T00:00:00.000Z',
}
const originalHubUrl = process.env.NEXT_PUBLIC_HUB_API_URL

beforeEach(() => {
    process.env.NEXT_PUBLIC_HUB_API_URL = 'https://hub.test'
})

afterEach(() => {
    mock.restore()
    if (originalHubUrl === undefined) delete process.env.NEXT_PUBLIC_HUB_API_URL
    else process.env.NEXT_PUBLIC_HUB_API_URL = originalHubUrl
})

const renderScreen = async (providers: unknown[], changes: Parameters<typeof renderWithCalendar>[1] = {}) => {
    stubHub(() => createDataResponse(providers))
    let view: ReturnType<typeof renderWithCalendar> | undefined
    await act(async () => {
        view = renderWithCalendar(<CalendarScreen />, changes)
    })
    return view
}

test('켜진 AI 제공자가 있을 때만 AI 버튼이 보인다', async () => {
    await renderScreen([PROVIDER])
    const button = await screen.findByRole('button', { name: 'AI 어시스턴트' })
    fireEvent.click(button)

    expect(button.getAttribute('aria-pressed')).toBe('true')
})

test('제공자가 꺼져 있으면 AI 버튼이 없다', async () => {
    await renderScreen([{ ...PROVIDER, status: 'disabled' }])

    expect(screen.queryByRole('button', { name: 'AI 어시스턴트' })).toBeNull()
})

test('새 달을 읽지 못하면 격자를 남기고 오류와 다시 시도를 보인다', async () => {
    const retry = mock()
    await renderScreen([], { month: '2027-01-01', gridMonth: '2026-12-01', loadError: new ApiError('INTERNAL_ERROR'), retry })

    expect(screen.getByText('새 달의 일정을 불러오지 못했습니다.')).toBeTruthy()
    expect(screen.getByRole('grid', { name: '월간 달력' })).toBeTruthy()
    await act(async () => fireEvent.click(screen.getByRole('button', { name: '다시 시도' })))
    await waitFor(() => expect(retry).toHaveBeenCalledTimes(1))
})
