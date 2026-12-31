import { createBlockInsertion } from '@features/blog/markdown-editor/create-block-insertion'
import { writeCardQuote } from '@shared/lib/write-card-quote'

/** Puts a card on lines of its own. At the end of the text it leaves a blank line, because a line right below a quote belongs to the quote. */
export const createCardInsertion = (text: string, position: number, card: Parameters<typeof writeCardQuote>[0]) => {
    const quote = writeCardQuote(card)

    return createBlockInsertion(text, position, text.slice(position).trim() ? quote : `${quote}\n\n`)
}
