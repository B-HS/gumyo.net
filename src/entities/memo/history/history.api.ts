import { z } from 'zod'
import { historyEntrySchema, memoVersionSchema } from '@entities/memo/history/history.schema'
import { countSchema, createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'
import { fromBase64 } from '@shared/memo/lib/base64'

const PAGE_SIZE = 50
/** Restoring reads and writes the whole text on the hub. */
const TIMEOUT_MS = 30_000

const historySchema = createApiDataSchema(z.object({ items: z.array(historyEntrySchema), nextCursor: z.string().nullable() }))
const versionSchema = createApiDataSchema(memoVersionSchema)
const versionDetailSchema = createApiDataSchema(memoVersionSchema.extend({ schemaVersion: countSchema, update: z.string().transform(fromBase64) }))
const nothingSchema = createApiDataSchema(z.unknown())

const createUrl = (pageId: string, path: string, query?: Parameters<typeof createHubUrl>[1]) =>
    createHubUrl(`/api/memo/pages/${encodeURIComponent(pageId)}/${path}`, query)
const createVersionPath = (versionId: string) => `versions/${encodeURIComponent(versionId)}`

export const historyApi = {
    /** What was done with a page and its versions, the newest first. */
    read: (pageId: string, cursor: string, signal?: AbortSignal) =>
        clientFetch(createUrl(pageId, 'history', { cursor: cursor || undefined, limit: PAGE_SIZE }), historySchema, { signal }),
    readVersion: (pageId: string, versionId: string, signal?: AbortSignal) =>
        clientFetch(createUrl(pageId, createVersionPath(versionId)), versionDetailSchema, { signal }),
    /** Keeps the page as it is now under a name. Such a version is never deleted by itself. */
    keep: (pageId: string, name: string) => clientFetch(createUrl(pageId, 'versions'), versionSchema, { method: 'POST', body: { name } }),
    rename: (pageId: string, versionId: string, name: string | null) =>
        clientFetch(createUrl(pageId, createVersionPath(versionId)), versionSchema, { method: 'PATCH', body: { name } }),
    remove: (pageId: string, versionId: string) => clientFetch(createUrl(pageId, createVersionPath(versionId)), nothingSchema, { method: 'DELETE' }),
    /** The hub leaves a version of what is there now first, so this can be taken back as well. */
    restore: (pageId: string, versionId: string) =>
        clientFetch(createUrl(pageId, `${createVersionPath(versionId)}/restore`), nothingSchema, {
            method: 'POST',
            body: { id: crypto.randomUUID() },
            signal: AbortSignal.timeout(TIMEOUT_MS),
        }),
}

export type MemoVersionDetail = Awaited<ReturnType<typeof historyApi.readVersion>>
