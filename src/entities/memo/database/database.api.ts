import { z } from 'zod'
import {
    type MemoOption,
    type MemoProperty,
    memoSourceSchema,
    type MemoSource,
    type MemoView,
    memoViewSchema,
    type PropertyType,
} from '@entities/memo/database/database.schema'
import { memoMadeSchema, type MemoValueChanges, memoValuesSchema } from '@entities/memo/database/value.schema'
import { type MemoPage, memoPageSchema } from '@entities/memo/page/page.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch, sendBrowserRequest } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'
import { parseApiResponse } from '@shared/api/parse-api-response'

const sourceSchema = createApiDataSchema(memoSourceSchema)
const viewSchema = createApiDataSchema(memoViewSchema)
const rowsSchema = createApiDataSchema(
    z.object({ items: z.array(z.object({ id: z.string(), values: memoValuesSchema })), nextCursor: z.string().nullable() }),
)
const rowSchema = createApiDataSchema(z.object({ values: memoValuesSchema.default({}) }))
/** The rows that a relation leads to. The values of a row have only the first of them. */
const relatedSchema = createApiDataSchema(
    z.object({ count: z.number(), items: z.array(z.object({ id: z.string(), title: z.string() })), nextCursor: z.string().nullable() }),
)
const formulaCheckSchema = createApiDataSchema(
    z.object({
        /** `position` counts letters as browsers do. */
        error: z.object({ message: z.string(), position: z.number() }).nullable(),
        result: z.object({ type: z.string() }).nullable(),
        value: memoMadeSchema.nullable().catch(null),
    }),
)
const csvReceiptSchema = createApiDataSchema(z.object({ source: memoSourceSchema, rowCount: z.number(), lostCount: z.number() }))
const convertedBlockSchema = createApiDataSchema(z.object({ page: memoPageSchema }))
const conversionSchema = createApiDataSchema(z.object({ valueCount: z.number(), lostCount: z.number() }))

const createUrl = (kind: string, id: string, part = '') => createHubUrl(`/api/memo/${kind}/${encodeURIComponent(id)}${part}`)

/** The most that the hub gives in one answer. */
const ROWS_AT_ONCE = 100

export type NewProperty = Pick<MemoProperty, 'name' | 'type'> & {
    id?: string
    config?: MemoProperty['config']
    options?: readonly NewOption[]
    mirror?: { name: string }
}
/** `mirror` lets the other source of a relation show it too, and `null` takes that away. */
export type PropertyChanges = Partial<Pick<MemoProperty, 'name' | 'config' | 'description'>> & { mirror?: { name: string } | null }
export type NewOption = Pick<MemoOption, 'id' | 'name'> & Partial<Pick<MemoOption, 'color' | 'group' | 'position'>>
export type OptionChanges = Partial<Pick<MemoOption, 'name' | 'color' | 'group' | 'position'>>
export type NewView = Pick<MemoView, 'id' | 'pageId' | 'name' | 'type'> & {
    /** Only a dashboard has none. */
    sourceId?: string
    blockId?: string
    config?: MemoView['config']
}

/** What the values say counts more than the template. */
export type NewTemplateRow = Pick<MemoPage, 'id' | 'parentId' | 'position'> & { sourceId: string; templateId: string; values: MemoValueChanges }

/** How databases are made. The hub answers with the whole source, in which the properties and options stand in their order. */
export const databaseApi = {
    addSource: (databaseId: string, title: string) =>
        clientFetch(createUrl('databases', databaseId, '/sources'), sourceSchema, { method: 'POST', body: { title } }),
    changeSource: (id: string, changes: Partial<Pick<MemoSource, 'title' | 'settings'>>) =>
        clientFetch(createUrl('sources', id), sourceSchema, { method: 'PATCH', body: changes }),
    trashSource: (id: string) => clientFetch(createUrl('sources', id), sourceSchema, { method: 'DELETE' }),
    restoreSource: (id: string) => clientFetch(createUrl('sources', id, '/restore'), sourceSchema, { method: 'POST' }),
    /** The rows go with it. */
    moveSource: (id: string, databaseId: string) =>
        clientFetch(createUrl('sources', id, '/move'), sourceSchema, { method: 'POST', body: { databaseId } }),
    addProperty: (sourceId: string, property: NewProperty) =>
        clientFetch(createUrl('sources', sourceId, '/properties'), sourceSchema, { method: 'POST', body: property }),
    changeProperty: (id: string, changes: PropertyChanges) =>
        clientFetch(createUrl('properties', id), sourceSchema, { method: 'PATCH', body: changes }),
    /** Tells how many values another type would lose. It changes nothing. */
    tryType: (id: string, type: PropertyType) =>
        clientFetch(createUrl('properties', id, '/type'), conversionSchema, { method: 'POST', body: { type } }),
    changeType: (id: string, type: PropertyType) =>
        clientFetch(createUrl('properties', id, '/type'), sourceSchema, { method: 'PUT', body: { type } }),
    duplicateProperty: (id: string) => clientFetch(createUrl('properties', id, '/duplicate'), sourceSchema, { method: 'POST', body: {} }),
    removeProperty: (id: string) => clientFetch(createUrl('properties', id), sourceSchema, { method: 'DELETE' }),
    restoreProperty: (id: string) => clientFetch(createUrl('properties', id, '/restore'), sourceSchema, { method: 'POST' }),
    addOption: (propertyId: string, option: NewOption) =>
        clientFetch(createUrl('properties', propertyId, '/options'), sourceSchema, { method: 'POST', body: option }),
    /** The name of another option puts the two together. */
    changeOption: (id: string, changes: OptionChanges) => clientFetch(createUrl('options', id), sourceSchema, { method: 'PATCH', body: changes }),
    removeOption: (id: string) => clientFetch(createUrl('options', id), sourceSchema, { method: 'DELETE' }),
    addView: (view: NewView) => clientFetch(createHubUrl('/api/memo/views'), viewSchema, { method: 'POST', body: view }),
    duplicateView: (id: string) => clientFetch(createUrl('views', id, '/duplicate'), viewSchema, { method: 'POST', body: {} }),
    removeView: (id: string) => clientFetch(createUrl('views', id), z.unknown(), { method: 'DELETE' }),
    /** Rows with what the hub has worked out for them. */
    queryRows: (sourceId: string, propertyIds: readonly string[], cursor: string | null, signal: AbortSignal) =>
        clientFetch(createUrl('sources', sourceId, '/query'), rowsSchema, {
            method: 'POST',
            body: { properties: propertyIds, limit: ROWS_AT_ONCE, ...(cursor === null ? {} : { cursor }) },
            signal,
        }),
    /** The row gets everything that the template has, with what is below it. */
    addRowOf: (row: NewTemplateRow) =>
        clientFetch(createHubUrl('/api/memo/pages'), createApiDataSchema(memoPageSchema), {
            method: 'POST',
            body: { ...row, kind: 'page', title: '' },
        }),
    readCsv: async (sourceId: string, viewId: string) => {
        const response = await sendBrowserRequest(createHubUrl(`/api/memo/sources/${encodeURIComponent(sourceId)}/csv`, { viewId }))
        if (!response.ok) return parseApiResponse(response, z.never())
        return response.blob()
    },
    /** Adds the lines as rows. The same `id` adds them once however often it is sent. */
    addCsv: (sourceId: string, piece: { id: string; csv: string }) =>
        clientFetch(createUrl('sources', sourceId, '/csv'), csvReceiptSchema, { method: 'POST', body: piece }),
    readRow: async (pageId: string, signal: AbortSignal) => (await clientFetch(createUrl('pages', pageId), rowSchema, { signal })).values,
    readRelated: (pageId: string, propertyId: string, cursor: string, signal: AbortSignal) =>
        clientFetch(
            createHubUrl(`/api/memo/pages/${encodeURIComponent(pageId)}/values/${encodeURIComponent(propertyId)}`, cursor === '' ? {} : { cursor }),
            relatedSchema,
            { signal },
        ),
    checkFormula: (formula: { sourceId: string; expression: string; pageId: string | null }, signal: AbortSignal) =>
        clientFetch(createHubUrl('/api/memo/formulas/check'), formulaCheckSchema, { method: 'POST', body: formula, signal }),
    /** Makes a database of a table or a list in a text, and leaves a block there that shows it. */
    convertBlock: (pageId: string, blockId: string, database: { id: string; title: string }) =>
        clientFetch(createUrl('pages', pageId, `/blocks/${encodeURIComponent(blockId)}/convert`), convertedBlockSchema, {
            method: 'POST',
            body: { kind: 'database', ...database },
        }),
    /** Makes a database of a folder, and rows of the memos in it. Nothing takes this back. */
    convertFolder: (folderId: string) =>
        clientFetch(createUrl('pages', folderId, '/convert'), createApiDataSchema(memoPageSchema), { method: 'POST', body: { kind: 'database' } }),
}
