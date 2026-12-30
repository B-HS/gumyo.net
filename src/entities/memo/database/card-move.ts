import type { MemoGroupKey, MemoSource } from '@entities/memo/database/database.schema'
import { createGroupValue } from '@entities/memo/database/row-group'
import { isWritten, readRowValue } from '@entities/memo/database/row-value'
import type { MemoValueChanges } from '@entities/memo/database/value.schema'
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

/** Another way in which the rows are put together at the same time, such as the lanes of a board. */
export type LaneMove = { view: ViewGrouping; from: MemoGroupKey; to: MemoGroupKey }

/** `undefined` when nobody can put the row there. */
const createValues = ({ grouping, property }: ViewGrouping, page: MemoPage, from: MemoGroupKey, to: MemoGroupKey): MemoValueChanges | undefined => {
    if (from === to) return {}
    const value = createGroupValue(property, grouping, to, { value: readRowValue(page, property), key: from })
    return value === undefined || !isWritten(property) ? undefined : { [property.id]: value }
}

type PlaceMove = Pick<CardMove, 'page' | 'rows' | 'before'>

const createPlaceSteps = ({ databaseId }: Pick<MemoSource, 'databaseId'>, { page, rows, before }: PlaceMove): readonly MemoOperation[] => {
    const others = rows.filter(({ id }) => id !== page.id)
    const index = before === null ? others.length : others.findIndex(({ id }) => id === before.id)
    const after = others[index - 1]?.position ?? null
    if (before === null && after === null) return []
    /** Rows can have the same place, and then there is nothing in between. */
    const isApart = before === null || after === null || after < before.position
    const position = before === null ? createPositionAfter(after) : createPositionBetween(isApart ? after : null, before.position)
    return [{ type: 'page.move', pageId: page.id, parentId: databaseId, position }]
}

/**
 * Puts a row into another group, which changes what it has, and to another place there unless the view sorts its rows.
 * With lanes it can go to another one at the same time.
 */
export const createCardSteps = (
    source: Pick<MemoSource, 'databaseId'>,
    view: ViewGrouping,
    move: CardMove,
    isSorted: boolean,
    lane: LaneMove | null = null,
): readonly MemoOperation[] => {
    const { page, from, to } = move
    const own = createValues(view, page, from, to)
    const others = lane === null ? {} : createValues(lane.view, page, lane.from, lane.to)
    if (own === undefined || others === undefined) return []
    const values = { ...own, ...others }
    return [
        ...(Object.keys(values).length === 0 ? [] : [{ type: 'value.set' as const, pageId: page.id, values }]),
        ...(isSorted ? [] : createPlaceSteps(source, move)),
    ]
}

/** Puts a row where another one is, and moves that one out of the way: down when the row comes from below, and up when it comes from above. */
export const createRowSteps = (
    source: Pick<MemoSource, 'databaseId'>,
    rows: readonly MemoPage[],
    rowId: string,
    overId: string,
): readonly MemoOperation[] => {
    const [from, to] = [rowId, overId].map((wanted) => rows.findIndex(({ id }) => id === wanted))
    const page = rows[from ?? -1]
    if (page === undefined || to === undefined || to < 0 || from === undefined || from === to) return []
    return createPlaceSteps(source, { page, rows, before: rows[from < to ? to + 1 : to] ?? null })
}
