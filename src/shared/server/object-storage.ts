import 'server-only'
import { setTimeout as delay } from 'node:timers/promises'
import { AwsClient } from 'aws4fetch'
import { ApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'

type ObjectStorageConfig = { bucketUrl: string; accessKeyId: string; secretAccessKey: string; timeoutMs?: number }

const STORAGE_SERVICE = 's3'
const STORAGE_REGION = 'auto'
const MAX_RETRIES = 2
const RETRY_BASE_DELAY_MS = 50
const TRAILING_SLASHES = /\/+$/

const toStorageError = (method: string, reason: unknown) => {
    console.error(`[storage] ${method} 요청 실패`, reason)
    return new ApiError('FILE_STORAGE_UNAVAILABLE', undefined, { status: HTTP_STATUS.SERVICE_UNAVAILABLE })
}

const isRetryable = (status: number) => status === HTTP_STATUS.TOO_MANY_REQUESTS || status >= HTTP_STATUS.INTERNAL_SERVER_ERROR

const sendWithRetry = async (send: () => Promise<Response>, attempt = 0): Promise<Response> => {
    const isLastAttempt = attempt === MAX_RETRIES
    try {
        const response = await send()
        if (isLastAttempt || !isRetryable(response.status)) return response
        await response.arrayBuffer()
    } catch (error) {
        if (isLastAttempt) throw error
    }

    await delay(Math.random() * RETRY_BASE_DELAY_MS * 2 ** attempt)
    return sendWithRetry(send, attempt + 1)
}

/**
 * Creates the client of one bucket.
 * @param config - `timeoutMs` limits one call with all its retries, up to the headers of the answer. The body of `get` can take longer, so a slow visitor
 * gets the whole file. Without it a call can wait as long as the server does
 */
export const createObjectStorage = ({ bucketUrl, accessKeyId, secretAccessKey, timeoutMs }: ObjectStorageConfig) => {
    const client = new AwsClient({ accessKeyId, secretAccessKey, service: STORAGE_SERVICE, region: STORAGE_REGION, retries: 0 })
    const baseUrl = bucketUrl.replace(TRAILING_SLASHES, '')
    const send = async (method: string, key: string, init?: RequestInit) => {
        const controller = new AbortController()
        const abort = () => controller.abort(new DOMException('The file storage did not answer in time', 'TimeoutError'))
        const timer = timeoutMs === undefined ? undefined : setTimeout(abort, timeoutMs)
        try {
            return await sendWithRetry(() => client.fetch(`${baseUrl}/${key}`, { ...init, method, signal: controller.signal }))
        } catch (error) {
            throw toStorageError(method, error)
        } finally {
            clearTimeout(timer)
        }
    }

    return {
        put: async (key: string, body: ArrayBuffer, { contentType, cacheControl }: { contentType: string; cacheControl?: string }) => {
            const headers = { 'Content-Type': contentType, ...(cacheControl === undefined ? {} : { 'Cache-Control': cacheControl }) }
            const response = await send('PUT', key, { headers, body })
            if (!response.ok) throw toStorageError('PUT', response.status)
        },
        get: (key: string) => send('GET', key),
        delete: async (key: string) => {
            const response = await send('DELETE', key)
            if (!response.ok && response.status !== HTTP_STATUS.NOT_FOUND) throw toStorageError('DELETE', response.status)
        },
    }
}

export type ObjectStorage = ReturnType<typeof createObjectStorage>
