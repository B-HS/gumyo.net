import { DEFAULT_PLAYER_SORT, PLAYER_SORTS, type PlayerLeaderboardParams, type PlayerSort } from '@entities/rbms/leaderboard/leaderboard.schema'
import { parsePageParam } from '@shared/lib/pagination'
import { createSearch, readFirstParam } from '@shared/lib/search-params'
import { LEADERBOARDS_PATH } from '@shared/rbms/constants/route'
import { INCLUDE_SCRATCH_AUTO_PARAM } from '@shared/rbms/constants/scratch-auto'
import { readIncludeScratchAutoParam, writeIncludeScratchAutoParam } from '@shared/rbms/lib/scratch-auto-param'

const FIRST_PAGE = 1
const PAGE_SIZE = 20
const SORT_BY_LEGACY_NAME = new Map<string, PlayerSort>([
    ['rank_points', 'cleared'],
    ['total_plays', 'plays'],
])

/** Reads the conditions of the ranking from its address. The former names of the orders still work, and a value that the server would refuse becomes the default one. */
export const parsePlayerLeaderboard = (values: Record<string, string | string[] | undefined>): PlayerLeaderboardParams => {
    const sort = readFirstParam(values.sort) ?? ''

    return {
        sort: PLAYER_SORTS.find((known) => known === sort) ?? SORT_BY_LEGACY_NAME.get(sort) ?? DEFAULT_PLAYER_SORT,
        page: parsePageParam(values.page) ?? FIRST_PAGE,
        limit: PAGE_SIZE,
        include_scratch_auto: readIncludeScratchAutoParam(values),
    }
}

export const createLeaderboardHref = ({ sort, page, include_scratch_auto: isIncluded }: Omit<PlayerLeaderboardParams, 'limit'>) =>
    `${LEADERBOARDS_PATH}${createSearch({
        sort: sort === DEFAULT_PLAYER_SORT ? null : sort,
        page: page === FIRST_PAGE ? null : page,
        [INCLUDE_SCRATCH_AUTO_PARAM]: writeIncludeScratchAutoParam(isIncluded),
    })}`
