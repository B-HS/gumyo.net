import { listProperties, type MemoSourceMap } from '@entities/memo/database/database-parts'
import type { MemoProperty, MemoPropertyConfig, MemoSource, PropertyType, RollupFunction } from '@entities/memo/database/database.schema'
import { calculateRows, type Calculated } from '@entities/memo/database/row-calculation'
import { findOptions, readRelatedIds, readRowValue, readText } from '@entities/memo/database/row-value'
import type { MemoMade, MemoValue, MemoValues } from '@entities/memo/database/value.schema'
import type { MemoPageMap } from '@entities/memo/page/page-tree'
import type { MemoPage } from '@entities/memo/page/page.schema'

/** What the hub has worked out for the rows of a source, by their ids. */
export type HubValues = ReadonlyMap<string, MemoValues>

type MadePart = Exclude<MemoMade, { list: unknown }>
type Rollup = NonNullable<MemoPropertyConfig['rollup']>
type RollupPlace = { rollup: Rollup; relation: MemoProperty; target: MemoSource; property: MemoProperty }

/** As many as the hub reads one through the other. */
const MAX_LEVELS = 15
const PERCENT_FORMAT = { unit: 'percent', decimals: 0, shape: 'number' } as const
/** Averages often have no end. */
const PRECISION = 10_000
const PERSON_TYPES: readonly PropertyType[] = ['person', 'created_by', 'edited_by']

const isShown = (name: RollupFunction): name is 'show_original' | 'show_unique' => name === 'show_original' || name === 'show_unique'

const isMade = ({ type }: MemoProperty) => type === 'rollup' || type === 'formula'

const findRollupPlace = (sources: MemoSourceMap, source: MemoSource, { config: { rollup } }: MemoProperty): RollupPlace | null => {
    if (rollup === undefined) return null
    const relation = listProperties(source).find(({ id }) => id === rollup.relationId)
    const target = sources.get(relation?.config.relation?.sourceId ?? '')
    const property = target === undefined ? undefined : listProperties(target).find(({ id }) => id === rollup.propertyId)
    return relation === undefined || target === undefined || property === undefined ? null : { rollup, relation, target, property }
}

/** Whether only the hub can work it out: formulas, and rollups that read one or the names of files. */
const isMadeByHub = (sources: MemoSourceMap, source: MemoSource, property: MemoProperty, level = 0): boolean => {
    if (property.type === 'formula') return true
    if (property.type !== 'rollup') return false
    const place = findRollupPlace(sources, source, property)
    if (place === null) return false
    return (
        level >= MAX_LEVELS ||
        (place.property.type === 'files' && isShown(place.rollup.function)) ||
        isMadeByHub(sources, place.target, place.property, level + 1)
    )
}

/** The properties that the app asks the hub about. */
export const listHubProperties = (sources: MemoSourceMap, source: MemoSource) =>
    listProperties(source).filter((property) => isMadeByHub(sources, source, property))

/** Turns a list of only rows or only people into a relation or people, as the hub sees it, and one result into what a property of its type has. */
const readMade = (made: MemoMade, madeBy: 'rollup' | 'formula'): MemoValue | null => {
    const parts = 'list' in made ? made.list : [made]
    const pageIds = parts.flatMap((part) => ('page' in part ? [part.page] : []))
    const people = parts.flatMap((part) => ('person' in part ? [part.person] : []))
    if (parts.length === 0) return null
    if (pageIds.length === parts.length) return { relation: pageIds }
    if (people.length === parts.length) return { person: people }
    if ('list' in made) return madeBy === 'rollup' ? { rollup: made } : { formula: made }
    if ('checkbox' in made) return made.checkbox ? made : null
    if ('text' in made) return made.text === '' ? null : made
    return 'number' in made || 'date' in made ? made : null
}

const getValueType = (value: MemoValue): PropertyType => {
    if ('relation' in value) return 'relation'
    if ('person' in value) return 'person'
    if ('number' in value) return 'number'
    if ('checkbox' in value) return 'checkbox'
    return 'date' in value ? 'date' : 'text'
}

const listParts = (property: MemoProperty, value: MemoValue): readonly MadePart[] => {
    if (property.type === 'unique_id' && 'number' in value) {
        const { prefix } = property.config
        return [{ text: prefix === undefined ? `${value.number}` : `${prefix}-${value.number}` }]
    }
    if ('relation' in value) return value.relation.map((page) => ({ page }))
    if ('person' in value) return value.person.map((person) => ({ person }))
    if ('number' in value || 'checkbox' in value || 'date' in value) return [value]
    if ('rollup' in value) return 'list' in value.rollup ? value.rollup.list : [value.rollup]
    if ('formula' in value) return 'list' in value.formula ? value.formula.list : [value.formula]
    const options = findOptions(property, value)
    if (options.length > 0) return options.map(({ name }) => ({ text: name }))
    const text = readText(value)
    return text === '' ? [] : [{ text }]
}

const pickUnique = (parts: readonly MadePart[]) => {
    const seen = new Set<string>()
    return parts.filter((part) => {
        const key = JSON.stringify(part)
        if (seen.has(key)) return false
        seen.add(key)
        return true
    })
}

const toValue = (calculated: Calculated): MemoValue | null => {
    if (calculated === null || calculated.type === 'groups') return null
    if (calculated.type === 'date') return { date: { from: calculated.value, to: null, timeZone: null } }
    return { number: Math.round(calculated.value * PRECISION) / PRECISION }
}

/**
 * Shows rollups and formulas as if they were properties of the type that they come to, so that conditions, sorts, groups and
 * calculations need not know about them. Rollups are worked out here from the rows on this device, and formulas come from the hub.
 * Relations leave out the rows that are in the trash.
 */
export const createMadeReader = (pages: MemoPageMap, sources: MemoSourceMap, hubValues: HubValues = new Map()) => {
    const readHubValue = (page: MemoPage, { id, type }: MemoProperty): MemoValue | null => {
        const value = hubValues.get(page.id)?.[id]
        if (value === undefined || (type !== 'rollup' && type !== 'formula')) return null
        if ('rollup' in value) return readMade(value.rollup, type)
        return 'formula' in value ? readMade(value.formula, type) : null
    }

    const inferType = (property: MemoProperty): PropertyType => {
        for (const id of hubValues.keys()) {
            const page = pages.get(id)
            const value = page === undefined ? null : readHubValue(page, property)
            if (value !== null) return getValueType(value)
        }
        return 'text'
    }

    const seeProperty = (source: MemoSource, property: MemoProperty): MemoProperty => {
        if (property.type !== 'rollup' && property.type !== 'formula') return property
        const seen = { ...property, madeBy: property.type }
        const place = findRollupPlace(sources, source, property)
        if (property.type === 'formula' || place === null || isMadeByHub(sources, source, property)) return { ...seen, type: inferType(property) }

        const { rollup } = place
        const target = seeProperty(place.target, place.property)
        const number = rollup.function.startsWith('percent') ? PERCENT_FORMAT : target.config.number
        const config = { ...property.config, number: property.config.number ?? number, date: property.config.date ?? target.config.date }
        if (!isShown(rollup.function))
            return { ...seen, config, type: rollup.function === 'earliest' || rollup.function === 'latest' ? 'date' : 'number' }
        if (target.type === 'relation') return { ...seen, config: { ...config, relation: target.config.relation }, type: 'relation' }
        return { ...seen, config, type: PERSON_TYPES.includes(target.type) ? 'person' : 'text' }
    }

    const readRollup = (page: MemoPage, source: MemoSource, property: MemoProperty): MemoValue | null => {
        const place = findRollupPlace(sources, source, property)
        if (place === null) return null
        const { rollup, relation, target } = place
        const seen = seeProperty(target, place.property)
        const rows = listRelated(page, relation).map((row) => {
            const value = isMade(place.property) || seen.type === 'relation' ? readValue(row, target, place.property) : null
            return value === null ? row : { ...row, values: { ...row.values, [seen.id]: value } }
        })
        if (!isShown(rollup.function)) return toValue(calculateRows(rows, seen, rollup.function))
        const parts = rows.flatMap((row) => {
            const value = readRowValue(row, seen)
            return value === null ? [] : listParts(seen, value)
        })
        return readMade({ list: rollup.function === 'show_unique' ? pickUnique(parts) : parts }, 'rollup')
    }

    const listRelated = (page: MemoPage, relation: MemoProperty): readonly MemoPage[] =>
        readRelatedIds(page.values[relation.id] ?? null).flatMap((id) => {
            const row = pages.get(id)
            return row === undefined || row.trashedAt !== null ? [] : [row]
        })

    const readValue = (page: MemoPage, source: MemoSource, property: MemoProperty): MemoValue | null => {
        if (property.type === 'relation') {
            const related = listRelated(page, property).map(({ id }) => id)
            return related.length === 0 ? null : { relation: related }
        }
        if (!isMade(property)) return page.values[property.id] ?? null
        return isMadeByHub(sources, source, property) ? readHubValue(page, property) : readRollup(page, source, property)
    }

    return {
        seeSource: (source: MemoSource): MemoSource =>
            source.properties.some(isMade) ? { ...source, properties: source.properties.map((property) => seeProperty(source, property)) } : source,
        fillRow: (source: MemoSource, page: MemoPage): MemoPage => {
            const filled = listProperties(source).filter((property) => property.type === 'relation' || isMade(property))
            if (filled.length === 0) return page
            const { ...values }: Record<string, MemoValue> = page.values
            filled.forEach((property) => {
                const value = readValue(page, source, property)
                if (value === null) delete values[property.id]
                else values[property.id] = value
            })
            return { ...page, values }
        },
    }
}
