import { load, type Cheerio } from 'cheerio'
import type { Element } from 'domhandler'
import { unwrapEscapedHtml } from '@shared/trender/lib/unwrap-escaped-html'

const FEED_ROOTS = ['rss', 'feed', 'rdf:RDF']

const readChild = (entry: Cheerio<Element>, name: string) => entry.children(name.replace(':', '\\:')).first()

const readText = (entry: Cheerio<Element>, names: readonly string[]) => {
    for (const name of names) {
        const child = readChild(entry, name)
        const text = (child.attr('type') === 'xhtml' ? load(child.html() ?? '', null, false).html() : child.text()).trim()
        if (text) return text
    }
    return null
}

const readBody = (entry: Cheerio<Element>, names: readonly string[]) => {
    const body = readText(entry, names)
    return body === null ? null : unwrapEscapedHtml(body).trim() || null
}

const readLink = (entry: Cheerio<Element>) => {
    const links = entry.children('link')
    const alternate = links.filter('[rel="alternate"], :not([rel])').first()
    const link = alternate.length > 0 ? alternate : links.first()
    return (link.attr('href') ?? link.text()).trim()
}

/**
 * Reads the entries of an RSS, Atom or RDF feed. Anything else, such as a block page in HTML, throws.
 * @param feedUrl - address of the feed, for its relative links
 */
export const parseFeed = (xml: string, feedUrl: string) => {
    const $ = load(xml, { xml: true })
    const rootName = $.root().children().first().prop('tagName')
    if (!FEED_ROOTS.some((name) => name.toUpperCase() === rootName?.toUpperCase())) throw new Error(`피드가 아니다: ${feedUrl}`)

    return $('item, entry')
        .toArray()
        .flatMap((element) => {
            const entry = $(element)
            const link = readLink(entry)
            if (!link || !URL.canParse(link, feedUrl)) return []

            return {
                url: URL.canParse(link) ? link : new URL(link, feedUrl).href,
                title: readText(entry, ['title']) ?? '',
                published: readText(entry, ['pubDate', 'published', 'dc:date', 'updated']),
                summary: readBody(entry, ['description', 'summary']),
                content: readBody(entry, ['content:encoded', 'content']),
            }
        })
}
