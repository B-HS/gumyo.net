export const SNOOZE_CHOICES = ['minutes', 'hour', 'morning'] as const

export type SnoozeChoice = (typeof SNOOZE_CHOICES)[number]

const TEN_MINUTES_MS = 10 * 60 * 1000
const HOUR_MS = 60 * 60 * 1000
const MORNING_HOUR = 9

/** When something rings again that is put off now. */
export const getSnoozeEnd = (choice: SnoozeChoice, now: Date) => {
    if (choice === 'minutes') return new Date(now.getTime() + TEN_MINUTES_MS)
    if (choice === 'hour') return new Date(now.getTime() + HOUR_MS)
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, MORNING_HOUR)
}
