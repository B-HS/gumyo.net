import * as Y from 'yjs'
import type { BodyApi } from '@entities/memo/body/body.api'
import { BODY_SCHEMA_VERSION, mergeBody, readBodySnippet, readBodyTags } from '@entities/memo/body/body-document'
import type { LiveEvent } from '@entities/memo/live/live.type'
import type { BodyEdit, MemoDatabase, StoredBody } from '@entities/memo/sync/memo-database'
import { isApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'

export type MemoBody = {
    /**
     * `missing` means that this device has no copy and could not get one. `outdated` means that the hub has a kind of block that this screen does not know.
     * `locked` means that the password is needed first.
     */
    status: 'loading' | 'ready' | 'missing' | 'outdated' | 'locked'
    document: Y.Doc | null
    /** The code of the hub for what it does not take. The edits wait on this device until the user tries again or gives them up. */
    refusal: string | null
}

/** What the lists show of a memo while the hub does not have its last edit. */
export type BodyDraft = { changedAt: string; snippet: string; tags?: readonly string[] }

export type BodyStoreDelays = {
    /** After the last keystroke. */
    send: number
    /** After the first keystroke that was not sent. */
    sendAtMost: number
    /** After the last keystroke. The hub needs some seconds to make the snippet of a body. */
    settle: number
    version: number
    /** Between two bodies that are only read to be there without a connection. */
    keep: number
}

type BodyStoreOptions = {
    api: BodyApi
    withDatabase: <Result>(task: (database: MemoDatabase) => Promise<Result>) => Promise<Result>
    delays: BodyStoreDelays
    /** The revision of the body on the hub, as the page tells it. 0 means that nobody has written anything. */
    getRevision: (pageId: string) => number
    /** The texts of locked memos are kept elsewhere. */
    isLocked: (pageId: string) => boolean
    /** Sends the edits, and with `everything` also reads what is new. */
    sync: (scope: 'bodies' | 'everything') => Promise<void>
    tellTabs: (pageId: string, update: Uint8Array) => void
    onDraftsChange: () => void
    onOpenChange: (pageIds: readonly string[]) => void
    /** The hub has an edit of this tab under this number. */
    onSent: (seq: number, pageId: string) => void
    onRefused: (codes: readonly string[]) => void
}

type Session = {
    body: MemoBody
    document: Y.Doc
    listeners: Set<() => void>
    revision: number
    unstored: Uint8Array[]
    isStoring: boolean
    /** While the user composes a character, what comes from elsewhere has to wait. It would break the character apart. */
    held: Uint8Array[] | null
    isVersionDue: boolean
    versionTimer: ReturnType<typeof setTimeout> | undefined
}

const RECEIVED = 'received'
const ISO_MINUTE_LENGTH = 16
/** The hub takes 1 MiB, and base64 makes a third more of it. */
const UPDATE_MAX_BYTES = 700_000
const BEHIND_CODE = 'MEMO_DOCUMENT_BEHIND'
const OUTDATED_CODE = 'MEMO_CLIENT_OUTDATED'
const REFUSED_STATUSES: readonly number[] = [
    HTTP_STATUS.BAD_REQUEST,
    HTTP_STATUS.FORBIDDEN,
    HTTP_STATUS.CONFLICT,
    HTTP_STATUS.PAYLOAD_TOO_LARGE,
    HTTP_STATUS.UNPROCESSABLE_ENTITY,
]

export const INITIAL_BODY: MemoBody = { status: 'loading', document: null, refusal: null }

type LiveDocument = Omit<Extract<LiveEvent, { type: 'document' }>, 'type'>

const wait = (delay: number) => new Promise((resolve) => setTimeout(resolve, delay))

/** What is stored of a memo that was locked before cannot be read here. */
const findReadable = (body: StoredBody | null) => (body?.encryption === undefined ? body : null)

const isRefusal = (error: unknown) => isApiError(error) && REFUSED_STATUSES.includes(error.status)

/** Keeps edits together as long as the hub can take them in one request. */
const splitEdits = (edits: readonly BodyEdit[]) =>
    edits.reduce<BodyEdit[][]>((parts, edit) => {
        const last = parts.at(-1)
        const size = last?.reduce((sum, { update }) => sum + update.length, 0) ?? Infinity
        return last === undefined || size + edit.update.length > UPDATE_MAX_BYTES ? [...parts, [edit]] : [...parts.slice(0, -1), [...last, edit]]
    }, [])

/**
 * Keeps the bodies of the memos that are open, and the edits of all bodies until the hub has them.
 * An edit is stored on this device before it is sent. The tab that syncs sends the edits of every tab.
 */
export const createBodyStore = ({
    api,
    withDatabase,
    delays,
    getRevision,
    isLocked,
    sync,
    tellTabs,
    onDraftsChange,
    onOpenChange,
    onSent,
    onRefused,
}: BodyStoreOptions) => {
    const sessions = new Map<string, Session>()
    const refusals = new Map<string, string>()
    const outdatedIds = new Set<string>()
    /** The revisions that this device was seen to have. */
    const keptRevisions = new Map<string, number>()
    const store: {
        waiting: ReadonlyMap<string, BodyDraft>
        /** Sent, but the lists of the hub do not show it yet. */
        sent: ReadonlyMap<string, BodyDraft>
        isSettling: boolean
        isKeeping: boolean
        firstUnsentAt: number | null
        sendTimer: ReturnType<typeof setTimeout> | undefined
        settleTimer: ReturnType<typeof setTimeout> | undefined
    } = {
        waiting: new Map(),
        sent: new Map(),
        isSettling: false,
        isKeeping: false,
        firstUnsentAt: null,
        sendTimer: undefined,
        settleTimer: undefined,
    }

    const show = (session: Session, changes: Partial<MemoBody>) => {
        session.body = { ...session.body, ...changes }
        session.listeners.forEach((listener) => listener())
    }

    const receive = (session: Session, updates: readonly Uint8Array[]) => {
        if (session.held !== null) session.held = [...session.held, ...updates]
        else updates.forEach((update) => Y.applyUpdate(session.document, update, RECEIVED))
    }

    const setWaiting = (edits: readonly BodyEdit[]) => {
        const waiting = new Map(edits.map(({ pageId, changedAt, snippet, tags }) => [pageId, { changedAt, snippet, tags }] as const))
        const done = [...store.waiting].filter(([pageId]) => !waiting.has(pageId))
        store.sent = new Map([...store.sent, ...done])
        store.waiting = waiting
        onDraftsChange()
    }

    const readEdits = async () => {
        const edits = await withDatabase((database) => database.readEdits())
        return edits.filter(({ pageId, sealed }) => sealed === undefined && !isLocked(pageId))
    }

    const readWaiting = async () => setWaiting(await readEdits())

    /** What this device has of a memo, without what only the password opens. */
    const readBody = async (pageId: string) => {
        const { body, edits } = await withDatabase((database) => database.readBody(pageId))
        return { body: findReadable(body), edits: edits.filter(({ sealed }) => sealed === undefined) }
    }

    const showSending = (pageId: string, draft: BodyDraft) => {
        const last = store.waiting.get(pageId)
        store.waiting = new Map([...store.waiting, [pageId, draft]])
        const isShown =
            last?.snippet === draft.snippet &&
            String(last.tags) === String(draft.tags) &&
            last.changedAt.slice(0, ISO_MINUTE_LENGTH) === draft.changedAt.slice(0, ISO_MINUTE_LENGTH)
        if (!isShown) onDraftsChange()
    }

    const sendSoon = () => {
        const now = Date.now()
        store.firstUnsentAt ??= now
        clearTimeout(store.sendTimer)
        clearTimeout(store.settleTimer)
        const delay = Math.min(delays.send, Math.max(0, store.firstUnsentAt + delays.sendAtMost - now))
        store.sendTimer = setTimeout(() => void sync('bodies'), delay)
        store.settleTimer = setTimeout(() => {
            store.settleTimer = undefined
            store.isSettling = true
            void sync('everything')
        }, delays.settle)
    }

    const storeEdits = async (pageId: string, session: Session): Promise<void> => {
        const update = Y.mergeUpdates(session.unstored)
        session.unstored = []
        const draft = { changedAt: new Date().toISOString(), snippet: readBodySnippet(session.document), tags: readBodyTags(session.document) }
        try {
            await withDatabase((database) => database.addEdit({ pageId, update, ...draft }))
        } catch (error) {
            console.error('[memo] 쓴 글을 기기에 저장하지 못했다', error)
        }
        tellTabs(pageId, update)
        showSending(pageId, draft)
        sendSoon()
        if (session.unstored.length > 0) await storeEdits(pageId, session)
    }

    const leaveVersion = async (pageId: string, session: Session) => {
        clearTimeout(session.versionTimer)
        if (!session.isVersionDue) return
        session.isVersionDue = false
        await sync('bodies')
        if (store.waiting.has(pageId)) {
            session.isVersionDue = true
            return
        }
        try {
            await api.leaveVersion(pageId)
        } catch (error) {
            console.error('[memo] 버전을 남기지 못했다', error)
        }
    }

    const listen = (pageId: string, session: Session) =>
        session.document.on('update', (update: Uint8Array, origin: unknown) => {
            if (origin === RECEIVED) return
            session.isVersionDue = true
            clearTimeout(session.versionTimer)
            session.versionTimer = setTimeout(() => void leaveVersion(pageId, session), delays.version)
            session.unstored = [...session.unstored, update]
            if (session.isStoring) return
            session.isStoring = true
            void storeEdits(pageId, session).finally(() => {
                session.isStoring = false
            })
        })

    /** Reads what the hub has and this device does not. Returns `null` when the hub has more than this screen knows. */
    const pull = async (pageId: string) => {
        const { body: known } = await readBody(pageId)
        const answer = await api.read(pageId, known === null ? null : Y.encodeStateVectorFromUpdate(known.state))
        const session = sessions.get(pageId)
        if (answer.schemaVersion > BODY_SCHEMA_VERSION) {
            outdatedIds.add(pageId)
            if (session !== undefined) show(session, { status: 'outdated' })
            return null
        }

        const body = await withDatabase((database) =>
            database.commitBody({
                pageId,
                doneKeys: [],
                change: (found) => {
                    const stored = findReadable(found)
                    return {
                        pageId,
                        state: mergeBody([...(stored === null ? [] : [stored.state]), answer.update]),
                        revision: Math.max(stored?.revision ?? 0, answer.revision),
                    }
                },
            }),
        )
        if (session !== undefined) {
            receive(session, [answer.update])
            session.revision = Math.max(session.revision, answer.revision)
            show(session, { status: 'ready' })
        }
        return { answer, state: body?.state ?? answer.update }
    }

    const load = async (pageId: string, session: Session) => {
        const { body, edits } = await readBody(pageId)
        if (sessions.get(pageId) !== session) return

        receive(session, [...(body === null ? [] : [body.state]), ...edits.map(({ update }) => update)])
        session.revision = body?.revision ?? 0
        const revision = getRevision(pageId)
        if (body !== null || revision === 0) show(session, { status: 'ready' })
        if (revision <= session.revision) return

        try {
            await pull(pageId)
        } catch (error) {
            if (!isApiError(error)) console.error('[memo] 본문을 받지 못했다', error)
            if (session.body.status === 'loading') show(session, { status: 'missing' })
        }
    }

    const open = (pageId: string) => {
        const document = new Y.Doc()
        const session: Session = {
            body: { status: outdatedIds.has(pageId) ? 'outdated' : 'loading', document, refusal: refusals.get(pageId) ?? null },
            document,
            listeners: new Set(),
            revision: 0,
            unstored: [],
            isStoring: false,
            held: null,
            isVersionDue: false,
            versionTimer: undefined,
        }
        sessions.set(pageId, session)
        onOpenChange([...sessions.keys()])
        listen(pageId, session)
        if (!outdatedIds.has(pageId))
            load(pageId, session).catch((error: unknown) => {
                console.error('[memo] 기기에 둔 본문을 읽지 못했다', error)
                show(session, { status: 'missing' })
            })
        return session
    }

    const refuse = (pageId: string, code: string) => {
        if (code === OUTDATED_CODE) outdatedIds.add(pageId)
        refusals.set(pageId, code)
        const session = sessions.get(pageId)
        if (session !== undefined) show(session, code === OUTDATED_CODE ? { status: 'outdated', refusal: code } : { refusal: code })
    }

    const add = async (pageId: string, update: Uint8Array, doneKeys: readonly number[]) => {
        const receipt = await api.add(pageId, update)
        onSent(receipt.seq, pageId)
        const change = (found: StoredBody | null) => {
            const stored = findReadable(found)
            const revision = stored?.revision ?? 0
            return {
                pageId,
                state: mergeBody([...(stored === null ? [] : [stored.state]), update]),
                revision: receipt.revision === revision + 1 ? receipt.revision : revision,
            }
        }
        const body = await withDatabase((database) => database.commitBody({ pageId, change, doneKeys }))
        const session = sessions.get(pageId)
        if (session !== undefined && body !== null) session.revision = Math.max(session.revision, body.revision)
        if (session !== undefined && receipt.revision > session.revision) await pull(pageId)
    }

    /** Sends everything that the hub lacks, for a hub that was set back to an older copy. */
    const addAll = async (pageId: string, edits: readonly BodyEdit[]) => {
        const pulled = await pull(pageId)
        if (pulled === null) return
        const everything = mergeBody([pulled.state, ...edits.map(({ update }) => update)])
        await add(
            pageId,
            Y.diffUpdate(everything, pulled.answer.stateVector),
            edits.map(({ key }) => key),
        )
    }

    const send = async (pageId: string, edits: readonly BodyEdit[]) => {
        const sendParts = async () => {
            for (const part of splitEdits(edits))
                await add(
                    pageId,
                    Y.mergeUpdates(part.map(({ update }) => update)),
                    part.map(({ key }) => key),
                )
        }

        try {
            try {
                await sendParts()
            } catch (error) {
                if (!isApiError(error) || error.code !== BEHIND_CODE) throw error
                const { edits: left } = await readBody(pageId)
                await addAll(pageId, left)
            }
        } catch (error) {
            if (!isApiError(error)) throw error
            if (error.status === HTTP_STATUS.NOT_FOUND) {
                await withDatabase((database) => database.commitBody({ pageId, change: null, doneKeys: edits.map(({ key }) => key) }))
                onRefused([error.code])
                return
            }
            if (!isRefusal(error)) throw error
            refuse(pageId, error.code)
        }
    }

    return {
        /** Sends the edits of all bodies. Run it in one tab at a time, after the pages that they belong to were sent. */
        sendAll: async () => {
            store.firstUnsentAt = null
            const edits = await readEdits()
            const byPage = Map.groupBy(edits, ({ pageId }) => pageId)
            for (const [pageId, pageEdits] of byPage) if (!refusals.has(pageId) && !outdatedIds.has(pageId)) await send(pageId, pageEdits)
            if (edits.length > 0 || store.waiting.size > 0) await readWaiting()
            return edits.length > 0
        },
        /** Brings the open bodies up to date with their pages. */
        catchUp: async () => {
            for (const [pageId, session] of sessions) {
                const { body, revision } = session
                if (isLocked(pageId)) continue
                if (body.status !== 'missing' && (body.status === 'outdated' || getRevision(pageId) <= revision)) continue
                try {
                    await pull(pageId)
                } catch (error) {
                    if (!isRefusal(error) && !(isApiError(error) && error.status === HTTP_STATUS.NOT_FOUND)) throw error
                    if (body.status !== 'ready') show(session, { status: 'missing' })
                }
            }
            if (!store.isSettling) return
            store.isSettling = false
            store.sent = new Map()
            onDraftsChange()
        },
        /** Takes what the hub tells at once about an open body. After a gap it asks for what is missing. */
        receiveLive: async ({ pageId, revision, schemaVersion, update }: LiveDocument) => {
            const session = sessions.get(pageId)
            if (session === undefined || session.body.status !== 'ready' || revision <= session.revision) return
            try {
                if (revision > session.revision + 1 || (schemaVersion ?? BODY_SCHEMA_VERSION) > BODY_SCHEMA_VERSION) {
                    await pull(pageId)
                    return
                }
                session.revision = revision
                receive(session, [update])
                const change = (found: StoredBody | null) => {
                    const stored = findReadable(found)
                    return {
                        pageId,
                        state: mergeBody([...(stored === null ? [] : [stored.state]), update]),
                        revision: revision === (stored?.revision ?? 0) + 1 ? revision : (stored?.revision ?? 0),
                    }
                }
                await withDatabase((database) => database.commitBody({ pageId, change, doneKeys: [] }))
            } catch (error) {
                if (!isApiError(error)) console.error('[memo] 다른 기기에서 쓴 글을 저장하지 못했다', error)
            }
        },
        /** Reads the bodies that this device lacks, one after the other, so that they open without a connection. */
        keep: async (pageIds: readonly string[], canGoOn: () => boolean) => {
            if (store.isKeeping) return
            store.isKeeping = true
            const isKept = (pageId: string) => isLocked(pageId) || outdatedIds.has(pageId) || (keptRevisions.get(pageId) ?? 0) >= getRevision(pageId)
            try {
                for (const pageId of pageIds) {
                    if (isKept(pageId)) continue
                    const { body } = await readBody(pageId)
                    keptRevisions.set(pageId, body?.revision ?? 0)
                    if (isKept(pageId)) continue
                    if (!canGoOn()) return
                    try {
                        const pulled = await pull(pageId)
                        keptRevisions.set(pageId, pulled?.answer.revision ?? 0)
                    } catch (error) {
                        if (!isApiError(error) || error.status !== HTTP_STATUS.NOT_FOUND) throw error
                    }
                    await wait(delays.keep)
                }
            } catch (error) {
                if (!isApiError(error)) console.error('[memo] 본문을 미리 받지 못했다', error)
            } finally {
                store.isKeeping = false
            }
        },
        /** Whether the user has written something in the last seconds. What is new is read when they pause. */
        isWriting: () => store.settleTimer !== undefined,
        /** Reads what another tab has stored. */
        readStored: async () => {
            await readWaiting()
            for (const [pageId, session] of sessions) {
                const { body } = await readBody(pageId)
                if (body === null || body.revision <= session.revision) continue
                receive(session, [body.state])
                session.revision = body.revision
                if (session.body.status !== 'outdated') show(session, { status: 'ready' })
            }
        },
        receiveEdit: (pageId: string, update: Uint8Array) => {
            const session = sessions.get(pageId)
            if (session !== undefined) receive(session, [update])
        },
        getDrafts: (): ReadonlyMap<string, BodyDraft> => new Map([...store.sent, ...store.waiting]),
        getWaitingCount: () => store.waiting.size,
        getBody: (pageId: string) => sessions.get(pageId)?.body ?? INITIAL_BODY,
        /** Keeps the body open as long as someone listens. What closes it also leaves a version. A listener may come back at once, as React does. */
        subscribe: (pageId: string, listener: () => void) => {
            const session = sessions.get(pageId) ?? open(pageId)
            session.listeners.add(listener)
            return () => {
                session.listeners.delete(listener)
                setTimeout(() => {
                    const current = sessions.get(pageId)
                    if (session.listeners.size > 0 || current?.listeners !== session.listeners) return
                    sessions.delete(pageId)
                    onOpenChange([...sessions.keys()])
                    void leaveVersion(pageId, current)
                })
            }
        },
        /** Keeps back what comes from elsewhere, or lets it in. */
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
            const { edits } = await readBody(pageId)
            await withDatabase((database) => database.commitBody({ pageId, change: null, doneKeys: edits.map(({ key }) => key) }))
            refusals.delete(pageId)
            await readWaiting()
            const session = sessions.get(pageId)
            if (session === undefined) return
            session.document.destroy()
            clearTimeout(session.versionTimer)
            const { listeners } = session
            const next = open(pageId)
            next.listeners = listeners
            show(next, {})
        },
        leaveVersions: () => Promise.all([...sessions].map(([pageId, session]) => leaveVersion(pageId, session))),
        stop: () => {
            clearTimeout(store.sendTimer)
            clearTimeout(store.settleTimer)
            store.settleTimer = undefined
            sessions.forEach(({ versionTimer }) => clearTimeout(versionTimer))
        },
    }
}

export type BodyStore = ReturnType<typeof createBodyStore>
