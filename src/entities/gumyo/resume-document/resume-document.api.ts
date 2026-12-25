import {
    type AnyResumeListQuery,
    type OwnResumeListQuery,
    resumeApiSchema,
    resumeListApiSchema,
    type ResumeScope,
} from '@entities/gumyo/resume-document/resume-document.schema'
import { entityIdSchema } from '@shared/api/api-envelope'
import { fetchHub, type HubRequest } from '@shared/api/client-fetch'

export type ResumeListQuery<Scope extends ResumeScope> = Scope extends 'all' ? AnyResumeListQuery : OwnResumeListQuery

const RESUME_PATH = { own: '/api/resume', all: '/api/resume/admin' } as const satisfies Record<ResumeScope, string>
const LIST_VIEW = { own: 'summary', all: undefined } as const satisfies Record<ResumeScope, string | undefined>

/** Reads one page of resumes without their contents. `q` searches the title only. */
export const getResumeList = async <Scope extends ResumeScope>(scope: Scope, query: ResumeListQuery<Scope>, request: HubRequest = fetchHub) =>
    request(RESUME_PATH[scope], resumeListApiSchema[scope], { ...query, view: LIST_VIEW[scope] })

/** Reads a resume with its content as it is stored. Old contents may not fit the schema of their type, so `data` is unchecked. */
export const getResume = async <Scope extends ResumeScope>(scope: Scope, id: number, request: HubRequest = fetchHub) =>
    request(`${RESUME_PATH[scope]}/${entityIdSchema.parse(id)}`, resumeApiSchema[scope])
