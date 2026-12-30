import { z } from 'zod'
import { countSchema } from '@shared/api/api-envelope'

export const MEMO_FILE_KINDS = ['image', 'video', 'audio', 'pdf', 'scan', 'drawing', 'file'] as const

export type MemoFileKind = (typeof MEMO_FILE_KINDS)[number]

const sizeSchema = countSchema.nullable()

export const memoFileSchema = z.object({
    id: z.string(),
    kind: z.enum(MEMO_FILE_KINDS).catch('file'),
    name: z.string(),
    /** This and the size are `null` when the content is gone. */
    mimeType: z.string().nullable(),
    sizeBytes: sizeSchema,
    /** `ready` once the content has arrived at the hub, and `null` when it is gone. */
    status: z.string().nullable(),
    width: sizeSchema,
    height: sizeSchema,
    durationMs: sizeSchema,
    /** A small picture as a `data:` address. */
    thumbnail: z.string().nullable(),
    pageIds: z.array(z.string()),
    createdAt: z.string(),
})

export type MemoFile = z.output<typeof memoFileSchema>

/** What a block shows of a file, also of one that only this device has. */
export type MemoFileInfo = Pick<MemoFile, 'kind' | 'name' | 'mimeType' | 'sizeBytes' | 'width' | 'height' | 'durationMs'>

/** What is said in a sound, in order. */
export const transcriptSchema = z.array(z.object({ startMs: z.number(), endMs: z.number(), text: z.string() }))

export type Transcript = z.output<typeof transcriptSchema>
