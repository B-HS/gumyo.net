import { describe, expect, test } from 'bun:test'
import { getEventColor } from '@entities/hub-calendar/get-event-color'
import type { CalendarGroup } from '@entities/hub-calendar/hub-calendar.type'
import { GROUP_COLOR_FALLBACK } from '@shared/constants/event-color'

const GROUPS: CalendarGroup[] = [{ id: 'work', name: '업무', color: 'bg-red-500', sortOrder: 0, isVisible: true }]

describe('getEventColor', () => {
    test.each([
        ['일정의 색이 그룹의 색보다 먼저다', { color: 'bg-green-500', groupId: 'work' }, 'bg-green-500'],
        ['색이 없으면 그룹의 색을 쓴다', { groupId: 'work' }, 'bg-red-500'],
        ['그룹도 없으면 기본색을 쓴다', { groupId: null }, GROUP_COLOR_FALLBACK],
        ['일정이 없으면 기본색을 쓴다', undefined, GROUP_COLOR_FALLBACK],
    ])('%s', (_, event, expected) => {
        expect(getEventColor(event, GROUPS)).toBe(expected)
    })
})
