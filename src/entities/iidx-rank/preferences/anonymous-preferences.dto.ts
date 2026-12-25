import { DisplayPreferencesInputSchema } from '@entities/iidx-rank/preferences/preferences.dto'
import { ANONYMOUS_PREFERENCES_MAX_LENGTH } from '@shared/iidx-rank/constants/display'
import { parseStoredJson } from '@shared/lib/parse-stored-json'

export const parseAnonymousPreferences = (value: string | undefined | null) => {
    if (!value || value.length > ANONYMOUS_PREFERENCES_MAX_LENGTH) return null

    return parseStoredJson(value, DisplayPreferencesInputSchema)
}
