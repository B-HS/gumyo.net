import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'
import { CalendarExport } from '@widgets/calendar/calendar-export/calendar-export'

notifyManager.setScheduler(queueMicrotask)

const SUBSCRIPTION = {
    token: 'sample-token',
    icsToken: 'sample-ics-token',
    name: '내 일정',
    caldavUrl: 'https://dav.example.com/caldav/',
    icsUrl: 'https://hub.test/calendar/sample-ics-token.ics',
    isActive: true,
    lastAccessedAt: null,
    createdAt: '2026-12-01T00:00:00.000Z',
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

const renderExport = (respond: (call: HubCall) => Response) => {
    const calls = stubHub(respond)
    render(<CalendarExport />, { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) })
    return calls
}

test('구독이 없으면 만들어서 내려받기 링크를 보인다', async () => {
    const calls = renderExport(({ method }) =>
        method === 'GET' ? createErrorResponse(404, 'CALENDAR_SUBSCRIPTION_NOT_FOUND', 'not found') : createDataResponse(SUBSCRIPTION),
    )

    const link = await screen.findByRole<HTMLAnchorElement>('link', { name: '.ics 파일 다운로드' })
    expect(link.href).toBe(SUBSCRIPTION.icsUrl)
    expect(calls.map(({ method }) => method)).toEqual(['GET', 'POST'])
})

test('구독을 읽지 못하면 새로 만들지 않고 오류를 보이며 다시 시도하면 돌아온다', async () => {
    let isBroken = true
    const calls = renderExport(() => (isBroken ? createErrorResponse(500, 'INTERNAL_ERROR', 'failed') : createDataResponse(SUBSCRIPTION)))
    expect(await screen.findByText('구독 정보를 불러오지 못했습니다.')).toBeTruthy()

    isBroken = false
    await act(async () => fireEvent.click(screen.getByRole('button', { name: '다시 시도' })))
    expect(await screen.findByRole('link', { name: '.ics 파일 다운로드' })).toBeTruthy()
    expect(calls.map(({ method }) => method)).toEqual(['GET', 'GET'])
})
