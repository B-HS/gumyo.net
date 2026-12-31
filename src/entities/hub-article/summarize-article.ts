import type { Nodes } from 'hast'
import rehypeParse from 'rehype-parse'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { unified } from 'unified'
import { looksLikeHtml } from '@shared/lib/looks-like-html'
import { truncateText } from '@shared/lib/truncate-text'
import { unwrapEscapedHtml } from '@shared/lib/unwrap-escaped-html'

const MAX_LENGTH = 200
const ELLIPSIS = '…'
/** What is no sentence. A heading says what comes next, and that is not in the summary. */
const SKIPPED: readonly string[] = 'head script style noscript template svg pre table figcaption button h1 h2 h3 h4 h5 h6'.split(' ')
const INLINE: readonly string[] = 'a abbr b code del em i ins kbd mark s small span strong sub sup u'.split(' ')

const markdown = unified().use(remarkParse).use(remarkGfm).use(remarkRehype)
const html = unified().use(rehypeParse, { fragment: true })

const readSentences = (node: Nodes): string => {
    if (node.type === 'text') return node.value
    if (!('children' in node)) return ''
    if (node.type === 'element' && SKIPPED.includes(node.tagName)) return ''
    const text = node.children.map(readSentences).join('')
    return node.type === 'element' && INLINE.includes(node.tagName) ? text : ` ${text} `
}

/** The beginning of an article without its headings, code and tables, or `null` if there is nothing to read. */
export const summarizeArticle = (content: string | null) => {
    if (content === null) return null
    const body = unwrapEscapedHtml(content)
    const root = looksLikeHtml(body) ? html.parse(body) : markdown.runSync(markdown.parse(body))
    return truncateText(readSentences(root), MAX_LENGTH, { ellipsis: ELLIPSIS }) || null
}
