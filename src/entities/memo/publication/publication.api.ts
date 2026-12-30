import { z } from 'zod'
import { memoPageSchema } from '@entities/memo/page/page.schema'
import { publicationSchema, type PublicationSettings } from '@entities/memo/publication/publication.schema'
import { countSchema, createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

const publicationsSchema = createApiDataSchema(z.array(publicationSchema))
const savedSchema = createApiDataSchema(publicationSchema)
const checkSchema = createApiDataSchema(z.object({ isAvailable: z.boolean() }))
const copySchema = createApiDataSchema(z.object({ page: memoPageSchema, pageCount: countSchema, missingFileCount: countSchema }))

const visitsSchema = createApiDataSchema(z.object({ total: countSchema, days: z.array(z.object({ date: z.string(), count: countSchema })) }))

const createPublicationUrl = (pageId: string) => createHubUrl(`/api/memo/pages/${encodeURIComponent(pageId)}/publication`)

export const publicationApi = {
    /** Everything that the user has published. */
    list: (signal?: AbortSignal) => clientFetch(createHubUrl('/api/memo/publications'), publicationsSchema, { signal }),
    /** Publishes a memo or changes how. Without a slug the hub makes one or keeps the one there is. */
    save: (pageId: string, settings: Partial<PublicationSettings>) =>
        clientFetch(createPublicationUrl(pageId), savedSchema, { method: 'PUT', body: settings }),
    stop: (pageId: string) => clientFetch(createPublicationUrl(pageId), z.unknown(), { method: 'DELETE' }),
    checkSlug: (slug: string) => clientFetch(createHubUrl('/api/memo/publications/slug-check', { slug }), checkSchema),
    /** How often a page was opened in the last days. Those without a visit are missing. */
    readVisits: (pageId: string, days: number, signal?: AbortSignal) =>
        clientFetch(createHubUrl(`/api/memo/pages/${encodeURIComponent(pageId)}/views`, { days }), visitsSchema, { signal }),
    /** Without a page it is the published one itself. */
    countVisit: (slug: string, pageId: string | null) =>
        clientFetch(createHubUrl(`/api/memo/public/${encodeURIComponent(slug)}/views`), z.unknown(), {
            method: 'POST',
            body: pageId === null ? {} : { pageId },
        }),
    /** Copies what somebody has published to the memos of the visitor. The files stay behind. */
    duplicate: (slug: string, id: string) =>
        clientFetch(createHubUrl(`/api/memo/public/${encodeURIComponent(slug)}/duplicate`), copySchema, { method: 'POST', body: { id } }),
}
