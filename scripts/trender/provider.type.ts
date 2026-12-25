import type { Lang } from '@shared/trender/constants/article-filter'

export type CollectedItem = {
    url: string
    titleOriginal: string
    lang: Lang
    publishedAt: string | null
    summary: string | null
    content: string | null
}

export type Provider = {
    id: string
    name: string
    lang: Lang
    list: () => Promise<CollectedItem[]>
    fetchBody?: (item: CollectedItem) => Promise<string | null>
}
