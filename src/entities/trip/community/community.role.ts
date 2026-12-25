import { isAuthor, type ContentViewer } from '@shared/lib/content-permission'
import { QNA_BOARD_KIND, type BoardKind } from '@shared/trip/constants/community'

export const canAttachTrip = (viewer: ContentViewer | null, trip: { ownerId: string; isPublic: boolean }) =>
    viewer !== null && (isAuthor(viewer, trip.ownerId) || trip.isPublic)

export const canAcceptComment = (
    viewer: ContentViewer | null,
    post: { authorId: string; boardKind: BoardKind },
    comment: { authorId: string; parentId: string | null; isAccepted: boolean },
) =>
    post.boardKind === QNA_BOARD_KIND &&
    isAuthor(viewer, post.authorId) &&
    comment.parentId === null &&
    comment.authorId !== post.authorId &&
    !comment.isAccepted
