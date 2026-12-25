import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { type InfiniteData, notifyManager, QueryClient, type QueryKey, QueryObserver } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { MailboxFolder, MailboxMessage, MailboxMessageDetail } from '@entities/mailbox/mailbox.schema'
import { QUERY_KEY } from '@shared/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createMailboxFolder, createMailboxMessage, createMailboxMessageDetail, createMailboxPage } from '@tests/support/mail/create-mailbox-data'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const { useDeleteMessages, useMarkAllMessagesRead, useMarkMessagesRead, useMarkMessagesUnread, useMoveMessages, useStarMessages, useUnstarMessages } =
    await import('@entities/mailbox/mailbox-message.mutation')

notifyManager.setScheduler(queueMicrotask)

const { FOLDERS, MESSAGES } = QUERY_KEY.MAILBOX
const LIST_KEY = MESSAGES.LIST({ accountId: 1, folderId: 1 })
const SEARCH_KEY = MESSAGES.SEARCH({ q: 'a' })
const STARRED_KEY = MESSAGES.LIST({ accountId: 1, isStarred: true })
const THREAD_KEY = MESSAGES.THREAD(1, 'thread-1')
const FOLDER_KEY = FOLDERS.LIST(1)
const MANY_IDS = Array.from({ length: 250 }, (_, index) => index + 1)

let queryClient: QueryClient

const respondOk = () => createDataResponse({ updated: 1, remoteFailedIds: [] })
const respondError = () => createErrorResponse(500, 'INTERNAL_ERROR', '실패')

const createPages = (messages: MailboxMessage[]) => ({ pages: [createMailboxPage(messages)], pageParams: [1] })

const readList = (queryKey: QueryKey = LIST_KEY) =>
    queryClient.getQueryData<InfiniteData<{ data: MailboxMessage[] }>>(queryKey)?.pages.flatMap((page) => page.data) ?? []
const readIds = (queryKey?: QueryKey) => readList(queryKey).map(({ id }) => id)
const readThread = () => queryClient.getQueryData<MailboxMessage[]>(THREAD_KEY) ?? []
const readDetail = (messageId: number) => queryClient.getQueryData<MailboxMessageDetail>(MESSAGES.DETAIL(messageId))
const readUnreadCounts = () => queryClient.getQueryData<MailboxFolder[]>(FOLDER_KEY)?.map(({ unreadCount }) => unreadCount)

const mutate = async <Input,>(useHook: () => { mutate: (input: Input) => void; isSuccess: boolean; isError: boolean }, input: Input) => {
    const { result } = renderHook(() => useHook(), { wrapper: createQueryWrapper(queryClient) })
    await act(async () => result.current.mutate(input))
    return result
}

const observe = async (queryKey: QueryKey, data: unknown) => {
    const queryFn = mock(async () => data)
    new QueryObserver(queryClient, { queryKey, queryFn }).subscribe(() => undefined)
    await waitFor(() => expect(queryFn).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(queryClient.getQueryData(queryKey)).toBeDefined())
    return queryFn
}

beforeEach(() => {
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
    queryClient.setQueryData(
        LIST_KEY,
        createPages([createMailboxMessage({ id: 10 }), createMailboxMessage({ id: 11, isRead: true }), createMailboxMessage({ id: 12 })]),
    )
    queryClient.setQueryData(SEARCH_KEY, createPages([createMailboxMessage({ id: 10 }), createMailboxMessage({ id: 20, folderId: 2 })]))
    queryClient.setQueryData(THREAD_KEY, [createMailboxMessage({ id: 10 }), createMailboxMessage({ id: 11, isRead: true })])
    queryClient.setQueryData(MESSAGES.DETAIL(10), createMailboxMessageDetail({ id: 10 }))
    queryClient.setQueryData(FOLDER_KEY, [
        createMailboxFolder({ id: 1, unreadCount: 5 }),
        createMailboxFolder({ id: 2, unreadCount: 3 }),
        createMailboxFolder({ id: 3, accountId: 2, unreadCount: 7 }),
    ])
})

afterEach(() => {
    queryClient.clear()
    mock.restore()
})

describe('요청', () => {
    test.each([
        ['mark-read', useMarkMessagesRead],
        ['mark-unread', useMarkMessagesUnread],
        ['star', useStarMessages],
        ['unstar', useUnstarMessages],
        ['delete', useDeleteMessages],
    ])('%s 는 메일 번호를 100개씩 나눠 차례로 보낸다', async (action, useHook) => {
        const calls = stubHub(respondOk)

        const result = await mutate(useHook, MANY_IDS)
        await waitFor(() => expect(result.current.isSuccess).toBe(true))

        expect(calls.map(({ method, path }) => `${method} ${path}`)).toEqual(Array(3).fill(`POST /api/mail/messages/${action}`))
        expect(calls.map(({ body }) => body)).toEqual([
            { messageIds: MANY_IDS.slice(0, 100) },
            { messageIds: MANY_IDS.slice(100, 200) },
            { messageIds: MANY_IDS.slice(200) },
        ])
    })

    test('옮기기는 조각마다 대상 폴더를 함께 보낸다', async () => {
        const calls = stubHub(respondOk)

        const result = await mutate(useMoveMessages, { messageIds: MANY_IDS, targetFolderId: 7 })
        await waitFor(() => expect(result.current.isSuccess).toBe(true))

        expect(calls.map(({ path }) => path)).toEqual(Array(3).fill('/api/mail/messages/move'))
        expect(calls.map(({ body }) => body)).toEqual([
            { messageIds: MANY_IDS.slice(0, 100), targetFolderId: 7 },
            { messageIds: MANY_IDS.slice(100, 200), targetFolderId: 7 },
            { messageIds: MANY_IDS.slice(200), targetFolderId: 7 },
        ])
    })

    test('모두 읽음은 받은 범위를 그대로 보낸다', async () => {
        const calls = stubHub(respondOk)

        const result = await mutate(useMarkAllMessagesRead, { accountId: 1 })
        await waitFor(() => expect(result.current.isSuccess).toBe(true))

        expect(calls).toMatchObject([{ method: 'POST', path: '/api/mail/messages/mark-all-read', body: { accountId: 1 } }])
    })
})

describe('응답 전에 화면을 바꾼다', () => {
    beforeEach(() => {
        stubHub(() => new Promise<Response>(() => undefined))
    })

    test('읽음은 목록, 대화, 상세를 바꾸고 안읽음 수를 메일마다 한 번만 뺀다', async () => {
        await mutate(useMarkMessagesRead, [10, 11, 20])

        expect(readList().map(({ isRead }) => isRead)).toEqual([true, true, false])
        expect(readList(SEARCH_KEY).every(({ isRead }) => isRead)).toBe(true)
        expect(readThread().every(({ isRead }) => isRead)).toBe(true)
        expect(readDetail(10)?.isRead).toBe(true)
        expect(readUnreadCounts()).toEqual([4, 2, 7])
    })

    test('안읽음은 읽은 메일만큼 안읽음 수를 더한다', async () => {
        await mutate(useMarkMessagesUnread, [10, 11])

        expect(readList().some(({ isRead }) => isRead)).toBe(false)
        expect(readThread().some(({ isRead }) => isRead)).toBe(false)
        expect(readUnreadCounts()).toEqual([6, 3, 7])
    })

    test('상세에만 있는 메일의 안읽음 수도 맞춘다', async () => {
        queryClient.setQueryData(MESSAGES.DETAIL(30), createMailboxMessageDetail({ id: 30, folderId: 2 }))

        await mutate(useMarkMessagesRead, [30])

        expect(readUnreadCounts()).toEqual([5, 2, 7])
    })

    test('별표는 목록, 대화, 상세에 함께 단다', async () => {
        await mutate(useStarMessages, [10])

        expect(readList().map(({ isStarred }) => isStarred)).toEqual([true, false, false])
        expect(readThread().map(({ isStarred }) => isStarred)).toEqual([true, false])
        expect(readDetail(10)?.isStarred).toBe(true)
        expect(readUnreadCounts()).toEqual([5, 3, 7])
    })

    test('별표를 풀면 별표 목록에서만 줄을 뺀다', async () => {
        const starred = [createMailboxMessage({ id: 10, isStarred: true }), createMailboxMessage({ id: 11, isStarred: true })]
        queryClient.setQueryData(STARRED_KEY, createPages(starred))
        queryClient.setQueryData(LIST_KEY, createPages(starred))

        await mutate(useUnstarMessages, [10])

        expect(readIds(STARRED_KEY)).toEqual([11])
        expect(readList().map(({ id, isStarred }) => [id, isStarred])).toEqual([
            [10, false],
            [11, true],
        ])
    })

    test('모두 읽음은 고른 폴더나 계정만 바꾼다', async () => {
        await mutate(useMarkAllMessagesRead, { accountId: 1, folderId: 2 })
        expect(readUnreadCounts()).toEqual([5, 0, 7])
        expect(readList(SEARCH_KEY).map(({ isRead }) => isRead)).toEqual([false, true])

        await mutate(useMarkAllMessagesRead, { accountId: 1 })
        expect(readUnreadCounts()).toEqual([0, 0, 7])
        expect(readList().every(({ isRead }) => isRead)).toBe(true)
    })

    test('옮기면 목록에서 빼고 안읽음 수를 대상 폴더로 옮긴다', async () => {
        await mutate(useMoveMessages, { messageIds: [10, 11], targetFolderId: 2 })

        expect(readIds()).toEqual([12])
        expect(readIds(SEARCH_KEY)).toEqual([20])
        expect(readThread()).toHaveLength(2)
        expect(readUnreadCounts()).toEqual([4, 4, 7])
    })

    test('지우면 목록과 대화에서 빼고 안읽음 수를 뺀다', async () => {
        await mutate(useDeleteMessages, [10, 11])

        expect(readIds()).toEqual([12])
        expect(readIds(SEARCH_KEY)).toEqual([20])
        expect(readThread()).toEqual([])
        expect(readUnreadCounts()).toEqual([4, 3, 7])
    })
})

describe('실패', () => {
    const readAll = () => [readList(), readList(SEARCH_KEY), readThread(), readDetail(10), readUnreadCounts()]

    test.each([
        ['읽음', () => mutate(useMarkMessagesRead, [10])],
        ['안읽음', () => mutate(useMarkMessagesUnread, [11])],
        ['별표', () => mutate(useStarMessages, [10])],
        ['별표 풀기', () => mutate(useUnstarMessages, [10])],
        ['모두 읽음', () => mutate(useMarkAllMessagesRead, { accountId: 1 })],
        ['옮기기', () => mutate(useMoveMessages, { messageIds: [10, 11], targetFolderId: 2 })],
        ['삭제', () => mutate(useDeleteMessages, [10, 11])],
    ])('%s 가 실패하면 모두 되돌린다', async (_name, run) => {
        stubHub(respondError)
        const before = readAll()

        const result = await run()
        await waitFor(() => expect(result.current.isError).toBe(true))

        expect(readAll()).toEqual(before)
    })

    test('기다리는 동안 지운 조회는 실패해도 되살리지 않는다', async () => {
        const { promise, resolve } = Promise.withResolvers<Response>()
        stubHub(() => promise)

        const result = await mutate(useDeleteMessages, [10])
        queryClient.clear()
        await act(async () => resolve(respondError()))
        await waitFor(() => expect(result.current.isError).toBe(true))

        expect(queryClient.getQueryCache().getAll()).toEqual([])
    })

    test.each([
        ['삭제', () => mutate(useDeleteMessages, MANY_IDS)],
        ['옮기기', () => mutate(useMoveMessages, { messageIds: MANY_IDS, targetFolderId: 2 })],
        ['읽음', () => mutate(useMarkMessagesRead, MANY_IDS)],
    ])('%s 의 뒤 조각이 실패하면 남은 것을 보내지 않고 목록과 폴더를 다시 읽는다', async (_name, run) => {
        const responses = [respondOk(), respondError()]
        const calls = stubHub(() => responses.shift() ?? respondOk())
        const readServerList = await observe(MESSAGES.LIST({ folderId: 5 }), createPages([createMailboxMessage({ id: 200 })]))
        const readServerFolders = await observe(FOLDERS.LIST(5), [createMailboxFolder({ id: 5 })])

        const result = await run()
        await waitFor(() => expect(result.current.isError).toBe(true))

        expect(calls).toHaveLength(2)
        await waitFor(() => expect(readServerList).toHaveBeenCalledTimes(2))
        await waitFor(() => expect(readServerFolders).toHaveBeenCalledTimes(2))
        expect(queryClient.getQueryState(MESSAGES.DETAIL(10))?.isInvalidated).toBe(true)
    })
})

describe('다시 읽기', () => {
    test('진행 중인 대화와 상세 조회를 취소하지 않는다', async () => {
        stubHub(respondOk)
        const pending = Promise.withResolvers<MailboxMessage[]>()
        const threadKey = MESSAGES.THREAD(1, 'thread-2')
        const fetching = queryClient.fetchQuery({ queryKey: threadKey, queryFn: () => pending.promise })

        await mutate(useMarkMessagesRead, [10])

        expect(queryClient.getQueryState(threadKey)?.fetchStatus).toBe('fetching')
        pending.resolve([createMailboxMessage()])
        expect(await fetching).toHaveLength(1)
    })

    test.each([
        ['성공', respondOk],
        ['실패', respondError],
    ])('취소한 목록과 폴더 조회는 %s 뒤에 다시 읽는다', async (_name, respond) => {
        stubHub(respond)
        const listKey = MESSAGES.LIST({ folderId: 5 })
        const folderKey = FOLDERS.LIST(5)
        const createSlowFirst = <Data,>(data: Data) => {
            const queryFn = mock(async () => data)
            queryFn.mockImplementationOnce(() => new Promise<Data>(() => undefined))
            return queryFn
        }
        const readServerList = createSlowFirst(createPages([createMailboxMessage({ id: 200 })]))
        const readServerFolders = createSlowFirst([createMailboxFolder({ id: 5 })])
        new QueryObserver(queryClient, { queryKey: listKey, queryFn: readServerList }).subscribe(() => undefined)
        new QueryObserver(queryClient, { queryKey: folderKey, queryFn: readServerFolders }).subscribe(() => undefined)

        await mutate(useMoveMessages, { messageIds: [10], targetFolderId: 2 })

        await waitFor(() => expect(readIds(listKey)).toEqual([200]))
        await waitFor(() => expect(queryClient.getQueryData(folderKey)).toHaveLength(1))
    })

    test('읽음은 안읽음만 보는 목록과 검색만 다시 읽는다', async () => {
        stubHub(respondOk)
        const pages = createPages([createMailboxMessage({ id: 10 })])
        const readUnreadList = await observe(MESSAGES.LIST({ folderId: 5, isRead: false }), pages)
        const readUnreadSearch = await observe(MESSAGES.SEARCH({ q: 'b', isRead: false }), pages)
        const readFolderList = await observe(MESSAGES.LIST({ folderId: 5 }), pages)
        const readOpened = await observe(MESSAGES.DETAIL(40), createMailboxMessageDetail({ id: 40 }))

        const result = await mutate(useMarkMessagesRead, [10])
        await waitFor(() => expect(result.current.isSuccess).toBe(true))

        await waitFor(() => expect(readUnreadList).toHaveBeenCalledTimes(2))
        await waitFor(() => expect(readUnreadSearch).toHaveBeenCalledTimes(2))
        expect(readFolderList).toHaveBeenCalledTimes(1)
        expect(readOpened).toHaveBeenCalledTimes(1)
    })

    test('삭제는 상세를 지우고 목록과 검색을 다시 읽지만 열린 다른 메일은 다시 읽지 않는다', async () => {
        stubHub(respondOk)
        const pages = createPages([createMailboxMessage({ id: 10 })])
        const readServerList = await observe(MESSAGES.LIST({ folderId: 5 }), pages)
        const readServerSearch = await observe(MESSAGES.SEARCH({ q: 'b' }), pages)
        const readOpened = await observe(MESSAGES.DETAIL(40), createMailboxMessageDetail({ id: 40 }))

        const result = await mutate(useDeleteMessages, [10])
        await waitFor(() => expect(result.current.isSuccess).toBe(true))

        expect(readDetail(10)).toBeUndefined()
        await waitFor(() => expect(readServerList).toHaveBeenCalledTimes(2))
        await waitFor(() => expect(readServerSearch).toHaveBeenCalledTimes(2))
        expect(readOpened).toHaveBeenCalledTimes(1)
    })
})
