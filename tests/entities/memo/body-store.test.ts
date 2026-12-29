import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { waitFor } from '@testing-library/react'
import * as Y from 'yjs'
import type { BodyApi } from '@entities/memo/body/body.api'
import { BODY_SCHEMA_VERSION } from '@entities/memo/body/body-document'
import { type BodyStoreDelays, createBodyStore } from '@entities/memo/sync/body-store'
import { createMemoryMemoDatabase } from '@entities/memo/sync/memory-memo-database'
import { ApiError } from '@shared/api/api-error'

const PAGE_ID = 'plan'
const DELAYS: BodyStoreDelays = { send: 5, sendAtMost: 20, settle: 30, version: 40, keep: 0 }
/** Long enough that a busy computer does not get there before the hub has the text. */
const SLOW_SETTLE_MS = 300
const TEXT = 'text'

/** A hub that joins updates and refuses one whose beginning it does not have. */
const createHub = () => {
    const state = { document: new Y.Doc(), revision: 0, schemaVersion: BODY_SCHEMA_VERSION }
    const api = {
        read: mock<BodyApi['read']>(async (_pageId, stateVector) => ({
            revision: state.revision,
            schemaVersion: state.schemaVersion,
            update: Uint8Array.from(Y.encodeStateAsUpdate(state.document, stateVector ?? undefined)),
            stateVector: Uint8Array.from(Y.encodeStateVector(state.document)),
        })),
        add: mock<BodyApi['add']>(async (_pageId, update) => {
            const next = new Y.Doc()
            Y.applyUpdate(next, Y.encodeStateAsUpdate(state.document))
            Y.applyUpdate(next, update)
            if (next.store.pendingStructs !== null) throw new ApiError('MEMO_DOCUMENT_BEHIND', '', { status: 409 })
            state.document = next
            state.revision += 1
            return { revision: state.revision, seq: state.revision }
        }),
        leaveVersion: mock<BodyApi['leaveVersion']>(async () => null),
    }
    /** Returns what the hub tells the devices that have the memo open. */
    const write = (text: string) => {
        const before = Y.encodeStateVector(state.document)
        state.document.getText(TEXT).insert(0, text)
        state.revision += 1
        return { pageId: PAGE_ID, revision: state.revision, schemaVersion: null, update: Y.encodeStateAsUpdate(state.document, before) }
    }
    return { api, state, write, getText: () => state.document.getText(TEXT).toString() }
}

const stops: (() => void)[] = []

beforeEach(() => {
    spyOn(console, 'error').mockImplementation(() => undefined)
})

afterEach(() => {
    stops.splice(0).forEach((stop) => stop())
    mock.restore()
})

const setUp = ({ hub = createHub(), database = createMemoryMemoDatabase(), delays = DELAYS } = {}) => {
    const onRefused = mock<(codes: readonly string[]) => void>()
    const tellTabs = mock<(pageId: string, update: Uint8Array) => void>()
    const onOpenChange = mock<(pageIds: readonly string[]) => void>()
    const connection = { isOffline: false }
    const progress: { syncing: Promise<unknown> } = { syncing: Promise.resolve() }
    const sync = mock((scope: 'bodies' | 'everything') => {
        const run = async () => {
            if (connection.isOffline) return
            await store.sendAll()
            if (scope === 'everything') await store.catchUp()
        }
        const syncing = progress.syncing.then(run, run)
        progress.syncing = syncing
        return syncing
    })
    const store = createBodyStore({
        api: hub.api,
        withDatabase: (task) => task(database),
        delays,
        getRevision: () => hub.state.revision,
        isLocked: () => false,
        sync,
        tellTabs,
        onDraftsChange: () => undefined,
        onOpenChange,
        onSent: () => undefined,
        onRefused,
    })
    stops.push(store.stop)

    const open = async (pageId = PAGE_ID) => {
        const close = store.subscribe(pageId, () => undefined)
        await Bun.sleep(1)
        const getText = () => store.getBody(pageId).document!.getText(TEXT)
        return { close, write: (text: string) => getText().insert(getText().length, text), read: () => getText().toString() }
    }
    return { hub, store, database, sync, tellTabs, onRefused, onOpenChange, connection, open }
}

const rest = () => Bun.sleep(DELAYS.sendAtMost)

describe('opening a body', () => {
    test('a memo that nobody has written into is ready without asking the hub', async () => {
        const { hub, store, open } = setUp()
        await open()
        expect(store.getBody(PAGE_ID).status).toBe('ready')
        expect(hub.api.read).not.toHaveBeenCalled()
    })

    test('reads it from the hub once, and then only what is new', async () => {
        const { hub, database, open } = setUp()
        hub.write('하나')
        const { read, close } = await open()
        expect(read()).toBe('하나')
        close()

        hub.write('둘')
        const again = await setUp({ hub, database }).open()
        expect(again.read()).toBe('둘하나')
        expect(hub.api.read.mock.calls.map(([, stateVector]) => stateVector === null)).toEqual([true, false])
    })

    test('shows the copy of this device while the hub cannot be reached, and says so when there is none', async () => {
        const hub = createHub()
        hub.write('하나')
        const { database, open } = setUp({ hub })
        await open()
        hub.write('둘')
        hub.api.read.mockImplementation(async () => {
            throw new ApiError('NETWORK')
        })

        const offline = setUp({ hub, database })
        expect((await offline.open()).read()).toBe('하나')
        expect(offline.store.getBody(PAGE_ID).status).toBe('ready')

        const empty = setUp({ hub })
        await empty.open()
        expect(empty.store.getBody(PAGE_ID).status).toBe('missing')
    })

    test('does not open what a newer editor has written', async () => {
        const { hub, store, open } = setUp()
        hub.write('하나')
        hub.state.schemaVersion = BODY_SCHEMA_VERSION + 1
        await open()
        expect(store.getBody(PAGE_ID).status).toBe('outdated')
    })
})

describe('writing', () => {
    test('stores each edit at once and sends them together', async () => {
        const { hub, store, database, tellTabs, open } = setUp()
        const { write } = await open()
        write('가')
        write('나')
        await Bun.sleep(1)
        expect((await database.readEdits()).length).toBeGreaterThan(0)
        expect(tellTabs).toHaveBeenCalled()
        expect(store.getWaitingCount()).toBe(1)
        expect(hub.api.add).not.toHaveBeenCalled()

        await rest()
        expect(hub.getText()).toBe('가나')
        expect(hub.api.add).toHaveBeenCalledTimes(1)
        expect(await database.readEdits()).toEqual([])
        expect(store.getWaitingCount()).toBe(0)
    })

    test('sends now and then while the user goes on writing', async () => {
        const { hub, open } = setUp({ delays: { ...DELAYS, send: 1000 } })
        const { write } = await open()
        for (const letter of '가나다라마바사') {
            write(letter)
            await Bun.sleep(5)
        }
        expect(hub.api.add).toHaveBeenCalled()
    })

    test('keeps the edits over a restart without a connection', async () => {
        const { hub, database, connection, open } = setUp()
        connection.isOffline = true
        const { write } = await open()
        write('비행기 안에서')
        await rest()
        expect(hub.api.add).not.toHaveBeenCalled()

        const later = setUp({ hub, database })
        const { read } = await later.open()
        expect(read()).toBe('비행기 안에서')
        await later.sync('everything')
        expect(hub.getText()).toBe('비행기 안에서')
    })

    test('joins what two devices have written at the same time', async () => {
        const hub = createHub()
        hub.write('제목 ')
        const [phone, laptop] = [setUp({ hub }), setUp({ hub })]
        const [onPhone, onLaptop] = [await phone.open(), await laptop.open()]
        onPhone.write('전화')
        onLaptop.write('노트북')
        await rest()
        await phone.sync('everything')
        await laptop.sync('everything')

        expect(onPhone.read()).toBe(onLaptop.read())
        expect(onPhone.read()).toContain('전화')
        expect(onPhone.read()).toContain('노트북')
    })

    test('sends everything again to a hub that was set back', async () => {
        const { hub, open } = setUp()
        const { write } = await open()
        write('하나')
        await rest()
        hub.state.document = new Y.Doc()
        hub.state.revision = 0
        write(' 둘')
        await rest()
        expect(hub.getText()).toBe('하나 둘')
    })
})

describe('what the hub refuses', () => {
    const refuse = (hub: ReturnType<typeof createHub>, code: string, status: number) =>
        hub.api.add.mockImplementationOnce(async () => {
            throw new ApiError(code, '', { status })
        })

    test('stays on this device until the user tries again', async () => {
        const { hub, store, database, open } = setUp()
        const { write } = await open()
        refuse(hub, 'MEMO_DOCUMENT_TOO_LARGE', 413)
        write('긴 글')
        await rest()
        expect(store.getBody(PAGE_ID).refusal).toBe('MEMO_DOCUMENT_TOO_LARGE')
        expect(await database.readEdits()).toHaveLength(1)

        await store.retry(PAGE_ID)
        expect(store.getBody(PAGE_ID).refusal).toBeNull()
        expect(hub.getText()).toBe('긴 글')
    })

    test('goes away when the user gives it up', async () => {
        const { hub, store, database, open } = setUp()
        hub.write('원래 글')
        const { write } = await open()
        refuse(hub, 'MEMO_INVALID_UPDATE', 400)
        write(' 틀린 글')
        await rest()
        await store.discard(PAGE_ID)
        await Bun.sleep(1)
        expect(store.getBody(PAGE_ID).document?.getText(TEXT).toString()).toBe('원래 글')
        expect(await database.readEdits()).toEqual([])
    })

    test('makes the body one to read when this screen is too old', async () => {
        const { hub, store, open } = setUp()
        const { write } = await open()
        refuse(hub, 'MEMO_CLIENT_OUTDATED', 409)
        write('글')
        await rest()
        expect(store.getBody(PAGE_ID).status).toBe('outdated')
    })

    test('is dropped for a memo that is gone', async () => {
        const { hub, database, onRefused, open } = setUp()
        const { write } = await open()
        refuse(hub, 'MEMO_PAGE_NOT_FOUND', 404)
        write('글')
        await rest()
        expect(onRefused.mock.calls).toEqual([[['MEMO_PAGE_NOT_FOUND']]])
        expect(await database.readEdits()).toEqual([])
    })
})

describe('versions', () => {
    test('one is left after a pause, and none without an edit', async () => {
        const { hub, store, open } = setUp()
        const { write } = await open()
        await store.leaveVersions()
        expect(hub.api.leaveVersion).not.toHaveBeenCalled()

        write('글')
        await Bun.sleep(DELAYS.version + 20)
        expect(hub.api.leaveVersion.mock.calls).toEqual([[PAGE_ID]])
        await store.leaveVersions()
        expect(hub.api.leaveVersion).toHaveBeenCalledTimes(1)
    })

    test('one is left when the memo is closed, after its last edit was sent', async () => {
        const { hub, open } = setUp({ delays: { ...DELAYS, version: 10_000 } })
        const { write, close } = await open()
        write('글')
        await Bun.sleep(1)
        close()
        await rest()
        expect(hub.getText()).toBe('글')
        expect(hub.api.leaveVersion).toHaveBeenCalledTimes(1)
    })
})

test('holds back what comes from elsewhere while a character is composed', async () => {
    const { hub, store, sync, open } = setUp()
    hub.write('나')
    const { read } = await open()
    store.setHeld(PAGE_ID, true)
    hub.write('가')
    await sync('everything')
    expect(read()).toBe('나')

    store.setHeld(PAGE_ID, false)
    expect(read()).toBe('가나')
})

test('shows a draft in the lists until the hub has caught up', async () => {
    const { hub, store, open } = setUp({ delays: { ...DELAYS, settle: SLOW_SETTLE_MS } })
    const { write } = await open()
    write('글')
    await Bun.sleep(1)
    expect([...store.getDrafts().keys()]).toEqual([PAGE_ID])
    await waitFor(() => expect(hub.getText()).toBe('글'))
    expect(store.getDrafts().size).toBe(1)
    await waitFor(() => expect(store.getDrafts().size).toBe(0))
})

describe('what the hub tells at once', () => {
    test('shows and is stored without another request', async () => {
        const { hub, database, store, onOpenChange, open } = setUp()
        const { read, write } = await open()
        await store.receiveLive(hub.write('가'))
        expect(read()).toBe('가')
        expect((await database.readBody(PAGE_ID)).body?.revision).toBe(1)

        write('나')
        await rest()
        expect(hub.getText()).toBe('가나')
        expect(hub.api.read).not.toHaveBeenCalled()
        expect(onOpenChange.mock.calls).toEqual([[[PAGE_ID]]])
    })

    test('after a gap the rest is read', async () => {
        const { hub, store, open } = setUp()
        const { read } = await open()
        hub.write('가')
        await store.receiveLive(hub.write('나'))
        expect(read()).toBe('나가')
        expect(hub.api.read).toHaveBeenCalledTimes(1)
    })

    test('what this tab has written itself changes nothing', async () => {
        const { hub, database, store, tellTabs, open } = setUp()
        const { read, write } = await open()
        write('글')
        await rest()
        const update = tellTabs.mock.calls[0]?.[1] ?? new Uint8Array()
        await store.receiveLive({ pageId: PAGE_ID, revision: 1, schemaVersion: null, update })
        expect(read()).toBe('글')
        expect((await database.readBody(PAGE_ID)).body?.revision).toBe(1)
        expect(hub.api.read).not.toHaveBeenCalled()
    })

    test('a body of a newer kind is not taken in', async () => {
        const { hub, store, open } = setUp()
        await open()
        const event = hub.write('가')
        hub.state.schemaVersion = BODY_SCHEMA_VERSION + 1
        await store.receiveLive({ ...event, schemaVersion: hub.state.schemaVersion })
        expect(store.getBody(PAGE_ID).status).toBe('outdated')
    })
})

describe('keeping bodies for the time without a connection', () => {
    test('reads each one once, and again after it has changed', async () => {
        const { hub, database, store } = setUp()
        hub.write('가')
        await store.keep([PAGE_ID, 'other'], () => true)
        await store.keep([PAGE_ID, 'other'], () => true)
        expect(hub.api.read.mock.calls.map(([pageId]) => pageId)).toEqual([PAGE_ID, 'other'])
        expect((await database.readBody(PAGE_ID)).body?.revision).toBe(1)

        hub.write('나')
        await store.keep([PAGE_ID], () => true)
        expect(hub.api.read).toHaveBeenCalledTimes(3)
    })

    test('stops when the page is hidden or the hub does not answer', async () => {
        const { hub, store } = setUp()
        hub.write('가')
        await store.keep([PAGE_ID], () => false)
        expect(hub.api.read).not.toHaveBeenCalled()

        hub.api.read.mockImplementationOnce(async () => {
            throw new ApiError('RATE_LIMITED', '', { status: 429 })
        })
        await store.keep([PAGE_ID, 'other'], () => true)
        expect(hub.api.read).toHaveBeenCalledTimes(1)
    })
})
