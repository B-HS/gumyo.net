import type { QueryClient } from '@tanstack/react-query'
import { RBMS_QUERY_KEY, VIEWER_QUERY_KEYS } from '@shared/rbms/query/query-key'

const GAME_ACCOUNT_QUERY_KEYS = VIEWER_QUERY_KEYS.filter((queryKey) => queryKey !== RBMS_QUERY_KEY.ACCOUNT.ALL)

/** Forgets the data of the game account that the same user had before. What is linked to the user stays on screen and is read again. */
export const removeGameAccountQueries = (queryClient: QueryClient) => {
    GAME_ACCOUNT_QUERY_KEYS.forEach((queryKey) => queryClient.removeQueries({ queryKey }))
    void queryClient.invalidateQueries({ queryKey: RBMS_QUERY_KEY.ACCOUNT.ALL })
}
