import { ExternalLink } from 'lucide-react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { getArticle } from '@entities/trender/article/article'
import { loadScreenData } from '@entities/trender/load-screen-data'
import { ArticleDocument } from '@features/trender/article-document/article-document'
import { ContentView } from '@features/trender/content-view/content-view'
import { parsePositiveInt } from '@shared/lib/parse-positive-int'
import { VENDOR_LABEL } from '@shared/trender/constants/vendor'
import { getHostname } from '@shared/trender/lib/source-label'
import { BarButton } from '@shared/ui/bar-button'
import { PageBar } from '@shared/ui/page-bar'
import { PageBarBack } from '@shared/ui/page-bar-back'
import { PageBarTrail } from '@shared/ui/page-bar-trail'
import { Timestamp } from '@shared/ui/timestamp'
import { ArticleMemoButton } from '@widgets/trender/article-memo-button/article-memo-button.client'
import { ArticleViewedMark } from '@widgets/trender/article-viewed-mark/article-viewed-mark.client'
import { BookmarkToggle } from '@widgets/trender/bookmark-toggle/bookmark-toggle.client'
import { RefreshButton } from '@widgets/trender/refresh-button/refresh-button.client'
import { ScreenLoadError } from '@widgets/trender/screen-load-error/screen-load-error.client'

type ArticlePageProps = { params: Promise<{ id: string }> }

const LIST_LABEL = '기사'
const LIST_PATH = '/article'

const loadArticle = cache(async (idParam: string) => {
    const articleId = parsePositiveInt(idParam)
    if (articleId === null) notFound()

    return loadScreenData(async () => (await getArticle(articleId)) ?? notFound())
})

export const generateMetadata = async ({ params }: ArticlePageProps): Promise<Metadata> => {
    const { id } = await params
    const result = await loadArticle(id)
    return { title: result.success ? result.data.title : LIST_LABEL }
}

const ArticlePage = async ({ params }: ArticlePageProps) => {
    const { id } = await params
    const result = await loadArticle(id)
    const article = result.success ? result.data : null

    return (
        <>
            <PageBar
                lead={<PageBarBack href={LIST_PATH} label='기사 목록' />}
                end={
                    article ? (
                        <>
                            <RefreshButton target={{ type: 'articles', id: article.id }} />
                            <BookmarkToggle target={{ type: 'article', id: article.id }} markTargets={{ articleIds: [article.id] }} />
                            <ArticleMemoButton article={article} />
                            <BarButton
                                label='원문 보기'
                                aria-label='원문 보기 (새 탭에서 열림)'
                                icon={<ExternalLink />}
                                isCollapsible
                                href={article.url}
                                target='_blank'
                                rel='noopener noreferrer'
                                linkComponent='a'
                            />
                        </>
                    ) : null
                }>
                <PageBarTrail
                    label='현재 위치'
                    items={[
                        { label: LIST_LABEL, href: LIST_PATH },
                        ...(article?.vendor ? [{ label: VENDOR_LABEL[article.vendor], href: `/vendor/${article.vendor}` }] : []),
                    ]}
                />
            </PageBar>
            {article ? (
                <ArticleDocument
                    title={article.title}
                    lang={article.lang}
                    badges={article.vendor ? <Badge variant='outline'>{VENDOR_LABEL[article.vendor]}</Badge> : null}
                    facts={
                        <>
                            <span className='min-w-0 wrap-anywhere'>{getHostname(article.url)}</span>
                            {article.publishedAt ? <Timestamp value={article.publishedAt} format='date' /> : null}
                        </>
                    }
                    keywords={article.keywords}>
                    <ArticleViewedMark articleId={article.id} />
                    <ContentView type='article' id={article.id} content={article.content} sourceUrl={article.url} />
                </ArticleDocument>
            ) : (
                <ScreenLoadError subject='article' headingTag='h1' />
            )}
        </>
    )
}

export default ArticlePage
