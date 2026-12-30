import { z } from 'zod'
import { memoSourceSchema } from '@entities/memo/database/database.schema'
import { memoPageSchema } from '@entities/memo/page/page.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { toNetworkError } from '@shared/api/api-error'
import { type ApiRequestInit, createRequestInit } from '@shared/api/create-request-init'
import { createHubUrl, type HubQuery } from '@shared/api/hub-url'
import { parseApiResponse } from '@shared/api/parse-api-response'

const TIMEOUT_MS = 30_000

const overviewSchema = createApiDataSchema(z.object({ folders: z.array(memoPageSchema) }))
const madePageSchema = createApiDataSchema(memoPageSchema.pick({ id: true }))
const quickNoteSchema = createApiDataSchema(z.object({ page: memoPageSchema.pick({ id: true }) }))
const databaseSchema = createApiDataSchema(z.object({ sources: z.array(memoSourceSchema) }))
const knownSchema = createApiDataSchema(z.array(memoPageSchema.pick({ id: true, title: true })))

export type NewClip = { id: string; title: string; markdown: string }

/** What the clipper asks of the hub. It has a token of its own, because the login of the site stays with the site. */
export const createClipApi = (token: string) => {
    const send = async <Schema extends z.ZodType>(path: string, schema: Schema, init: ApiRequestInit = {}, query: HubQuery = {}) => {
        const request = createRequestInit({ ...init, headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(TIMEOUT_MS) })
        const response = await fetch(createHubUrl(`/api/memo${path}`, query), { ...request, credentials: 'omit' }).catch((error: unknown) => {
            throw toNetworkError(error)
        })
        return parseApiResponse(response, schema)
    }
    const create = async (body: unknown) => (await send('/pages', madePageSchema, { method: 'POST', body })).id

    return {
        listFolders: async () => (await send('/bootstrap', overviewSchema)).folders,
        /** The quick notes that already have this address in them. */
        findKnown: (url: string) => send('/quick-notes/lookup', knownSchema, {}, { url }),
        /** A whole page gets a note of its own. For the rest, the settings say whether the last one goes on. */
        saveQuickNote: async ({ id, title, markdown }: NewClip, url: string, isWhole: boolean) =>
            (
                await send('/quick-notes', quickNoteSchema, {
                    method: 'POST',
                    body: { id, text: markdown, title, url, ...(isWhole ? { isContinued: false } : {}) },
                })
            ).page.id,
        savePage: (clip: NewClip, parentId: string) => create({ ...clip, kind: 'page', parentId }),
        /** Makes a row and puts the address into the first property for one. */
        saveRow: async (clip: NewClip, databaseId: string, url: string) => {
            const { sources } = await send(`/databases/${databaseId}`, databaseSchema)
            const [source] = sources
            const property = source?.properties.find(({ type }) => type === 'url')
            const values = property === undefined ? {} : { [property.id]: { url } }
            return create({ ...clip, kind: 'page', parentId: databaseId, sourceId: source?.id, values })
        },
    }
}

export type ClipApi = ReturnType<typeof createClipApi>
