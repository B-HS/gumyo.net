import type { CommentView } from '@entities/trip/community/community.type'
import type { ContentViewer } from '@shared/lib/content-permission'
import type { BoardKind } from '@shared/trip/constants/community'

export type CommentActionKind = 'accept' | 'block' | 'delete' | 'report'

export type CommentContext = {
    post: { authorId: string; boardKind: BoardKind }
    viewer: ContentViewer | null
    onAction: (kind: CommentActionKind, comment: CommentView) => void
    /** Resolves to whether the new text was saved. */
    onEdit: (commentId: string, body: string) => Promise<boolean>
}
