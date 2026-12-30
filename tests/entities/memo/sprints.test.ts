import { describe, expect, test } from 'bun:test'
import {
    countWeeks,
    createScopeFilter,
    createSprintPeriod,
    findSprintParts,
    listOpenTasks,
    listSprintRelations,
    listSprintTasks,
    planSprint,
    readSprintRun,
} from '@entities/memo/database/sprints'
import { createMemoPage } from '@tests/support/create-memo-page'
import { createMemoOption, createMemoProperty, createMemoSource } from '@tests/support/create-memo-source'

const OPTIONS = [
    createMemoOption({ id: 'todo', name: 'todo', group: 'todo' }),
    createMemoOption({ id: 'doing', name: 'doing', group: 'in_progress' }),
    createMemoOption({ id: 'done', name: 'done', group: 'complete' }),
]
const SPRINTS = createMemoSource({
    id: 'sprints',
    databaseId: 'work',
    properties: [
        createMemoProperty('title', { id: 'name' }),
        createMemoProperty('date', { id: 'period', name: '기간' }),
        createMemoProperty('status', { id: 'state', name: '상태', options: OPTIONS }),
    ],
})
const TASKS = createMemoSource({
    id: 'tasks',
    databaseId: 'work',
    settings: { layout: {}, sprints: { relationId: 'sprint', dateId: 'period', statusId: 'state' } },
    properties: [
        createMemoProperty('title', { id: 'title' }),
        createMemoProperty('status', { id: 'progress', options: OPTIONS }),
        createMemoProperty('relation', { id: 'sprint', config: { isSingle: true, relation: { sourceId: 'sprints' } } }),
        createMemoProperty('relation', { id: 'several', name: '여러 개', config: { relation: { sourceId: 'sprints' } } }),
        createMemoProperty('relation', { id: 'own', name: '하위', config: { isSingle: true, relation: { sourceId: 'tasks' } } }),
    ],
})
const SOURCES = new Map([SPRINTS, TASKS].map((source) => [source.id, source]))

const createSprint = (id: string, title: string, from: string | null, to: string | null, state: string | null) =>
    createMemoPage({
        id,
        title,
        parentId: 'work',
        sourceId: 'sprints',
        values: {
            ...(from === null ? {} : { period: { date: { from, to, timeZone: null } } }),
            ...(state === null ? {} : { state: { status: state } }),
        },
    })
const PAGES = [
    createSprint('third', '스프린트 3', '2027-01-04', '2027-01-17', null),
    createSprint('first', '스프린트 1', '2026-12-07', '2026-12-20', 'done'),
    createSprint('undated', '언젠가', null, null, 'todo'),
    createSprint('second', '스프린트 2', '2026-12-21', '2027-01-03', 'doing'),
]
const readRun = (pages = PAGES) => {
    const parts = findSprintParts(TASKS, SOURCES)
    if (parts === null) throw new Error('no sprints')
    return { parts, run: readSprintRun(new Map(pages.map((page) => [page.id, page])), parts) }
}

describe('스프린트', () => {
    test('하나만 가리키는 관계로 날짜와 상태가 있는 다른 표만 고를 수 있다', () => {
        expect(listSprintRelations(TASKS, SOURCES).map(({ id }) => id)).toEqual(['sprint'])
        expect(findSprintParts(SPRINTS, SOURCES)).toBeNull()
        expect(
            findSprintParts({ ...TASKS, settings: { layout: {}, sprints: { relationId: 'sprint', dateId: 'state', statusId: 'state' } } }, SOURCES),
        ).toBeNull()
    })

    test('상태와 날짜로 현재, 다음, 지난 것을 가린다', () => {
        const { run } = readRun()
        expect(run.all.map(({ page }) => page.id)).toEqual(['first', 'second', 'third', 'undated'])
        expect([run.current?.page.id, run.next?.page.id, run.last?.page.id]).toEqual(['second', 'third', 'first'])
    })

    test('새 것은 마지막 것이 끝난 다음 날부터 같은 길이로 이어진다', () => {
        const { run } = readRun()
        expect(planSprint(run, '2026-12-30', '스프린트')).toEqual({ title: '스프린트 4', from: '2027-01-18', weeks: 2 })
        expect(planSprint(run, '2027-03-01', '스프린트').from).toBe('2027-03-01')
        expect(planSprint(readRun([]).run, '2026-12-30', '스프린트')).toEqual({ title: '스프린트 1', from: '2026-12-30', weeks: 2 })
    })

    test('길이는 1주에서 8주이고 마지막 날을 센다', () => {
        expect(createSprintPeriod('2026-12-21', 2)).toEqual({ from: '2026-12-21', to: '2027-01-03', timeZone: null })
        expect(countWeeks({ from: '2026-12-21', to: '2027-01-03' })).toBe(2)
        expect(countWeeks({ from: '2026-01-01', to: '2026-12-31' })).toBe(8)
        expect(countWeeks({ from: '2026-01-01', to: '2026-01-02' })).toBe(1)
    })

    test('한 스프린트의 일과 남은 일을 가리고, 보일 것을 조건으로 만든다', () => {
        const { parts, run } = readRun()
        const createTask = (id: string, state: string, sprint: string) =>
            createMemoPage({ id, sourceId: 'tasks', values: { progress: { status: state }, sprint: { relation: [sprint] } } })
        const tasks = [createTask('a', 'done', 'second'), createTask('b', 'doing', 'second'), createTask('c', 'todo', 'third')]
        const own = listSprintTasks(tasks, parts.relation, 'second')
        expect(own.map(({ id }) => id)).toEqual(['a', 'b'])
        expect(listOpenTasks(own, TASKS).map(({ id }) => id)).toEqual(['b'])
        expect(createScopeFilter('all', run, parts.relation)).toBeNull()
        expect(createScopeFilter('current', run, parts.relation)?.conditions).toEqual([
            { propertyId: 'sprint', operator: 'any_of', value: ['second'] },
        ])
        expect(createScopeFilter('backlog', run, parts.relation)?.conditions).toEqual([{ propertyId: 'sprint', operator: 'empty' }])
    })
})
