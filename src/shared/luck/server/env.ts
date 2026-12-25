import { z } from 'zod'
import { createEnv } from '@shared/server/create-env'

const WEB_PROTOCOL = /^https?$/
const DEFAULT_ALLOWED_ORIGIN = 'https://luck.gumyo.net'

export const getLuckEnv = createEnv('LUCK_', {
    TURSO_DATABASE_URL: z.string(),
    TURSO_AUTH_TOKEN: z.string().optional(),
    ALLOWED_ORIGIN: z
        .url({ protocol: WEB_PROTOCOL })
        .transform((url) => new URL(url).origin)
        .default(DEFAULT_ALLOWED_ORIGIN),
})
