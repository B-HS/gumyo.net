import type { MessageRecord } from '@entities/blog-message/blog-message.schema'
import { buildSiteNodes, getOwnerReference, getWebSite, getWebSiteReference, type JsonLdSiteSource } from '@features/blog/json-ld/site-json-ld'
import { buildLogTitle } from '@features/blog/seo/log-metadata'
import { LOG_DESCRIPTION, SITE_LANGUAGE } from '@features/blog/seo/seo.constant'
import { createLogEntryId, createLogEntryPath, createLogPagePath } from '@shared/blog/constants/log-path'
import { OWNER_USER_ID } from '@shared/blog/constants/site'
import { getBlogUrl } from '@shared/blog/server/get-blog-url'
import { formatKstIso } from '@shared/lib/date'
import { createCollectionPageNode, createPersonNode } from '@shared/lib/seo/json-ld-nodes'

type LogJsonLdMessage = Pick<MessageRecord, 'id' | 'body' | 'createdAt' | 'deletedAt'> & {
    images: readonly { url: string }[]
    user: { id: string; name: string }
}

const createAuthor = ({ id, name }: LogJsonLdMessage['user']) => (id === OWNER_USER_ID ? getOwnerReference() : createPersonNode({ name }))

export const buildLogJsonLd = (content: readonly LogJsonLdMessage[], page: number, siteSource: JsonLdSiteSource) => {
    const url = getBlogUrl(createLogPagePath(page))

    return [
        createCollectionPageNode({
            '@id': `${url}#page`,
            url,
            'name': buildLogTitle(page),
            'description': LOG_DESCRIPTION,
            'inLanguage': SITE_LANGUAGE,
            'website': getWebSite(),
            'isPartOf': getWebSiteReference(),
            'author': getOwnerReference(),
            'hasPart': content
                .filter(({ deletedAt }) => deletedAt === null)
                .map(({ id, body, createdAt, images, user }) => ({
                    '@type': 'SocialMediaPosting',
                    '@id': getBlogUrl(createLogEntryPath(id)),
                    'url': `${url}#${createLogEntryId(id)}`,
                    'author': createAuthor(user),
                    'datePublished': formatKstIso(createdAt),
                    'text': body,
                    ...(images.length > 0 ? { image: images.map((image) => getBlogUrl(image.url)) } : {}),
                })),
        }),
        ...buildSiteNodes(siteSource),
    ]
}
