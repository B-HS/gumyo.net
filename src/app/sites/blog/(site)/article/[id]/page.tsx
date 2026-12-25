import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { getCommentList } from '@entities/post-comment/post-comment'
import { getPostDetail } from '@entities/post/post'
import { getSiteSettings } from '@entities/site-settings/site-settings'
import { buildArticleJsonLd } from '@features/blog/json-ld/article-json-ld'
import { buildArticleMetadata } from '@features/blog/seo/article-metadata'
import { parsePositiveInt } from '@shared/lib/parse-positive-int'
import { JsonLdScript } from '@shared/ui/json-ld-script'
import { SiteMain } from '@shared/ui/site-main'
import { PostDetailView } from '@widgets/blog/post-detail/post-detail'
import { POST_DETAIL_PAGE_ID } from '@widgets/blog/post-detail/post-detail-layout.constant'
import { PostViewBeacon } from '@widgets/blog/post-detail/post-view-beacon.client'

export const revalidate = 300
export const dynamic = 'error'

type ArticleDetailPageProps = PageProps<'/sites/blog/article/[id]'>

const loadPostDetail = async (params: ArticleDetailPageProps['params']) => {
    const postId = parsePositiveInt((await params).id)
    if (postId === null) notFound()

    return (await getPostDetail(postId)) ?? notFound()
}

export const generateMetadata = async ({ params }: ArticleDetailPageProps) => buildArticleMetadata(await loadPostDetail(params))

const ArticleDetailPage: FC<ArticleDetailPageProps> = async ({ params }) => {
    const detail = await loadPostDetail(params)
    const { postId } = detail.post
    const [comments, siteSource] = await Promise.all([getCommentList(postId), getSiteSettings()])

    return (
        <SiteMain data-page={POST_DETAIL_PAGE_ID}>
            <JsonLdScript graph={buildArticleJsonLd({ detail, comments, siteSource })} />
            <PostDetailView detail={detail} comments={comments} />
            <PostViewBeacon postId={postId} />
        </SiteMain>
    )
}

export default ArticleDetailPage
