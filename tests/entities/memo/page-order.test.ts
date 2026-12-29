import { describe, expect, test } from 'bun:test'
import { groupPages } from '@entities/memo/page/page-list'
import { createSort, getListOrder, sortPages } from '@entities/memo/page/page-order'
import type { MemoSort } from '@entities/memo/page/page.schema'
import { DEFAULT_MEMO_SETTINGS } from '@entities/memo/settings/settings.schema'
import { createMemoFolder, createMemoPage } from '@tests/support/create-memo-page'

const at = (day: string) => new Date(`${day}T12:00:00`).toISOString()

const PAGES = [
    createMemoPage({ id: 'ten', title: '10장', createdAt: at('2026-12-01'), updatedAt: at('2026-12-29') }),
    createMemoPage({ id: 'two', title: '2장', createdAt: at('2026-12-29'), updatedAt: at('2026-12-28'), isPinned: true }),
    createMemoPage({ id: 'last', title: '하늘', createdAt: at('2026-12-20'), updatedAt: at('2026-12-01') }),
]
const sort = (order: MemoSort) => sortPages(PAGES, order, ({ title }) => title).map(({ id }) => id)

describe('the order of a list', () => {
    test('has the newest first, and titles by their numbers and letters', () => {
        expect(sort(createSort('editedAt'))).toEqual(['ten', 'two', 'last'])
        expect(sort(createSort('createdAt'))).toEqual(['two', 'last', 'ten'])
        expect(sort(createSort('title'))).toEqual(['two', 'ten', 'last'])
        expect(sort({ field: 'title', direction: 'desc' })).toEqual(['last', 'ten', 'two'])
    })

    test('comes from the folder first, then from the settings', () => {
        const own = createMemoFolder({ id: 'own', style: { sort: { field: 'title', direction: 'desc' } } })
        const settings = { ...DEFAULT_MEMO_SETTINGS, defaultSort: 'createdAt' as const, client: { groupsLists: false } }
        expect(getListOrder(own, settings)).toEqual({ sort: { field: 'title', direction: 'desc' }, isGrouped: false })
        expect(getListOrder(null, settings)).toEqual({ sort: createSort('createdAt'), isGrouped: false })
        expect(getListOrder(null, DEFAULT_MEMO_SETTINGS)).toEqual({ sort: createSort('editedAt'), isGrouped: true })
    })

    test('groups by the day that it is sorted by, and titles not at all', () => {
        const group = (order: MemoSort, isGrouped = true) =>
            groupPages(
                sortPages(PAGES, order, ({ title }) => title),
                '2026-12-29',
                { sort: order, isGrouped },
            ).map(({ key }) => key)
        expect(group(createSort('editedAt'))).toEqual(['pinned', 'today', 'month'])
        expect(group(createSort('createdAt'))).toEqual(['pinned', 'month'])
        expect(group(createSort('title'))).toEqual(['pinned', 'others'])
        expect(group(createSort('editedAt'), false)).toEqual(['pinned', 'others'])
    })
})
