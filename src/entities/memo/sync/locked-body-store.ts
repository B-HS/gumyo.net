import * as Y from 'yjs'
import type { BodyApi } from '@entities/memo/body/body.api'
import { BODY_SCHEMA_VERSION, mergeBody } from '@entities/memo/body/body-document'
import { listBodyFileIds, replaceBodyFiles } from '@entities/memo/body/body-files'
import type { FileApi } from '@entities/memo/file/file.api'
import type { MemoFileInfo } from '@entities/memo/file/file.schema'
import { type BodyDraft, INITIAL_BODY, type MemoBody } from '@entities/memo/sync/body-store'
import { type FileStore, SECRET_FILE_MAX_BYTES, sealFile } from '@entities/memo/sync/file-store'
import type { BodyEdit, MemoDatabase, SealedEdit } from '@entities/memo/sync/memo-database'
import type { Vault } from '@entities/memo/vault/create-vault'
import { type MemoContent, sealContent, unsealContent } from '@entities/memo/vault/sealed-content'
import type { VaultApi } from '@entities/memo/vault/vault.api'
import type { MemoEncryption } from '@entities/memo/vault/vault.schema'
import { ApiError, isApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { createTaskQueue } from '@shared/lib/create-task-queue'

type LockedPage = { revision: number; encryption: MemoEncryption }

type LockedBodyStoreOptions = {
    api: Pick<VaultApi, 'readText' | 'writeText' | 'lock' | 'unlock'>
    bodyApi: Pick<BodyApi, 'read'>
    fileApi: Pick<FileApi, 'send'>
    vault: Pick<Vault, 'isOpen' | 'openPageKey' | 'createPageKey' | 'renewEncryption'>
    files: Pick<FileStore, 'addSecrets' | 'readContent' | 'readInfo' | 'forgetCopies'>
    withDatabase: <Result>(task: (database: MemoDatabase) => Promise<Result>) => Promise<Result>
    /** After the last keystroke. */
    sendDelay: number
    /** `null` for a memo that is not locked. */
    getPage: (pageId: string) => LockedPage | null
    sync: (scope: 'bodies' | 'everything') => Promise<void>
    tellTabs: (pageId: string, update: Uint8Array) => void
    onDraftsChange: () => void
    onSent: (seq: number, pageId: string) => void
}

/** What the hub has of a locked memo. */
type LockedText = { state: Uint8Array; revision: number; encryption: MemoEncryption }

type Session = {
    body: MemoBody
    listeners: Set<() => void>
    /** What the hub had when the text was last brought together with it. */
    revision: number
    /** Only while the memo is open. */
    lock: { key: CryptoKey; encryption: MemoEncryption } | null
    files: Readonly<Record<string, MemoFileInfo>>
    isDirty: boolean
    /** The edits on this device that the text has in it. */
    knownKeys: readonly number[]
    storing: Promise<void> | null
    /** Counts up with every start and end, so that a text that arrives late does not show after the memos were closed. */
    round: number
    held: Uint8Array[] | null
}

const RECEIVED = 'received'
const STALE_CODE = 'MEMO_STALE_DOCUMENT'
const NOT_LOCKED_CODE = 'MEMO_PAGE_NOT_LOCKED'
/** The hub already has the text locked. */
const LOCKED_CODE = 'MEMO_PAGE_LOCKED'
export const LOCK_FILE_TOO_LARGE_CODE = 'MEMO_LOCK_FILE_TOO_LARGE'
export const LOCK_UNSENT_CODE = 'MEMO_LOCK_UNSENT'
const ATTEMPT_COUNT = 5
const FILE_CONCURRENCY = 3
const REFUSED_STATUSES: readonly number[] = [
    HTTP_STATUS.BAD_REQUEST,
    HTTP_STATUS.FORBIDDEN,
    HTTP_STATUS.CONFLICT,
    HTTP_STATUS.PAYLOAD_TOO_LARGE,
    HTTP_STATUS.UNPROCESSABLE_ENTITY,
]
const LOCKED_BODY: MemoBody = { status: 'locked', document: null, refusal: null }

const hasCode = (error: unknown, code: string) => isApiError(error) && error.code === code

const isSealed = (edit: BodyEdit): edit is BodyEdit & { sealed: SealedEdit } => edit.sealed !== undefined

const createDocument = (update: Uint8Array) => {
    const document = new Y.Doc()
    Y.applyUpdate(document, update)
    return document
}

const joinContents = (contents: readonly MemoContent[]): MemoContent => ({
    schemaVersion: Math.max(...contents.map(({ schemaVersion }) => schemaVersion)),
    files: Object.assign({}, ...contents.map(({ files }) => files)),
    update: mergeBody(contents.map(({ update }) => update)),
})

/**
 * Keeps the texts of the locked memos. The hub and the storage of this device only ever get them encrypted, always as a whole.
 * When another device has written in the meantime, the hub refuses, and the two texts are brought together here.
 */
export const createLockedBodyStore = ({
    api,
    bodyApi,
    fileApi,
    vault,
    files,
    withDatabase,
    sendDelay,
    getPage,
    sync,
    tellTabs,
    onDraftsChange,
    onSent,
}: LockedBodyStoreOptions) => {
    const sessions = new Map<string, Session>()
    const refusals = new Map<string, string>()
    const store: { waiting: ReadonlyMap<string, BodyDraft>; sendTimer: ReturnType<typeof setTimeout> | undefined } = {
        waiting: new Map(),
        sendTimer: undefined,
    }

    const show = (session: Session, changes: Partial<MemoBody>) => {
        session.body = { ...session.body, ...changes }
        session.listeners.forEach((listener) => listener())
    }

    const readEdits = async (pageId: string) => (await withDatabase((database) => database.readBody(pageId))).edits

    /** The edits that are sealed, and those that were written before this device heard that the memo is locked. */
    const isOwn = (edit: BodyEdit) => isSealed(edit) || getPage(edit.pageId) !== null

    const readWaiting = async () => {
        const edits = (await withDatabase((database) => database.readEdits())).filter(isOwn)
        store.waiting = new Map(edits.map(({ pageId, changedAt }) => [pageId, { changedAt, snippet: '', tags: [] }]))
        onDraftsChange()
        return edits
    }

    const openText = async (pageId: string, encryption: MemoEncryption, sealed: Uint8Array) =>
        unsealContent(await vault.openPageKey(encryption, pageId), pageId, sealed)

    const openEdit = (edit: BodyEdit): Promise<MemoContent> | MemoContent =>
        isSealed(edit)
            ? openText(edit.pageId, edit.sealed.encryption, edit.update)
            : { schemaVersion: BODY_SCHEMA_VERSION, files: {}, update: edit.update }

    const learnFiles = (pageId: string, key: CryptoKey, infos: MemoContent['files']) =>
        files.addSecrets(new Map(Object.entries(infos).map(([id, info]) => [id, { pageId, key, info }])))

    /** Stores a text in the place of the edits that are in it. Another tab may have stored its own beside them. */
    const storeSealed = async (pageId: string, content: MemoContent, sealed: Omit<SealedEdit, 'fileIds'>, doneKeys: readonly number[]) => {
        const update = await sealContent(await vault.openPageKey(sealed.encryption, pageId), pageId, content)
        const document = createDocument(content.update)
        const fileIds = [...new Set([...Object.keys(content.files), ...listBodyFileIds(document)])]
        document.destroy()
        const edit = {
            pageId,
            update,
            changedAt: new Date().toISOString(),
            snippet: '',
            tags: [],
            sealed: { ...sealed, fileIds },
        }
        return withDatabase(async (database) => {
            const key = await database.addEdit(edit)
            await database.commitBody({ pageId, change: null, doneKeys })
            return key
        })
    }

    const receive = (session: Session, updates: readonly Uint8Array[]) => {
        const { document } = session.body
        if (document === null) return
        if (session.held !== null) session.held = [...session.held, ...updates]
        else updates.forEach((update) => Y.applyUpdate(document, update, RECEIVED))
    }

    const readContent = (session: Session): MemoContent | null =>
        session.body.document === null
            ? null
            : { schemaVersion: BODY_SCHEMA_VERSION, files: session.files, update: Y.encodeStateAsUpdate(session.body.document) }

    const sendSoon = () => {
        clearTimeout(store.sendTimer)
        store.sendTimer = setTimeout(() => void sync('bodies'), sendDelay)
    }

    const storeSession = async (pageId: string, session: Session): Promise<void> => {
        const { lock, revision } = session
        const content = readContent(session)
        if (!session.isDirty || lock === null || content === null) return
        session.isDirty = false
        try {
            session.knownKeys = [await storeSealed(pageId, content, { encryption: lock.encryption, revision }, session.knownKeys)]
        } catch (error) {
            session.isDirty = true
            console.error('[memo] 잠긴 글을 기기에 저장하지 못했다', error)
            return
        }
        await readWaiting()
        sendSoon()
        await storeSession(pageId, session)
    }

    const storeSoon = (pageId: string, session: Session) => {
        session.isDirty = true
        session.storing ??= storeSession(pageId, session).finally(() => {
            session.storing = null
        })
    }

    const showOpen = (pageId: string, session: Session, content: MemoContent, lock: NonNullable<Session['lock']>, revision: number) => {
        learnFiles(pageId, lock.key, content.files)
        if (content.schemaVersion > BODY_SCHEMA_VERSION) {
            show(session, { status: 'outdated', document: null })
            return
        }
        const document = createDocument(content.update)
        document.on('update', (update: Uint8Array, origin: unknown) => {
            if (origin === RECEIVED) return
            tellTabs(pageId, update)
            storeSoon(pageId, session)
        })
        const shownIds = listBodyFileIds(document)
        session.lock = lock
        session.files = Object.fromEntries(Object.entries(content.files).filter(([id]) => shownIds.includes(id)))
        session.revision = revision
        show(session, { status: 'ready', document, refusal: refusals.get(pageId) ?? null })
    }

    /** Reads what the hub has and keeps it on this device, still encrypted. */
    const fetchText = async (pageId: string) => {
        const { revision, encryption, content } = await api.readText(pageId)
        await withDatabase((database) =>
            database.commitBody({ pageId, change: () => ({ pageId, state: content, revision, encryption }), doneKeys: [] }),
        )
        return { state: content, revision, encryption }
    }

    const readStoredText = async (pageId: string) => {
        const { body } = await withDatabase((database) => database.readBody(pageId))
        return body?.encryption === undefined ? null : { state: body.state, revision: body.revision, encryption: body.encryption }
    }

    /** What this device has, or what the hub has when that is newer. Without a connection the older one is better than none. */
    const readText = async (pageId: string, revision: number) => {
        const stored = await readStoredText(pageId)
        if (stored !== null && stored.revision >= revision) return stored
        try {
            return await fetchText(pageId)
        } catch (error) {
            if (stored === null || !isApiError(error)) throw error
            return stored
        }
    }

    const load = async (pageId: string, session: Session) => {
        const page = getPage(pageId)
        if (page === null) return
        if (!vault.isOpen(page.encryption.keyId)) {
            show(session, LOCKED_BODY)
            return
        }
        session.round += 1
        const { round } = session
        const isLate = () => sessions.get(pageId) !== session || session.round !== round
        show(session, INITIAL_BODY)
        try {
            const text = await readText(pageId, page.revision)
            const edits = (await readEdits(pageId)).filter(isOwn)
            const contents = await Promise.all([openText(pageId, text.encryption, text.state), ...edits.map(openEdit)])
            const lock = { key: await vault.openPageKey(text.encryption, pageId), encryption: await vault.renewEncryption(text.encryption, pageId) }
            if (isLate()) return
            session.knownKeys = edits.map(({ key }) => key)
            showOpen(pageId, session, joinContents(contents), lock, text.revision)
        } catch (error) {
            if (isLate()) return
            if (!isApiError(error)) console.error('[memo] 잠긴 글을 열지 못했다', error)
            show(session, { status: 'missing', document: null })
        }
    }

    const open = (pageId: string) => {
        const session: Session = {
            body: INITIAL_BODY,
            listeners: new Set(),
            revision: 0,
            lock: null,
            files: {},
            isDirty: false,
            knownKeys: [],
            storing: null,
            round: 0,
            held: null,
        }
        sessions.set(pageId, session)
        void load(pageId, session)
        return session
    }

    const flush = async () => {
        for (const [pageId, session] of sessions) {
            await session.storing
            await storeSession(pageId, session)
        }
    }

    /** Brings the edits that wait here together with a text of the hub. It needs the password, so without it everything waits on. */
    const merge = async (pageId: string, text: LockedText) => {
        const edits = (await readEdits(pageId)).filter(isOwn)
        const keyIds = [text.encryption, ...edits.filter(isSealed).map(({ sealed }) => sealed.encryption)].map(({ keyId }) => keyId)
        if (!keyIds.every(vault.isOpen)) return false
        const contents = await Promise.all([openText(pageId, text.encryption, text.state), ...edits.map(openEdit)])
        const joined = joinContents(contents)
        const encryption = await vault.renewEncryption(text.encryption, pageId)
        const doneKeys = edits.map(({ key }) => key)
        const key = await storeSealed(pageId, joined, { encryption, revision: text.revision }, doneKeys)
        const session = sessions.get(pageId)
        if (session !== undefined && session.body.status === 'ready') {
            session.files = { ...joined.files, ...session.files }
            session.revision = text.revision
            session.knownKeys = [...session.knownKeys.filter((known) => !doneKeys.includes(known)), key]
            if (session.lock !== null) learnFiles(pageId, session.lock.key, joined.files)
            receive(session, [joined.update])
        }
        return true
    }

    /** A memo that another device has unlocked takes its edits as any other. */
    const release = async (pageId: string) => {
        const edits = (await readEdits(pageId)).filter(isSealed)
        if (edits.some(({ sealed }) => !vault.isOpen(sealed.encryption.keyId))) return
        const { update } = joinContents(await Promise.all(edits.map(openEdit)))
        await withDatabase(async (database) => {
            await database.addEdit({ pageId, update, changedAt: new Date().toISOString(), snippet: '' })
            await database.commitBody({ pageId, change: null, doneKeys: edits.map(({ key }) => key) })
        })
        void sync('everything')
    }

    const refuse = (pageId: string, code: string) => {
        refusals.set(pageId, code)
        const session = sessions.get(pageId)
        if (session !== undefined) show(session, { refusal: code })
    }

    const forgetEdits = async (pageId: string) => {
        const doneKeys = (await readEdits(pageId)).filter(isOwn).map(({ key }) => key)
        await withDatabase((database) => database.commitBody({ pageId, change: null, doneKeys }))
    }

    /** Resolves to whether the hub has something new. What cannot be brought together without the password stays here. */
    const send = async (pageId: string, attempt = 1): Promise<boolean> => {
        const edits = (await readEdits(pageId)).filter(isOwn)
        const [edit] = edits
        if (edit === undefined || attempt > ATTEMPT_COUNT) return false
        const stored = await readStoredText(pageId)
        const isWhole = edits.length === 1 && isSealed(edit) && edit.sealed.revision >= (stored?.revision ?? 0)
        if (!isWhole) return (await merge(pageId, stored ?? (await fetchText(pageId)))) && send(pageId, attempt + 1)

        const { encryption, revision, fileIds } = edit.sealed
        const isMoved = getPage(pageId)?.encryption.wrappedKey !== encryption.wrappedKey
        try {
            const receipt = await api.writeText(pageId, revision, { content: edit.update, fileIds }, isMoved ? encryption : undefined)
            onSent(receipt.seq, pageId)
            await withDatabase((database) =>
                database.commitBody({
                    pageId,
                    change: () => ({ pageId, state: edit.update, revision: receipt.revision, encryption }),
                    doneKeys: [edit.key],
                }),
            )
            const session = sessions.get(pageId)
            if (session !== undefined && session.revision === revision) session.revision = receipt.revision
            return true
        } catch (error) {
            if (!isApiError(error)) throw error
            if (error.code === STALE_CODE) return (await merge(pageId, await fetchText(pageId))) && send(pageId, attempt + 1)
            if (error.code === NOT_LOCKED_CODE) await release(pageId)
            else if (error.status === HTTP_STATUS.NOT_FOUND) await forgetEdits(pageId)
            else if (REFUSED_STATUSES.includes(error.status)) refuse(pageId, error.code)
            else throw error
            return false
        }
    }

    /** Sends a file for a memo that is locked or unlocked, under a new id. */
    const sendFile = async (blob: Blob, info: MemoFileInfo) => {
        const id = crypto.randomUUID()
        await fileApi.send({ id, blob, info, onProgress: () => undefined })
        return id
    }

    /** Runs `task` for every file and tells how many are done. */
    const forEachFile = async (ids: readonly string[], onProgress: (percent: number) => void, task: (id: string) => Promise<void>) => {
        const queue = createTaskQueue(FILE_CONCURRENCY)
        const progress = { count: 0 }
        await Promise.all(
            ids.map((id) =>
                queue(async () => {
                    await task(id)
                    progress.count += 1
                    onProgress(Math.round((progress.count / ids.length) * 100))
                }),
            ),
        )
    }

    const isGone = (error: unknown) => isApiError(error) && error.status === HTTP_STATUS.NOT_FOUND

    /**
     * Locks a memo: encrypts its files and its text here and lets the hub forget what it had. Everything that was written has to be on the hub before.
     * A file whose content is gone stays as it is.
     */
    const lockPage = async (pageId: string, onProgress: (percent: number) => void) => {
        const made = await vault.createPageKey(pageId)
        if (made === null) throw new Error('the vault is closed')
        const { key, encryption } = made
        const newIds = new Map<string, string>()
        const infos: Record<string, MemoFileInfo> = {}

        const attempt = async (count: number): Promise<void> => {
            const answer = await bodyApi.read(pageId, null)
            const document = createDocument(answer.update)
            const missingIds = listBodyFileIds(document).filter((id) => !newIds.has(id))
            await forEachFile(missingIds, onProgress, async (id) => {
                try {
                    const [info, content] = [await files.readInfo(id), await files.readContent(id)]
                    if (content.size > SECRET_FILE_MAX_BYTES) throw new ApiError(LOCK_FILE_TOO_LARGE_CODE)
                    const sealed = await sealFile(content, { key, pageId })
                    const newId = await sendFile(sealed.blob, sealed.info)
                    newIds.set(id, newId)
                    infos[newId] = info
                } catch (error) {
                    if (!isGone(error)) throw error
                }
            })
            replaceBodyFiles(document, newIds)
            const shownIds = listBodyFileIds(document)
            const content: MemoContent = {
                schemaVersion: answer.schemaVersion,
                files: Object.fromEntries(Object.entries(infos).filter(([id]) => shownIds.includes(id))),
                update: Y.encodeStateAsUpdate(document),
            }
            const sealed = await sealContent(key, pageId, content)
            try {
                const receipt = await api.lock(pageId, answer.revision, { content: sealed, fileIds: shownIds }, encryption)
                onSent(receipt.seq, pageId)
                await withDatabase((database) =>
                    database.commitBody({
                        pageId,
                        change: () => ({ pageId, state: sealed, revision: receipt.revision, encryption }),
                        doneKeys: [],
                    }),
                )
            } catch (error) {
                if (!hasCode(error, STALE_CODE) || count >= ATTEMPT_COUNT) throw error
                await attempt(count + 1)
            }
        }

        await attempt(1)
        await files.forgetCopies([...newIds.keys()])
    }

    /** Makes a locked memo an ordinary one again. */
    const unlockPage = async (pageId: string, onProgress: (percent: number) => void) => {
        const newIds = new Map<string, string>()

        const attempt = async (count: number): Promise<void> => {
            const text = await fetchText(pageId)
            const key = await vault.openPageKey(text.encryption, pageId)
            const content = await unsealContent(key, pageId, text.state)
            learnFiles(pageId, key, content.files)
            const document = createDocument(content.update)
            const missing = Object.keys(content.files).filter((id) => !newIds.has(id) && listBodyFileIds(document).includes(id))
            await forEachFile(missing, onProgress, async (id) => {
                const info = content.files[id]
                if (info === undefined) return
                try {
                    newIds.set(id, await sendFile(await files.readContent(id), info))
                } catch (error) {
                    if (!isGone(error)) throw error
                }
            })
            replaceBodyFiles(document, newIds)
            const update = Y.encodeStateAsUpdate(document)
            try {
                const receipt = await api.unlock(pageId, text.revision, update)
                onSent(receipt.seq, pageId)
                await withDatabase((database) =>
                    database.commitBody({ pageId, change: () => ({ pageId, state: update, revision: receipt.revision }), doneKeys: [] }),
                )
            } catch (error) {
                if (!hasCode(error, STALE_CODE) || count >= ATTEMPT_COUNT) throw error
                await attempt(count + 1)
            }
        }

        await attempt(1)
        await files.forgetCopies([...newIds.keys()])
    }

    return {
        sendAll: async () => {
            const pageIds = new Set((await withDatabase((database) => database.readEdits())).filter(isOwn).map(({ pageId }) => pageId))
            const sent: boolean[] = []
            for (const pageId of pageIds) if (!refusals.has(pageId)) sent.push(await send(pageId))
            if (pageIds.size > 0 || store.waiting.size > 0) await readWaiting()
            return sent.includes(true)
        },
        catchUp: async () => {
            for (const [pageId, session] of sessions) {
                const page = getPage(pageId)
                if (page === null || session.body.status === 'locked') continue
                if (session.body.status !== 'ready') {
                    if (session.body.status === 'missing') await load(pageId, session)
                    continue
                }
                if (page.revision <= session.revision) continue
                const { state, revision, encryption } = await fetchText(pageId)
                if (!vault.isOpen(encryption.keyId)) continue
                const { update, files: infos } = await openText(pageId, encryption, state)
                if (session.lock !== null) learnFiles(pageId, session.lock.key, infos)
                session.files = { ...session.files, ...infos }
                session.revision = revision
                receive(session, [update])
            }
        },
        /** Deletes what this device has of memos in a form that anyone can read, and keeps them encrypted. */
        adopt: async (pageIds: readonly string[]) => {
            for (const pageId of pageIds) {
                const { body } = await withDatabase((database) => database.readBody(pageId))
                if (body === null || body.encryption !== undefined) continue
                const document = createDocument(body.state)
                await files.forgetCopies(listBodyFileIds(document))
                document.destroy()
                await fetchText(pageId)
            }
        },
        /** Reads the texts that this device lacks, so that they open without a connection. They stay encrypted. */
        keep: async (pageIds: readonly string[], canGoOn: () => boolean) => {
            try {
                for (const pageId of pageIds) {
                    const page = getPage(pageId)
                    if (page === null || ((await readStoredText(pageId))?.revision ?? -1) >= page.revision) continue
                    if (!canGoOn()) return
                    await fetchText(pageId)
                }
            } catch (error) {
                if (!isApiError(error)) console.error('[memo] 잠긴 글을 미리 받지 못했다', error)
            }
        },
        readStored: async () => {
            await readWaiting()
            for (const [pageId, session] of sessions) {
                const stored = await readStoredText(pageId)
                if (stored === null || session.body.status !== 'ready' || stored.revision <= session.revision) continue
                if (!vault.isOpen(stored.encryption.keyId)) continue
                receive(session, [(await openText(pageId, stored.encryption, stored.state)).update])
                session.revision = stored.revision
            }
        },
        receiveEdit: (pageId: string, update: Uint8Array) => {
            const session = sessions.get(pageId)
            if (session !== undefined) receive(session, [update])
        },
        /** Opens what waited for the password. */
        handleOpen: () => {
            sessions.forEach((session, pageId) => {
                if (session.body.status === 'locked') void load(pageId, session)
            })
            void sync('bodies')
        },
        /** Stores what was written, encrypted, while the keys are still there. */
        flush,
        /** Forgets every text that is open. */
        handleClose: () =>
            sessions.forEach((session) => {
                const { document } = session.body
                session.round += 1
                session.lock = null
                session.files = {}
                session.held = null
                show(session, LOCKED_BODY)
                document?.destroy()
            }),
        /** What encrypts a new file of a memo that is open. */
        /** The text of a locked memo with what this device has not sent yet, or `null` while nobody has opened the vault. */
        read: async (pageId: string) => {
            const page = getPage(pageId)
            if (page === null || !vault.isOpen(page.encryption.keyId)) return null
            const text = await readText(pageId, page.revision)
            const edits = (await readEdits(pageId)).filter(isOwn)
            const content = joinContents(await Promise.all([openText(pageId, text.encryption, text.state), ...edits.map(openEdit)]))
            learnFiles(pageId, await vault.openPageKey(text.encryption, pageId), content.files)
            return { document: createDocument(content.update), files: content.files }
        },
        getFileLock: (pageId: string) => {
            const lock = sessions.get(pageId)?.lock ?? null
            return lock === null ? null : { key: lock.key, pageId }
        },
        /** The text has to know a file before it shows it. */
        addFiles: (pageId: string, added: readonly { id: string; info: MemoFileInfo }[]) => {
            const session = sessions.get(pageId)
            if (session !== undefined) session.files = { ...session.files, ...Object.fromEntries(added.map(({ id, info }) => [id, info])) }
        },
        getDrafts: () => store.waiting,
        getWaitingCount: () => store.waiting.size,
        getBody: (pageId: string) => sessions.get(pageId)?.body ?? INITIAL_BODY,
        subscribe: (pageId: string, listener: () => void) => {
            const session = sessions.get(pageId) ?? open(pageId)
            session.listeners.add(listener)
            return () => {
                session.listeners.delete(listener)
                setTimeout(() => {
                    if (session.listeners.size > 0 || sessions.get(pageId) !== session) return
                    const close = async () => {
                        await session.storing
                        await storeSession(pageId, session)
                        if (session.listeners.size === 0 && sessions.get(pageId) === session) sessions.delete(pageId)
                    }
                    void close()
                })
            }
        },
        setHeld: (pageId: string, isHeld: boolean) => {
            const session = sessions.get(pageId)
            if (session === undefined || (session.held !== null) === isHeld) return
            const held = session.held ?? []
            session.held = isHeld ? [] : null
            receive(session, held)
        },
        retry: (pageId: string) => {
            refusals.delete(pageId)
            const session = sessions.get(pageId)
            if (session !== undefined) show(session, { refusal: null })
            return sync('bodies')
        },
        /** Goes back to what the hub has. */
        discard: async (pageId: string) => {
            await forgetEdits(pageId)
            refusals.delete(pageId)
            await readWaiting()
            const session = sessions.get(pageId)
            if (session !== undefined) await load(pageId, session)
        },
        /** Resolves once the hub has the memo locked. It is an error when it cannot be, with the code of the hub. */
        lock: async (pageId: string, onProgress: (percent: number) => void) => {
            await sync('bodies')
            const waiting = await readEdits(pageId)
            if (waiting.length > 0) throw new ApiError(LOCK_UNSENT_CODE)
            await lockPage(pageId, onProgress).catch((error: unknown) => {
                if (!hasCode(error, LOCKED_CODE)) throw error
            })
            await sync('everything')
        },
        unlock: async (pageId: string, onProgress: (percent: number) => void) => {
            await flush()
            await sync('bodies')
            if ((await readEdits(pageId)).length > 0) throw new ApiError(LOCK_UNSENT_CODE)
            await unlockPage(pageId, onProgress).catch((error: unknown) => {
                if (!hasCode(error, NOT_LOCKED_CODE)) throw error
            })
            await sync('everything')
        },
        stop: () => clearTimeout(store.sendTimer),
    }
}

export type LockedBodyStore = ReturnType<typeof createLockedBodyStore>
