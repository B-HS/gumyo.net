import { beforeEach, expect, mock, setSystemTime, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { isValidElement, type ReactElement, type ReactNode } from 'react'
import { ApiError } from '@shared/api/api-error'

type Session = { user: { id: string; name: string; email: string }; timezone?: string } | null

class RedirectError extends Error {}

const readHubSession = mock<() => Promise<Session>>()
const fetchAsViewer = mock<(path: string, schema: unknown, query?: unknown) => Promise<unknown[]>>()

mock.module('@entities/auth/session.server', () => ({ readHubSession }))
mock.module('@shared/api/hub-server-fetch', () => ({ fetchAsViewer }))
mock.module('@shared/query/query-client', () => ({ getQueryClient: () => new QueryClient() }))
mock.module('next/navigation', () => ({
    redirect: (href: string) => {
        throw new RedirectError(href)
    },
    notFound: mock(),
    useRouter: mock(),
    usePathname: mock(),
}))

const { default: CalendarPage, metadata } = await import('@app/sites/calendar/calendar/page')

const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com' }
const LOGIN_HREF = '/login?next=%2Fcalendar'

const readContent = async () => {
    const page: ReactNode = await CalendarPage({})
    if (!isValidElement<{ children: ReactElement<{ today: string }, (props: { today: string }) => Promise<ReactNode>> }>(page)) {
        throw new Error('화면이 없다')
    }
    const { type: Content, props } = page.props.children
    return { today: props.today, render: () => Content(props) }
}

beforeEach(() => {
    readHubSession.mockReset()
    readHubSession.mockResolvedValue({ user: USER, timezone: 'Asia/Seoul' })
    fetchAsViewer.mockReset()
    fetchAsViewer.mockResolvedValue([])
    setSystemTime(new Date('2026-12-31T15:30:00Z'))
})

test('검색에 나오지 않고 제목은 캘린더다', () => {
    expect(metadata.title).toBe('캘린더')
    expect(metadata.robots).toEqual({ index: false, follow: false })
    expect(new URL(metadata.alternates.canonical).pathname).toBe('/calendar')
})

test('비로그인이면 일정을 읽지 않고 로그인 화면으로 보낸다', async () => {
    readHubSession.mockResolvedValue(null)

    await expect(CalendarPage({})).rejects.toThrow(new RedirectError(LOGIN_HREF))
    expect(fetchAsViewer).not.toHaveBeenCalled()
})

test.each([
    ['Asia/Seoul', '2027-01-01'],
    ['America/New_York', '2026-12-31'],
    [undefined, '2027-01-01'],
])('UTC 15:30 에 시간대가 %p 이면 오늘은 %p 이고 그 달을 읽는다', async (timezone, expected) => {
    readHubSession.mockResolvedValue({ user: USER, timezone })
    const { today, render } = await readContent()
    await render()

    expect(today).toBe(expected)
    const startDate = expected.startsWith('2027') ? '2026-12-27' : '2026-11-29'
    expect(fetchAsViewer.mock.calls[0]).toMatchObject(['/api/calendar/events/range', {}, { startDate }])
})

test('읽는 사이 세션이 끝나면 로그인 화면으로, 다른 실패면 오류 화면으로 간다', async () => {
    const { render } = await readContent()
    fetchAsViewer.mockRejectedValue(new ApiError('UNAUTHORIZED'))
    await expect(render()).rejects.toThrow(new RedirectError(LOGIN_HREF))

    fetchAsViewer.mockRejectedValue(new ApiError('INTERNAL_ERROR'))
    await expect(render()).rejects.toThrow('INTERNAL_ERROR')
})
