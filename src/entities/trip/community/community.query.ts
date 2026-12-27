'use client'

import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import {
    acceptCommentAction,
    blockUserAction,
    createCommentAction,
    createPostAction,
    deleteCommentAction,
    deletePostAction,
    togglePostLikeAction,
    unblockUserAction,
    updateCommentAction,
    updatePostAction,
} from '@entities/trip/community/community.action'
import { fetchComments, fetchPostLike } from '@entities/trip/community/community.api'
import type { PostLikeState } from '@entities/trip/community/community.type'
import type { CommentCreateInput, PostCreateInput, PostUpdateInput } from '@entities/trip/community/community.validate'
import { runServerAction, unwrapActionResult } from '@shared/api/action-result'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { optimisticMutationOptions } from '@shared/query/optimistic-mutation'
import { translateError } from '@shared/trip/lib/translate-error'
import { TRIP_QUERY_KEY } from '@shared/trip/query/query-key'

const { COMMUNITY } = TRIP_QUERY_KEY
const MIN_LIKE_COUNT = 0

const updateLike = (previous: PostLikeState, liked: boolean) =>
    previous.liked === liked ? previous : { count: Math.max(previous.count + (liked ? 1 : -1), MIN_LIKE_COUNT), liked }

const commentsQueryOptions = (postId: string) => queryOptions({ queryKey: COMMUNITY.COMMENTS(postId), queryFn: () => fetchComments(postId) })

const postLikeQueryOptions = (postId: string) => queryOptions({ queryKey: COMMUNITY.POST_LIKE(postId), queryFn: () => fetchPostLike(postId) })

export const useComments = (postId: string) => useQuery(commentsQueryOptions(postId))

export const usePostLike = (postId: string) => useQuery(postLikeQueryOptions(postId))

export const useCreateComment = (postId: string) => {
    const t = useTranslations()
    return useToastMutation({
        mutationFn: async (input: CommentCreateInput) => unwrapActionResult(await runServerAction(() => createCommentAction(postId, input))),
        successMessage: t('community.toast.commentCreated'),
        toErrorMessage: (error) => translateError(t, error),
        invalidate: [COMMUNITY.COMMENTS(postId)],
    })
}

export const useDeleteComment = (postId: string) => {
    const t = useTranslations()
    return useToastMutation({
        mutationFn: async (commentId: string) => unwrapActionResult(await runServerAction(() => deleteCommentAction(commentId))),
        successMessage: t('community.toast.commentDeleted'),
        toErrorMessage: (error) => translateError(t, error),
        invalidate: [COMMUNITY.COMMENTS(postId)],
    })
}

export const useUpdateComment = (postId: string) => {
    const t = useTranslations()
    return useToastMutation({
        mutationFn: async ({ commentId, body }: { commentId: string; body: string }) =>
            unwrapActionResult(await runServerAction(() => updateCommentAction(commentId, body))),
        successMessage: t('community.toast.commentUpdated'),
        toErrorMessage: (error) => translateError(t, error),
        invalidate: [COMMUNITY.COMMENTS(postId)],
    })
}

export const useAcceptComment = (postId: string) => {
    const t = useTranslations()
    return useToastMutation({
        mutationFn: async (commentId: string) => unwrapActionResult(await runServerAction(() => acceptCommentAction(postId, commentId))),
        successMessage: t('community.toast.accepted'),
        toErrorMessage: (error) => translateError(t, error),
        invalidate: [COMMUNITY.COMMENTS(postId)],
    })
}

export const useTogglePostLike = (postId: string) => {
    const t = useTranslations()
    const queryClient = useQueryClient()
    return useMutation(
        optimisticMutationOptions<PostLikeState, boolean>({
            queryClient,
            queryKey: COMMUNITY.POST_LIKE(postId),
            mutationFn: async (liked) => unwrapActionResult(await runServerAction(() => togglePostLikeAction(postId, liked))),
            update: updateLike,
            onError: (error) => toast.error(translateError(t, error)),
        }),
    )
}

export const useCreatePost = () => {
    const t = useTranslations()
    return useToastMutation({
        mutationFn: async (input: PostCreateInput) => unwrapActionResult(await runServerAction(() => createPostAction(input))),
        successMessage: t('community.toast.postCreated'),
        toErrorMessage: (error) => translateError(t, error),
    })
}

export const useUpdatePost = (postId: string) => {
    const t = useTranslations()
    return useToastMutation({
        mutationFn: async (input: PostUpdateInput) => unwrapActionResult(await runServerAction(() => updatePostAction(postId, input))),
        successMessage: t('community.toast.postUpdated'),
        toErrorMessage: (error) => translateError(t, error),
    })
}

/** Forgets the comments and likes of the deleted post instead of asking for them again, because they would answer 404. */
export const useDeletePost = () => {
    const t = useTranslations()
    const queryClient = useQueryClient()
    return useToastMutation({
        mutationFn: async (postId: string) => unwrapActionResult(await runServerAction(() => deletePostAction(postId))),
        successMessage: t('community.toast.postDeleted'),
        toErrorMessage: (error) => translateError(t, error),
        onSuccess: ({ id }) => {
            queryClient.removeQueries({ queryKey: COMMUNITY.COMMENTS(id) })
            queryClient.removeQueries({ queryKey: COMMUNITY.POST_LIKE(id) })
        },
    })
}

/**
 * Blocks a user and refreshes the comments, which no longer show that user.
 * @param options - pass `refetchType: 'none'` where the screen shows a post of that user and leaves it, because the post then answers 404
 */
export const useBlockUser = ({ refetchType }: { refetchType?: 'active' | 'none' } = {}) => {
    const t = useTranslations()
    return useToastMutation({
        mutationFn: async (userId: string) => unwrapActionResult(await runServerAction(() => blockUserAction(userId))),
        successMessage: t('community.toast.blocked'),
        toErrorMessage: (error) => translateError(t, error),
        invalidate: [COMMUNITY.ALL],
        refetchType,
    })
}

export const useUnblockUser = () => {
    const t = useTranslations()
    return useToastMutation({
        mutationFn: async (userId: string) => unwrapActionResult(await runServerAction(() => unblockUserAction(userId))),
        successMessage: t('community.toast.unblocked'),
        toErrorMessage: (error) => translateError(t, error),
        invalidate: [COMMUNITY.ALL],
    })
}
