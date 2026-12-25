import {
    BoardDeleteResultSchema,
    BoardIdSchema,
    type CommentCreateInput,
    CommentCreateInputSchema,
    CommentListSchema,
    CommentSchema,
    MyBoardActivitySchema,
    type PostCreateInput,
    PostCreateInputSchema,
    PostListSchema,
    PostSchema,
    type PostUpdateInput,
    PostUpdateInputSchema,
} from '@entities/iidx-rank/board/board.dto'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'

const POSTS_ENDPOINT = '/api/board/posts'
const COMMENTS_ENDPOINT = '/api/board/comments'
const MY_ACTIVITY_ENDPOINT = '/api/board/mine'

const getPostEndpoint = (postId: string) => `${POSTS_ENDPOINT}/${BoardIdSchema.parse(postId)}`
const getPostCommentsEndpoint = (postId: string) => `${getPostEndpoint(postId)}/comments`
const getPageQuery = (page: number) => `?page=${page}`

export const fetchBoardPosts = (page: number) => clientFetch(`${POSTS_ENDPOINT}${getPageQuery(page)}`, createApiDataSchema(PostListSchema))

export const fetchBoardPost = (postId: string) => clientFetch(getPostEndpoint(postId), createApiDataSchema(PostSchema))

export const fetchBoardComments = (postId: string, page: number) =>
    clientFetch(`${getPostCommentsEndpoint(postId)}${getPageQuery(page)}`, createApiDataSchema(CommentListSchema))

export const fetchMyBoardActivity = () => clientFetch(MY_ACTIVITY_ENDPOINT, createApiDataSchema(MyBoardActivitySchema))

export const createBoardPost = (input: PostCreateInput) =>
    clientFetch(POSTS_ENDPOINT, createApiDataSchema(PostSchema), { method: 'POST', body: PostCreateInputSchema.parse(input) })

export const updateBoardPost = (postId: string, input: PostUpdateInput) =>
    clientFetch(getPostEndpoint(postId), createApiDataSchema(PostSchema), { method: 'PATCH', body: PostUpdateInputSchema.parse(input) })

export const deleteBoardPost = (postId: string) =>
    clientFetch(getPostEndpoint(postId), createApiDataSchema(BoardDeleteResultSchema), { method: 'DELETE' })

export const createBoardComment = (postId: string, input: CommentCreateInput) =>
    clientFetch(getPostCommentsEndpoint(postId), createApiDataSchema(CommentSchema), { method: 'POST', body: CommentCreateInputSchema.parse(input) })

export const deleteBoardComment = (commentId: string) =>
    clientFetch(`${COMMENTS_ENDPOINT}/${BoardIdSchema.parse(commentId)}`, createApiDataSchema(BoardDeleteResultSchema), { method: 'DELETE' })
