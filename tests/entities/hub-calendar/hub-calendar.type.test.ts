import { describe, expect, test } from 'bun:test'
import {
    calendarEventListItemSchema,
    calendarEventSchema,
    calendarOccurrenceSchema,
    toCalendarEventChanges,
    toCalendarEventFormValues,
    toOccurrence,
} from '@entities/hub-calendar/hub-calendar.type'
import type { CalendarEventFormValues } from '@entities/hub-calendar/hub-calendar.validate'

const hubEvent = {
    id: 'uid-1',
    uid: 'uid-1',
    title: '회의',
    startDate: '2026-03-16',
    endDate: '2026-03-17',
    isAllDay: true,
    groupId: null,
    transp: 'OPAQUE',
    sequence: 0,
}

const values: CalendarEventFormValues = {
    title: '회의',
    description: '',
    location: '',
    isAllDay: false,
    startDate: '2026-03-16',
    endDate: '2026-03-16',
    startTime: '09:00',
    endTime: '10:00',
    groupId: null,
    color: 'bg-blue-500',
}

describe('calendarEventSchema', () => {
    test('uid 를 id 로 쓰고 종일 일정의 끝을 마지막 날로 바꾼다', () => {
        expect(calendarEventSchema.parse({ ...hubEvent, id: 'row-1' })).toEqual({
            id: 'uid-1',
            title: '회의',
            startDate: '2026-03-16',
            endDate: '2026-03-16',
            isAllDay: true,
            groupId: null,
        })
    })

    test('이틀 이상 이어지는 종일 일정은 끝에서 하루만 뺀다', () => {
        const event = calendarEventSchema.parse({ ...hubEvent, endDate: '2026-03-20' })

        expect(event).toMatchObject({ startDate: '2026-03-16', endDate: '2026-03-19' })
    })

    test('시작과 끝이 같은 날로 온 종일 일정은 끝이 시작보다 앞서지 않는다', () => {
        expect(calendarEventSchema.parse({ ...hubEvent, endDate: '2026-03-16' }).endDate).toBe('2026-03-16')
    })

    test('시각이 있는 일정의 끝 날짜는 그대로다', () => {
        const event = calendarEventSchema.parse({ ...hubEvent, isAllDay: false, startTime: '22:00', endTime: '06:00' })

        expect(event).toMatchObject({ startDate: '2026-03-16', endDate: '2026-03-17', startTime: '22:00', endTime: '06:00' })
    })

    test('null 로 온 선택 항목은 없는 것과 같다', () => {
        const event = calendarEventSchema.parse({
            ...hubEvent,
            startTime: null,
            endTime: null,
            description: null,
            color: null,
            status: null,
            rrule: null,
        })

        expect(event).toEqual(calendarEventSchema.parse(hubEvent))
    })

    test('반복 규칙을 남긴다', () => {
        expect(calendarEventSchema.parse({ ...hubEvent, rrule: { freq: 'WEEKLY', byDay: ['MO'] } }).rrule).toEqual({ freq: 'WEEKLY', byDay: ['MO'] })
    })

    test.each([{ status: 'CONFIRMED' }, { startDate: '2026-02-31' }, { groupId: undefined }, { title: null }])(
        '계약과 다르면 거절한다: %p',
        (change) => {
            expect(calendarEventSchema.safeParse({ ...hubEvent, ...change }).success).toBe(false)
        },
    )
})

describe('회차', () => {
    test('회차의 키와 날짜를 남긴다', () => {
        const occurrence = { occurrenceId: 'uid-1:2026-03-16', occurrenceDate: '2026-03-16' }

        expect(calendarOccurrenceSchema.parse({ ...hubEvent, ...occurrence })).toEqual({ ...calendarEventSchema.parse(hubEvent), ...occurrence })
    })

    test.each([{}, { occurrenceId: 'uid-1:2026-03-16' }, { occurrenceDate: '2026-03-16' }])('회차 정보가 모자라면 거절한다: %p', (occurrence) => {
        expect(calendarOccurrenceSchema.safeParse({ ...hubEvent, ...occurrence }).success).toBe(false)
    })

    test('검색한 이틀짜리 반복 일정을 다음 회차로 바꾸면 시작과 끝이 같은 날수만큼 밀리고 시각은 그대로다', () => {
        const found = calendarEventListItemSchema.parse({
            ...hubEvent,
            isAllDay: false,
            startTime: '22:00',
            endTime: '06:00',
            rrule: { freq: 'WEEKLY' },
            nextOccurrence: '2026-04-06',
        })

        expect(toOccurrence(found, found.nextOccurrence ?? '')).toMatchObject({
            startDate: '2026-04-06',
            endDate: '2026-04-07',
            startTime: '22:00',
            endTime: '06:00',
            occurrenceId: 'uid-1:2026-04-06',
            occurrenceDate: '2026-04-06',
        })
    })
})

describe('toCalendarEventFormValues', () => {
    test('없는 글과 시각은 빈 문자열이고 폼에 없는 항목은 넣지 않는다', () => {
        const event = calendarEventSchema.parse({ ...hubEvent, color: 'bg-red-500', status: 'tentative', rrule: { freq: 'DAILY' } })

        expect(toCalendarEventFormValues(event)).toStrictEqual({
            title: '회의',
            description: '',
            location: '',
            isAllDay: true,
            startDate: '2026-03-16',
            endDate: '2026-03-16',
            startTime: '',
            endTime: '',
            groupId: null,
            color: 'bg-red-500',
            status: 'tentative',
        })
    })

    test('있는 값은 그대로다', () => {
        const texts = { description: '주간 회의', location: '회의실', startTime: '09:00', endTime: '10:00' }

        expect(toCalendarEventFormValues(calendarEventSchema.parse({ ...hubEvent, ...texts, isAllDay: false }))).toMatchObject(texts)
    })
})

describe('toCalendarEventChanges', () => {
    const period = { startDate: '2026-03-16', endDate: '2026-03-16', startTime: '09:00', endTime: '10:00', isAllDay: false }

    test('제목만 고치면 날짜, 시각, 종일 여부, 그룹을 넣지 않는다', () => {
        expect(toCalendarEventChanges(values, { ...values, title: '새 회의' })).toEqual({ title: '새 회의' })
    })

    test('비운 설명과 장소는 빈 문자열이다', () => {
        const openedWith = { ...values, description: '주간 회의', location: '회의실' }

        expect(toCalendarEventChanges(openedWith, { ...values, description: undefined })).toEqual({ description: '', location: '' })
    })

    test('색과 상태는 바뀐 것만 넣는다', () => {
        expect(toCalendarEventChanges(values, { ...values, color: 'bg-red-500' })).toEqual({ color: 'bg-red-500' })
        expect(toCalendarEventChanges(values, { ...values, status: 'tentative' })).toEqual({ status: 'tentative' })
    })

    test('그룹 해제는 null 이다', () => {
        expect(toCalendarEventChanges({ ...values, groupId: 'work' }, values)).toEqual({ groupId: null })
    })

    test.each([{ startDate: '2026-03-15' }, { endDate: '2026-03-17' }, { startTime: '08:00' }, { endTime: '11:00' }])(
        '%p 하나만 바뀌어도 날짜와 시각을 모두 넣는다',
        (change) => {
            expect(toCalendarEventChanges(values, { ...values, ...change })).toEqual({ ...period, ...change })
        },
    )

    test('종일을 끄고 기본 시각을 그대로 두어도 시각을 넣는다', () => {
        expect(toCalendarEventChanges({ ...values, isAllDay: true }, values)).toEqual(period)
    })

    test('종일로 바꾸면 시각 키가 없다', () => {
        const changes = toCalendarEventChanges(values, { ...values, isAllDay: true })

        expect(changes).toStrictEqual({ startDate: '2026-03-16', endDate: '2026-03-16', isAllDay: true })
    })

    test.each([
        ['그대로인 값', values, values],
        [
            '빈 입력칸이 된 없는 값',
            { ...values, description: undefined, location: undefined, startTime: undefined, endTime: undefined, color: undefined },
            { ...values, startTime: '', endTime: '', color: undefined },
        ],
        ['폼이 지운 앞뒤 공백', { ...values, title: ' 회의 ', description: '주간 회의\n' }, { ...values, description: '주간 회의' }],
    ])('바뀐 것이 없으면 비어 있다: %s', (_name, openedWith, saved) => {
        expect(toCalendarEventChanges(openedWith, saved)).toEqual({})
    })
})
