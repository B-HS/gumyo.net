import { describe, expect, test } from 'bun:test'
import { checkCondition } from '@entities/memo/filter/filter'
import type { MemoCondition } from '@entities/memo/filter/filter.schema'
import { searchFolders, searchPages } from '@entities/memo/search/search-pages'
import { countTaggedPages, listTags } from '@entities/memo/tag/tag-list'
import { isTagName } from '@entities/memo/tag/tag-name'
import { createMemoFolder, createMemoPage, createMemoPageMap } from '@tests/support/create-memo-page'

const CALENDAR = { today: '2026-12-30', weekStartsOn: 'sunday' } as const
const at = (day: string) => new Date(`${day}T12:00:00`).toISOString()

const PAGES = createMemoPageMap(
    createMemoFolder({ id: 'work', title: '회의 자료' }),
    createMemoPage({ id: 'prepare', title: '면담 준비', snippet: '다음 회의 전에', updatedAt: at('2026-12-30'), tags: ['회의'] }),
    createMemoPage({ id: 'weekly', title: '주간 회의록', updatedAt: at('2026-12-24'), tags: ['회의', 'Work'] }),
    createMemoPage({ id: 'old', title: '회의실 예약', updatedAt: at('2026-12-23'), tags: ['work'] }),
    createMemoPage({ id: 'gone', title: '지운 회의', trashedAt: at('2026-12-29'), tags: ['지움'] }),
)
const getName = ({ title }: { title: string }) => title
const search = (words: string, ...conditions: MemoCondition[]) =>
    searchPages(PAGES, { words, conditions, calendar: CALENDAR, getName }).map(({ id }) => id)

describe('the search on this device', () => {
    test('puts fitting titles first and leaves out the trash', () => {
        expect(search('회의')).toEqual(['weekly', 'old', 'prepare'])
        expect(search('회의 전에')).toEqual(['prepare'])
        expect(searchFolders(PAGES, '자료', getName).map(({ id }) => id)).toEqual(['work'])
    })

    test('follows the conditions that it can check, and finds nothing for the others', () => {
        expect(search('회의', { field: 'editedAt', operator: 'within', value: { last: 7, unit: 'day' } })).toEqual(['weekly', 'prepare'])
        expect(search('', { field: 'tag', operator: 'all_of', value: ['회의', 'work'] })).toEqual(['weekly'])
        expect(search('', { field: 'checklist', operator: 'is', value: 'any' })).toEqual([])
    })
})

test.each([
    [{ last: 1, unit: 'day' }, '2026-12-30', '2026-12-29'],
    [{ last: 2, unit: 'week' }, '2026-12-17', '2026-12-16'],
    [{ last: 1, unit: 'month' }, '2026-12-01', '2026-11-30'],
    [{ this: 'week' }, '2026-12-27', '2026-12-26'],
    [{ this: 'month' }, '2026-12-01', '2026-11-30'],
] as const)('the period %p begins on %s', (value, first, before) => {
    const check = (day: string) =>
        checkCondition(createMemoPage({ id: 'a', updatedAt: at(day) }), { field: 'editedAt', operator: 'within', value }, CALENDAR)
    expect([check(first), check(before)]).toEqual([true, false])
})

test('tags are counted without regard to capital letters, the most used one first', () => {
    expect(listTags(PAGES)).toEqual([
        { name: 'Work', count: 2 },
        { name: '회의', count: 2 },
    ])
    expect(countTaggedPages(PAGES)).toBe(3)
})

test('a tag needs a letter and has no spaces', () => {
    expect(['여행', '일/회의', 'a-1', '2026', '', 'a b', 'a.b'].map(isTagName)).toEqual([true, true, true, false, false, false, false])
})
