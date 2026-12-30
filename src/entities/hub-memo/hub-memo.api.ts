import { z } from 'zod'
import {
    blogDraftSchema,
    connectedPageSchema,
    type ConnectionTarget,
    createKnownListSchema,
    foundPagesSchema,
    memoConnectionSchema,
} from '@entities/hub-memo/hub-memo.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

/** How many ends the hub looks up at once. */
const TARGETS_LIMIT = 500
const FOUND_LIMIT = 30

const connectionsSchema = createApiDataSchema(createKnownListSchema(memoConnectionSchema))
const connectedPagesSchema = createApiDataSchema(createKnownListSchema(connectedPageSchema))
const clipSchema = createApiDataSchema(z.object({ page: z.object({ id: z.string() }) }))
const foundSchema = createApiDataSchema(foundPagesSchema)
const draftSchema = createApiDataSchema(blogDraftSchema)

const createPageUrl = (pageId: string, action: string) => createHubUrl(`/api/memo/pages/${encodeURIComponent(pageId)}/${action}`)

/** A page that is made of something else. Without a title it is called like that, and without a folder it goes to the notes. */
export type NewClip = {
    page: { id: string; parentId?: string; position?: string; title: string }
    target: ConnectionTarget
    /** Copies what is written in a mail. Whoever can see the page can read it then. */
    includesText?: boolean
    isTask?: boolean
}

/** With `overwrites` what was changed in the blog since is lost, and with `isNew` another post is made. */
export type NewBlogDraft = { id: string; overwrites?: boolean; isNew?: boolean }

export const hubMemoApi = {
    listConnections: (pageId: string, signal?: AbortSignal) => clientFetch(createPageUrl(pageId, 'connections'), connectionsSchema, { signal }),
    /** The same `id` again does not connect twice. */
    connect: (pageId: string, id: string, target: ConnectionTarget) =>
        clientFetch(createPageUrl(pageId, 'connections'), z.unknown(), { method: 'POST', body: { id, ...target } }),
    disconnect: (connectionId: string) =>
        clientFetch(createHubUrl(`/api/memo/connections/${encodeURIComponent(connectionId)}`), z.unknown(), { method: 'DELETE' }),
    /** The pages that things of one kind are connected to. */
    findConnectedPages: (kind: ConnectionTarget['kind'], targets: readonly string[], signal?: AbortSignal) =>
        clientFetch(createHubUrl('/api/memo/connections/query'), connectedPagesSchema, {
            method: 'POST',
            body: { kind, targets: targets.slice(0, TARGETS_LIMIT) },
            signal,
        }),
    /** Makes a page and connects it at once. */
    clip: (clip: NewClip) => clientFetch(createHubUrl('/api/memo/clips'), clipSchema, { method: 'POST', body: clip }),
    /** The memos with all of the words. Without words they are those that were edited last. */
    findPages: async (words: string, signal?: AbortSignal) => {
        const { items } = await clientFetch(createHubUrl('/api/memo/pages/query'), foundSchema, {
            method: 'POST',
            body: { ...(words === '' ? {} : { text: words }), limit: FOUND_LIMIT },
            signal,
        })
        return items.filter(({ kind }) => kind === 'page')
    },
    /** Sends a page to the blog, where only its writers see it. */
    sendToBlog: (pageId: string, draft: NewBlogDraft) =>
        clientFetch(createPageUrl(pageId, 'blog-draft'), draftSchema, { method: 'POST', body: draft }),
}
