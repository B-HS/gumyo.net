import { describe, expect, test } from 'bun:test'
import type { CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import {
    findCalendarDates,
    listAgendaDays,
    listReminderItems,
    listRowItems,
    readMoment,
    sortItems,
    toEventItem,
} from '@entities/memo/calendar/calendar-items'
import { EMPTY_CALENDAR, findKeptEvents, keepEvents } from '@entities/memo/calendar/stored-calendar'
import { createMemoPage } from '@tests/support/create-memo-page'
import { createMemoProperty, createMemoSource, createMemoView } from '@tests/support/create-memo-source'
import { createMemoSchedule } from '@tests/support/fake-memo-notifications'

const ZONE = 'Asia/Seoul'

const createOccurrence = (id: string, startDate: string, options: Partial<CalendarOccurrence> = {}): CalendarOccurrence => ({
    id,
    title: id,
    startDate,
    endDate: startDate,
    isAllDay: true,
    groupId: null,
    occurrenceId: `${id}:${startDate}`,
    occurrenceDate: startDate,
    ...options,
})

const due = createMemoProperty('date', { id: 'due', name: '마감', position: 'a1' })
const begin = createMemoProperty('date', { id: 'begin', name: '시작', position: 'a2' })
const status = createMemoProperty('checkbox', { id: 'done', name: '끝', position: 'a3' })
const source = createMemoSource({ id: 'tasks', databaseId: 'db', properties: [createMemoProperty('title', { id: 'name' }), due, begin, status] })
const createRow = (id: string, values: ReturnType<typeof createMemoPage>['values'], options = {}) =>
    createMemoPage({ id, title: id, parentId: 'db', sourceId: 'tasks', values, ...options })
const date = (from: string, to: string | null = null) => ({ date: { from, to, timeZone: null } })
const toMap = <Item extends { id: string }>(items: readonly Item[]) => new Map(items.map((item) => [item.id, item]))

describe('시각을 캘린더의 시간대로 읽기', () => {
    test('같은 순간이 시간대에 따라 다른 날이 된다', () => {
        expect(readMoment('2026-12-30T16:30:00.000Z', ZONE)).toEqual({ day: '2026-12-31', time: '01:30' })
        expect(readMoment('2026-12-30T16:30:00.000Z', 'America/New_York')).toEqual({ day: '2026-12-30', time: '11:30' })
    })

    test('시각이 없는 날은 어디서나 같은 날이다', () => {
        expect(readMoment('2026-12-30', 'America/New_York')).toEqual({ day: '2026-12-30', time: null })
    })

    test('자정은 0시다', () => {
        expect(readMoment('2026-12-30T15:00:00.000Z', ZONE).time).toBe('00:00')
    })
})

describe('행이 서는 날짜', () => {
    test('캘린더 보기의 날짜를 쓰고, 메모 안에 끼운 보기는 보지 않는다', () => {
        const view = createMemoView({ id: 'v', pageId: 'db', sourceId: 'tasks', type: 'calendar', config: { datePropertyId: 'begin' } })
        expect(findCalendarDates(source, toMap([view]))?.start.id).toBe('begin')
        expect(findCalendarDates(source, toMap([{ ...view, blockId: 'block' }]))?.start.id).toBe('due')
    })

    test('보기가 없으면 할 일의 마감을, 그것도 없으면 첫 날짜를 쓴다', () => {
        const tasks = { ...source, settings: { ...source.settings, tasks: { statusId: 'done', dateId: 'begin' } } }
        expect(findCalendarDates(tasks, new Map())?.start.id).toBe('begin')
        expect(findCalendarDates(source, new Map())?.start.id).toBe('due')
    })

    test('날짜가 없는 데이터베이스는 보이지 않는다', () => {
        expect(findCalendarDates(createMemoSource({ id: 'x', databaseId: 'y', properties: [] }), new Map())).toBeNull()
    })
})

describe('행과 리마인더', () => {
    const tasks = { ...source, settings: { ...source.settings, tasks: { statusId: 'done', dateId: 'due' } } }
    const pages = toMap([
        createRow('one', { due: date('2026-12-30', '2027-01-01') }),
        createRow('finished', { due: date('2026-12-30T01:00:00.000Z'), done: { checkbox: true } }),
        createRow('undated', {}),
        createRow('template', { due: date('2026-12-30') }, { isTemplate: true }),
        createRow('trashed', { due: date('2026-12-30') }, { trashedAt: '2026-12-29T00:00:00.000Z' }),
        createMemoPage({ id: 'note', title: '메모' }),
    ])
    const rows = listRowItems(pages, toMap([tasks]), new Map(), ZONE)

    test('날짜가 있는 행만 나오고, 끝낸 할 일은 표시한다', () => {
        expect(rows.map(({ id, from, to, time }) => [id, from, to, time])).toEqual([
            ['row:one', '2026-12-30', '2027-01-01', null],
            ['row:finished', '2026-12-30', '2026-12-30', '10:00'],
        ])
        expect(rows.map((item) => item.kind === 'row' && item.isDone)).toEqual([false, true])
    })

    test('이미 보이는 날짜의 리마인더는 다시 보이지 않는다', () => {
        const nextAt = '2026-12-30T00:00:00.000Z'
        const schedules = [
            createMemoSchedule({ id: 'of-date', pageId: 'one', propertyId: 'due', nextAt }),
            createMemoSchedule({ id: 'of-other', pageId: 'one', propertyId: 'begin', nextAt }),
            createMemoSchedule({ id: 'of-text', pageId: 'note', nextAt }),
            createMemoSchedule({ id: 'over', pageId: 'note', nextAt: null }),
            createMemoSchedule({ id: 'rule', pageId: 'note', kind: 'template', nextAt }),
            createMemoSchedule({ id: 'gone', pageId: 'nothing', nextAt }),
        ]
        expect(listReminderItems(schedules, pages, rows, ZONE).map(({ id, from, time }) => [id, from, time])).toEqual([
            ['reminder:of-other', '2026-12-30', '09:00'],
            ['reminder:of-text', '2026-12-30', '09:00'],
        ])
    })
})

describe('날의 순서', () => {
    const items = [
        toEventItem(createOccurrence('late', '2026-12-30', { isAllDay: false, startTime: '15:00', endTime: '16:00' })),
        toEventItem(createOccurrence('early', '2026-12-30', { isAllDay: false, startTime: '09:00', endTime: '10:00' })),
        toEventItem(createOccurrence('whole', '2026-12-30')),
        toEventItem(createOccurrence('night', '2026-12-30', { isAllDay: false, startTime: '22:00', endTime: '02:00', endDate: '2026-12-31' })),
    ]

    test('종일이 먼저고 그다음은 시각 순이다', () => {
        expect(sortItems(items).map(({ id }) => id.split(':')[0])).toEqual(['whole', 'early', 'late', 'night'])
    })

    test('첫날은 비어도 나오고, 다음 날로 이어지는 일정은 시각 없이 나온다', () => {
        const days = listAgendaDays(items, ['2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01'])
        expect(days.map(({ day, items: found }) => [day, found.length])).toEqual([
            ['2026-12-29', 0],
            ['2026-12-30', 4],
            ['2026-12-31', 1],
        ])
        expect(days[2]?.items[0]?.time).toBeNull()
    })
})

describe('기기에 둔 일정', () => {
    const [first, second] = [createOccurrence('a', '2026-12-05'), createOccurrence('b', '2027-01-05')]
    const december = { startDate: '2026-12-01', endDate: '2026-12-31', events: [first] }

    test('본 적이 있는 날만 안다', () => {
        const kept = keepEvents(EMPTY_CALENDAR, december)
        expect(findKeptEvents(kept, '2026-12-01', '2026-12-31')).toEqual([first])
        expect(findKeptEvents(kept, '2027-03-01', '2027-03-31')).toBeNull()
    })

    test('같은 일정은 나중에 본 것을 쓴다', () => {
        const changed = { ...first, title: '바뀐 이름' }
        const kept = [december, { startDate: '2026-12-01', endDate: '2027-01-31', events: [changed, second] }].reduce(keepEvents, EMPTY_CALENDAR)
        expect(findKeptEvents(kept, '2026-12-01', '2027-01-31')).toEqual([changed, second])
    })

    test('오래전에 본 것은 잊는다', () => {
        const kept = Array.from({ length: 20 }, (_, index) => ({ ...december, endDate: `2026-12-${index + 10}` })).reduce(keepEvents, EMPTY_CALENDAR)
        expect(kept.ranges).toHaveLength(12)
        expect(kept.ranges[0]?.endDate).toBe('2026-12-29')
    })
})
