import { HydrationBoundary } from '@tanstack/react-query'
import type { Metadata } from 'next'
import type { FC } from 'react'
import { getArticleListState, getArticleSourceOptions } from '@entities/trender/article/article'
import { loadScreenData } from '@entities/trender/load-screen-data'
import { ArticleConditionBar } from '@features/trender/article-filter-bar/article-condition-bar'
import { ArticleFilterBar } from '@features/trender/article-filter-bar/article-filter-bar.client'
import { createArticleHref, parseArticleSearch, resolveSourceIds } from '@shared/trender/lib/article-search'
import { PageBar } from '@shared/ui/page-bar'
import { ArticleList } from '@widgets/trender/article-list/article-list.client'
import { ListFrame } from '@widgets/trender/list-frame/list-frame'
import { RefreshButton } from '@widgets/trender/refresh-button/refresh-button.client'
import { ScreenLoadError } from '@widgets/trender/screen-load-error/screen-load-error.client'

const PATH = '/article'

export const metadata: Metadata = { title: '기사' }

const ArticleListPage: FC<PageProps<'/sites/trender/article'>> = async ({ searchParams }) => {
    const requestedSearch = parseArticleSearch(await searchParams)
    const { lang, sourceIds: requestedIds } = requestedSearch
    const sourcesRequest = loadScreenData(() => getArticleSourceOptions(lang))

    const loadSearch = async () => {
        if (requestedIds.length === 0) return requestedSearch
        const result = await sourcesRequest
        return result.success ? { ...requestedSearch, sourceIds: resolveSourceIds(requestedIds, result.data) } : requestedSearch
    }
    const searchRequest = loadSearch()

    const [sourcesResult, search, listResult] = await Promise.all([
        sourcesRequest,
        searchRequest,
        loadScreenData(async () => getArticleListState(await searchRequest)),
    ])
    const sources = sourcesResult.success ? sourcesResult.data : null
    const resetHref = createArticleHref(PATH, { lang })
    const hasConditions = createArticleHref(PATH, search) !== resetHref

    return (
        <>
            <PageBar eyebrow='ARTICLES' title='기사' end={<RefreshButton target={{ type: 'articles' }} />} />
            <ListFrame
                filters={
                    <>
                        <ArticleFilterBar path={PATH} search={search} sources={sources} />
                        <ArticleConditionBar path={PATH} search={search} sources={sources} />
                    </>
                }>
                {listResult.success ? (
                    <HydrationBoundary state={listResult.data}>
                        <ArticleList filter={search} resetHref={hasConditions ? resetHref : undefined} />
                    </HydrationBoundary>
                ) : (
                    <ScreenLoadError subject='article' status={listResult.error.status} details={listResult.error.details} />
                )}
            </ListFrame>
        </>
    )
}

export default ArticleListPage
