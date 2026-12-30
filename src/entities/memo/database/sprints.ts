import { listProperties, listRows, type MemoSourceMap } from '@entities/memo/database/database-parts'
import type { MemoProperty, MemoRowFilter, MemoSource, StatusGroup } from '@entities/memo/database/database.schema'
import { findOptions, readRelatedIds, readRowValue } from '@entities/memo/database/row-value'
import { toDay } from '@entities/memo/database/row-period'
import { isDoneTask } from '@entities/memo/database/task-list'
import type { MemoValueChanges } from '@entities/memo/database/value.schema'
import type { MemoPageMap } from '@entities/memo/page/page-tree'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { addDaysToDateOnly, countDaysBetweenDateOnly } from '@shared/lib/date-only'
import { clamp } from '@shared/lib/math'

/** The source of the sprints of some tasks, with the properties that make them sprints. */
export type SprintParts = { relation: MemoProperty; source: MemoSource; date: MemoProperty; status: MemoProperty }

export type Sprint = { page: MemoPage; from: string | null; to: string | null; group: StatusGroup }

export type SprintRun = {
    all: readonly Sprint[]
    current: Sprint | null
    next: Sprint | null
    /** The one that was finished last. */
    last: Sprint | null
}

export const SPRINT_SCOPES = ['all', 'current', 'next', 'last', 'backlog'] as const
export type SprintScope = (typeof SPRINT_SCOPES)[number]

export const SPRINT_WEEKS = [1, 2, 3, 4, 5, 6, 7, 8] as const
export const DEFAULT_SPRINT_WEEKS = 2
const DAYS_OF_WEEK = 7
const LAST_NUMBER = /(\d+)(?!.*\d)/

/** The relations that can lead to sprints: to one row each, of a source with a date and a status. */
export const listSprintRelations = (source: MemoSource, sources: MemoSourceMap): readonly MemoProperty[] =>
    listProperties(source).filter(({ type, config }) => {
        if (type !== 'relation' || config.isSingle !== true || config.relation === undefined || config.relation.sourceId === source.id) return false
        const target = sources.get(config.relation.sourceId)
        if (target === undefined || target.trashedAt !== null) return false
        const types = new Set(listProperties(target).map((property) => property.type))
        return types.has('date') && types.has('status')
    })

/** `null` for a source that has no sprints, or whose sprints are gone. */
export const findSprintParts = (source: MemoSource, sources: MemoSourceMap): SprintParts | null => {
    const { sprints } = source.settings
    const relation = listSprintRelations(source, sources).find(({ id }) => id === sprints?.relationId)
    const target = sources.get(relation?.config.relation?.sourceId ?? '')
    if (relation === undefined || target === undefined) return null
    const properties = listProperties(target)
    const date = properties.find(({ id, type }) => id === sprints?.dateId && type === 'date')
    const status = properties.find(({ id, type }) => id === sprints?.statusId && type === 'status')
    return date === undefined || status === undefined ? null : { relation, source: target, date, status }
}

const readSprint = (page: MemoPage, { date, status }: SprintParts): Sprint => {
    const period = readRowValue(page, date)
    const { from, to } = period !== null && 'date' in period ? period.date : { from: null, to: null }
    return {
        page,
        from: from === null ? null : toDay(from),
        to: from === null ? null : toDay(to ?? from),
        group: findOptions(status, readRowValue(page, status))[0]?.group ?? 'todo',
    }
}

/** Those without a date come last. */
const compareSprints = (left: Sprint, right: Sprint) => {
    if (left.from === right.from) return 0
    if (left.from === null) return 1
    return right.from === null || left.from < right.from ? -1 : 1
}

export const readSprintRun = (pages: MemoPageMap, parts: SprintParts): SprintRun => {
    const all = listRows(pages, parts.source.id)
        .map((page) => readSprint(page, parts))
        .toSorted(compareSprints)
    return {
        all,
        current: all.find(({ group }) => group === 'in_progress') ?? null,
        next: all.find(({ group }) => group === 'todo') ?? null,
        last: all.findLast(({ group, from }) => group === 'complete' && from !== null) ?? null,
    }
}

export const listSprintTasks = (tasks: readonly MemoPage[], relation: MemoProperty, sprintId: string): readonly MemoPage[] =>
    tasks.filter((task) => readRelatedIds(readRowValue(task, relation)).includes(sprintId))

/** What says that a task is done, or `null` when nothing does. */
export const findDoneProperty = (source: MemoSource): MemoProperty | null => {
    const properties = listProperties(source)
    const said = properties.find(({ id }) => id === source.settings.tasks?.statusId)
    return said ?? properties.find(({ type }) => type === 'status') ?? null
}

export const listOpenTasks = (tasks: readonly MemoPage[], source: MemoSource): readonly MemoPage[] => {
    const property = findDoneProperty(source)
    return property === null ? tasks : tasks.filter((task) => !isDoneTask(task, property))
}

/** Which rows a scope leaves, or `null` for all of them. */
export const createScopeFilter = (scope: SprintScope, run: SprintRun, relation: MemoProperty): MemoRowFilter | null => {
    if (scope === 'all') return null
    if (scope === 'backlog') return { match: 'all', conditions: [{ propertyId: relation.id, operator: 'empty' }] }
    const sprint = run[scope]
    return sprint === null ? null : { match: 'all', conditions: [{ propertyId: relation.id, operator: 'any_of', value: [sprint.page.id] }] }
}

/** What a row begins with that is made while only one sprint shows. */
export const createScopeValues = (scope: SprintScope, run: SprintRun, relation: MemoProperty): MemoValueChanges => {
    const sprint = scope === 'all' || scope === 'backlog' ? null : run[scope]
    return sprint === null ? {} : { [relation.id]: { relation: [sprint.page.id] } }
}

export const countWeeks = ({ from, to }: Pick<Sprint, 'from' | 'to'>) => {
    if (from === null || to === null) return DEFAULT_SPRINT_WEEKS
    const weeks = Math.round((countDaysBetweenDateOnly(from, to) + 1) / DAYS_OF_WEEK)
    return clamp(weeks, SPRINT_WEEKS[0], SPRINT_WEEKS.length)
}

/** The last day counts, so two weeks from a Monday end on a Sunday. */
export const createSprintPeriod = (from: string, weeks: number) => ({ from, to: addDaysToDateOnly(from, weeks * DAYS_OF_WEEK - 1), timeZone: null })

/** What the next sprint begins with: the day after the last one, as long as that, and with the next number in its name. */
export const planSprint = ({ all }: SprintRun, today: string, name: string) => {
    const before = all.findLast(({ to }) => to !== null)
    const dayAfter = before?.to == null ? today : addDaysToDateOnly(before.to, 1)
    const former = before?.page.title ?? ''
    const isNumbered = LAST_NUMBER.test(former)
    return {
        title: isNumbered ? former.replace(LAST_NUMBER, (digits) => `${Number(digits) + 1}`) : `${name} ${all.length + 1}`,
        from: dayAfter < today ? today : dayAfter,
        weeks: before === undefined ? DEFAULT_SPRINT_WEEKS : countWeeks(before),
    }
}

export const createStatusValue = ({ options }: MemoProperty, group: StatusGroup) => {
    const option = options.find((choice) => choice.group === group)
    return option === undefined ? null : { status: option.id }
}
