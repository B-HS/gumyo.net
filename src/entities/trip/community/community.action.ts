'use server'

import { commentPlaceSchema, postLikeSchema, savedBlockSchema, savedPostSchema } from '@entities/trip/community/community.schema'
import {
    commentCreateSchema,
    commentIdSchema,
    commentUpdateSchema,
    likeFlagSchema,
    postCreateSchema,
    postIdSchema,
    postUpdateSchema,
    userIdSchema,
    type CommentCreateInput,
    type PostCreateInput,
    type PostUpdateInput,
} from '@entities/trip/community/community.validate'
import { runTripAction } from '@entities/trip/trip/run-trip-action'
import { savedRowSchema } from '@entities/trip/trip/trip.schema'
import { revalidateSitePath } from '@shared/server/revalidate-site-path'

const BOARD_PAGE = '/[locale]/(shell)/boards/[key]'
const POST_PAGE = '/[locale]/(shell)/boards/[key]/[postId]'
const POSTS_PATH = '/posts'

const revalidateBoard = () => revalidateSitePath('trip', BOARD_PAGE, 'page')

const revalidatePost = () => revalidateSitePath('trip', POST_PAGE, 'page')

const createPostPath = (postId: string) => `${POSTS_PATH}/${postIdSchema.parse(postId)}`

const createBlockPath = (userId: string) => `/me/blocks/${encodeURIComponent(userIdSchema.parse(userId))}`

export const createPostAction = async (input: PostCreateInput) =>
    runTripAction({
        createRequest: () => ({ method: 'POST', path: POSTS_PATH, body: postCreateSchema.parse(input) }),
        schema: savedPostSchema,
        onSaved: revalidateBoard,
    })

export const updatePostAction = async (postId: string, input: PostUpdateInput) =>
    runTripAction({
        createRequest: () => ({ method: 'PATCH', path: createPostPath(postId), body: postUpdateSchema.parse(input) }),
        schema: savedPostSchema,
        onSaved: () => {
            revalidateBoard()
            revalidatePost()
        },
    })

export const deletePostAction = async (postId: string) =>
    runTripAction({
        createRequest: () => ({ method: 'DELETE', path: createPostPath(postId) }),
        schema: savedPostSchema,
        onSaved: revalidateBoard,
    })

export const togglePostLikeAction = async (postId: string, liked: boolean) =>
    runTripAction({
        createRequest: () => ({ method: 'PUT', path: `${createPostPath(postId)}/like`, body: { liked: likeFlagSchema.parse(liked) } }),
        schema: postLikeSchema,
    })

export const createCommentAction = async (postId: string, input: CommentCreateInput) =>
    runTripAction({
        createRequest: () => ({ method: 'POST', path: `${createPostPath(postId)}/comments`, body: commentCreateSchema.parse(input) }),
        schema: savedRowSchema,
    })

export const deleteCommentAction = async (commentId: string) =>
    runTripAction({
        createRequest: () => ({ method: 'DELETE', path: `/comments/${commentIdSchema.parse(commentId)}` }),
        schema: commentPlaceSchema,
        onSaved: revalidatePost,
    })

export const updateCommentAction = async (commentId: string, body: string) =>
    runTripAction({
        createRequest: () => ({
            method: 'PATCH',
            path: `/comments/${commentIdSchema.parse(commentId)}`,
            body: commentUpdateSchema.parse({ body }),
        }),
        schema: commentPlaceSchema,
        onSaved: revalidatePost,
    })

export const acceptCommentAction = async (postId: string, commentId: string) =>
    runTripAction({
        createRequest: () => ({
            method: 'PUT',
            path: `${createPostPath(postId)}/accepted-comment`,
            body: { commentId: commentIdSchema.parse(commentId) },
        }),
        schema: savedRowSchema,
        onSaved: revalidatePost,
    })

export const blockUserAction = async (blockedId: string) =>
    runTripAction({ createRequest: () => ({ method: 'PUT', path: createBlockPath(blockedId) }), schema: savedBlockSchema })

export const unblockUserAction = async (blockedId: string) =>
    runTripAction({ createRequest: () => ({ method: 'DELETE', path: createBlockPath(blockedId) }), schema: savedBlockSchema })
