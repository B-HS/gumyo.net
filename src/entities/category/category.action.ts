'use server'

import { z } from 'zod'
import { CATEGORY_CACHE_TAG } from '@entities/category/category'
import { categoryCreateRequestSchema, categoryMutationApiSchema } from '@entities/category/category.schema'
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
