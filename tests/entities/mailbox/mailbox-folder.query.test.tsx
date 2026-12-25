import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClient, useQuery } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { mailboxFoldersQueryOptions, useMailboxFolderMap } from '@entities/mailbox/mailbox-folder.query'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createMailboxFolder } from '@tests/support/mail/create-mailbox-data'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

notifyManager.setScheduler(queueMicrotask)

const FIRST_PATH = '/api/mail/folders?accountId=1'
const SECOND_PATH = '/api/mail/folders?accountId=2'

let queryClient: QueryClient

const render = <Result,>(hook: () => Result) => renderHook(hook, { wrapper: createQueryWrapper(queryClient) }).result

beforeEach(() => {
    queryClient = new QueryClient()
})

afterEach(() => {
    queryClient.clear()
    mock.restore()
})

describe('한 계정의 폴더', () => {
    test('계정의 폴더를 읽는다', async () => {
        const folders = [createMailboxFolder(), createMailboxFolder({ id: 2, name: 'Sent', type: 'sent' })]
        const calls = stubHub(() => createDataResponse(folders))
        const result = render(() => useQuery(mailboxFoldersQueryOptions(1)))

        await waitFor(() => expect(result.current.data).toEqual(folders))
        expect(calls[0]?.path).toBe(FIRST_PATH)
    })

    test('계정을 모르면 읽지 않는다', () => {
        const calls = stubHub(() => createDataResponse([]))
        const result = render(() => useQuery(mailboxFoldersQueryOptions(undefined)))

        expect(result.current.fetchStatus).toBe('idle')
        expect(calls).toHaveLength(0)
    })
})

test('여러 계정의 폴더를 계정별로 묶고, 실패한 계정만 다시 읽는다', async () => {
    const first = createMailboxFolder()
    const second = createMailboxFolder({ id: 2, accountId: 2 })
    let isSecondBroken = true
    const calls = stubHub(({ path }) => {
        if (path === FIRST_PATH) return createDataResponse([first])
        return isSecondBroken ? createErrorResponse(401, 'UNAUTHORIZED', 'Sign in') : createDataResponse([second])
    })
    const result = render(() => useMailboxFolderMap([1, 2]))

    await waitFor(() => expect(result.current).toMatchObject({ data: { 1: [first], 2: [] }, isError: true, isLoading: false }))

    isSecondBroken = false
    await act(async () => {
        await result.current.refetch()
    })
    await waitFor(() => expect(result.current).toMatchObject({ data: { 1: [first], 2: [second] }, isError: false }))
    expect(calls.map(({ path }) => path)).toEqual([FIRST_PATH, SECOND_PATH, SECOND_PATH])
})
