import { queryOptions } from '@tanstack/react-query'
import { publicRowsSchema } from '@entities/memo/publication/public-database.schema'
import { readPublicRows } from '@entities/memo/publication/read-public-rows'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

const rowsResponseSchema = createApiDataSchema(publicRowsSchema)

/** The rows that a published view shows, as far as visitors may see them. */
export const publicRowsQueryOptions = (slug: string, viewId: string) =>
    queryOptions({
        queryKey: ['memo', 'public-rows', slug, viewId],
        queryFn: ({ signal }) => {
            const url = createHubUrl(`/api/memo/public/${encodeURIComponent(slug)}/query/${encodeURIComponent(viewId)}`)
            const { timeZone } = Intl.DateTimeFormat().resolvedOptions()
            return readPublicRows((request) => clientFetch(url, rowsResponseSchema, { method: 'POST', body: { ...request, timeZone }, signal }))
        },
        retry: false,
    })
