import type { PostDetail, PostDetailResponse } from '@entities/post/post.schema'
import { buildArticleOgAlt, buildArticleOgUrl } from '@features/blog/seo/og-image-url'
import { ARTICLE_DESCRIPTION_MAX_LENGTH, ARTICLE_MARKDOWN_SUFFIX, HOME_PATH, RSS_ALTERNATE_TYPE } from '@features/blog/seo/seo.constant'
import { createArticlePath } from '@shared/blog/constants/article-path'
import { getBlogUrl } from '@shared/blog/server/get-blog-url'
import { OG_IMAGE_SIZE } from '@shared/lib/og/og-image-size.constant'
import { createPageMetadata } from '@shared/lib/seo/create-page-metadata'
import { truncateText } from '@shared/lib/truncate-text'

const ELLIPSIS = '…'

export const getArticlePublishedAt = (post: Pick<PostDetail, 'publishedAt' | 'createdAt'>) => post.publishedAt ?? post.createdAt

export const getArticleModifiedAt = ({ publishedAt, updatedAt }: { publishedAt: string; updatedAt: string }) =>
    Date.parse(updatedAt) > Date.parse(publishedAt) ? updatedAt : publishedAt

export const toArticleDescription = (excerpt: string) => truncateText(excerpt, ARTICLE_DESCRIPTION_MAX_LENGTH, { ellipsis: ELLIPSIS })

export const buildArticleMetadata = ({ post }: Pick<PostDetailResponse, 'post'>) => {
    const path = createArticlePath(post.postId)
    const publishedAt = getArticlePublishedAt(post)

    return createPageMetadata('blog', {
        path,
        title: post.title,
        description: toArticleDescription(post.excerpt),
        image: { url: buildArticleOgUrl(post, 'card'), ...OG_IMAGE_SIZE.card, alt: buildArticleOgAlt(post) },
        types: { ...RSS_ALTERNATE_TYPE, 'text/markdown': `${path}${ARTICLE_MARKDOWN_SUFFIX}` },
        openGraph: {
            type: 'article',
            publishedTime: new Date(publishedAt).toISOString(),
            modifiedTime: new Date(getArticleModifiedAt({ publishedAt, updatedAt: post.updatedAt })).toISOString(),
            authors: [getBlogUrl(HOME_PATH)],
            section: post.categoryName ?? undefined,
            tags: post.tags.map(({ tag }) => tag),
        },
    })
}
