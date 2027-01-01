import type { Element, Nodes } from 'hast'
import type { ComponentProps, FC } from 'react'
import { BookmarkCard } from '@features/bookmark-card/bookmark-card'
import { isSafeLinkUrl } from '@shared/lib/is-safe-link-url'
import { joinWords } from '@shared/lib/join-words'
import { readCardQuote } from '@shared/lib/read-card-quote'

type MarkdownQuoteProps = ComponentProps<'blockquote'> & { node?: Element }

const readText = (node: Nodes): string => {
    if (node.type === 'text') return node.value
    if (!('children' in node)) return ''

    return node.type === 'element' && node.tagName === 'br' ? ' ' : node.children.map(readText).join('')
}

/** A quote that stands for a card is a card when there is at most one line about it. */
const readCard = (node: Element) => {
    const card = readCardQuote(node)
    if (card === null || !isSafeLinkUrl(card.url)) return null
    const [line, ...others] = card.rest
    if (others.length > 0 || (line !== undefined && line.tagName !== 'p')) return null

    return { url: card.url, title: card.title, description: line ? joinWords(readText(line)) : null }
}

export const MarkdownQuote: FC<MarkdownQuoteProps> = ({ node, ...props }) => {
    const card = node ? readCard(node) : null
    if (card === null) return <blockquote {...props} />

    return (
        <div className='flex border border-border bg-card'>
            <BookmarkCard {...card} className='no-underline' />
        </div>
    )
}
