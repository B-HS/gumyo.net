import {
    createDerivation,
    createKey,
    createRecoveryCode,
    derivePasswordKey,
    deriveRecoveryKey,
    readRecoveryCode,
    unwrapKey,
    wrapKey,
} from '@entities/memo/vault/vault-crypto'
import type { VaultApi } from '@entities/memo/vault/vault.api'
import type { MemoEncryption, NewVault, VaultKey } from '@entities/memo/vault/vault.schema'

export type VaultState = {
    /** `null` until they were read. The current one comes first, and there is none before the user locks something. */
    keys: readonly VaultKey[] | null
    /** Those that are in the memory of this tab. */
    openIds: ReadonlySet<string>
}

type VaultOptions = {
    api: Pick<VaultApi, 'read' | 'create' | 'reset' | 'changePassword'>
    /** This device keeps the wrapped keys, so that locked memos open without a connection. */
    readStored: () => Promise<readonly VaultKey[] | null>
    writeStored: (keys: readonly VaultKey[]) => Promise<void>
    onChange: () => void
}

const VAULT_USAGES: readonly KeyUsage[] = ['wrapKey', 'unwrapKey']
const PAGE_USAGES: readonly KeyUsage[] = ['encrypt', 'decrypt']

export const INITIAL_VAULT: VaultState = { keys: null, openIds: new Set() }

/**
 * Holds the keys of the locked memos while the user has them open. They are only in the memory of this tab, and the page itself cannot read them.
 * One password opens all memos at once, as in the notes of macOS.
 */
export const createVault = ({ api, readStored, writeStored, onChange }: VaultOptions) => {
    const open = new Map<string, CryptoKey>()
    const store: { state: VaultState } = { state: INITIAL_VAULT }

    const show = (changes: Partial<VaultState> = {}) => {
        store.state = { ...store.state, ...changes, openIds: new Set(open.keys()) }
        onChange()
    }

    const receive = async (keys: readonly VaultKey[]) => {
        show({ keys })
        try {
            await writeStored(keys)
        } catch (error) {
            console.error('[memo] 잠금의 열쇠를 기기에 두지 못했다', error)
        }
    }

    const getCurrent = () => store.state.keys?.find(({ isCurrent }) => isCurrent) ?? null

    /** Returns how many keys it has opened. */
    const openWith = async (derive: (key: VaultKey) => Promise<CryptoKey>, part: 'wrappedKey' | 'recoveryKey') => {
        const opened = { count: 0 }
        for (const key of store.state.keys ?? []) {
            if (open.has(key.id)) continue
            const wrappingKey = await derive(key)
            try {
                open.set(key.id, await unwrapKey(wrappingKey, key[part], key.id, { usages: VAULT_USAGES }))
                opened.count += 1
            } catch {
                continue
            }
        }
        if (opened.count > 0) show()
        return opened.count
    }

    /** Makes a vault and the code that opens it without the password. Nothing is sent before `commit`. */
    const prepare = async (password: string, hint: string, send: (vault: NewVault) => ReturnType<VaultApi['create']>) => {
        const id = crypto.randomUUID()
        const recoveryCode = createRecoveryCode()
        const [key, derivation, recoveryWrappingKey] = await Promise.all([
            createKey(VAULT_USAGES),
            createDerivation(),
            deriveRecoveryKey(recoveryCode),
        ])
        const passwordKey = await derivePasswordKey(password, derivation)
        const vault: NewVault = {
            id,
            derivation,
            wrappedKey: await wrapKey(passwordKey, key, id),
            recoveryKey: await wrapKey(recoveryWrappingKey, key, id),
            hint: hint === '' ? null : hint,
        }
        return {
            recoveryCode,
            commit: async () => {
                const { keys } = await send(vault)
                open.set(id, await unwrapKey(passwordKey, vault.wrappedKey, id, { usages: VAULT_USAGES }))
                await receive(keys)
            },
        }
    }

    return {
        getState: () => store.state,
        /** Reads what this device has, and then what the hub has. Without a connection the first is enough. */
        load: async () => {
            if (store.state.keys === null) {
                const keys = await readStored()
                if (keys !== null && store.state.keys === null) show({ keys })
            }
            await receive((await api.read()).keys)
        },
        /** Resolves to `false` when the password opens nothing. */
        open: async (password: string) => (await openWith((key) => derivePasswordKey(password, key.derivation), 'wrappedKey')) > 0,
        /** The same with the code that was written down. */
        recover: async (text: string) => {
            const code = readRecoveryCode(text)
            return code !== null && (await openWith(() => deriveRecoveryKey(code), 'recoveryKey')) > 0
        },
        create: (password: string, hint: string) => prepare(password, hint, api.create),
        /** For whoever has neither the password nor the code. What is locked already still needs the old password. */
        reset: (password: string, hint: string) => prepare(password, hint, api.reset),
        /** Wraps the same key with another password, so that no memo has to be encrypted again. `proof` is the old password or the recovery code. */
        changePassword: async (proof: { password: string } | { recoveryCode: string }, password: string, hint: string) => {
            await receive((await api.read()).keys)
            const current = getCurrent()
            if (current === null) return false
            const options = { usages: VAULT_USAGES, isExtractable: true }
            const readKey = async () => {
                if ('password' in proof)
                    return unwrapKey(await derivePasswordKey(proof.password, current.derivation), current.wrappedKey, current.id, options)
                const code = readRecoveryCode(proof.recoveryCode)
                return code === null ? null : unwrapKey(await deriveRecoveryKey(code), current.recoveryKey, current.id, options)
            }
            const key = await readKey().catch(() => null)
            if (key === null) return false
            const derivation = await createDerivation()
            const passwordKey = await derivePasswordKey(password, derivation)
            const wrappedKey = await wrapKey(passwordKey, key, current.id)
            const { keys } = await api.changePassword({ revision: current.revision, derivation, wrappedKey, hint: hint === '' ? null : hint })
            open.set(current.id, await unwrapKey(passwordKey, wrappedKey, current.id, { usages: VAULT_USAGES }))
            await receive(keys)
            return true
        },
        /** Forgets the keys. */
        close: () => {
            if (open.size === 0) return
            open.clear()
            show()
        },
        isOpen: (keyId: string) => open.has(keyId),
        canLock: () => {
            const current = getCurrent()
            return current !== null && open.has(current.id)
        },
        /** Rejects when the vault of the memo is closed. */
        openPageKey: ({ keyId, wrappedKey }: MemoEncryption, pageId: string) => {
            const key = open.get(keyId)
            if (key === undefined) throw new Error('the vault is closed')
            return unwrapKey(key, wrappedKey, pageId, { usages: PAGE_USAGES })
        },
        /** The same key of a memo, wrapped with the current vault. After a reset that moves the memos that are written to the new password. */
        renewEncryption: async (encryption: MemoEncryption, pageId: string): Promise<MemoEncryption> => {
            const current = getCurrent()
            const [former, next] = [open.get(encryption.keyId), current === null ? undefined : open.get(current.id)]
            if (current === null || current.id === encryption.keyId || former === undefined || next === undefined) return encryption
            const key = await unwrapKey(former, encryption.wrappedKey, pageId, { usages: PAGE_USAGES, isExtractable: true })
            return { keyId: current.id, wrappedKey: await wrapKey(next, key, pageId) }
        },
        /** Makes a key for a memo that is locked now. `null` when the current vault is closed. */
        createPageKey: async (pageId: string): Promise<{ key: CryptoKey; encryption: MemoEncryption } | null> => {
            const current = getCurrent()
            const vaultKey = current === null ? undefined : open.get(current.id)
            if (current === null || vaultKey === undefined) return null
            const key = await createKey(PAGE_USAGES)
            return { key, encryption: { keyId: current.id, wrappedKey: await wrapKey(vaultKey, key, pageId) } }
        },
    }
}

export type Vault = ReturnType<typeof createVault>
