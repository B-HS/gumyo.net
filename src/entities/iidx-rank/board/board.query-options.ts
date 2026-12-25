import { queryOptions } from '@tanstack/react-query'
import type { CommentList, MyBoardActivity, Post, PostList } from '@entities/iidx-rank/board/board.dto'
import { fetchBoardComments, fetchBoardPost, fetchBoardPosts, fetchMyBoardActivity } from '@entities/iidx-rank/board/board.api'
import { IIDX_QUERY_KEY } from '@shared/iidx-rank/query/query-key'

export const boardPostsQueryOptions = (page: number, queryFn: () => Promise<PostList> = () => fetchBoardPosts(page)) =>
    queryOptions({ queryKey: IIDX_QUERY_KEY.BOARD.POSTS({ page }), queryFn })

export const boardPostQueryOptions = (postId: string, queryFn: () => Promise<Post> = () => fetchBoardPost(postId)) =>
    queryOptions({ queryKey: IIDX_QUERY_KEY.BOARD.POST(postId), queryFn })

export const boardCommentsQueryOptions = (
    postId: string,
    page: number,
    queryFn: () => Promise<CommentList> = () => fetchBoardComments(postId, page),
) =>
    queryOptions({
        queryKey: IIDX_QUERY_KEY.BOARD.COMMENTS(postId, page),
        queryFn,
    })

export const myBoardActivityQueryOptions = (queryFn: () => Promise<MyBoardActivity> = fetchMyBoardActivity) =>
    queryOptions({ queryKey: IIDX_QUERY_KEY.BOARD.MINE, queryFn })
