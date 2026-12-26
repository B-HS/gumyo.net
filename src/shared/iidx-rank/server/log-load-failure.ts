import 'server-only'
import { toApiError } from '@shared/api/api-error'

/**
 * Logs why data for the first screen could not be read. Use it where the screen is drawn without that data and the browser asks again.
 * @param subject - what was read, as a Korean noun
 */
export const logLoadFailure = (subject: string, error: unknown) => {
    const { code, status } = toApiError(error)
    console.error(`[iidx-rank] ${subject} 자료를 미리 읽지 못했다: ${code} (${status})`)
}
