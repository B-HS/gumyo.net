import { connection } from 'next/server'
import type { FC } from 'react'
import { getArticles, getArticleSummary } from '@entities/trender/article/article'
import { loadScreenData } from '@entities/trender/load-screen-data'
import { ArticleFilterBar } from '@features/trender/article-filter-bar/article-filter-bar.client'
import { VendorTiles } from '@features/trender/vendor-tiles/vendor-tiles'
import { LANG_OPTIONS } from '@shared/trender/constants/article-filter'
import { PageBar } from '@shared/ui/page-bar'
import { Section } from '@shared/ui/section'
import { Timestamp } from '@shared/ui/timestamp'
import { HomeArticleSection } from '@widgets/trender/home/home-article-section'
import { ListFrame } from '@widgets/trender/list-frame/list-frame'
import { RefreshButton } from '@widgets/trender/refresh-button/refresh-button.client'
import { ScreenLoadError } from '@widgets/trender/screen-load-error/screen-load-error.client'

const ARTICLES_PER_LANG = 7

const HomePage: FC = async () => {
    await connection()
    const [sections, summaryResult] = await Promise.all([
        Promise.all(
            LANG_OPTIONS.map(async (lang) => {
                const result = await loadScreenData(() => getArticles({ lang: lang.value }, ARTICLES_PER_LANG))
                return { lang, articles: result.success ? result.data : null }
            }),
        ),
        loadScreenData(getArticleSummary),
    ])
    const summary = summaryResult.success ? summaryResult.data : null
    const hasData = summary !== null || sections.some(({ articles }) => articles !== null)
    const groupArticleIds = sections.flatMap(({ articles }) => articles?.map(({ id }) => id) ?? [])

    return (
        <>
            <PageBar title='홈' end={<RefreshButton target={{ type: 'articles' }} />}>
                {summary?.lastFetchedAt ? (
                    <p className='flex shrink-0 items-center gap-1.5 text-2xs whitespace-nowrap text-muted-foreground'>
                        마지막 수집 <Timestamp value={summary.lastFetchedAt} />
                    </p>
                ) : null}
            </PageBar>
            <ListFrame filters={<ArticleFilterBar path='/article' search={{}} />}>
                {hasData ? (
                    <>
                        <div className='grid gap-px border-b border-border bg-border bg-clip-padding lg:grid-cols-3'>
                            {sections.map(({ lang, articles }) => (
                                <HomeArticleSection key={lang.value} lang={lang} articles={articles} groupArticleIds={groupArticleIds} />
                            ))}
                        </div>
                        <Section
                            title='기업별 소식'
                            description={summary ? `최근 ${summary.days}일 기사 수` : undefined}
                            isDescriptionKept
                            className='border-b-0'>
                            {summary ? (
                                <VendorTiles vendorCounts={summary.vendorCounts} />
                            ) : (
                                <ScreenLoadError subject='article' variant='inline' className='border-b border-border' />
                            )}
                        </Section>
                    </>
                ) : (
                    <ScreenLoadError subject='article' />
                )}
            </ListFrame>
        </>
    )
}

export default HomePage
