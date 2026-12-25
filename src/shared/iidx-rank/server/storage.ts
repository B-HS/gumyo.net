import 'server-only'
import { getEnv } from '@shared/iidx-rank/server/env'
import { createObjectStorage, type ObjectStorage } from '@shared/server/object-storage'

export const FILE_CACHE_CONTROL = 'public, max-age=31536000, immutable'
const STORAGE_TIMEOUT_MS = 10_000

let storage: ObjectStorage | null = null

/** Returns `null` when one of the three storage variables is missing. The routes answer 503 then. */
export const getIidxStorage = () => {
    if (storage !== null) return storage

    const { R2_ACCESS_KEY, R2_SECRET_KEY, R2_URL } = getEnv()
    if (R2_ACCESS_KEY === undefined || R2_SECRET_KEY === undefined || R2_URL === undefined) return null

    storage = createObjectStorage({ bucketUrl: R2_URL, accessKeyId: R2_ACCESS_KEY, secretAccessKey: R2_SECRET_KEY, timeoutMs: STORAGE_TIMEOUT_MS })
    return storage
}
