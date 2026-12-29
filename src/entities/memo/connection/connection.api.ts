import {
    calendarUseSchema,
    connectedPageSchema,
    createKnownListSchema,
    type EventTarget,
    memoConnectionSchema,
} from '@entities/memo/connection/connection.schema'
import { z } from 'zod'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

/** How many ends the hub looks up at once. */
const TARGETS_LIMIT = 500

const useSchema = createApiDataSchema(calendarUseSchema)
const connectionSchema = createApiDataSchema(memoConnectionSchema)
const connectionsSchema = createApiDataSchema(createKnownListSchema(memoConnectionSchema))
const connectedPagesSchema = createApiDataSchema(createKnownListSchema(connectedPageSchema))
const clipSchema = createApiDataSchema(z.object({ page: z.object({ id: z.string() }) }))

const createPageUrl = (pageId: string) => createHubUrl(`/api/memo/pages/${encodeURIComponent(pageId)}/connections`)

/** A page that is made of something else. Without a title it is called like that. */
type NewClip = { page: { id: string; parentId?: string; position?: string; title: string }; target: EventTarget }

export const connectionApi = {
    readCalendarUse: (signal?: AbortSignal) => clientFetch(createHubUrl('/api/memo/calendar'), useSchema, { signal }),
    list: (pageId: string, signal?: AbortSignal) => clientFetch(createPageUrl(pageId), connectionsSchema, { signal }),
    /** The same `id` again does not connect twice. */
    add: (pageId: string, id: string, target: EventTarget) =>
        clientFetch(createPageUrl(pageId), connectionSchema, { method: 'POST', body: { id, ...target } }),
    remove: (connectionId: string) =>
        clientFetch(createHubUrl(`/api/memo/connections/${encodeURIComponent(connectionId)}`), z.unknown(), { method: 'DELETE' }),
    /** The pages that events are connected to. */
    findPages: (kind: EventTarget['kind'], targets: readonly string[], signal?: AbortSignal) =>
        clientFetch(createHubUrl('/api/memo/connections/query'), connectedPagesSchema, {
            method: 'POST',
            body: { kind, targets: targets.slice(0, TARGETS_LIMIT) },
            signal,
        }),
    /** Makes a page and connects it at once. */
    clip: (clip: NewClip) => clientFetch(createHubUrl('/api/memo/clips'), clipSchema, { method: 'POST', body: clip }),
}
