import { z } from 'zod'
import { fetchJson } from '@scripts/trender/http'
import type { Provider } from '@scripts/trender/provider.type'
import { parsePublishedAt } from '@scripts/trender/published-at'

const LANG = 'ja'
const MIN_STOCKS = 30
const ITEMS_PER_PAGE = 20

const qiitaItemsSchema = z.array(z.object({ title: z.string(), url: z.url(), created_at: z.string(), rendered_body: z.string() }))

export const createQiitaProvider = (tag: 'ai' | 'llm'): Provider => ({
    id: `qiita-${tag}`,
    name: `Qiita (${tag})`,
    lang: LANG,
    list: async () => {
        const query = encodeURIComponent(`tag:${tag} stocks:>${MIN_STOCKS}`)
        const items = await fetchJson(`https://qiita.com/api/v2/items?query=${query}&per_page=${ITEMS_PER_PAGE}`, qiitaItemsSchema)
        return items.map((item) => ({
            url: item.url,
            titleOriginal: item.title,
            lang: LANG,
            publishedAt: parsePublishedAt(item.created_at, LANG),
            summary: null,
            content: item.rendered_body || null,
        }))
    },
})
