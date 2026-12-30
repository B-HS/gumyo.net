import { MS_PER_DAY } from '@shared/lib/date-only'

const EXPIRY_WARNING_DAYS = 14

/** Days until a token stops working, rounded up. `null` while there is nothing to warn about, `0` once it has expired. */
export const getExpiryWarningDays = (expiresAt: string | null, now: number) => {
    if (expiresAt === null) return null
    const days = Math.max(0, Math.ceil((Date.parse(expiresAt) - now) / MS_PER_DAY))
    return days > EXPIRY_WARNING_DAYS ? null : days
}
