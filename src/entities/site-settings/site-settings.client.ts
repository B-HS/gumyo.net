'use client'

import { adminSiteSettingsApiSchema } from '@entities/site-settings/site-settings.schema'
import { fetchHub } from '@shared/api/client-fetch'

export const fetchAdminSiteSettings = async () => fetchHub('/api/blog/admin/site-settings', adminSiteSettingsApiSchema)
