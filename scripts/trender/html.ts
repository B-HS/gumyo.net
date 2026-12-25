import { load } from 'cheerio'
import { z } from 'zod'
import { looksLikeHtml } from '@shared/trender/lib/looks-like-html'

const HASH_PREFIX = '#'
const BODY_TAG = /<\/?(?:p|h2|h3|figure|pre|ul|img)\b/i
const URL_ATTRIBUTES = [
    { selector: 'a[href]', name: 'href' },
    { selector: 'img[src]', name: 'src' },
] as const

const nuxtPayloadSchema = z.array(z.unknown())

/** Gives the longest body among the selectors, without scripts and styles. `null` when no element has text. */
export const extractBySelectors = (html: string, selectors: readonly string[]) => {
    const $ = load(html)
    $('script, style, noscript, iframe').remove()

    const longest = selectors
        .flatMap((selector) => $(selector).toArray())
        .map((element) => ({ element, length: $(element).text().trim().length }))
        .reduce<{ element: Parameters<typeof $>[0]; length: number } | null>(
            (best, candidate) => (candidate.length > (best?.length ?? 0) ? candidate : best),
            null,
        )
    return longest ? ($(longest.element).html()?.trim() ?? null) : null
}

/** Gives the longest HTML text in the data that a Nuxt page embeds. `null` when the page has no such text. */
export const extractNuxtBody = (html: string) => {
    const payload = load(html)('#__NUXT_DATA__').text()
    if (!payload) return null

    return nuxtPayloadSchema
        .parse(JSON.parse(payload))
        .filter((value) => typeof value === 'string')
        .filter((value) => BODY_TAG.test(value))
        .reduce<string | null>((best, body) => (body.length > (best?.length ?? 0) ? body : best), null)
}

/** Makes the links and images of an HTML body absolute. In-page links and a Markdown body stay as written. */
export const resolveHtmlUrls = (content: string, baseUrl: string) => {
    if (!looksLikeHtml(content)) return content

    const $ = load(content, null, false)
    for (const { selector, name } of URL_ATTRIBUTES) {
        $(selector).each((_, element) => {
            const value = $(element).attr(name)?.trim() ?? ''
            if (value && !value.startsWith(HASH_PREFIX) && URL.canParse(value, baseUrl)) $(element).attr(name, new URL(value, baseUrl).href)
        })
    }
    return $.html()
}
