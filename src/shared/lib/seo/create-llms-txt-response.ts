type LlmsTxtLink = { label: string; href: string; description?: string }

type LlmsTxtSection = { heading: string; links: readonly LlmsTxtLink[] }

type LlmsTxtInput = { title: string; summary: string; details?: string; sections: readonly LlmsTxtSection[] }

const WHITESPACE_PATTERN = /\s+/g
const LINK_TEXT_SYNTAX_PATTERN = /[\\[\]]/g
const ESCAPED_MATCH = '\\$&'

const toSingleLine = (text: string) => text.replace(WHITESPACE_PATTERN, ' ').trim()

const toEscapedLine = (text: string) => toSingleLine(text).replace(LINK_TEXT_SYNTAX_PATTERN, ESCAPED_MATCH)

const toLinkLine = ({ label, href, description = '' }: LlmsTxtLink) => {
    const link = `- [${toEscapedLine(label)}](${href})`
    const summary = toEscapedLine(description)

    return summary ? `${link}: ${summary}` : link
}

export const createLlmsTxtResponse = ({ title, summary, details, sections }: LlmsTxtInput) => {
    const blocks = [
        `# ${toSingleLine(title)}`,
        `> ${toSingleLine(summary)}`,
        ...(details ? [details] : []),
        ...sections.filter(({ links }) => links.length > 0).flatMap(({ heading, links }) => [`## ${heading}`, links.map(toLinkLine).join('\n')]),
    ]

    return new Response(`${blocks.join('\n\n')}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
