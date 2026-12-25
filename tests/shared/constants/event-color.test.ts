import { describe, expect, test } from 'bun:test'
import { EVENT_COLOR_LABEL, EVENT_COLORS, GROUP_COLOR_FALLBACK, isEventColor, resolveGroupColor } from '@shared/constants/event-color'

describe('일정 색', () => {
    test('색마다 이름이 하나씩 있다', () => {
        expect(Object.keys(EVENT_COLOR_LABEL)).toEqual([...EVENT_COLORS])
        expect(new Set(Object.values(EVENT_COLOR_LABEL)).size).toBe(EVENT_COLORS.length)
    })

    test('목록에 있는 클래스 이름만 색으로 본다', () => {
        expect(isEventColor('bg-blue-500')).toBe(true)
        expect(isEventColor('bg-blue-600')).toBe(false)
        expect(isEventColor('#3b82f6')).toBe(false)
    })

    test('색이 없거나 목록 밖이면 회색으로 보인다', () => {
        expect(resolveGroupColor('bg-pink-500')).toBe('bg-pink-500')
        expect([undefined, null, '', '#3b82f6'].map(resolveGroupColor)).toEqual(Array(4).fill(GROUP_COLOR_FALLBACK))
    })
})
