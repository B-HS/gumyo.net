import { describe, expect, test } from 'bun:test'
import { createArrowPath, createBlockerReader, isTooSoon } from '@entities/memo/database/row-dependencies'
import { createRowLines, findParentProperty } from '@entities/memo/database/row-tree'
import { createDoneValue, groupTasks, listTasks } from '@entities/memo/database/task-list'
import { applyOperations } from '@entities/memo/sync/apply-operations'
import { createMemoPage } from '@tests/support/create-memo-page'
import { createMemoOption, createMemoProperty, createMemoSource } from '@tests/support/create-memo-source'

const PARENT = createMemoProperty('relation', { id: 'parent', name: '상위 항목', config: { relation: { sourceId: 'rows' }, isSingle: true } })
const PARTS = createMemoProperty('relation', { id: 'parts', name: '하위 항목', mirrorOf: 'parent', config: { relation: { sourceId: 'rows' } } })
const STATUS = createMemoProperty('status', {
    id: 'status',
    options: [
        createMemoOption({ id: 'todo', name: '시작 전', group: 'todo' }),
        createMemoOption({ id: 'done', name: '완료', group: 'complete', position: 'a1' }),
    ],
})
const DUE = createMemoProperty('date', { id: 'due' })
const PERSON = createMemoProperty('person', { id: 'who' })
const SOURCE = createMemoSource({
    id: 'rows',
    databaseId: 'tasks',
    properties: [PARENT, PARTS, STATUS, DUE, PERSON],
    settings: { layout: {}, parentId: 'parent', tasks: { statusId: 'status', dateId: 'due', personId: 'who' } },
})

const createRow = (id: string, parentId: string | null = null, values = {}) =>
    createMemoPage({
        id,
        title: id,
        parentId: 'tasks',
        sourceId: 'rows',
        values: { ...values, ...(parentId === null ? {} : { parent: { relation: [parentId] } }) },
    })
const show = (rows: readonly ReturnType<typeof createRow>[], folded: readonly string[] = []) =>
    createRowLines(rows, PARENT, new Set(folded)).map(({ page, depth, isOpen }) => [page.id, depth, isOpen])

describe('하위 항목', () => {
    test('위의 행 바로 아래에 놓고, 접은 것의 아래는 뺀다', () => {
        const rows = [createRow('a'), createRow('b'), createRow('a1', 'a'), createRow('a2', 'a1')]
        expect(show(rows)).toEqual([
            ['a', 0, true],
            ['a1', 1, true],
            ['a2', 2, null],
            ['b', 0, null],
        ])
        expect(show(rows, ['a'])).toEqual([
            ['a', 0, false],
            ['b', 0, null],
        ])
    })

    test('위의 행이 보이지 않거나 서로의 아래이면 스스로 선다', () => {
        expect(show([createRow('x', 'gone'), createRow('y', 'z'), createRow('z', 'y')])).toEqual([
            ['x', 0, null],
            ['y', 0, null],
            ['z', 0, null],
        ])
    })

    test('관계를 정하지 않았거나 지웠으면 나무가 없다', () => {
        expect(findParentProperty(SOURCE)?.id).toBe('parent')
        expect(findParentProperty({ ...SOURCE, settings: { layout: {} } })).toBeNull()
        expect(findParentProperty({ ...SOURCE, properties: [{ ...PARENT, deletedAt: '2026-12-29T00:00:00.000Z' }] })).toBeNull()
    })

    test('관계를 가진 새 행은 저쪽에도 바로 보인다', () => {
        const page = { id: 'new', kind: 'page' as const, title: '', parentId: 'tasks', sourceId: 'rows', values: { parent: { relation: ['a'] } } }
        const pages = applyOperations(
            new Map([['a', createRow('a')]]),
            [{ id: 'q', order: 1, changedAt: '2026-12-29T00:00:00.000Z', operation: { type: 'page.create', page } }],
            new Map([['rows', SOURCE]]),
        )
        expect(pages.get('new')?.values).toEqual({ parent: { relation: ['a'] } })
        expect(pages.get('a')?.values).toEqual({ parts: { relation: ['new'] } })
    })
})

describe('의존 관계', () => {
    test('먼저 끝나야 하는 행을 읽고, 너무 이른 것을 안다', () => {
        const source = {
            ...SOURCE,
            settings: { layout: {}, dependencies: { relationId: 'parts', dateId: 'due', shift: 'never' as const, skipsWeekends: false } },
        }
        expect(createBlockerReader(source)?.(createRow('b', null, { parts: { relation: ['a'] } }))).toEqual(['a'])
        expect(createBlockerReader(SOURCE)).toBeNull()
        expect(isTooSoon({ from: '2027-01-03' }, { to: '2027-01-03' })).toBe(true)
        expect(isTooSoon({ from: '2027-01-04' }, { to: '2027-01-03' })).toBe(false)
    })

    test('자리가 있으면 한 번 꺾고, 없으면 줄 사이로 돌아간다', () => {
        const size = { lineHeight: 36, barHeight: 24 }
        expect(createArrowPath({ x: 10, y: -18 }, { x: 60, y: 18 }, size)).toBe('M6 -6V18H60')
        expect(createArrowPath({ x: 100, y: -18 }, { x: 60, y: 18 }, size)).toBe('M96 -6V0H52V18H60')
        expect(createArrowPath({ x: 100, y: 54 }, { x: 60, y: 18 }, size)).toBe('M96 42V36H52V18H60')
    })
})

describe('내 할 일', () => {
    const mine = { who: { person: ['me'] } }
    const on = (day: string) => ({ due: { date: { from: day, to: null, timeZone: null } } })

    test('끝나지 않은 내 것만 급한 순서로 모은다', () => {
        const rows = [
            createRow('late', null, { ...mine, ...on('2026-12-20') }),
            createRow('none', null, mine),
            createRow('today', null, { who: { person: ['user-1'] }, ...on('2026-12-29') }),
            createRow('soon', null, { ...mine, ...on('2027-01-05') }),
            createRow('later', null, { ...mine, ...on('2027-01-06') }),
            createRow('done', null, { ...mine, status: { status: 'done' } }),
            createRow('theirs', null, on('2026-12-29')),
            { ...createRow('template', null, mine), isTemplate: true },
        ]
        const tasks = listTasks(new Map(rows.map((row) => [row.id, row])), new Map([['rows', SOURCE]]), 'user-1')
        expect(groupTasks(tasks, '2026-12-29').map(({ period, tasks: found }) => [period, found.map(({ page }) => page.id)])).toEqual([
            ['overdue', ['late']],
            ['today', ['today']],
            ['soon', ['soon']],
            ['later', ['later']],
            ['undated', ['none']],
        ])
    })

    test('할 일로 정하지 않은 표의 행은 모으지 않는다', () => {
        const row = createRow('late', null, mine)
        expect(listTasks(new Map([['late', row]]), new Map([['rows', { ...SOURCE, settings: { layout: {} } }]]), 'user-1')).toEqual([])
    })

    test('끝낸 값은 완료 묶음의 첫 선택지나 켠 체크박스다', () => {
        expect(createDoneValue(STATUS)).toEqual({ status: 'done' })
        expect(createDoneValue(createMemoProperty('checkbox', { id: 'box' }))).toEqual({ checkbox: true })
        expect(createDoneValue({ ...STATUS, options: [] })).toBeNull()
    })
})
