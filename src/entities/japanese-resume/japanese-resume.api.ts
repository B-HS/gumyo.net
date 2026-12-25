import {
    isJapaneseResumeType,
    japaneseResumeApiSchema,
    type JapaneseResumeContentItem,
    japaneseResumeContentPageApiSchema,
    type JapaneseResumeCreateInput,
    type JapaneseResumeDocument,
    type JapaneseResumeSummary,
    type JapaneseResumeUpdateInput,
} from '@entities/japanese-resume/japanese-resume.schema'
import {
    OWN_RESUME_PATH,
    ownResumePageApiSchema,
    RESUME_ERROR_CODE,
    resumeCreateApiSchema,
    resumeDeleteApiSchema,
    resumeUpdateApiSchema,
} from '@entities/japanese-resume/own-resume.schema'
import { entityIdSchema } from '@shared/api/api-envelope'
import { ApiError } from '@shared/api/api-error'
import { clientFetch, fetchHub, type HubRequest } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'
import { HTTP_STATUS } from '@shared/constants/http-status'

const FIRST_PAGE = 1
const PAGE_SIZE = 50

const createItemPath = (id: number) => `${OWN_RESUME_PATH}/${entityIdSchema.parse(id)}`

const isJapanese = <Item extends { type: string }>(item: Item): item is Item & { type: JapaneseResumeSummary['type'] } =>
    isJapaneseResumeType(item.type)

/** Reads every 履歴書 and 職務経歴書 of the visitor without the contents, the last updated one first. */
export const getJapaneseResumeList = async (request: HubRequest = fetchHub): Promise<JapaneseResumeSummary[]> => {
    const readPage = (page: number) => request(OWN_RESUME_PATH, ownResumePageApiSchema, { view: 'summary', page, limit: PAGE_SIZE })
    const { data, pagination } = await readPage(FIRST_PAGE)
    const restCount = Math.max(pagination.totalPages - FIRST_PAGE, 0)
    const rest = await Promise.all(Array.from({ length: restCount }, (_, index) => readPage(FIRST_PAGE + 1 + index)))

    return [...data, ...rest.flatMap((page) => page.data)].filter(isJapanese)
}

/** Reads the documents that the AI assistant answers from, as they are stored: the 履歴書 and 職務経歴書 among the 20 resumes updated last. */
export const getJapaneseResumeContents = async (request: HubRequest = fetchHub): Promise<JapaneseResumeContentItem[]> => {
    const { data } = await request(OWN_RESUME_PATH, japaneseResumeContentPageApiSchema)
    return data.filter(isJapanese)
}

/** Reads one document with its `revision`. A web resume counts as missing. */
export const getJapaneseResume = async (id: number, request: HubRequest = fetchHub): Promise<JapaneseResumeDocument> => {
    const document = await request(createItemPath(id), japaneseResumeApiSchema)
    if (document.type === 'web') throw new ApiError(RESUME_ERROR_CODE.NOT_FOUND, undefined, { status: HTTP_STATUS.NOT_FOUND })

    return document
}

/** The browser sends the content straight to the hub, because a photo can be larger than the body limit of a Server Action. */
export const createJapaneseResume = async (input: JapaneseResumeCreateInput) =>
    clientFetch(createHubUrl(OWN_RESUME_PATH), resumeCreateApiSchema, { method: 'POST', body: input })

/** Saves the given parts and returns the new `revision`, which the next change has to be based on. */
export const updateJapaneseResume = async (id: number, changes: JapaneseResumeUpdateInput) =>
    clientFetch(createHubUrl(createItemPath(id)), resumeUpdateApiSchema, { method: 'PATCH', body: changes })

export const deleteJapaneseResume = async (id: number) => {
    await clientFetch(createHubUrl(createItemPath(id)), resumeDeleteApiSchema, { method: 'DELETE' })
}
