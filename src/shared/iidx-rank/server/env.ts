import { z } from 'zod'
import { createEnv } from '@shared/server/create-env'

const ENV_PREFIX = 'IIDX_'
const SECRET_MIN_LENGTH = 32
const DEVELOPMENT_DATABASE_URL = 'file:./data/iidx.db'
const DEVELOPMENT_AUTH_URL = 'http://iidx-rank.localhost:3000'
const EXTENSION_ORIGIN_PATTERN = /^chrome-extension:\/\/[a-p]{32}$/

const getRuntimeEnv = createEnv('', { NODE_ENV: z.string().optional() })

const isDevelopment = () => getRuntimeEnv().NODE_ENV === 'development'

const withDevelopmentDefault = <Schema extends z.ZodType>(schema: Schema, value: string) =>
    z.preprocess((input) => input ?? (isDevelopment() ? value : undefined), schema)

const splitList = (value: string) =>
    value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)

export const getDatabaseEnv = createEnv(ENV_PREFIX, {
    DATABASE_URL: withDevelopmentDefault(z.string(), DEVELOPMENT_DATABASE_URL),
    TURSO_AUTH_TOKEN: z.string().optional(),
})

export const getEnv = createEnv(ENV_PREFIX, {
    BETTER_AUTH_URL: withDevelopmentDefault(z.url(), DEVELOPMENT_AUTH_URL),
    BETTER_AUTH_SECRET: z.string().min(SECRET_MIN_LENGTH),
    ADMIN_BOOTSTRAP_EMAILS: z
        .string()
        .default('')
        .transform((value) => splitList(value.toLowerCase()))
        .pipe(z.array(z.email())),
    CRON_SECRET: z.string().min(SECRET_MIN_LENGTH).optional(),
    R2_ACCESS_KEY: z.string().optional(),
    R2_SECRET_KEY: z.string().optional(),
    R2_URL: z.url().optional(),
    GITHUB_CLIENT_ID: z.string().optional(),
    GITHUB_SECRET_KEY: z.string().optional(),
    NAVER_CLIENT_ID: z.string().optional(),
    NAVER_SECRET_KEY: z.string().optional(),
    EXTENSION_ORIGINS: z
        .string()
        .default('')
        .transform(splitList)
        .pipe(z.array(z.string().regex(EXTENSION_ORIGIN_PATTERN))),
})
