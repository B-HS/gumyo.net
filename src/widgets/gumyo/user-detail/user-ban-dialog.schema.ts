import { z } from 'zod'
import { toKstRange } from '@shared/gumyo/lib/date-range'

export const BAN_PERIODS = ['1d', '7d', '30d', 'forever', 'date'] as const

export type BanPeriod = (typeof BAN_PERIODS)[number]

const SECONDS_PER_DAY = 24 * 60 * 60
const MS_PER_SECOND = 1000
const DAYS_BY_PERIOD = { '1d': 1, '7d': 7, '30d': 30 } as const

type BanEnd = { period: BanPeriod; date: string | null }

/** Seconds until the ban ends, and `undefined` for one without an end. A chosen day counts until its end in Korea. */
export const toBanSeconds = ({ period, date }: BanEnd, now = Date.now()) => {
    if (period === 'forever') return undefined
    if (period !== 'date') return DAYS_BY_PERIOD[period] * SECONDS_PER_DAY

    const { to } = toKstRange({ to: date ?? undefined })
    return Math.ceil((Date.parse(to ?? '') - now) / MS_PER_SECOND)
}

export const userBanFormSchema = z
    .object({ reason: z.string(), period: z.enum(BAN_PERIODS), date: z.string().nullable() })
    .superRefine((values, context) => {
        if (values.period !== 'date') return
        if (values.date === null) {
            context.addIssue({ code: 'custom', path: ['date'], message: '날짜를 고르세요.' })
            return
        }

        const isFuture = (toBanSeconds(values) ?? 0) > 0
        if (!isFuture) context.addIssue({ code: 'custom', path: ['date'], message: '지난 날짜는 고를 수 없습니다.' })
    })

export type UserBanFormValues = z.infer<typeof userBanFormSchema>
