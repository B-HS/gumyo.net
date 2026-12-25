'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { updateDisplayPreferences } from '@entities/iidx-rank/preferences/preferences.api'
import type { DisplayPreferencesInput } from '@entities/iidx-rank/preferences/preferences.dto'
import { displayPreferencesQueryOptions } from '@entities/iidx-rank/preferences/preferences.query-options'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { getSaveErrorKey } from '@shared/iidx-rank/lib/get-save-error-key'
import { IIDX_QUERY_KEY } from '@shared/iidx-rank/query/query-key'

const DISPLAY_PREFERENCES_SAVE_SCOPE_ID = 'display-preferences-save'

export const useDisplayPreferences = (userId: string, enabled: boolean) => useQuery({ ...displayPreferencesQueryOptions(userId), enabled })

export const useSaveDisplayPreferences = (userId: string) => {
    const t = useTranslations()

    return useToastMutation({
        mutationFn: (input: DisplayPreferencesInput) => updateDisplayPreferences(userId, input),
        toErrorMessage: (error) => t(getSaveErrorKey(error, 'display.saveError')),
        invalidate: [IIDX_QUERY_KEY.PREFERENCES.DISPLAY(userId)],
        scope: { id: DISPLAY_PREFERENCES_SAVE_SCOPE_ID },
    })
}
