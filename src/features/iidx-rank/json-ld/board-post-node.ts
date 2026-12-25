import type { Author, Comment, Post } from '@entities/iidx-rank/board/board.dto'
import { getBoardPostPathname } from '@entities/iidx-rank/board/board-page'
import { getRichTextSummary } from '@entities/iidx-rank/board/rich-text-summary'
import { getWebSiteReference } from '@features/iidx-rank/json-ld/website-reference'
import type { Locale } from '@shared/i18n/locale'
import { JSON_LD_TEXT_MAX_LENGTH } from '@shared/iidx-rank/constants/seo'
import { getProfilePathname } from '@shared/lib/profile-pathname'
import type { RichTextDocument } from '@shared/lib/rich-text/rich-text-document'
import { createCommentNode, createPersonNode, createWebPageNode } from '@shared/lib/seo/json-ld-nodes'
import { getAbsoluteUrl, getLocalizedUrl } from '@shared/lib/seo/localized-url'
import type { JsonLdNode } from '@shared/lib/seo/serialize-json-ld'
import { truncateText } from '@shared/lib/truncate-text'

export type BoardPostNodeInput = {
    locale: Locale
    post: Pick<Post, 'id' | 'title' | 'author' | 'commentCount' | 'createdAt' | 'updatedAt'>
    content: RichTextDocument | null
    comments: readonly Pick<Comment, 'author' | 'content' | 'createdAt'>[]
}

const COMMENT_ACTION = 'https://schema.org/CommentAction'
const ELLIPSIS = '…'

export const createBoardPostNode = ({ locale, post, content, comments }: BoardPostNodeInput): JsonLdNode => {
    const url = getLocalizedUrl('iidx-rank', getBoardPostPathname(post.id), { locale })
    const summary = getRichTextSummary(content)
    const text = truncateText(summary.text, JSON_LD_TEXT_MAX_LENGTH, { ellipsis: ELLIPSIS })
    const { isPartOf } = createWebPageNode({ url, name: post.title, website: getWebSiteReference(locale) })
    const toPerson = ({ name, handle, isPublic }: Author) => ({
        name,
        ...(isPublic ? { url: getLocalizedUrl('iidx-rank', getProfilePathname(handle), { locale }) } : {}),
    })

    return {
        '@type': 'DiscussionForumPosting',
        '@id': url,
        url,
        'mainEntityOfPage': { '@type': 'WebPage', '@id': url },
        'headline': post.title,
        ...(text ? { text } : {}),
        ...(summary.imageSource ? { image: getAbsoluteUrl('iidx-rank', summary.imageSource) } : {}),
        'datePublished': post.createdAt,
        'dateModified': post.updatedAt,
        'author': createPersonNode(toPerson(post.author)),
        'commentCount': post.commentCount,
        'interactionStatistic': {
            '@type': 'InteractionCounter',
            'interactionType': COMMENT_ACTION,
            'userInteractionCount': post.commentCount,
        },
        ...(comments.length > 0
            ? {
                  comment: comments.map(({ author, content: commentText, createdAt }) =>
                      createCommentNode({ text: commentText, datePublished: createdAt, author: toPerson(author) }),
                  ),
              }
            : {}),
        isPartOf,
    }
}
