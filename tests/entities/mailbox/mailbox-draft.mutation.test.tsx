import { afterEach, describe, expect, mock, test } from 'bun:test'
import { MutationCache, notifyManager, QueryClient, QueryObserver } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import { useCreateMailboxDraft, useDeleteMailboxDraft, useUpdateMailboxDraft } from '@entities/mailbox/mailbox-draft.query'
import { QUERY_KEY } from '@shared/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createMailboxAttachment, createMailboxDraft, createMailboxMessageDetail } from '@tests/support/mail/create-mailbox-data'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

notifyManager.setScheduler(queueMicrotask)

const LIST_KEY = QUERY_KEY.MAILBOX.MESSAGES.LIST({ accountId: 1, folderId: 2 })
const FOLDERS_KEY = QUERY_KEY.MAILBOX.FOLDERS.LIST(1)
const DETAIL_KEY = QUERY_KEY.MAILBOX.MESSAGES.DETAIL(5)

const setUpQueries = () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
    const queries = [LIST_KEY, FOLDERS_KEY].map((queryKey) => {
        const readData = mock(async () => 'fresh')
        queryClient.setQueryData(queryKey, 'cached')
        new QueryObserver(queryClient, { queryKey, queryFn: readData }).subscribe(() => undefined)
        return { queryKey, readData }
    })

    return {
        queryClient,
        wrapper: createQueryWrapper(queryClient),
        countReads: () => queries.map(({ readData }) => readData.mock.calls.length),
        areStale: () => queries.map(({ queryKey }) => queryClient.getQueryState(queryKey)?.isInvalidated),
    }
}

afterEach(() => {
    mock.restore()
})

describe('임시보관 만들기와 지우기', () => {
    test('새 임시보관을 저장하고 목록과 폴더를 다시 읽는다', async () => {
        const draft = createMailboxDraft({ id: 5 })
        const calls = stubHub(() => createDataResponse(draft))
        const { wrapper, countReads } = setUpQueries()
        const { result } = renderHook(() => useCreateMailboxDraft(), { wrapper })

        expect(await act(() => result.current.mutateAsync({ accountId: 1, subject: 'Hi' }))).toEqual(draft)
        expect(calls[0]).toMatchObject({ method: 'POST', path: '/api/mail/drafts', body: { accountId: 1, subject: 'Hi' } })
        expect(countReads()).toEqual([1, 1])
    })

    test('고른 임시보관만 지우고 목록과 폴더를 다시 읽는다', async () => {
        const calls = stubHub(() => createDataResponse({ deleted: true }))
        const { wrapper, countReads } = setUpQueries()
        const { result } = renderHook(() => useDeleteMailboxDraft(), { wrapper })

        await act(() => result.current.mutateAsync(5))
        expect(calls.map(({ method, path }) => [method, path])).toEqual([['DELETE', '/api/mail/drafts/5']])
        expect(countReads()).toEqual([1, 1])
    })
})

describe('임시보관 고치기', () => {
    test('저장한 뒤 목록과 폴더를 낡은 것으로만 표시하고 다시 읽지 않는다', async () => {
        const calls = stubHub(() => createDataResponse(createMailboxDraft({ id: 5 })))
        const { queryClient, wrapper, countReads, areStale } = setUpQueries()
        const { result } = renderHook(() => useUpdateMailboxDraft(), { wrapper })

        await act(() => result.current.mutateAsync({ id: 5, params: { subject: 'Edited' } }))
        expect(calls[0]).toMatchObject({ method: 'PUT', path: '/api/mail/drafts/5', body: { subject: 'Edited' } })
        expect(areStale()).toEqual([true, true])
        expect(countReads()).toEqual([0, 0])
        expect(queryClient.getQueryData(DETAIL_KEY)).toBeUndefined()
    })

    test('저장한 내용을 읽어 둔 상세에 넣고 첨부는 그대로 둔다', async () => {
        const saved = {
            accountId: 2,
            folderId: 30,
            subject: 'Edited',
            snippet: 'new body',
            fromAddress: { name: '', address: 'second@example.com' },
            toAddresses: [{ name: '', address: 'to@example.com' }],
            ccAddresses: [{ name: '', address: 'cc@example.com' }],
            bccAddresses: [{ name: '', address: 'bcc@example.com' }],
            bodyHtml: '<p>new body</p>',
            bodyText: 'new body',
        }
        const cached = createMailboxMessageDetail({ id: 5, isDraft: true, attachments: [createMailboxAttachment()] })
        stubHub(() => createDataResponse(createMailboxDraft({ id: 5, ...saved })))
        const { queryClient, wrapper } = setUpQueries()
        queryClient.setQueryData(DETAIL_KEY, cached)
        const { result } = renderHook(() => useUpdateMailboxDraft(), { wrapper })

        await act(() => result.current.mutateAsync({ id: 5, params: { subject: 'Edited', bodyHtml: '<p>new body</p>' } }))
        expect(queryClient.getQueryData<typeof cached>(DETAIL_KEY)).toEqual({ ...cached, ...saved })
    })
})

test('실패는 던지고 읽어 둔 상세를 바꾸지 않으며, 공통 오류 알림을 띄우지 않는다고 표시한다', async () => {
    stubHub(() => createErrorResponse(500, 'INTERNAL_ERROR', 'fail'))
    const metas: unknown[] = []
    const queryClient = new QueryClient({
        mutationCache: new MutationCache({ onError: (_error, _input, _snapshot, mutation) => void metas.push(mutation.meta) }),
    })
    const cached = createMailboxMessageDetail({ id: 5, isDraft: true })
    queryClient.setQueryData(DETAIL_KEY, cached)
    const { result } = renderHook(() => ({ create: useCreateMailboxDraft(), update: useUpdateMailboxDraft(), remove: useDeleteMailboxDraft() }), {
        wrapper: createQueryWrapper(queryClient),
    })

    await act(async () => {
        await expect(result.current.create.mutateAsync({ accountId: 1 })).rejects.toMatchObject({ code: 'INTERNAL_ERROR' })
        await expect(result.current.update.mutateAsync({ id: 5, params: { subject: 'Edited' } })).rejects.toMatchObject({ code: 'INTERNAL_ERROR' })
        await expect(result.current.remove.mutateAsync(5)).rejects.toMatchObject({ code: 'INTERNAL_ERROR' })
    })
    expect(metas).toEqual(Array.from({ length: 3 }, () => ({ suppressErrorToast: true })))
    expect(queryClient.getQueryData<typeof cached>(DETAIL_KEY)).toEqual(cached)
})
