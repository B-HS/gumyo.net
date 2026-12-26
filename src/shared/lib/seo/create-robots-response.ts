import type { MetadataRoute } from 'next'
import { AI_TRAINING_CRAWL_DELAY_SECONDS, AI_TRAINING_CRAWLERS } from '@shared/lib/seo/ai-training-crawler.constant'

const ANY_CRAWLER = '*'

const toList = <T>(value: T | T[] | undefined) => {
    if (value === undefined) return []
    return Array.isArray(value) ? value : [value]
}

const toLines = (name: string, value: string | string[] | undefined) => toList(value).map((item) => `${name}: ${item}`)

/** The crawlers that train AI models follow the common rules of every site at a slow pace. */
export const createRobotsResponse = ({ rules, sitemap, host }: MetadataRoute.Robots) => {
    const commonRules = toList(rules).filter(({ userAgent = ANY_CRAWLER }) => userAgent === ANY_CRAWLER)
    const aiTrainingRules = commonRules.map((rule) => ({
        ...rule,
        userAgent: AI_TRAINING_CRAWLERS,
        crawlDelay: AI_TRAINING_CRAWL_DELAY_SECONDS,
    }))
    const groups = [...toList(rules), ...aiTrainingRules].map(({ userAgent, allow, disallow, crawlDelay }) => [
        ...toLines('User-Agent', userAgent ?? ANY_CRAWLER),
        ...toLines('Allow', allow),
        ...toLines('Disallow', disallow),
        ...toLines('Crawl-delay', crawlDelay?.toString()),
    ])
    const footer = [...toLines('Host', host), ...toLines('Sitemap', sitemap)]
    const sections = [...groups, footer].filter((lines) => lines.length > 0).map((lines) => lines.join('\n'))

    return new Response(`${sections.join('\n\n')}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
