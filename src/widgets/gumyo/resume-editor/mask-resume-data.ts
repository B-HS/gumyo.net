import { getResumeContentSchema } from '@entities/gumyo/resume-document/resume-content.schema'
import type { ResumeType } from '@entities/japanese-resume/own-resume.schema'

export const MASKED_VALUE = '가려짐'

/** Paths of contacts, addresses, dates of birth and photos. A path covers everything below it. */
const PERSONAL_PATHS: Record<ResumeType, readonly string[]> = {
    resume: ['birthday_year', 'birthday_month', 'birthday_day', 'age', 'photo', 'contact', 'emergency'],
    cv: [],
    web: ['profile.birthday', 'profile.location', 'profile.email'],
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

const maskAll = (value: unknown): unknown => {
    if (value === '') return value
    if (!isRecord(value)) return MASKED_VALUE
    return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, maskAll(child)]))
}

/** `known` is the same value after the schema, which drops the names it does not know. */
const maskKnown = (value: unknown, known: unknown, path: string, personalPaths: readonly string[]): unknown => {
    if (Array.isArray(value) && Array.isArray(known)) return value.map((item, index) => maskKnown(item, known[index], path, personalPaths))
    if (!isRecord(value) || !isRecord(known)) return value === known ? value : MASKED_VALUE

    return Object.fromEntries(
        Object.entries(value).map(([key, child]) => {
            const childPath = path === '' ? key : `${path}.${key}`
            if (!Object.hasOwn(known, key)) return [key, MASKED_VALUE]
            return [key, personalPaths.includes(childPath) ? maskAll(child) : maskKnown(child, known[key], childPath, personalPaths)]
        }),
    )
}

/**
 * Replaces the personal details of a resume. Values under names that the type does not have are replaced too,
 * and content that does not fit the type is replaced as a whole. Empty text stays, so a field left blank is still visible.
 */
export const maskResumeData = (type: ResumeType, data: unknown): unknown => {
    const content = getResumeContentSchema(type).safeParse(data)
    return content.success ? maskKnown(data, content.data, '', PERSONAL_PATHS[type]) : MASKED_VALUE
}
