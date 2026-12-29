import { isApiError } from '@shared/api/api-error'
import { getRetrySeconds } from '@shared/api/retry-wait'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { ZipTooLargeError } from '@shared/lib/zip/write-zip'

const MS_PER_SECOND = 1000
const LONGEST_WAIT_SECONDS = 120
export const TRANSFER_DELAYS_MS: readonly number[] = [3_000, 15_000, 45_000]

const wait = (delayMs: number, signal: AbortSignal) =>
    new Promise<void>((resolve, reject) => {
        const stop = () => {
            clearTimeout(timer)
            reject(signal.reason)
        }
        const timer = setTimeout(() => {
            signal.removeEventListener('abort', stop)
            resolve()
        }, delayMs)
        signal.addEventListener('abort', stop, { once: true })
    })

/** What the hub does not take however often it is sent. A hub that is busy or away is something else. */
export const isRefusal = (error: unknown) =>
    isApiError(error) &&
    error.status >= HTTP_STATUS.BAD_REQUEST &&
    error.status < HTTP_STATUS.INTERNAL_SERVER_ERROR &&
    error.status !== HTTP_STATUS.UNAUTHORIZED &&
    error.status !== HTTP_STATUS.TOO_MANY_REQUESTS

/** Waits as long as the hub asks for and tries again, a few times. */
export const tryPatiently = async <Result>(
    task: () => Promise<Result>,
    { signal, delaysMs = TRANSFER_DELAYS_MS }: { signal: AbortSignal; delaysMs?: readonly number[] },
): Promise<Result> => {
    signal.throwIfAborted()
    try {
        return await task()
    } catch (error) {
        const [delayMs, ...later] = delaysMs
        const isLost = isRefusal(error) || (isApiError(error) && error.status === HTTP_STATUS.UNAUTHORIZED)
        if (delayMs === undefined || isLost || !isApiError(error)) throw error
        const seconds = getRetrySeconds(error.details)
        await wait(seconds === null ? delayMs : Math.min(seconds, LONGEST_WAIT_SECONDS) * MS_PER_SECOND, signal)
        return tryPatiently(task, { signal, delaysMs: later })
    }
}

/** `signed-out` and `offline` end by themselves once the user or the network is back. */
export type TransferFailure = 'signed-out' | 'offline' | 'too-large' | 'failed'

export const findTransferFailure = (error: unknown): TransferFailure => {
    if (error instanceof ZipTooLargeError) return 'too-large'
    if (!isApiError(error)) return 'failed'
    if (error.status === HTTP_STATUS.UNAUTHORIZED) return 'signed-out'
    return error.code === 'NETWORK' ? 'offline' : 'failed'
}
