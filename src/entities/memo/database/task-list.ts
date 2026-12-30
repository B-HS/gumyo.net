import { listProperties, type MemoSourceMap } from '@entities/memo/database/database-parts'
import type { MemoProperty, MemoSource } from '@entities/memo/database/database.schema'
import { toDay } from '@entities/memo/database/row-period'
import { findOptions, ME, readRowValue } from '@entities/memo/database/row-value'
import type { MemoValue } from '@entities/memo/database/value.schema'
import { isListed, isOwn, type MemoPageMap } from '@entities/memo/page/page-tree'
import { comparePositions } from '@entities/memo/page/page-position'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { addDaysToDateOnly } from '@shared/lib/date-only'

/** What tells about the rows of a source whether they are done, until when, and whose they are. */
export type TaskProperties = { status: MemoProperty; date: MemoProperty | null; person: MemoProperty | null }

export type MemoTask = { page: MemoPage; source: MemoSource; status: MemoProperty; day: string | null }

export const TASK_PERIODS = ['overdue', 'today', 'soon', 'later', 'undated'] as const
export type TaskPeriod = (typeof TASK_PERIODS)[number]

const SOON_DAYS = 7

/** `null` for a source whose rows are not tasks. */
export const findTaskProperties = (source: MemoSource): TaskProperties | null => {
    const properties = listProperties(source)
    const { tasks } = source.settings
    const status = properties.find(({ id, type }) => id === tasks?.statusId && (type === 'status' || type === 'checkbox'))
    if (status === undefined) return null
    return {
        status,
        date: properties.find(({ id, type }) => id === tasks?.dateId && type === 'date') ?? null,
        person: properties.find(({ id, type }) => id === tasks?.personId && type === 'person') ?? null,
    }
}

/** `status` is a status or a checkbox. */
export const isDoneTask = (page: MemoPage, status: MemoProperty) => {
    const value = readRowValue(page, status)
    if (value !== null && 'checkbox' in value) return value.checkbox
    return findOptions(status, value)[0]?.group === 'complete'
}

/** Whether a row is a task that is done. */
export const isDoneRow = (page: MemoPage, source: MemoSource) => {
    const found = findTaskProperties(source)
    return found !== null && isDoneTask(page, found.status)
}

/** What a task has once it is done, or `null` when its status has no option for that. */
export const createDoneValue = ({ type, options }: MemoProperty): MemoValue | null => {
    if (type === 'checkbox') return { checkbox: true }
    const done = options.find(({ group }) => group === 'complete')
    return done === undefined ? null : { status: done.id }
}

const isOf = (page: MemoPage, person: MemoProperty | null, userId: string | null) => {
    if (person === null) return true
    const value = readRowValue(page, person)
    return value !== null && 'person' in value && value.person.some((id) => id === ME || id === userId)
}

const compareTasks = (left: MemoTask, right: MemoTask) => {
    if (left.day !== right.day) {
        if (left.day === null) return 1
        return right.day === null || left.day < right.day ? -1 : 1
    }
    return comparePositions(left.source.id, right.source.id) || comparePositions(left.page.position, right.page.position)
}

const isOfUser = (pages: MemoPageMap, { databaseId }: MemoSource) => {
    const database = pages.get(databaseId)
    return database === undefined || isOwn(database)
}

export const hasTasks = (pages: MemoPageMap, sources: MemoSourceMap) =>
    [...sources.values()].some((source) => source.trashedAt === null && isOfUser(pages, source) && findTaskProperties(source) !== null)

/** What the user still has to do in all databases of their own, the most urgent first. The hub answers the same to other apps. */
export const listTasks = (pages: MemoPageMap, sources: MemoSourceMap, userId: string | null): readonly MemoTask[] => {
    const known = new Map(
        [...sources.values()].flatMap((source) => {
            const found = source.trashedAt === null && isOfUser(pages, source) ? findTaskProperties(source) : null
            return found === null ? [] : [[source.id, { source, ...found }] as const]
        }),
    )
    if (known.size === 0) return []
    return [...pages.values()]
        .flatMap((page) => {
            const found = page.sourceId === null || !isListed(page) ? undefined : known.get(page.sourceId)
            if (found === undefined || isDoneTask(page, found.status) || !isOf(page, found.person, userId)) return []
            const date = found.date === null ? null : readRowValue(page, found.date)
            return [{ page, source: found.source, status: found.status, day: date !== null && 'date' in date ? toDay(date.date.from) : null }]
        })
        .toSorted(compareTasks)
}

const findPeriod = (day: string | null, today: string): TaskPeriod => {
    if (day === null) return 'undated'
    if (day <= today) return day === today ? 'today' : 'overdue'
    return day <= addDaysToDateOnly(today, SOON_DAYS) ? 'soon' : 'later'
}

export const groupTasks = (tasks: readonly MemoTask[], today: string) => {
    const groups = Map.groupBy(tasks, ({ day }) => findPeriod(day, today))
    return TASK_PERIODS.flatMap((period) => {
        const found = groups.get(period)
        return found === undefined ? [] : [{ period, tasks: found }]
    })
}
