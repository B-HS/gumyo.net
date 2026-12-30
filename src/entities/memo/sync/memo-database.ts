import type { StoredCalendar } from '@entities/memo/calendar/stored-calendar'
import type { MemoSource, MemoView } from '@entities/memo/database/database.schema'
import type { HubValues } from '@entities/memo/database/made-values'
import type { MemoFileInfo } from '@entities/memo/file/file.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'
import type { MemoSettings } from '@entities/memo/settings/settings.schema'
import type { MemoEncryption, VaultKey } from '@entities/memo/vault/vault.schema'
import type { QueuedOperation } from '@entities/memo/sync/operation.type'

/** How the databases are made, and how they show their rows. */
export type MemoStructure = {
    sources: readonly MemoSource[]
    views: readonly MemoView[]
    deletedSourceIds: readonly string[]
    deletedViewIds: readonly string[]
}

export type MemoCommit = Partial<MemoStructure> & {
    pages: readonly MemoPage[]
    deletedPageIds: readonly string[]
    /** Where the next request for changes goes on. `null` while a first read is not complete. */
    cursor: string | null
    /** Changes that the hub has answered. */
    doneIds: readonly string[]
    /** Missing when they have not changed. */
    settings?: MemoSettings
}

/** A body as the hub has it. With `encryption` nobody can read the `state` without the password. */
export type StoredBody = { pageId: string; state: Uint8Array; revision: number; encryption?: MemoEncryption }

export type BodySize = { pageId: string; size: number }

/** Of an edit of a locked memo. It is the whole text, made from what the hub had at `revision`. */
export type SealedEdit = { encryption: MemoEncryption; revision: number; fileIds: readonly string[] }

/** What was written into a body and may not be on the hub yet. */
export type BodyEdit = {
    key: number
    pageId: string
    update: Uint8Array
    changedAt: string
    snippet: string
    /** Missing on those that an earlier version of the app has stored. */
    tags?: readonly string[]
    /** Missing on those that can be read. */
    sealed?: SealedEdit
}

export type BodyCommit = {
    pageId: string
    /** Gets what is stored at that moment, so that two tabs never overwrite each other. `null` leaves it as it is. */
    change: ((body: StoredBody | null) => StoredBody) | null
    /** Edits that the hub has, or that were given up. */
    doneKeys: readonly number[]
}

/** The content of a file. While it is waiting, no other place has it. `pageId` is for one that goes to the owner of that page. */
export type StoredFile = { id: string; blob: Blob; info: MemoFileInfo; usedAt: number; isWaiting: boolean; pageId?: string }

/** What this device keeps for one user. */
export type MemoDatabase = {
    readAll: () => Promise<{
        pages: MemoPage[]
        sources: MemoSource[]
        views: MemoView[]
        queue: QueuedOperation[]
        cursor: string | null
        settings: MemoSettings | null
    }>
    readProgress: () => Promise<{ queue: QueuedOperation[]; cursor: string | null }>
    enqueue: (queue: readonly QueuedOperation[]) => Promise<void>
    commit: (commit: MemoCommit) => Promise<void>
    /** For what a page is to the user alone, which is no change of the page. */
    writePage: (page: MemoPage) => Promise<void>
    /** For what the hub answers to a change of a database, which comes outside of the other changes. */
    commitStructure: (structure: MemoStructure) => Promise<void>
    readBody: (pageId: string) => Promise<{ body: StoredBody | null; edits: BodyEdit[] }>
    /** Which memos are here with their text, and how many bytes that takes. */
    measureBodies: () => Promise<readonly BodySize[]>
    /** The edits of all bodies in the order they were made. */
    readEdits: () => Promise<BodyEdit[]>
    /** Returns the key of the edit. */
    addEdit: (edit: Omit<BodyEdit, 'key'>) => Promise<number>
    /** Returns the body as it is afterwards. */
    commitBody: (commit: BodyCommit) => Promise<StoredBody | null>
    writeSettings: (settings: MemoSettings) => Promise<void>
    /** The wrapped keys of the locked memos. */
    readVault: () => Promise<readonly VaultKey[] | null>
    writeVault: (keys: readonly VaultKey[]) => Promise<void>
    /** What was last seen of the calendar. */
    readCalendar: () => Promise<StoredCalendar | null>
    writeCalendar: (calendar: StoredCalendar) => Promise<void>
    /** What the hub has last worked out for the rows of a source. It goes with the source. */
    readHubValues: (sourceId: string) => Promise<HubValues | null>
    writeHubValues: (sourceId: string, values: HubValues) => Promise<void>
    readFile: (id: string) => Promise<StoredFile | null>
    /** The files that the hub does not have yet, the oldest first. */
    listWaitingFileIds: () => Promise<string[]>
    /** Keeps at most `limit` files besides those that wait, and forgets those that were not used for the longest time. */
    writeFile: (file: StoredFile, limit: number) => Promise<void>
    removeFile: (id: string) => Promise<void>
    /** Deletes everything. The database cannot be used afterwards. */
    destroy: () => Promise<void>
}

export const sortQueue = (queue: readonly QueuedOperation[]) => queue.toSorted((left, right) => left.order - right.order)
