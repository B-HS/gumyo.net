import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { requestLogListQueryOptions } from '@entities/gumyo/request-log/request-log.query'
import { createRequestLogColumns } from '@features/gumyo/request-table/request-columns'
import { stubHub } from '@tests/support/stub-hub'

const REQUEST_LOG = {
    id: 1,
    method: 'GET',
    path: '/api/blog/posts',
    statusCode: 500,
    userId: 'u1',
    userEmail: null,
    ip: null,
    userAgent: null,
    durationMs: 0,
    errorCode: null,
    createdAt: '2026-12-25T00:30:00.000Z',
}

afterEach(() => {
    mock.restore()
})

test('조건을 그대로 보내고 날짜만 한국의 하루로 바꾼다', async () => {
    const calls = stubHub(() => Response.json({ success: true, data: [REQUEST_LOG], pagination: { page: 2, limit: 30, total: 31, totalPages: 2 } }))
    const query = { path: '/api', status: 500, failedOnly: true, userId: 'u1', from: '2026-12-25', to: '2026-12-25', page: 2 }
    const { data } = await new QueryClient().fetchQuery(requestLogListQueryOptions(query))

    expect(data).toEqual([REQUEST_LOG])
    const { pathname, searchParams } = new URL(calls[0].path, 'http://hub.test')
    expect(pathname).toBe('/api/admin/requests')
    expect(Object.fromEntries(searchParams)).toEqual({
        path: '/api',
        status: '500',
        failedOnly: 'true',
        userId: 'u1',
        from: '2026-12-25T00:00:00+09:00',
        to: '2026-12-25T23:59:59.999+09:00',
        page: '2',
        limit: '30',
    })
})

test('사용자를 볼 수 없는 사람에게는 사용자 열이 없고 0ms 와 빈 값은 다르게 보인다', () => {
    expect(createRequestLogColumns(true).map(({ key }) => key)).toContain('user')
    const columns = createRequestLogColumns(false)
    expect(columns.map(({ key }) => key)).not.toContain('user')

    const duration = columns.find(({ key }) => key === 'durationMs')
    expect(duration?.render(REQUEST_LOG)).toBe('0ms')
    expect(duration?.render({ ...REQUEST_LOG, durationMs: null })).toBeNull()
})
