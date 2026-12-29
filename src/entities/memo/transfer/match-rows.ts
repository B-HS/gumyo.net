import { type CsvTable, readCsvCells } from '@entities/memo/database/csv-parts'
import { readMarkdownFacts } from '@entities/memo/transfer/read-markdown'

export type RowText = { path: string; title: string; values: ReadonlyMap<string, string>; body: string }

const PROPERTY = /^([^:\n]+): ?(.*)$/

/** Reads the page of a row that Notion has written. The values stand above the text, and are in the table as well. */
export const readRowText = (path: string, file: string, columns: readonly string[]): RowText => {
    const { title, body } = readMarkdownFacts(file)
    const lines = body.split(/\r?\n/)
    const firstOther = lines.findIndex((line) => !columns.includes(PROPERTY.exec(line)?.[1]?.trim() ?? ''))
    const count = firstOther === -1 ? lines.length : firstOther
    const values = lines.slice(0, count).map((line): [string, string] => {
        const [, name = '', value = ''] = PROPERTY.exec(line) ?? []
        return [name.trim(), value.trim()]
    })
    return { path, title: title ?? '', values: new Map(values), body: lines.slice(count).join('\n').trim() }
}

/** Finds the line of the table for each page. Where several lines have the same title, the one whose values fit best gets it. */
export const matchRows = ({ head, lines, separator }: CsvTable, texts: readonly RowText[]): ReadonlyMap<string, number> => {
    const columns = readCsvCells(head, separator).map((name) => name.trim())
    const linesByTitle = Map.groupBy(
        lines.map((line, index) => ({ index, cells: readCsvCells(line, separator).map((cell) => cell.trim()) })),
        ({ cells }) => cells[0] ?? '',
    )
    const taken = new Set<number>()
    return new Map(
        texts.flatMap(({ path, title, values }): [string, number][] => {
            const fits = (linesByTitle.get(title.trim()) ?? [])
                .filter(({ index }) => !taken.has(index))
                .map(({ index, cells }) => ({ index, score: columns.filter((name, place) => (values.get(name) ?? '') === cells[place]).length }))
            const [first] = fits.toSorted((left, right) => right.score - left.score || left.index - right.index)
            if (first === undefined) return []
            taken.add(first.index)
            return [[path, first.index]]
        }),
    )
}
