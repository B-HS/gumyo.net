import type { StoredCalendar } from '@entities/memo/calendar/stored-calendar'
import type { MemoSource, MemoView } from '@entities/memo/database/database.schema'
import type { HubValues } from '@entities/memo/database/made-values'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { type BodyEdit, type MemoDatabase, type MemoStructure, sortQueue, type StoredBody, type StoredFile } from '@entities/memo/sync/memo-database'
import type { MemoSettings } from '@entities/memo/settings/settings.schema'
import type { VaultKey } from '@entities/memo/vault/vault.schema'
import type { QueuedOperation } from '@entities/memo/sync/operation.type'

/** Keeps the memos until the page is closed, for a browser that lets a site store nothing. */
export const createMemoryMemoDatabase = (): MemoDatabase => {
    const pages = new Map<string, MemoPage>()
    const sources = new Map<string, MemoSource>()
    const views = new Map<string, MemoView>()
    const queue = new Map<string, QueuedOperation>()
    const bodies = new Map<string, StoredBody>()
    const edits = new Map<number, BodyEdit>()
    const files = new Map<string, StoredFile>()
    const hubValues = new Map<string, HubValues>()
    const progress: {
        cursor: string | null
        lastKey: number
        settings: MemoSettings | null
        vault: readonly VaultKey[] | null
        calendar: StoredCalendar | null
    } = {
        calendar: null,
        cursor: null,
        lastKey: 0,
        settings: null,
        vault: null,
    }

    const readQueue = () => sortQueue([...queue.values()])
    const listFiles = (isWaiting: boolean) =>
        [...files.values()].filter((file) => file.isWaiting === isWaiting).toSorted((left, right) => left.usedAt - right.usedAt)

    const commitStructure = ({ sources: changed = [], views: shown = [], deletedSourceIds = [], deletedViewIds = [] }: Partial<MemoStructure>) => {
        changed.forEach((source) => sources.set(source.id, source))
        shown.forEach((view) => views.set(view.id, view))
        deletedSourceIds.forEach((id) => {
            sources.delete(id)
            hubValues.delete(id)
        })
        deletedViewIds.forEach((id) => views.delete(id))
    }

    return {
        readAll: async () => ({
            pages: [...pages.values()],
            sources: [...sources.values()],
            views: [...views.values()],
            queue: readQueue(),
            cursor: progress.cursor,
            settings: progress.settings,
        }),
        readProgress: async () => ({ queue: readQueue(), cursor: progress.cursor }),
        enqueue: async (added) => added.forEach((queued) => queue.set(queued.id, queued)),
        commitStructure: async (structure) => commitStructure(structure),
        writePage: async (page) => void pages.set(page.id, page),
        commit: async ({ pages: changed, deletedPageIds, cursor, doneIds, settings, ...structure }) => {
            commitStructure(structure)
            changed.forEach((page) => pages.set(page.id, page))
            deletedPageIds.forEach((id) => {
                pages.delete(id)
                bodies.delete(id)
            })
            doneIds.forEach((id) => queue.delete(id))
            progress.cursor = cursor
            progress.settings = settings ?? progress.settings
        },
        readBody: async (pageId) => ({
            body: bodies.get(pageId) ?? null,
            edits: [...edits.values()].filter((edit) => edit.pageId === pageId),
        }),
        measureBodies: async () => [...bodies.values()].map(({ pageId, state }) => ({ pageId, size: state.byteLength })),
        readEdits: async () => [...edits.values()],
        addEdit: async (edit) => {
            progress.lastKey += 1
            edits.set(progress.lastKey, { ...edit, key: progress.lastKey })
            return progress.lastKey
        },
        commitBody: async ({ pageId, change, doneKeys }) => {
            const stored = bodies.get(pageId) ?? null
            const body = change === null ? stored : change(stored)
            if (body !== null) bodies.set(pageId, body)
            doneKeys.forEach((key) => edits.delete(key))
            return body
        },
        writeSettings: async (settings) => {
            progress.settings = settings
        },
        readCalendar: async () => progress.calendar,
        writeCalendar: async (calendar) => {
            progress.calendar = calendar
        },
        readHubValues: async (sourceId) => hubValues.get(sourceId) ?? null,
        writeHubValues: async (sourceId, values) => {
            hubValues.set(sourceId, values)
        },
        readVault: async () => progress.vault,
        writeVault: async (keys) => {
            progress.vault = keys
        },
        readFile: async (id) => files.get(id) ?? null,
        listWaitingFileIds: async () => listFiles(true).map(({ id }) => id),
        writeFile: async (file, limit) => {
            files.set(file.id, file)
            listFiles(false)
                .slice(0, -limit)
                .forEach(({ id }) => files.delete(id))
        },
        removeFile: async (id) => {
            files.delete(id)
        },
        destroy: async () => {
            files.clear()
            pages.clear()
            sources.clear()
            views.clear()
            queue.clear()
            bodies.clear()
            edits.clear()
            hubValues.clear()
            progress.cursor = null
            progress.settings = null
            progress.vault = null
        },
    }
}
