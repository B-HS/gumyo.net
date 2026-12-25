import { readMailFrame } from '@shared/mail/lib/mail-frame'
import { sanitizeMailHtml } from '@shared/mail/lib/sanitize-mail-html'
import { createTextVisibilityReader } from '@shared/mail/lib/text-visibility'

type HtmlToTextOptions = {
    keepQuotes?: boolean
    quoteToggleLabel?: string
}

const QUOTE_SELECTORS = ['blockquote', '.gmail_quote', '.gmail_quote_container', '.gmail_attr', '.moz-cite-prefix', '[type="cite"]'].join(', ')

const NON_RENDERED_SELECTOR = [
    'head, style, title, desc, defs, symbol, metadata, clipPath, mask, marker, pattern',
    'audio, video, canvas, meter, progress, datalist, rp, dialog:not([open]), [popover]',
].join(', ')

const CLOSED_DETAILS_SELECTOR = 'details:not([open])'
const DETAILS_SUMMARY_SELECTOR = ':scope > summary:first-of-type'

const BLOCK_TAGS = new Set([
    'DIV',
    'P',
    'LI',
    'TR',
    'UL',
    'OL',
    'TABLE',
    'BLOCKQUOTE',
    'SECTION',
    'ARTICLE',
    'HEADER',
    'FOOTER',
    'PRE',
    'H1',
    'H2',
    'H3',
    'H4',
    'H5',
    'H6',
])

const REPLY_HEADER_PATTERNS = [
    /^on\b.*\bwrote:$/i,
    /^.*님이 작성\s*[:：]$/,
    /^\d{4}[년.\-/].*<[^@\s<>]+@[^\s<>]+>\s*[:：]$/,
    /^\d{4}年.*<[^@\s<>]+@[^\s<>]+>\s*[:：]$/,
    /^\d{4}[年.\-/].*(?:wrote|作成)\s*[:：]$/i,
]

const isReplyHeader = (line: string) => REPLY_HEADER_PATTERNS.some((pattern) => pattern.test(line.trim()))

const stripQuotedText = (text: string) => {
    const kept: string[] = []
    for (const line of text.split('\n')) {
        if (isReplyHeader(line)) break
        if (/^>+/.test(line.trim())) continue
        kept.push(line)
    }
    return kept.join('\n')
}

const isElement = (node: Node): node is Element => node.nodeType === Node.ELEMENT_NODE

const collectVisibleText = (view: Window, skippedSelector: string, quoteToggle: Element | undefined) => {
    const { initialVisibility, readVisibility, isTextVisible } = createTextVisibilityReader(view)
    const out: string[] = []

    const collectElement = (element: Element, inheritedVisibility: typeof initialVisibility) => {
        const visibility = readVisibility(element, inheritedVisibility)
        if (!visibility) return
        const isClosedDetails = element.matches(CLOSED_DETAILS_SELECTOR)
        for (const child of isClosedDetails ? element.querySelectorAll(DETAILS_SUMMARY_SELECTOR) : element.childNodes) {
            if (child.nodeType === Node.TEXT_NODE) {
                const text = child.textContent ?? ''
                if (!text.trim() || isTextVisible(child, visibility)) out.push(text)
                continue
            }
            if (!isElement(child) || child === quoteToggle || child.matches(skippedSelector)) continue
            if (child.tagName === 'BR') {
                out.push('\n')
                continue
            }
            if (child.hasChildNodes()) collectElement(child, visibility)
            if (BLOCK_TAGS.has(child.tagName)) out.push('\n')
        }
    }

    collectElement(view.document.documentElement, initialVisibility)
    return out.join('')
}

const normalizeWhitespace = (text: string) =>
    text
        .replace(/[^\S\n]+/g, ' ')
        .replace(/\s*\n\s*/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim()

export const htmlToText = (html: string | null | undefined, { keepQuotes = false, quoteToggleLabel = '' }: HtmlToTextOptions = {}) => {
    if (!html) return ''

    const skippedSelector = keepQuotes ? NON_RENDERED_SELECTOR : `${NON_RENDERED_SELECTOR}, ${QUOTE_SELECTORS}`
    const text = readMailFrame(sanitizeMailHtml(html), { quoteToggleLabel, isQuoteOpen: keepQuotes }, (view, quoteToggle) =>
        collectVisibleText(view, skippedSelector, quoteToggle),
    )
    return normalizeWhitespace(keepQuotes ? text : stripQuotedText(text))
}
