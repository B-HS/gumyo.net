import { VIEWER_CHANGED_ERROR_CODE } from '@shared/iidx-rank/constants/viewer'
import { getApiErrorCode } from '@shared/iidx-rank/lib/get-api-error-code'

/**
 * Picks the message key for a failed save. A save refused because another account signed in gets its own sentence.
 * @param fallback - key of the sentence for every other failure
 */
export const getSaveErrorKey = <Key extends string>(error: unknown, fallback: Key) =>
    getApiErrorCode(error) === VIEWER_CHANGED_ERROR_CODE ? ('auth.viewerChanged' as const) : fallback
