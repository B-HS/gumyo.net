import {
    type DisplayPreferencesInput,
    DisplayPreferencesInputSchema,
    DisplayPreferencesSchema,
} from '@entities/iidx-rank/preferences/preferences.dto'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { VIEWER_ID_HEADER } from '@shared/iidx-rank/constants/viewer'

export const fetchDisplayPreferences = () => clientFetch('/api/preferences/display', createApiDataSchema(DisplayPreferencesSchema))

export const updateDisplayPreferences = (userId: string, input: DisplayPreferencesInput) =>
    clientFetch('/api/preferences/display', createApiDataSchema(DisplayPreferencesSchema), {
        method: 'PATCH',
        body: DisplayPreferencesInputSchema.parse(input),
        headers: { [VIEWER_ID_HEADER]: userId },
    })
