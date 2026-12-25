import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { parsePositiveInt } from '@shared/lib/parse-positive-int'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'
import { logEventListSchema, toLogEventListQuery } from '@widgets/gumyo/log-event-list/log-event-list-query'

const { LogEventDetail } = await import('@widgets/gumyo/log-event-detail/log-event-detail.client')

notifyManager.setScheduler(queueMicrotask)

const { showSuccess, showError } = setUpFakeToast()

const EVENT_ID = 7
const LOG_EVENT = {
    id: EVENT_ID,
    service: 'b-hub',
    errorCode: 'INTERNAL_ERROR',
    errorDescription: '요청을 처리하지 못했습니다',
    severity: 40,
    category: 'http',
    deviceId: 'esp-1',
    firmwareVersion: null,
    source: 'server',
    correlationId: 'req-1',
    sessionId: null,
    retryCount: 0,
    occurredAt: null,
    resolvedAt: null,
    details: { path: '/api/blog/posts' },
    ingestIp: null,
    createdAt: '2026-12-25T00:30:00.000Z',
}

const renderScreen = (props: Pick<ComponentProps<typeof LogEventDetail>, 'listSearch' | 'canWrite'>) => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
        <TooltipProvider>
            <LogEventDetail eventId={EVENT_ID} {...props} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(queryClient) },
    )
}

const renderDetail = ({ canWrite = true, details = LOG_EVENT.details as unknown, changeError = false } = {}) => {
    const store: { resolvedAt: string | null } = { resolvedAt: null }
    const calls = stubHub(({ method, path }) => {
        const event = { ...LOG_EVENT, details, resolvedAt: store.resolvedAt }
        if (method !== 'GET') {
            if (changeError) return createErrorResponse(403, 'FORBIDDEN', 'Forbidden')
            store.resolvedAt = method === 'PATCH' ? '2026-12-25T01:00:00.000Z' : null
            return createDataResponse({ resolved: method === 'PATCH' })
        }
        if (path === `/api/logs/${EVENT_ID}`) return createDataResponse(event)

        const rows = [{ ...event, id: 8 }, ...(store.resolvedAt === null ? [event] : []), { ...event, id: 6 }]
        return Response.json({ success: true, data: rows, pagination: { page: 1, limit: 30, total: rows.length, totalPages: 1 } })
    })
    renderScreen({ listSearch: 'page=1', canWrite })
    return calls
}

const readNeighbors = () => ['이전 항목', '다음 항목'].map((name) => screen.getByRole('link', { name }).getAttribute('href'))

beforeEach(() => void mock.restore())
afterEach(cleanup)

test('미해결 목록에서 열어 해결하고 알림에서 되돌려도 이전과 다음이 남는다', async () => {
    const calls = renderDetail()
    await waitFor(() => expect(readNeighbors()).toHaveLength(2))
    const neighbors = readNeighbors()
    expect(neighbors[0]).toStartWith('/admin/logs/8?list=')
    expect(neighbors[1]).toStartWith('/admin/logs/6?list=')
    expect(calls.some(({ path }) => path.includes('state=unresolved') && path.includes('severityGte=40'))).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: '해결 표시' }))
    await screen.findByRole('button', { name: '되돌리기' })
    await waitFor(() => expect(showSuccess).toHaveBeenCalledTimes(1))
    expect(screen.getByText('해결됨')).toBeTruthy()
    expect(readNeighbors()).toEqual(neighbors)

    await act(async () => showSuccess.mock.calls[0][1].action.onClick())
    await screen.findByRole('button', { name: '해결 표시' })
    expect(calls.filter(({ method }) => method !== 'GET').map(({ method, path }) => `${method} ${path}`)).toEqual([
        'PATCH /api/logs/7/resolve',
        'DELETE /api/logs/7/resolve',
    ])
    expect(readNeighbors()).toEqual(neighbors)
})

test('실패하면 해결로 보이지 않는다', async () => {
    renderDetail({ changeError: true })
    fireEvent.click(await screen.findByRole('button', { name: '해결 표시' }))
    await waitFor(() => expect(showError).toHaveBeenCalledWith('권한이 없습니다.'))
    expect(screen.getByRole('button', { name: '해결 표시' })).toBeTruthy()
    expect(showSuccess).not.toHaveBeenCalled()
})

test('쓸 권한이 없으면 버튼이 없고, 같은 상관 ID 의 목록으로 갈 수 있다', async () => {
    renderDetail({ canWrite: false })
    expect((await screen.findByRole('link', { name: 'req-1' })).getAttribute('href')).toBe('/admin/logs?correlationId=req-1')
    expect(screen.getByRole('textbox', { name: '자세한 내용' })).toHaveProperty('readOnly', true)
    expect(screen.queryByRole('button', { name: '해결 표시' })).toBeNull()
})

test.each([[null], [{}], [[]]])('자세한 내용이 %p 이면 비었다고 알린다', async (details) => {
    renderDetail({ details })
    expect(await screen.findByText('자세한 내용이 없습니다.')).toBeTruthy()
})

test('없는 이벤트는 안내와 온 목록의 링크를 보인다', async () => {
    stubHub(() => createErrorResponse(404, 'LOG_EVENT_NOT_FOUND', 'Not found'))
    renderScreen({ listSearch: 'state=all&page=2', canWrite: true })

    expect(await screen.findByRole('heading', { level: 1, name: '로그 이벤트를 찾을 수 없습니다' })).toBeTruthy()
    expect(screen.getByRole('link', { name: '목록으로' }).getAttribute('href')).toBe('/admin/logs?state=all&page=2')
})

test('조건이 없을 때만 미해결과 ERROR 이상이 기본값이다', () => {
    const read = (search: string) => toLogEventListQuery(parseListQuery(logEventListSchema, search))

    expect(read('page=2')).toMatchObject({ state: 'unresolved', severityGte: 40, page: 2 })
    expect(read('state=all')).toEqual({ page: 1 })
    expect(read('errorCode=E1&severityGte=33')).toEqual({ errorCode: 'E1', page: 1 })
})

test('요청 기록의 주소는 이벤트 번호로 읽지 않는다', () => {
    expect(['requests', '0', '-1', '1.5', '7'].map(parsePositiveInt)).toEqual([null, null, null, null, 7])
})
