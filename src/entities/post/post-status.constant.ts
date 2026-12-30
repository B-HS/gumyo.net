export type PostStatusName = 'published' | 'scheduled' | 'draft' | 'hidden' | 'revising'

/** Name of every state of a post, the same on the blog and in the console. */
export const POST_STATUS_LABEL = {
    published: '공개',
    scheduled: '예약',
    draft: '초안',
    hidden: '숨김',
    revising: '작업본',
} as const satisfies Record<PostStatusName, string>

export const POST_STATUS_TONE = {
    published: 'success',
    scheduled: 'signal',
    draft: 'warning',
    hidden: 'neutral',
} as const satisfies Record<Exclude<PostStatusName, 'revising'>, string>

/** Fields that a post needs before it is published. */
export const POST_REQUIRED_FIELD_LABEL = { title: '제목', description: '본문', categoryId: '카테고리' } as const
