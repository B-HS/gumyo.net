import { z } from 'zod'
import { type MemoFileInfo, type MemoFileKind, memoFileSchema, type Transcript, transcriptSchema } from '@entities/memo/file/file.schema'
import { sendToUploadServer, toUploadError } from '@entities/upload/send-to-upload-server'
import { countSchema, createApiDataSchema } from '@shared/api/api-envelope'
import { ApiError } from '@shared/api/api-error'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl, getHubUploadUrl } from '@shared/api/hub-url'

type FileUpload = { id: string; blob: Blob; info: MemoFileInfo; pageId?: string; onProgress: (percent: number) => void }

const PAGE_SIZE = 60
const TIMEOUT_MS = 30_000
const FILES_PATH = '/api/memo/files'
const HASH_ALGORITHM = 'SHA-256'
const HEX_RADIX = 16
const HEX_BYTE_LENGTH = 2

const fileSchema = createApiDataSchema(memoFileSchema)
const fileDetailSchema = createApiDataSchema(memoFileSchema.extend({ url: z.string().nullable() }))
const transcriptFileSchema = createApiDataSchema(z.object({ transcript: transcriptSchema.nullable() }))
const fileListSchema = createApiDataSchema(z.object({ items: z.array(memoFileSchema), nextCursor: z.string().nullable() }))
const preparedSchema = createApiDataSchema(
    z.object({
        file: memoFileSchema,
        /** `null` when the hub has the same content already. */
        upload: z.object({ assetId: countSchema, s3Key: z.string(), uploadToken: z.string() }).nullable(),
    }),
)
const nothingSchema = createApiDataSchema(z.unknown())
const linkPreviewSchema = createApiDataSchema(z.object({ url: z.string(), title: z.string().nullable(), description: z.string().nullable() }))

const createFileUrl = (id: string) => createHubUrl(`${FILES_PATH}/${encodeURIComponent(id)}`)

const createHash = async (blob: Blob) => {
    const digest = await crypto.subtle.digest(HASH_ALGORITHM, await blob.arrayBuffer())
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(HEX_RADIX).padStart(HEX_BYTE_LENGTH, '0')).join('')
}

export const fileApi = {
    /** The file with an address of its content that works for five minutes. */
    read: async (id: string) => {
        const { url, ...file } = await clientFetch(createFileUrl(id), fileDetailSchema, { signal: AbortSignal.timeout(TIMEOUT_MS) })
        /** Large files have no address of their own. The hub hands them out itself, at a path. */
        return { ...file, url: url === null ? null : new URL(url, createHubUrl('/')).href }
    },
    /** The content at an address of `read`. Only the hub itself needs the session. */
    readContent: async (url: string) => {
        const response = await fetch(url, { credentials: url.startsWith(createHubUrl('/')) ? 'include' : 'omit' })
        if (!response.ok) throw new ApiError('INVALID_RESPONSE', undefined, { status: response.status })
        return response.blob()
    },
    /** What the texts of the memos have, the newest first. */
    list: (kind: MemoFileKind | null, cursor: string, signal?: AbortSignal) =>
        clientFetch(createHubUrl(FILES_PATH, { kind: kind ?? undefined, cursor: cursor || undefined, limit: PAGE_SIZE }), fileListSchema, { signal }),
    /** Tells the hub of a file and sends its content, unless the hub has the same content already. */
    send: async ({ id, blob, info: { kind, name, mimeType, width, height, durationMs }, pageId, onProgress }: FileUpload) => {
        const { file, upload } = await clientFetch(createHubUrl(`${FILES_PATH}/prepare`), preparedSchema, {
            method: 'POST',
            body: {
                id,
                pageId,
                kind,
                name,
                mimeType: mimeType ?? '',
                sizeBytes: blob.size,
                fileHash: await createHash(blob),
                width,
                height,
                durationMs,
            },
            signal: AbortSignal.timeout(TIMEOUT_MS),
        })
        if (upload === null) return file

        const result = await sendToUploadServer({
            uploadUrl: `${getHubUploadUrl()}/upload`,
            ticket: upload,
            file: new File([blob], name, { type: blob.type }),
            onProgress,
        })
        if (!result.ok) throw toUploadError(result)
        return file
    },
    rename: (id: string, name: string) => clientFetch(createFileUrl(id), fileSchema, { method: 'PATCH', body: { name } }),
    /** What was heard in a sound. The hub also looks through it in a search. */
    readTranscript: async (id: string, signal?: AbortSignal) =>
        (await clientFetch(createFileUrl(id), transcriptFileSchema, { signal })).transcript ?? [],
    writeTranscript: (id: string, transcript: Transcript) => clientFetch(createFileUrl(id), fileSchema, { method: 'PATCH', body: { transcript } }),
    /** Takes the file out of every text. Nothing brings it back. */
    remove: (id: string) => clientFetch(createFileUrl(id), nothingSchema, { method: 'DELETE' }),
    /** What a page on the web says about itself. A page that cannot be read has no title. */
    previewLink: (url: string) =>
        clientFetch(createHubUrl('/api/memo/link-preview', { url }), linkPreviewSchema, { signal: AbortSignal.timeout(TIMEOUT_MS) }),
}

/** What the store of the files needs. */
export type FileApi = Pick<typeof fileApi, 'read' | 'readContent' | 'send'>
