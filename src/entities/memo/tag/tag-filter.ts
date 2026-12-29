import type { MemoCondition, MemoFilter } from '@entities/memo/filter/filter.schema'
import type { MemoTagsView } from '@shared/memo/lib/memo-route'

/** The same choice of tags as the conditions of a smart folder. */
export const createTagsFilter = ({ names, excluded, isAny }: MemoTagsView): MemoFilter => {
    const included: readonly MemoCondition[] = names.length === 0 ? [] : [{ field: 'tag', operator: isAny ? 'any_of' : 'all_of', value: names }]
    const left: readonly MemoCondition[] = excluded.length === 0 ? [] : [{ field: 'tag', operator: 'none_of', value: excluded }]
    return { match: 'all', conditions: [...included, ...left] }
}
