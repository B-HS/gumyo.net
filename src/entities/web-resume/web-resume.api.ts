import { queryOptions } from '@tanstack/react-query'
import { type WebResumeResponse, webResumeResponseSchema } from '@entities/web-resume/web-resume.type'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { fetchHub } from '@shared/api/client-fetch'
import { QUERY_KEY } from '@shared/query/query-key'

export const PUBLIC_WEB_RESUME_PATH = '/api/resume/public/web'

export const webResumeApiSchema = createApiDataSchema(webResumeResponseSchema)

export const fetchWebResume = () => fetchHub(PUBLIC_WEB_RESUME_PATH, webResumeApiSchema)

/**
 * Builds the query that the server page and the browser hook share.
 * @param queryFn - the server passes `getWebResume`, which reads through the Next cache
 */
export const webResumeQueryOptions = (queryFn: () => Promise<WebResumeResponse> = fetchWebResume) =>
    queryOptions({ queryKey: QUERY_KEY.WEB_RESUME.DETAIL, queryFn: () => queryFn() })
