import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import type { ComponentProps } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/admin/logs',
    useRouter: () => ({ push: mock(), replace: mock() }),
}))

const { parseListQuery } = await import('@shared/gumyo/lib/list-query')
const { logEventListSchema } = await import('@widgets/gumyo/log-event-list/log-event-list-query')
const { LogEventList } = await import('@widgets/gumyo/log-event-list/log-event-list.client')

notifyManager.setScheduler(queueMicrotask)

const { showSuccess, showError } = setUpFakeToast()

const TIMESTAMP = '2026-12-25T00:30:00.000Z'
const LOG_EVENT = {
    id: 1,
    service: 'b-hub',
    errorCode: 'E1',
    errorDescription: null,
    severity: 40,
    category: null,
    deviceId: null,
    firmwareVersion: null,
    source: null,
    correlationId: null,
    sessionId: null,
    retryCount: 0,
    occurredAt: null,
    resolvedAt: null as string | null,
    details: null,
    ingestIp: null,
    createdAt: TIMESTAMP,
}

const readParams = ({ path }: HubCall) => Object.fromEntries(new URLSearchParams(path.split('?')[1]))
const isListCall = ({ method, path }: HubCall) => method === 'GET' && path.startsWith('/api/logs?')

const createHub = ({ ids = [3, 2, 1], changeError = false } = {}) => {
    const resolvedIds = new Set<number>()
    return stubHub((call) => {
        const { method, path, body } = call
        if (path.startsWith('/api/logs/stats')) return createDataResponse([])
        if (path.startsWith('/api/admin/users/')) return createErrorResponse(404, 'NOT_FOUND', 'Not found')
        if (method === 'GET') {
            const events = ids.map((id) => ({ ...LOG_EVENT, id, errorCode: `E${id}`, resolvedAt: resolvedIds.has(id) ? TIMESTAMP : null }))
            const rows = readParams(call).state === 'unresolved' ? events.filter(({ resolvedAt }) => resolvedAt === null) : events
            return Response.json({ success: true, data: rows, pagination: { page: 1, limit: 30, total: rows.length, totalPages: 1 } })
        }
        if (changeError) return createErrorResponse(403, 'FORBIDDEN', 'Forbidden')
        if (method === 'POST') {
            const changedIds = ids.filter((id) => JSON.stringify(body).includes(id.toString()))
            changedIds.forEach((id) => resolvedIds.add(id))
            return createDataResponse({ resolved: changedIds.length })
        }
        const id = Number(path.split('/')[3])
        if (method === 'PATCH') resolvedIds.add(id)
        else resolvedIds.delete(id)
        return createDataResponse({ resolved: method === 'PATCH' })
    })
}

const renderList = (search = '', props: Partial<ComponentProps<typeof LogEventList>> = {}) =>
    render(
        <TooltipProvider>
            <LogEventList query={parseListQuery(logEventListSchema, search)} canWrite canListUsers canOpenUsers {...props} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )

const readHref = (name: string) => screen.getByRole('link', { name }).getAttribute('href')

beforeEach(() => void mock.restore())
afterEach(cleanup)

test('처음은 미해결 ERROR 이상이고, 전체를 고르면 주소에 남는다', async () => {
    const calls = createHub()
    renderList()

    expect((await screen.findByRole('link', { name: 'E3' })).getAttribute('href')).toStartWith('/admin/logs/3?list=')
    expect(readParams(calls.filter(isListCall)[0])).toEqual({ state: 'unresolved', severityGte: '40', limit: '30', offset: '0' })
    expect(readHref('전체')).toBe('/admin/logs?state=all&severityGte=40')
    expect(screen.queryByRole('list', { name: '켜진 조건' })).toBeNull()
})

test('마지막 조건을 빼도 처음 조건으로 돌아가지 않는다', async () => {
    createHub()
    renderList('errorCode=E1')

    await screen.findByRole('link', { name: 'E3' })
    expect(readHref('오류 코드 조건 빼기')).toBe('/admin/logs?state=all')
})

test('한 건을 해결하면 목록에서 빠지고 알림에서 되돌리면 돌아온다', async () => {
    const calls = createHub()
    renderList()

    fireEvent.click(await screen.findByRole('button', { name: 'E2 해결 표시' }))
    await waitFor(() => expect(screen.queryByRole('link', { name: 'E2' })).toBeNull())
    await act(async () => showSuccess.mock.calls[0][1].action.onClick())
    await screen.findByRole('link', { name: 'E2' })
    expect(calls.filter(({ method }) => method !== 'GET').map(({ method, path }) => `${method} ${path}`)).toEqual([
        'PATCH /api/logs/2/resolve',
        'DELETE /api/logs/2/resolve',
    ])
})

test('고른 것만 한 번에 해결한다', async () => {
    const calls = createHub()
    renderList()

    fireEvent.click(await screen.findByRole('checkbox', { name: 'E3 3 고르기' }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'E1 1 고르기' }))
    fireEvent.click(screen.getByRole('button', { name: '2개 해결 표시' }))

    await waitFor(() => expect(screen.getAllByRole('link', { name: /^E\d$/ })).toHaveLength(1))
    expect(calls.find(({ method }) => method === 'POST')?.body).toEqual({ ids: [3, 1] })
    expect(showSuccess.mock.calls[0][0]).toBe('2개를 해결로 표시했습니다.')
})

test('해결하지 못하면 행과 고른 것이 남는다', async () => {
    createHub({ changeError: true })
    renderList()

    fireEvent.click(await screen.findByRole('checkbox', { name: '이 페이지의 모든 항목 고르기' }))
    fireEvent.click(screen.getByRole('button', { name: '3개 해결 표시' }))
    await waitFor(() => expect(showError).toHaveBeenCalledWith('권한이 없습니다.'))
    expect(screen.getByRole('button', { name: '3개 해결 표시' })).toBeTruthy()
})

test('쓸 권한과 사용자 권한이 없으면 버튼, 체크박스, 사용자 칸이 없다', async () => {
    const calls = createHub()
    renderList('userId=u1', { canWrite: false, canListUsers: false, canOpenUsers: false })

    await screen.findByRole('link', { name: 'E3' })
    expect(screen.queryByRole('checkbox')).toBeNull()
    expect(screen.queryByRole('button', { name: /해결 표시/ })).toBeNull()
    expect(screen.queryByRole('combobox', { name: '사용자' })).toBeNull()
    expect(screen.getByText('사용자: 고른 사용자 · 최근 7일')).toBeTruthy()
    expect(calls.some(({ path }) => path.startsWith('/api/admin/users'))).toBe(false)
})

test('첫 화면이 비면 모든 이벤트로, 조건 때문에 비면 초기화로 이어진다', async () => {
    createHub({ ids: [] })
    const { unmount } = renderList()
    expect((await screen.findByRole('link', { name: '모든 이벤트 보기' })).getAttribute('href')).toBe('/admin/logs?state=all')
    unmount()

    renderList('deviceId=esp-1')
    expect((await screen.findByRole('link', { name: '조건 초기화' })).getAttribute('href')).toBe('/admin/logs')
})
