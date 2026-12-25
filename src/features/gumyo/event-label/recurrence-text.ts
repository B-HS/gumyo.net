import type { CalendarEvent } from '@entities/hub-calendar/hub-calendar.type'
import { addDaysToDateOnly, DATE_ONLY_FORMAT, isDateOnly } from '@shared/lib/date-only'

type RecurrenceRule = NonNullable<CalendarEvent['rrule']>

const FREQUENCY_TEXT = new Map([
    ['DAILY', { every: '매일', unit: '일' }],
    ['WEEKLY', { every: '매주', unit: '주' }],
    ['MONTHLY', { every: '매월', unit: '개월' }],
    ['YEARLY', { every: '매년', unit: '년' }],
])

const UNKNOWN_FREQUENCY_TEXT = '반복'

const WEEKDAY_TEXT = new Map([
    ['MO', '월'],
    ['TU', '화'],
    ['WE', '수'],
    ['TH', '목'],
    ['FR', '금'],
    ['SA', '토'],
    ['SU', '일'],
])

const ORDINAL_TEXT = ['첫째', '둘째', '셋째', '넷째', '다섯째']
const WEEKDAY_LENGTH = 2
const TIME_START = DATE_ONLY_FORMAT.length + 1
const TIME_END = TIME_START + 'HH:mm'.length

const formatFrequency = ({ freq, interval = 1 }: RecurrenceRule) => {
    const text = FREQUENCY_TEXT.get(freq)
    if (!text) return UNKNOWN_FREQUENCY_TEXT
    return interval > 1 ? `${interval}${text.unit}마다` : text.every
}

const formatPositionFromEnd = (position: number) => (position === -1 ? '마지막' : `끝에서 ${-position}번째`)

const formatWeekday = (day: string) => {
    const weekday = WEEKDAY_TEXT.get(day.slice(-WEEKDAY_LENGTH)) ?? day
    const position = Number(day.slice(0, -WEEKDAY_LENGTH))
    if (!position) return weekday
    return `${position < 0 ? formatPositionFromEnd(position) : (ORDINAL_TEXT[position - 1] ?? `${position}번째`)} ${weekday}`
}

const formatMonthDay = (day: number) => (day < 0 ? `${formatPositionFromEnd(day)} 날` : `${day}일`)

const findLastDate = (until: string, startTime = '') => {
    const date = until.slice(0, DATE_ONLY_FORMAT.length)
    if (!isDateOnly(date)) return undefined
    return until.slice(TIME_START, TIME_END) < startTime ? addDaysToDateOnly(date, -1) : date
}

/**
 * Writes a recurrence rule in one Korean line, such as `매주 월, 수 / 10회 / 2026-12-31까지`. An event that does not repeat gives `undefined`.
 * A rule that ends before the event begins on its last day names the day before, because splitting a recurring event leaves such an end.
 */
export const formatRecurrence = ({ rrule, startTime }: Pick<CalendarEvent, 'rrule' | 'startTime'>) => {
    if (!rrule) return undefined

    const { count, until, byDay = [], byMonth = [], byMonthDay = [] } = rrule
    const days = [byMonth.map((month) => `${month}월`), byMonthDay.map(formatMonthDay), byDay.map(formatWeekday)].map((texts) => texts.join(', '))
    const lastDate = until && findLastDate(until, startTime)

    return [[formatFrequency(rrule), ...days].filter(Boolean).join(' '), count && `${count}회`, lastDate && `${lastDate}까지`]
        .filter(Boolean)
        .join(' / ')
}
