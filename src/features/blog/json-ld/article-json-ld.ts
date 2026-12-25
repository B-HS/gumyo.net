import type { CommentRecord } from '@entities/post-comment/post-comment.schema'
import type { PostDetailResponse } from '@entities/post/post.schema'
import {
    buildBreadcrumbNode,
    buildSiteNodes,
    getOwnerReference,
    getWebSiteReference,
    type JsonLdSiteSource,
} from '@features/blog/json-ld/site-json-ld'
import { getArticleModifiedAt, getArticlePublishedAt, toArticleDescription } from '@features/blog/seo/article-metadata'
import { buildArticleOgUrl } from '@features/blog/seo/og-image-url'
import { ARTICLE_LIST_BREADCRUMB, SITE_LANGUAGE } from '@features/blog/seo/seo.constant'
import { createArticlePath, createCategoryListPath } from '@shared/blog/constants/article-path'
import { getBlogUrl } from '@shared/blog/server/get-blog-url'
import { formatKstIso } from '@shared/lib/date'
import { createCommentNode } from '@shared/lib/seo/json-ld-nodes'

type ArticleJsonLdSource = {
    detail: Pick<PostDetailResponse, 'post'>
    comments: readonly Pick<CommentRecord, 'userName' | 'createdAt' | 'comment' | 'isHide'>[]
    siteSource: JsonLdSiteSource
}

const JSON_LD_IMAGE_VARIANTS = ['wide', 'standard', 'square'] as const
const WORD_SEPARATOR_PATTERN = /\s+/

export const buildArticleJsonLd = ({ detail: { post }, comments, siteSource }: ArticleJsonLdSource) => {
    const path = createArticlePath(post.postId)
    const articleUrl = getBlogUrl(path)
    const breadcrumbId = `${articleUrl}#breadcrumb`
    const publishedAt = getArticlePublishedAt(post)
    const words = post.description.split(WORD_SEPARATOR_PATTERN).filter(Boolean)

    return [
        {
            '@type': 'BlogPosting',
            '@id': `${articleUrl}#post`,
            'url': articleUrl,
            'mainEntityOfPage': { '@type': 'WebPage', '@id': articleUrl },
            'headline': post.title,
            'description': toArticleDescription(post.excerpt),
            'inLanguage': SITE_LANGUAGE,
            'image': JSON_LD_IMAGE_VARIANTS.map((variant) => buildArticleOgUrl(post, variant)),
            'datePublished': formatKstIso(publishedAt),
            'dateModified': formatKstIso(getArticleModifiedAt({ publishedAt, updatedAt: post.updatedAt })),
            'author': getOwnerReference(),
            'publisher': getOwnerReference(),
            'isPartOf': getWebSiteReference(),
            'breadcrumb': { '@id': breadcrumbId },
            ...(post.categoryName ? { articleSection: post.categoryName } : {}),
            'keywords': post.tags.map(({ tag }) => tag),
            'wordCount': words.length,
            'timeRequired': `PT${post.readingMinutes}M`,
            'commentCount': post.commentCount,
            'comment': comments
                .filter(({ isHide }) => !isHide)
                .map(({ comment, createdAt, userName }) =>
                    createCommentNode({ text: comment, datePublished: formatKstIso(createdAt), author: { name: userName } }),
                ),
        },
        buildBreadcrumbNode(breadcrumbId, [
            ARTICLE_LIST_BREADCRUMB.HOME,
            ARTICLE_LIST_BREADCRUMB.ARTICLE,
            ...(post.categoryId !== null && post.categoryName ? [{ name: post.categoryName, path: createCategoryListPath(post.categoryId) }] : []),
            { name: post.title, path },
        ]),
        ...buildSiteNodes(siteSource),
    ]
}
