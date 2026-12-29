const CELL_SEPARATOR = '\t'
const LINE_SEPARATOR = '\n'
const QUOTE = '"'
const NEEDS_QUOTES = /["\t\n\r]/
/** A cell in quotes, a separator, or a cell as it is. */
const TOKENS = /"(?:[^"]|"")*"(?=[\t\n]|$)|[\t\n]|[^\t\n]+/g
const QUOTED = /^"[\s\S]*"$/

const writeCell = (text: string) => (NEEDS_QUOTES.test(text) ? `${QUOTE}${text.replaceAll(QUOTE, QUOTE + QUOTE)}${QUOTE}` : text)

/** Writes cells as spreadsheets do on the clipboard. */
export const writeGridText = (rows: readonly (readonly string[])[]) =>
    rows.map((cells) => cells.map(writeCell).join(CELL_SEPARATOR)).join(LINE_SEPARATOR)

const readCell = (token: string) => (QUOTED.test(token) && token.length > 1 ? token.slice(1, -1).replaceAll(QUOTE + QUOTE, QUOTE) : token)

/** Reads what a spreadsheet has put on the clipboard. Quotes keep the lines and tabs of one cell together. */
export const readGridText = (written: string): readonly (readonly string[])[] => {
    const text = written.replaceAll('\r\n', LINE_SEPARATOR).replace(/\n$/, '')
    const rows: string[][] = [['']]
    text.match(TOKENS)?.forEach((token) => {
        if (token === LINE_SEPARATOR) rows.push([''])
        else if (token === CELL_SEPARATOR) rows.at(-1)?.push('')
        else rows.at(-1)?.splice(-1, 1, readCell(token))
    })
    return rows
}
