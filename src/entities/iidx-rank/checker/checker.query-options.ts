import { queryOptions } from '@tanstack/react-query'
import { fetchChecker } from '@entities/iidx-rank/checker/checker.api'
import type { Checker } from '@entities/iidx-rank/checker/checker.dto'
import { IIDX_QUERY_KEY } from '@shared/iidx-rank/query/query-key'

export const checkerQueryOptions = (userId: string, queryFn: () => Promise<Checker> = fetchChecker) =>
    queryOptions({
        queryKey: IIDX_QUERY_KEY.CHECKER.RECORDS(userId),
        queryFn: async () => {
            const checker = await queryFn()
            if (checker.userId !== userId) throw new Error('Checker response does not match requested user')

            return checker
        },
    })
