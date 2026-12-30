import { format } from 'date-fns'
import { enUS, ko } from 'date-fns/locale'

const DATE_TIME_PATTERN = 'PPp'

const getDateLocale = (locale: string) => (locale === 'ko' ? ko : enUS)

/** For words that go into a mail, where the reader of the mail expects the notation of its language. Reads the time zone of the runtime, so call it only where the browser renders. */
export const formatDateTime = (date: string | number | Date, locale: string) =>
    format(new Date(date), DATE_TIME_PATTERN, { locale: getDateLocale(locale) })
