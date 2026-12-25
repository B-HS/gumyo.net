import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient, useQuery } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { mailboxDraftQueryOptions } from '@entities/mailbox/mailbox-draft.query'
import { QUERY_KEY } from '@shared/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createMailboxMessageDetail } from '@tests/support/mail/create-mailbox-data'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

const APP_STALE_TIME_MS = 60_000

const createQueryClient = () => new QueryClient({ defaultOptions: { queries: { staleTime: APP_STALE_TIME_MS } } })

afterEach(() => {
    mock.restore()
})

test('읽어 둔 임시보관 메일도 다시 읽고, 새로 읽기 전에는 예전 값임을 알린다', async () => {
    const queryClient = createQueryClient()
    queryClient.setQueryData(QUERY_KEY.MAILBOX.MESSAGES.DETAIL(55), createMailboxMessageDetail({ id: 55, bodyHtml: '<p>old</p>' }))
    const calls = stubHub(() => createDataResponse(createMailboxMessageDetail({ id: 55, bodyHtml: '<p>latest</p>' })))

    const { result } = renderHook(() => useQuery(mailboxDraftQueryOptions(55)), { wrapper: createQueryWrapper(queryClient) })

    expect(result.current.data?.bodyHtml).toBe('<p>old</p>')
    expect(result.current.isFetchedAfterMount).toBe(false)
    await waitFor(() => expect(result.current.isFetchedAfterMount).toBe(true))
    expect(result.current.data?.bodyHtml).toBe('<p>latest</p>')
    expect(calls.map(({ path }) => path)).toEqual(['/api/mail/messages/55'])
})

test('임시보관 메일이 정해지지 않았으면 읽지 않는다', () => {
    const calls = stubHub(() => createDataResponse(null))

    renderHook(() => useQuery(mailboxDraftQueryOptions(undefined)), { wrapper: createQueryWrapper(createQueryClient()) })
    expect(calls).toEqual([])
})
