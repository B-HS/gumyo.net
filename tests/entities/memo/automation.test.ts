import { describe, expect, test } from 'bun:test'
import {
    cleanValues,
    createAction,
    createGiven,
    isActionReady,
    listActionTypes,
    listGivenProperties,
    listGivenWays,
    readGivenWay,
} from '@entities/memo/automation/automation-draft'
import { automationsSchema } from '@entities/memo/automation/automation.schema'
import { createButtonHref, readButtonId } from '@entities/memo/automation/button-link'
import { identifyProperties, nameProperties } from '@entities/memo/database/formula-text'
import { createMemoOption, createMemoProperty, createMemoSource } from '@tests/support/create-memo-source'
import { createMemoAutomation } from '@tests/support/fake-memo-automations'

const TODAY = '2026-12-30'
const OF_ROW = { trigger: 'button', isOfRows: true } as const
const IN_TEXT = { trigger: 'button', isOfRows: false } as const
const AT_TIMES = { trigger: 'time', isOfRows: true } as const

describe('what an automation can do', () => {
    test('changes a row only where there is one, and asks only for a button', () => {
        expect(listActionTypes(OF_ROW)).toEqual(['set_values', 'archive', 'add_row', 'edit_rows', 'add_page', 'notify', 'webhook', 'confirm', 'open'])
        expect(listActionTypes(IN_TEXT)).toEqual(['add_row', 'edit_rows', 'add_page', 'notify', 'webhook', 'confirm', 'open', 'insert'])
        expect(listActionTypes(AT_TIMES)).toEqual(['add_row', 'edit_rows', 'add_page', 'notify', 'webhook'])
        expect(listActionTypes({ trigger: 'rows', isOfRows: true })).not.toContain('open')
    })

    test('is ready once the hub has all that it needs', () => {
        expect(isActionReady(createAction('archive', 'rows'))).toBe(true)
        expect(isActionReady(createAction('add_row', 'rows'))).toBe(true)
        expect(isActionReady(createAction('add_row', null))).toBe(false)
        expect(isActionReady(createAction('edit_rows', 'rows'))).toBe(false)
        expect(isActionReady({ type: 'edit_rows', sourceId: 'rows', filter: { match: 'all', conditions: [] }, values: { done: null } })).toBe(true)
        expect(isActionReady({ type: 'notify', to: [], text: '끝' })).toBe(false)
        expect(isActionReady({ type: 'set_values', values: {} })).toBe(false)
        expect(isActionReady({ type: 'set_values', title: '끝', values: {} })).toBe(true)
    })
})

describe('what a property gets', () => {
    test('offers the ways that fit its type', () => {
        const date = createMemoProperty('date', { id: 'due' })
        expect(listGivenWays(date, OF_ROW)).toEqual(['fixed', 'today', 'now', 'formula', 'empty'])
        expect(listGivenWays(date, AT_TIMES)).toEqual(['fixed', 'today', 'now', 'empty'])
        const person = createMemoProperty('person', { id: 'who' })
        expect(listGivenWays(person, IN_TEXT)).toEqual(['fixed', 'actor', 'empty'])
        expect(listGivenWays(person, AT_TIMES)).toEqual(['fixed', 'empty'])
        expect(listGivenWays(createMemoProperty('relation', { id: 'of' }), OF_ROW)).toContain('row')
        expect(listGivenWays(createMemoProperty('relation', { id: 'of' }), IN_TEXT)).not.toContain('row')
    })

    test('reads back the way that was chosen', () => {
        const status = createMemoProperty('status', { id: 'state', options: [createMemoOption({ id: 'todo', name: '할 일' })] })
        expect(createGiven('fixed', status, TODAY)).toEqual({ status: 'todo' })
        for (const way of ['fixed', 'today', 'now', 'actor', 'row', 'formula', 'empty'] as const)
            expect(readGivenWay(createGiven(way, status, TODAY))).toBe(way)
    })

    test('leaves out what nobody writes into, and sends nothing for an empty text', () => {
        const types = ['title', 'text', 'files', 'formula', 'button', 'date'] as const
        expect(listGivenProperties(types.map((type) => createMemoProperty(type, { id: type }))).map(({ id }) => id)).toEqual(['text', 'date'])
        expect(cleanValues({ note: { text: '' }, tags: { multi_select: [] }, count: { number: 0 }, due: { take: 'today' } })).toEqual({
            note: null,
            tags: null,
            count: { number: 0 },
            due: { take: 'today' },
        })
    })
})

test('leaves out an automation that the app cannot read', () => {
    const known = createMemoAutomation({ id: 'a', pageId: 'tasks' })
    expect(automationsSchema.parse([known, { ...known, id: 'b', actions: [{ type: 'play_music' }] }]).map(({ id }) => id)).toEqual(['a'])
})

test('keeps the ids of the properties in a formula, and shows their names', () => {
    const source = createMemoSource({
        id: 'rows',
        databaseId: 'tasks',
        properties: [createMemoProperty('number', { id: 'p1', name: '값 "원"' }), createMemoProperty('date', { id: 'p2', name: 'Due' })],
    })
    const written = 'prop("값 \\"원\\"") + dateBetween(prop("due"), now(), "days") + prop("없음")'
    const kept = identifyProperties(written, source)
    expect(kept).toBe('prop("p1") + dateBetween(prop("p2"), now(), "days") + prop("없음")')
    expect(nameProperties(kept, new Map([[source.id, source]]))).toBe(written.replace('due', 'Due'))
})

test('finds the button of a link', () => {
    expect(readButtonId(createButtonHref('a-1'))).toBe('a-1')
    expect(readButtonId('/app/p/a-1')).toBeNull()
})
