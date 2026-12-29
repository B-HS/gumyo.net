import { describe, expect, test } from 'bun:test'
import {
    changeRowHeight,
    changeSharedFilter,
    type DashboardRow,
    findSharedFilter,
    listDashboardRows,
    placeWidget,
    resizeWidget,
    stepWidget,
} from '@entities/memo/database/dashboard'
import { listEmbeddedViews, listViews } from '@entities/memo/database/database-parts'
import { memoViewSchema } from '@entities/memo/database/database.schema'
import { createMemoSource, createMemoView } from '@tests/support/create-memo-source'

/** Writes rows as `a6 b6 / c12`. */
const write = (rows: readonly DashboardRow[] | null) =>
    rows?.map(({ widgets }) => widgets.map(({ viewId, width }) => `${viewId}${width}`).join(' ')).join(' / ') ?? null
const read = (text: string): readonly DashboardRow[] =>
    text.split(' / ').map((row) => ({
        height: 'medium',
        widgets: row.split(' ').map((widget) => ({ viewId: widget.slice(0, 1), width: Number(widget.slice(1)) })),
    }))

describe('the rows of a dashboard', () => {
    test('leave out views that are gone and find a place for new ones', () => {
        const dashboard = { rows: read('a6 b6 / c6'), filters: [] }
        expect(write(listDashboardRows(dashboard, ['a', 'b', 'c']))).toBe('a6 b6 / c6')
        expect(write(listDashboardRows(dashboard, ['a', 'c', 'd', 'e']))).toBe('a6 / c6 d6 / e6')
        expect(write(listDashboardRows({ rows: [], filters: [] }, ['a', 'b', 'c']))).toBe('a6 b6 / c6')
        expect(listDashboardRows(dashboard, [])).toEqual([])
    })

    test('are never wider than the dashboard', () => {
        expect(write(resizeWidget(read('a6 b6 / c12'), 'a', 8))).toBe('a8 / b6 / c12')
        expect(write(resizeWidget(read('a6 b6 / c12'), 'c', 4))).toBe('a6 b6 / c4')
        expect(write(listDashboardRows({ rows: read('a9 b9'), filters: [] }, ['a', 'b']))).toBe('a9 / b9')
        expect(write(listDashboardRows({ rows: read('a2 b2 c2 d2 e2'), filters: [] }, ['a', 'b', 'c', 'd', 'e']))).toBe('a2 b2 c2 d2 / e2')
    })

    test('let a widget take the place of another one', () => {
        const rows = read('a4 b4 c4 / d12')
        expect(write(placeWidget(rows, 'a', 'c'))).toBe('b4 c4 a4 / d12')
        expect(write(placeWidget(rows, 'c', 'a'))).toBe('c4 a4 b4 / d12')
        expect(write(placeWidget(rows, 'd', 'b'))).toBe('a4 / d12 / b4 c4')
        expect(write(placeWidget(rows, 'a', 'd'))).toBe('b4 c4 / a4 / d12')
        expect(placeWidget(rows, 'a', 'a')).toBe(rows)
    })

    test('can be changed step by step, as far as there is a way to go', () => {
        const rows = read('a6 b6 / c12')
        expect(write(stepWidget(rows, 'a', 'on'))).toBe('b6 a6 / c12')
        expect(write(stepWidget(rows, 'b', 'back'))).toBe('b6 a6 / c12')
        expect(write(stepWidget(rows, 'c', 'up'))).toBe('c12 / a6 b6')
        expect(write(stepWidget(rows, 'b', 'down'))).toBe('c12 / a6 b6')
        expect(stepWidget(rows, 'a', 'back')).toBeNull()
        expect(stepWidget(rows, 'c', 'on')).toBeNull()
        expect(stepWidget(rows, 'a', 'up')).toBeNull()
        expect(changeRowHeight(rows, 'b', 'large').map(({ height }) => height)).toEqual(['large', 'medium'])
    })
})

test('a condition for all views of a source is there once, and gone when it is empty', () => {
    const filter = { match: 'all' as const, conditions: [{ propertyId: 'kind', operator: 'is_empty' }] }
    const once = changeSharedFilter({ rows: [], filters: [] }, 'rows', { match: 'all', conditions: [{ propertyId: 'x', operator: 'is_empty' }] })
    const changed = changeSharedFilter(once, 'rows', filter)
    expect(changed.filters).toEqual([{ sourceId: 'rows', filter }])
    expect(findSharedFilter(changed, 'rows')).toEqual(filter)
    expect(findSharedFilter(changed, 'other')).toBeNull()
    expect(changeSharedFilter(changed, 'rows', { match: 'all', conditions: [] }).filters).toEqual([])
})

test('a dashboard is a tab without a source, and its views are not', () => {
    const sources = new Map([['rows', createMemoSource({ id: 'rows', databaseId: 'money' })]])
    const views = new Map(
        [
            createMemoView({ id: 'table', pageId: 'money', sourceId: 'rows' }),
            createMemoView({ id: 'board', pageId: 'money', sourceId: null, type: 'dashboard', position: 'a1' }),
            createMemoView({ id: 'inside', pageId: 'money', sourceId: 'rows', blockId: 'board', type: 'chart' }),
            createMemoView({ id: 'broken', pageId: 'money', sourceId: null }),
        ].map((view) => [view.id, view] as const),
    )
    expect(listViews(views, sources, 'money').map(({ id }) => id)).toEqual(['table', 'board'])
    expect(listEmbeddedViews(views, sources, 'money', 'board').map(({ id }) => id)).toEqual(['inside'])
})

test('reads a dashboard as the hub sends it', () => {
    const view = { id: 'v', pageId: 'money', sourceId: null, blockId: null, name: '', type: 'dashboard', position: 'a0' }
    const rows = [{ height: 'small' as const, widgets: [{ viewId: 'a', width: 3 }] }]
    expect(memoViewSchema.parse({ ...view, config: { dashboard: { rows } } }).config.dashboard).toEqual({ rows, filters: [] })
    expect(memoViewSchema.parse({ ...view, config: {} }).config.dashboard).toBeUndefined()
})
