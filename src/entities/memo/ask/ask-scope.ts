import { z } from 'zod'
import type { AskScope } from '@entities/memo/ask/ask.schema'
import { memoFilterSchema } from '@entities/memo/filter/filter.schema'

/** What the user can choose to ask about. */
export type AskRange = { type: 'all' } | { type: 'page'; pageId: string } | { type: 'folder'; folderId: string } | { type: 'tag'; name: string }

const ANY_OF = 'any_of'

const folderConditionSchema = z.object({ field: z.literal('folder'), operator: z.literal(ANY_OF), value: z.tuple([z.string()]) })
const tagConditionSchema = z.object({ field: z.literal('tag'), operator: z.literal(ANY_OF), value: z.tuple([z.string()]) })

export const EVERYWHERE: AskRange = { type: 'all' }

const createFilterScope = (field: 'folder' | 'tag', value: string): AskScope => ({
    filter: { match: 'all', conditions: [{ field, operator: ANY_OF, value: [value] }] },
})

export const toAskScope = (range: AskRange): AskScope | null => {
    if (range.type === 'all') return null
    if (range.type === 'page') return { pageIds: [range.pageId] }
    return range.type === 'folder' ? createFilterScope('folder', range.folderId) : createFilterScope('tag', range.name)
}

const readFilterRange = (filter: unknown): AskRange | null => {
    const [condition, ...others] = memoFilterSchema.safeParse(filter).data?.conditions ?? []
    if (others.length > 0) return null

    const folder = folderConditionSchema.safeParse(condition).data
    if (folder !== undefined) return { type: 'folder', folderId: folder.value[0] }
    const tag = tagConditionSchema.safeParse(condition).data
    return tag === undefined ? null : { type: 'tag', name: tag.value[0] }
}

/** Reads the choice back, or returns `null` for a scope that another program has made. */
export const readAskRange = (scope: AskScope | null): AskRange | null => {
    const [pageId, ...others] = scope?.pageIds ?? []
    if (scope?.filter !== undefined && scope.filter !== null) return pageId === undefined ? readFilterRange(scope.filter) : null
    if (pageId === undefined) return scope?.pageIds === undefined ? EVERYWHERE : null
    return others.length === 0 ? { type: 'page', pageId } : null
}

const SEPARATOR = ':'

const getRangeValue = (range: AskRange) => {
    if (range.type === 'all') return ''
    if (range.type === 'page') return range.pageId
    return range.type === 'folder' ? range.folderId : range.name
}

/** Writes a choice as one word for a select box. */
export const toRangeKey = (range: AskRange) => `${range.type}${SEPARATOR}${getRangeValue(range)}`
