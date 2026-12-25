import type { ListCondition } from '@features/gumyo/list-toolbar/list-toolbar'
import { SPOTIFY_ACTIVE_LABEL } from '@widgets/gumyo/spotify-admin/spotify-admin.constant'

type SpotifyConditionOptions = {
    query: { isActive?: boolean; accountId?: number }
    userCondition: ListCondition | null
    /** Name of the account in the first row of the list. */
    accountName?: string
}

const UNKNOWN_ACCOUNT_TEXT = '고른 계정'

/** Conditions that are on in a Spotify list. An account is only known by its number when the list is empty, so its kind is shown instead. */
export const getSpotifyConditions = ({
    query: { isActive, accountId },
    userCondition,
    accountName = UNKNOWN_ACCOUNT_TEXT,
}: SpotifyConditionOptions): readonly ListCondition[] => [
    ...(isActive === undefined
        ? []
        : [{ name: '사용 여부', value: isActive ? SPOTIFY_ACTIVE_LABEL.ON : SPOTIFY_ACTIVE_LABEL.OFF, params: ['isActive'] }]),
    ...(accountId === undefined ? [] : [{ name: '계정', value: accountName, params: ['accountId'] }]),
    ...(userCondition ? [userCondition] : []),
]
