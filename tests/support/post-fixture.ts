import type { PostListItem } from '@entities/post/post.schema'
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

export const POST_DETAIL = { ...POST, description: '본문', images: [{ url: 'https://image.test/a.webp', width: 640, height: 480 }] }
