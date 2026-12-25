import type { PostListItem } from '@entities/post/post.schema'
import { buildSiteNodes, getOwnerReference, getWebSiteReference, type JsonLdSiteSource } from '@features/blog/json-ld/site-json-ld'
import { getArticlePublishedAt } from '@features/blog/seo/article-metadata'
import { HOME_JSON_LD_POST_LIMIT, HOME_PATH, SITE_LANGUAGE } from '@features/blog/seo/seo.constant'
import { createArticlePath } from '@shared/blog/constants/article-path'
import { BLOG_DESCRIPTION, BLOG_NAME } from '@shared/blog/constants/owner'
import { getBlogUrl } from '@shared/blog/server/get-blog-url'
import { formatKstIso } from '@shared/lib/date'

export const buildHomeJsonLd = (recentPosts: readonly PostListItem[], siteSource: JsonLdSiteSource) => {
    const homeUrl = getBlogUrl(HOME_PATH)

    return [
        ...buildSiteNodes(siteSource),
        {
            '@type': 'Blog',
            '@id': `${homeUrl}/#blog`,
            'url': homeUrl,
            'name': BLOG_NAME,
            'description': BLOG_DESCRIPTION,
            'inLanguage': SITE_LANGUAGE,
            'isPartOf': getWebSiteReference(),
            'author': getOwnerReference(),
            'publisher': getOwnerReference(),
            'blogPost': recentPosts.slice(0, HOME_JSON_LD_POST_LIMIT).map((post) => {
                const url = getBlogUrl(createArticlePath(post.postId))

                return {
                    '@type': 'BlogPosting',
                    '@id': `${url}#post`,
                    'headline': post.title,
                    url,
                    'datePublished': formatKstIso(getArticlePublishedAt(post)),
                }
            }),
        },
    ]
}
