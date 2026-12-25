import 'server-only'
import { z } from 'zod'
import { createEnv } from '@shared/server/create-env'

const ENABLED_VALUE = '1'

const verificationSchema = z.string().trim().optional()

export const getEnv = createEnv('BLOG_', {
    ANALYTICS_ENABLED: z
        .string()
        .optional()
        .transform((value) => value === ENABLED_VALUE),
    GOOGLE_SITE_VERIFICATION: verificationSchema,
    NAVER_SITE_VERIFICATION: verificationSchema,
    BING_SITE_VERIFICATION: verificationSchema,
})
