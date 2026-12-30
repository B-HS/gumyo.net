import { describe, expect, test } from 'bun:test'
import { memoSourceSchema } from '@entities/memo/database/database.schema'
import { cleanDefault } from '@entities/memo/database/default-value'
import { arrangeProperties, listRows, listSources, listViews } from '@entities/memo/database/database-parts'
import { addOptionDraft, createOptionDrafts, hasEarlierNamesake, listOptionSteps, moveOptionDraft } from '@entities/memo/database/option-draft'
import { parseDay, parseNumber, parseValue } from '@entities/memo/database/parse-value'
import { createDefaultValues, createOptionValue, findOptions, readRowValue } from '@entities/memo/database/row-value'
import { memoValuesSchema } from '@entities/memo/database/value.schema'
import { createMemoPage, createMemoPageMap } from '@tests/support/create-memo-page'
import { createMemoOption, createMemoProperty, createMemoSource, createMemoView } from '@tests/support/create-memo-source'

const OPTIONS = [
    createMemoOption({ id: 'todo', name: '시작 전', group: 'todo', position: 'a0' }),
    createMemoOption({ id: 'doing', name: '진행 중', group: 'in_progress', position: 'a1' }),
    createMemoOption({ id: 'done', name: '완료', group: 'complete', position: 'a2' }),
]
const TITLE = createMemoProperty('title', { id: 'title' })
const STATUS = createMemoProperty('status', { id: 'status', options: OPTIONS })
const COST = createMemoProperty('number', { id: 'cost' })
const GONE = createMemoProperty('text', { id: 'gone', deletedAt: '2026-12-29T00:00:00.000Z' })
const SOURCE = createMemoSource({ id: 'tasks', databaseId: 'db', properties: [COST, TITLE, STATUS, GONE] })
const VIEW = createMemoView({ id: 'view', pageId: 'db', sourceId: 'tasks' })

describe('what the hub sends', () => {
    test('a property of an unknown type is left out, and unknown settings stay', () => {
        const source = memoSourceSchema.parse({ ...SOURCE, properties: [TITLE, { ...COST, type: 'hologram' }, { ...COST, config: { future: 1 } }] })

        expect(source.properties.map(({ id }) => id)).toEqual(['title', 'cost'])
        expect(source.properties[1]?.config).toEqual({ future: 1 })
    })

    test('a value that nobody can read is empty', () => {
        expect(memoValuesSchema.parse({ cost: { number: 3 }, other: { hologram: true } })).toEqual({ cost: { number: 3 } })
    })
})

describe('the parts of a database', () => {
    test('a view that says nothing shows every property, the title first', () => {
        const columns = arrangeProperties(SOURCE, VIEW)

        expect(columns.map(({ property }) => property.id)).toEqual(['title', 'cost', 'status'])
        expect(columns.every(({ shown }) => shown.isVisible)).toBe(true)
    })

    test('properties that a view does not know come last and are hidden, but never the title', () => {
        const view = { ...VIEW, config: { properties: [{ propertyId: 'status', isVisible: true, width: 200 }] } }

        expect(arrangeProperties(SOURCE, view).map(({ property, shown }) => [property.id, shown.isVisible])).toEqual([
            ['title', true],
            ['status', true],
            ['cost', false],
        ])
    })

    test('what is in the trash is not shown', () => {
        const trashed = createMemoSource({ id: 'old', databaseId: 'db', trashedAt: '2026-12-29T00:00:00.000Z' })
        const sources = new Map([SOURCE, trashed].map((source) => [source.id, source]))
        const views = new Map([VIEW, createMemoView({ id: 'lost', pageId: 'db', sourceId: 'old' })].map((view) => [view.id, view]))
        const pages = createMemoPageMap(
            createMemoPage({ id: 'second', sourceId: 'tasks', position: 'a1' }),
            createMemoPage({ id: 'first', sourceId: 'tasks', position: 'a0' }),
            createMemoPage({ id: 'template', sourceId: 'tasks', isTemplate: true }),
            createMemoPage({ id: 'thrown', sourceId: 'tasks', trashedAt: '2026-12-29T00:00:00.000Z' }),
        )

        expect(listSources(sources, 'db').map(({ id }) => id)).toEqual(['tasks'])
        expect(listViews(views, sources, 'db').map(({ id }) => id)).toEqual(['view'])
        expect(listRows(pages, 'tasks').map(({ id }) => id)).toEqual(['first', 'second'])
    })
})

describe('the values of a row', () => {
    const row = createMemoPage({ id: 'row', title: '배포', itemNumber: 12, values: { status: { status: 'doing' } } })

    test('the page itself knows its title and its number', () => {
        expect(readRowValue(row, TITLE)).toEqual({ text: '배포' })
        expect(readRowValue(row, createMemoProperty('unique_id', { id: 'number' }))).toEqual({ number: 12 })
        expect(findOptions(STATUS, readRowValue(row, STATUS)).map(({ name }) => name)).toEqual(['진행 중'])
    })

    test('a new row begins with the first status and with the defaults', () => {
        const checked = createMemoProperty('checkbox', { id: 'checked', config: { default: { checkbox: true } } })

        expect(createDefaultValues({ ...SOURCE, properties: [...SOURCE.properties, checked] })).toEqual({
            status: { status: 'todo' },
            checked: { checkbox: true },
        })
    })

    test('choosing nothing empties a property', () => {
        expect(createOptionValue('multi_select', ['todo', 'done'])).toEqual({ multi_select: ['todo', 'done'] })
        expect(createOptionValue('select', ['todo', 'done'])).toEqual({ select: 'done' })
        expect(createOptionValue('status', [])).toBeNull()
    })
})

describe('pasted text', () => {
    test.each([
        ['₩12,000', 12_000],
        ['45%', 0.45],
        ['-3.5', -3.5],
        ['세 개', null],
    ])('the number %s', (text, number) => {
        expect(parseNumber(text)).toBe(number)
    })

    test.each([
        ['2027-02-03', '2027-02-03'],
        ['2027.2.3', '2027-02-03'],
        ['2027년 2월 3일', '2027-02-03'],
        ['2027-02-31', null],
    ])('the day %s', (text, day) => {
        expect(parseDay(text)).toBe(day)
    })

    test('names find their options, and text that says nothing leaves the cell alone', () => {
        expect(parseValue(STATUS, ' 완료 ')).toEqual({ status: 'done' })
        expect(parseValue(STATUS, '언젠가')).toBeUndefined()
        expect(parseValue(STATUS, '')).toBeNull()
        expect(parseValue(COST, 'abc')).toBeUndefined()
        expect(parseValue(createMemoProperty('multi_select', { id: 'many', options: OPTIONS }), '완료, 시작 전')).toEqual({
            multi_select: ['done', 'todo'],
        })
    })
})

describe('options while they are written', () => {
    test('a moved option gets a place between its neighbors, and the others keep theirs', () => {
        const moved = moveOptionDraft(createOptionDrafts(OPTIONS), 2, 1)

        expect(moved.map(({ id }) => id)).toEqual(['todo', 'done', 'doing'])
        expect(listOptionSteps(OPTIONS, moved)).toEqual([{ type: 'change', id: 'done', changes: { position: 'a0V' } }])
    })

    test('removes, changes and adds in this order, and leaves out what has no name', () => {
        const [first, second] = createOptionDrafts(OPTIONS)
        if (first === undefined || second === undefined) throw new Error('no options')
        const drafts = addOptionDraft(addOptionDraft([first, { ...second, name: '하는 중', color: 'blue' }], 'todo'), 'todo')
        const named = drafts.map((draft, index) => (index === 2 ? { ...draft, name: '막힘' } : draft))

        expect(listOptionSteps(OPTIONS, named)).toMatchObject([
            { type: 'remove', id: 'done' },
            { type: 'change', id: 'doing', changes: { name: '하는 중', color: 'blue' } },
            { type: 'add', option: { name: '막힘', color: 'purple', group: 'todo' } },
        ])
        expect(hasEarlierNamesake([first, { ...second, name: '시작 전 ' }], 1)).toBe(true)
    })
})

describe('기본값', () => {
    test('아무 말도 하지 않는 기본값과 없어진 선택지는 버리고, 다른 설정은 그대로 둔다', () => {
        const config = { prefix: 'A', default: { multi_select: ['todo', 'gone'] } }

        expect(cleanDefault(config, 'multi_select', OPTIONS)).toEqual({ prefix: 'A', default: { multi_select: ['todo'] } })
        expect(cleanDefault(config, 'multi_select', [])).toEqual({ prefix: 'A' })
        expect(cleanDefault({ default: { text: ' ' } }, 'text', [])).toEqual({})
        expect(cleanDefault({ default: { checkbox: false } }, 'checkbox', [])).toEqual({})
        expect(cleanDefault({ default: { number: 0 } }, 'number', [])).toEqual({ default: { number: 0 } })
    })
})
