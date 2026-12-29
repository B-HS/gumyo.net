import { describe, expect, test } from 'bun:test'
import { createSort } from '@entities/memo/page/page-order'
import { groupPages, limitSections, listFavorites, listPages } from '@entities/memo/page/page-list'
import { createMemoFolder, createMemoPage, createMemoPageMap } from '@tests/support/create-memo-page'

const TRASHED_AT = '2026-12-28T00:00:00.000Z'

const pages = createMemoPageMap(
    createMemoFolder({ id: 'work' }),
    createMemoPage({ id: 'first', parentId: 'work', updatedAt: '2026-12-01T00:00:00.000Z' }),
    createMemoPage({ id: 'second', updatedAt: '2026-12-02T00:00:00.000Z', favoritePosition: 'a1' }),
    createMemoFolder({ id: 'gone', trashedAt: TRASHED_AT, trashRootId: 'gone', favoritePosition: 'a0' }),
    createMemoPage({ id: 'expired', trashedAt: TRASHED_AT, trashRootId: 'expired', expiresAt: '2026-01-01T00:00:00.000Z' }),
    createMemoPage({ id: 'gone-too', parentId: 'gone', trashedAt: TRASHED_AT, trashRootId: 'gone' }),
)

const listIds = (view: Parameters<typeof listPages>[1]) => listPages(pages, view).map(({ id }) => id)

describe('listPages', () => {
    test('lists the pages with the last edit first', () => {
        expect(listIds({ type: 'all' })).toEqual(['second', 'first'])
        expect(listIds({ type: 'folder', folderId: 'work' })).toEqual(['first'])
    })

    test('lists only what was deleted itself in the trash, until it expires', () => {
        expect(listIds({ type: 'trash' })).toEqual(['gone'])
    })
})

test('lists no favorite that is in the trash', () => {
    expect(listFavorites(pages).map(({ id }) => id)).toEqual(['second'])
})

describe('groupPages', () => {
    const dated = [
        createMemoPage({ id: 'today', updatedAt: '2026-12-29T03:00:00.000Z' }),
        createMemoPage({ id: 'yesterday', updatedAt: '2026-12-28T03:00:00.000Z' }),
        createMemoPage({ id: 'week', updatedAt: '2026-12-22T03:00:00.000Z' }),
        createMemoPage({ id: 'pinned', updatedAt: '2026-12-21T03:00:00.000Z', isPinned: true }),
        createMemoPage({ id: 'month', updatedAt: '2026-11-29T12:00:00.000Z' }),
        createMemoPage({ id: 'october', updatedAt: '2026-10-10T12:00:00.000Z' }),
        createMemoPage({ id: 'last-year', updatedAt: '2025-12-29T12:00:00.000Z' }),
    ]
    const sections = groupPages(dated, '2026-12-29', { sort: createSort('editedAt'), isGrouped: true })

    test('puts the pinned pages first and names the months of this year', () => {
        expect(sections.map(({ key }) => key)).toEqual(['pinned', 'today', 'yesterday', 'week', 'month', 'month:2026-10', 'year:2025'])
    })

    test('keeps the first pages of all sections together', () => {
        expect(limitSections(sections, 2).map(({ key }) => key)).toEqual(['pinned', 'today'])
    })
})
