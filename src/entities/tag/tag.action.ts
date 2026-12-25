'use server'

import { z } from 'zod'
import { POST_CACHE_TAG } from '@entities/post/post'
import { TAG_CACHE_TAG } from '@entities/tag/tag'
import { tagCreateApiSchema, tagCreateRequestSchema, tagDeleteApiSchema } from '@entities/tag/tag.schema'
import { entityIdSchema } from '@shared/api/api-envelope'
import { runHubAction } from '@shared/api/run-hub-action'

export const createTagAction = async (tag: string) =>
    runHubAction({
        input: { tag },
        inputSchema: tagCreateRequestSchema,
        request: (body) => ({ method: 'POST', path: '/api/blog/tags', body }),
        responseSchema: tagCreateApiSchema,
        invalidate: () => [TAG_CACHE_TAG],
    })

/** Renames a tag. A name that another tag has is refused with `BLOG_TAG_DUPLICATE` and status 409. */
export const renameTagAction = async (tagId: number, tag: string) =>
    runHubAction({
        input: { tagId, tag },
        inputSchema: tagCreateRequestSchema.extend({ tagId: entityIdSchema }),
        request: (parsed) => ({ method: 'PATCH', path: `/api/blog/admin/tags/${parsed.tagId}`, body: { tag: parsed.tag } }),
        responseSchema: tagCreateApiSchema,
        invalidate: () => [TAG_CACHE_TAG, POST_CACHE_TAG.LIST],
    })

export const deleteTagAction = async (tagId: number) =>
    runHubAction({
        input: { tagId },
        inputSchema: z.object({ tagId: entityIdSchema }),
        request: (parsed) => ({ method: 'DELETE', path: `/api/blog/admin/tags/${parsed.tagId}` }),
        responseSchema: tagDeleteApiSchema,
        invalidate: () => [TAG_CACHE_TAG, POST_CACHE_TAG.LIST],
    })
