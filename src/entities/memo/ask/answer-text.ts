import type { AskSource } from '@entities/memo/ask/ask.schema'
import { createPageHref } from '@shared/memo/lib/memo-route'

/** Number of a source that is not already a link. */
const CITATION_PATTERN = /\[(\d{1,2})\](?![(:])/g
const CODE_PATTERN = /(```[\s\S]*?(?:```|$)|`[^`\n]*`)/
const SOURCE_ANCHOR = '#memo-source-'
const SPECIAL_CHARACTERS = /[\\[\]]/g

const mapOutsideCode = (content: string, change: (text: string) => string) =>
    content
        .split(CODE_PATTERN)
        .map((part, index) => (index % 2 === 0 ? change(part) : part))
        .join('')

/** Makes links of the numbers in an answer, so that a press on one can open its source. Numbers without a source stay text. */
export const linkCitations = (content: string, sources: readonly AskSource[]) =>
    mapOutsideCode(content, (text) =>
        text.replace(CITATION_PATTERN, (citation, number: string) =>
            sources.some((source) => source.number === Number(number)) ? `[${number}](${SOURCE_ANCHOR}${number})` : citation,
        ),
    )

/** Returns the number of the source that a link made by `linkCitations` stands for. */
export const readCitation = (href: string | null) => (href?.startsWith(SOURCE_ANCHOR) ? Number(href.slice(SOURCE_ANCHOR.length)) : null)

/** The answer as Markdown for a memo: without its numbers, and with links to the memos that it is from at the end. */
export const createAnswerMarkdown = ({ content, sources }: { content: string; sources: readonly AskSource[] }, sourcesLabel: string) => {
    const text = mapOutsideCode(content, (part) => part.replace(/[ \t]*\[(\d{1,2})\](?![(:])/g, '')).trim()
    const titles = new Map(sources.flatMap(({ pageId, pageTitle }) => (pageTitle === null ? [] : [[pageId, pageTitle] as const])))
    if (titles.size === 0) return text

    const links = [...titles].map(([pageId, title]) => {
        const label = title.trim().replace(SPECIAL_CHARACTERS, '\\$&') || pageId
        return `[${label}](${createPageHref(pageId, { type: 'all' }).split('?')[0]})`
    })
    return `${text}\n\n${sourcesLabel}: ${links.join(', ')}`
}
