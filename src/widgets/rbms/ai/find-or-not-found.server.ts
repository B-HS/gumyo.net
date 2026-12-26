import 'server-only'
import { notFound, unstable_rethrow } from 'next/navigation'
import { isApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'

/**
 * Waits for a read that fills the first screen and opens the 404 page when the hub knows no such item.
 * Any other failure passes, so that the panel reads again in the browser and shows its own error.
 */
export const findOrNotFound = async (read: Promise<unknown>) => {
    try {
        await read
    } catch (error) {
        unstable_rethrow(error)
        if (isApiError(error) && error.status === HTTP_STATUS.NOT_FOUND) notFound()
    }
}
