import type { MemoReminder, MemoRepeat } from '@entities/memo/reminder/reminder.schema'

/** Before a moment, and before nine in the morning of a day without a time. */
export const TIMED_LEADS = ['PT0M', 'PT5M', 'PT10M', 'PT30M', 'PT1H', 'P1D'] as const
export const DAY_LEADS = ['PT0M', 'P1D', 'P2D', 'P7D'] as const

export type ReminderLead = (typeof TIMED_LEADS)[number] | (typeof DAY_LEADS)[number]

export const REPEAT_CHOICES = ['daily', 'weekdays', 'weekly', 'monthly', 'yearly'] as const

export type RepeatChoice = (typeof REPEAT_CHOICES)[number]

const PERIOD = /^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:0S)?)?$/
const UNIT_MINUTES = [7 * 24 * 60, 24 * 60, 60, 1]
const WORKDAYS = ['MO', 'TU', 'WE', 'TH', 'FR']

const REPEATS: Readonly<Record<RepeatChoice, MemoRepeat>> = {
    daily: { freq: 'DAILY' },
    weekdays: { freq: 'WEEKLY', byDay: WORKDAYS },
    weekly: { freq: 'WEEKLY' },
    monthly: { freq: 'MONTHLY' },
    yearly: { freq: 'YEARLY' },
}

/** `null` for what is not a period. */
export const countLeadMinutes = (before: string) => {
    const parts = PERIOD.exec(before)?.slice(1)
    return parts === undefined ? null : parts.reduce((sum, part, index) => sum + Number(part ?? 0) * (UNIT_MINUTES[index] ?? 0), 0)
}

/** The choice that means the same, however the period is written. */
export const findLead = (before: string, leads: readonly ReminderLead[]) =>
    leads.find((lead) => countLeadMinutes(lead) === countLeadMinutes(before)) ?? null

export const createRepeat = (choice: RepeatChoice): MemoRepeat => REPEATS[choice]

/** `null` for a rule that the app does not offer, such as every second week. */
export const findRepeatChoice = ({ freq, interval = 1, byDay = [], ...others }: MemoRepeat) => {
    if (interval !== 1 || Object.values(others).some((value) => value !== undefined && value !== null)) return null
    return (
        REPEAT_CHOICES.find((choice) => {
            const { freq: other, byDay: days = [] } = REPEATS[choice]
            return other === freq && days.length === byDay.length && days.every((day) => byDay.includes(day))
        }) ?? null
    )
}

export const createReminder = (before: ReminderLead): MemoReminder => ({ before, alert: 'notification', repeat: null })
