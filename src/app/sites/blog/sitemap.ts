import type { MetadataRoute } from 'next'
import { connection } from 'next/server'
import { getMessagePage } from '@entities/blog-message/blog-message'
import { getCategoryList } from '@entities/category/category'
import { getPostFeed } from '@entities/post/post'
import { getArticleModifiedAt } from '@features/blog/seo/article-metadata'
import { getLatestModifiedAt } from '@features/blog/seo/get-latest-modified-at'
import { HOME_PATH, PUBLIC_POST_FEED_LIMIT } from '@features/blog/seo/seo.constant'
import { ARTICLE_LIST_PATH, createArticlePath, createCategoryListPath } from '@shared/blog/constants/article-path'
import { createLogPagePath, LOG_FIRST_PAGE, LOG_PATH } from '@shared/blog/constants/log-path'
import { OWNER_USER_ID } from '@shared/blog/constants/site'
import { createSitemapEntries } from '@shared/lib/seo/create-sitemap-entries'

const SECOND_LOG_PAGE = LOG_FIRST_PAGE + 1

const sitemap = async (): Promise<MetadataRoute.Sitemap> => {
    await connection()

    const [posts, categories, logPage] = await Promise.all([
        getPostFeed(PUBLIC_POST_FEED_LIMIT),
        getCategoryList(),
        getMessagePage(OWNER_USER_ID, LOG_FIRST_PAGE),
    ])
    const latestModifiedAt = getLatestModifiedAt(posts)
    const logPageNumbers = Array.from({ length: Math.max(logPage.totalPages - LOG_FIRST_PAGE, 0) }, (_, index) => index + SECOND_LOG_PAGE)

    return [
        ...createSitemapEntries('blog', HOME_PATH, { lastModified: latestModifiedAt }),
        ...createSitemapEntries('blog', ARTICLE_LIST_PATH, { lastModified: latestModifiedAt }),
        ...createSitemapEntries('blog', LOG_PATH, { lastModified: logPage.content[0]?.createdAt }),
        ...logPageNumbers.flatMap((page) => createSitemapEntries('blog', createLogPagePath(page))),
        ...categories
            .filter(({ postCount }) => postCount > 0)
            .flatMap(({ categoryId }) => createSitemapEntries('blog', createCategoryListPath(categoryId))),
        ...posts.flatMap((post) => createSitemapEntries('blog', createArticlePath(post.postId), { lastModified: getArticleModifiedAt(post) })),
    ]
}

export default sitemap
