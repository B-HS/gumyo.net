import {
    type MemoGrouping,
    type MemoGroupKey,
    type MemoGroupWay,
    type MemoProperty,
    type PropertyType,
    STATUS_GROUPS,
} from '@entities/memo/database/database.schema'
import { findFirstDay, toDay } from '@entities/memo/database/row-period'
import { createOptionValue, hasOptions, readOptionIds, readRelatedIds, readRowValue, readText } from '@entities/memo/database/row-value'
import type { MemoValue } from '@entities/memo/database/value.schema'
import type { MemoCalendar } from '@entities/memo/filter/memo-calendar.type'
import { comparePositions } from '@entities/memo/page/page-position'
import type { MemoPage } from '@entities/memo/page/page.schema'

/** Rows that have the same in one property. `key` is the option, the person, the first day, the number, the text, or `null` for nothing. */
export type RowGroup = { key: MemoGroupKey; rows: readonly MemoPage[] }

const UNGROUPED_TYPES: readonly PropertyType[] = ['files', 'rollup', 'formula', 'button', 'verification']
const DATE_TYPES: readonly PropertyType[] = ['date', 'created_time', 'edited_time']
const TEXT_TYPES: readonly PropertyType[] = ['title', 'text', 'url', 'email', 'phone']

export const canGroup = ({ type }: MemoProperty) => !UNGROUPED_TYPES.includes(type)

/** The ways in which the values of a property can be put together. */
export const listGroupWays = ({ type }: MemoProperty): readonly MemoGroupWay[] => {
    if (type === 'status') return ['value', 'status_group']
    if (DATE_TYPES.includes(type)) return ['value', 'week', 'month', 'year']
    return TEXT_TYPES.includes(type) ? ['value', 'letter'] : ['value']
}

const readKeys = (value: MemoValue | null, property: MemoProperty, { by, size }: MemoGrouping, calendar: MemoCalendar): readonly MemoGroupKey[] => {
    if (property.type === 'checkbox') return [value !== null && 'checkbox' in value && value.checkbox]
    if (value === null) return [null]
    if ('number' in value) return [size === undefined ? value.number : Math.floor(value.number / size) * size]
    if ('date' in value) return [findFirstDay(toDay(value.date.from), by, calendar.weekStartsOn)]
    if ('person' in value) return value.person.length === 0 ? [null] : value.person
    if ('relation' in value) return value.relation.length === 0 ? [null] : value.relation
    if (hasOptions(property)) {
        const ids = readOptionIds(value).filter((id) => property.options.some((option) => option.id === id))
        if (ids.length === 0) return [null]
        return by === 'status_group' ? ids.map((id) => property.options.find((option) => option.id === id)?.group ?? null) : ids
    }
    const text = readText(value)
    return [(by === 'letter' ? [...text][0]?.toUpperCase() : text) || null]
}

/** The groups that are there without any row. */
const listFixedKeys = (property: MemoProperty, { by }: MemoGrouping): readonly MemoGroupKey[] => {
    if (property.type === 'checkbox') return [false, true]
    if (by === 'status_group') return STATUS_GROUPS
    if (!hasOptions(property)) return []
    return [...property.options.map(({ id }) => id), ...(property.type === 'status' ? [] : [null])]
}

const compareKeys = (left: MemoGroupKey, right: MemoGroupKey, fixed: readonly MemoGroupKey[]) => {
    if (fixed.length > 0) return fixed.indexOf(left) - fixed.indexOf(right)
    if (typeof left === 'number' && typeof right === 'number') return left - right
    return comparePositions(`${left}`, `${right}`)
}

/** Puts rows into groups. A row with several options is in several groups, and the group without anything is the last one in both directions. */
export const groupRows = (rows: readonly MemoPage[], grouping: MemoGrouping, property: MemoProperty, calendar: MemoCalendar): readonly RowGroup[] => {
    const fixed = listFixedKeys(property, grouping)
    const groups = new Map<MemoGroupKey, MemoPage[]>(grouping.hidesEmpty ? [] : fixed.map((key) => [key, []]))
    rows.forEach((page) =>
        new Set(readKeys(readRowValue(page, property), property, grouping, calendar)).forEach((key) => {
            const members = groups.get(key)
            if (members === undefined) groups.set(key, [page])
            else members.push(page)
        }),
    )
    const sign = grouping.direction === 'desc' ? -1 : 1
    const keys = [...groups.keys()].filter((key) => key !== null).toSorted((left, right) => compareKeys(left, right, fixed) * sign)
    return [...keys, ...(groups.has(null) ? [null] : [])].map((key) => ({ key, rows: groups.get(key) ?? [] }))
}

/** What a row has to have to be in a group. `undefined` means that nobody can put it there. */
export const createGroupValue = (
    property: MemoProperty,
    { by }: MemoGrouping,
    key: MemoGroupKey,
    former: { value: MemoValue | null; key: MemoGroupKey } | null = null,
): MemoValue | null | undefined => {
    if (property.madeBy !== undefined) return undefined
    if (property.type === 'checkbox') return key === true ? { checkbox: true } : null
    if (property.type === 'relation') {
        const others = readRelatedIds(former?.value ?? null).filter((id) => id !== former?.key && id !== key)
        if (typeof key !== 'string') return others.length === 0 ? null : { relation: others }
        return { relation: property.config.isSingle === true ? [key] : [...others, key] }
    }
    if (property.type === 'multi_select' && former !== null) {
        const others = readOptionIds(former.value).filter((id) => id !== former.key && id !== key)
        return createOptionValue('multi_select', typeof key === 'string' ? [...others, key] : others)
    }
    if (key === null) return property.type === 'title' ? undefined : null
    if (typeof key === 'number') return property.type === 'number' ? { number: key } : undefined
    if (typeof key === 'boolean') return undefined
    if (by === 'status_group')
        return createOptionValue('status', property.options.flatMap(({ id, group }) => (group === key ? [id] : [])).slice(0, 1))
    if (hasOptions(property)) return createOptionValue(property.type, [key])
    if (property.type === 'date') return { date: { from: key, to: null, timeZone: null } }
    if (property.type === 'person') return { person: [key] }
    return property.type === 'text' && by === 'value' ? { text: key } : undefined
}
