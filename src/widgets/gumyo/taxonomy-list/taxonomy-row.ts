import { z } from 'zod'
import type { AdminCategoryItem } from '@entities/category/category.schema'
import type { TagItem } from '@entities/tag/tag.schema'
import { createEnumParam, SORT_ORDERS, textParam } from '@shared/gumyo/lib/list-query'

export type CategoryRow = { kind: 'category'; id: number; name: string; postCount: number; totalPostCount: number; isHide: boolean }
export type TagRow = { kind: 'tag'; id: number; name: string; postCount: number }
export type TaxonomyRow = CategoryRow | TagRow

const TAXONOMY_KINDS = ['category', 'tag'] as const
const TAXONOMY_SORTS = ['name', 'postCount', 'totalPostCount'] as const
const NAME_LOCALE = 'ko'

export const TAXONOMY_KIND_LABEL = { category: '카테고리', tag: '태그' } as const satisfies Record<TaxonomyRow['kind'], string>

/** Conditions in the address of the categories and tags. The hub sends all of them, so the screen applies these itself. */
export const taxonomyListSchema = z.object({
    kind: createEnumParam(TAXONOMY_KINDS),
    q: textParam,
    sort: createEnumParam(TAXONOMY_SORTS),
    order: createEnumParam(SORT_ORDERS),
})

export type TaxonomyListQuery = z.output<typeof taxonomyListSchema>

export const isCategoryRow = (row: TaxonomyRow) => row.kind === 'category'

export const getTaxonomyRowId = ({ kind, id }: TaxonomyRow) => `${kind}-${id}`

export const createTaxonomyRows = (categories: readonly AdminCategoryItem[], tags: readonly TagItem[]): TaxonomyRow[] => [
    ...categories.map(({ categoryId, category, ...counts }) => ({ kind: 'category' as const, id: categoryId, name: category, ...counts })),
    ...tags.map(({ tagId, tag, postCount }) => ({ kind: 'tag' as const, id: tagId, name: tag, postCount })),
]

const compareName = (a: TaxonomyRow, b: TaxonomyRow) => a.name.localeCompare(b.name, NAME_LOCALE, { numeric: true })

const readCount = (row: TaxonomyRow, sort: 'postCount' | 'totalPostCount') => {
    if (sort === 'postCount') return row.postCount
    return isCategoryRow(row) ? row.totalPostCount : null
}

const createCompare = ({ sort, order }: TaxonomyListQuery) => {
    const direction = order === 'asc' ? 1 : -1

    return (a: TaxonomyRow, b: TaxonomyRow) => {
        if (sort === undefined) return a.kind.localeCompare(b.kind) || compareName(a, b)
        if (sort === 'name') return compareName(a, b) * direction

        const countA = readCount(a, sort)
        const countB = readCount(b, sort)
        if (countA === null || countB === null) return Number(countA === null) - Number(countB === null) || compareName(a, b)
        return (countA - countB) * direction || compareName(a, b)
    }
}

/** Rows that match the conditions, in the order of the address. Without an order the categories come first. Tags have no total, so they follow when it sorts. */
export const selectTaxonomyRows = (rows: readonly TaxonomyRow[], query: TaxonomyListQuery) => {
    const keyword = query.q?.toLowerCase() ?? ''

    return rows
        .filter(({ kind, name }) => (query.kind === undefined || kind === query.kind) && name.toLowerCase().includes(keyword))
        .toSorted(createCompare(query))
}
