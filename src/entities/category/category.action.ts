'use server'

import { z } from 'zod'
import { CATEGORY_CACHE_TAG } from '@entities/category/category'
import { categoryCreateRequestSchema, categoryDeleteApiSchema, categoryMutationApiSchema } from '@entities/category/category.schema'
import { POST_CACHE_TAG } from '@entities/post/post'
import { entityIdSchema } from '@shared/api/api-envelope'
import { runHubAction } from '@shared/api/run-hub-action'

export const createCategoryAction = async (category: string) =>
    runHubAction({
        input: { category },
        inputSchema: categoryCreateRequestSchema,
        request: (body) => ({ method: 'POST', path: '/api/blog/categories', body }),
        responseSchema: categoryMutationApiSchema,
        invalidate: () => [CATEGORY_CACHE_TAG],
    })

export const setCategoryHiddenAction = async (categoryId: number, isHide: boolean) =>
    runHubAction({
        input: { categoryId, isHide },
        inputSchema: z.object({ categoryId: entityIdSchema, isHide: z.boolean() }),
        request: (parsed) => ({ method: 'PATCH', path: `/api/blog/admin/categories/${parsed.categoryId}`, body: { isHide: parsed.isHide } }),
        responseSchema: categoryMutationApiSchema,
        invalidate: () => [CATEGORY_CACHE_TAG],
    })

/** Renames a category. A name that another category has is refused with `BLOG_CATEGORY_DUPLICATE` and status 409. */
export const renameCategoryAction = async (categoryId: number, category: string) =>
    runHubAction({
        input: { categoryId, category },
        inputSchema: categoryCreateRequestSchema.extend({ categoryId: entityIdSchema }),
        request: (parsed) => ({ method: 'PATCH', path: `/api/blog/admin/categories/${parsed.categoryId}`, body: { category: parsed.category } }),
        responseSchema: categoryMutationApiSchema,
        invalidate: () => [CATEGORY_CACHE_TAG, POST_CACHE_TAG.LIST],
    })

/**
 * Deletes a category. One that a post or a draft uses is refused with `BLOG_CATEGORY_HAS_POSTS` and status 409.
 * @param moveTo - the category that takes over the posts and the drafts before the deletion
 */
export const deleteCategoryAction = async (categoryId: number, moveTo?: number) =>
    runHubAction({
        input: { categoryId, moveTo },
        inputSchema: z.object({ categoryId: entityIdSchema, moveTo: entityIdSchema.optional() }),
        request: (parsed) => ({
            method: 'DELETE',
            path: `/api/blog/admin/categories/${parsed.categoryId}${parsed.moveTo === undefined ? '' : `?moveTo=${parsed.moveTo}`}`,
        }),
        responseSchema: categoryDeleteApiSchema,
        invalidate: (parsed) => [CATEGORY_CACHE_TAG, ...(parsed.moveTo === undefined ? [] : [POST_CACHE_TAG.LIST])],
    })
