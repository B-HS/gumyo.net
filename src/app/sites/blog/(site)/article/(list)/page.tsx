import type { Metadata } from 'next'
import { getSiteSettings } from '@entities/site-settings/site-settings'
import type { ArticleListSearchParams } from '@features/blog/article-list/article-list-query.type'
import { buildArticleListHref } from '@features/blog/article-list/build-article-list-href'
import { buildArticleListJsonLd } from '@features/blog/json-ld/article-list-json-ld'
import { buildArticleListMetadata } from '@features/blog/seo/article-list-metadata'
import { JsonLdScript } from '@shared/ui/json-ld-script'
import { ArticleListView } from '@widgets/blog/article-list/article-list-view'
import { type ArticleList, loadArticleList } from '@widgets/blog/article-list/load-article-list'

type ArticleListPageProps = { searchParams: Promise<ArticleListSearchParams> }

const toSeoSource = (list: ArticleList) => ({ ...list, canonicalPath: buildArticleListHref({ ...list.query, status: undefined }) })

export const generateMetadata = async ({ searchParams }: ArticleListPageProps): Promise<Metadata> => {
    const [list, siteSettings] = await Promise.all([loadArticleList(await searchParams), getSiteSettings()])

    return buildArticleListMetadata(toSeoSource(list), siteSettings)
}

const ArticleListPage = async ({ searchParams }: ArticleListPageProps) => {
    const [list, siteSettings] = await Promise.all([loadArticleList(await searchParams), getSiteSettings()])
    const jsonLd = buildArticleListJsonLd(toSeoSource(list), siteSettings)

    return (
        <>
            {jsonLd ? <JsonLdScript graph={jsonLd} /> : null}
            <ArticleListView list={list} />
        </>
    )
}

export default ArticleListPage
