import { z } from 'zod'
import type { PageNotify } from '@entities/memo/page/page.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

/** What a page is for this user alone. */
export type PageState = { isVisited: true } | { notify: PageNotify | null }

const nothingSchema = createApiDataSchema(z.unknown())

export const pageStateApi = {
    save: (pageId: string, state: PageState) =>
        clientFetch(createHubUrl(`/api/memo/pages/${encodeURIComponent(pageId)}/state`), nothingSchema, { method: 'PUT', body: state }),
}
