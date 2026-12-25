import { z } from 'zod'
import { fetchJson } from '@scripts/trender/http'
import type { Provider } from '@scripts/trender/provider.type'
import { parsePublishedAt } from '@scripts/trender/published-at'

const LANG = 'ja'
const ZENN_ORIGIN = 'https://zenn.dev'

const zennListSchema = z.object({
    articles: z.array(z.object({ title: z.string(), path: z.string().startsWith('/'), published_at: z.string() })),
})

const zennDetailSchema = z.object({ article: z.object({ body_html: z.string().nullable() }) })

const readSlug = (url: string) => new URL(url).pathname.split('/').at(-1) ?? ''

export const createZennProvider = (topic: 'ai' | 'llm'): Provider => ({
    id: `zenn-${topic}`,
    name: `Zenn (${topic})`,
    lang: LANG,
    list: async () => {
        const { articles } = await fetchJson(`${ZENN_ORIGIN}/api/articles?topicname=${topic}&order=latest`, zennListSchema)
        return articles.map((article) => ({
            url: `${ZENN_ORIGIN}${article.path}`,
            titleOriginal: article.title,
            lang: LANG,
            publishedAt: parsePublishedAt(article.published_at, LANG),
            summary: null,
            content: null,
        }))
    },
    fetchBody: async ({ url }) => {
        const { article } = await fetchJson(`${ZENN_ORIGIN}/api/articles/${readSlug(url)}`, zennDetailSchema)
        return article.body_html
    },
})
