import type { MemoOption, MemoProperty, MemoSource, PropertyType } from '@entities/memo/database/database.schema'
import type { MemoMade, MemoValue, MemoValueChanges } from '@entities/memo/database/value.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'

/** The page itself knows these, or the hub works them out. Nobody writes them. */
const READ_TYPES: readonly PropertyType[] = ['rollup', 'formula', 'unique_id', 'created_time', 'created_by', 'edited_time', 'edited_by', 'button']

/** The hub gives only so many rows of a relation with the values of a row. */
export const RELATED_SHOWN = 100

const LIST_SEPARATOR = ', '

const OPTION_TYPES: readonly PropertyType[] = ['select', 'multi_select', 'status']

/** Stands for the user in conditions. */
export const ME = 'me'

/** Whether the user can write into it. The title is one of these, although the page has it and not the values. */
export const isWritten = ({ type, madeBy }: MemoProperty) => madeBy === undefined && !READ_TYPES.includes(type)

export const hasOptions = ({ type }: Pick<MemoProperty, 'type'>) => OPTION_TYPES.includes(type)

const createMoment = (from: string): MemoValue => ({ date: { from, to: null, timeZone: null } })

const createPerson = (id: string | null): MemoValue | null => (id === null ? null : { person: [id] })

/** What a row has in a property, also in those that the page knows itself. */
export const readRowValue = (page: MemoPage, { id, type }: MemoProperty): MemoValue | null => {
    switch (type) {
        case 'title':
            return page.title === '' ? null : { text: page.title }
        case 'unique_id':
            return page.itemNumber === null ? null : { number: page.itemNumber }
        case 'created_time':
            return createMoment(page.createdAt)
        case 'edited_time':
            return createMoment(page.updatedAt)
        case 'created_by':
            return createPerson(page.createdBy)
        case 'edited_by':
            return createPerson(page.updatedBy)
        default:
            return page.values[id] ?? null
    }
}

const readMadeText = (made: MemoMade): string => {
    if ('list' in made) return made.list.map(readMadeText).filter(Boolean).join(LIST_SEPARATOR)
    if ('text' in made) return made.text
    if ('number' in made) return `${made.number}`
    return 'date' in made ? made.date.from : ''
}

/** The text of a value that is written as one, or of a list that a rollup or a formula comes to. */
export const readText = (value: MemoValue | null) => {
    if (value === null) return ''
    if ('text' in value) return value.text
    if ('url' in value) return value.url
    if ('email' in value) return value.email
    if ('place' in value) return value.place.name
    if ('rollup' in value) return readMadeText(value.rollup)
    if ('formula' in value) return readMadeText(value.formula)
    return 'phone' in value ? value.phone : ''
}

/** The ids of the rows that a relation leads to. */
export const readRelatedIds = (value: MemoValue | null): readonly string[] => (value !== null && 'relation' in value ? value.relation : [])

export const readPeople = (value: MemoValue | null): readonly string[] => (value !== null && 'person' in value ? value.person : [])

/** The ids of the options that a row has. */
export const readOptionIds = (value: MemoValue | null): readonly string[] => {
    if (value === null) return []
    if ('select' in value) return [value.select]
    if ('status' in value) return [value.status]
    return 'multi_select' in value ? value.multi_select : []
}

export const findOptions = ({ options }: MemoProperty, value: MemoValue | null): readonly MemoOption[] =>
    readOptionIds(value).flatMap((id) => options.find((option) => option.id === id) ?? [])

/** Puts chosen options into the shape that the property wants. Nothing chosen is empty. */
export const createOptionValue = (type: PropertyType, ids: readonly string[]): MemoValue | null => {
    const last = ids.at(-1)
    if (last === undefined) return null
    if (type === 'multi_select') return { multi_select: ids }
    return type === 'status' ? { status: last } : { select: last }
}

const readDefault = ({ type, config, options }: MemoProperty): MemoValue | null => {
    if (config.default !== undefined) return config.default
    const first = type === 'status' ? options.find(({ group }) => group === 'todo') : undefined
    return first === undefined ? null : { status: first.id }
}

/** What a new row has. The hub would fill it in the same way, but the row shows before the hub knows it. */
export const createDefaultValues = ({ properties }: MemoSource): MemoValueChanges =>
    Object.fromEntries(
        properties.flatMap((property) => {
            const value = property.deletedAt === null && isWritten(property) ? readDefault(property) : null
            return value === null ? [] : [[property.id, value]]
        }),
    )
