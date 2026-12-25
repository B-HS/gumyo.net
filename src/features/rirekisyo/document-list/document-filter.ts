import { JAPANESE_RESUME_TYPES } from '@entities/japanese-resume/japanese-resume.schema'

export const DOCUMENT_FILTERS = ['all', ...JAPANESE_RESUME_TYPES] as const

export type DocumentFilter = (typeof DOCUMENT_FILTERS)[number]
