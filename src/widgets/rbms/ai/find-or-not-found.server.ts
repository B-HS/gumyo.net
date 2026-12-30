import 'server-only'
import { isNotFoundError } from '@shared/api/api-error'
import { notFound, unstable_rethrow } from 'next/navigation'

/**
 * Waits for a read that fills the first screen and opens the 404 page when the hub knows no such item.
 * Any other failure passes, so that the panel reads again in the browser and shows its own error.
 */
export const findOrNotFound = async (read: Promise<unknown>) => {
    try {
        await read
    } catch (error) {
        unstable_rethrow(error)
        if (isNotFoundError(error)) notFound()
    }
}
