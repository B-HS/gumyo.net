import { afterEach, expect, mock, test } from 'bun:test'
import { dashboardQueryOptions } from '@entities/gumyo/dashboard/dashboard.query'
import { createTestQueryClient } from '@tests/support/create-query-wrapper'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

const read = () => createTestQueryClient().fetchQuery(dashboardQueryOptions())

afterEach(() => void mock.restore())

test('볼 수 없는 항목이 빠진 응답을 0 으로 바꾸지 않고 읽는다', async () => {
    const editorDashboard = { counts: { posts: 3 }, todo: [{ kind: 'scheduledPosts', count: 1 }] }
    const calls = stubHub(() => createDataResponse(editorDashboard))

    expect(await read()).toEqual(editorDashboard)
    expect(calls.map(({ path }) => path)).toEqual(['/api/admin/dashboard'])
})

test('모양이 다른 응답은 오류다', async () => {
    stubHub(() => createDataResponse({ counts: { posts: '3' }, todo: [] }))
    expect(read()).rejects.toThrow()
})
