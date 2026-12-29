import { describe, expect, test } from 'bun:test'
import {
    countLeadMinutes,
    createRepeat,
    DAY_LEADS,
    findLead,
    findRepeatChoice,
    REPEAT_CHOICES,
    TIMED_LEADS,
} from '@entities/memo/reminder/reminder-choices'
import { reminderSchema } from '@entities/memo/reminder/reminder.schema'
import { getSnoozeEnd } from '@features/memo/reminder/snooze-choices'

describe('how long before', () => {
    test('is counted in minutes', () => {
        expect(['PT0M', 'PT15M', 'PT1H30M', 'P1D', 'P1W', 'P1DT2H', 'PT0S'].map(countLeadMinutes)).toEqual([0, 15, 90, 1440, 10_080, 1560, 0])
        expect(countLeadMinutes('soon')).toBeNull()
    })

    test('finds the choice that means the same', () => {
        expect(findLead('P1W', DAY_LEADS)).toBe('P7D')
        expect(findLead('PT60M', TIMED_LEADS)).toBe('PT1H')
        expect(findLead('PT15M', TIMED_LEADS)).toBeNull()
    })
})

describe('reminders', () => {
    test('are read from a text and keep what the app does not know', () => {
        expect(reminderSchema.parse('PT15M')).toEqual({ before: 'PT15M', alert: 'notification', repeat: null })
        const repeat = { freq: 'MONTHLY' as const, byMonthDay: [1, 15] }
        expect(reminderSchema.parse({ alert: 'alarm', repeat })).toEqual({ before: 'PT0M', alert: 'alarm', repeat })
    })

    test('offer the rules that they can read', () => {
        expect(REPEAT_CHOICES.map((choice) => findRepeatChoice(createRepeat(choice)))).toEqual([...REPEAT_CHOICES])
        expect(findRepeatChoice({ freq: 'WEEKLY', byDay: ['FR', 'TH', 'WE', 'TU', 'MO'] })).toBe('weekdays')
        expect(findRepeatChoice({ freq: 'WEEKLY', interval: 2 })).toBeNull()
        expect(findRepeatChoice({ freq: 'WEEKLY', byDay: ['MO'] })).toBeNull()
        expect(findRepeatChoice({ freq: 'DAILY', count: 3 })).toBeNull()
    })

    test('ring again at nine of the next morning', () => {
        const end = getSnoozeEnd('morning', new Date(2026, 11, 31, 22, 30))
        expect([end.getFullYear(), end.getMonth(), end.getDate(), end.getHours()]).toEqual([2027, 0, 1, 9])
    })
})
