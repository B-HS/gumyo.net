import 'server-only'
import {
    type DisplayPreferences,
    type DisplayPreferencesInput,
    DisplayPreferencesInputSchema,
    DisplayPreferencesSchema,
} from '@entities/iidx-rank/preferences/preferences.dto'
import { getPreferencesRevision, readDisplayPreferences, writeDisplayPreferences } from '@entities/iidx-rank/preferences/preferences.storage'
import { PREFERENCES_CACHE_REVALIDATE_SECONDS } from '@shared/iidx-rank/constants/display'
import { userPreferencesTag } from '@shared/iidx-rank/server/cache-tags'
import { createCachedQuery } from '@shared/iidx-rank/server/create-cached-query'

const getPreferencesByRevision = createCachedQuery<[userId: string, revision: number], DisplayPreferences>(
    'display-preferences',
    readDisplayPreferences,
    { revalidate: PREFERENCES_CACHE_REVALIDATE_SECONDS, tags: (userId) => [userPreferencesTag(userId)] },
)

export const getDisplayPreferences = async (userId: string) => {
    const validatedUserId = DisplayPreferencesSchema.shape.userId.parse(userId)
    return await getPreferencesByRevision(validatedUserId, await getPreferencesRevision(validatedUserId))
}

export const saveDisplayPreferences = async (userId: string, input: DisplayPreferencesInput) =>
    await writeDisplayPreferences(DisplayPreferencesSchema.shape.userId.parse(userId), DisplayPreferencesInputSchema.parse(input))
