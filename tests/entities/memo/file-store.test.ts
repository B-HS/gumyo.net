import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import type { FileApi } from '@entities/memo/file/file.api'
import type { MemoFileInfo } from '@entities/memo/file/file.schema'
import { createFileStore, type FileStore } from '@entities/memo/sync/file-store'
import type { MemoDatabase } from '@entities/memo/sync/memo-database'
import { createMemoryMemoDatabase } from '@entities/memo/sync/memory-memo-database'
import { ApiError } from '@shared/api/api-error'
import { createMemoFile } from '@tests/support/create-memo-file'

const URL_OF_HUB = 'https://files.example.test/report'
const LARGE_BYTES = 30_000_000
const DELAYS = { retry: [5], arrival: [5], close: 0 }

const createFile = (name = 'report.pdf', type = 'application/pdf') => new File(['content'], name, { type })
const createInfo = (changes: Partial<MemoFileInfo> = {}) => ({ ...createMemoFile({ id: 'report', kind: 'pdf', name: 'report.pdf' }), ...changes })

const stores: FileStore[] = []

const setUp = (changes: Partial<FileApi> = {}, database: MemoDatabase = createMemoryMemoDatabase()) => {
    const api = {
        read: mock(changes.read ?? (async () => ({ ...createInfo(), url: URL_OF_HUB }))),
        readContent: mock(changes.readContent ?? (async () => new Blob(['content']))),
        send: mock(changes.send ?? (async () => createInfo())),
    }
    const onSignedOut = mock()
    const onSent = mock()
    const store = createFileStore({
        api,
        withDatabase: (task) => task(database),
        runExclusively: (task) => task(),
        delays: DELAYS,
        onWaitingChange: () => undefined,
        onSent,
        onSignedOut,
    })
    stores.push(store)
    return { api, store, database, onSignedOut, onSent }
}

/** Shows a file and returns every status that it goes through. */
const watchFile = (store: FileStore, id: string) => {
    const statuses: string[] = []
    const stop = store.subscribe(id, () => {
        const { status } = store.getFile(id)
        if (statuses.at(-1) !== status) statuses.push(status)
    })
    return { statuses, stop }
}

const settle = () => Bun.sleep(30)

beforeEach(() => {
    spyOn(console, 'error').mockImplementation(() => undefined)
})

afterEach(() => {
    stores.splice(0).forEach((store) => store.stop())
    mock.restore()
})

describe('이 기기에서 넣은 파일', () => {
    test('바로 보이고 뒤에서 hub 로 간다', async () => {
        const { api, store, database, onSent } = setUp()
        const [added] = await store.add([createFile()])
        expect(added?.info).toMatchObject({ kind: 'pdf', name: 'report.pdf', sizeBytes: 7 })

        const id = added?.id ?? ''
        const { statuses } = watchFile(store, id)
        await settle()
        expect(store.getFile(id).url).toStartWith('blob:')
        expect(statuses.at(-1)).toBe('ready')
        expect(api.send.mock.calls[0]?.[0]).toMatchObject({ id, info: { name: 'report.pdf' } })
        expect(api.read).not.toHaveBeenCalled()
        expect(store.getWaitingCount()).toBe(0)
        expect(await database.readFile(id)).toMatchObject({ isWaiting: false })
        expect(onSent).toHaveBeenCalledTimes(1)
    })

    test('연결이 없으면 기다렸다가 간다', async () => {
        const answers = [() => Promise.reject(new ApiError('NETWORK')), async () => createInfo()]
        const { api, store } = setUp({ send: mock(() => (answers.shift() ?? answers[0]!)()) })
        const [added] = await store.add([createFile()])
        const { statuses } = watchFile(store, added?.id ?? '')
        await settle()

        expect(statuses).toContain('waiting')
        expect(store.getFile(added?.id ?? '').status).toBe('ready')
        expect(api.send).toHaveBeenCalledTimes(2)
    })

    test('hub 가 받지 않으면 까닭을 남기고, 다시 하면 보낸다', async () => {
        const hub = { isFull: true }
        const send = mock<FileApi['send']>(async () => {
            if (hub.isFull) throw new ApiError('DRIVE_QUOTA_EXCEEDED', undefined, { status: 413 })
            return createInfo()
        })
        const { store } = setUp({ send })
        const [added] = await store.add([createFile()])
        const id = added?.id ?? ''
        watchFile(store, id)
        await settle()
        expect(store.getFile(id)).toMatchObject({ status: 'refused', refusal: 'DRIVE_QUOTA_EXCEEDED' })
        expect(send).toHaveBeenCalledTimes(1)

        hub.isFull = false
        await store.retry(id)
        expect(store.getFile(id)).toMatchObject({ status: 'ready', refusal: null })
    })

    test('로그인이 끝났으면 알리고 그대로 둔다', async () => {
        const { store, onSignedOut } = setUp({ send: mock(() => Promise.reject(new ApiError('UNAUTHORIZED', undefined, { status: 401 }))) })
        await store.add([createFile()])
        await Bun.sleep(1)
        expect(onSignedOut).toHaveBeenCalled()
        expect(store.getWaitingCount()).toBe(1)
    })

    test('한 번에 셋까지만 보낸다', async () => {
        const running = { count: 0, most: 0 }
        const send = mock<FileApi['send']>(async () => {
            running.count += 1
            running.most = Math.max(running.most, running.count)
            await Bun.sleep(2)
            running.count -= 1
            return createInfo()
        })
        const { store } = setUp({ send })
        await store.add(Array.from({ length: 7 }, (_, index) => createFile(`${index}.txt`, 'text/plain')))
        await settle()
        expect(send).toHaveBeenCalledTimes(7)
        expect(running.most).toBe(3)
    })

    test('기기에 저장하지 못해도 보낸다', async () => {
        const database = { ...createMemoryMemoDatabase(), writeFile: () => Promise.reject(new Error('full')) }
        const { api, store } = setUp({}, database)
        await store.add([createFile()])
        await settle()
        expect(api.send).toHaveBeenCalledTimes(1)
        expect(store.getWaitingCount()).toBe(0)
    })

    test('1GB 보다 크면 넣지 않는다', async () => {
        const { store } = setUp()
        const file = createFile()
        Object.defineProperty(file, 'size', { value: 1024 ** 3 + 1 })
        expect(store.add([file])).rejects.toThrow()
    })
})

describe('다른 기기에서 넣은 파일', () => {
    test('볼 때 읽고, 다음에는 기기에 있는 것을 쓴다', async () => {
        const { api, store, database } = setUp()
        const { stop } = watchFile(store, 'report')
        await settle()
        expect(store.getFile('report')).toMatchObject({ status: 'ready', info: { name: 'report.pdf' } })
        stop()
        await settle()
        expect(store.getFile('report').status).toBe('loading')

        const next = setUp({}, database)
        watchFile(next.store, 'report')
        await settle()
        expect(next.store.getFile('report').url).toStartWith('blob:')
        expect(api.read).toHaveBeenCalledTimes(1)
        expect(next.api.read).not.toHaveBeenCalled()
    })

    test('큰 파일은 주소로 바로 보고 기기에 두지 않는다', async () => {
        const { api, store, database } = setUp({ read: mock(async () => ({ ...createInfo({ sizeBytes: LARGE_BYTES }), url: URL_OF_HUB })) })
        watchFile(store, 'report')
        await settle()
        expect(store.getFile('report').url).toBe(URL_OF_HUB)
        expect(api.readContent).not.toHaveBeenCalled()
        expect(await database.readFile('report')).toBeNull()
    })

    test('브라우저가 내용을 읽지 못하면 주소로 보여 준다', async () => {
        const { store } = setUp({ readContent: mock(() => Promise.reject(new TypeError('Failed to fetch'))) })
        watchFile(store, 'report')
        await settle()
        expect(store.getFile('report')).toMatchObject({ status: 'ready', url: URL_OF_HUB })
    })

    test('아직 올라오지 않았으면 조금 뒤에 다시 본다', async () => {
        const hub = { status: 'pending' }
        const { store } = setUp({
            read: mock(async () => ({ ...createInfo(), status: hub.status, url: hub.status === 'ready' ? URL_OF_HUB : null })),
        })
        const { statuses } = watchFile(store, 'report')
        await Bun.sleep(2)
        hub.status = 'ready'
        await settle()
        expect(statuses).toEqual(['arriving', 'ready'])
    })

    test.each([
        ['없는 파일', new ApiError('MEMO_FILE_NOT_FOUND', undefined, { status: 404 }), 'gone'],
        ['읽지 못한 파일', new ApiError('NETWORK'), 'failed'],
    ])('%s 의 상태를 말한다', async (_name, error, status) => {
        const { store } = setUp({ read: mock(() => Promise.reject(error)) })
        watchFile(store, 'report')
        await settle()
        expect(store.getFile('report').status).toBe(status as 'gone')
    })

    test('다시 연결되면 읽지 못한 것을 읽는다', async () => {
        const answers = [() => Promise.reject(new ApiError('NETWORK')), async () => ({ ...createInfo(), url: URL_OF_HUB })]
        const { store } = setUp({ read: mock(() => answers.shift()!()) })
        watchFile(store, 'report')
        await settle()
        await store.wake()
        await settle()
        expect(store.getFile('report').status).toBe('ready')
    })
})
