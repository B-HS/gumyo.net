import { describe, expect, test } from 'bun:test'
import type { MemoGrouping, MemoRowFilter, MemoRowSort } from '@entities/memo/database/database.schema'
import { createCardSteps, createRowSteps } from '@entities/memo/database/card-move'
import { calculateRows } from '@entities/memo/database/row-calculation'
import { createRowTest, type RowContext } from '@entities/memo/database/row-filter'
import { createGroupValue, groupRows } from '@entities/memo/database/row-group'
import { addMonthsToDateOnly, findSpanDays } from '@entities/memo/database/row-period'
import { sortRows } from '@entities/memo/database/row-sort'
import type { MemoValueChanges } from '@entities/memo/database/value.schema'
import { createFittingValues, listViewRows } from '@entities/memo/database/view-rows'
import type { MemoCalendar } from '@entities/memo/filter/memo-calendar.type'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { createMemoPage } from '@tests/support/create-memo-page'
import { createMemoOption, createMemoProperty, createMemoSource, createMemoView } from '@tests/support/create-memo-source'

const OPTIONS = [
    createMemoOption({ id: 'todo', name: '시작 전', group: 'todo', position: 'a0' }),
    createMemoOption({ id: 'doing', name: '진행 중', group: 'in_progress', position: 'a1' }),
    createMemoOption({ id: 'done', name: '완료', group: 'complete', position: 'a2' }),
]
const TITLE = createMemoProperty('title', { id: 'title' })
const STATUS = createMemoProperty('status', { id: 'status', options: OPTIONS })
const TAGS = createMemoProperty('multi_select', {
    id: 'tags',
    options: [createMemoOption({ id: 'food', name: '식사' }), createMemoOption({ id: 'move', name: '이동', position: 'a1' })],
})
const COST = createMemoProperty('number', { id: 'cost' })
const DAY = createMemoProperty('date', { id: 'day' })
const CHECKED = createMemoProperty('checkbox', { id: 'checked' })
const OWNER = createMemoProperty('person', { id: 'owner' })
const PROPERTIES = [TITLE, STATUS, TAGS, COST, DAY, CHECKED, OWNER]
/** A Tuesday. */
const CALENDAR = { today: '2026-12-29', weekStartsOn: 'monday' } as const satisfies MemoCalendar
const CONTEXT: RowContext = { properties: PROPERTIES, calendar: CALENDAR, me: 'user-1' }

const createDate = (from: string, to: string | null = null) => ({ date: { from, to, timeZone: null } })
const createRow = (id: string, values: MemoValueChanges = {}, page: Partial<MemoPage> = {}) =>
    createMemoPage({
        id,
        title: id,
        position: id,
        values: Object.fromEntries(Object.entries(values).flatMap(([key, value]) => (value ? [[key, value]] : []))),
        ...page,
    })

const ROWS = [
    createRow('a', { status: { status: 'done' }, cost: { number: 30 }, day: createDate('2026-12-29'), tags: { multi_select: ['food', 'move'] } }),
    createRow('b', { status: { status: 'todo' }, cost: { number: 10 }, day: createDate('2026-12-31', '2027-01-04'), checked: { checkbox: true } }),
    createRow('c', { cost: { number: 20 }, day: createDate('2026-11-30'), owner: { person: ['user-1'] }, tags: { multi_select: ['move'] } }),
    createRow('d'),
]

const filterIds = (filter: MemoRowFilter) => {
    const fits = createRowTest(filter, CONTEXT)
    return ROWS.filter((row) => fits?.(row) ?? true)
        .map(({ id }) => id)
        .join('')
}
const filterBy = (...conditions: readonly unknown[]) => filterIds({ match: 'all', conditions })

describe('conditions for properties', () => {
    test.each([
        [{ propertyId: 'title', operator: 'is_not', value: 'A' }, 'bcd'],
        [{ propertyId: 'title', operator: 'contains', value: 'C' }, 'c'],
        [{ propertyId: 'cost', operator: '>=', value: 20 }, 'ac'],
        [{ propertyId: 'cost', operator: '!=', value: 20 }, 'abd'],
        [{ propertyId: 'cost', operator: 'empty' }, 'd'],
        [{ propertyId: 'checked', operator: 'is', value: false }, 'acd'],
        [{ propertyId: 'status', operator: 'none_of', value: ['done'] }, 'bcd'],
        [{ propertyId: 'status', operator: 'group_none_of', value: ['complete'] }, 'bcd'],
        [{ propertyId: 'status', operator: 'group_any_of', value: ['complete', 'todo'] }, 'ab'],
        [{ propertyId: 'tags', operator: 'any_of', value: ['food', 'move'] }, 'ac'],
        [{ propertyId: 'tags', operator: 'all_of', value: ['food', 'move'] }, 'a'],
        [{ propertyId: 'owner', operator: 'any_of', value: ['me'] }, 'c'],
        [{ propertyId: 'day', operator: 'is', value: '2026-12-29' }, 'a'],
        [{ propertyId: 'day', operator: 'on_or_after', value: '2026-12-29' }, 'ab'],
        [{ propertyId: 'day', operator: 'between', value: ['2026-11-30', '2026-12-29'] }, 'ac'],
        [{ propertyId: 'day', operator: 'within', value: { this: 'month' } }, 'ab'],
        [{ propertyId: 'day', operator: 'within', value: { next: 1, unit: 'week' } }, 'ab'],
        [{ propertyId: 'day', operator: 'within', value: { last: 1, unit: 'day' } }, 'a'],
        [{ propertyId: 'day', operator: 'is', value: '2027-01-02', side: 'any' }, 'b'],
        [{ propertyId: 'day', operator: 'is', value: '2027-01-04', side: 'end' }, 'b'],
        [{ propertyId: 'day', operator: 'is', value: '2027-01-04' }, ''],
        [{ propertyId: 'day', operator: 'empty' }, 'd'],
    ])('%o', (condition, ids) => {
        expect(filterBy(condition)).toBe(ids)
    })

    test('a condition that does not go with its property asks for nothing, and neither does a group of them', () => {
        const unknown = { propertyId: 'cost', operator: 'contains', value: '2' }

        expect(createRowTest({ match: 'all', conditions: [unknown, { match: 'any', conditions: [unknown] }] }, CONTEXT)).toBeNull()
        expect(filterBy({ propertyId: 'gone', operator: 'empty' }, { propertyId: 'cost', operator: '<', value: 20 })).toBe('b')
    })

    test('groups say which of their conditions have to fit', () => {
        const isCheap = { propertyId: 'cost', operator: '<', value: 20 }
        const isDone = { propertyId: 'status', operator: 'any_of', value: ['done'] }

        expect(filterIds({ match: 'any', conditions: [isCheap, isDone] })).toBe('ab')
        expect(filterBy({ propertyId: 'title', operator: 'not_empty' }, { match: 'any', conditions: [isCheap, isDone] })).toBe('ab')
    })

    test('a moment with a time counts for the day that it is here', () => {
        const row = createRow('late', { day: createDate(new Date(2026, 11, 29, 23, 30).toISOString()) })
        const fits = (operator: string) =>
            createRowTest({ match: 'all', conditions: [{ propertyId: 'day', operator, value: '2026-12-29' }] }, CONTEXT)?.(row)

        expect([fits('is'), fits('after')]).toEqual([true, false])
    })
})

describe('periods', () => {
    test('weeks begin on the day that the user has chosen, and months end when they end', () => {
        expect(findSpanDays({ this: 'week' }, CALENDAR)).toEqual(['2026-12-28', '2027-01-04'])
        expect(findSpanDays({ this: 'week' }, { ...CALENDAR, weekStartsOn: 'sunday' })).toEqual(['2026-12-27', '2027-01-03'])
        expect(findSpanDays({ last: 1, unit: 'month' }, CALENDAR)).toEqual(['2026-11-30', '2026-12-30'])
        expect(addMonthsToDateOnly('2026-12-31', 2)).toBe('2027-02-28')
        expect(addMonthsToDateOnly('2027-03-31', -1)).toBe('2027-02-28')
    })
})

describe('the order of rows', () => {
    const sortIds = (...sorts: readonly MemoRowSort[]) =>
        sortRows(ROWS.toReversed(), sorts, PROPERTIES)
            .map(({ id }) => id)
            .join('')

    test('rows without anything come last in both directions', () => {
        expect(sortIds({ propertyId: 'cost', direction: 'asc' })).toBe('bcad')
        expect(sortIds({ propertyId: 'cost', direction: 'desc' })).toBe('acbd')
        expect(sortIds({ propertyId: 'day', direction: 'desc' })).toBe('bacd')
    })

    test('what somebody has looked at is sorted by the time of that, and can be asked for', () => {
        const property = createMemoProperty('verification', { id: 'looked' })
        const createLooked = (id: string, at: string) => createRow(id, { looked: { verification: { until: null, by: 'user-1', at } } })
        const rows = [createRow('never'), createLooked('late', '2026-12-20T00:00:00.000Z'), createLooked('early', '2026-12-01T00:00:00.000Z')]
        const context = { ...CONTEXT, properties: [property] }
        const isNever = createRowTest({ match: 'all', conditions: [{ propertyId: 'looked', operator: 'empty' }] }, context)

        expect(sortRows(rows, [{ propertyId: 'looked', direction: 'asc' }], [property]).map(({ id }) => id)).toEqual(['early', 'late', 'never'])
        expect(rows.filter((row) => isNever?.(row)).map(({ id }) => id)).toEqual(['never'])
    })

    test('options are in their own order, and what is the same keeps its place', () => {
        expect(sortIds({ propertyId: 'status', direction: 'asc' })).toBe('bacd')
        expect(sortIds()).toBe('abcd')
        expect(sortIds({ propertyId: 'gone', direction: 'desc' })).toBe('abcd')
        expect(sortIds({ field: 'title', direction: 'desc' })).toBe('dcba')
    })
})

describe('groups', () => {
    const by = (grouping: Partial<MemoGrouping>): MemoGrouping => ({ propertyId: '', by: 'value', direction: 'asc', ...grouping })
    const listGroups = (grouping: Partial<MemoGrouping>, property = STATUS) =>
        groupRows(ROWS, by(grouping), property, CALENDAR).map(({ key, rows }) => [key, rows.map(({ id }) => id).join('')])

    test('options without a row have a group, too, unless the view hides them', () => {
        expect(listGroups({})).toEqual([
            ['todo', 'b'],
            ['doing', ''],
            ['done', 'a'],
            [null, 'cd'],
        ])
        expect(listGroups({ hidesEmpty: true, direction: 'desc' })).toEqual([
            ['done', 'a'],
            ['todo', 'b'],
            [null, 'cd'],
        ])
        expect(listGroups({ by: 'status_group' }).map(([key]) => key)).toEqual(['todo', 'in_progress', 'complete', null])
    })

    test('a row with several options is in several groups', () => {
        expect(listGroups({}, TAGS)).toEqual([
            ['food', 'a'],
            ['move', 'ac'],
            [null, 'bd'],
        ])
    })

    test('numbers and dates are put together in steps', () => {
        expect(listGroups({ size: 20 }, COST)).toEqual([
            [0, 'b'],
            [20, 'ac'],
            [null, 'd'],
        ])
        expect(listGroups({ by: 'month' }, DAY)).toEqual([
            ['2026-11-01', 'c'],
            ['2026-12-01', 'ab'],
            [null, 'd'],
        ])
        expect(listGroups({}, CHECKED)).toEqual([
            [false, 'acd'],
            [true, 'b'],
        ])
    })

    test('a row that is put into another group gets what the group stands for', () => {
        expect(createGroupValue(STATUS, by({}), 'done')).toEqual({ status: 'done' })
        expect(createGroupValue(STATUS, by({ by: 'status_group' }), 'complete')).toEqual({ status: 'done' })
        expect(createGroupValue(STATUS, by({}), null)).toBeNull()
        expect(createGroupValue(TAGS, by({}), 'food', { value: { multi_select: ['move'] }, key: 'move' })).toEqual({ multi_select: ['food'] })
        expect(createGroupValue(TAGS, by({}), null, { value: { multi_select: ['move', 'food'] }, key: 'move' })).toEqual({ multi_select: ['food'] })
        expect(createGroupValue(CHECKED, by({}), false)).toBeNull()
        expect(createGroupValue(TITLE, by({ by: 'letter' }), 'A')).toBeUndefined()
    })
})

describe('calculations', () => {
    test.each([
        ['count', 'number', 4],
        ['count_empty', 'count', 1],
        ['percent_not_empty', 'share', 0.75],
        ['sum', 'number', 60],
        ['average', 'number', 20],
        ['median', 'number', 20],
        ['range', 'number', 20],
    ] as const)('%s of numbers', (name, type, value) => {
        expect(calculateRows(ROWS, COST, name)).toEqual({ type: name === 'count' ? 'count' : type, value })
    })

    test('values count one by one, dates have a first and a last one, and nothing comes to nothing', () => {
        expect(calculateRows(ROWS, TAGS, 'count_values')).toEqual({ type: 'count', value: 3 })
        expect(calculateRows(ROWS, TAGS, 'count_unique')).toEqual({ type: 'count', value: 2 })
        expect(calculateRows(ROWS, DAY, 'latest')).toEqual({ type: 'date', value: '2027-01-04' })
        expect(calculateRows(ROWS, DAY, 'date_range')).toEqual({ type: 'days', value: 35 })
        expect(calculateRows(ROWS, CHECKED, 'percent_checked')).toEqual({ type: 'share', value: 0.25 })
        expect(calculateRows(ROWS, STATUS, 'percent_per_group')).toEqual({
            type: 'groups',
            isShare: true,
            value: [
                { group: 'todo', value: 0.25 },
                { group: 'complete', value: 0.25 },
            ],
        })
        expect(calculateRows([], COST, 'sum')).toBeNull()
        expect(calculateRows([], COST, 'percent_empty')).toBeNull()
    })
})

describe('what a view shows', () => {
    const source = createMemoSource({ id: 'tasks', databaseId: 'db', properties: PROPERTIES })
    const filter: MemoRowFilter = { match: 'all', conditions: [{ propertyId: 'cost', operator: 'not_empty' }] }
    const view = createMemoView({
        id: 'view',
        pageId: 'db',
        sourceId: 'tasks',
        config: {
            filter,
            sorts: [{ propertyId: 'cost', direction: 'asc' }],
            group: { propertyId: 'status', by: 'value', direction: 'asc', hidden: ['doing'] },
        },
    })

    test('filters, sorts and groups, and leaves out hidden groups', () => {
        const { rows, groups } = listViewRows(ROWS, source, view, CONTEXT)

        expect(rows.map(({ id }) => id)).toEqual(['b', 'c', 'a'])
        expect(groups?.map(({ key }) => key)).toEqual(['todo', 'done', null])
    })

    test('what the user has chosen for themselves takes the place of the view', () => {
        const own = { ...view, preference: { filter: { match: 'all' as const, conditions: [] }, sorts: [] } }

        expect(listViewRows(ROWS, source, own, CONTEXT).rows.map(({ id }) => id)).toEqual(['a', 'b', 'c', 'd'])
    })

    test('a new row gets what the conditions name', () => {
        const conditions = [
            { propertyId: 'status', operator: 'any_of', value: ['doing'] },
            { propertyId: 'tags', operator: 'any_of', value: ['food', 'move'] },
            { propertyId: 'checked', operator: 'is', value: true },
            { propertyId: 'cost', operator: '>', value: 3 },
        ]
        const fitting = createFittingValues(source, { ...view, config: { filter: { match: 'all', conditions } } })

        expect(fitting).toEqual({ status: { status: 'doing' }, checked: { checkbox: true } })
    })
})

describe('a card that is moved', () => {
    const source = createMemoSource({ id: 'tasks', databaseId: 'db', properties: PROPERTIES })
    const view = { grouping: { propertyId: 'status', by: 'value', direction: 'asc' } as const, property: STATUS }
    const [a, b, c, d] = ROWS
    if (!a || !b || !c || !d) throw new Error('no rows')

    test('gets the option of the other column and a place between two cards', () => {
        const steps = createCardSteps(source, view, { page: a, from: 'done', to: null, rows: [c, d], before: d }, false)

        expect(steps).toEqual([
            { type: 'value.set', pageId: 'a', values: { status: null } },
            { type: 'page.move', pageId: 'a', parentId: 'db', position: expect.any(String) },
        ])
        const place = steps.flatMap((step) => (step.type === 'page.move' ? [step.position] : []))[0] ?? ''
        expect(place > c.position && place < d.position).toBe(true)
    })

    test('keeps its place when the view sorts, and does not go where nobody can put it', () => {
        expect(createCardSteps(source, view, { page: a, from: 'done', to: 'todo', rows: [b], before: null }, true)).toHaveLength(1)
        expect(createCardSteps(source, view, { page: a, from: 'done', to: 'done', rows: [a], before: null }, false)).toEqual([])
        const letters = { grouping: { propertyId: 'title', by: 'letter', direction: 'asc' } as const, property: TITLE }
        expect(createCardSteps(source, letters, { page: a, from: 'A', to: 'B', rows: [b], before: null }, false)).toEqual([])
    })

    test('gets the values of a column and of a lane at once, or none of them', () => {
        const lane = { view: { grouping: { propertyId: 'tags', by: 'value', direction: 'asc' } as const, property: TAGS }, from: 'food', to: null }
        expect(createCardSteps(source, view, { page: a, from: 'done', to: 'todo', rows: [], before: null }, true, lane)).toEqual([
            { type: 'value.set', pageId: 'a', values: { status: { status: 'todo' }, tags: { multi_select: ['move'] } } },
        ])
        const letters = { view: { grouping: { propertyId: 'title', by: 'letter', direction: 'asc' } as const, property: TITLE }, from: 'A', to: 'B' }
        expect(createCardSteps(source, view, { page: a, from: 'done', to: 'todo', rows: [], before: null }, true, letters)).toEqual([])
    })

    test('a row takes the place of the one that it is put on, whichever side it comes from', () => {
        const move = (rowId: string, overId: string) => {
            const [step] = createRowSteps(source, [a, b, c, d], rowId, overId)
            const position = step?.type === 'page.move' ? step.position : ''
            return [a, b, c, d]
                .map((page) => (page.id === rowId ? { ...page, position } : page))
                .toSorted((left, right) => (left.position < right.position ? -1 : 1))
                .map(({ id }) => id)
        }
        expect(move('a', 'c')).toEqual(['b', 'c', 'a', 'd'])
        expect(move('d', 'b')).toEqual(['a', 'd', 'b', 'c'])
        expect(move('a', 'd')).toEqual(['b', 'c', 'd', 'a'])
        expect(createRowSteps(source, [a, b], 'a', 'a')).toEqual([])
        expect(createRowSteps(source, [a, b], 'a', 'gone')).toEqual([])
    })
})
