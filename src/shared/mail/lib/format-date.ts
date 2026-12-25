import { format, formatDistanceToNow } from 'date-fns'
import { enUS, ko } from 'date-fns/locale'

const DATE_TIME_PATTERN = 'PPp'

const getDateLocale = (locale: string) => (locale === 'ko' ? ko : enUS)

/** Reads the time zone of the runtime, so call it only where the browser renders. */
export const formatDateTime = (date: string | number | Date, locale: string, pattern = DATE_TIME_PATTERN) =>
    format(new Date(date), pattern, { locale: getDateLocale(locale) })

export const formatRelativeTime = (date: string | number | Date, locale: string) =>
    formatDistanceToNow(new Date(date), { addSuffix: true, locale: getDateLocale(locale) })
