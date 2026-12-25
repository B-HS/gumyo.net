import { connection } from 'next/server'
import { getPostFeed } from '@entities/post/post'
import { getSiteSettings } from '@entities/site-settings/site-settings'
import { toArticleDescription } from '@features/blog/seo/article-metadata'
import { ARTICLE_MARKDOWN_SUFFIX, PUBLIC_POST_FEED_LIMIT, RSS_FEED_PATH } from '@features/blog/seo/seo.constant'
import { createArticlePath } from '@shared/blog/constants/article-path'
import { LOG_PATH } from '@shared/blog/constants/log-path'
import { BLOG_DESCRIPTION, BLOG_NAME } from '@shared/blog/constants/owner'
import { getBlogUrl } from '@shared/blog/server/get-blog-url'
import { createLlmsTxtResponse } from '@shared/lib/seo/create-llms-txt-response'

export const GET = async () => {
    await connection()

    const [posts, { profile, about }] = await Promise.all([getPostFeed(PUBLIC_POST_FEED_LIMIT), getSiteSettings()])

    return createLlmsTxtResponse({
        title: BLOG_NAME,
        summary: `${BLOG_DESCRIPTION}. ${profile.name}(${profile.handle}) 의 개발 블로그입니다. 모든 글은 한국어이고, 각 글은 주소 뒤에 ${ARTICLE_MARKDOWN_SUFFIX} 를 붙이면 마크다운 원문으로 받을 수 있습니다.`,
        sections: [
            {
                heading: '글',
                links: posts.map(({ postId, title, excerpt }) => {
                    const href = getBlogUrl(createArticlePath(postId))

                    return { label: title, href, description: `${toArticleDescription(excerpt)} (마크다운: ${href}${ARTICLE_MARKDOWN_SUFFIX})` }
                }),
            },
            {
                heading: '소개',
                links: [
                    ...about.map(({ label, href }) => ({ label, href })),
                    { label: '로그', href: getBlogUrl(LOG_PATH), description: '짧은 기록' },
                    { label: 'RSS', href: getBlogUrl(RSS_FEED_PATH) },
                ],
            },
        ],
    })
}
