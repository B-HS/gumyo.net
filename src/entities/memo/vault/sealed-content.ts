import { z } from 'zod'
import { MEMO_FILE_KINDS, type MemoFileInfo } from '@entities/memo/file/file.schema'
import { seal, unseal } from '@entities/memo/vault/vault-crypto'
import { countSchema } from '@shared/api/api-envelope'

const sizeSchema = countSchema.nullable()

const fileInfoSchema = z.object({
    kind: z.enum(MEMO_FILE_KINDS).catch('file'),
    name: z.string(),
    mimeType: z.string().nullable(),
    sizeBytes: sizeSchema,
    width: sizeSchema,
    height: sizeSchema,
    durationMs: sizeSchema,
})

const headSchema = z.object({ schemaVersion: countSchema, files: z.record(z.string(), fileInfoSchema) })

/** What is encrypted of a locked memo. The hub knows neither the names of its files nor of which version the text is, so both are in here. */
export type MemoContent = { schemaVersion: number; files: Readonly<Record<string, MemoFileInfo>>; update: Uint8Array }

const LENGTH_BYTES = 4

/** Four bytes with the length of the head, the head as JSON, and the whole text as one update of Yjs. */
const encode = ({ update, ...head }: MemoContent) => {
    const text = new TextEncoder().encode(JSON.stringify(head))
    const bytes = new Uint8Array(LENGTH_BYTES + text.length + update.length)
    new DataView(bytes.buffer).setUint32(0, text.length)
    bytes.set(text, LENGTH_BYTES)
    bytes.set(update, LENGTH_BYTES + text.length)
    return bytes
}

const decode = (bytes: Uint8Array<ArrayBuffer>): MemoContent => {
    const end = LENGTH_BYTES + new DataView(bytes.buffer, bytes.byteOffset).getUint32(0)
    const head = headSchema.parse(JSON.parse(new TextDecoder().decode(bytes.subarray(LENGTH_BYTES, end))))
    return { ...head, update: bytes.slice(end) }
}

export const sealContent = (key: CryptoKey, pageId: string, content: MemoContent) => seal(key, encode(content), pageId)

export const unsealContent = async (key: CryptoKey, pageId: string, sealed: Uint8Array) => decode(await unseal(key, sealed, pageId))
