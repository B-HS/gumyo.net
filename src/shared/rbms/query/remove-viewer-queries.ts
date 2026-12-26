import type { QueryClient } from '@tanstack/react-query'
import { VIEWER_QUERY_KEYS } from '@shared/rbms/query/query-key'

/** Forgets the data of the player who was signed in, so that the next one never sees it. */
export const removeViewerQueries = (queryClient: QueryClient) => VIEWER_QUERY_KEYS.forEach((queryKey) => queryClient.removeQueries({ queryKey }))
