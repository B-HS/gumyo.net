import { describe, expect, test } from 'bun:test'
import * as Y from 'yjs'
import { memoRowFilterSchema, memoSourceSchema } from '@entities/memo/database/database.schema'
import { createRowTest, type RowContext } from '@entities/memo/database/row-filter'
import { memoValuesSchema } from '@entities/memo/database/value.schema'
import { readBodyNodes } from '@entities/memo/transfer/body-node'
import { writeMarkdown } from '@entities/memo/transfer/write-markdown'
import { addDaysToDateOnly } from '@shared/lib/date-only'
import { fromBase64 } from '@shared/memo/lib/base64'
import periods from '@tests/fixtures/memo/periods.json'
import rowFilters from '@tests/fixtures/memo/row-filters.json'
import { createMemoPage } from '@tests/support/create-memo-page'
import { createMemoProperty, createMemoSource } from '@tests/support/create-memo-source'

const WEEK_START = { sunday: 'sunday', monday: 'monday' } as const

const readWeekStart = (day: string) => (day === WEEK_START.monday ? WEEK_START.monday : WEEK_START.sunday)

describe('what the hub and the app answer alike', () => {
    test.each(periods)('the days of %o', ({ today, weekStartsOn, operator, value, from, to }) => {
        const property = createMemoProperty('date', { id: 'day' })
        const context: RowContext = { properties: [property], calendar: { today, weekStartsOn: readWeekStart(weekStartsOn) }, me: 'me' }
        const fits = createRowTest({ match: 'all', conditions: [{ propertyId: 'day', operator, value }] }, context)
        const isIn = (day: string) => fits?.(createMemoPage({ id: day, values: { day: { date: { from: day, to: null, timeZone: null } } } }))

        if (from !== null) expect([isIn(addDaysToDateOnly(from, -1)), isIn(from)]).toEqual([false, true])
        if (to !== null) expect([isIn(addDaysToDateOnly(to, -1)), isIn(to)]).toEqual([true, false])
    })

    test.each(rowFilters.cases)('the rows of %o', ({ filter, rows }) => {
        const { properties } = memoSourceSchema.parse({
            ...createMemoSource({ id: 'source', databaseId: 'database' }),
            properties: rowFilters.properties.map((property) => ({ ...createMemoProperty('text', { id: property.id }), ...property })),
        })
        const context: RowContext = {
            properties,
            calendar: { today: rowFilters.today, weekStartsOn: readWeekStart(rowFilters.weekStartsOn) },
            me: rowFilters.me,
        }
        const fits = createRowTest(memoRowFilterSchema.parse(filter), context)
        const found = rowFilters.rows.filter(({ id, title, values }) => fits?.(createMemoPage({ id, title, values: memoValuesSchema.parse(values) })))

        expect(found.map(({ name }) => name).join('')).toBe(rows)
    })

    test('a text as Markdown', async () => {
        const document = new Y.Doc()
        Y.applyUpdate(document, fromBase64((await Bun.file('tests/fixtures/memo/document.yjs.txt').text()).trim()))
        const getTitle = (pageId: string) => (pageId.startsWith('1') ? '여권 [가족]' : null)

        expect(writeMarkdown(readBodyNodes(document), { getTitle })).toBe(await Bun.file('tests/fixtures/memo/document.md').text())
    })

    test('a map as Markdown', () => {
        const write = (attrs: Record<string, unknown>) => writeMarkdown([{ type: 'map', attrs }], { getTitle: () => null }).trim()
        expect(write({ latitude: 34.6873, longitude: 135.5262, placeId: null, name: '오사카성' })).toBe('[오사카성](geo:34.6873,135.5262)')
        expect(write({ latitude: null, longitude: null, placeId: 'I1', name: '바다' })).toBe('[바다](https://maps.apple.com/place?place-id=I1)')
    })
})
