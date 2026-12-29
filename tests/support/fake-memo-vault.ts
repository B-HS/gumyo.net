import { z } from 'zod'
import { memoEncryptionSchema, vaultKeySchema } from '@entities/memo/vault/vault.schema'
import { isApiError } from '@shared/api/api-error'
import { fromBase64, toBase64 } from '@shared/memo/lib/base64'
import { createFakeVaultApi } from '@tests/support/fake-vault-api'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'

const VAULT_PATH = '/api/memo/vault'

const newVaultSchema = vaultKeySchema.pick({ id: true, derivation: true, wrappedKey: true, recoveryKey: true, hint: true })
const newPasswordSchema = vaultKeySchema.pick({ revision: true, derivation: true, wrappedKey: true, hint: true })
const contentSchema = z.object({ content: z.string().transform(fromBase64), fileIds: z.array(z.string()) })
const lockSchema = contentSchema.extend({ encryption: memoEncryptionSchema, revision: z.number() })
const writeSchema = contentSchema.extend({ encryption: memoEncryptionSchema.optional() })
const unlockSchema = z.object({ revision: z.number(), update: z.string().transform(fromBase64) })

/** Plays the addresses of the locked memos. `isOld` refuses a reset, as the hub does when the user signed in long ago. */
export const createFakeMemoVault = () => {
    const { api, keys, texts, unlocked } = createFakeVaultApi()
    const state = { isOld: false }

    const answerKeys = (path: string, method: string, body: unknown) => {
        if (path === `${VAULT_PATH}/reset`) return api.reset(newVaultSchema.parse(body))
        if (method === 'POST') return api.create(newVaultSchema.parse(body))
        return method === 'PATCH' ? api.changePassword(newPasswordSchema.parse(body)) : api.read()
    }

    const run = async (task: () => Promise<unknown>) => {
        try {
            return createDataResponse(await task())
        } catch (error) {
            if (!isApiError(error)) throw error
            return createErrorResponse(error.status, error.code, error.code)
        }
    }

    return {
        keys,
        texts,
        state,
        answer: (path: string, method: string, body: unknown) => {
            if (!path.startsWith(VAULT_PATH)) return null
            if (state.isOld && path.endsWith('/reset')) return createErrorResponse(403, 'MEMO_SIGN_IN_AGAIN', path)
            return run(() => answerKeys(path, method, body))
        },
        /** `onChange` hears what became of the memo: with what it is locked now, or the text that anyone can read again. */
        answerPage: (
            { pageId, part, method, body, headers }: { pageId: string; part: string; method: string; body: unknown; headers: Headers },
            onChange: (receipt: { revision: number; update: Uint8Array | null }) => { seq: number },
        ) =>
            run(async () => {
                if (part === 'lock') {
                    const { revision, encryption, ...text } = lockSchema.parse(body)
                    const receipt = await api.lock(pageId, revision, text, encryption)
                    return { ...receipt, ...onChange({ revision: receipt.revision, update: null }) }
                }
                if (part === 'unlock') {
                    const { revision, update } = unlockSchema.parse(body)
                    const receipt = await api.unlock(pageId, revision, update)
                    return { ...receipt, ...onChange({ revision: receipt.revision, update: unlocked.get(pageId) ?? update }) }
                }
                if (method === 'PUT') {
                    const { encryption, ...text } = writeSchema.parse(body)
                    const receipt = await api.writeText(pageId, Number(headers.get('If-Match')?.replaceAll('"', '')), text, encryption)
                    return { ...receipt, ...onChange({ revision: receipt.revision, update: null }) }
                }
                const { content, ...text } = await api.readText(pageId)
                return { ...text, content: toBase64(content) }
            }),
    }
}
