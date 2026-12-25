'use server'

import { z } from 'zod'
import { requireUser } from '@entities/trip/auth/session.server'
import { blockUser, unblockUser } from '@entities/trip/community/block.repository'
import { acceptComment, createComment, deleteComment } from '@entities/trip/community/comment.repository'
import {
    assertCommentAccept,
    assertCommentManage,
    assertPostEdit,
    assertPostManage,
    assertTripAttachable,
} from '@entities/trip/community/community.access'
import {
    commentCreateSchema,
    commentIdSchema,
    likeFlagSchema,
    postCreateSchema,
    postIdSchema,
    postUpdateSchema,
    type CommentCreateInput,
    type PostCreateInput,
    type PostUpdateInput,
} from '@entities/trip/community/community.validate'
import { setPostLike } from '@entities/trip/community/post-like.repository'
import { createPost, deletePost, updatePost } from '@entities/trip/community/post.repository'
import { ApiError } from '@shared/api/api-error'
import { runAction } from '@shared/api/run-action'
import { revalidateSitePath } from '@shared/server/revalidate-site-path'
import type { MessageKey } from '@shared/trip/lib/message-key'

const BOARD_PAGE = '/[locale]/(shell)/boards/[key]'
const POST_PAGE = '/[locale]/(shell)/boards/[key]/[postId]'
const USER_ID_MAX_LENGTH = 36
const CANNOT_BLOCK_SELF = 'error.cannotBlockSelf' satisfies MessageKey

const userIdSchema = z.string().min(1).max(USER_ID_MAX_LENGTH)

const revalidateBoard = () => revalidateSitePath('trip', BOARD_PAGE, 'page')

const revalidatePost = () => revalidateSitePath('trip', POST_PAGE, 'page')

export const createPostAction = async (input: PostCreateInput) =>
    runAction(async () => {
        const user = await requireUser()
        const values = postCreateSchema.parse(input)
        if (values.tripId !== null) await assertTripAttachable(values.tripId, user)
        const { id } = await createPost(user.id, values)
        revalidateBoard()

        return { id, boardKey: values.boardKey }
    })

export const updatePostAction = async (postId: string, input: PostUpdateInput) =>
    runAction(async () => {
        const user = await requireUser()
        const id = postIdSchema.parse(postId)
        const { boardKey } = await assertPostEdit(id, user)
        const values = postUpdateSchema.parse(input)
        if (values.tripId !== null) await assertTripAttachable(values.tripId, user)
        await updatePost(id, values)
        revalidateBoard()
        revalidatePost()

        return { id, boardKey }
    })

export const deletePostAction = async (postId: string) =>
    runAction(async () => {
        const user = await requireUser()
        const id = postIdSchema.parse(postId)
        const { boardKey } = await assertPostManage(id, user)
        await deletePost(id)
        revalidateBoard()

        return { id, boardKey }
    })

export const togglePostLikeAction = async (postId: string, liked: boolean) =>
    runAction(async () => {
        const user = await requireUser()

        return setPostLike(postIdSchema.parse(postId), user.id, likeFlagSchema.parse(liked))
    })

export const createCommentAction = async (postId: string, input: CommentCreateInput) =>
    runAction(async () => {
        const user = await requireUser()

        return createComment(postIdSchema.parse(postId), user.id, commentCreateSchema.parse(input))
    })

export const deleteCommentAction = async (commentId: string) =>
    runAction(async () => {
        const user = await requireUser()
        const id = commentIdSchema.parse(commentId)
        await assertCommentManage(id, user)
        const deleted = await deleteComment(id)
        revalidatePost()

        return deleted
    })

export const acceptCommentAction = async (postId: string, commentId: string) =>
    runAction(async () => {
        const user = await requireUser()
        const targetPostId = postIdSchema.parse(postId)
        const id = commentIdSchema.parse(commentId)
        await assertCommentAccept(targetPostId, id, user)
        const accepted = await acceptComment(targetPostId, id)
        revalidatePost()

        return accepted
    })

export const blockUserAction = async (blockedId: string) =>
    runAction(async () => {
        const user = await requireUser()
        const id = userIdSchema.parse(blockedId)
        if (id === user.id) throw new ApiError('VALIDATION_ERROR', CANNOT_BLOCK_SELF)

        return blockUser(user.id, id)
    })

export const unblockUserAction = async (blockedId: string) =>
    runAction(async () => {
        const user = await requireUser()

        return unblockUser(user.id, userIdSchema.parse(blockedId))
    })
