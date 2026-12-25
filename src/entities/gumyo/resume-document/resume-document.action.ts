'use server'

import { z } from 'zod'
import {
    anyResumeDeleteApiSchema,
    type ResumeCreateInput,
    resumeCreateRequestSchema,
    type ResumeUpdateInput,
    resumeUpdateRequestSchema,
    resumeVisibilityApiSchema,
} from '@entities/gumyo/resume-document/resume-document.schema'
import {
    OWN_RESUME_PATH,
    resumeCreateApiSchema,
    resumeDeleteApiSchema,
    type ResumeType,
    resumeTypeSchema,
    resumeUpdateApiSchema,
} from '@entities/japanese-resume/own-resume.schema'
import { WEB_RESUME_CACHE_TAG } from '@entities/web-resume/web-resume.server'
import { entityIdSchema } from '@shared/api/api-envelope'
import { runHubAction } from '@shared/api/run-hub-action'

const listContentTags = (type: ResumeType) => (type === 'web' ? [WEB_RESUME_CACHE_TAG] : [])

export const createResumeAction = async (resume: ResumeCreateInput) =>
    runHubAction({
        input: resume,
        inputSchema: resumeCreateRequestSchema,
        request: (body) => ({ method: 'POST', path: OWN_RESUME_PATH, body }),
        responseSchema: resumeCreateApiSchema,
        invalidate: ({ type }) => listContentTags(type),
    })

/**
 * Changes a resume of the visitor. Send only what changed, because the hub counts `data` as an update and the site shows the web resume updated last.
 * An outdated `revision` without `force` is refused with `RESUME_CONFLICT` and status 409.
 */
export const updateResumeAction = async (id: number, changes: ResumeUpdateInput) =>
    runHubAction({
        input: { id, changes },
        inputSchema: z.object({ id: entityIdSchema, changes: resumeUpdateRequestSchema }),
        request: ({ id: resumeId, changes: { title, data, isPublic, revision, force } }) => ({
            method: 'PATCH',
            path: `${OWN_RESUME_PATH}/${resumeId}`,
            body: { title, data, isPublic, revision, force },
        }),
        responseSchema: resumeUpdateApiSchema,
        invalidate: ({ changes: { type, data } }) => (data === undefined ? [] : listContentTags(type)),
    })

export const deleteResumeAction = async (id: number, type: ResumeType) =>
    runHubAction({
        input: { id, type },
        inputSchema: z.object({ id: entityIdSchema, type: resumeTypeSchema }),
        request: (parsed) => ({ method: 'DELETE', path: `${OWN_RESUME_PATH}/${parsed.id}` }),
        responseSchema: resumeDeleteApiSchema,
        invalidate: (parsed) => listContentTags(parsed.type),
    })

/** Sets the visibility of the resume of any user. The site goes on showing the same resume. */
export const setResumeVisibilityAction = async (id: number, isPublic: boolean) =>
    runHubAction({
        input: { id, isPublic },
        inputSchema: z.object({ id: entityIdSchema, isPublic: z.boolean() }),
        request: (parsed) => ({ method: 'PATCH', path: `${OWN_RESUME_PATH}/admin/${parsed.id}`, body: { isPublic: parsed.isPublic } }),
        responseSchema: resumeVisibilityApiSchema,
        invalidate: () => [],
    })

/**
 * Deletes the resume of any user. The one that the site shows is refused with `RESUME_SHOWN_ON_SITE` and status 409.
 * @param force - deletes the shown one as well
 */
export const deleteAnyResumeAction = async (id: number, type: ResumeType, force = false) =>
    runHubAction({
        input: { id, type, force },
        inputSchema: z.object({ id: entityIdSchema, type: resumeTypeSchema, force: z.boolean() }),
        request: (parsed) => ({ method: 'DELETE', path: `${OWN_RESUME_PATH}/admin/${parsed.id}${parsed.force ? '?force=true' : ''}` }),
        responseSchema: anyResumeDeleteApiSchema,
        invalidate: (parsed) => listContentTags(parsed.type),
    })
