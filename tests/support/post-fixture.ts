import type { z } from 'zod'
import type { postFacetsApiSchema, PostListItem } from '@entities/post/post.schema'
import { TIMESTAMP } from '@tests/support/fake-hub'

export const POST: PostListItem = {
    postId: 7,
    categoryId: null,
    categoryName: null,
    title: '첫 글',
    excerpt: '소개',
    readingMinutes: 1,
    commentCount: 0,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    publishedAt: TIMESTAMP,
    status: 'published',
    hasDraft: false,
    views: 0,
    isPublished: true,
    isNotice: false,
    isHide: false,
    isComment: true,
    tags: [{ tagId: 3, tag: 'bun' }],
}

export const POST_FACETS: z.infer<typeof postFacetsApiSchema> = {
    scopeTotal: 3,
    categories: [
        { categoryId: 1, category: '개발', isHide: false, count: 2 },
        { categoryId: 2, category: '일기', isHide: false, count: 0 },
    ],
    tags: [{ tagId: 3, tag: 'bun', count: 1 }],
}

export const POST_DETAIL = { ...POST, description: '본문', images: [{ url: 'https://image.test/a.webp', width: 640, height: 480 }] }
