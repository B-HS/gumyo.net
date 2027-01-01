import { CARD_LINK_TITLE } from '@shared/constants/card-link-title'
import { escapeMarkdown, writeAddress } from '@shared/lib/escape-markdown'
import { joinWords } from '@shared/lib/join-words'

type CardQuote = { url: string; title: string | null; description: string | null }

/** Writes a card as a quote that `readCardQuote` reads again. Programs that do not know cards show a quote with a link. */
export const writeCardQuote = ({ url, title, description }: CardQuote) => {
    const link = `> [${escapeMarkdown(joinWords(title ?? '') || url)}](${writeAddress(url)} "${CARD_LINK_TITLE}")`
    const text = joinWords(description ?? '')
    return text ? `${link}\n>\n> ${escapeMarkdown(text)}` : link
}
