import 'server-only'
import type { FC } from 'react'
import { getAdminCategoryList } from '@entities/category/category'
import { getAdminPostCounts, getAdminPostList } from '@entities/post/post-admin'
import { getAdminTagList } from '@entities/tag/tag'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { createListSearch } from '@shared/gumyo/lib/list-query'
import { getSiteOrigin } from '@shared/server/site-origin'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { POST_LIST_PATH, type PostListAddress } from '@widgets/gumyo/post-list/post-list-query'
import { PostTable } from '@widgets/gumyo/post-list/post-table.client'
import { PostToolbar } from '@widgets/gumyo/post-list/post-toolbar.client'

type PostListProps = {
    query: PostListAddress
    /** Whether the viewer has both `post:write` and `post:delete`, because the menu of a post offers both. */
    canManage: boolean
}

const PAGE_SIZE = 20

export const PostList: FC<PostListProps> = async ({ query, canManage }) => {
    const { q, status = 'all', ...filters } = query
    const [{ data: posts, pagination }, counts, categories, tags] = await Promise.all([
        getAdminPostList({ ...filters, keyword: q, status, limit: PAGE_SIZE }),
        getAdminPostCounts(),
        getAdminCategoryList(),
        getAdminTagList(),
    ])

    return (
        <ConsolePage
            title='글'
            scrollKey={createListSearch({ ...query, sort: undefined, order: undefined })}
            toolbar={<PostToolbar query={query} counts={counts} categories={categories} tags={tags} />}
            bottom={<ListFooter pathname={POST_LIST_PATH} query={query} pagination={pagination} />}>
            <PostTable query={query} posts={posts} totalPages={pagination.totalPages} blogOrigin={getSiteOrigin('blog')} canManage={canManage} />
        </ConsolePage>
    )
}
