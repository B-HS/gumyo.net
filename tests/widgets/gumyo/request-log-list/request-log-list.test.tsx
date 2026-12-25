import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import type { ComponentProps } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createErrorResponse, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/admin/logs/requests',
    useRouter: () => ({ push: mock(), replace: mock() }),
}))

const { parseListQuery } = await import('@shared/gumyo/lib/list-query')
const { requestLogListSchema } = await import('@widgets/gumyo/request-log-list/request-log-list-query')
const { RequestLogList } = await import('@widgets/gumyo/request-log-list/request-log-list.client')

notifyManager.setScheduler(queueMicrotask)

const EMAIL = 'kim@example.com'
const IP = '192.0.2.7'
const REQUEST = {
    id: 1,
    method: 'GET',
    path: '/api/drive/assets',
    statusCode: 200,
    userId: 'u1',
    userEmail: EMAIL as string | null,
    ip: IP,
    userAgent: 'test-agent' as string | null,
    durationMs: 0 as number | null,
    errorCode: null,
    createdAt: '2026-12-25T00:30:00.000Z',
}

const createHub = (rows: readonly unknown[]) =>
    stubHub(({ path }) =>
        path.startsWith('/api/admin/users/')
            ? createErrorResponse(404, 'NOT_FOUND', 'Not found')
            : Response.json({ success: true, data: rows, pagination: { page: 1, limit: 30, total: rows.length, totalPages: 1 } }),
    )

const renderList = (search = '', props: Partial<ComponentProps<typeof RequestLogList>> = {}) =>
    render(
        <TooltipProvider>
            <RequestLogList query={parseListQuery(requestLogListSchema, search)} canListUsers canOpenUsers {...props} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )

beforeEach(() => void mock.restore())
afterEach(cleanup)

test('주소의 조건을 hub 의 이름으로 보내고 조건 줄에 보인다', async () => {
    const calls = createHub([REQUEST])
    renderList('path=/api/drive&status=404&failedOnly=true&from=2026-12-24')

    await screen.findByText(REQUEST.path)
    const params = Object.fromEntries(new URLSearchParams(calls[0].path.split('?')[1]))
    expect(params).toEqual({
        path: '/api/drive',
        status: '404',
        failedOnly: 'true',
        from: '2026-12-24T00:00:00+09:00',
        page: '1',
        limit: '30',
    })
    expect(screen.getByRole('link', { name: '응답 코드 조건 빼기' }).getAttribute('href')).toBe(
        '/admin/logs/requests?path=%2Fapi%2Fdrive&failedOnly=true&from=2026-12-24',
    )
})

test.each(['99', '600', '404.5', 'abc', ''])('hub 가 거절하는 응답 코드 %p 는 보내지 않는다', (status) => {
    expect(parseListQuery(requestLogListSchema, { status }).status).toBeUndefined()
})

test('0ms 와 빈 값을 다르게 보인다', async () => {
    createHub([REQUEST, { ...REQUEST, id: 2, path: '/api/other', durationMs: null }])
    renderList()

    const measured = (await screen.findByText(REQUEST.path)).closest('tr')
    const unmeasured = screen.getByText('/api/other').closest('tr')
    expect(measured?.textContent).toContain('0ms')
    expect(unmeasured?.textContent).not.toContain('ms')
})

test('빠른 보기에 전체 주소, IP, User-Agent 가 있다', async () => {
    createHub([REQUEST])
    renderList()

    fireEvent.click(await screen.findByRole('button', { name: `GET ${REQUEST.path} 빠른 보기` }))
    const panel = within(await screen.findByRole('dialog'))
    for (const text of [REQUEST.path, IP, 'test-agent', EMAIL]) expect(panel.getByText(text)).toBeTruthy()
})

test('사용자를 볼 권한이 없으면 누가 보냈는지 어디에도 없다', async () => {
    const calls = createHub([{ ...REQUEST, userEmail: null, userAgent: null }])
    renderList('userId=u1', { canListUsers: false, canOpenUsers: false })

    fireEvent.click(await screen.findByRole('button', { name: `GET ${REQUEST.path} 빠른 보기` }))
    await screen.findByRole('dialog')
    expect(document.body.textContent).not.toContain(IP)
    expect(document.body.textContent).not.toContain('User-Agent')
    expect(screen.queryByRole('columnheader', { name: '사용자', hidden: true })).toBeNull()
    expect(screen.queryByRole('combobox', { name: '사용자', hidden: true })).toBeNull()
    expect(calls.some(({ path }) => path.startsWith('/api/admin/users'))).toBe(false)
})
