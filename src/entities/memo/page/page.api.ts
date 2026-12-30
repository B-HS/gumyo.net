import { z } from 'zod'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

export type NewPageOfTemplate = { id: string; templateId: string; title: string; parentId?: string; position?: string }

const copySchema = createApiDataSchema(z.object({ id: z.string() }))

export const pageApi = {
    /** Copies a page with its text and everything below it to the end of the same place. Those it is shared with do not see the copy. */
    duplicate: (pageId: string, copyId: string) =>
        clientFetch(createHubUrl(`/api/memo/pages/${encodeURIComponent(pageId)}/duplicate`), copySchema, { method: 'POST', body: { id: copyId } }),
    /** Makes a memo of a template with its text. Without a place it goes to the default folder. */
    createFrom: (page: NewPageOfTemplate) =>
        clientFetch(createHubUrl('/api/memo/pages'), copySchema, { method: 'POST', body: { ...page, kind: 'page' } }),
}
