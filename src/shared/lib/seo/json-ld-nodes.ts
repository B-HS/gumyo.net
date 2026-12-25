import type { JsonLdNode } from '@shared/lib/seo/serialize-json-ld'

type ExtraFields = Record<string, unknown>
type WebSiteReference = { url: string; name: string }
type WebSiteInput = WebSiteReference & { inLanguage: string | readonly string[] } & ExtraFields
type ListedPage = { name: string; url: string }
type Person = { name: string; url?: string }
type PageFields = { url: string; website: WebSiteReference; description?: string; inLanguage?: string } & ExtraFields
type PageNodeInput = PageFields & { name: string }

type WebApplicationInput = {
    url: string
    name: string
    description: string
    applicationCategory: string
    operatingSystem: string
    author: ExtraFields
} & ExtraFields

const WEBSITE_FRAGMENT = '#website'
const FIRST_POSITION = 1
const FREE_OFFER = { '@type': 'Offer', 'price': 0, 'priceCurrency': 'USD' }

const createWebSiteReference = ({ url, name }: WebSiteReference) => ({
    '@type': 'WebSite',
    '@id': new URL(WEBSITE_FRAGMENT, url).toString(),
    name,
    url,
})

const createPageNode = (type: string, { url, website, description, inLanguage, ...fields }: PageFields): JsonLdNode => ({
    '@type': type,
    '@id': url,
    url,
    ...(description ? { description } : {}),
    ...(inLanguage ? { inLanguage } : {}),
    'isPartOf': createWebSiteReference(website),
    ...fields,
})

/**
 * Creates the WebSite node. As in every node of this file, URLs must be absolute and extra fields are spread last,
 * so a site can add fields or replace values such as `@id`, `isPartOf` and `offers`.
 */
export const createWebSiteNode = ({ url, name, ...fields }: WebSiteInput): JsonLdNode => ({ ...createWebSiteReference({ url, name }), ...fields })

export const createWebPageNode = (input: PageNodeInput) => createPageNode('WebPage', input)

/**
 * Creates a CollectionPage node. The item list is left out when `items` is not given.
 * @param input.startPosition - number of the first item, for a site that counts across pages
 */
export const createCollectionPageNode = ({
    items,
    startPosition = FIRST_POSITION,
    ...page
}: PageNodeInput & { items?: readonly ListedPage[]; startPosition?: number }) => {
    if (!items) return createPageNode('CollectionPage', page)

    const mainEntity = {
        '@type': 'ItemList',
        'numberOfItems': items.length,
        'itemListElement': items.map(({ name, url }, index) => ({ '@type': 'ListItem', 'position': startPosition + index, name, url })),
    }

    return createPageNode('CollectionPage', { mainEntity, ...page })
}

export const createProfilePageNode = ({ person, ...page }: PageFields & { name?: string; person: ExtraFields }) =>
    createPageNode('ProfilePage', { mainEntity: { '@type': 'Person', 'url': page.url, ...person }, ...page })

export const createBreadcrumbNode = ({ id, items }: { id?: string; items: readonly ListedPage[] }): JsonLdNode => ({
    '@type': 'BreadcrumbList',
    ...(id ? { '@id': id } : {}),
    'itemListElement': items.map(({ name, url }, index) => ({ '@type': 'ListItem', 'position': FIRST_POSITION + index, name, 'item': url })),
})

export const createPersonNode = ({ name, url, ...fields }: Person & ExtraFields): JsonLdNode => ({
    '@type': 'Person',
    name,
    ...(url ? { url } : {}),
    ...fields,
})

export const createCommentNode = ({ text, datePublished, author }: { text: string; datePublished: string; author: Person }): JsonLdNode => ({
    '@type': 'Comment',
    text,
    datePublished,
    'author': createPersonNode(author),
})

export const createWebApplicationNode = (fields: WebApplicationInput): JsonLdNode => ({ '@type': 'WebApplication', 'offers': FREE_OFFER, ...fields })
