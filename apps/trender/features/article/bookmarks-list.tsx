'use client'

import { Empty } from '@sharpening/core/components/empty'
import type { FC } from 'react'
import { useFavoriteIds } from '@entities/article/article.client'
import type { ArticleListItem } from '@entities/article/article.repo'
import { ArticleRow } from '@features/article/article-row'
import { ROW_GRID } from '@lib/constants'

type BookmarksListProps = { initial: ArticleListItem[] }

export const BookmarksList: FC<BookmarksListProps> = ({ initial }) => {
    const { data: ids } = useFavoriteIds('article')
    const items = ids ? initial.filter(({ id }) => ids.includes(id)) : initial

    if (items.length === 0) return <Empty title='북마크한 기사가 없습니다' className='flex-1' />

    return (
        <section className={ROW_GRID}>
            {items.map((article) => (
                <ArticleRow key={article.id} article={article} />
            ))}
        </section>
    )
}
