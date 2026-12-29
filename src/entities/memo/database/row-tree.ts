import { listProperties } from '@entities/memo/database/database-parts'
import type { MemoProperty, MemoSource } from '@entities/memo/database/database.schema'
import { readRelatedIds, readRowValue } from '@entities/memo/database/row-value'
import type { MemoPage } from '@entities/memo/page/page.schema'

/** A row among the rows that it is a part of. `isOpen` is `null` for one that has no parts. */
export type RowLine = { page: MemoPage; depth: number; isOpen: boolean | null }

/** The relation by which rows are parts of others, or `null` when a source has none. */
export const findParentProperty = (source: MemoSource): MemoProperty | null =>
    listProperties(source).find(({ id, type }) => type === 'relation' && id === source.settings.parentId) ?? null

export const readParentId = (page: MemoPage, relation: MemoProperty) => readRelatedIds(readRowValue(page, relation))[0] ?? null

/**
 * Puts the parts of a row below it, and leaves out those of folded ones. The order stays the same among the parts of one row.
 * A part whose whole is not among the rows stands by itself, and so do rows that are parts of each other.
 */
export const createRowLines = (rows: readonly MemoPage[], relation: MemoProperty | null, foldedIds: ReadonlySet<string>): readonly RowLine[] => {
    if (relation === null) return rows.map((page) => ({ page, depth: 0, isOpen: null }))
    const known = new Map(rows.map((page) => [page.id, page]))

    const findParent = (page: MemoPage) => {
        const parentId = readParentId(page, relation)
        return parentId === null ? undefined : known.get(parentId)
    }
    const isInCircle = (page: MemoPage) => {
        const seen = new Set<string>()
        for (let parent = findParent(page); parent !== undefined && !seen.has(parent.id); parent = findParent(parent)) {
            if (parent.id === page.id) return true
            seen.add(parent.id)
        }
        return false
    }
    const partsOf = Map.groupBy(rows, (page) => (isInCircle(page) ? null : (findParent(page)?.id ?? null)))

    const listLines = (parentId: string | null, depth: number): readonly RowLine[] =>
        (partsOf.get(parentId) ?? []).flatMap((page) => {
            const isOpen = partsOf.has(page.id) ? !foldedIds.has(page.id) : null
            return [{ page, depth, isOpen }, ...(isOpen === true ? listLines(page.id, depth + 1) : [])]
        })
    return listLines(null, 0)
}
