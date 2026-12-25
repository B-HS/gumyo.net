import { hashKey } from '@tanstack/react-query'
import { z } from 'zod'
import { getResumeContentSchema, type ResumeType } from '@entities/gumyo/resume-document/resume-content.schema'
import { type OwnResume, RESUME_TITLE_MAX_LENGTH, resumeTypeSchema } from '@entities/gumyo/resume-document/resume-document.schema'
import { type JsonIssue, readJson, toFieldIssues } from '@features/gumyo/json-editor/json-issue'
import { isApiError } from '@shared/api/api-error'
import { BYTES_PER_KILOBYTE } from '@shared/constants/file-size'

export const resumeFormSchema = z.object({
    type: resumeTypeSchema,
    title: z.string().trim().min(1, '제목을 입력하세요.').max(RESUME_TITLE_MAX_LENGTH, `제목은 ${RESUME_TITLE_MAX_LENGTH}자까지 쓸 수 있습니다.`),
    isPublic: z.boolean(),
    json: z.string(),
})

export type ResumeFormValues = z.infer<typeof resumeFormSchema>

/** What the form was filled with. `data` is the stored value that a changed content is compared with. */
export type ResumeBase = ResumeFormValues & { data: unknown; revision: string }

export type ResumeContentCheck = { data: unknown; isReadable: boolean; issues: readonly JsonIssue[]; droppedPaths: readonly string[] }

const JSON_INDENT = 4
const MAX_CONTENT_BYTES = 1900 * BYTES_PER_KILOBYTE
const DATA_PREFIX_PATTERN = /^data(?=[.[]|$)\.?/

const REASON_MESSAGE = new Map([
    ['required', '필요한 항목입니다.'],
    ['too_short', '너무 짧습니다.'],
    ['too_long', '너무 깁니다.'],
    ['out_of_range', '값이 범위를 벗어났습니다.'],
    ['invalid_format', '형식이 올바르지 않습니다.'],
    ['invalid_type', '값의 종류가 올바르지 않습니다.'],
])
const DEFAULT_REASON_MESSAGE = '값이 올바르지 않습니다.'

const refusedFieldsSchema = z.object({ fields: z.array(z.object({ path: z.string(), reason: z.string() })) })

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

const listDroppedPaths = (value: unknown, kept: unknown, path = ''): string[] => {
    if (Array.isArray(value) && Array.isArray(kept)) return value.flatMap((item, index) => listDroppedPaths(item, kept[index], `${path}[${index}]`))
    if (!isRecord(value) || !isRecord(kept)) return []

    return Object.entries(value).flatMap(([name, item]) => {
        const itemPath = path === '' ? name : `${path}.${name}`
        return Object.hasOwn(kept, name) ? listDroppedPaths(item, kept[name], itemPath) : [itemPath]
    })
}

export const countTextBytes = (text: string) => new TextEncoder().encode(text).length

export const formatResumeContent = (data: unknown) => JSON.stringify(data ?? null, null, JSON_INDENT)

/** Whether two contents hold the same values. The order of names and the spacing do not count. */
export const isSameContent = (first: unknown, second: unknown) => hashKey([first]) === hashKey([second])

export const toResumeBase = ({ type, title, isPublic, data, revision }: OwnResume): ResumeBase => ({
    type,
    title,
    isPublic,
    json: formatResumeContent(data),
    data,
    revision,
})

export const toResumeFormValues = ({ type, title, isPublic, json }: ResumeBase): ResumeFormValues => ({ type, title, isPublic, json })

/** Reads the text as the content of a resume of this type. `droppedPaths` are names that the type does not have, which are lost when it is saved. */
export const checkResumeContent = (type: ResumeType, json: string): ResumeContentCheck => {
    const read = readJson(json)
    if (!read.isValid) return { data: undefined, isReadable: false, issues: [read.issue], droppedPaths: [] }

    const parsed = getResumeContentSchema(type).safeParse(read.value)
    if (!parsed.success) return { data: read.value, isReadable: true, issues: toFieldIssues(parsed.error), droppedPaths: [] }

    const isTooLarge = countTextBytes(JSON.stringify(parsed.data)) > MAX_CONTENT_BYTES
    return {
        data: read.value,
        isReadable: true,
        issues: isTooLarge ? [{ message: '내용이 너무 커서 저장할 수 없습니다. 그림처럼 긴 값을 줄이세요.' }] : [],
        droppedPaths: listDroppedPaths(read.value, parsed.data),
    }
}

/** Sorts the fields that the hub refused into the title and the places of the content. */
export const readRefusedFields = (error: unknown) => {
    const refused = refusedFieldsSchema.safeParse(isApiError(error) ? error.details : undefined)
    const fields = refused.success ? refused.data.fields : []
    const toMessage = (reason: string) => REASON_MESSAGE.get(reason) ?? DEFAULT_REASON_MESSAGE
    const titleField = fields.find(({ path }) => path === 'title')

    return {
        titleError: titleField && toMessage(titleField.reason),
        issues: fields
            .filter((field) => field !== titleField)
            .map(({ path, reason }): JsonIssue => ({ path: path.replace(DATA_PREFIX_PATTERN, '') || undefined, message: toMessage(reason) })),
    }
}
