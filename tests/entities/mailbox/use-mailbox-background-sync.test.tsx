import { afterEach, beforeEach, describe, expect, mock, setSystemTime, spyOn, test } from 'bun:test'
import { act, cleanup, renderHook } from '@testing-library/react'
import { AUTOSYNC_STORAGE_KEY, setAutosyncOption } from '@entities/mailbox/mailbox-autosync-setting'
import { useMailboxBackgroundSync } from '@entities/mailbox/use-mailbox-background-sync'

const MINUTE_MS = 60_000
const WORKER_URL = 'blob:mock'
const originalWorker = globalThis.Worker

class FakeWorker {
    static created: FakeWorker[] = []
    onmessage: (() => void) | null = null
    terminate = mock()

    constructor(readonly url: string) {
        FakeWorker.created.push(this)
    }
}

const createSyncAll = () => mock(async () => undefined)
const tick = () => act(() => FakeWorker.created.at(-1)?.onmessage?.())
const setVisibility = (visibility: DocumentVisibilityState) =>
    Object.defineProperty(document, 'visibilityState', { value: visibility, configurable: true })
const changeVisibility = (visibility: DocumentVisibilityState) => {
    setVisibility(visibility)
    act(() => {
        document.dispatchEvent(new Event('visibilitychange'))
    })
}

beforeEach(() => {
    FakeWorker.created = []
    Object.assign(globalThis, { Worker: FakeWorker })
    spyOn(URL, 'createObjectURL').mockReturnValue(WORKER_URL)
    spyOn(URL, 'revokeObjectURL').mockReturnValue(undefined)
    setVisibility('visible')
    window.localStorage.removeItem(AUTOSYNC_STORAGE_KEY)
})

afterEach(() => {
    cleanup()
    mock.restore()
    setSystemTime()
    Reflect.deleteProperty(document, 'visibilityState')
    window.localStorage.removeItem(AUTOSYNC_STORAGE_KEY)
    Object.assign(globalThis, { Worker: originalWorker })
})

describe('자동 동기화', () => {
    test('blob 주소의 Worker 가 알리면 동기화하고, 숨은 탭에서는 하지 않는다', () => {
        const syncAll = createSyncAll()
        renderHook(() => useMailboxBackgroundSync(syncAll))
        expect(FakeWorker.created.map(({ url }) => url)).toEqual([WORKER_URL])

        tick()
        expect(syncAll).toHaveBeenCalledTimes(1)

        setVisibility('hidden')
        tick()
        expect(syncAll).toHaveBeenCalledTimes(1)
    })

    test('함수가 바뀌어도 Worker 를 다시 만들지 않고 새 함수를 부른다', () => {
        const first = createSyncAll()
        const next = createSyncAll()
        const { rerender } = renderHook((syncAll) => useMailboxBackgroundSync(syncAll), { initialProps: first })

        rerender(next)
        tick()
        expect(FakeWorker.created).toHaveLength(1)
        expect(first).not.toHaveBeenCalled()
        expect(next).toHaveBeenCalledTimes(1)
    })

    test('마지막 동기화에서 1분이 지난 뒤 돌아왔을 때만 바로 동기화한다', () => {
        const startedAt = Date.now()
        setSystemTime(startedAt)
        const syncAll = createSyncAll()
        renderHook(() => useMailboxBackgroundSync(syncAll))

        changeVisibility('visible')
        expect(syncAll).not.toHaveBeenCalled()

        setSystemTime(startedAt + 2 * MINUTE_MS)
        changeVisibility('hidden')
        expect(syncAll).not.toHaveBeenCalled()

        changeVisibility('visible')
        changeVisibility('visible')
        expect(syncAll).toHaveBeenCalledTimes(1)
    })

    test('화면을 떠나면 Worker 를 끝내고 주소를 지운다', () => {
        const { unmount } = renderHook(() => useMailboxBackgroundSync(createSyncAll()))
        unmount()

        expect(FakeWorker.created[0]?.terminate).toHaveBeenCalledTimes(1)
        expect(URL.revokeObjectURL).toHaveBeenCalledWith(WORKER_URL)
    })

    test('끄면 Worker 를 만들지 않고, 간격을 바꾸면 다시 만든다', () => {
        window.localStorage.setItem(AUTOSYNC_STORAGE_KEY, 'off')
        renderHook(() => useMailboxBackgroundSync(createSyncAll()))
        expect(FakeWorker.created).toHaveLength(0)

        act(() => setAutosyncOption('2'))
        act(() => setAutosyncOption('5'))
        expect(FakeWorker.created).toHaveLength(2)
        expect(FakeWorker.created[0]?.terminate).toHaveBeenCalledTimes(1)
        expect(window.localStorage.getItem('mail-autosync-interval-min')).toBe('5')
    })
})
