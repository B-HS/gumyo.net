import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { notifyManager, QueryClient, useQuery } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

notifyManager.setScheduler(queueMicrotask)

const { showSuccess, showError } = setUpFakeToast()

const { getAdminMailSyncLogs, getMailSyncSessions, getOwnMailSyncLogs } = await import('@entities/gumyo/mail-sync/mail-sync.api')
const { getMailboxSyncStatus, getMailboxSyncStatuses, syncMailboxHistory } = await import('@entities/mailbox/mailbox-sync.api')
const { mailSyncStatusListQueryOptions, useSyncMail } = await import('@entities/gumyo/mail-sync/mail-sync.query')

const AT = '2026-12-25T00:30:00.000Z'
const LOG_KEY = CONSOLE_QUERY_KEY.MAIL_SYNC_LOGS.LIST({ scope: 'own' })
const status = {
    accountId: 7,
    lastSyncAt: AT,
    lastSyncStatus: 'success',
    historicalSync: null,
    latestLog: null,
    errorMessage: null,
    folderId: 1,
    lastBatchAt: AT,
    hasMore: true,
}
const log = {
    id: 1,
    accountId: 7,
    accountEmail: 'me@mail.test',
    folderId: null,
    folderName: null,
    syncType: 'incremental',
    status: 'running',
    messagesAdded: null,
    messagesUpdated: null,
    messagesDeleted: null,
    durationMs: null,
    errorMessage: null,
    startedAt: AT,
    completedAt: null,
    createdAt: AT,
}
const session = {
    id: 1,
    accountId: 7,
    accountEmail: 'me@mail.test',
    userId: 'u1',
    userEmail: 'user@example.test',
    folderId: 1,
    folderName: 'INBOX',
    syncType: 'historical',
    status: 'paused',
    isStalled: true,
    syncedCount: 100,
    totalEstimate: null,
    startedAt: AT,
    lastBatchAt: AT,
    completedAt: null,
}

const createPageResponse = (data: unknown[]) =>
    Response.json({ success: true, data, pagination: { page: 1, limit: 30, total: data.length, totalPages: 1 } })

const renderSync = () => {
    const queryClient = new QueryClient()
    queryClient.setQueryData(LOG_KEY, [])
    return { queryClient, result: renderHook(useSyncMail, { wrapper: createQueryWrapper(queryClient) }).result }
}

afterEach(() => mock.restore())

describe('동기화 상태와 기록', () => {
    test('계정을 정하면 하나를, 정하지 않으면 배열을 받는다', async () => {
        const calls = stubHub(({ path }) => createDataResponse(path.includes('?') ? status : [status]))

        expect(await getMailboxSyncStatus(7)).toMatchObject({ accountId: 7, hasMore: true })
        expect(await getMailboxSyncStatuses()).toHaveLength(1)
        expect(calls.map(({ path }) => path)).toEqual(['/api/mail/sync/status?accountId=7', '/api/mail/sync/status'])
    })

    test('관리자의 기간은 한국의 하루로 보내고, 도는 중인 기록의 빈 수를 받는다', async () => {
        const calls = stubHub(({ path }) =>
            createPageResponse([path.includes('sessions') ? session : { ...log, userId: 'u1', userEmail: 'user@example.test' }]),
        )

        expect((await getAdminMailSyncLogs({ from: '2026-12-24', to: '2026-12-25' })).data[0]).toMatchObject({ userId: 'u1', messagesAdded: null })
        expect((await getMailSyncSessions({ status: 'paused' })).data[0]).toMatchObject({ isStalled: true, totalEstimate: null })
        expect(calls.map(({ path }) => decodeURIComponent(path))).toEqual([
            '/api/mail/admin/sync-logs?from=2026-12-24T00:00:00+09:00&to=2026-12-25T23:59:59.999+09:00',
            '/api/mail/admin/sync-sessions?status=paused',
        ])
    })

    test('내 기록과 지난 메일은 본인 주소로 보낸다', async () => {
        const batch = { synced: 100, totalEstimate: 300, syncedSoFar: 200, cursor: 'next', hasMore: true, folderId: 1, sessionId: 1 }
        const calls = stubHub(({ method }) => (method === 'POST' ? createDataResponse(batch) : createPageResponse([log])))

        expect((await getOwnMailSyncLogs({ accountId: 7, status: 'error' })).pagination.total).toBe(1)
        expect(await syncMailboxHistory({ accountId: 7, folderId: 1, cursor: 'now' })).toEqual(batch)
        expect(calls.map(({ path, body }) => [path, body])).toEqual([
            ['/api/mail/sync/logs?accountId=7&status=error', undefined],
            ['/api/mail/sync/historical', { accountId: 7, folderId: 1, cursor: 'now' }],
        ])
    })

    test.each([
        ['running', true],
        ['success', false],
    ])('동기화 중일 때만 상태를 다시 읽는다: %s', async (lastSyncStatus, isPolled) => {
        stubHub(() => createDataResponse([{ ...status, lastSyncStatus }]))
        const schedule = spyOn(globalThis, 'setInterval')
        const { result, unmount } = renderHook(() => useQuery(mailSyncStatusListQueryOptions()), { wrapper: createQueryWrapper(new QueryClient()) })

        await waitFor(() => expect(result.current.isSuccess).toBe(true))
        expect(schedule.mock.calls.some(([, delay]) => delay === 5000)).toBe(isPolled)
        unmount()
    })
})

describe('지금 동기화', () => {
    test.each([
        [{ added: 1234, isSkipped: false }, '새 메일 1,234통을 받았습니다.'],
        [{ added: 0, isSkipped: false }, '새 메일이 없습니다.'],
        [{ added: 0, isSkipped: true }, '이미 동기화 중입니다.'],
    ])('결과를 알린다: %o', async (summary, message) => {
        const calls = stubHub(() => createDataResponse({ updated: 0, deleted: 0, durationMs: 10, ...summary }))
        const { result } = renderSync()

        await act(() => result.current.mutateAsync(7))
        expect(calls[0]).toMatchObject({ method: 'POST', path: '/api/mail/sync', body: { accountId: 7 } })
        expect(showSuccess.mock.calls).toEqual([[message]])
    })

    test('실패해도 기록이 남으므로 다시 읽게 하고, 429 의 남은 시간을 알린다', async () => {
        stubHub(() => {
            const response = createErrorResponse(429, 'RATE_LIMIT_EXCEEDED', 'slow down')
            response.headers.set('Retry-After', '30')
            return response
        })
        const { queryClient, result } = renderSync()

        await act(async () => result.current.mutate(7))
        await waitFor(() => expect(showError).toHaveBeenCalledWith('요청이 많습니다. 30초 뒤 다시 시도하세요.'))
        expect(queryClient.getQueryState(LOG_KEY)?.isInvalidated).toBe(true)
    })
})
