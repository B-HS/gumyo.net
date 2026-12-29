import { z } from 'zod'
import { type AutomationChanges, type AutomationDraft, automationSchema, automationsSchema } from '@entities/memo/automation/automation.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

/** Where something goes in a text. */
export type BlockPosition = 'start' | 'end' | { after: string }

const AUTOMATIONS_PATH = '/api/memo/automations'

const oneSchema = createApiDataSchema(automationSchema)
const ranSchema = createApiDataSchema(z.object({ pageIds: z.array(z.string()) }))

const createUrl = (id: string, part = '') => createHubUrl(`${AUTOMATIONS_PATH}/${encodeURIComponent(id)}${part}`)

/** Buttons and automations. The hub carries them out, so all of it needs a connection. */
export const automationApi = {
    list: (pageId: string, signal?: AbortSignal) =>
        clientFetch(createHubUrl(`/api/memo/pages/${encodeURIComponent(pageId)}/automations`), createApiDataSchema(automationsSchema), { signal }),
    /** The same id adds it once however often it is sent. */
    add: (id: string, { pageId, sourceId, viewId, ...draft }: AutomationDraft) =>
        clientFetch(createHubUrl(AUTOMATIONS_PATH), oneSchema, {
            method: 'POST',
            body: {
                id,
                ...draft,
                ...(pageId === null ? {} : { pageId }),
                ...(sourceId === null ? {} : { sourceId }),
                ...(viewId === null ? {} : { viewId }),
            },
        }),
    change: (id: string, changes: AutomationChanges) => clientFetch(createUrl(id), oneSchema, { method: 'PATCH', body: changes }),
    remove: (id: string) => clientFetch(createUrl(id), z.unknown(), { method: 'DELETE' }),
    /** Presses a button, for the row that it belongs to if there is one. Answers what is new. */
    run: async (id: string, rowId: string | null) =>
        (await clientFetch(createUrl(id, '/run'), ranSchema, { method: 'POST', body: rowId === null ? {} : { pageId: rowId } })).pageIds,
    /** The hub mixes it with what others write at the same time. */
    insert: (pageId: string, markdown: string, position: BlockPosition) =>
        clientFetch(createHubUrl(`/api/memo/pages/${encodeURIComponent(pageId)}/blocks`), z.unknown(), {
            method: 'POST',
            body: { id: crypto.randomUUID(), markdown, position },
        }),
}
