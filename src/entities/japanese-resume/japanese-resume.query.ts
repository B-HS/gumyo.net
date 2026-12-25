import { queryOptions } from '@tanstack/react-query'
import { getJapaneseResume, getJapaneseResumeContents, getJapaneseResumeList } from '@entities/japanese-resume/japanese-resume.api'
import type { JapaneseResumeType } from '@entities/japanese-resume/japanese-resume.schema'
import type { HubRequest } from '@shared/api/client-fetch'
import { QUERY_KEY } from '@shared/query/query-key'

/**
 * Reads the list once and filters it by `type` in the browser, so every filter shares one request.
 * @param request - the server passes `fetchAsViewer` to fill the first screen
 */
export const japaneseResumeListQueryOptions = (type?: JapaneseResumeType, request?: HubRequest) =>
    queryOptions({
        queryKey: QUERY_KEY.JAPANESE_RESUME.LIST,
        queryFn: () => getJapaneseResumeList(request),
        select: (resumes) => (type === undefined ? resumes : resumes.filter((resume) => resume.type === type)),
    })

/** Reads the contents that the AI assistant answers from. Turn it on only while the assistant is open, because the photos come along. */
export const japaneseResumeContentsQueryOptions = () =>
    queryOptions({
        queryKey: QUERY_KEY.JAPANESE_RESUME.CONTENTS,
        queryFn: () => getJapaneseResumeContents(),
    })

/** @param request - the server passes `fetchAsViewer` to fill the first screen */
export const japaneseResumeQueryOptions = (id: number, request?: HubRequest) =>
    queryOptions({
        queryKey: QUERY_KEY.JAPANESE_RESUME.DETAIL(id),
        queryFn: () => getJapaneseResume(id, request),
    })
