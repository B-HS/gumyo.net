import 'server-only'
import { BoardIdSchema, CommentListSchema, MyBoardActivitySchema, PostListSchema, PostSchema } from '@entities/iidx-rank/board/board.dto'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { fetchIidxAsViewer, fetchIidxAsViewerOrNull, fetchIidxPublicOrNull } from '@shared/iidx-rank/api/iidx-server-request'

const POSTS_PATH = '/board/posts'

const postSchema = createApiDataSchema(PostSchema)

const getPostPath = (postId: string) => `${POSTS_PATH}/${postId}`

const isBoardId = (postId: string) => BoardIdSchema.safeParse(postId).success

export const getBoardPostList = (page: number) => fetchIidxAsViewer(POSTS_PATH, createApiDataSchema(PostListSchema), { page })

/** Reads a post as the current visitor. An id that no post can have gives `null` without a request, because the hub answers it with a 400. */
export const getBoardPost = async (postId: string) => (isBoardId(postId) ? fetchIidxAsViewerOrNull(getPostPath(postId), postSchema) : null)

/** Reads a post for its metadata, which must not depend on who is signed in. */
export const getPublicBoardPost = async (postId: string) => (isBoardId(postId) ? fetchIidxPublicOrNull(getPostPath(postId), postSchema) : null)

export const getBoardCommentList = (postId: string, page: number) =>
    fetchIidxAsViewerOrNull(`${getPostPath(postId)}/comments`, createApiDataSchema(CommentListSchema), { page })

export const getMyBoardActivity = () => fetchIidxAsViewer('/board/mine', createApiDataSchema(MyBoardActivitySchema))
