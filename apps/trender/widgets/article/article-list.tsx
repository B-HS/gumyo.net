'use client'

import { Empty } from '@sharpening/core/components/empty'
import { Spinner } from '@sharpening/core/components/spinner'
import { useArticles } from '@entities/article/article.client'
import { ArticleRow } from '@features/article/article-row'
import { ROW_GRID } from '@lib/constants'
import { FC, useEffect, useRef } from 'react'

type ArticleListProps = {
    vendor: string
    q: string
    lang: string
    source: string
    period: string
}

export const ArticleList: FC<ArticleListProps> = ({ vendor, q, lang, source, period }) => {
    const sentinelRef = useRef<HTMLDivElement>(null)
    const { data, isLoading, hasNextPage, isFetchingNextPage, fetchNextPage } = useArticles({ vendor, q, lang, source, period })

    useEffect(() => {
        const el = sentinelRef.current
        if (!el) return
        const observer = new IntersectionObserver((entries) => {
            if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) fetchNextPage()
        })
        observer.observe(el)
        return () => observer.disconnect()
    }, [hasNextPage, isFetchingNextPage, fetchNextPage])

    if (isLoading)
        return (
            <div className='flex justify-center items-center min-h-40'>
                <Spinner />
            </div>
        )

    const items = data?.pages.flatMap((p) => p.items) ?? []
    if (items.length === 0) return <Empty title='조건에 맞는 기사가 없습니다' className='flex-1' />

    return (
        <>
            <section className={ROW_GRID}>
                {items.map((article) => (
                    <ArticleRow key={article.id} article={article} />
                ))}
            </section>
            <div ref={sentinelRef} className='flex h-10 items-center justify-center'>
                {isFetchingNextPage && <Spinner />}
            </div>
        </>
    )
}
