import type { FileApi } from '@entities/memo/file/file.api'
import type { MemoFileInfo, MemoFileKind } from '@entities/memo/file/file.schema'
import { readFileInfo } from '@entities/memo/file/read-file-info'
import type { MemoDatabase, StoredFile } from '@entities/memo/sync/memo-database'
import { seal, unseal } from '@entities/memo/vault/vault-crypto'
import { ApiError, isApiError } from '@shared/api/api-error'
import { BYTES_PER_GIGABYTE, BYTES_PER_MEGABYTE } from '@shared/constants/file-size'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { createTaskQueue } from '@shared/lib/create-task-queue'

export type MemoFileState = {
    /**
     * `waiting` and `sending` are for a file of this device that the hub does not have yet, and `refused` for one that the hub does not take.
     * `arriving` means that another device has not sent it yet, `gone` that nobody has it, and `failed` that it could not be read now.
     */
    status: 'loading' | 'ready' | 'waiting' | 'sending' | 'refused' | 'arriving' | 'gone' | 'failed'
    info: MemoFileInfo | null
    thumbnail: string | null
    /** Shows the content. An address of the hub stops working after some minutes. */
    url: string | null
    percent: number
    /** The code of the hub for what it does not take. */
    refusal: string | null
}

/** What opens a file of a locked memo. The hub has it encrypted and under a name that says nothing. */
export type FileSecret = { pageId: string; key: CryptoKey; info: MemoFileInfo }

export type FileStoreDelays = { retry: readonly number[]; arrival: readonly number[]; close: number }

type FileStoreOptions = {
    api: FileApi
    withDatabase: <Result>(task: (database: MemoDatabase) => Promise<Result>) => Promise<Result>
    /** Sends the files of all tabs in one of them. */
    runExclusively: (task: () => Promise<void>) => Promise<void>
    delays: FileStoreDelays
    onWaitingChange: () => void
    /** Other tabs may show the file as well. */
    onSent: () => void
    onSignedOut: () => void
}

type Session = {
    state: MemoFileState
    listeners: Set<() => void>
    readAt: number
    arrivalCount: number
    timer: ReturnType<typeof setTimeout> | undefined
}

type AddOptions = {
    kind?: MemoFileKind
    lock?: Pick<FileSecret, 'key' | 'pageId'> | null
    /** Of a memo of somebody else, who then has the file. */
    pageId?: string
}

const SENDING_LIMIT = 3
const READING_LIMIT = 4
const STORED_LIMIT = 400
const FILE_MAX_BYTES = BYTES_PER_GIGABYTE
/** Browsers encrypt a file only as a whole, in the memory. */
export const SECRET_FILE_MAX_BYTES = 200 * BYTES_PER_MEGABYTE
const SECRET_NAME = 'locked'
const SECRET_TYPE = 'application/octet-stream'
const PICTURE_KINDS: readonly MemoFileKind[] = ['image', 'scan', 'drawing']
const KEPT_PICTURE_MAX_BYTES = 20 * BYTES_PER_MEGABYTE
const KEPT_FILE_MAX_BYTES = 2 * BYTES_PER_MEGABYTE
const URL_LIFETIME_MS = 240_000
const USE_STEP_MS = 86_400_000
const ATTEMPT_LIMIT = 5
const READY = 'ready'
const OBJECT_URL_PREFIX = 'blob:'
const TOO_LARGE_CODE = 'DRIVE_FILE_TOO_LARGE'
const REFUSED_STATUSES: readonly number[] = [
    HTTP_STATUS.BAD_REQUEST,
    HTTP_STATUS.FORBIDDEN,
    HTTP_STATUS.CONFLICT,
    HTTP_STATUS.PAYLOAD_TOO_LARGE,
    HTTP_STATUS.UNPROCESSABLE_ENTITY,
]

export const INITIAL_FILE: MemoFileState = { status: 'loading', info: null, thumbnail: null, url: null, percent: 0, refusal: null }

const isKept = ({ kind, sizeBytes }: MemoFileInfo) =>
    (sizeBytes ?? Infinity) <= (PICTURE_KINDS.includes(kind) ? KEPT_PICTURE_MAX_BYTES : KEPT_FILE_MAX_BYTES)

/** Encrypts a file for a locked memo. What it is and how it is called goes into the text of the memo. */
export const sealFile = async (blob: Blob, { key, pageId }: Pick<FileSecret, 'key' | 'pageId'>) => {
    const sealed = new Blob([await seal(key, await blob.arrayBuffer(), pageId)], { type: SECRET_TYPE })
    const info: MemoFileInfo = {
        kind: 'file',
        name: SECRET_NAME,
        mimeType: SECRET_TYPE,
        sizeBytes: sealed.size,
        width: null,
        height: null,
        durationMs: null,
    }
    return { blob: sealed, info }
}

const openFile = async (blob: Blob, { key, pageId, info }: FileSecret) =>
    new Blob([await unseal(key, new Uint8Array(await blob.arrayBuffer()), pageId)], { type: info.mimeType ?? '' })

/** A hub that cannot be reached or is busy says nothing about the file. */
const isAboutTheHub = ({ code, status }: ApiError) => code === 'NETWORK' || status === HTTP_STATUS.TOO_MANY_REQUESTS

/**
 * Keeps the files of the memos. A new one is stored on this device, shows at once and goes to the hub when it can be reached.
 * Pictures and small files that were seen stay on this device, so that they are there without a connection.
 */
export const createFileStore = ({ api, withDatabase, runExclusively, delays, onWaitingChange, onSent, onSignedOut }: FileStoreOptions) => {
    const sessions = new Map<string, Session>()
    /** What this browser could not store. It is lost when the page is closed before it was sent. */
    const unstored = new Map<string, StoredFile>()
    const refusals = new Map<string, string>()
    const attempts = new Map<string, number>()
    const secrets = new Map<string, FileSecret>()
    /** Those that somebody waits for, with what tells them whether the hub has the file. */
    const arrivals = new Map<string, (isThere: boolean) => void>()
    const read = createTaskQueue(READING_LIMIT)
    const store: {
        waitingIds: readonly string[]
        isSending: boolean
        isStopped: boolean
        /** The browser may not read the contents itself. It can still show them. */
        isContentClosed: boolean
        failureCount: number
        retryTimer: ReturnType<typeof setTimeout> | undefined
    } = { waitingIds: [], isSending: false, isStopped: false, isContentClosed: false, failureCount: 0, retryTimer: undefined }

    const show = (id: string, changes: Partial<MemoFileState>) => {
        const session = sessions.get(id)
        if (session === undefined) return
        const { url } = session.state
        if (changes.url !== undefined && changes.url !== url && url?.startsWith(OBJECT_URL_PREFIX)) URL.revokeObjectURL(url)
        session.state = { ...session.state, ...changes }
        session.listeners.forEach((listener) => listener())
    }

    const settleArrivals = () => {
        arrivals.forEach((settle, id) => {
            const isRefused = refusals.has(id)
            if (store.waitingIds.includes(id) && !isRefused) return
            arrivals.delete(id)
            settle(!isRefused)
        })
    }

    const readWaiting = async () => {
        const ids = await withDatabase((database) => database.listWaitingFileIds())
        store.waitingIds = [...new Set([...ids, ...unstored.keys()])]
        settleArrivals()
        onWaitingChange()
    }

    const readStoredFile = async (id: string) => unstored.get(id) ?? (await withDatabase((database) => database.readFile(id)))

    const keep = async (file: StoredFile) => {
        try {
            await withDatabase((database) => database.writeFile(file, STORED_LIMIT))
            return true
        } catch (error) {
            console.error('[memo] 파일을 기기에 저장하지 못했다', error)
            return false
        }
    }

    const showStored = async (file: StoredFile) => {
        const secret = secrets.get(file.id)
        const blob = secret === undefined ? file.blob : await openFile(file.blob, secret)
        if (!sessions.has(file.id)) return
        const refusal = refusals.get(file.id) ?? null
        const waitingStatus = refusal === null ? 'waiting' : 'refused'
        const info = secret?.info ?? file.info
        show(file.id, { status: file.isWaiting ? waitingStatus : READY, info, url: URL.createObjectURL(blob), refusal })
        if (!file.isWaiting && file.usedAt < Date.now() - USE_STEP_MS) void keep({ ...file, usedAt: Date.now() })
    }

    const readContent = async (url: string) => {
        if (store.isContentClosed) return null
        try {
            return await api.readContent(url)
        } catch (error) {
            if (isApiError(error)) throw error
            store.isContentClosed = true
            return null
        }
    }

    const pull = async (id: string) => {
        const { url, status, thumbnail, kind, name, mimeType, sizeBytes, width, height, durationMs } = await api.read(id)
        const ownInfo = { kind, name, mimeType, sizeBytes, width, height, durationMs }
        const secret = secrets.get(id)
        const info = secret?.info ?? ownInfo
        const session = sessions.get(id)
        if (session === undefined) return
        if (status !== READY || url === null) {
            show(id, { status: status === null ? 'gone' : 'arriving', info, thumbnail })
            const delay = delays.arrival[session.arrivalCount]
            if (status === null || delay === undefined) return
            session.arrivalCount += 1
            session.timer = setTimeout(() => void load(id), delay)
            return
        }

        session.readAt = Date.now()
        const blob = secret !== undefined || isKept(info) ? await readContent(url) : null
        if (blob === null && secret !== undefined) throw new Error('a locked file can only be shown when its content can be read')
        if (blob === null) {
            show(id, { status: READY, info, thumbnail, url })
            return
        }
        const shown = secret === undefined ? blob : await openFile(blob, secret)
        show(id, { status: READY, info, thumbnail, url: URL.createObjectURL(shown) })
        if (isKept(info)) await keep({ id, blob, info: ownInfo, usedAt: Date.now(), isWaiting: false })
    }

    const load = async (id: string): Promise<void> => {
        try {
            const stored = await readStoredFile(id)
            if (stored === null) await read(() => (sessions.has(id) ? pull(id) : Promise.resolve()))
            else await showStored(stored)
        } catch (error) {
            if (!isApiError(error)) console.error('[memo] 파일을 읽지 못했다', error)
            const isGone = isApiError(error) && error.status === HTTP_STATUS.NOT_FOUND
            show(id, { status: isGone ? 'gone' : 'failed' })
        }
    }

    const finish = async (file: StoredFile) => {
        unstored.delete(file.id)
        attempts.delete(file.id)
        if (!isKept(file.info) || !(await keep({ ...file, usedAt: Date.now(), isWaiting: false })))
            await withDatabase((database) => database.removeFile(file.id))
        show(file.id, { status: READY, percent: 0 })
        onSent()
    }

    const refuse = (id: string, code: string) => {
        refusals.set(id, code)
        show(id, { status: 'refused', refusal: code, percent: 0 })
        settleArrivals()
    }

    /** Returns whether the next files can go on. */
    const send = async (id: string) => {
        const file = await readStoredFile(id)
        if (file === null || !file.isWaiting) return true
        show(id, { status: 'sending', percent: 0 })
        try {
            await api.send({ id, blob: file.blob, info: file.info, pageId: file.pageId, onProgress: (percent) => show(id, { percent }) })
            await finish(file)
            return true
        } catch (error) {
            show(id, { status: 'waiting', percent: 0 })
            if (!isApiError(error)) throw error
            if (error.status === HTTP_STATUS.UNAUTHORIZED) {
                onSignedOut()
                return false
            }
            const attemptCount = (attempts.get(id) ?? 0) + (isAboutTheHub(error) ? 0 : 1)
            attempts.set(id, attemptCount)
            if (!REFUSED_STATUSES.includes(error.status) && attemptCount < ATTEMPT_LIMIT) return false
            refuse(id, error.code)
            return true
        }
    }

    const listSendable = () => store.waitingIds.filter((id) => !refusals.has(id))

    /** Sends a few files at a time until none is left. Returns whether every one that can go has gone. */
    const sendUntilDone = async (): Promise<boolean> => {
        await readWaiting()
        const ids = listSendable()
        if (ids.length === 0) return true
        const queue = createTaskQueue(SENDING_LIMIT)
        const progress = { canGoOn: true }
        await Promise.all(
            ids.map((id) =>
                queue(async () => {
                    if (progress.canGoOn && !store.isStopped) progress.canGoOn = await send(id)
                }),
            ),
        )
        return progress.canGoOn && !store.isStopped ? sendUntilDone() : false
    }

    const sendAll = async () => {
        clearTimeout(store.retryTimer)
        if (store.isSending || store.isStopped) return
        store.isSending = true
        const progress = { isDone: false }
        try {
            await runExclusively(async () => {
                progress.isDone = await sendUntilDone()
            })
        } catch (error) {
            console.error('[memo] 파일을 보내지 못했다', error)
        } finally {
            store.isSending = false
        }
        if (progress.isDone || store.isStopped) {
            store.failureCount = 0
            return
        }
        store.retryTimer = setTimeout(() => void sendAll(), delays.retry[Math.min(store.failureCount, delays.retry.length - 1)])
        store.failureCount += 1
    }

    const open = (id: string) => {
        const session: Session = { state: INITIAL_FILE, listeners: new Set(), readAt: 0, arrivalCount: 0, timer: undefined }
        sessions.set(id, session)
        void load(id)
        return session
    }

    const close = (id: string, session: Session) => {
        if (session.listeners.size > 0 || sessions.get(id) !== session) return
        clearTimeout(session.timer)
        sessions.delete(id)
        if (session.state.url?.startsWith(OBJECT_URL_PREFIX)) URL.revokeObjectURL(session.state.url)
    }

    const hasOldUrl = ({ state: { url }, readAt }: Session) =>
        url !== null && !url.startsWith(OBJECT_URL_PREFIX) && readAt < Date.now() - URL_LIFETIME_MS

    const loadAgain = (id: string) => {
        const session = sessions.get(id)
        if (session !== undefined) session.arrivalCount = 0
        return load(id)
    }

    const readContentOf = async (id: string) => {
        const stored = await readStoredFile(id)
        if (stored !== null) return stored.blob
        const { url } = await api.read(id)
        if (url === null) throw new ApiError('NOT_FOUND')
        return api.readContent(url)
    }

    return {
        /** Takes files of the user and returns their ids for the text. They do not wait for the hub. For a locked memo `lock` encrypts them first. */
        add: async (files: readonly File[], { kind, lock = null, pageId }: AddOptions = {}) => {
            const tooLarge = files.some(({ size }) => size > (lock === null ? FILE_MAX_BYTES : SECRET_FILE_MAX_BYTES))
            if (tooLarge) throw new ApiError(TOO_LARGE_CODE)
            const added: { id: string; info: MemoFileInfo }[] = []
            for (const file of files) {
                const info = await readFileInfo(file, kind)
                const id = crypto.randomUUID()
                if (lock !== null) secrets.set(id, { ...lock, info })
                const content = lock === null ? { blob: file, info } : await sealFile(file, lock)
                const stored = { id, ...content, usedAt: Date.now(), isWaiting: true, pageId }
                if (!(await keep(stored))) unstored.set(id, stored)
                added.push({ id, info })
            }
            await readWaiting()
            void sendAll()
            return added
        },
        /** Resolves to `true` as soon as the hub has the file, and to `false` when it does not take it. */
        waitForArrival: (id: string) =>
            new Promise<boolean>((resolve) => {
                arrivals.set(id, resolve)
                settleArrivals()
            }),
        getFile: (id: string) => sessions.get(id)?.state ?? INITIAL_FILE,
        /** Reads the file when the first one listens, and keeps it for a while after the last one left. */
        subscribe: (id: string, listener: () => void) => {
            const session = sessions.get(id) ?? open(id)
            session.listeners.add(listener)
            if (hasOldUrl(session)) void load(id)
            return () => {
                session.listeners.delete(listener)
                setTimeout(() => close(id, session), delays.close)
            }
        },
        /** Reads the file again, as when its address has stopped working. */
        reload: loadAgain,
        /** The content itself, for a download or to go on with a drawing. */
        readContent: async (id: string) => {
            const secret = secrets.get(id)
            const content = await readContentOf(id)
            return secret === undefined ? content : openFile(content, secret)
        },
        /** What the hub and this device say of a file. */
        readInfo: async (id: string): Promise<MemoFileInfo> => {
            const stored = await readStoredFile(id)
            if (stored !== null) return stored.info
            const { kind, name, mimeType, sizeBytes, width, height, durationMs } = await api.read(id)
            return { kind, name, mimeType, sizeBytes, width, height, durationMs }
        },
        /** Lets the files of a locked memo be shown while the memo is open. */
        addSecrets: (added: ReadonlyMap<string, FileSecret>) => {
            const unknownIds = [...added.keys()].filter((id) => !secrets.has(id))
            added.forEach((secret, id) => secrets.set(id, secret))
            unknownIds.filter((id) => sessions.has(id)).forEach((id) => void loadAgain(id))
        },
        /** Forgets how the files of locked memos are opened, and what was shown of them. */
        dropSecrets: () => {
            secrets.forEach((_secret, id) => show(id, INITIAL_FILE))
            secrets.clear()
        },
        /** Deletes the copies of this device that the hub has as well. */
        forgetCopies: async (ids: readonly string[]) => {
            for (const id of ids) if (!store.waitingIds.includes(id)) await withDatabase((database) => database.removeFile(id))
        },
        sendAll,
        /** Sends a file once more that the hub did not take. */
        retry: (id: string) => {
            refusals.delete(id)
            attempts.delete(id)
            show(id, { status: 'waiting', refusal: null })
            return sendAll()
        },
        /** Forgets a file that the hub does not have. */
        discard: async (id: string) => {
            refusals.delete(id)
            unstored.delete(id)
            await withDatabase((database) => database.removeFile(id))
            await readWaiting()
        },
        /** Looks again for what could not be read, and sends what waits. */
        wake: () => {
            sessions.forEach(({ state: { status } }, id) => {
                if (status === 'failed' || status === 'arriving') void loadAgain(id)
            })
            return sendAll()
        },
        /** Reads what another tab has stored or sent. */
        readStored: async () => {
            await readWaiting()
            sessions.forEach(({ state: { status } }, id) => {
                if (status === 'waiting' && !store.waitingIds.includes(id)) show(id, { status: READY })
            })
        },
        getWaitingCount: () => store.waitingIds.length,
        start: () => {
            store.isStopped = false
        },
        stop: () => {
            store.isStopped = true
            clearTimeout(store.retryTimer)
            sessions.forEach(({ timer }) => clearTimeout(timer))
        },
    }
}

export type FileStore = ReturnType<typeof createFileStore>
