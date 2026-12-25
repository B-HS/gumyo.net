import { z } from 'zod'
import { createEnv } from '@shared/server/create-env'
import { isAiEncryptionKeyValid } from '@shared/trip/server/is-ai-encryption-key-valid'

const ENV_PREFIX = 'TRIP_'
const MOCK_ON = '1'
const CRON_SECRET_MIN_LENGTH = 32

const optionalText = z
    .string()
    .optional()
    .transform((value) => value?.trim() || undefined)

const optionalUrl = optionalText.pipe(z.url().optional())

const getProductionEnv = createEnv(ENV_PREFIX, {
    AI_PROVIDER_MOCK: optionalText.refine((value) => value !== MOCK_ON, '운영에서 켤 수 없다'),
    APP_ENCRYPTION_KEY: optionalText.refine((value) => value === undefined || isAiEncryptionKeyValid(value), '형식이 틀리면 AI 메뉴가 사라진다'),
})

const getRuntimeEnv = createEnv('', { NODE_ENV: z.string().optional() })

/** The migration script needs only this part, so it runs without the other settings of the site. */
export const getDatabaseEnv = createEnv(ENV_PREFIX, { DATABASE_URL: z.string().min(1) })

export const getEnv = createEnv(ENV_PREFIX, {
    BETTER_AUTH_SECRET: z.string().min(1),
    BETTER_AUTH_URL: z.url(),
    SEED_OWNER_EMAIL: z.string().default(''),
    R2_ACCOUNT_ID: optionalText,
    R2_ACCESS_KEY_ID: optionalText,
    R2_SECRET_ACCESS_KEY: optionalText,
    R2_BUCKET: optionalText,
    R2_PUBLIC_BASE_URL: optionalUrl,
    GITHUB_CLIENT_ID: optionalText,
    GITHUB_CLIENT_SECRET: optionalText,
    NAVER_CLIENT_ID: optionalText,
    NAVER_CLIENT_SECRET: optionalText,
    EMAIL_WORKER_URL: optionalUrl,
    EMAIL_WORKER_TOKEN: optionalText,
    EMAIL_FROM: optionalText,
    APP_ENCRYPTION_KEY: optionalText,
    CRON_SECRET: optionalText.pipe(z.string().min(CRON_SECRET_MIN_LENGTH).optional()),
    AI_PROVIDER_MOCK: optionalText.transform((value) => value === MOCK_ON),
})

export type Env = ReturnType<typeof getEnv>

/**
 * Reads every setting for `check:env`. In production it also fails when the fake AI provider is on or the encryption key is malformed.
 * `getEnv` accepts both, so that a production build can be tried locally.
 */
export const checkEnv = () => {
    getDatabaseEnv()
    getEnv()
    if (getRuntimeEnv().NODE_ENV === 'production') getProductionEnv()
}
