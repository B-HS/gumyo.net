import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { QueryClient, QueryObserver } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import { mailboxSyncStatusQueryOptions, useSyncMailbox, useSyncMailboxHistory } from '@entities/mailbox/mailbox-sync.query'
import { QUERY_KEY } from '@shared/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createMailboxSyncStatus } from '@tests/support/mail/create-mailbox-data'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

const createStatus = (status: 'running' | 'paused' | null) =>
    createMailboxSyncStatus({ historicalSync: status === null ? null : { status, syncedCount: 1 } })

const readPollInterval = async (status: 'running' | 'paused' | null) => {
    stubHub(() => createDataResponse(createStatus(status)))
    const queryClient = new QueryClient()
    const options = mailboxSyncStatusQueryOptions(1)
    await queryClient.fetchQuery(options)
    const query = new QueryObserver(queryClient, options).getCurrentQuery()
    return typeof options.refetchInterval === 'function' ? options.refetchInterval(query) : options.refetchInterval
}

afterEach(() => {
    mock.restore()
})

describe('동기화 상태', () => {
    test('지난 메일을 받는 동안에만 3초마다 다시 읽는다', async () => {
        expect(await readPollInterval('running')).toBe(3000)
        expect(await readPollInterval('paused')).toBe(false)
        expect(await readPollInterval(null)).toBe(false)
    })

    test('계정의 상태를 부른다', async () => {
        const calls = stubHub(() => createDataResponse(createStatus(null)))
        await new QueryClient().fetchQuery(mailboxSyncStatusQueryOptions(7))
        expect(calls[0]?.path).toBe('/api/mail/sync/status?accountId=7')
    })
})

describe('동기화 요청', () => {
    test('새 메일을 받고 목록, 폴더, 계정, 상태를 다시 읽게 한다', async () => {
        const calls = stubHub(() => createDataResponse({ added: 5, updated: 0, deleted: 1, durationMs: 2340, isSkipped: false }))
        const queryClient = new QueryClient()
        const invalidateQueries = spyOn(queryClient, 'invalidateQueries')
        const { result } = renderHook(() => useSyncMailbox(), { wrapper: createQueryWrapper(queryClient) })

        const synced = await act(() => result.current.mutateAsync({ accountId: 1 }))

        expect(synced).toEqual({ added: 5, updated: 0, deleted: 1, durationMs: 2340, isSkipped: false })
        expect(calls[0]).toMatchObject({ method: 'POST', path: '/api/mail/sync', body: { accountId: 1 } })
        expect(invalidateQueries.mock.calls.map(([filters]) => filters?.queryKey)).toEqual([
            QUERY_KEY.MAILBOX.MESSAGES.ALL,
            QUERY_KEY.MAILBOX.FOLDERS.ALL,
            QUERY_KEY.MAILBOX.ACCOUNTS,
            QUERY_KEY.MAILBOX.SYNC_STATUS(1),
        ])
    })

    test('지난 메일을 한 묶음 받는다', async () => {
        const batch = { synced: 100, totalEstimate: 31250, syncedSoFar: 100, cursor: 'abc', hasMore: true, folderId: 1, sessionId: 1 }
        const calls = stubHub(() => createDataResponse(batch))
        const { result } = renderHook(() => useSyncMailboxHistory(), { wrapper: createQueryWrapper(new QueryClient()) })

        expect(await act(() => result.current.mutateAsync({ accountId: 1, cursor: 'now' }))).toEqual(batch)
        expect(calls[0]).toMatchObject({ method: 'POST', path: '/api/mail/sync/historical', body: { accountId: 1, cursor: 'now' } })
    })
})
