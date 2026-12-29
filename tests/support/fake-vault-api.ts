import { ApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import type { VaultApi } from '@entities/memo/vault/vault.api'
import type { MemoEncryption, VaultKey } from '@entities/memo/vault/vault.schema'

type FakeText = { revision: number; encryption: MemoEncryption; content: Uint8Array<ArrayBuffer>; fileIds: readonly string[] }

/** Plays the part of the hub that keeps the keys and the locked texts. It can read neither. */
export const createFakeVaultApi = () => {
    const keys = new Map<string, VaultKey>()
    const texts = new Map<string, FakeText>()
    /** What was unlocked, as the hub got it. */
    const unlocked = new Map<string, Uint8Array>()
    const hub = { seq: 100, isOffline: false }

    const check = () => {
        if (hub.isOffline) throw new ApiError('NETWORK')
    }

    const listKeys = () => ({ keys: [...keys.values()].toSorted((one, other) => Number(other.isCurrent) - Number(one.isCurrent)) })

    const answer = (revision: number) => {
        hub.seq += 1
        return { revision, seq: hub.seq }
    }

    const getText = (pageId: string) => {
        const text = texts.get(pageId)
        if (text === undefined) throw new ApiError('MEMO_PAGE_NOT_LOCKED', undefined, { status: HTTP_STATUS.CONFLICT })
        return text
    }

    const checkRevision = (known: number, revision: number) => {
        if (known !== revision) throw new ApiError('MEMO_STALE_DOCUMENT', undefined, { status: 412 })
    }

    const api: VaultApi = {
        read: async () => {
            check()
            return listKeys()
        },
        create: async (vault) => {
            check()
            if (keys.size > 0) throw new ApiError('MEMO_VAULT_EXISTS', undefined, { status: HTTP_STATUS.CONFLICT })
            keys.set(vault.id, { ...vault, revision: 1, isCurrent: true, pageCount: 0 })
            return listKeys()
        },
        reset: async (vault) => {
            check()
            keys.forEach((key, id) => keys.set(id, { ...key, isCurrent: false }))
            keys.set(vault.id, { ...vault, revision: 1, isCurrent: true, pageCount: 0 })
            return listKeys()
        },
        changePassword: async ({ revision, ...changes }) => {
            check()
            const current = [...keys.values()].find(({ isCurrent }) => isCurrent)
            if (current === undefined) throw new ApiError('MEMO_VAULT_NOT_FOUND', undefined, { status: HTTP_STATUS.NOT_FOUND })
            if (current.revision !== revision) throw new ApiError('MEMO_CONFLICT', undefined, { status: HTTP_STATUS.CONFLICT })
            keys.set(current.id, { ...current, ...changes, revision: revision + 1 })
            return listKeys()
        },
        readText: async (pageId) => {
            check()
            return getText(pageId)
        },
        writeText: async (pageId, revision, { content, fileIds }, encryption) => {
            check()
            const text = getText(pageId)
            checkRevision(text.revision, revision)
            texts.set(pageId, { revision: revision + 1, encryption: encryption ?? text.encryption, content: new Uint8Array(content), fileIds })
            return answer(revision + 1)
        },
        lock: async (pageId, revision, { content, fileIds }, encryption) => {
            check()
            texts.set(pageId, { revision: revision + 1, encryption, content: new Uint8Array(content), fileIds })
            return answer(revision + 1)
        },
        unlock: async (pageId, revision, update) => {
            check()
            checkRevision(getText(pageId).revision, revision)
            texts.delete(pageId)
            unlocked.set(pageId, update)
            return answer(revision + 1)
        },
    }

    return { api, hub, keys, texts, unlocked }
}
