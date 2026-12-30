import { describe, expect, test } from 'bun:test'
import { createCondition, isConditionComplete, listPresets } from '@entities/memo/filter/condition-fields'
import { checkCondition, createFilterTest } from '@entities/memo/filter/filter'
import type { MemoCondition, MemoFilter } from '@entities/memo/filter/filter.schema'
import { listFilteredPages } from '@entities/memo/page/page-list'
import { memoPageSchema } from '@entities/memo/page/page.schema'
import { createTagsFilter } from '@entities/memo/tag/tag-filter'
import { createMemoFolder, createMemoPage, createMemoPageMap } from '@tests/support/create-memo-page'

const CALENDAR = { today: '2026-12-30', weekStartsOn: 'sunday' } as const
const PINNED: MemoCondition = { field: 'pinned', operator: 'is', value: true }
const TAGGED: MemoCondition = { field: 'tag', operator: 'any_of', value: ['일'] }
const UNCHECKED: MemoCondition = { field: 'checklist', operator: 'is', value: 'unchecked' }

const both = createMemoPage({ id: 'both', isPinned: true, tags: ['일'] })
const tagged = createMemoPage({ id: 'tagged', tags: ['일'] })
const neither = createMemoPage({ id: 'neither' })
const test3 = (filter: MemoFilter) => [both, tagged, neither].map(createFilterTest(filter, CALENDAR))

describe('a filter', () => {
    test('needs all of its conditions, or one', () => {
        expect(test3({ match: 'all', conditions: [PINNED, TAGGED] })).toEqual([true, false, false])
        expect(test3({ match: 'any', conditions: [PINNED, TAGGED] })).toEqual([true, true, false])
        expect(test3({ match: 'all', conditions: [] })).toEqual([true, true, true])
    })

    test('looks into groups', () => {
        const filter: MemoFilter = { match: 'all', conditions: [TAGGED, { match: 'any', conditions: [PINNED] }] }
        expect(test3(filter)).toEqual([true, false, false])
    })

    test('does not guess what only the hub knows', () => {
        expect(test3({ match: 'all', conditions: [TAGGED, UNCHECKED] })).toEqual([null, null, false])
        expect(test3({ match: 'any', conditions: [PINNED, { field: 'linksTo', operator: 'empty' }] })).toEqual([true, null, null])
    })

    test('lists memos only, and tells when it is not sure', () => {
        const pages = createMemoPageMap(createMemoFolder({ id: 'folder', isPinned: true }), both, tagged, neither)
        const sure = listFilteredPages(pages, { match: 'all', conditions: [PINNED] }, CALENDAR)
        expect(sure).toEqual({ pages: [both], isCertain: true })
        expect(listFilteredPages(pages, { match: 'all', conditions: [UNCHECKED] }, CALENDAR).isCertain).toBe(false)
    })
})

test('a week begins on the day that the user has chosen', () => {
    const sunday = createMemoPage({ id: 'a', updatedAt: new Date('2026-12-27T12:00:00').toISOString() })
    const thisWeek: MemoCondition = { field: 'editedAt', operator: 'within', value: { this: 'week' } }
    expect(checkCondition(sunday, thisWeek, CALENDAR)).toBe(true)
    expect(checkCondition(sunday, thisWeek, { ...CALENDAR, weekStartsOn: 'monday' })).toBe(false)
    expect(checkCondition(sunday, thisWeek, { today: '2026-12-27', weekStartsOn: 'monday' })).toBe(true)
})

test('a smart folder keeps conditions that the app does not know', () => {
    const filter = { match: 'any', conditions: [{ field: 'quickNote', operator: 'is', value: true }, PINNED] }
    const style = { font: 'serif', sort: { field: 'title', direction: 'desc' } }
    const page = memoPageSchema.parse({ ...createMemoFolder({ id: 'smart', kind: 'smart_folder' }), filter, style })
    expect(page).toMatchObject({ filter, style })
})

test('chosen tags become the conditions of a smart folder', () => {
    expect(createTagsFilter({ type: 'tags', names: ['일', '집'], excluded: ['끝'], isAny: true })).toEqual({
        match: 'all',
        conditions: [
            { field: 'tag', operator: 'any_of', value: ['일', '집'] },
            { field: 'tag', operator: 'none_of', value: ['끝'] },
        ],
    })
})

test('a condition from elsewhere stays among the choices, and one without tags is not complete', () => {
    const unusual: MemoCondition = { field: 'editedAt', operator: 'is', value: '2026-12-01' }
    expect(listPresets(unusual).at(-1)).toEqual(unusual)
    expect(listPresets(UNCHECKED)).toHaveLength(3)
    expect(isConditionComplete(createCondition('tag'))).toBe(false)
    expect(isConditionComplete(createCondition('attachment'))).toBe(true)
})

describe('a period', () => {
    const fits = (day: string, today: string, value: { last: number; unit: 'day' | 'week' | 'month' } | { this: 'week' | 'month' }) =>
        checkCondition(
            createMemoPage({ id: 'page', updatedAt: `${day}T12:00:00` }),
            { field: 'editedAt', operator: 'within', value },
            { ...CALENDAR, today },
        )

    test('counts months back from tomorrow, as the hub does', () => {
        const month = { last: 1, unit: 'month' } as const
        expect([fits('2027-01-31', '2027-02-28', month), fits('2027-02-01', '2027-02-28', month)]).toEqual([false, true])
        expect([fits('2027-02-28', '2027-03-31', month), fits('2027-03-01', '2027-03-31', month)]).toEqual([false, true])
        expect([fits('2026-11-29', '2026-12-29', month), fits('2026-11-30', '2026-12-29', month)]).toEqual([false, true])
    })

    test('has today and as many days as it says', () => {
        const week = { last: 1, unit: 'week' } as const
        expect(['2026-12-23', '2026-12-24', '2026-12-30', '2026-12-31'].map((day) => fits(day, '2026-12-30', week))).toEqual([
            false,
            true,
            true,
            false,
        ])
        expect(['2026-12-26', '2026-12-27'].map((day) => fits(day, '2026-12-30', { this: 'week' }))).toEqual([false, true])
        expect(['2026-11-30', '2026-12-01'].map((day) => fits(day, '2026-12-30', { this: 'month' }))).toEqual([false, true])
    })
})
