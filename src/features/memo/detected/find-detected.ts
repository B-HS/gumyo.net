import { addDaysToDateOnly, countDaysBetweenDateOnly, isDateOnly } from '@shared/lib/date-only'

export type Detected = { from: number; to: number } & ({ type: 'phone'; number: string } | { type: 'date'; text: string })

/** The hour is missing for a whole day. */
export type DetectedDay = { day: string; time: { hour: number; minute: number } | null }

const PHONE = /(?<![\d.-])(?:\+\d{1,3}[ -]?\d{1,4}[ -]\d{3,4}[ -]\d{4}|0\d{1,2}[ -]\d{3,4}[ -]\d{4}|01\d{8,9}|1[5-9]\d{2}-\d{4})(?![\d-])/g

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'] as const
const MONTH =
    '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)'
const DAY_WORDS = new Map([
    ['오늘', 0],
    ['내일', 1],
    ['모레', 2],
    ['today', 0],
    ['tomorrow', 1],
    ['今日', 0],
    ['明日', 1],
    ['明後日', 2],
])
const TIME_PARTS = [
    String.raw`(?<half>오전|오후|午前|午後)\s?(?<halfHour>\d{1,2})(?:(?:시|時)(?:\s?(?<halfMinute>\d{1,2})(?:분|分))?|:(?<halfClock>\d{2}))`,
    String.raw`(?<clockHour>\d{1,2}):(?<clockMinute>\d{2})(?:\s?(?<clockHalf>[ap]m))?`,
    String.raw`(?<plainHour>\d{1,2})(?:시|時)(?:\s?(?<plainMinute>\d{1,2})(?:분|分))?`,
    String.raw`(?<englishHour>\d{1,2})\s?(?<englishHalf>[ap]m)`,
]
const TIME = `(?:${TIME_PARTS.join('|')})`
const DAYS = [
    String.raw`(?<!\d)(?<year>\d{4})(?:[-./]|년\s?|年)\s?(?<month>\d{1,2})(?:[-./]|월\s?|月)\s?(?<day>\d{1,2})(?:일|日)?(?!\d)`,
    String.raw`(?<!\d)(?<shortMonth>\d{1,2})(?:월\s?|月)(?<shortDay>\d{1,2})(?:일|日)`,
    String.raw`\b(?<name>${MONTH})\.?\s(?<nameDay>\d{1,2})(?:st|nd|rd|th)?(?:,?\s(?<nameYear>\d{4}))?\b`,
]
const WEEKDAY = String.raw`(?:\s?\([월화수목금토일月火水木金土]\))?`
const FULL_DATE = `(?:${DAYS.join('|')})${WEEKDAY}`
/** A word such as "tomorrow" alone is only a word. */
const DATE_SOURCE = String.raw`(?:${FULL_DATE}(?:,?\s(?:at\s)?${TIME})?|(?<word>${[...DAY_WORDS.keys()].toSorted((left, right) => right.length - left.length).join('|')})\s?(?:at\s)?`
const renameTimes = (source: string) => source.replaceAll(/\(\?<(\w+)>/g, '(?<word_$1>')
const DATE = new RegExp(`${DATE_SOURCE}${renameTimes(TIME)})`, 'gi')

const HALF_DAY = 12
/** A day that has passed longer ago than this and has no year is one of the next year. */
const PAST_DAYS = 180

const pad = (value: string | number, length = 2) => String(value).padStart(length, '0')

const readTime = (groups: Readonly<Record<string, string | undefined>>, prefix: string) => {
    const get = (name: string) => groups[`${prefix}${name}`]
    const hourText = get('halfHour') ?? get('clockHour') ?? get('plainHour') ?? get('englishHour')
    if (hourText === undefined) return null
    const minute = Number(get('halfMinute') ?? get('halfClock') ?? get('clockMinute') ?? get('plainMinute') ?? 0)
    const half = (get('half') ?? get('clockHalf') ?? get('englishHalf') ?? '').toLowerCase()
    const isAfternoon = ['오후', '午後', 'pm'].includes(half)
    const hour = half === '' ? Number(hourText) : (Number(hourText) % HALF_DAY) + (isAfternoon ? HALF_DAY : 0)
    return hour < 24 && minute < 60 ? { hour, minute } : null
}

const readDay = (groups: Readonly<Record<string, string | undefined>>, today: string) => {
    const { word, year, month, day, shortMonth, shortDay, name, nameDay, nameYear } = groups
    if (word !== undefined) return addDaysToDateOnly(today, DAY_WORDS.get(word.toLowerCase()) ?? 0)
    if (year !== undefined) return `${year}-${pad(month ?? '')}-${pad(day ?? '')}`
    const namedMonth = name === undefined ? '' : MONTHS.findIndex((start) => name.toLowerCase().startsWith(start)) + 1
    const monthAndDay = `${pad(shortMonth ?? namedMonth)}-${pad(shortDay ?? nameDay ?? '')}`
    if (nameYear !== undefined) return `${nameYear}-${monthAndDay}`
    const thisYear = Number(today.slice(0, 4))
    const near = `${thisYear}-${monthAndDay}`
    return isDateOnly(near) && countDaysBetweenDateOnly(near, today) > PAST_DAYS ? `${thisYear + 1}-${monthAndDay}` : near
}

/** Reads what a found date means as seen from a day. `null` for a day that no month has. */
export const readDetectedDay = (text: string, today: string): DetectedDay | null => {
    const groups = text.matchAll(DATE).next().value?.groups
    if (groups === undefined) return null
    const day = readDay(groups, today)
    return isDateOnly(day) ? { day, time: readTime(groups, groups.word === undefined ? '' : 'word_') } : null
}

const ANY_DAY = '2028-02-01'

/** Finds the dates and phone numbers of a line. */
export const findDetected = (text: string): readonly Detected[] => {
    const dates = [...text.matchAll(DATE)].flatMap(({ 0: found, index }): readonly Detected[] =>
        readDetectedDay(found, ANY_DAY) === null ? [] : [{ type: 'date', from: index, to: index + found.length, text: found }],
    )
    const phones = [...text.matchAll(PHONE)].flatMap(({ 0: found, index }): readonly Detected[] => {
        const isInDate = dates.some(({ from, to }) => index < to && index + found.length > from)
        return isInDate ? [] : [{ type: 'phone', from: index, to: index + found.length, number: found.replaceAll(/[^\d+]/g, '') }]
    })
    return [...dates, ...phones].toSorted((left, right) => left.from - right.from)
}
