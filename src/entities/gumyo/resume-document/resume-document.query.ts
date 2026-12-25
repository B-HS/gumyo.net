import { queryOptions } from '@tanstack/react-query'
import { getResume, getResumeList, type ResumeListQuery } from '@entities/gumyo/resume-document/resume-document.api'
import type { ResumeByScope, ResumePageByScope, ResumeScope } from '@entities/gumyo/resume-document/resume-document.schema'
import type { HubRequest } from '@shared/api/client-fetch'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'

/**
 * @param scope - `own` lists the resumes of the visitor, `all` those of every user with their emails
 * @param request - the server passes `fetchAsViewer`
 */
export const resumeListQueryOptions = <Scope extends ResumeScope>(scope: Scope, query: ResumeListQuery<Scope>, request?: HubRequest) =>
    queryOptions<ResumePageByScope[Scope]>({
        queryKey: CONSOLE_QUERY_KEY.RESUMES.LIST({ scope, ...query }),
        queryFn: () => getResumeList(scope, query, request),
    })

/** Reads one resume. Only `own` has the `revision` that a change is based on. */
export const resumeQueryOptions = <Scope extends ResumeScope>(scope: Scope, id: number, request?: HubRequest) =>
    queryOptions<ResumeByScope[Scope]>({
        queryKey: CONSOLE_QUERY_KEY.RESUMES.DETAIL(`${scope}/${id}`),
        queryFn: () => getResume(scope, id, request),
    })
