import { degrees, PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, type PDFObject, type PDFPage, PDFRef, PDFStream } from 'pdf-lib'
import { readDrawing, writeDrawing } from '@features/memo/drawing/drawing'
import type { PageMarks, PdfPageDraft } from '@features/memo/pdf/pdf-pages'

const MARKS_NAME = 'memo-marks'
const NAME = PDFName.of('NM')
const MARKS = PDFName.of('MemoMarks')
const MARKS_TURN = PDFName.of('MemoTurn')
/** Tells programs to print it with the page. */
const PRINTED = 4
const FULL_TURN = 360
/** What a page can leave to the groups that it lies in. It has to be told itself before it moves to another. */
const INHERITED = ['Resources', 'MediaBox', 'CropBox', 'Rotate'].map((name) => PDFName.of(name))

type Box = { x: number; y: number; width: number; height: number }

const normalize = (turn: number) => ((turn % FULL_TURN) + FULL_TURN) % FULL_TURN

const readText = (note: PDFDict, name: PDFName) => {
    const text = note.lookup(name)
    return text instanceof PDFHexString ? text.decodeText() : null
}

/** Finds the note that this app has left on a page, with its place in the list of the page. */
const findMarks = (page: PDFPage) => {
    const list = page.node.Annots()
    if (list === undefined) return null
    for (const index of Array.from({ length: list.size() }, (_, place) => place)) {
        const note = list.lookup(index)
        if (note instanceof PDFDict && readText(note, NAME) === MARKS_NAME) return { list, index, note }
    }
    return null
}

const readMarks = (note: PDFDict): PageMarks | null => {
    const drawing = readDrawing(readText(note, MARKS) ?? '')
    const turn = Number(readText(note, MARKS_TURN) ?? 0)
    return drawing === null || !Number.isFinite(turn) ? null : { drawing, turn }
}

/** How a picture that was made of a turned page lies on the page itself. */
const getPlacement = ({ x, y, width, height }: Box, turn: number) => {
    if (turn === 90) return [0, height, -width, 0, x + width, y]
    if (turn === 180) return [-width, 0, 0, -height, x + width, y + height]
    if (turn === 270) return [0, -height, width, 0, x, y + height]
    return [width, 0, 0, height, x, y]
}

const writeMarks = async (document: PDFDocument, page: PDFPage, { drawing, turn }: PageMarks, overlay: Uint8Array) => {
    const picture = await document.embedPng(overlay)
    const box = page.getCropBox()
    const corners = [box.x, box.y, box.x + box.width, box.y + box.height]
    const look = document.context.stream(`q ${getPlacement(box, turn).join(' ')} cm /Marks Do Q`, {
        Type: 'XObject',
        Subtype: 'Form',
        BBox: corners,
        Resources: { XObject: { Marks: picture.ref } },
    })
    const note = document.context.obj({
        Type: 'Annot',
        Subtype: 'Stamp',
        Rect: corners,
        F: PRINTED,
        AP: { N: document.context.register(look) },
    })
    note.set(NAME, PDFHexString.fromText(MARKS_NAME))
    note.set(MARKS, PDFHexString.fromText(writeDrawing(drawing)))
    note.set(MARKS_TURN, PDFHexString.fromText(String(turn)))
    page.node.addAnnot(document.context.register(note))
}

const keepInherited = ({ node }: PDFPage) =>
    INHERITED.forEach((name) => {
        const value = node.getInheritableAttribute(name)
        if (value !== undefined && node.get(name) === undefined) node.set(name, value)
    })

const listInner = (object: PDFObject | undefined): readonly PDFObject[] => {
    if (object instanceof PDFArray) return object.asArray()
    if (object instanceof PDFDict) return object.values()
    return object instanceof PDFStream ? object.dict.values() : []
}

/** Takes out what nothing leads to any more. Otherwise a page that was removed could still be read from the file. */
const dropUnused = ({ context }: PDFDocument) => {
    const { Root, Info, Encrypt, ID } = context.trailerInfo
    const waiting: PDFObject[] = [Root, Info, Encrypt, ID].filter((object) => object !== undefined)
    const used = new Set<PDFObject>()
    while (waiting.length > 0) {
        const object = waiting.pop()
        if (object === undefined || used.has(object)) continue
        used.add(object)
        const found = object instanceof PDFRef ? context.lookup(object) : undefined
        waiting.push(...(found === undefined ? [] : [found]), ...listInner(object))
    }
    context.enumerateIndirectObjects().forEach(([ref]) => {
        if (!used.has(ref)) context.delete(ref)
    })
}

/** Opens a PDF to change it, and takes what this app has drawn off its pages. The content of the pages stays as it is. */
export const openEditablePdf = async (content: Uint8Array) => {
    const document = await PDFDocument.load(content, { updateMetadata: false })
    const pages = document.getPages().map((page, source): PdfPageDraft => {
        const found = findMarks(page)
        const marks = found === null ? null : readMarks(found.note)
        if (found !== null && marks !== null) found.list.remove(found.index)
        const { width, height } = page.getCropBox()
        return { id: String(source), source, turn: normalize(page.getRotation().angle), width, height, marks }
    })
    if (pages.length === 0) throw new Error('the PDF has no pages')
    return { document, pages, content: await document.save({ addDefaultPage: false, updateFieldAppearances: false }) }
}

/**
 * Writes the pages in their new order. What was drawn becomes a note of the page, as other programs do with stamps, so that it can be taken off again.
 * `drawOverlay` makes a picture of what was drawn, which shines through where there is nothing.
 */
export const writePdfPages = async (
    content: Uint8Array,
    drafts: readonly PdfPageDraft[],
    drawOverlay: (marks: PageMarks) => Promise<Uint8Array>,
): Promise<Uint8Array> => {
    const document = await PDFDocument.load(content, { updateMetadata: false })
    const pages = document.getPages()
    pages.forEach(keepInherited)
    pages.toReversed().forEach((_page, index) => document.removePage(pages.length - 1 - index))
    for (const { source, turn, width, height, marks } of drafts) {
        const found = source === null ? undefined : pages[source]
        const page = found === undefined ? document.addPage([width, height]) : document.addPage(found)
        if (normalize(page.getRotation().angle) !== turn) page.setRotation(degrees(turn))
        if (marks !== null) await writeMarks(document, page, marks, await drawOverlay(marks))
    }
    await document.flush()
    const kept = new Set(drafts.map(({ source }) => source))
    pages.forEach(({ ref }, index) => {
        if (!kept.has(index)) document.context.delete(ref)
    })
    dropUnused(document)
    return document.save({ addDefaultPage: false, updateFieldAppearances: false })
}
