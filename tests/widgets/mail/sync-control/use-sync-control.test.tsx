import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { AUTOSYNC_STORAGE_KEY } from '@entities/mailbox/mailbox-autosync-setting'
import type { MailboxAccount } from '@entities/mailbox/mailbox.schema'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createMailboxAccount, createMailboxSyncStatus } from '@tests/support/mail/create-mailbox-data'
import { createMailWrapper } from '@tests/support/mail/mail-wrapper'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

type Answer = () => Response | Promise<Response>

const { showSuccess, showError } = setUpFakeToast()
const { useSyncControl } = await import('@widgets/mail/sync-control/use-sync-control')

const SYNC_PATH = '/api/mail/sync'
const HISTORY_PATH = '/api/mail/sync/historical'

let firstId = 5000
let answers: Answer[] = []
let answerHistory: Answer
let calls: ReturnType<typeof stubHub> = []

const answerSync =
    (added = 0): Answer =>
    () =>
        createDataResponse({ added, updated: 0, deleted: 0, durationMs: 1, isSkipped: false })
const answerFailure =
    (code: string): Answer =>
    () =>
        createErrorResponse(401, code, '실패')

const answerRefusal =
    (status: number): Answer =>
    () =>
        new Response(null, { status, headers: { 'Retry-After': '37' } })

const listBodies = (path: string) => calls.filter((call) => call.path === path).map(({ body }) => body)
const createAccounts = (...changes: Partial<MailboxAccount>[]) =>
    changes.map((change, index) => createMailboxAccount({ id: firstId + index, ...change }))
const renderControl = (accounts: MailboxAccount[], selectedAccountId = accounts[0]?.id) =>
    renderHook(() => useSyncControl({ accounts, selectedAccountId }), { wrapper: createMailWrapper() })

beforeEach(() => {
    window.localStorage.setItem(AUTOSYNC_STORAGE_KEY, 'off')
    firstId += 10
    answers = []
    answerHistory = () => createDataResponse({ synced: 0, totalEstimate: 0, syncedSoFar: 0, cursor: null, hasMore: false, folderId: 1, sessionId: 1 })
    calls = stubHub(({ path }) => {
        if (path === HISTORY_PATH) return answerHistory()
        if (path !== SYNC_PATH) return createDataResponse(createMailboxSyncStatus())
        const [answer = answerSync(), ...rest] = answers
        answers = rest
        return answer()
    })
})

afterEach(() => {
    cleanup()
    mock.restore()
    window.localStorage.removeItem(AUTOSYNC_STORAGE_KEY)
})

describe('전체 동기화', () => {
    test('꺼진 계정과 한 번도 동기화하지 않은 계정은 빼고, 새 메일 수를 더해 한 번 알린다', async () => {
        const accounts = createAccounts({}, { isActive: false }, { lastSyncAt: null }, {})
        answers = [answerSync(2), answerSync(3)]
        const { result } = renderControl(accounts)
        await act(() => result.current.syncAll())

        expect(listBodies(SYNC_PATH)).toEqual([{ accountId: firstId }, { accountId: firstId + 3 }])
        expect(showSuccess.mock.calls).toEqual([['5 new messages']])
        expect(showError).not.toHaveBeenCalled()
    })

    test('실패한 계정의 수를 알리되 세션이 끝난 실패는 세지 않는다', async () => {
        answers = [answerFailure('UNAUTHORIZED'), answerFailure('MAIL_CREDENTIALS_INVALID'), answerSync()]
        const { result } = renderControl(createAccounts({}, {}, {}))
        await act(() => result.current.syncAll())

        expect(showError.mock.calls).toEqual([['1 accounts failed to sync']])
        expect(showSuccess).not.toHaveBeenCalled()
        expect(result.current.syncingAccountIds.size).toBe(0)
    })

    test('잠시 막힌 계정이 있으면 이유와 기다릴 시간을 함께 알린다', async () => {
        answers = [answerFailure('MAIL_CREDENTIALS_INVALID'), answerRefusal(429)]
        const { result } = renderControl(createAccounts({}, {}))
        await act(() => result.current.syncAll())

        expect(showError.mock.calls).toEqual([['2 accounts failed to sync', { description: 'Too many requests. Please try again in 37 seconds' }]])
    })

    test('지난 메일을 받는 중인 계정은 뺀다', async () => {
        const { promise, resolve } = Promise.withResolvers<Response>()
        const finish = answerHistory
        answerHistory = () => promise
        const { result } = renderControl(createAccounts({}, {}))
        act(() => {
            void result.current.historicalSync.startAccount(firstId + 1)
        })
        expect([...result.current.syncingAccountIds]).toEqual([firstId + 1])

        await act(() => result.current.syncAll())
        expect(listBodies(SYNC_PATH)).toEqual([{ accountId: firstId }])

        await act(async () => resolve(await finish()))
        await waitFor(() => expect(result.current.syncingAccountIds.size).toBe(0))
    })
})

describe('계정 하나의 동기화', () => {
    test('진행 중인 계정으로 알리고, 끝날 때까지 다시 부르지 않는다', async () => {
        const { promise, resolve } = Promise.withResolvers<Response>()
        answers = [() => promise]
        const { result } = renderControl(createAccounts({}))
        act(() => {
            void result.current.syncAccount(firstId)
        })
        expect([...result.current.syncingAccountIds]).toEqual([firstId])

        await act(() => result.current.syncAccount(firstId))
        await act(() => result.current.syncAll())
        expect(listBodies(SYNC_PATH)).toHaveLength(1)

        await act(async () => resolve(await answerSync(1)()))
        await waitFor(() => expect(result.current.syncingAccountIds.size).toBe(0))
        expect(showSuccess.mock.calls).toEqual([['1 new message']])
    })

    test('실패하면 알린다', async () => {
        answers = [answerFailure('MAIL_CREDENTIALS_INVALID')]
        const { result } = renderControl(createAccounts({}))
        await act(() => result.current.syncAccount(firstId))

        expect(showError.mock.calls).toEqual([['Sync failed']])
    })

    test.each([
        [429, 'Too many requests. Please try again in 37 seconds'],
        [503, 'The service is not available right now. Please try again in 37 seconds'],
    ])('%p 로 막히면 이유와 기다릴 시간을 함께 알린다', async (status, description) => {
        answers = [answerRefusal(status)]
        const { result } = renderControl(createAccounts({}))
        await act(() => result.current.syncAccount(firstId))

        expect(showError.mock.calls).toEqual([['Sync failed', { description }]])
    })
})

describe('지난 메일 받기', () => {
    test('고른 계정이 한 번도 동기화하지 않았으면 스스로 한 번 시작한다', async () => {
        const { result } = renderControl(createAccounts({ lastSyncAt: null }))

        await waitFor(() => expect(result.current.historicalSync.state).toBe('completed'))
        expect(result.current.isSyncNeeded).toBe(true)
        expect(listBodies(HISTORY_PATH)).toEqual([{ accountId: firstId }])
    })

    test('이미 동기화한 계정이면 시작하지 않는다', async () => {
        const { result } = renderControl(createAccounts({}))
        await waitFor(() => expect(calls.length).toBeGreaterThan(0))

        expect(result.current.isSyncNeeded).toBe(false)
        expect(listBodies(HISTORY_PATH)).toEqual([])
    })
})
