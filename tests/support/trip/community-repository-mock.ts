import { mock } from 'bun:test'
import type { Board, PostListItem, PostPage } from '@entities/trip/community/community.type'
import { createPagination } from '@shared/lib/pagination'
import { PAGE_SIZE } from '@shared/trip/constants/community'

type PostPageInput = { boardKey: string; page: number; q: string; viewerId?: string | null }

const FIRST_PAGE = createPagination({ page: 1, limit: PAGE_SIZE, total: 0 })

export const MOCK_POST: PostListItem = {
    id: 'post-1',
    title: '오사카 3박 4일 후기',
    excerpt: '간사이 공항에서 난바까지 이동한 기록입니다.',
    tripId: null,
    viewCount: 0,
    likeCount: 0,
    commentCount: 0,
    boardKey: 'free',
    boardKind: 'free',
    author: { id: 'user-1', name: '현석', username: 'hyunseok', image: null },
    hasAcceptedComment: false,
    createdAt: '2026-09-09T00:00:00.000Z',
}

export const MOCK_BOARD = {
    id: 'board-1',
    key: 'free',
    name: '자유게시판',
    kind: 'free',
    description: '여행 이야기를 자유롭게 나누는 공간입니다.',
    sortOrder: 0,
    createdAt: new Date('2026-09-01T00:00:00.000Z'),
} satisfies Board

export const MOCK_POST_PAGE: PostPage = { data: [MOCK_POST], pagination: { ...FIRST_PAGE, total: 1, totalPages: 1 } }

export const MOCK_EMPTY_HOME_TRIPS = { thisWeek: [], thisMonth: [], recent: [], popular: [] }

export const MOCK_EMPTY_TRIP_PAGE = { data: [], pagination: FIRST_PAGE }

export const BOARD_CELL_LINKS = [
    { name: '자유게시판', href: '/boards/free' },
    { name: '질문게시판', href: '/boards/qna' },
    { name: '여행 후기', href: '/boards/review' },
]

export const findBoards = mock(async (): Promise<Board[]> => [MOCK_BOARD])
export const findBoardByKey = mock(async (key: string): Promise<Board | null> => (key === MOCK_BOARD.key ? MOCK_BOARD : null))
export const findLatestPostsByBoard = mock<(boardKey: string, limit: number, viewerId?: string | null) => Promise<PostListItem[]>>(async () => [])
export const findPostPage = mock<(input: PostPageInput) => Promise<PostPage>>(async () => MOCK_POST_PAGE)

mock.module('@entities/trip/community/post.repository', () => ({
    findBoards,
    findBoardByKey,
    findLatestPostsByBoard,
    findPostPage,
    findLatestPosts: async () => [MOCK_POST],
    findPostsByAuthor: async () => MOCK_POST_PAGE,
    findPostDetail: async () => null,
    findBoardKeyByPostId: async () => MOCK_BOARD.key,
}))

mock.module('@entities/trip/trip/trip-explore.repository', () => ({
    findPublicTripsForHome: async () => MOCK_EMPTY_HOME_TRIPS,
    findRecentPublicTrips: async () => [],
    findPublicTripPage: async () => MOCK_EMPTY_TRIP_PAGE,
}))
