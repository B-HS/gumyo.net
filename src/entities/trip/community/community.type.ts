import type { Trip, TripLikeState, TripUser } from '@entities/trip/trip/trip.type'
import type { Paginated } from '@shared/api/api-envelope'
import type { tripBoard, tripComment, tripPost, tripReport } from '@shared/trip/server/db/schema/community'

export type Board = typeof tripBoard.$inferSelect
export type Post = typeof tripPost.$inferSelect
export type Comment = typeof tripComment.$inferSelect
export type Report = typeof tripReport.$inferSelect

export type PostAuthor = Pick<TripUser, 'id' | 'name' | 'username' | 'image'>

export type PostListItem = Pick<Post, 'id' | 'title' | 'excerpt' | 'tripId' | 'viewCount' | 'likeCount' | 'commentCount'> & {
    boardKey: Board['key']
    boardKind: Board['kind']
    author: PostAuthor
    hasAcceptedComment: boolean
    createdAt: string
}

export type PostPage = Paginated<PostListItem>

export type PostTripLink = Pick<Trip, 'id' | 'title' | 'shareSlug' | 'isPublic'>

export type PostDetail = PostListItem &
    Pick<Post, 'body'> & {
        updatedAt: string
        board: Pick<Board, 'key' | 'name' | 'kind'>
        trip: PostTripLink | null
    }

export type PostDetailView = Omit<PostDetail, 'body'>

export type CommentView = Pick<Comment, 'id' | 'postId' | 'parentId' | 'isAccepted'> & {
    author: PostAuthor
    body: string | null
    isDeleted: boolean
    createdAt: string
}

export type PostLikeState = TripLikeState

export type ReportTargetState = 'visible' | 'deleted' | 'withdrawn' | 'missing'

export type ReportView = Pick<Report, 'id' | 'kind' | 'targetId' | 'reason' | 'memo' | 'status'> & {
    reporter: PostAuthor
    targetState: ReportTargetState
    targetLabel: string | null
    targetHref: string | null
    createdAt: string
}

export type ReportPage = Paginated<ReportView>
