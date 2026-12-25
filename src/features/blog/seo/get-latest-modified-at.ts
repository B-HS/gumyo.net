import { getArticleModifiedAt } from '@features/blog/seo/article-metadata'

type PublishedPost = { publishedAt: string; updatedAt: string }

export const getLatestModifiedAt = (posts: readonly PublishedPost[]) =>
    posts
        .map(getArticleModifiedAt)
        .toSorted((a, b) => Date.parse(a) - Date.parse(b))
        .at(-1)
