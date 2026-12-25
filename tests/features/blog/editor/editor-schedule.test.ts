import { describe, expect, test } from 'bun:test'
import { createDefaultSchedule } from '@features/blog/editor/create-default-schedule'
import { createInitialSchedule } from '@features/blog/editor/create-initial-schedule'
import { toKstScheduleParts } from '@features/blog/editor/to-kst-schedule-parts'
import { validateSchedule } from '@features/blog/editor/validate-schedule'

const NOW = Date.parse('2026-12-25T00:00:00.000Z')

describe('예약 시각', () => {
    test('자정은 한국의 다음 날 00:00 이다', () => {
        expect(toKstScheduleParts('2026-12-24T15:00:00.000Z')).toEqual({ date: '2026-12-25', time: '00:00' })
    })

    test('한국에서 해가 바뀐 시각은 새해 날짜다', () => {
        expect(toKstScheduleParts('2026-12-31T15:05:00.000Z')).toEqual({ date: '2027-01-01', time: '00:05' })
    })

    test('기본값은 한 시간 뒤를 5분 단위로 올린다', () => {
        expect(createDefaultSchedule(Date.parse('2026-12-31T13:56:01.000Z'))).toEqual({ date: '2027-01-01', time: '00:00' })
        expect(createDefaultSchedule(NOW)).toEqual({ date: '2026-12-25', time: '10:00' })
    })

    test('예약 글만 저장된 시각으로 시작한다', () => {
        expect(createInitialSchedule({ status: 'scheduled', publishedAt: '2026-12-26T01:30:00.000Z' })).toEqual({
            mode: 'schedule',
            date: '2026-12-26',
            time: '10:30',
        })
        expect(createInitialSchedule({ status: 'published', publishedAt: '2026-12-26T01:30:00.000Z' }).mode).toBe('now')
    })

    test('비었거나 너무 이르거나 너무 먼 시각을 거른다', () => {
        expect(validateSchedule({ date: '', time: '10:00' }, NOW)).toContain('고르세요')
        expect(validateSchedule({ date: '2026-12-25', time: '09:00' }, NOW)).toContain('1분 뒤')
        expect(validateSchedule({ date: '2026-12-25', time: '09:01' }, NOW)).toBeNull()
        expect(validateSchedule({ date: '2027-12-26', time: '09:00' }, NOW)).toBeNull()
        expect(validateSchedule({ date: '2027-12-26', time: '09:01' }, NOW)).toContain('366일')
    })
})
