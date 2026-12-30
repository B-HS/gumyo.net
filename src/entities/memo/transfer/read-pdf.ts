import type { OpenedPdf } from '@entities/memo/file/open-pdf'
import { type BodyNode, createText } from '@entities/memo/transfer/body-node'

export type PdfLine = { text: string; size: number; left: number; right: number; bottom: number }

type Block = { kind: 'heading' | 'item' | 'text'; size: number; text: string; last: PdfLine; pageIndex: number }

const SAME_LINE_SHIFT = 0.5
/** So much room between two pieces of a line stands for a space. */
const WORD_GAP = 0.3
/** So much larger than the rest makes a line a heading. */
const HEADING_SCALE = 1.15
const HEADING_MAX_LENGTH = 120
const HEADING_MAX_LEVEL = 3
/** So much more room than usual between two lines ends a paragraph. */
const GAP_SCALE = 1.3
/** A line that ends before this part of the widest one is the last of its paragraph. */
const SHORT_LINE = 0.8
const REPEATING_MIN_PAGES = 3
/** The last two are the bullets of the symbol fonts of Word. */
const BULLET = /^[•◦▪▸‣●○■□∙·–\-\uf0b7\uf0a7]\s+/
const HYPHEN_AT_END = /(?<=\p{Script=Latin})[-\u00ad]$/u
const WRITTEN_WITHOUT_SPACES = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}。、」）]$/u
const STARTS_WITHOUT_SPACES = /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}「（]/u

const round = (size: number) => Math.round(size * 2) / 2

/** The number in the middle, or `null` when there is none. */
const findMiddle = (numbers: readonly number[]) => numbers.toSorted((left, right) => left - right)[Math.floor(numbers.length / 2)] ?? null

const joinLines = (before: string, after: string) => {
    if (HYPHEN_AT_END.test(before)) return `${before.replace(HYPHEN_AT_END, '')}${after}`
    return WRITTEN_WITHOUT_SPACES.test(before) && STARTS_WITHOUT_SPACES.test(after) ? `${before}${after}` : `${before} ${after}`
}

const findBodySize = (lines: readonly PdfLine[]) => {
    const lengths = lines.reduce((all, { size, text }) => all.set(size, (all.get(size) ?? 0) + text.length), new Map<number, number>())
    return [...lengths].toSorted(([, left], [, right]) => right - left)[0]?.[0] ?? 0
}

/** Leaves out page numbers and what stands at the top or the bottom of most pages. */
const dropRepeating = (pages: readonly (readonly PdfLine[])[]) => {
    if (pages.length < REPEATING_MIN_PAGES) return pages
    const toKey = ({ text }: PdfLine) => text.replace(/\d+/g, '#')
    const listEdges = (lines: readonly PdfLine[]) => new Set([lines[0], lines.at(-1)].flatMap((line) => (line === undefined ? [] : [toKey(line)])))
    const counts = pages
        .flatMap((lines) => [...listEdges(lines)])
        .reduce((all, key) => all.set(key, (all.get(key) ?? 0) + 1), new Map<string, number>())
    const isRepeating = (line: PdfLine) => (counts.get(toKey(line)) ?? 0) > pages.length / 2
    return pages.map((lines) => lines.filter((line, index) => !((index === 0 || index === lines.length - 1) && isRepeating(line))))
}

/** A PDF only says where letters stand. This guesses from the room and the size of the lines what belongs together. */
export const arrangePdfLines = (allPages: readonly (readonly PdfLine[])[]): readonly BodyNode[] => {
    const pages = dropRepeating(allPages)
    const lines = pages.flat()
    const bodySize = findBodySize(lines)
    const right = lines.reduce((widest, line) => Math.max(widest, line.right), 0)
    const gaps = pages.flatMap((page) =>
        page.slice(1).flatMap((line, index) => {
            const above = page[index]
            const gap = above === undefined ? 0 : above.bottom - line.bottom
            return above?.size === line.size && gap > 0 ? [gap / line.size] : []
        }),
    )
    const usualGap = findMiddle(gaps) ?? 0

    const isHeading = ({ size, text }: PdfLine) => size >= bodySize * HEADING_SCALE && text.length <= HEADING_MAX_LENGTH

    const goesOn = (block: Block, line: PdfLine, pageIndex: number) => {
        if (block.size !== line.size || BULLET.test(line.text)) return false
        if (block.last.right < right * SHORT_LINE && block.kind !== 'heading') return false
        if (block.pageIndex !== pageIndex) return block.kind !== 'heading'
        const gap = (block.last.bottom - line.bottom) / line.size
        return gap > 0 && gap <= usualGap * GAP_SCALE
    }

    const blocks = pages
        .flatMap((page, pageIndex) => page.map((line) => ({ line, pageIndex })))
        .reduce<Block[]>((all, { line, pageIndex }) => {
            const last = all.at(-1)
            if (last !== undefined && goesOn(last, line, pageIndex)) {
                all[all.length - 1] = { ...last, text: joinLines(last.text, line.text), last: line, pageIndex }
                return all
            }
            const plainKind = BULLET.test(line.text) ? 'item' : 'text'
            all.push({ kind: isHeading(line) ? 'heading' : plainKind, size: line.size, text: line.text.replace(BULLET, ''), last: line, pageIndex })
            return all
        }, [])

    const headingSizes = [...new Set(blocks.flatMap(({ kind, size }) => (kind === 'heading' ? [size] : [])))].toSorted((one, other) => other - one)
    return blocks.reduce<BodyNode[]>((nodes, { kind, size, text }) => {
        const content = [createText(text)]
        const last = nodes.at(-1)
        if (kind === 'heading')
            nodes.push({ type: 'heading', attrs: { level: Math.min(headingSizes.indexOf(size) + 1, HEADING_MAX_LEVEL) }, content })
        else if (kind === 'text') nodes.push({ type: 'paragraph', content })
        else {
            const item: BodyNode = { type: 'listItem', content: [{ type: 'paragraph', content }] }
            if (last?.type === 'bulletList') nodes[nodes.length - 1] = { ...last, content: [...(last.content ?? []), item] }
            else nodes.push({ type: 'bulletList', content: [item] })
        }
        return nodes
    }, [])
}

/** Lists the lines of every page in the order in which the file has them. */
export const listPdfLines = async ({ document, pageCount }: Pick<OpenedPdf, 'document' | 'pageCount'>) => {
    const pages: PdfLine[][] = []
    for (let number = 1; number <= pageCount; number += 1) {
        const page = await document.getPage(number)
        const { items } = await page.getTextContent()
        const lines: PdfLine[] = []
        for (const item of items) {
            if (!('str' in item) || item.str === '') continue
            const [, , , scale = 0, left = 0, bottom = 0] = item.transform.map(Number)
            const size = round(Math.abs(scale) || item.height)
            const right = left + item.width
            const last = lines.at(-1)
            const isSameLine = last !== undefined && Math.abs(last.bottom - bottom) <= last.size * SAME_LINE_SHIFT && left >= last.right - last.size
            if (isSameLine) {
                const space = left - last.right > last.size * WORD_GAP ? ' ' : ''
                lines[lines.length - 1] = { ...last, text: `${last.text}${space}${item.str}`, size: Math.max(last.size, size), right }
            } else lines.push({ text: item.str, size, left, right, bottom })
        }
        pages.push(lines.map((line) => ({ ...line, text: line.text.replace(/\s+/g, ' ').trim() })).filter(({ text }) => text !== ''))
        page.cleanup()
    }
    return pages
}

/** Reads the text of a PDF as blocks. There are none for a scanned one. */
export const readPdf = async (blob: Blob) => {
    const { openPdf } = await import('@entities/memo/file/open-pdf')
    const pdf = await openPdf(new Uint8Array(await blob.arrayBuffer()))
    try {
        return arrangePdfLines(await listPdfLines(pdf))
    } finally {
        pdf.close()
    }
}
