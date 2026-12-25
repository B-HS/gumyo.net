import type { Lang } from '@shared/trender/constants/article-filter'
import { parseFeed } from '@scripts/trender/feed'
import { extractBySelectors } from '@scripts/trender/html'
import { fetchText } from '@scripts/trender/http'
import type { CollectedItem, Provider } from '@scripts/trender/provider.type'
import { parsePublishedAt } from '@scripts/trender/published-at'

type FeedConfig = Pick<Provider, 'id' | 'name' | 'lang'> & { feedUrl: string }

const listFeed = async (feedUrl: string, lang: Lang) =>
    parseFeed(await fetchText(feedUrl), feedUrl).map<CollectedItem>(({ url, title, published, summary, content }) => ({
        url,
        titleOriginal: title,
        lang,
        publishedAt: parsePublishedAt(published, lang),
        summary,
        content,
    }))

/** Creates a provider whose feed carries the whole body. */
export const createFeedProvider = ({ id, name, lang, feedUrl }: FeedConfig): Provider => ({
    id,
    name,
    lang,
    list: async () => (await listFeed(feedUrl, lang)).map((item) => ({ ...item, content: item.content ?? item.summary })),
})

/** Creates a provider whose body is read from the article page. The body in the feed is ignored because it is cut short. */
export const createArticleProvider = ({
    id,
    name,
    lang,
    feedUrl,
    extractBody,
}: FeedConfig & { extractBody: (html: string) => string | null }): Provider => ({
    id,
    name,
    lang,
    list: async () => (await listFeed(feedUrl, lang)).map((item) => ({ ...item, content: null })),
    fetchBody: async ({ url }) => extractBody(await fetchText(url)),
})

/** Creates an article provider that finds the body with CSS selectors. */
export const createSelectorProvider = ({ selectors, ...config }: FeedConfig & { selectors: readonly string[] }) =>
    createArticleProvider({ ...config, extractBody: (html) => extractBySelectors(html, selectors) })
