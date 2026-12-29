import type { MemoGroupKey, MemoSource } from '@entities/memo/database/database.schema'
import { createGroupValue } from '@entities/memo/database/row-group'
import { isWritten, readRowValue } from '@entities/memo/database/row-value'
import type { ViewGrouping } from '@entities/memo/database/view-rows'
import { createPositionAfter, createPositionBetween } from '@entities/memo/page/page-position'
import type { MemoPage } from '@entities/memo/page/page.schema'
import type { MemoOperation } from '@entities/memo/sync/operation.type'

export type CardMove = {
    page: MemoPage
    from: MemoGroupKey
    to: MemoGroupKey
    /** The rows of the group that it goes to. */
    rows: readonly MemoPage[]
    /** The row that it is put before. `null` is for the end. */
    before: MemoPage | null
}

/** Whether a row can be put into a group at all. */
export const canMoveTo = ({ grouping, property }: ViewGrouping, key: MemoGroupKey) =>
    isWritten(property) && createGroupValue(property, grouping, key) !== undefined

const createValueSteps = ({ grouping, property }: ViewGrouping, { page, from, to }: CardMove): readonly MemoOperation[] => {
    if (from === to) return []
    const value = createGroupValue(property, grouping, to, { value: readRowValue(page, property), key: from })
    return value === undefined ? [] : [{ type: 'value.set', pageId: page.id, values: { [property.id]: value } }]
}

const createPlaceSteps = ({ databaseId }: MemoSource, { page, rows, before }: CardMove): readonly MemoOperation[] => {
    const others = rows.filter(({ id }) => id !== page.id)
    const index = before === null ? others.length : others.findIndex(({ id }) => id === before.id)
    const after = others[index - 1]?.position ?? null
    if (before === null && after === null) return []
    /** Rows can have the same place, and then there is nothing in between. */
    const isApart = before === null || after === null || after < before.position
    const position = before === null ? createPositionAfter(after) : createPositionBetween(isApart ? after : null, before.position)
    return [{ type: 'page.move', pageId: page.id, parentId: databaseId, position }]
}

/** Puts a row into another group, which changes what it has, and to another place there unless the view sorts its rows. */
export const createCardSteps = (source: MemoSource, view: ViewGrouping, move: CardMove, isSorted: boolean): readonly MemoOperation[] => {
    if (move.from !== move.to && !canMoveTo(view, move.to)) return []
    return [...createValueSteps(view, move), ...(isSorted ? [] : createPlaceSteps(source, move))]
}
