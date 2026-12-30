'use client'

import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import type { MemoProperty, MemoSource } from '@entities/memo/database/database.schema'
import { createDefaultValues, readRelatedIds, readRowValue, readText } from '@entities/memo/database/row-value'
import { compareRelated } from '@entities/memo/database/relation-change'
import type { MemoValue, MemoValueChanges } from '@entities/memo/database/value.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { createLastPosition } from '@entities/memo/page/page-tree'
import type { MemoOperation } from '@entities/memo/sync/operation.type'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { TITLE_MAX_LENGTH } from '@shared/memo/constants/site'

/** One cell with what it is to have. */
export type CellChange = { page: MemoPage; property: MemoProperty; value: MemoValue | null }

const UNDO_DURATION_MS = 8000
const LINE_BREAKS = /\s*[\r\n]+\s*/g

/** Only what differs goes to the hub, because other devices may add rows at the same time. */
const createRelationChanges = (cells: readonly CellChange[]) =>
    Object.fromEntries(
        cells.map(({ page, property, value }) => [property.id, compareRelated(readRelatedIds(readRowValue(page, property)), readRelatedIds(value))]),
    )

const createOperations = (changes: readonly CellChange[]): readonly MemoOperation[] =>
    [...Map.groupBy(changes, ({ page }) => page.id)].flatMap(([pageId, cells]) => {
        const title = cells.findLast(({ property }) => property.type === 'title')
        const relations = cells.filter(({ property }) => property.type === 'relation')
        const others = cells.filter(({ property }) => property.type !== 'title' && property.type !== 'relation')
        const values: MemoValueChanges = Object.fromEntries(others.map(({ property, value }) => [property.id, value]))
        const renamed = title === undefined ? null : readText(title.value).replace(LINE_BREAKS, ' ').slice(0, TITLE_MAX_LENGTH)
        return [
            ...(renamed === null ? [] : [{ type: 'page.update' as const, pageId, changes: { title: renamed } }]),
            ...(relations.length === 0 ? [] : [{ type: 'relation.change' as const, pageId, values: createRelationChanges(relations) }]),
            ...(others.length === 0 ? [] : [{ type: 'value.set' as const, pageId, values }]),
        ]
    })

/** What the user can do with the rows of a database. All of it shows at once and works without a connection. */
export const useRowCommands = () => {
    const store = useMemoStore()
    const t = useTranslations('memo')

    /** Returns the id of the new row. `values` count more than the defaults of the properties. */
    const createRow = (source: MemoSource, values: MemoValueChanges = {}, title = '') => {
        const id = crypto.randomUUID()
        store.change({
            type: 'page.create',
            page: {
                id,
                kind: 'page',
                sourceId: source.id,
                parentId: source.databaseId,
                position: createLastPosition(store.getState().pages, source.databaseId),
                title,
                values: { ...createDefaultValues(source), ...values },
            },
        })
        return id
    }

    const changeCell = (page: MemoPage, property: MemoProperty, value: MemoValue | null) =>
        store.change(...createOperations([{ page, property, value }]))

    /** Changes several cells, and offers to take that back, because it is easy to hit more than was meant. `message` says what that comes to. */
    const changeCells = (changes: readonly CellChange[], message?: string) => {
        const real = changes.filter(({ page, property, value }) => JSON.stringify(readRowValue(page, property)) !== JSON.stringify(value))
        if (real.length === 0) return
        store.change(...createOperations(real))
        if (real.length === 1 && message === undefined) return
        const former = real.map(({ page, property }) => ({ page, property, value: readRowValue(page, property) }))
        toast(message ?? t('database.cellsChanged', { count: real.length }), {
            duration: UNDO_DURATION_MS,
            action: { label: t('undo'), onClick: () => store.change(...createOperations(former)) },
        })
    }

    const removeRows = (rows: readonly MemoPage[]) => {
        if (rows.length === 0) return
        store.change(...rows.map(({ id }) => ({ type: 'page.trash' as const, pageId: id })))
        toast(t('database.rowsRemoved', { count: rows.length }), {
            duration: UNDO_DURATION_MS,
            action: { label: t('undo'), onClick: () => store.change(...rows.map(({ id }) => ({ type: 'page.restore' as const, pageId: id }))) },
        })
    }

    return { createRow, changeCell, changeCells, removeRows }
}
