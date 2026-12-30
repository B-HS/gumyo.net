'use client'

import { useTranslations } from 'next-intl'
import { findFreeName } from '@entities/memo/database/database-parts'
import type { MemoSource } from '@entities/memo/database/database.schema'
import { readRowValue } from '@entities/memo/database/row-value'
import { createSprintPeriod, createStatusValue, listOpenTasks, type Sprint, type SprintParts } from '@entities/memo/database/sprints'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { type CellChange, useRowCommands } from '@features/memo/database/use-row-commands'
import { useStructureCommands } from '@features/memo/database/use-structure-commands'

export type NewSprint = { title: string; from: string; weeks: number; isStarted: boolean }

/** `nextId` is the sprint that open tasks go to, and `null` takes them out of every sprint. Without it they stay where they are. */
export type SprintEnd = { sprint: Sprint; tasks: readonly MemoPage[]; nextId?: string | null; started: MemoPage | null }

/** What the user can do with sprints. A sprint is a row like others, so all of it works without a connection, besides making the first one. */
export const useSprintCommands = () => {
    const t = useTranslations('memo')
    const { createRow, changeCells } = useRowCommands()
    const { addSource, addProperty } = useStructureCommands()

    const createStart = ({ status }: SprintParts, page: MemoPage): readonly CellChange[] => {
        const value = createStatusValue(status, 'in_progress')
        return value === null ? [] : [{ page, property: status, value }]
    }

    return {
        /** Returns the id of the new sprint. */
        addSprint: ({ source, date, status }: SprintParts, { title, from, weeks, isStarted }: NewSprint) =>
            createRow(
                source,
                { [date.id]: { date: createSprintPeriod(from, weeks) }, [status.id]: createStatusValue(status, isStarted ? 'in_progress' : 'todo') },
                title,
            ),
        startSprint: (parts: SprintParts, { page }: Sprint) =>
            changeCells(createStart(parts, page), t('database.sprintStarted', { name: page.title })),
        finishSprint: (parts: SprintParts, tasksSource: MemoSource, { sprint, tasks, nextId, started }: SprintEnd) => {
            const { relation, status } = parts
            const moved = nextId === undefined ? [] : listOpenTasks(tasks, tasksSource)
            const value = nextId == null ? null : { relation: [nextId] }
            changeCells(
                [
                    { page: sprint.page, property: status, value: createStatusValue(status, 'complete') ?? readRowValue(sprint.page, status) },
                    ...moved.map((page) => ({ page, property: relation, value })),
                    ...(started === null ? [] : createStart(parts, started)),
                ],
                t('database.sprintFinished', { name: sprint.page.title, count: moved.length }),
            )
        },
        /** Makes a source for sprints beside the tasks, and lets the tasks lead to them. Resolves to the tasks with what is to be said in their settings, or to `null` when it did not work. */
        makeSprints: async (tasks: MemoSource) => {
            const [dateId, statusId, relationId] = [crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()]
            const source = await addSource(tasks.databaseId, t('database.sprints'))
            if (source === null) return null
            const dated = await addProperty(source.id, { id: dateId, name: t('database.sprintPeriod'), type: 'date' })
            if (dated === null) return null
            const withStatus = await addProperty(source.id, {
                id: statusId,
                name: t('database.sprintStatus'),
                type: 'status',
                options: [
                    { id: crypto.randomUUID(), name: t('database.statusGroup.todo'), color: 'gray', group: 'todo', position: 'a0' },
                    { id: crypto.randomUUID(), name: t('database.statusGroup.in_progress'), color: 'blue', group: 'in_progress', position: 'a1' },
                    { id: crypto.randomUUID(), name: t('database.statusGroup.complete'), color: 'green', group: 'complete', position: 'a2' },
                ],
            })
            if (withStatus === null) return null
            const connected = await addProperty(tasks.id, {
                id: relationId,
                name: findFreeName(tasks, t('database.sprints')),
                type: 'relation',
                config: { relation: { sourceId: source.id }, isSingle: true },
                mirror: { name: t('tasks') },
            })
            return connected === null ? null : { source: connected, sprints: { relationId, dateId, statusId } }
        },
    }
}
