import { connection } from 'next/server'
import { getPostFeed } from '@entities/post/post'
import { toArticleDescription } from '@features/blog/seo/article-metadata'
import { getLatestModifiedAt } from '@features/blog/seo/get-latest-modified-at'
import { HOME_PATH, RSS_FEED_LIMIT, RSS_FEED_PATH, SITE_LANGUAGE } from '@features/blog/seo/seo.constant'
import { createArticlePath } from '@shared/blog/constants/article-path'
import { BLOG_DESCRIPTION, BLOG_NAME } from '@shared/blog/constants/owner'
import { getBlogUrl } from '@shared/blog/server/get-blog-url'
import { escapeMarkup } from '@shared/lib/escape-markup'

type FeedPost = Awaited<ReturnType<typeof getPostFeed>>[number]

const toRfc822 = (isoDate: string) => new Date(isoDate).toUTCString()

const toFeedItem = ({ postId, title, excerpt, categoryName, publishedAt }: FeedPost) => {
    const url = getBlogUrl(createArticlePath(postId))

    return [
        '<item>',
        `<title>${escapeMarkup(title)}</title>`,
        `<link>${url}</link>`,
        `<guid isPermaLink="true">${url}</guid>`,
        `<pubDate>${toRfc822(publishedAt)}</pubDate>`,
        categoryName ? `<category>${escapeMarkup(categoryName)}</category>` : '',
        `<description>${escapeMarkup(toArticleDescription(excerpt))}</description>`,
        '</item>',
    ].join('')
}

export const GET = async () => {
    await connection()

    const posts = await getPostFeed(RSS_FEED_LIMIT)
    const lastBuildDate = getLatestModifiedAt(posts)
    const xml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
        '<channel>',
        `<title>${escapeMarkup(BLOG_NAME)}</title>`,
        `<link>${getBlogUrl(HOME_PATH)}</link>`,
        `<description>${escapeMarkup(BLOG_DESCRIPTION)}</description>`,
        `<language>${SITE_LANGUAGE}</language>`,
        lastBuildDate ? `<lastBuildDate>${toRfc822(lastBuildDate)}</lastBuildDate>` : '',
        `<atom:link href="${getBlogUrl(RSS_FEED_PATH)}" rel="self" type="application/rss+xml"/>`,
        ...posts.map(toFeedItem),
        '</channel>',
        '</rss>',
    ].join('\n')

    return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } })
}
