import { z } from 'zod'
import { BODY_SCHEMA_VERSION } from '@entities/memo/body/body-document'
import { type MemoEncryption, memoEncryptionSchema, type NewPassword, type NewVault, vaultSchema } from '@entities/memo/vault/vault.schema'
import { countSchema, createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'
import { fromBase64, toBase64 } from '@shared/memo/lib/base64'

/** The text of a memo as only its user can read it, with the ids of the files in it. */
export type SealedWrite = { content: Uint8Array; fileIds: readonly string[] }

const TIMEOUT_MS = 30_000
const VAULT_PATH = '/api/memo/vault'

const keysSchema = createApiDataSchema(vaultSchema)
const receiptSchema = createApiDataSchema(z.object({ revision: countSchema, seq: countSchema }))
const sealedSchema = createApiDataSchema(
    z.object({ revision: countSchema, encryption: memoEncryptionSchema, content: z.string().transform(fromBase64) }),
)

const createPageUrl = (pageId: string, part: string) => createHubUrl(`/api/memo/pages/${encodeURIComponent(pageId)}/${part}`)

const createSignal = () => AbortSignal.timeout(TIMEOUT_MS)

const toBody = ({ content, fileIds }: SealedWrite) => ({ content: toBase64(content), fileIds })

/** The hub keeps the keys and the texts of locked memos and can read neither. No request has a password or a key in it. */
export const vaultApi = {
    read: () => clientFetch(createHubUrl(VAULT_PATH), keysSchema, { signal: createSignal() }),
    create: (vault: NewVault) => clientFetch(createHubUrl(VAULT_PATH), keysSchema, { method: 'POST', body: vault, signal: createSignal() }),
    /** Begins with another key. The user has to have signed in within the last ten minutes. */
    reset: (vault: NewVault) => clientFetch(createHubUrl(`${VAULT_PATH}/reset`), keysSchema, { method: 'POST', body: vault, signal: createSignal() }),
    changePassword: (password: NewPassword) =>
        clientFetch(createHubUrl(VAULT_PATH), keysSchema, { method: 'PATCH', body: password, signal: createSignal() }),
    readText: (pageId: string) => clientFetch(createPageUrl(pageId, 'document'), sealedSchema, { signal: createSignal() }),
    /** Refused when the hub has another revision. `encryption` is for a memo that gets another key. */
    writeText: (pageId: string, revision: number, text: SealedWrite, encryption?: MemoEncryption) =>
        clientFetch(createPageUrl(pageId, 'document'), receiptSchema, {
            method: 'PUT',
            headers: { 'If-Match': `"${revision}"` },
            body: { ...toBody(text), encryption },
            signal: createSignal(),
        }),
    lock: (pageId: string, revision: number, text: SealedWrite, encryption: MemoEncryption) =>
        clientFetch(createPageUrl(pageId, 'lock'), receiptSchema, {
            method: 'POST',
            body: { ...toBody(text), encryption, revision },
            signal: createSignal(),
        }),
    unlock: (pageId: string, revision: number, update: Uint8Array) =>
        clientFetch(createPageUrl(pageId, 'unlock'), receiptSchema, {
            method: 'POST',
            body: { revision, schemaVersion: BODY_SCHEMA_VERSION, update: toBase64(update) },
            signal: createSignal(),
        }),
}

export type VaultApi = typeof vaultApi
