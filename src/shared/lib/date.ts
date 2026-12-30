export const KST_TIME_ZONE = 'Asia/Seoul'

const KST_OFFSET_MINUTES = 9 * 60
const KST_OFFSET_SUFFIX = '+09:00'
const MS_PER_MINUTE = 60 * 1000
const DATE_PART_LENGTH = 2

const padDatePart = (value: number) => String(value).padStart(DATE_PART_LENGTH, '0')

const toDateParts = (timestamp: number, offsetMinutes: number) => {
    const shifted = new Date(timestamp + offsetMinutes * MS_PER_MINUTE)

    return {
        year: String(shifted.getUTCFullYear()),
        month: padDatePart(shifted.getUTCMonth() + 1),
        day: padDatePart(shifted.getUTCDate()),
        hour: padDatePart(shifted.getUTCHours()),
        minute: padDatePart(shifted.getUTCMinutes()),
        second: padDatePart(shifted.getUTCSeconds()),
    }
}

type DateParts = ReturnType<typeof toDateParts>

const joinDate = ({ year, month, day }: DateParts) => `${year}.${month}.${day}`

const joinTime = ({ hour, minute }: DateParts) => `${hour}:${minute}`

const joinDateTime = (parts: DateParts) => `${joinDate(parts)} ${joinTime(parts)}`

/**
 * Splits an instant into zero-padded Korean time parts.
 * @param iso - ISO 8601 instant with a time zone. A value without one is read in the runtime's zone and gives different results on the server and in the browser
 */
export const toKstParts = (iso: string) => toDateParts(Date.parse(iso), KST_OFFSET_MINUTES)

const toLocalParts = (iso: string) => {
    const date = new Date(iso)
    return toDateParts(date.getTime(), -date.getTimezoneOffset())
}

export const formatKstDate = (iso: string) => joinDate(toKstParts(iso))

export const formatKstDateTime = (iso: string) => joinDateTime(toKstParts(iso))

export const formatKstTime = (iso: string) => joinTime(toKstParts(iso))

/** The time in Korea right now, such as `09:30`, for a note that something was saved. */
export const getCurrentKstTime = () => formatKstTime(new Date().toISOString())

export const formatKstIso = (iso: string) => {
    const { year, month, day, hour, minute, second } = toKstParts(iso)
    return `${year}-${month}-${day}T${hour}:${minute}:${second}${KST_OFFSET_SUFFIX}`
}

export const createKstIso = (date: string, time: string) => `${date}T${time}:00${KST_OFFSET_SUFFIX}`

export const getKstYear = () => toKstParts(new Date().toISOString()).year

/** Same notation as `formatKstDate` in the visitor's own time zone. Call it only where the browser renders. */
export const formatLocalDate = (iso: string) => joinDate(toLocalParts(iso))

/** Same notation as `formatKstDateTime` in the visitor's own time zone. Call it only where the browser renders. */
export const formatLocalDateTime = (iso: string) => joinDateTime(toLocalParts(iso))
