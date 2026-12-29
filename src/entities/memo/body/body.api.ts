import { z } from 'zod'
import { BODY_SCHEMA_VERSION } from '@entities/memo/body/body-document'
import { countSchema, createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'
import { fromBase64, toBase64, toBase64Url } from '@shared/memo/lib/base64'

const TIMEOUT_MS = 30_000
/** A longer one does not fit into the address. The hub then answers with everything. */
const STATE_VECTOR_MAX_LENGTH = 4096
/** Browsers finish a request after the page is closed only up to 64 KiB. */
const KEEPALIVE_MAX_LENGTH = 60_000

const bytesSchema = z.string().transform(fromBase64)

const bodySchema = createApiDataSchema(z.object({ revision: countSchema, schemaVersion: countSchema, update: bytesSchema, stateVector: bytesSchema }))
const receiptSchema = createApiDataSchema(z.object({ revision: countSchema, seq: countSchema }))
const markdownSchema = createApiDataSchema(z.object({ markdown: z.string() }))
const doneSchema = createApiDataSchema(z.unknown())

const createBodyUrl = (pageId: string, path: string, query?: Parameters<typeof createHubUrl>[1]) =>
    createHubUrl(`/api/memo/pages/${encodeURIComponent(pageId)}/${path}`, query)

export const bodyApi = {
    /** What the hub has after `stateVector`, or everything without one. */
    read: (pageId: string, stateVector: Uint8Array | null) => {
        const known = stateVector === null ? '' : toBase64Url(stateVector)
        const query = { stateVector: known !== '' && known.length <= STATE_VECTOR_MAX_LENGTH ? known : undefined }
        return clientFetch(createBodyUrl(pageId, 'document', query), bodySchema, { signal: AbortSignal.timeout(TIMEOUT_MS) })
    },
    add: (pageId: string, update: Uint8Array) => {
        const body = { id: crypto.randomUUID(), schemaVersion: BODY_SCHEMA_VERSION, update: toBase64(update) }
        return clientFetch(createBodyUrl(pageId, 'document/updates'), receiptSchema, {
            method: 'POST',
            body,
            keepalive: body.update.length < KEEPALIVE_MAX_LENGTH,
            signal: AbortSignal.timeout(TIMEOUT_MS),
        })
    },
    /** The text as Markdown, from what the hub has. */
    readMarkdown: async (pageId: string) =>
        (await clientFetch(createBodyUrl(pageId, 'markdown'), markdownSchema, { signal: AbortSignal.timeout(TIMEOUT_MS) })).markdown,
    /** Writes Markdown below the text. The hub merges it with what is being written on other devices. */
    appendMarkdown: (pageId: string, markdown: string) =>
        clientFetch(createBodyUrl(pageId, 'markdown'), doneSchema, {
            method: 'PATCH',
            body: { append: markdown },
            signal: AbortSignal.timeout(TIMEOUT_MS),
        }),
    /** Makes a memo with a text in the default folder. Sending the same id again makes no other. */
    createFromMarkdown: (memo: { id: string; title: string; markdown: string }) =>
        clientFetch(createHubUrl('/api/memo/pages'), doneSchema, {
            method: 'POST',
            body: { ...memo, kind: 'page' },
            signal: AbortSignal.timeout(TIMEOUT_MS),
        }),
    /** Leaves a version of the memo as it is on the hub. The hub makes none when nothing has changed since the last one. */
    leaveVersion: (pageId: string) =>
        clientFetch(createBodyUrl(pageId, 'versions'), doneSchema, {
            method: 'POST',
            body: {},
            keepalive: true,
            signal: AbortSignal.timeout(TIMEOUT_MS),
        }),
}

/** What the store of the bodies needs. */
export type BodyApi = Pick<typeof bodyApi, 'read' | 'add' | 'leaveVersion'>
