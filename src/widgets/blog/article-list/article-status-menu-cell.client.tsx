'use client'

import { useQuery } from '@tanstack/react-query'
import type { FC } from 'react'
import { useViewer } from '@entities/auth/session.query'
import type { AdminPostCounts } from '@entities/post/post-admin.schema'
import { adminPostCountsQueryOptions } from '@entities/post/post.client'
import type { ArticleListQuery } from '@features/blog/article-list/article-list-query.type'
import { ArticleStatusMenu } from '@features/blog/article-list/article-status-menu.client'
import { PageBarEndCell } from '@features/blog/page-bar/page-bar-end-cell'

type ArticleStatusMenuCellProps = {
    query: ArticleListQuery
    serverCounts?: AdminPostCounts
}

export const ArticleStatusMenuCell: FC<ArticleStatusMenuCellProps> = ({ query, serverCounts }) => {
    const viewer = useViewer()

    const isAdmin = serverCounts !== undefined || viewer.status === 'admin'

    const { data: counts } = useQuery({ ...adminPostCountsQueryOptions(), enabled: isAdmin, initialData: serverCounts })

    if (!isAdmin) return null

    return (
        <PageBarEndCell position='last'>
            <ArticleStatusMenu query={query} counts={counts} />
        </PageBarEndCell>
    )
}
