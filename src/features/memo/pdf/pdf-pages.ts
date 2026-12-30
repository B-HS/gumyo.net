import type { Drawing } from '@features/memo/drawing/drawing'

/** What was drawn on a page. `turn` is how the page stood then. */
export type PageMarks = { drawing: Drawing; turn: number }

/** A page of a PDF while its pages are being put in order. `source` is its place in the file, or `null` for a new empty page. */
export type PdfPageDraft = {
    id: string
    source: number | null
    /** How the page stands now: a multiple of 90. */
    turn: number
    width: number
    height: number
    marks: PageMarks | null
}

export const QUARTER_TURN = 90
const FULL_TURN = 360

export const turnPage = (pages: readonly PdfPageDraft[], id: string) =>
    pages.map((page) => (page.id === id ? { ...page, turn: (page.turn + QUARTER_TURN) % FULL_TURN } : page))

export const removePage = (pages: readonly PdfPageDraft[], id: string) => pages.filter((page) => page.id !== id)

export const markPage = (pages: readonly PdfPageDraft[], id: string, marks: PageMarks | null) =>
    pages.map((page) => (page.id === id ? { ...page, marks } : page))

/** Puts an empty page after another one, in the same size. */
export const insertPageAfter = (pages: readonly PdfPageDraft[], id: string) =>
    pages.flatMap((page) => (page.id === id ? [page, { ...page, id: crypto.randomUUID(), source: null, marks: null }] : [page]))

/** The size of a page the way it stands. `width` and `height` are those without a turn. */
export const getShownSize = ({ width, height }: Pick<PdfPageDraft, 'width' | 'height'>, turn: number) =>
    (turn / QUARTER_TURN) % 2 === 0 ? { width, height } : { width: height, height: width }
