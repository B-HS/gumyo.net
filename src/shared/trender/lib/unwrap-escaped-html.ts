import { decodeHtmlEntities } from '@shared/lib/decode-html-entities'
import { looksLikeHtml } from '@shared/trender/lib/looks-like-html'

const CDATA_START = /^\s*<!\[CDATA\[/
const CDATA_END = /\]\]>\s*$/
const ESCAPED_TAG_START = '&lt;'

const stripCdata = (content: string) => content.replace(CDATA_START, '').replace(CDATA_END, '')

/** Restores an HTML body that a feed escaped twice. Escaped tags inside an HTML or Markdown body stay as written. */
export const unwrapEscapedHtml = (content: string) => {
    const body = stripCdata(content)
    if (!body.includes(ESCAPED_TAG_START) || looksLikeHtml(body)) return body

    const decodedBody = stripCdata(decodeHtmlEntities(body))
    return looksLikeHtml(decodedBody) ? decodedBody : body
}
