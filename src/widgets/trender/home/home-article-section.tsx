import type { FC } from 'react'
import type { ArticleListItem } from '@entities/trender/article/article.schema'
import type { LANG_OPTIONS } from '@shared/trender/constants/article-filter'
import { createArticleHref } from '@shared/trender/lib/article-search'
import { EmptyState } from '@shared/ui/empty-state'
import { RowList } from '@shared/ui/row-list'
import { Section } from '@shared/ui/section'
import { SectionMoreLink } from '@shared/ui/section-more-link'
import { ArticleRowItem } from '@widgets/trender/article-row-item/article-row-item.client'
import { ScreenLoadError } from '@widgets/trender/screen-load-error/screen-load-error.client'

export type HomeArticleSectionProps = {
    lang: (typeof LANG_OPTIONS)[number]
    /** `null` means that the articles could not be read. */
    articles: readonly ArticleListItem[] | null
    /** Ids of the articles in every section of the screen, so that the sections share one request for the marks. */
    groupArticleIds: readonly number[]
}

export const HomeArticleSection: FC<HomeArticleSectionProps> = ({ lang: { value, label }, articles, groupArticleIds }) => {
    const title = `${label} 기사`
    const hasArticles = articles !== null && articles.length > 0

    return (
        <Section
            title={title}
            lang={hasArticles ? value : undefined}
            className='border-b-0'
            foot={<SectionMoreLink variant='foot' href={createArticleHref('/article', { lang: value })} label={`${title} 모두 보기`} />}>
            {articles === null ? <ScreenLoadError subject='article' variant='inline' /> : null}
            {articles?.length === 0 ? <EmptyState size='section' title='아직 수집된 기사가 없습니다' className='flex-1' /> : null}
            {hasArticles ? (
                <RowList label={title} hasClosingLine={false} className='@container/ledger'>
                    {articles.map((article) => (
                        <ArticleRowItem key={article.id} article={article} groupArticleIds={groupArticleIds} headingTag='h3' />
                    ))}
                </RowList>
            ) : null}
        </Section>
    )
}
