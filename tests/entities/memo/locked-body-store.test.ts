import { afterEach, describe, expect, mock, test } from 'bun:test'
import * as Y from 'yjs'
import type { BodyApi } from '@entities/memo/body/body.api'
import { BODY_FIELD, BODY_SCHEMA_VERSION, mergeBody } from '@entities/memo/body/body-document'
import { listBodyFileIds } from '@entities/memo/body/body-files'
import type { MemoFileInfo } from '@entities/memo/file/file.schema'
import { createFileStore } from '@entities/memo/sync/file-store'
import { createLockedBodyStore } from '@entities/memo/sync/locked-body-store'
import type { MemoDatabase } from '@entities/memo/sync/memo-database'
import { createMemoryMemoDatabase } from '@entities/memo/sync/memory-memo-database'
import { createVault } from '@entities/memo/vault/create-vault'
import { sealContent, unsealContent } from '@entities/memo/vault/sealed-content'
import { createTaskQueue } from '@shared/lib/create-task-queue'
import { ApiError } from '@shared/api/api-error'
import { createMemoFile } from '@tests/support/create-memo-file'
import { createFakeVaultApi } from '@tests/support/fake-vault-api'

const PASSWORD = '긴 비밀번호 하나'
const PAGE = 'plan'
const SEND_MS = 5
const PHOTO = { ...createMemoFile({ id: 'photo', kind: 'image', name: '여권.png' }), mimeType: 'image/png' }

type HubFile = { blob: Blob; info: MemoFileInfo }

const addParagraph = (document: Y.Doc, text: string, attributes: Record<string, string> = {}) => {
    const paragraph = new Y.XmlElement(attributes.fileId === undefined ? 'paragraph' : 'image')
    Object.entries(attributes).forEach(([name, value]) => paragraph.setAttribute(name, value))
    if (text !== '') paragraph.insert(0, [new Y.XmlText(text)])
    const fragment = document.getXmlFragment(BODY_FIELD)
    fragment.insert(fragment.length, [paragraph])
}

const createBody = (write: (document: Y.Doc) => void) => {
    const document = new Y.Doc()
    write(document)
    return Y.encodeStateAsUpdate(document)
}

const readUpdate = (update: Uint8Array) => {
    const document = new Y.Doc()
    Y.applyUpdate(document, update)
    return document
}

const readText = (document: Y.Doc | null) => document?.getXmlFragment(BODY_FIELD).toString() ?? ''

const stops: (() => void)[] = []

/** A hub with one memo, and as many devices as a test needs. */
const setUpHub = (update: Uint8Array) => {
    const fake = createFakeVaultApi()
    const body = { update, revision: 3 }
    const files = new Map<string, HubFile>([['photo', { blob: new Blob(['picture'], { type: 'image/png' }), info: PHOTO }]])
    const bodyApi: Pick<BodyApi, 'read'> = {
        read: async () => ({
            revision: body.revision,
            schemaVersion: BODY_SCHEMA_VERSION,
            update: Uint8Array.from(body.update),
            stateVector: new Uint8Array([0]),
        }),
    }
    const getFile = (id: string) => {
        const file = files.get(id)
        if (file === undefined) throw new ApiError('NOT_FOUND')
        return file
    }
    const fileApi = {
        read: async (id: string) => ({ ...createMemoFile({ id }), ...getFile(id).info, url: id }),
        readContent: async (url: string) => getFile(url).blob,
        send: async ({ id, blob, info }: { id: string; blob: Blob; info: MemoFileInfo }) => {
            files.set(id, { blob, info })
            return { ...createMemoFile({ id }), ...info }
        },
    }

    const createDevice = (database: MemoDatabase = createMemoryMemoDatabase()) => {
        const withDatabase = <Result>(task: (opened: MemoDatabase) => Promise<Result>) => task(database)
        const vault = createVault({
            api: fake.api,
            readStored: () => database.readVault(),
            writeStored: (keys) => database.writeVault(keys),
            onChange: () => undefined,
        })
        const fileStore = createFileStore({
            api: fileApi,
            withDatabase,
            runExclusively: (task) => task(),
            delays: { retry: [5], arrival: [5], close: 0 },
            onWaitingChange: () => undefined,
            onSent: () => undefined,
            onSignedOut: () => undefined,
        })
        const connection = { isCut: false }
        /** Like in the app, where a sync waits for the one before it. */
        const runInTurn = createTaskQueue(1)
        const store = createLockedBodyStore({
            api: fake.api,
            bodyApi,
            fileApi,
            vault,
            files: fileStore,
            withDatabase,
            sendDelay: SEND_MS,
            getPage: () => {
                const text = fake.texts.get(PAGE)
                return text === undefined ? null : { revision: text.revision, encryption: text.encryption }
            },
            sync: async () => {
                if (connection.isCut) return
                await runInTurn(() => store.sendAll())
            },
            tellTabs: mock(),
            onDraftsChange: () => undefined,
            onSent: () => undefined,
        })
        stops.push(
            () => store.stop(),
            () => fileStore.stop(),
        )
        const show = async () => {
            const stop = store.subscribe(PAGE, () => undefined)
            await waitFor(() => store.getBody(PAGE).status !== 'loading')
            return stop
        }
        const close = async () => {
            await store.flush()
            vault.close()
            store.handleClose()
            fileStore.dropSecrets()
        }
        const openVault = async () => {
            await vault.load()
            await vault.open(PASSWORD)
            store.handleOpen()
        }
        return { store, vault, files: fileStore, database, connection, show, close, openVault }
    }

    return { ...fake, body, files, createDevice }
}

const waitFor = async (isDone: () => boolean) => {
    for (let round = 0; round < 400 && !isDone(); round += 1) await Bun.sleep(5)
    expect(isDone()).toBe(true)
}

const setUpLocked = async (update = createBody((document) => addParagraph(document, '첫 줄'))) => {
    const hub = setUpHub(update)
    const device = hub.createDevice()
    await (await device.vault.create(PASSWORD, '')).commit()
    await device.store.lock(PAGE, () => undefined)
    return { hub, device }
}

const readHub = async ({ texts }: ReturnType<typeof setUpHub>, { vault }: ReturnType<ReturnType<typeof setUpHub>['createDevice']>) => {
    const text = texts.get(PAGE)!
    return unsealContent(await vault.openPageKey(text.encryption, PAGE), PAGE, text.content)
}

const listStored = async (database: MemoDatabase) => {
    const { body, edits } = await database.readBody(PAGE)
    return [...(body === null ? [] : [body.state]), ...edits.map(({ update }) => update)].map((bytes) => Buffer.from(bytes))
}

afterEach(() => {
    stops.splice(0).forEach((stop) => stop())
})

describe('잠그기', () => {
    test('hub 와 기기에는 암호문만 남는다', async () => {
        const { hub, device } = await setUpLocked()
        const text = hub.texts.get(PAGE)!
        expect(text.revision).toBe(4)
        expect(Buffer.from(text.content).includes('첫 줄')).toBe(false)
        expect((await listStored(device.database)).some((bytes) => bytes.includes('첫 줄'))).toBe(false)
        expect(readText(readUpdate((await readHub(hub, device)).update))).toContain('첫 줄')
    })

    test('첨부를 암호화해 새로 올리고, 본문이 새것을 가리키고, 이름은 본문 안에만 둔다', async () => {
        const { hub, device } = await setUpLocked(createBody((document) => addParagraph(document, '', { fileId: 'photo' })))
        const { fileIds } = hub.texts.get(PAGE)!
        const [newId = ''] = fileIds
        expect(fileIds).toHaveLength(1)
        expect(newId).not.toBe('photo')
        const sent = hub.files.get(newId)!
        expect(sent.info).toMatchObject({ name: 'locked', mimeType: 'application/octet-stream', kind: 'file' })
        expect(await sent.blob.text()).not.toContain('picture')

        const content = await readHub(hub, device)
        expect(listBodyFileIds(readUpdate(content.update))).toEqual([newId])
        expect(content.files[newId]).toMatchObject({ name: '여권.png', kind: 'image' })

        await device.show()
        expect(await (await device.files.readContent(newId)).text()).toBe('picture')
    })

    test('첨부를 하나라도 올리지 못하면 잠그지 않는다', async () => {
        const hub = setUpHub(createBody((document) => addParagraph(document, '', { fileId: 'photo' })))
        const device = hub.createDevice()
        await (await device.vault.create(PASSWORD, '')).commit()
        hub.files.set('photo', {
            info: PHOTO,
            get blob(): Blob {
                throw new ApiError('NETWORK')
            },
        })
        expect(device.store.lock(PAGE, () => undefined)).rejects.toThrow('NETWORK')
        await Bun.sleep(5)
        expect(hub.texts.has(PAGE)).toBe(false)
    })

    test('잠금을 없애면 글과 첨부가 읽을 수 있는 것으로 돌아간다', async () => {
        const { hub, device } = await setUpLocked(
            createBody((document) => {
                addParagraph(document, '첫 줄')
                addParagraph(document, '', { fileId: 'photo' })
            }),
        )
        await device.store.unlock(PAGE, () => undefined)
        const document = readUpdate(hub.unlocked.get(PAGE)!)
        expect(readText(document)).toContain('첫 줄')
        const [id = ''] = listBodyFileIds(document)
        expect(await hub.files.get(id)!.blob.text()).toBe('picture')
        expect(hub.files.get(id)!.info).toMatchObject({ name: '여권.png', kind: 'image' })
    })
})

describe('열고 쓰기', () => {
    test('열기 전에는 잠긴 채로 있고, 열면 글이 보이고, 닫으면 사라진다', async () => {
        const { hub } = await setUpLocked()
        const device = hub.createDevice()
        await device.show()
        expect(device.store.getBody(PAGE)).toMatchObject({ status: 'locked', document: null })

        await device.openVault()
        await waitFor(() => device.store.getBody(PAGE).status === 'ready')
        expect(readText(device.store.getBody(PAGE).document)).toContain('첫 줄')

        await device.close()
        expect(device.store.getBody(PAGE)).toMatchObject({ status: 'locked', document: null })
    })

    test('글을 읽는 중에 닫으면 늦게 온 글을 보이지 않는다', async () => {
        const { hub } = await setUpLocked()
        const device = hub.createDevice()
        await device.vault.load()
        await device.vault.open(PASSWORD)
        const read = hub.api.readText
        const gate = Promise.withResolvers<void>()
        hub.api.readText = async (pageId) => {
            await gate.promise
            return read(pageId)
        }
        device.store.subscribe(PAGE, () => undefined)
        await device.close()
        gate.resolve()
        await Bun.sleep(20)
        expect(device.store.getBody(PAGE)).toMatchObject({ status: 'locked', document: null })
    })

    test('쓴 것을 암호화해 기기에 두고 hub 로 보낸다', async () => {
        const { hub, device } = await setUpLocked()
        await device.show()
        addParagraph(device.store.getBody(PAGE).document!, '둘째 줄')
        await waitFor(() => hub.texts.get(PAGE)!.revision === 5)
        await waitFor(() => device.store.getWaitingCount() === 0)

        expect(readText(readUpdate((await readHub(hub, device)).update))).toContain('둘째 줄')
        expect((await listStored(device.database)).some((bytes) => bytes.includes('둘째 줄'))).toBe(false)
    })

    test('이어서 써도 매번 다시 받지 않는다', async () => {
        const { hub, device } = await setUpLocked()
        const read = mock(hub.api.readText)
        hub.api.readText = read
        await device.show()
        const document = device.store.getBody(PAGE).document!
        for (const text of ['가', '나', '다', '라']) {
            addParagraph(document, text)
            await Bun.sleep(SEND_MS * 2)
        }
        await device.store.flush()
        await waitFor(() => device.store.getWaitingCount() === 0)
        const text = readText(readUpdate((await readHub(hub, device)).update))
        expect(['가', '나', '다', '라'].every((word) => text.includes(word))).toBe(true)
        expect(read).not.toHaveBeenCalled()
    })

    test('두 기기가 함께 고치면 합쳐진다', async () => {
        const { hub, device } = await setUpLocked()
        const other = hub.createDevice()
        await Promise.all([device.show(), other.show()])
        await other.openVault()
        await waitFor(() => other.store.getBody(PAGE).status === 'ready')

        other.connection.isCut = true
        addParagraph(other.store.getBody(PAGE).document!, '떨어진 기기의 줄')
        addParagraph(device.store.getBody(PAGE).document!, '연결된 기기의 줄')
        await waitFor(() => hub.texts.get(PAGE)!.revision === 5 && other.store.getWaitingCount() === 1)

        other.connection.isCut = false
        await other.store.sendAll()
        const text = readText(readUpdate((await readHub(hub, device)).update))
        expect(text).toContain('떨어진 기기의 줄')
        expect(text).toContain('연결된 기기의 줄')
        expect(readText(other.store.getBody(PAGE).document)).toContain('연결된 기기의 줄')

        await device.store.catchUp()
        expect(readText(device.store.getBody(PAGE).document)).toContain('떨어진 기기의 줄')
    })

    test('닫힌 뒤에 어긋난 글은 다음에 열 때까지 기기에서 기다린다', async () => {
        const { hub, device } = await setUpLocked()
        const other = hub.createDevice()
        await other.show()
        await other.openVault()
        await waitFor(() => other.store.getBody(PAGE).status === 'ready')
        other.connection.isCut = true
        addParagraph(other.store.getBody(PAGE).document!, '떨어진 기기의 줄')
        await waitFor(() => other.store.getWaitingCount() === 1)
        await other.close()

        await device.show()
        addParagraph(device.store.getBody(PAGE).document!, '연결된 기기의 줄')
        await waitFor(() => hub.texts.get(PAGE)!.revision === 5)
        other.connection.isCut = false
        await other.store.sendAll()
        expect(other.store.getWaitingCount()).toBe(1)
        expect(hub.texts.get(PAGE)!.revision).toBe(5)

        await other.openVault()
        await waitFor(() => other.store.getWaitingCount() === 0)
        expect(readText(readUpdate((await readHub(hub, device)).update))).toContain('떨어진 기기의 줄')
    })

    test('같은 기기의 두 탭이 쓴 것은 둘 다 남는다', async () => {
        const { hub, device } = await setUpLocked()
        const tab = hub.createDevice(device.database)
        await Promise.all([device.show(), tab.show()])
        await tab.openVault()
        await waitFor(() => tab.store.getBody(PAGE).status === 'ready')
        device.connection.isCut = true
        tab.connection.isCut = true
        addParagraph(device.store.getBody(PAGE).document!, '첫 탭의 줄')
        addParagraph(tab.store.getBody(PAGE).document!, '둘째 탭의 줄')
        await Promise.all([device.store.flush(), tab.store.flush()])

        device.connection.isCut = false
        await device.store.sendAll()
        const text = readText(readUpdate((await readHub(hub, device)).update))
        expect(text).toContain('첫 탭의 줄')
        expect(text).toContain('둘째 탭의 줄')
    })

    test('잠긴 줄 모르고 쓴 글은 열린 뒤에 암호화해 합친다', async () => {
        const base = createBody((document) => addParagraph(document, '첫 줄'))
        const { hub } = await setUpLocked(base)
        const other = hub.createDevice()
        const document = readUpdate(base)
        const before = Y.encodeStateVector(document)
        addParagraph(document, '오프라인에서 쓴 줄')
        const update = Y.encodeStateAsUpdate(document, before)
        await other.database.addEdit({ pageId: PAGE, update, changedAt: '2026-12-30T00:00:00.000Z', snippet: '오프라인에서 쓴 줄' })
        await other.store.sendAll()
        expect(hub.texts.get(PAGE)!.revision).toBe(4)

        await other.openVault()
        await waitFor(() => hub.texts.get(PAGE)!.revision === 5)
        expect(readText(readUpdate((await readHub(hub, other)).update))).toContain('오프라인에서 쓴 줄')
        expect((await listStored(other.database)).some((bytes) => bytes.includes('오프라인'))).toBe(false)
    })

    test('재설정한 뒤 전에 잠근 메모를 고치면 새 비밀번호로 옮긴다', async () => {
        const { hub, device } = await setUpLocked()
        await (await device.vault.reset('더 긴 비밀번호 둘', '')).commit()
        await device.show()
        addParagraph(device.store.getBody(PAGE).document!, '둘째 줄')
        await waitFor(() => hub.texts.get(PAGE)!.revision === 5)

        const other = hub.createDevice()
        await other.vault.load()
        expect(await other.vault.open('더 긴 비밀번호 둘')).toBe(true)
        expect(readText(readUpdate((await readHub(hub, other)).update))).toContain('둘째 줄')
    })

    test('새 앱이 쓴 글은 고치지 않게 막는다', async () => {
        const { hub, device } = await setUpLocked()
        const { key, encryption } = (await device.vault.createPageKey(PAGE))!
        const content = { schemaVersion: BODY_SCHEMA_VERSION + 1, files: {}, update: mergeBody([createBody(() => undefined)]) }
        hub.texts.set(PAGE, { revision: 9, encryption, content: await sealContent(key, PAGE, content), fileIds: [] })
        await device.show()
        expect(device.store.getBody(PAGE).status).toBe('outdated')
    })

    test('넣은 파일은 기기와 hub 모두에 암호문으로 있다', async () => {
        const { hub, device } = await setUpLocked()
        await device.show()
        const added = await device.files.add([new File(['진단서'], '진단서.pdf', { type: 'application/pdf' })], {
            lock: device.store.getFileLock(PAGE),
        })
        device.store.addFiles(PAGE, added)
        const id = added[0]?.id ?? ''
        addParagraph(device.store.getBody(PAGE).document!, '', { fileId: id })
        await waitFor(() => hub.texts.get(PAGE)!.fileIds.includes(id) && hub.files.has(id))

        expect(await hub.files.get(id)!.blob.text()).not.toContain('진단서')
        expect(hub.files.get(id)!.info.name).toBe('locked')
        const stored = await device.database.readFile(id)
        expect(await stored!.blob.text()).not.toContain('진단서')
        expect((await readHub(hub, device)).files[id]).toMatchObject({ name: '진단서.pdf' })
    })
})
