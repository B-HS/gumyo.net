import { z } from 'zod'
import { countSchema } from '@shared/api/api-envelope'

/** How the password becomes a key. The numbers are kept with each vault, so that they can grow later. */
export const derivationSchema = z.object({ algorithm: z.literal('PBKDF2-SHA256'), iterations: z.number().int().positive(), salt: z.string() })

/** The key of the locked memos as the hub keeps it, wrapped with the password and once more with the recovery key. All bytes are in base64. */
export const vaultKeySchema = z.object({
    id: z.string(),
    derivation: derivationSchema,
    wrappedKey: z.string(),
    recoveryKey: z.string(),
    hint: z.string().nullable(),
    revision: countSchema,
    /** Whether memos are locked with it from now on. The others are from before a reset. */
    isCurrent: z.boolean(),
    pageCount: countSchema,
})

export const vaultSchema = z.object({ keys: z.array(vaultKeySchema) })

/** With what a memo is locked: the key of the vault that has wrapped the one of the memo. */
export const memoEncryptionSchema = z.object({ keyId: z.string(), wrappedKey: z.string() })

export type Derivation = z.output<typeof derivationSchema>
export type VaultKey = z.output<typeof vaultKeySchema>
export type MemoEncryption = z.output<typeof memoEncryptionSchema>

export type NewVault = Pick<VaultKey, 'id' | 'derivation' | 'wrappedKey' | 'recoveryKey' | 'hint'>
export type NewPassword = Pick<VaultKey, 'revision' | 'derivation' | 'wrappedKey' | 'hint'>

/** The hub refuses nothing shorter, because it never sees the password. */
export const PASSWORD_MIN_LENGTH = 10
export const HINT_MAX_LENGTH = 200
