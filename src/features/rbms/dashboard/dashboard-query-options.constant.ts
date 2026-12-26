import { isMissingAddressError } from '@features/rbms/dashboard/is-missing-address-error'

const RETRY_COUNT = 1

type FailedQuery = { state: { data: unknown; error: unknown } }

/**
 * Spread into the options of every query of a panel. An address that the server does not have yet is asked once.
 * A panel that failed without data keeps its message when the window gets the focus, instead of turning into a skeleton each time.
 */
export const DASHBOARD_QUERY_OPTIONS = {
    retry: (failureCount: number, error: unknown) => failureCount < RETRY_COUNT && !isMissingAddressError(error),
    refetchOnWindowFocus: ({ state: { data, error } }: FailedQuery) => data !== undefined || error === null,
}
