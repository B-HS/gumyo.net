import type { AdminPostListItem } from '@entities/post/post-admin.schema'
import type { StatusBadgeProps } from '@features/gumyo/status-badge/status-badge'
import { UNTITLED_LABEL } from '@shared/gumyo/constants/label'

type PostState = 'published' | 'scheduled' | 'draft' | 'hidden'

export const POST_STATUS_LABEL = {
    published: '공개',
    scheduled: '예약',
    draft: '초안',
    hidden: '숨김',
    revising: '작업본 있음',
} as const satisfies Record<PostState | 'revising', string>

export const POST_STATUS_TONE = {
    published: 'success',
    scheduled: 'warning',
    draft: 'neutral',
    hidden: 'neutral',
} as const satisfies Record<PostState, StatusBadgeProps['tone']>

export const NOTICE_LABEL = { true: '공지만', false: '공지 제외' } as const

export const NO_CATEGORY_LABEL = '카테고리 없음'

/** State of a post as the status filter names it. Hidden wins over published and scheduled, but not over draft. */
export const getPostState = ({ isPublished, isHide, status }: Pick<AdminPostListItem, 'isPublished' | 'isHide' | 'status'>): PostState => {
    if (!isPublished) return 'draft'
    return isHide ? 'hidden' : status
}

/** Title for a row or a dialog. A draft may still be without one. */
export const getPostTitle = ({ title }: Pick<AdminPostListItem, 'title'>) => title.trim() || UNTITLED_LABEL
