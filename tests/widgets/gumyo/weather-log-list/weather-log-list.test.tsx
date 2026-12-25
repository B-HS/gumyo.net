import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import * as navigation from 'next/navigation'
import type { ComponentProps } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createErrorResponse, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/admin/weather/logs',
    useRouter: () => ({ push: mock(), replace: mock() }),
}))

const { weatherRequestListQuerySchema } = await import('@entities/gumyo/weather/weather.schema')
const { parseListQuery } = await import('@shared/gumyo/lib/list-query')
const { WeatherLogList } = await import('@widgets/gumyo/weather-log-list/weather-log-list.client')

notifyManager.setScheduler(queueMicrotask)

const REQUEST = {
    id: 1,
    keyId: 3,
    keyName: '거실 화면',
    userId: 'u1',
    userEmail: 'kim@example.com',
    endpoint: '/current',
    nx: 60 as number | null,
    ny: 127 as number | null,
    statusCode: 200,
    durationMs: 12,
    errorCode: null,
    ip: '192.0.2.7',
    createdAt: '2026-12-25T00:30:00.000Z',
}

const createHub = (rows: readonly unknown[]) =>
    stubHub(({ path }) =>
        path.startsWith('/api/admin/users/')
            ? createErrorResponse(404, 'NOT_FOUND', 'Not found')
            : Response.json({ success: true, data: rows, pagination: { page: 1, limit: 30, total: rows.length, totalPages: 1 } }),
    )

const renderList = (search = '', props: Partial<ComponentProps<typeof WeatherLogList>> = {}) =>
    render(
        <TooltipProvider>
            <WeatherLogList query={parseListQuery(weatherRequestListQuerySchema, search)} canListUsers canOpenUsers {...props} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )

beforeEach(() => void mock.restore())
afterEach(cleanup)

test('키와 주소로 거르고 키는 이름으로 보인다', async () => {
    const calls = createHub([REQUEST])
    renderList('keyId=3&q=current')

    await screen.findByText('키: 거실 화면')
    expect(calls[0].path).toContain('/api/weather/admin/logs?')
    expect(calls[0].path).toContain('keyId=3')
    expect(screen.getByRole('link', { name: '키 조건 빼기' }).getAttribute('href')).toBe('/admin/weather/logs?q=current')
    expect(screen.getByText('주소: current')).toBeTruthy()
})

test('결과가 없어도 키 조건이 남는다', async () => {
    createHub([])
    renderList('keyId=3')

    expect((await screen.findByRole('link', { name: '조건 초기화' })).getAttribute('href')).toBe('/admin/weather/logs')
    expect(screen.getByText('키: 고른 키')).toBeTruthy()
})

test('격자가 없으면 빈 칸이다', async () => {
    createHub([REQUEST, { ...REQUEST, id: 2, endpoint: '/none', nx: null, ny: null }])
    renderList()

    expect((await screen.findByText('/current')).closest('tr')?.textContent).toContain('60, 127')
    expect(screen.getByText('/none').closest('tr')?.textContent).not.toContain('null')
})

test('사용자를 볼 권한이 없으면 소유자와 IP 열이 없다', async () => {
    createHub([{ ...REQUEST, userEmail: null, ip: null }])
    const { unmount } = renderList('', { canListUsers: false, canOpenUsers: false })
    await screen.findByText('/current')
    expect(screen.queryByRole('columnheader', { name: '소유자' })).toBeNull()
    expect(screen.queryByRole('columnheader', { name: 'IP' })).toBeNull()
    expect(screen.queryByRole('combobox', { name: '사용자' })).toBeNull()
    unmount()

    renderList()
    await screen.findByText('/current')
    expect(screen.getByRole('columnheader', { name: '소유자' })).toBeTruthy()
    expect(screen.getByRole('columnheader', { name: 'IP' })).toBeTruthy()
})
