import type { z } from 'zod'
import type {
    boardSchema,
    commentListSchema,
    postDetailSchema,
    postLikeSchema,
    postListItemSchema,
    postPageSchema,
    removedPostPageSchema,
    reportPageSchema,
} from '@entities/trip/community/community.schema'
import type { publicUserSchema } from '@entities/trip/trip/trip.schema'
import type { RichTextDocument } from '@shared/lib/rich-text/rich-text-document'

export type Board = z.output<typeof boardSchema>

export type PostAuthor = z.output<typeof publicUserSchema>
export type PostListItem = z.output<typeof postListItemSchema>
export type PostPage = z.output<typeof postPageSchema>
export type PostDetailView = Omit<z.output<typeof postDetailSchema>, 'body'>
export type PostDetail = PostDetailView & { body: RichTextDocument }
export type PostLikeState = z.output<typeof postLikeSchema>

export type CommentView = z.output<typeof commentListSchema>[number]

export type ReportPage = z.output<typeof reportPageSchema>
export type ReportView = ReportPage['data'][number]

export type RemovedPost = z.output<typeof removedPostPageSchema>['data'][number]
