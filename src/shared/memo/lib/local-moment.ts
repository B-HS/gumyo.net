import { formatLocalDateTime } from '@shared/lib/date'

/** The time that a day gets when it needs one. */
export const FIRST_TIME = '09:00'
/** Steps in which the times can be chosen. */
export const MINUTE_STEP = 5

const DAY_LENGTH = 10

/** The instant of a day and a time on this device. */
export const createLocalMoment = (day: string, time: string) => new Date(`${day}T${time}:00`).toISOString()

/** The day and the time that an instant has on this device. */
export const readLocalMoment = (moment: string) => {
    const local = formatLocalDateTime(moment)
    return { day: local.slice(0, DAY_LENGTH), time: local.slice(-FIRST_TIME.length) }
}
