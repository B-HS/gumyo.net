import type { MemoSourceMap } from '@entities/memo/database/database-parts'
import type { MemoProperty } from '@entities/memo/database/database.schema'
import { readRelatedIds } from '@entities/memo/database/row-value'
import type { MemoPageMap } from '@entities/memo/page/page-tree'
import type { MemoPage } from '@entities/memo/page/page.schema'

/** Rows that a relation is to lead to, and rows that it is not to lead to anymore. */
export type RelationChange = { add: readonly string[]; remove: readonly string[] }

const listSourceProperties = (sources: MemoSourceMap) => [...sources.values()].flatMap(({ properties }) => properties)

/** The same relation as the rows on its other side show it. */
export const findOtherSide = (sources: MemoSourceMap, relation: Pick<MemoProperty, 'id' | 'mirrorOf'>) =>
    listSourceProperties(sources).find(
        ({ id, mirrorOf, deletedAt }) => deletedAt === null && (id === relation.mirrorOf || mirrorOf === relation.id),
    ) ?? null

/** What has to change so that a relation leads to `after`. */
export const compareRelated = (before: readonly string[], after: readonly string[]): RelationChange => ({
    add: after.filter((id) => !before.includes(id)),
    remove: before.filter((id) => !after.includes(id)),
})

const relate = (page: MemoPage, propertyId: string, ids: readonly string[]): MemoPage => {
    const others = Object.fromEntries(Object.entries(page.values).filter(([id]) => id !== propertyId))
    return { ...page, values: ids.length === 0 ? others : { ...others, [propertyId]: { relation: ids } } }
}

const changeRelation = (pages: MemoPageMap, sources: MemoSourceMap, pageId: string, propertyId: string, { add, remove }: RelationChange) => {
    const changed = new Map<string, MemoPage>()
    const read = (id: string, relationId: string) => readRelatedIds((changed.get(id) ?? pages.get(id))?.values[relationId] ?? null)
    const write = (id: string, relationId: string, ids: readonly string[]) => {
        const page = changed.get(id) ?? pages.get(id)
        if (page !== undefined) changed.set(id, relate(page, relationId, ids))
    }

    const relation = listSourceProperties(sources).find(({ id }) => id === propertyId)
    const other = relation === undefined ? null : findOtherSide(sources, relation)
    const before = read(pageId, propertyId)
    const wanted = [...before.filter((id) => !remove.includes(id)), ...add.filter((id) => !before.includes(id))]
    const after = relation?.config.isSingle === true ? wanted.slice(-1) : wanted
    write(pageId, propertyId, after)
    if (other === null) return changed

    const { add: added, remove: removed } = compareRelated(before, after)
    removed.forEach((id) =>
        write(
            id,
            other.id,
            read(id, other.id).filter((relatedId) => relatedId !== pageId),
        ),
    )
    added.forEach((id) => {
        const former = read(id, other.id).filter((relatedId) => relatedId !== pageId)
        if (other.config.isSingle === true)
            former.forEach((formerId) =>
                write(
                    formerId,
                    propertyId,
                    read(formerId, propertyId).filter((relatedId) => relatedId !== id),
                ),
            )
        write(id, other.id, other.config.isSingle === true ? [pageId] : [...former, pageId])
    })
    return changed
}

/** Lets relations of a row lead to other rows, and shows it on both sides, as the hub will. Returns the rows that have changed. */
export const changeRelations = (
    pages: MemoPageMap,
    sources: MemoSourceMap,
    { id }: Pick<MemoPage, 'id'>,
    changes: Readonly<Record<string, RelationChange>>,
): readonly MemoPage[] => {
    const changed = Object.entries(changes).reduce<MemoPageMap>(
        (known, [propertyId, change]) => new Map([...known, ...changeRelation(new Map([...pages, ...known]), sources, id, propertyId, change)]),
        new Map(),
    )
    return [...changed.values()]
}
