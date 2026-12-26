import 'server-only'
import { DisplayPreferencesSchema } from '@entities/iidx-rank/preferences/preferences.dto'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { fetchIidxAsViewer } from '@shared/iidx-rank/api/iidx-server-request'

export const getDisplayPreferences = () => fetchIidxAsViewer('/preferences/display', createApiDataSchema(DisplayPreferencesSchema))
