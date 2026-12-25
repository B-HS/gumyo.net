'use client'

import type { FC } from 'react'
import { useViewer } from '@entities/auth/session.query'
import type { PostDetail } from '@entities/post/post.schema'
import { PageBarEndCell } from '@features/blog/page-bar/page-bar-end-cell'
import { PostEditLink } from '@features/blog/post/post-edit-link'
import { ARTICLE_LIST_PATH, createPreviewPath } from '@shared/blog/constants/article-path'
import { PostAdminMenu } from '@widgets/post/post-admin-menu.client'

export type PostDetailAdminCellsProps = {
    post: Pick<PostDetail, 'postId' | 'isNotice' | 'isComment' | 'isHide' | 'commentCount'>
}

export const PostDetailAdminCells: FC<PostDetailAdminCellsProps> = ({ post }) => {
    const { postId, isNotice, isComment, isHide, commentCount } = post
    const { status } = useViewer()

    if (status !== 'admin') return null

    return (
        <>
            <PageBarEndCell position='second-last'>
                <PostAdminMenu
                    postId={postId}
                    initialFlags={{ isNotice, isComment, isHide }}
                    commentCount={commentCount}
                    deletedRedirectPath={ARTICLE_LIST_PATH}
                    hiddenRedirectPath={createPreviewPath(postId)}
                />
            </PageBarEndCell>
            <PageBarEndCell position='last'>
                <PostEditLink postId={postId} />
            </PageBarEndCell>
        </>
    )
}
