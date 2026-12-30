'use client'

import type { ComponentProps, FC } from 'react'
import { useViewer } from '@entities/auth/session.query'
import { useMarkArticleViewed, useMarks } from '@entities/trender/mark/mark.query'
import { ArticleRow } from '@features/trender/article-row/article-row'
import { BookmarkToggle } from '@widgets/trender/bookmark-toggle/bookmark-toggle.client'

export type ArticleRowItemProps = Pick<ComponentProps<typeof ArticleRow>, 'article' | 'headingTag'> &
    Pick<ComponentProps<typeof BookmarkToggle>, 'isBookmarkedByDefault'> & {
        /** Ids of every article in the same page or section. Rows with the same ids share one request. */
        groupArticleIds: readonly number[]
    }

export const ArticleRowItem: FC<ArticleRowItemProps> = ({ article, groupArticleIds, headingTag, isBookmarkedByDefault }) => {
    const { user } = useViewer()
    const markTargets = { articleIds: groupArticleIds }
    const { data: marks } = useMarks(user?.id ?? null, markTargets)
    const { mutate: markViewed } = useMarkArticleViewed()

    const isRead = marks?.viewedArticleIds.includes(article.id) ?? false

    const handleOpen = () => {
        if (user === null || isRead) return
        markViewed({ userId: user.id, articleId: article.id })
    }

    return (
        <ArticleRow
            article={article}
            headingTag={headingTag}
            isRead={isRead}
            onOpen={handleOpen}
            action={
                <BookmarkToggle
                    target={{ type: 'article', id: article.id }}
                    markTargets={markTargets}
                    rowTitle={article.title}
                    isBookmarkedByDefault={isBookmarkedByDefault}
                />
            }
        />
    )
}
