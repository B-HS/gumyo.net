import type { FC } from 'react'
import type { PostDetail } from '@entities/post/post.schema'
import { BlogPageBar } from '@features/blog/page-bar/blog-page-bar'
import { ARTICLE_LIST_PATH, createCategoryListPath } from '@shared/blog/constants/article-path'
import { PageBarBack } from '@shared/ui/page-bar-back'
import { PageBarTrail } from '@shared/ui/page-bar-trail'
import { PostDetailAdminCells } from '@widgets/blog/post-detail/post-detail-admin-cells.client'

export type PostDetailPageBarProps = {
    post: Pick<PostDetail, 'postId' | 'categoryId' | 'categoryName' | 'isNotice' | 'isComment' | 'isHide' | 'commentCount'>
}

export const PostDetailPageBar: FC<PostDetailPageBarProps> = ({ post }) => {
    const { postId, categoryId, categoryName, isNotice, isComment, isHide, commentCount } = post
    const categoryItems = categoryId !== null && categoryName ? [{ label: categoryName, href: createCategoryListPath(categoryId) }] : []

    return (
        <BlogPageBar
            lead={<PageBarBack href={ARTICLE_LIST_PATH} label='글 목록' />}
            endSlot={<PostDetailAdminCells post={{ postId, isNotice, isComment, isHide, commentCount }} />}>
            <PageBarTrail label='위치' items={[{ label: '글', href: ARTICLE_LIST_PATH }, ...categoryItems]} />
        </BlogPageBar>
    )
}
