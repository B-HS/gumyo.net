import { z } from 'zod'
import { RESUME_TYPES } from '@entities/gumyo/resume-document/resume-content.schema'
import { booleanParam, createEnumParam, pageParam, textParam } from '@shared/gumyo/lib/list-query'

/** Conditions in the address of the resumes of the visitor. The hub looks for `q` in the title only. */
export const ownResumeListSchema = z.object({ q: textParam, type: createEnumParam(RESUME_TYPES), page: pageParam })

/** Conditions in the address of the resumes of every user. */
export const adminResumeListSchema = ownResumeListSchema.extend({ isPublic: booleanParam, userId: textParam })
