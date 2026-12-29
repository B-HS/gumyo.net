const QUOTE = '"'
const SEPARATORS = ['\t', ';', ','] as const
const LINE_BREAK = /[\r\n]/
/** The hub takes this much in one request. */
const LINES_AT_ONCE = 500
const BYTES_AT_ONCE = 900_000
const UTF_8 = 'utf-8'
/** What Excel writes on a Korean computer. */
const KOREAN = 'euc-kr'

/** The lines as they are written, because a line break in quotes belongs to a cell. */
export type CsvTable = { head: string; lines: readonly string[]; separator: string }

const readText = (bytes: ArrayBuffer, encoding: string) => new TextDecoder(encoding, { fatal: true }).decode(bytes)

/** Reads a file that is in UTF-8 or comes from Excel on a Korean computer. Returns `null` for anything else. */
export const decodeCsv = (bytes: ArrayBuffer) => {
    for (const encoding of [UTF_8, KOREAN]) {
        try {
            return readText(bytes, encoding)
        } catch {
            continue
        }
    }
    return null
}

const splitLines = (text: string) => {
    const lines: string[] = []
    const place = { start: 0, isQuoted: false }
    const add = (end: number) => {
        const line = text.slice(place.start, end)
        if (line.trim() !== '') lines.push(line)
    }
    for (const [index, sign] of Array.from({ length: text.length }, (_, at) => [at, text[at] ?? ''] as const)) {
        if (sign === QUOTE) place.isQuoted = !place.isQuoted
        if (place.isQuoted || !LINE_BREAK.test(sign)) continue
        add(index)
        place.start = index + 1
    }
    add(text.length)
    return lines
}

export const readCsvCells = (line: string, separator: string): readonly string[] => {
    const cells = ['']
    const place = { isQuoted: false }
    const write = (sign: string) => cells.splice(-1, 1, (cells.at(-1) ?? '') + sign)
    Array.from(line).forEach((sign, index, signs) => {
        if (sign === QUOTE) {
            if (!place.isQuoted && signs[index - 1] === QUOTE) write(QUOTE)
            place.isQuoted = !place.isQuoted
        } else if (sign === separator && !place.isQuoted) cells.push('')
        else write(sign)
    })
    return cells
}

/** Finds the lines of a table, whose cells have commas, semicolons or tabs between them. Returns `null` when there is nothing below the head. */
export const readCsvTable = (text: string): CsvTable | null => {
    const [head, ...lines] = splitLines(text.replace(/^\u{feff}/u, ''))
    if (head === undefined || lines.length === 0) return null
    const separator = SEPARATORS.reduce((best, next) => (head.split(next).length >= head.split(best).length ? next : best))
    return { head, lines, separator }
}

/** Divides a table into pieces that the hub takes, each with the head. */
export const createCsvPieces = ({ head, lines }: CsvTable): readonly { csv: string; count: number }[] => {
    const encoder = new TextEncoder()
    const measure = (line: string) => encoder.encode(line).length + 2
    const groups = lines.reduce<{ lines: string[]; size: number }[]>((all, line) => {
        const last = all.at(-1)
        const size = measure(line)
        if (last === undefined || last.lines.length === LINES_AT_ONCE || last.size + size > BYTES_AT_ONCE)
            return [...all, { lines: [line], size: measure(head) + size }]
        last.lines.push(line)
        last.size += size
        return all
    }, [])
    return groups.map((group) => ({ csv: [head, ...group.lines].join('\n'), count: group.lines.length }))
}
