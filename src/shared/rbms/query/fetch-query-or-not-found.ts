import type { FetchQueryOptions, QueryClient, QueryKey } from '@tanstack/react-query'
import { notFound } from 'next/navigation'
import { isNotFoundError } from '@shared/api/api-error'
import { isApiError } from '@shared/api/api-error'

/**
 * Reads a query on the server and answers 404 when the hub says that it does not exist. Await it at the top of a page, before anything is sent.
 * Any other failure gives `null` and is left out of the cache, so the browser reads it again and shows the failure there.
 */
export const fetchQueryOrNotFound = async <Data, Key extends QueryKey>(
    queryClient: QueryClient,
    options: FetchQueryOptions<Data, Error, Data, Key>,
) => {
    try {
        return await queryClient.fetchQuery(options)
    } catch (error) {
        if (!isApiError(error)) throw error
        if (isNotFoundError(error)) notFound()
        return null
    }
}
