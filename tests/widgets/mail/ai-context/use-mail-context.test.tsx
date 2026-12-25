import { afterEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { MailboxMessage } from '@entities/mailbox/mailbox.schema'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createMailboxMessage, createMailboxMessageDetail, createMailboxPage } from '@tests/support/mail/create-mailbox-data'
import { createDataResponse, type HubCall, stubHub } from '@tests/support/stub-hub'
import { useMailContext } from '@widgets/mail/ai-context/use-mail-context'

const CONTEXT_LIMIT = 20
const DOMAIN_MAX_PAGES = 2
const DOMAIN_PAGE_LIMIT = 100
const DETAIL_PATH = /^\/api\/mail\/messages\/(\d+)(\?markRead=false)?$/

type MailHub = {
    readPage?: (page: number) => MailboxMessage[]
    totalPages?: number
    threadId?: string | null
    readThread?: () => Response | Promise<Response>
}

const stubMailHub = ({ readPage = () => [], totalPages = 1, threadId = null, readThread = () => createDataResponse([]) }: MailHub) =>
    stubHub(({ path }) => {
        const detailId = DETAIL_PATH.exec(path)?.[1]
        if (detailId) return createDataResponse(createMailboxMessageDetail({ id: Number(detailId), threadId }))
        if (path.startsWith('/api/mail/messages/thread?')) return readThread()
        const page = Number(new URLSearchParams(path.split('?')[1]).get('page'))
        return Response.json({ success: true, ...createMailboxPage(readPage(page), { page, totalPages }) })
    })

const createMessages = (count: number, address = 'alice@example.com', firstId = 1) =>
    Array.from({ length: count }, (_, index) => createMailboxMessage({ id: firstId + index, fromAddress: { name: '', address } }))

const readBodyIds = (calls: HubCall[]) => calls.flatMap(({ path }) => (path.endsWith('?markRead=false') ? Number(DETAIL_PATH.exec(path)?.[1]) : []))

const readOpenedPaths = (calls: HubCall[]) => calls.map(({ path }) => path).filter((path) => DETAIL_PATH.test(path) && !path.includes('?'))

const readListPaths = (calls: HubCall[]) => calls.map(({ path }) => path).filter((path) => path.startsWith('/api/mail/messages?'))

const renderMailContext = (changes: Partial<Parameters<typeof useMailContext>[0]> = {}) =>
    renderHook(() => useMailContext({ open: true, accountId: 1, folderId: 2, folderName: 'Inbox', messageId: undefined, ...changes }), {
        wrapper: createQueryWrapper(new QueryClient()),
    })

const waitForContext = async ({ result }: ReturnType<typeof renderMailContext>) =>
    waitFor(() => expect(result.current).toMatchObject({ hasContext: true, isCollecting: false }))

afterEach(() => {
    mock.restore()
})

describe('useMailContext', () => {
    test('메일을 고르지 않으면 폴더의 최근 20통을 읽음으로 바꾸지 않고 읽는다', async () => {
        const calls = stubMailHub({ readPage: () => createMessages(3, undefined, 11) })
        const hook = renderMailContext()

        await waitForContext(hook)
        expect(readListPaths(calls)).toEqual([`/api/mail/messages?accountId=1&folderId=2&limit=${CONTEXT_LIMIT}&page=1`])
        expect(readBodyIds(calls)).toEqual([11, 12, 13])
        expect(readOpenedPaths(calls)).toEqual([])
        expect(hook.result.current.state).toEqual({ kind: 'folder', folderName: 'Inbox', count: 3 })
    })

    test('같은 도메인 메일은 고른 메일을 포함해 20통까지만 본문을 읽는다', async () => {
        const calls = stubMailHub({ readPage: () => createMessages(50) })
        const hook = renderMailContext({ messageId: 7 })

        await waitForContext(hook)
        expect(readBodyIds(calls)).toHaveLength(CONTEXT_LIMIT)
        expect(readBodyIds(calls)).toContain(7)
        expect(readOpenedPaths(calls)).toEqual(['/api/mail/messages/7'])
        expect(hook.result.current.state).toEqual({ kind: 'domain', domain: 'example.com', count: CONTEXT_LIMIT })
    })

    test('다른 도메인 메일이 많은 폴더에서는 목록 두 쪽만 보고 끝낸다', async () => {
        const calls = stubMailHub({
            readPage: (page) => createMessages(DOMAIN_PAGE_LIMIT, 'bob@example.org', page * 1000),
            totalPages: 50,
        })
        const hook = renderMailContext({ messageId: 7 })

        await waitForContext(hook)
        expect(readListPaths(calls)).toHaveLength(DOMAIN_MAX_PAGES)
        expect(hook.result.current.state).toEqual({ kind: 'domain', domain: 'example.com', count: 1 })
    })

    test('같은 도메인 메일을 20통 모으면 다음 쪽을 읽지 않는다', async () => {
        const calls = stubMailHub({ readPage: (page) => createMessages(DOMAIN_PAGE_LIMIT, undefined, page * 1000), totalPages: 50 })
        const hook = renderMailContext({ messageId: 7 })

        await waitForContext(hook)
        expect(readListPaths(calls)).toHaveLength(1)
        expect(readBodyIds(calls)).toHaveLength(CONTEXT_LIMIT)
    })

    test('대화를 다 읽기 전에는 모으는 중이고, 대화이면 그 메일만 읽는다', async () => {
        const thread = Promise.withResolvers<Response>()
        const calls = stubMailHub({ threadId: 'thread-1', readThread: () => thread.promise })
        const hook = renderMailContext({ messageId: 7 })

        await waitFor(() => expect(hook.result.current.hasContext).toBe(true))
        expect(hook.result.current.isCollecting).toBe(true)

        thread.resolve(createDataResponse([7, 8, 9].map((id) => createMailboxMessage({ id }))))
        await waitForContext(hook)
        expect(hook.result.current.contextMessages.map(({ id }) => id)).toEqual([7, 8, 9])
        expect(hook.result.current.state).toEqual({ kind: 'thread', count: 3 })
        expect(readListPaths(calls)).toEqual([])
    })

    test('패널이 닫혀 있으면 아무것도 읽지 않는다', () => {
        const calls = stubMailHub({})

        renderMailContext({ open: false, messageId: 7 })
        renderMailContext({ open: false })
        expect(calls).toEqual([])
    })
})
