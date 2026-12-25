import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { getServerSession } from '@entities/trip/auth/session.server'
import { COMMUNITY_RICH_TEXT_POLICY } from '@entities/trip/community/community-rich-text-policy'
import { getPostDetail } from '@entities/trip/community/community.cache'
import { prefetchComments, prefetchPostLike } from '@entities/trip/community/community.prefetch'
import { incrementPostView } from '@entities/trip/community/post.repository'
import { RichTextContent } from '@features/rich-text/rich-text-content'
import { createPostJsonLd } from '@features/trip/json-ld/post-json-ld'
import { isAuthor, type ContentViewer } from '@shared/lib/content-permission'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { getLocalizedUrl } from '@shared/lib/seo/localized-url'
import { getQueryClient } from '@shared/query/query-client'
import { getSiteOrigin } from '@shared/server/site-origin'
import { BOARDS_PATH } from '@shared/trip/constants/route'
import { JsonLdScript } from '@shared/ui/json-ld-script'
import { CommentsWidget } from '@widgets/trip/community/comments-widget'
import { PostDetailWidget } from '@widgets/trip/community/post-detail-widget'

type PostPageProps = PageProps<'/sites/trip/[locale]/boards/[key]/[postId]'>

const getPostPath = (key: string, postId: string) => `${BOARDS_PATH}/${encodeURIComponent(key)}/${encodeURIComponent(postId)}`

const readPost = async ({ params }: Pick<PostPageProps, 'params'>) => {
    const { key, postId } = await params
    const session = await getServerSession()
    const viewer: ContentViewer | null = session === null ? null : { id: session.user.id, role: session.user.role }
    const post = await getPostDetail(postId, viewer?.id ?? null)

    return { key, postId, viewer, post: post?.boardKey === key ? post : null }
}

export const generateMetadata = async ({ params }: Pick<PostPageProps, 'params'>) => {
    const [{ key, postId, post }, locale] = await Promise.all([readPost({ params }), getLocale()])
    const page = { locale, path: getPostPath(key, postId), openGraph: { type: 'article' } } as const
    if (post === null) {
        const t = await getTranslations('metadata.postNotFound')
        return createPageMetadata('trip', { ...page, title: t('title'), robots: NO_INDEX_ROBOTS })
    }

    return createPageMetadata('trip', { ...page, title: post.title, description: post.excerpt })
}

const PostPage: FC<PostPageProps> = async ({ params }) => {
    const [{ viewer, post }, locale] = await Promise.all([readPost({ params }), getLocale()])
    if (post === null) notFound()

    const viewerId = viewer?.id ?? null
    if (!isAuthor(viewer, post.author.id)) await incrementPostView(post.id)

    const { body, ...postView } = post
    const queryClient = getQueryClient()
    await Promise.all([prefetchComments(queryClient, post.id, viewerId), prefetchPostLike(queryClient, post.id, viewerId)])
    const url = getLocalizedUrl('trip', getPostPath(post.boardKey, post.id), { locale, origin: getSiteOrigin('trip') })

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <JsonLdScript graph={createPostJsonLd(postView, url)} />
            <PostDetailWidget post={postView} viewer={viewer} body={<RichTextContent content={body} policy={COMMUNITY_RICH_TEXT_POLICY} />}>
                <CommentsWidget post={postView} viewer={viewer} />
            </PostDetailWidget>
        </HydrationBoundary>
    )
}

export default PostPage
