import type { PostDetailView } from '@entities/trip/community/community.type'
import { getSiteConfig } from '@shared/constants/site'
import { createPersonNode } from '@shared/lib/seo/json-ld-nodes'
import type { JsonLdNode } from '@shared/lib/seo/serialize-json-ld'

const createArticleNode = (post: PostDetailView, url: string): JsonLdNode => {
    const { name, username } = post.author

    return {
        '@type': 'Article',
        'headline': post.title,
        'description': post.excerpt,
        'articleBody': post.excerpt,
        url,
        'datePublished': post.createdAt,
        'dateModified': post.updatedAt,
        'author': createPersonNode({ name, url: username ? new URL(`/u/${encodeURIComponent(username)}`, url).toString() : undefined }),
        'publisher': { '@type': 'Organization', 'name': getSiteConfig('trip').name, 'url': new URL('/', url).toString() },
        'mainEntityOfPage': { '@type': 'WebPage', '@id': url },
    }
}

const createQuestionPageNode = (post: PostDetailView, url: string): JsonLdNode => ({
    '@type': 'QAPage',
    'mainEntity': {
        '@type': 'Question',
        'name': post.title,
        'text': post.excerpt,
        'answerCount': post.commentCount,
        'dateCreated': post.createdAt,
        'author': createPersonNode({ name: post.author.name }),
    },
    url,
})

/**
 * Describes a post as an Article, or as a QAPage on a question board.
 * @param url - absolute address of the post on the trip site
 */
export const createPostJsonLd = (post: PostDetailView, url: string) => [
    post.boardKind === 'qna' ? createQuestionPageNode(post, url) : createArticleNode(post, url),
]
