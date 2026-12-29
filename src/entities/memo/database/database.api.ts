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
import { memoPageSchema } from '@entities/memo/page/page.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

const sourceSchema = createApiDataSchema(memoSourceSchema)
const viewSchema = createApiDataSchema(memoViewSchema)
const conversionSchema = createApiDataSchema(z.object({ valueCount: z.number(), lostCount: z.number() }))

const createUrl = (kind: string, id: string, part = '') => createHubUrl(`/api/memo/${kind}/${encodeURIComponent(id)}${part}`)

export type NewProperty = Pick<MemoProperty, 'name' | 'type'> & { id?: string; config?: MemoProperty['config']; options?: readonly NewOption[] }
export type PropertyChanges = Partial<Pick<MemoProperty, 'name' | 'config' | 'description'>>
export type NewOption = Pick<MemoOption, 'id' | 'name'> & Partial<Pick<MemoOption, 'color' | 'group' | 'position'>>
export type OptionChanges = Partial<Pick<MemoOption, 'name' | 'color' | 'group' | 'position'>>
export type NewView = Pick<MemoView, 'id' | 'pageId' | 'name' | 'type'> & { sourceId: string; config?: MemoView['config'] }

/** How databases are made. The hub answers with the whole source, in which the properties and options stand in their order. */
export const databaseApi = {
    addSource: (databaseId: string, title: string) =>
        clientFetch(createUrl('databases', databaseId, '/sources'), sourceSchema, { method: 'POST', body: { title } }),
    changeSource: (id: string, changes: Partial<Pick<MemoSource, 'title' | 'settings'>>) =>
        clientFetch(createUrl('sources', id), sourceSchema, { method: 'PATCH', body: changes }),
    trashSource: (id: string) => clientFetch(createUrl('sources', id), sourceSchema, { method: 'DELETE' }),
    restoreSource: (id: string) => clientFetch(createUrl('sources', id, '/restore'), sourceSchema, { method: 'POST' }),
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
    /** Makes a database of a folder, and rows of the memos in it. Nothing takes this back. */
    convertFolder: (folderId: string) =>
        clientFetch(createUrl('pages', folderId, '/convert'), createApiDataSchema(memoPageSchema), { method: 'POST', body: { kind: 'database' } }),
}
