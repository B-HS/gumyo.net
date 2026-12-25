import { z } from 'zod'
import {
    METRICS_TOKEN_MAX_ALIAS_LENGTH,
    METRICS_TOKEN_MAX_DAILY_LIMIT,
    METRICS_TOKEN_SCOPES,
    type MetricsTokenInput,
} from '@entities/gumyo/metrics-token/metrics-token.schema'
import { formatCount } from '@shared/ui/format-count'

export const TOKEN_LIFETIMES = ['30d', '90d', '1y', 'forever'] as const

export type TokenLifetime = (typeof TOKEN_LIFETIMES)[number]

const DAYS_BY_LIFETIME = { '30d': 30, '90d': 90, '1y': 365, 'forever': undefined } as const satisfies Record<TokenLifetime, number | undefined>
const WHOLE_NUMBER = /^\d+$/

const isDailyLimit = (value: string) =>
    value === '' || (WHOLE_NUMBER.test(value) && Number(value) >= 1 && Number(value) <= METRICS_TOKEN_MAX_DAILY_LIMIT)

export const metricsTokenFormSchema = z.object({
    alias: z
        .string()
        .trim()
        .min(1, '별칭을 입력하세요.')
        .refine((value) => [...value].length <= METRICS_TOKEN_MAX_ALIAS_LENGTH, `${METRICS_TOKEN_MAX_ALIAS_LENGTH}자까지 입력할 수 있습니다.`),
    scope: z.enum(METRICS_TOKEN_SCOPES),
    lifetime: z.enum(TOKEN_LIFETIMES),
    dailyLimit: z
        .string()
        .trim()
        .refine(isDailyLimit, `1~${formatCount(METRICS_TOKEN_MAX_DAILY_LIMIT)} 사이의 정수를 입력하세요.`),
})

export type MetricsTokenFormValues = z.infer<typeof metricsTokenFormSchema>

/** Turns checked form values into the body of the hub, which uses its own daily limit when none is sent. */
export const toMetricsTokenInput = ({ alias, scope, lifetime, dailyLimit }: MetricsTokenFormValues): MetricsTokenInput => ({
    alias,
    scope,
    expiresInDays: DAYS_BY_LIFETIME[lifetime],
    dailyLimit: dailyLimit === '' ? undefined : Number(dailyLimit),
})
