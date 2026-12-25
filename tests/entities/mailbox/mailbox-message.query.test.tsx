import { afterEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient, useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import {
    mailboxMessageBodyQueryOptions,
    mailboxMessageQueryOptions,
    mailboxMessagesQueryOptions,
    mailboxSearchQueryOptions,
    mailboxSenderDomainQueryOptions,
    mailboxSendersQueryOptions,
    mailboxThreadQueryOptions,
} from '@entities/mailbox/mailbox-message.query'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createMailboxMessage, createMailboxMessageDetail, createMailboxPage } from '@tests/support/mail/create-mailbox-data'
import { createDataResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

const createWrapper = () => createQueryWrapper(new QueryClient())

const createPageResponse = (...page: Parameters<typeof createMailboxPage>) => Response.json({ success: true, ...createMailboxPage(...page) })

const readQuery = ({ path }: HubCall) => Object.fromEntries(new URLSearchParams(path.split('?')[1]))

const stubPages = (pages: number[][]) =>
    stubHub((call) => {
        const page = Number(readQuery(call).page)
        const ids = pages[page - 1] ?? []
        return createPageResponse(
            ids.map((id) => createMailboxMessage({ id })),
            { page, totalPages: pages.length },
        )
    })

const createSenderMessages = (address: string, count: number, firstId = 1) =>
    Array.from({ length: count }, (_, index) => createMailboxMessage({ id: firstId + index, fromAddress: { name: '', address } }))

afterEach(() => {
    mock.restore()
})

describe('메일 목록', () => {
    test('걸러 보는 값과 쪽을 보내고, 다음 쪽에 다시 온 메일은 한 번만 남긴다', async () => {
        const calls = stubPages([
            [1, 2],
            [2, 3],
        ])
        const { result } = renderHook(() => useInfiniteQuery(mailboxMessagesQueryOptions({ accountId: 1, folderId: 2, isRead: false, limit: 2 })), {
            wrapper: createWrapper(),
        })

        await waitFor(() => expect(result.current.data?.pages).toHaveLength(1))
        await act(() => result.current.fetchNextPage())
        await waitFor(() => expect(result.current.data?.pages).toHaveLength(2))

        expect(result.current.data?.pages.flatMap(({ data }) => data).map(({ id }) => id)).toEqual([1, 2, 3])
        expect(result.current.hasNextPage).toBe(false)
        expect(calls.map(readQuery)).toEqual(['1', '2'].map((page) => ({ accountId: '1', folderId: '2', isRead: 'false', limit: '2', page })))
    })

    test('계정과 폴더가 모두 없으면 읽지 않는다', () => {
        const calls = stubPages([[1]])
        const { result } = renderHook(() => useInfiniteQuery(mailboxMessagesQueryOptions({ limit: 20 })), { wrapper: createWrapper() })

        expect(result.current.fetchStatus).toBe('idle')
        expect(calls).toEqual([])
    })
})

describe('메일 검색', () => {
    test('검색어의 앞뒤 빈칸을 빼고 20통씩 읽으며 중복을 없앤다', async () => {
        const calls = stubPages([
            [5, 6],
            [6, 7],
        ])
        const { result } = renderHook(
            () => useInfiniteQuery(mailboxSearchQueryOptions({ q: ' invoice ', fromAddress: '', hasAttachment: true, excludeJunk: false })),
            { wrapper: createWrapper() },
        )

        await waitFor(() => expect(result.current.data?.pages).toHaveLength(1))
        await act(() => result.current.fetchNextPage())
        await waitFor(() => expect(result.current.data?.pages).toHaveLength(2))

        expect(result.current.data?.pages.flatMap(({ data }) => data).map(({ id }) => id)).toEqual([5, 6, 7])
        expect(calls[0]?.path).toStartWith('/api/mail/messages/search?')
        expect(calls.map(readQuery)).toEqual(
            ['1', '2'].map((page) => ({ q: 'invoice', hasAttachment: 'true', excludeJunk: 'false', limit: '20', page })),
        )
    })

    test('찾을 조건이 없으면 읽지 않고, 읽지 않은 메일만 고르는 것은 조건으로 본다', async () => {
        const calls = stubPages([[1]])
        const wrapper = createWrapper()

        renderHook(() => useInfiniteQuery(mailboxSearchQueryOptions({ q: '  ', accountId: 1, folderId: 2 })), { wrapper })
        expect(calls).toEqual([])

        renderHook(() => useInfiniteQuery(mailboxSearchQueryOptions({ isRead: false })), { wrapper })
        await waitFor(() => expect(calls.map(readQuery)).toEqual([{ isRead: 'false', limit: '20', page: '1' }]))
    })
})

describe('메일 한 통', () => {
    test('상세는 읽음으로 바꾸며 읽고, AI 가 읽는 본문은 읽음으로 바꾸지 않는다', async () => {
        const detail = createMailboxMessageDetail({ id: 3 })
        const calls = stubHub(() => createDataResponse(detail))
        const wrapper = createWrapper()

        const message = renderHook(() => useQuery(mailboxMessageQueryOptions(3)), { wrapper })
        const body = renderHook(() => useQuery(mailboxMessageBodyQueryOptions(3)), { wrapper })

        await waitFor(() => expect([message.result.current.data, body.result.current.data]).toEqual([detail, detail]))
        expect(calls.map(({ path }) => path)).toEqual(['/api/mail/messages/3', '/api/mail/messages/3?markRead=false'])
    })

    test('고른 메일이나 대화가 없으면 읽지 않는다', () => {
        const calls = stubHub(() => createDataResponse(null))
        const wrapper = createWrapper()

        renderHook(() => useQuery(mailboxMessageQueryOptions(undefined)), { wrapper })
        renderHook(() => useQuery(mailboxMessageBodyQueryOptions(undefined)), { wrapper })
        renderHook(() => useQuery(mailboxThreadQueryOptions(1, null)), { wrapper })
        renderHook(() => useQuery(mailboxThreadQueryOptions(undefined, 'thread-1')), { wrapper })
        expect(calls).toEqual([])
    })
})

test('대화와 보낸 사람을 읽는다', async () => {
    const thread = [createMailboxMessage()]
    const senders = [{ name: 'Alice', address: 'alice@example.com' }]
    const calls = stubHub(({ path }) => createDataResponse(path.includes('/thread') ? thread : senders))
    const wrapper = createWrapper()

    const threadHook = renderHook(() => useQuery(mailboxThreadQueryOptions(1, '<a&b@example.com>')), { wrapper })
    const sendersHook = renderHook(() => useQuery(mailboxSendersQueryOptions()), { wrapper })

    await waitFor(() => expect(threadHook.result.current.data).toEqual(thread))
    await waitFor(() => expect(sendersHook.result.current.data).toEqual(senders))
    expect(calls.map(readQuery)).toEqual([{ accountId: '1', threadId: '<a&b@example.com>' }, {}])
})

describe('같은 도메인의 메일', () => {
    const params = { accountId: 1, folderId: 2, domain: 'example.com', limit: 20 }

    test('100통씩 두 쪽까지만 보고 도메인이 똑같은 메일을 모은다', async () => {
        const calls = stubHub((call) => {
            const page = Number(readQuery(call).page)
            const messages = [
                ...createSenderMessages('a@Example.com', 2, page * 10),
                ...createSenderMessages('a@sub.example.com', 1, page * 10 + 2),
                ...createSenderMessages('a@notexample.com', 1, page * 10 + 3),
                createMailboxMessage({ id: page * 10 + 4, fromAddress: null }),
            ]
            return createPageResponse(messages, { page, totalPages: 5 })
        })
        const { result } = renderHook(() => useQuery(mailboxSenderDomainQueryOptions(params)), { wrapper: createWrapper() })

        await waitFor(() => expect(result.current.data?.map(({ id }) => id)).toEqual([10, 11, 20, 21]))
        expect(calls.map(readQuery)).toEqual(['1', '2'].map((page) => ({ accountId: '1', folderId: '2', limit: '100', page })))
    })

    test('첫 쪽에서 20통이 모이면 다음 쪽을 읽지 않는다', async () => {
        const calls = stubHub(() => createPageResponse(createSenderMessages('a@example.com', 20), { totalPages: 5 }))
        const { result } = renderHook(() => useQuery(mailboxSenderDomainQueryOptions(params)), { wrapper: createWrapper() })

        await waitFor(() => expect(result.current.data).toHaveLength(20))
        expect(calls).toHaveLength(1)
    })

    test('도메인을 모르거나 계정과 폴더가 없으면 읽지 않는다', () => {
        const calls = stubPages([[1]])
        const wrapper = createWrapper()

        renderHook(() => useQuery(mailboxSenderDomainQueryOptions({ ...params, domain: undefined })), { wrapper })
        renderHook(() => useQuery(mailboxSenderDomainQueryOptions({ domain: 'example.com', limit: 20 })), { wrapper })
        expect(calls).toEqual([])
    })
})
