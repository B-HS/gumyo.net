import type { Lang } from '@shared/trender/constants/article-filter'

const MS_PER_MINUTE = 60 * 1000
const MINUTES_PER_HOUR = 60
const KST_OFFSET_MINUTES = 9 * MINUTES_PER_HOUR
const MIN_YEAR = 1000
const MAX_YEAR = 9999
const DATE_PART_LENGTH = 2

const DEFAULT_OFFSET_MINUTES: Record<Lang, number> = { ko: KST_OFFSET_MINUTES, ja: KST_OFFSET_MINUTES, en: 0 }

const ZONE_OFFSET_HOURS = new Map([
    ['Z', 0],
    ['UT', 0],
    ['UTC', 0],
    ['GMT', 0],
    ['JST', 9],
    ['KST', 9],
    ['EST', -5],
    ['EDT', -4],
    ['CST', -6],
    ['CDT', -5],
    ['MST', -7],
    ['MDT', -6],
    ['PST', -8],
    ['PDT', -7],
])

const TRAILING_COMMENT = /\s*\([^()]*\)$/
const ZONE = new RegExp(`(:\\d{2}(?:\\.\\d+)?)\\s*(?:(${[...ZONE_OFFSET_HOURS.keys()].join('|')})|([+-])(\\d{2}):?(\\d{2}))$`, 'i')
const NUMERIC_DATE = /^(\d{4})[-./](\d{1,2})[-./](\d{1,2})(?:[T\s]+(\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?)?$/i

const padDatePart = (value = '0') => value.padStart(DATE_PART_LENGTH, '0')

const splitZone = (text: string) => {
    const match = ZONE.exec(text)
    if (!match) return { dateTime: text, offsetMinutes: null }

    const [zone, seconds, name, sign, hours, minutes] = match
    const dateTime = `${text.slice(0, -zone.length)}${seconds}`
    if (name) return { dateTime, offsetMinutes: (ZONE_OFFSET_HOURS.get(name.toUpperCase()) ?? 0) * MINUTES_PER_HOUR }

    const size = Number(hours) * MINUTES_PER_HOUR + Number(minutes)
    return { dateTime, offsetMinutes: sign === '-' ? -size : size }
}

const readAsUtc = (dateTime: string) => {
    const match = NUMERIC_DATE.exec(dateTime)
    if (!match) return Date.parse(`${dateTime} GMT`)

    const [, year, month, day, hour, minute, second] = match
    return Date.parse(`${year}-${padDatePart(month)}-${padDatePart(day)}T${padDatePart(hour)}:${padDatePart(minute)}:${padDatePart(second)}Z`)
}

/**
 * Reads the date of a feed as an RFC 3339 instant. An unreadable date gives `null`, and a future date stays as written.
 * @param lang - decides the zone of a date without one: Korean time for `ko` and `ja`, UTC for `en`
 */
export const parsePublishedAt = (value: string | null, lang: Lang) => {
    if (!value) return null

    const { dateTime, offsetMinutes } = splitZone(value.trim().replace(TRAILING_COMMENT, ''))
    const date = new Date(readAsUtc(dateTime) - (offsetMinutes ?? DEFAULT_OFFSET_MINUTES[lang]) * MS_PER_MINUTE)
    const year = date.getUTCFullYear()
    return year >= MIN_YEAR && year <= MAX_YEAR ? date.toISOString() : null
}
