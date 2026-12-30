import type { MemoProperty, MemoRowSort } from '@entities/memo/database/database.schema'
import { readMoment } from '@entities/memo/database/row-period'
import { findOptions, readRowValue, readText } from '@entities/memo/database/row-value'
import { comparePositions } from '@entities/memo/page/page-position'
import type { MemoPage } from '@entities/memo/page/page.schema'

/** What rows are compared by. `null` is a row that has nothing. */
type SortKey = string | number | null
type ReadKey = (page: MemoPage) => SortKey

const readPropertyKey =
    (property: MemoProperty): ReadKey =>
    (page) => {
        const value = readRowValue(page, property)
        if (property.type === 'checkbox') return value !== null && 'checkbox' in value && value.checkbox ? 1 : 0
        if (value === null) return null
        if ('number' in value) return value.number
        if ('date' in value) return readMoment(value.date.from)
        if ('verification' in value) return value.verification.at === null ? null : readMoment(value.verification.at)
        if ('person' in value) return value.person[0] ?? null
        const [option] = findOptions(property, value)
        if (option !== undefined) return property.options.indexOf(option)
        return readText(value) || null
    }

const READ_FIELD = {
    title: ({ title }) => title || null,
    createdAt: ({ createdAt }) => createdAt,
    editedAt: ({ updatedAt }) => updatedAt,
} as const satisfies Record<string, ReadKey>

const compareKeys = (left: string | number, right: string | number, collator: Intl.Collator) => {
    if (typeof left === 'number' && typeof right === 'number') return left - right
    return collator.compare(`${left}`, `${right}`)
}

/** Rows without anything come last in both directions, and rows that are the same keep the order that the user has put them in. */
export const sortRows = (rows: readonly MemoPage[], sorts: readonly MemoRowSort[], properties: readonly MemoProperty[]): readonly MemoPage[] => {
    const collator = new Intl.Collator(undefined, { sensitivity: 'base' })
    const readers = sorts.flatMap((sort) => {
        if ('field' in sort) return [{ read: READ_FIELD[sort.field], sign: sort.direction === 'asc' ? 1 : -1 }]
        const property = properties.find(({ id }) => id === sort.propertyId)
        return property === undefined ? [] : [{ read: readPropertyKey(property), sign: sort.direction === 'asc' ? 1 : -1 }]
    })
    const compare = (left: MemoPage, right: MemoPage) => {
        for (const { read, sign } of readers) {
            const [one, other] = [read(left), read(right)]
            if (one === null && other === null) continue
            if (one === null || other === null) return one === null ? 1 : -1
            const order = compareKeys(one, other, collator)
            if (order !== 0) return order * sign
        }
        return comparePositions(left.position, right.position) || comparePositions(left.id, right.id)
    }
    return rows.toSorted(compare)
}
