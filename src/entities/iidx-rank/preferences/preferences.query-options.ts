import { queryOptions } from '@tanstack/react-query'
import { fetchDisplayPreferences } from '@entities/iidx-rank/preferences/preferences.api'
import type { DisplayPreferences } from '@entities/iidx-rank/preferences/preferences.dto'
import { IIDX_QUERY_KEY } from '@shared/iidx-rank/query/query-key'

export const displayPreferencesQueryOptions = (userId: string, queryFn: () => Promise<DisplayPreferences> = fetchDisplayPreferences) =>
    queryOptions({ queryKey: IIDX_QUERY_KEY.PREFERENCES.DISPLAY(userId), queryFn: () => queryFn() })
