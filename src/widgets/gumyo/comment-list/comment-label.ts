import type { AdminCommentRecord } from '@entities/post-comment/post-comment.schema'
import type { StatusBadgeProps } from '@features/gumyo/status-badge/status-badge'
import { UNTITLED_LABEL } from '@shared/gumyo/constants/label'

export const MISSING_POST_TEXT = '지운 글'
export const SECRET_NOTE = '작성자가 비밀로 쓴 댓글이라 다른 방문자에게는 계속 보이지 않습니다.'

const MISSING_AUTHOR_TEXT = '없는 사용자'

/** What a visitor sees of the comment. A moderator's choice comes first, and what the author chose stays below it. */
export const getCommentStatus = ({ isModerated, isSecret, isHide }: AdminCommentRecord): StatusBadgeProps => {
    if (isModerated) return { tone: 'warning', label: '숨김' }
    return isSecret || isHide ? { tone: 'neutral', label: '비밀' } : { tone: 'success', label: '보임' }
}

export const getPostTitle = (title: string | null) => (title === null ? MISSING_POST_TEXT : title.trim() || UNTITLED_LABEL)

export const getAuthorName = ({ userName, userEmail }: AdminCommentRecord) => userName?.trim() || userEmail || MISSING_AUTHOR_TEXT

export const createArticleHref = (blogOrigin: string, postId: number) => `${blogOrigin}/article/${postId}`
