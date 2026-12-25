import 'server-only'
import type { FC } from 'react'
import { userDetailQueryOptions } from '@entities/gumyo/user/user.query'
import { getAdminCommentList } from '@entities/post-comment/post-comment'
import { getPostEditorState } from '@entities/post/post-admin'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { getSiteOrigin } from '@shared/server/site-origin'
import { getPostTitle, MISSING_POST_TEXT } from '@widgets/gumyo/comment-list/comment-label'
import { CommentTable, type CommentTableProps } from '@widgets/gumyo/comment-list/comment-table.client'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

type CommentListProps = Pick<CommentTableProps, 'query' | 'canManage' | 'canReadPosts' | 'canListUsers' | 'canOpenUsers'>

const UNKNOWN_POST_TEXT = '고른 글'

/** The title is read from the post, so that it is known even when no comment matches. */
const readChosenTitle = async (postId: number | undefined, canReadPosts: boolean) => {
    if (postId === undefined) return null
    if (!canReadPosts) return UNKNOWN_POST_TEXT

    const state = await getPostEditorState(postId)
    return state === null ? MISSING_POST_TEXT : getPostTitle(state.post.title)
}

export const CommentList: FC<CommentListProps> = async ({ query, canManage, canReadPosts, canListUsers, canOpenUsers }) => {
    const { q, ...conditions } = query
    const [{ data, pagination }, chosenTitle] = await Promise.all([
        getAdminCommentList({ ...conditions, keyword: q }),
        readChosenTitle(query.postId, canReadPosts),
    ])

    return (
        <PrefetchQueries
            load={async (queryClient) => {
                if (query.userId && canOpenUsers) await queryClient.prefetchQuery(userDetailQueryOptions(query.userId, fetchAsViewer))
            }}>
            <CommentTable
                query={query}
                comments={data}
                pagination={pagination}
                chosenTitle={chosenTitle}
                blogOrigin={getSiteOrigin('blog')}
                canManage={canManage}
                canReadPosts={canReadPosts}
                canListUsers={canListUsers}
                canOpenUsers={canOpenUsers}
            />
        </PrefetchQueries>
    )
}
