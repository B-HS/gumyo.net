import { describe, expect, test } from 'bun:test'
import type { RollupFunction } from '@entities/memo/database/database.schema'
import { insertIntoFormula, nameProperties } from '@entities/memo/database/formula-text'
import { createMadeReader, listHubProperties } from '@entities/memo/database/made-values'
import { createRowTest } from '@entities/memo/database/row-filter'
import { sortRows } from '@entities/memo/database/row-sort'
import { isWritten, readText } from '@entities/memo/database/row-value'
import type { MemoValues } from '@entities/memo/database/value.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { applyOperations } from '@entities/memo/sync/apply-operations'
import type { MemoOperation } from '@entities/memo/sync/operation.type'
import { createMemoPage } from '@tests/support/create-memo-page'
import { createMemoOption, createMemoProperty, createMemoSource } from '@tests/support/create-memo-source'

const rollup = (propertyId: string, name: RollupFunction) => ({ rollup: { relationId: 'tasks', propertyId, function: name } })

const PROJECTS = createMemoSource({
    id: 'projects',
    databaseId: 'a',
    properties: [
        createMemoProperty('title', { id: 'project-title', name: '이름' }),
        createMemoProperty('relation', { id: 'tasks', name: '할 일', config: { relation: { sourceId: 'todo' } } }),
        createMemoProperty('rollup', { id: 'sum', config: rollup('cost', 'sum') }),
        createMemoProperty('rollup', { id: 'done', config: rollup('shipped', 'percent_checked') }),
        createMemoProperty('rollup', { id: 'last', config: rollup('due', 'latest') }),
        createMemoProperty('rollup', { id: 'kinds', config: rollup('kind', 'show_unique') }),
        createMemoProperty('rollup', { id: 'names', config: rollup('task-title', 'show_original') }),
        createMemoProperty('rollup', { id: 'people', config: rollup('owner', 'show_unique') }),
        createMemoProperty('rollup', { id: 'back', config: rollup('project', 'show_original') }),
        createMemoProperty('rollup', { id: 'taxed', config: rollup('tax', 'sum') }),
        createMemoProperty('formula', { id: 'score', config: { formula: { expression: 'prop("sum") * 2' } } }),
    ],
})
const TODO = createMemoSource({
    id: 'todo',
    databaseId: 'b',
    properties: [
        createMemoProperty('title', { id: 'task-title', name: '이름' }),
        createMemoProperty('number', { id: 'cost', config: { number: { unit: 'won', shape: 'number' } } }),
        createMemoProperty('checkbox', { id: 'shipped' }),
        createMemoProperty('date', { id: 'due' }),
        createMemoProperty('person', { id: 'owner' }),
        createMemoProperty('select', {
            id: 'kind',
            options: [createMemoOption({ id: 'k1', name: '화면' }), createMemoOption({ id: 'k2', name: '서버' })],
        }),
        createMemoProperty('relation', { id: 'project', mirrorOf: 'tasks', config: { relation: { sourceId: 'projects' } } }),
        createMemoProperty('formula', { id: 'tax', config: { formula: { expression: 'prop("cost") * 0.1' } } }),
    ],
})
const SOURCES = new Map([PROJECTS, TODO].map((source) => [source.id, source]))

const createTask = (id: string, cost: number, values = {}, page: Partial<MemoPage> = {}) =>
    createMemoPage({ id, title: id, sourceId: 'todo', values: { cost: { number: cost }, project: { relation: ['web'] }, ...values }, ...page })

const PAGES = new Map(
    [
        createMemoPage({ id: 'web', title: '웹', sourceId: 'projects', values: { tasks: { relation: ['one', 'two', 'gone'] } } }),
        createMemoPage({ id: 'app', title: '앱', sourceId: 'projects' }),
        createTask('one', 1000, { shipped: { checkbox: true }, kind: { select: 'k1' }, owner: { person: ['me'] } }),
        createTask('two', 500, {
            due: { date: { from: '2027-01-03', to: null, timeZone: null } },
            kind: { select: 'k1' },
            owner: { person: ['me'] },
        }),
        createTask('gone', 9000, {}, { trashedAt: '2026-12-29T00:00:00.000Z' }),
        createTask('free', 70, { project: { relation: [] } }),
    ].map((page) => [page.id, page]),
)
const HUB_VALUES = new Map<string, MemoValues>([
    ['web', { score: { formula: { number: 3000 } }, taxed: { rollup: { number: 150 } } }],
    ['app', { score: { formula: { number: 0 } } }],
])

const getPage = (pages: ReadonlyMap<string, MemoPage>, id: string) => pages.get(id) ?? createMemoPage({ id })

describe('rollups and formulas', () => {
    const reader = createMadeReader(PAGES, SOURCES, HUB_VALUES)
    const web = reader.fillRow(PROJECTS, getPage(PAGES, 'web'))
    const seen = reader.seeSource(PROJECTS)
    const getProperty = (id: string) => seen.properties.find((property) => property.id === id) ?? createMemoProperty('text', { id })

    test('a rollup gathers what the related rows have, without those in the trash', () => {
        expect(web.values).toMatchObject({
            tasks: { relation: ['one', 'two'] },
            sum: { number: 1500 },
            done: { number: 0.5 },
            last: { date: { from: '2027-01-03' } },
            names: { rollup: { list: [{ text: 'one' }, { text: 'two' }] } },
            kinds: { rollup: { list: [{ text: '화면' }] } },
            people: { person: ['me'] },
            back: { relation: ['web', 'web'] },
        })
    })

    test('it is seen as a property of the type that it comes to, which nobody writes', () => {
        expect(['sum', 'done', 'last', 'kinds', 'people', 'back', 'score'].map((id) => getProperty(id).type)).toEqual([
            'number',
            'number',
            'date',
            'text',
            'person',
            'relation',
            'number',
        ])
        expect(getProperty('sum')).toMatchObject({ madeBy: 'rollup', config: { number: { unit: 'won' } } })
        expect(getProperty('done').config.number?.unit).toBe('percent')
        expect(isWritten(getProperty('sum'))).toBe(false)
    })

    test('formulas and what reads them come from the hub', () => {
        expect(listHubProperties(SOURCES, PROJECTS).map(({ id }) => id)).toEqual(['taxed', 'score'])
        expect(web.values).toMatchObject({ score: { number: 3000 }, taxed: { number: 150 } })
        expect(createMadeReader(PAGES, SOURCES).fillRow(PROJECTS, getPage(PAGES, 'web')).values.score).toBeUndefined()
    })

    test('conditions and sorts work with them as with others', () => {
        const rows = ['app', 'web'].map((id) => reader.fillRow(PROJECTS, getPage(PAGES, id)))
        const context = { properties: seen.properties, calendar: { today: '2026-12-30', weekStartsOn: 'monday' as const }, me: 'me' }
        const isLarge = createRowTest({ match: 'all', conditions: [{ propertyId: 'sum', operator: '>', value: 1000 }] }, context)
        const hasScreen = createRowTest({ match: 'all', conditions: [{ propertyId: 'kinds', operator: 'contains', value: '화면' }] }, context)

        expect(rows.filter((row) => isLarge?.(row)).map(({ id }) => id)).toEqual(['web'])
        expect(rows.filter((row) => hasScreen?.(row)).map(({ id }) => id)).toEqual(['web'])
        expect(sortRows(rows, [{ propertyId: 'score', direction: 'desc' }], seen.properties).map(({ id }) => id)).toEqual(['web', 'app'])
        expect(readText(web.values.names ?? null)).toBe('one, two')
    })
})

describe('changing a relation', () => {
    const change = (operation: MemoOperation, sources = SOURCES) =>
        applyOperations(PAGES, [{ id: 'change', order: 0, changedAt: '2026-12-29T00:00:00.000Z', operation }], sources)
    const readRelation = (pages: ReadonlyMap<string, MemoPage>, id: string, propertyId: string) => getPage(pages, id).values[propertyId]

    test('both sides show it', () => {
        const pages = change({ type: 'relation.change', pageId: 'web', values: { tasks: { add: ['free'], remove: ['one'] } } })

        expect(readRelation(pages, 'web', 'tasks')).toEqual({ relation: ['two', 'gone', 'free'] })
        expect(readRelation(pages, 'free', 'project')).toEqual({ relation: ['web'] })
        expect(readRelation(pages, 'one', 'project')).toBeUndefined()
    })

    test('it works from the other side as well', () => {
        const pages = change({ type: 'relation.change', pageId: 'one', values: { project: { add: ['app'], remove: [] } } })

        expect(readRelation(pages, 'app', 'tasks')).toEqual({ relation: ['one'] })
        expect(readRelation(pages, 'one', 'project')).toEqual({ relation: ['web', 'app'] })
    })

    test('a side with room for one row lets go of the former one', () => {
        const properties = TODO.properties.map((property) =>
            property.id === 'project' ? { ...property, config: { ...property.config, isSingle: true } } : property,
        )
        const sources = new Map([...SOURCES, ['todo', { ...TODO, properties }]])
        const pages = change({ type: 'relation.change', pageId: 'app', values: { tasks: { add: ['one'], remove: [] } } }, sources)

        expect(readRelation(pages, 'one', 'project')).toEqual({ relation: ['app'] })
        expect(readRelation(pages, 'web', 'tasks')).toEqual({ relation: ['two', 'gone'] })
    })
})

describe('writing a formula', () => {
    test('properties are read by their names', () => {
        const named = new Map([['todo', { ...TODO, properties: [createMemoProperty('number', { id: 'cost', name: '비용 "원"' })] }]])
        expect(nameProperties('prop("cost") * 2 + prop("nobody")', named)).toBe('prop("비용 \\"원\\"") * 2 + prop("nobody")')
    })

    test('something inserted takes the place of the word that was begun, and the caret goes between the brackets', () => {
        expect(insertIntoFormula('1 + rou', 7, 'round()', true)).toEqual({ expression: '1 + round()', caret: 10 })
        expect(insertIntoFormula('round()', 6, 'prop("비용")', false)).toEqual({ expression: 'round(prop("비용"))', caret: 16 })
    })
})
