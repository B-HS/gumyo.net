import type {
    MemoGrouping,
    MemoProperty,
    MemoRowFilter,
    MemoRowSort,
    MemoSource,
    MemoView,
    MemoViewPreference,
    PropertyType,
} from '@entities/memo/database/database.schema'
import { listProperties } from '@entities/memo/database/database-parts'
import { createRowTest, readRowRule, type RowContext } from '@entities/memo/database/row-filter'
import { canGroup, groupRows, type RowGroup } from '@entities/memo/database/row-group'
import { sortRows } from '@entities/memo/database/row-sort'
import { createOptionValue, hasOptions, isWritten } from '@entities/memo/database/row-value'
import type { MemoValue, MemoValueChanges } from '@entities/memo/database/value.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'

const NO_FILTER: MemoRowFilter = { match: 'all', conditions: [] }

/** What the user has chosen for themselves takes the place of what the view says. */
export const getFilter = ({ config, preference }: MemoView): MemoRowFilter => preference?.filter ?? config.filter ?? NO_FILTER

export const getSorts = ({ config, preference }: MemoView): readonly MemoRowSort[] => preference?.sorts ?? config.sorts ?? []

/** Whether the user sees something else than the view says. */
export const hasOwnChoice = ({ preference }: MemoView) => preference?.filter !== undefined || preference?.sorts !== undefined

/** What a board has its columns by when nobody has said it, the best one first. */
const COLUMN_TYPES: readonly PropertyType[] = ['status', 'select', 'multi_select', 'checkbox']

export type ViewGrouping = { grouping: MemoGrouping; property: MemoProperty }

const readGrouping = (properties: readonly MemoProperty[], grouping: MemoGrouping | undefined): ViewGrouping | null => {
    const property = properties.find((other) => other.id === grouping?.propertyId && canGroup(other))
    return grouping === undefined || property === undefined ? null : { grouping, property }
}

/** Whether a view has nothing to show without groups. */
export const needsGroups = ({ type, config }: MemoView) => type === 'board' || (type === 'chart' && config.chart?.type !== 'number')

/** How the rows are put into groups. A board has no other way to show them, so it finds one by itself, and so does a chart. */
export const findGrouping = (source: MemoSource, view: MemoView): ViewGrouping | null => {
    const properties = listProperties(source)
    const said = readGrouping(properties, view.config.group)
    if (said !== null) return said
    if (!needsGroups(view)) return null
    const property = COLUMN_TYPES.flatMap((wanted) => properties.find((other) => other.type === wanted) ?? [])[0]
    return property === undefined ? null : { grouping: { propertyId: property.id, by: 'value', direction: 'asc' }, property }
}

/** How the rows of a group are put into groups once more. */
export const findSubgrouping = (source: MemoSource, { config }: MemoView) => readGrouping(listProperties(source), config.subgroup)

/** The rows of a board one below the other as well. `null` when the view does not ask for it, or asks for the same as its columns. */
export const listLanes = (
    source: MemoSource,
    view: MemoView,
    rows: readonly MemoPage[],
    calendar: RowContext['calendar'],
): { view: ViewGrouping; groups: readonly RowGroup[] } | null => {
    const found = findSubgrouping(source, view)
    if (found === null || found.property.id === findGrouping(source, view)?.property.id) return null
    return { view: found, groups: groupRows(rows, found.grouping, found.property, calendar) }
}

export type ViewRows = { rows: readonly MemoPage[]; groups: readonly RowGroup[] | null }

/**
 * The rows that a view shows, in its order, and in its groups when it has them.
 * `also` is what a dashboard says for all of its views.
 * `keptIds` are rows that stay whatever the conditions say, so that a new one is not gone before the user has written anything.
 */
export const listViewRows = (
    rows: readonly MemoPage[],
    source: MemoSource,
    view: MemoView,
    context: Omit<RowContext, 'properties'>,
    keptIds: ReadonlySet<string> = new Set(),
    also: MemoRowFilter | null = null,
): ViewRows => {
    const properties = listProperties(source)
    const tests = [getFilter(view), ...(also === null ? [] : [also])].flatMap((filter) => createRowTest(filter, { ...context, properties }) ?? [])
    const fitting = rows.filter((page) => keptIds.has(page.id) || tests.every((test) => test(page)))
    const shown = sortRows(fitting, getSorts(view), properties)
    const found = findGrouping(source, view)
    if (found === null) return { rows: shown, groups: null }
    const hidden = found.grouping.hidden ?? []
    return { rows: shown, groups: groupRows(shown, found.grouping, found.property, context.calendar).filter(({ key }) => !hidden.includes(key)) }
}

const readWanted = (property: MemoProperty, operator: string, value: unknown): MemoValue | null => {
    if (property.type === 'checkbox') return operator === 'is' && value === true ? { checkbox: true } : null
    if (operator === 'any_of' && Array.isArray(value) && value.length === 1 && typeof value[0] === 'string') {
        if (hasOptions(property)) return createOptionValue(property.type, [value[0]])
        return property.type === 'person' ? { person: [value[0]] } : null
    }
    if (operator === 'is' && property.type === 'date' && typeof value === 'string') return { date: { from: value, to: null, timeZone: null } }
    return operator === '=' && property.type === 'number' && typeof value === 'number' ? { number: value } : null
}

/** What a new row needs so that the view goes on showing it, as far as the conditions name one single value. */
export const createFittingValues = (source: MemoSource, view: MemoView): MemoValueChanges => {
    const { match, conditions } = getFilter(view)
    if (match === 'any' && conditions.length > 1) return {}
    const properties = listProperties(source)
    return Object.fromEntries(
        conditions.flatMap((condition) => {
            const rule = readRowRule(condition)
            const property = properties.find(({ id }) => id === rule?.propertyId)
            const value = rule === null || property === undefined || !isWritten(property) ? null : readWanted(property, rule.operator, rule.value)
            return value === null || property === undefined ? [] : [[property.id, value]]
        }),
    )
}

const isSame = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right)

/** What the user keeps for themselves. Nothing is left of it once it says the same as the view. */
export const createPreference = (view: MemoView, choice: MemoViewPreference): MemoViewPreference | null => {
    const { filter, sorts } = { ...view.preference, ...choice }
    const isFilterOwn = filter !== undefined && !isSame(filter.conditions.length === 0 ? NO_FILTER : filter, view.config.filter ?? NO_FILTER)
    const areSortsOwn = sorts !== undefined && !isSame(sorts, view.config.sorts ?? [])
    if (!isFilterOwn && !areSortsOwn) return null
    return { ...(isFilterOwn ? { filter } : {}), ...(areSortsOwn ? { sorts } : {}) }
}

/** The color of a row, or of one of its cells. The first rule that the row fits decides. */
export const createColorFinder = ({ config }: MemoView, context: RowContext) => {
    const rules = (config.colors ?? []).flatMap(({ filter, color, propertyId }) => {
        const test = createRowTest(filter, context)
        return test === null ? [] : [{ test, color, propertyId: propertyId ?? null }]
    })
    return (page: MemoPage, propertyId: string | null = null) =>
        rules.find((rule) => rule.propertyId === propertyId && rule.test(page))?.color ?? null
}
