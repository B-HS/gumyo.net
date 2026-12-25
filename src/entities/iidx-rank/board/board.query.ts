'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { createBoardComment, createBoardPost, deleteBoardComment, deleteBoardPost, updateBoardPost } from '@entities/iidx-rank/board/board.api'
import type { CommentCreateInput, PostUpdateInput } from '@entities/iidx-rank/board/board.dto'
import {
    boardCommentsQueryOptions,
    boardPostQueryOptions,
    boardPostsQueryOptions,
    myBoardActivityQueryOptions,
} from '@entities/iidx-rank/board/board.query-options'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { IIDX_QUERY_KEY } from '@shared/iidx-rank/query/query-key'

export const useBoardPosts = (page: number) => useQuery(boardPostsQueryOptions(page))

export const useBoardPost = (postId: string) => useQuery(boardPostQueryOptions(postId))

export const useBoardComments = (postId: string, page: number) => useQuery(boardCommentsQueryOptions(postId, page))

export const useMyBoardActivity = (enabled: boolean) => useQuery({ ...myBoardActivityQueryOptions(), enabled })

export const useCreatePost = () => {
    const t = useTranslations('board')

    return useToastMutation({
        mutationFn: createBoardPost,
        successMessage: t('postCreateSuccess'),
        invalidate: [IIDX_QUERY_KEY.BOARD.ALL],
    })
}

export const useUpdatePost = (postId: string) => {
    const t = useTranslations('board')

    return useToastMutation({
        mutationFn: (input: PostUpdateInput) => updateBoardPost(postId, input),
        successMessage: t('postUpdateSuccess'),
        invalidate: [IIDX_QUERY_KEY.BOARD.ALL],
    })
}

export const useDeletePost = () => {
    const t = useTranslations('board')

    return useToastMutation({
        mutationFn: deleteBoardPost,
        successMessage: t('postDeleteSuccess'),
        toErrorMessage: () => t('postDeleteError'),
        invalidate: [IIDX_QUERY_KEY.BOARD.ALL],
        refetchType: 'none',
    })
}

export const useCreateComment = (postId: string) => {
    const t = useTranslations('board')

    return useToastMutation({
        mutationFn: (input: CommentCreateInput) => createBoardComment(postId, input),
        successMessage: t('commentCreateSuccess'),
        invalidate: [IIDX_QUERY_KEY.BOARD.ALL],
    })
}

export const useDeleteComment = () => {
    const t = useTranslations('board')

    return useToastMutation({
        mutationFn: deleteBoardComment,
        successMessage: t('commentDeleteSuccess'),
        toErrorMessage: () => t('commentDeleteError'),
        invalidate: [IIDX_QUERY_KEY.BOARD.ALL],
    })
}
