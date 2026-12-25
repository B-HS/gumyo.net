import 'server-only'
import { toApiError } from '@shared/api/api-error'

/**
 * Runs a query that a page may await. Next logs what a page throws with its `params`, so a failed query leaves as an `ApiError` without them.
 * Pass database queries only. It does not rethrow the errors of `redirect` or `headers`, because `next/navigation` cannot be loaded by the scripts that share these queries.
 */
export const readForRender = async <Result>(read: () => Promise<Result>) => {
    try {
        return await read()
    } catch (error) {
        throw toApiError(error)
    }
}
