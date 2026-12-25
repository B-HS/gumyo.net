const HTML_TAG_NAMES =
    'a|abbr|article|b|blockquote|br|code|dd|del|details|div|dl|dt|em|figcaption|figure|h[1-6]|hr|i|iframe|img|kbd|li|main|mark|ol|p|picture|pre|s|section|small|source|span|strong|sub|summary|sup|table|tbody|td|tfoot|th|thead|tr|u|ul|video'
const HTML_TAG = new RegExp(`</(?:${HTML_TAG_NAMES})[ \\t]*>|<(?:br|hr|img)\\b[^<>]*>`, 'gi')
const MARKDOWN_LINE = /^ {0,3}(?:#{1,6} |[-*+] |\d{1,9}[.)] |> |\|.+\|$|!?\[[^\]\n]*\]\([^)\n]+\))/gm
const MARKDOWN_BOLD = /\*\*[^*\n]+\*\*/g

const PRE_OPENER = '<pre'
const INLINE_CODE_OPENER = '`'
const FENCE_OPENERS = ['```', '~~~']
const CODE_OPENER = /<pre\b|<code\b|```|~~~|`/gi
const CODE_CLOSER = new Map([
    [PRE_OPENER, /<\/pre>/gi],
    ['<code', /<\/code>/gi],
    ['```', /```/g],
    ['~~~', /~~~/g],
    [INLINE_CODE_OPENER, /`/g],
])

const countMatches = (text: string, pattern: RegExp) => text.match(pattern)?.length ?? 0

const findFrom = (text: string, pattern: RegExp | undefined, position: number) => {
    if (!pattern) return null
    pattern.lastIndex = position
    return pattern.exec(text)
}

const separateCode = (content: string) => {
    const prose: string[] = []
    const unclosedOpeners = new Set<string>()
    let position = 0
    let preCount = 0
    let fenceCount = 0

    for (let opening = findFrom(content, CODE_OPENER, 0); opening; opening = findFrom(content, CODE_OPENER, position)) {
        const opener = opening[0].toLowerCase()
        const codeStart = opening.index + opener.length
        const closing = unclosedOpeners.has(opener) ? null : findFrom(content, CODE_CLOSER.get(opener), codeStart)
        if (!closing) unclosedOpeners.add(opener)

        const isPre = opener === PRE_OPENER
        const isFence = FENCE_OPENERS.includes(opener)
        const isBrokenInlineCode = opener === INLINE_CODE_OPENER && closing && content.slice(codeStart, closing.index).includes('\n')
        const isCode = isPre || isFence || (closing && !isBrokenInlineCode)
        const codeEnd = closing ? closing.index + closing[0].length : content.length

        prose.push(content.slice(position, opening.index))
        if (!isCode) prose.push(' ')
        if (isPre) preCount += 1
        if (isFence) fenceCount += 1
        position = isCode ? codeEnd : codeStart
    }

    return { prose: [...prose, content.slice(position)].join(''), preCount, fenceCount }
}

/**
 * Tells an HTML body from a Markdown body by comparing their marks outside of code.
 * The content is scanned once from the start, so unclosed tags in a long body stay cheap.
 */
export const looksLikeHtml = (content: string) => {
    const { prose, preCount, fenceCount } = separateCode(content)
    const htmlCount = countMatches(prose, HTML_TAG) + preCount
    const markdownCount = countMatches(prose, MARKDOWN_LINE) + countMatches(prose, MARKDOWN_BOLD) + fenceCount
    return htmlCount > 0 && htmlCount >= markdownCount
}
