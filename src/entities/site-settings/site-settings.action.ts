'use server'

import { SITE_SETTINGS_CACHE_TAG } from '@entities/site-settings/site-settings'
import { adminSiteSettingsApiSchema, type SiteSettingsSaveRequest, siteSettingsSaveRequestSchema } from '@entities/site-settings/site-settings.schema'
import { runHubAction } from '@shared/api/run-hub-action'

export const saveSiteSettingsAction = async (input: SiteSettingsSaveRequest) =>
    runHubAction({
        input,
        inputSchema: siteSettingsSaveRequestSchema,
        request: (body) => ({ method: 'PUT', path: '/api/blog/admin/site-settings', body }),
        responseSchema: adminSiteSettingsApiSchema,
        invalidate: () => [SITE_SETTINGS_CACHE_TAG],
    })
