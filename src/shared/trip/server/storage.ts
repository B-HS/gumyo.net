import 'server-only'
import { ApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { createObjectStorage, type ObjectStorage } from '@shared/server/object-storage'
import { getEnv } from '@shared/trip/server/env'

const TRAILING_SLASHES = /\/+$/
const STORAGE_TIMEOUT_MS = 10_000

const getStorageConfig = () => {
    const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_BASE_URL } = getEnv()
    if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET || !R2_PUBLIC_BASE_URL) return null
    return {
        bucketUrl: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${R2_BUCKET}`,
        accessKeyId: R2_ACCESS_KEY_ID,
        secretAccessKey: R2_SECRET_ACCESS_KEY,
        publicBaseUrl: R2_PUBLIC_BASE_URL.replace(TRAILING_SLASHES, ''),
    }
}

let storage: ObjectStorage | null = null

export const isStorageConfigured = () => getStorageConfig() !== null

/** Returns `null` when one of the five storage variables is missing. Uploads are off then. */
export const getTripStorage = () => {
    if (storage !== null) return storage

    const config = getStorageConfig()
    if (config === null) return null

    const { bucketUrl, accessKeyId, secretAccessKey } = config
    storage = createObjectStorage({ bucketUrl, accessKeyId, secretAccessKey, timeoutMs: STORAGE_TIMEOUT_MS })
    return storage
}

export const toPublicUrl = (key: string) => {
    const config = getStorageConfig()
    if (config === null) throw new ApiError('UPLOAD_NOT_CONFIGURED', undefined, { status: HTTP_STATUS.SERVICE_UNAVAILABLE })
    return `${config.publicBaseUrl}/${key}`
}
