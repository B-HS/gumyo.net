import type { Board, CommentView, PostDetail, PostListItem, PostPage, ReportPage } from '@entities/trip/community/community.type'
import type { ProfileSettings, PublicProfile } from '@entities/trip/profile/profile.type'
import { createPagination } from '@shared/lib/pagination'
import { PAGE_SIZE } from '@shared/trip/constants/community'

export const POST_ID = '00000000-0000-4000-8020-000000000001'
export const COMMENT_ID = '00000000-0000-4000-8022-000000000001'
const WRITTEN_AT = '2026-09-09T00:00:00.000Z'

export const HUB_AUTHOR = { id: 'user-1', name: '현석', username: 'hyunseok', image: null }

export const HUB_POST: PostListItem = {
    id: POST_ID,
    title: '오사카 3박 4일 후기',
    excerpt: '간사이 공항에서 난바까지 이동한 기록입니다.',
    tripId: null,
    viewCount: 0,
    likeCount: 0,
    commentCount: 0,
    boardKey: 'free',
    boardKind: 'free',
    author: HUB_AUTHOR,
    hasAcceptedComment: false,
    createdAt: WRITTEN_AT,
}

export const HUB_POST_DETAIL: PostDetail = {
    ...HUB_POST,
    body: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: '본문' }] }] },
    updatedAt: WRITTEN_AT,
    board: { key: 'free', name: '자유게시판', kind: 'free' },
    trip: null,
}

export const HUB_BOARD: Board = { key: 'free', name: '자유게시판', kind: 'free', description: '여행 이야기를 자유롭게 나누는 공간입니다.' }

export const HUB_POST_PAGE: PostPage = { data: [HUB_POST], pagination: createPagination({ page: 1, limit: PAGE_SIZE, total: 1 }) }

export const EMPTY_COMMUNITY_HOME = { recent: [], posts: [], thisWeek: [], thisMonth: [], popular: [], reviews: [] }

export const HUB_COMMENT: CommentView = {
    id: COMMENT_ID,
    postId: POST_ID,
    parentId: null,
    isAccepted: false,
    author: HUB_AUTHOR,
    body: '댓글',
    isDeleted: false,
    createdAt: WRITTEN_AT,
}

export const HUB_REPORT_PAGE: ReportPage = {
    data: [
        {
            id: '00000000-0000-4000-8050-000000000001',
            kind: 'post',
            targetId: POST_ID,
            reason: 'spam',
            memo: null,
            status: 'open',
            reporter: HUB_AUTHOR,
            targetState: 'visible',
            targetLabel: HUB_POST.title,
            targetHref: `/boards/free/${POST_ID}`,
            createdAt: WRITTEN_AT,
        },
    ],
    pagination: createPagination({ page: 1, limit: PAGE_SIZE, total: 1 }),
}

export const HUB_PROFILE_SETTINGS: ProfileSettings = {
    name: HUB_AUTHOR.name,
    username: HUB_AUTHOR.username,
    image: null,
    bannerUrl: null,
    bio: '여행 일정을 기록합니다.',
}

export const HUB_PROFILE: PublicProfile = {
    ...HUB_PROFILE_SETTINGS,
    id: HUB_AUTHOR.id,
    points: 12,
    createdAt: '2026-01-05T00:00:00.000Z',
    isBlocked: false,
}

export const BOARD_CELL_LINKS = [
    { name: '자유게시판', href: '/boards/free' },
    { name: '질문게시판', href: '/boards/qna' },
    { name: '여행 후기', href: '/boards/review' },
]
