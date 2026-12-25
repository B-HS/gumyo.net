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

export const deleteTagAction = async (tagId: number) =>
    runHubAction({
        input: { tagId },
        inputSchema: z.object({ tagId: entityIdSchema }),
        request: (parsed) => ({ method: 'DELETE', path: `/api/blog/admin/tags/${parsed.tagId}` }),
        responseSchema: tagDeleteApiSchema,
        invalidate: () => [TAG_CACHE_TAG, POST_CACHE_TAG.LIST],
    })
