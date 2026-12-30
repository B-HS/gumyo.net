import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { z } from 'zod'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'
import { useMailHistorySync } from '@widgets/gumyo/mail-sync/use-mail-history-sync'

const BATCH = { synced: 10, totalEstimate: 30, syncedSoFar: 10, sessionId: 1 }

const createBatch = (syncedSoFar: number, cursor: string | null, sessionId = 1) =>
    createDataResponse({ synced: 10, totalEstimate: 30, syncedSoFar, cursor, hasMore: cursor !== null, folderId: 8, sessionId })

const openHook = (respond: (count: number) => Response | Promise<Response>, interruptedFolderId?: number) => {
    const [onComplete, onFail] = [mock(), mock()]
    let count = 0
    const calls = stubHub(() => {
        count += 1
        return respond(count)
    })
    const hook = renderHook(() => useMailHistorySync({ accountId: 3, interruptedFolderId, onComplete, onFail }), {
        wrapper: createQueryWrapper(new QueryClient()),
    })
    return { ...hook, onComplete, onFail, getBodies: () => calls.map(({ body }) => body) }
}

afterEach(() => void mock.restore())

test('더 받을 것이 없을 때까지 앞에서 받은 위치로 이어서 부른다', async () => {
    const { result, onComplete, getBodies } = openHook((count) => createBatch(count * 10, count < 3 ? `c${count}` : null))

    await act(() => result.current.start())

    expect(getBodies()).toEqual([{ accountId: 3 }, { accountId: 3, folderId: 8, cursor: 'c1' }, { accountId: 3, folderId: 8, cursor: 'c2' }])
    expect(onComplete).toHaveBeenCalledTimes(1)
    expect(result.current.state).toBe('idle')
})

test('멈추면 받던 것까지만 받고, 다시 누르면 그 위치에서 이어 간다', async () => {
    const first = Promise.withResolvers<Response>()
    const { result, getBodies } = openHook((count) => (count === 1 ? first.promise : createBatch(20, null)))

    act(() => void result.current.start())
    await waitFor(() => expect(getBodies()).toHaveLength(1))
    act(() => result.current.stop())
    expect(result.current.state).toBe('stopping')
    await act(async () => first.resolve(createBatch(10, 'c1')))
    await waitFor(() => expect(result.current.state).toBe('stopped'))
    expect(getBodies()).toHaveLength(1)

    await act(() => result.current.start(8))
    expect(getBodies()[1]).toEqual({ accountId: 3, folderId: 8, cursor: 'c1' })
})

test('폴더 둘을 받다가 화면을 떠나도 돌아오면 둘 다 받던 위치에서 이어 간다', async () => {
    const queryClient = new QueryClient()
    const calls = stubHub(({ body }) => {
        const { folderId, cursor } = z.object({ folderId: z.number(), cursor: z.string().optional() }).parse(body)
        if (cursor) return createDataResponse({ ...BATCH, cursor: null, hasMore: false, folderId })
        return createDataResponse({ ...BATCH, cursor: `c${folderId}`, hasMore: true, folderId })
    })
    const open = () =>
        renderHook(() => useMailHistorySync({ accountId: 3, interruptedFolderId: undefined, onComplete: mock(), onFail: mock() }), {
            wrapper: createQueryWrapper(queryClient),
        })

    const first = open()
    for (const folderId of [8, 9]) {
        act(() => void first.result.current.start(folderId))
        act(() => first.result.current.stop())
        await waitFor(() => expect(first.result.current.state).toBe('stopped'))
    }
    first.unmount()

    const { result } = open()
    expect([8, 9].map(result.current.hasPosition)).toEqual([true, true])
    await act(() => result.current.start(8))
    expect(calls.at(-1)?.body).toEqual({ accountId: 3, folderId: 8, cursor: 'c8' })
    expect([8, 9].map(result.current.hasPosition)).toEqual([false, true])
})

test('화면을 떠나면 다음 요청을 보내지 않는다', async () => {
    const first = Promise.withResolvers<Response>()
    const { result, unmount, getBodies } = openHook(() => first.promise)

    act(() => void result.current.start())
    await waitFor(() => expect(getBodies()).toHaveLength(1))
    unmount()
    first.resolve(createBatch(10, 'c1'))
    await Bun.sleep(20)

    expect(getBodies()).toHaveLength(1)
})

test('실패하면 스스로 다시 시작하지 않고, 다시 누르면 받은 수를 이어서 센다', async () => {
    const fourth = Promise.withResolvers<Response>()
    const { result, onFail, getBodies } = openHook((count) => {
        if (count > 3) return fourth.promise
        if (count === 1) return createBatch(10, 'c1')
        return count === 2 ? createErrorResponse(502, 'MAIL_PROVIDER_ERROR', 'closed') : createBatch(10, 'c2', count)
    })

    await act(() => result.current.start())
    expect(result.current.state).toBe('failed')
    expect(onFail).toHaveBeenCalledTimes(1)
    await Bun.sleep(20)
    expect(getBodies()).toHaveLength(2)

    act(() => void result.current.start(8))
    await waitFor(() => expect(result.current.progress).toEqual({ synced: 20, total: 30 }))
    expect(getBodies()[2]).toEqual({ accountId: 3, folderId: 8, cursor: 'c1' })
})

test('다른 폴더는 처음부터 받고, 받다 멈춘 폴더로 돌아오면 그 위치에서 이어 간다', async () => {
    const { result, onComplete, getBodies } = openHook((count) =>
        count === 2
            ? createErrorResponse(502, 'MAIL_PROVIDER_ERROR', 'closed')
            : createDataResponse({
                  synced: 10,
                  totalEstimate: 30,
                  syncedSoFar: 10,
                  cursor: count === 1 ? 'c1' : null,
                  hasMore: count === 1,
                  folderId: count === 3 ? 9 : 8,
                  sessionId: count,
              }),
    )

    await act(() => result.current.start(8))
    expect(result.current.hasPosition(8)).toBe(true)
    await act(() => result.current.start(9))
    await act(() => result.current.start(8))

    expect(getBodies().slice(2)).toEqual([
        { accountId: 3, folderId: 9 },
        { accountId: 3, folderId: 8, cursor: 'c1' },
    ])
    expect(onComplete.mock.calls).toEqual([[9], [8]])
})

test('끊긴 채 남은 폴더는 화면을 열 때 스스로 한 번 이어 받고, 실패하면 다시 시작하지 않는다', async () => {
    const { result, onFail, getBodies, rerender } = openHook(
        (count) => (count === 1 ? createBatch(10, 'c1') : createErrorResponse(502, 'MAIL_PROVIDER_ERROR', 'closed')),
        8,
    )

    await waitFor(() => expect(result.current.state).toBe('failed'))
    expect(getBodies()).toEqual([
        { accountId: 3, folderId: 8 },
        { accountId: 3, folderId: 8, cursor: 'c1' },
    ])
    expect(onFail).toHaveBeenCalledTimes(1)

    rerender()
    await Bun.sleep(20)
    expect(getBodies()).toHaveLength(2)
})

test('같은 위치만 돌아오면 끝없이 부르지 않고 실패로 끝낸다', async () => {
    const { result, onFail, getBodies } = openHook(() => createBatch(10, 'c1'))

    await act(() => result.current.start(8))

    expect(getBodies()).toHaveLength(2)
    expect(onFail).toHaveBeenCalledTimes(1)
    expect(result.current.state).toBe('failed')
})
