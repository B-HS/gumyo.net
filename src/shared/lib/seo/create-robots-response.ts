import type { MetadataRoute } from 'next'
import { AI_TRAINING_CRAWLERS, AI_TRAINING_TOKENS } from '@shared/lib/seo/ai-training-crawler.constant'

type RobotsRule = Extract<MetadataRoute.Robots['rules'], unknown[]>[number]

const AI_TRAINING_RULE: RobotsRule = { userAgent: [...AI_TRAINING_CRAWLERS, ...AI_TRAINING_TOKENS], disallow: '/' }

const toList = <T>(value: T | T[] | undefined) => {
    if (value === undefined) return []
    return Array.isArray(value) ? value : [value]
}

const toLines = (name: string, value: string | string[] | undefined) => toList(value).map((item) => `${name}: ${item}`)

/** Every site turns away the crawlers that train AI models. */
export const createRobotsResponse = ({ rules, sitemap, host }: MetadataRoute.Robots) => {
    const groups = [...toList(rules), AI_TRAINING_RULE].map(({ userAgent, allow, disallow, crawlDelay }) => [
        ...toLines('User-Agent', userAgent ?? '*'),
        ...toLines('Allow', allow),
        ...toLines('Disallow', disallow),
        ...toLines('Crawl-delay', crawlDelay?.toString()),
    ])
    const footer = [...toLines('Host', host), ...toLines('Sitemap', sitemap)]
    const sections = [...groups, footer].filter((lines) => lines.length > 0).map((lines) => lines.join('\n'))

    return new Response(`${sections.join('\n\n')}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
