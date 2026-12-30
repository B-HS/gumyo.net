import { describe, expect, test } from 'bun:test'
import { degrees, PDFDocument, PDFName } from 'pdf-lib'
import type { Drawing } from '@features/memo/drawing/drawing'
import { openEditablePdf, writePdfPages } from '@features/memo/pdf/edit-pdf'
import { insertPageAfter, markPage, removePage, turnPage } from '@features/memo/pdf/pdf-pages'

const PIXEL = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='), (letter) =>
    letter.charCodeAt(0),
)
const DRAWING: Drawing = { width: 1000, height: 1414, items: [{ type: 'text', text: '여기 확인', color: 'red', size: 40, x: 100, y: 200 }] }
const WIDTHS = [100, 200, 300]

const drawOverlay = async () => PIXEL

/** A file whose pages can be told apart by their width. */
const createPdf = async () => {
    const document = await PDFDocument.create()
    WIDTHS.forEach((width) => document.addPage([width, 400]))
    document.getPage(1).setRotation(degrees(90))
    document.setTitle('계약서')
    return document.save()
}
const read = async (content: Uint8Array) => {
    const document = await PDFDocument.load(content)
    return document.getPages().map((page) => [page.getWidth(), page.getRotation().angle])
}

describe('PDF 의 쪽', () => {
    test('순서를 바꾸고, 돌리고, 지우고, 빈 쪽을 넣는다', async () => {
        const { content, pages } = await openEditablePdf(await createPdf())
        expect(pages.map(({ width, turn }) => [width, turn])).toEqual([
            [100, 0],
            [200, 90],
            [300, 0],
        ])
        const [first, second, third] = pages
        const drafts = insertPageAfter(turnPage(removePage([third!, second!, first!], first!.id), third!.id), third!.id)
        const written = await writePdfPages(content, drafts, drawOverlay)
        expect(await read(written)).toEqual([
            [300, 90],
            [300, 90],
            [200, 90],
        ])
        expect((await PDFDocument.load(written)).getTitle()).toBe('계약서')
    })

    test('지운 쪽의 글은 파일에 남지 않는다', async () => {
        const document = await PDFDocument.load(await createPdf())
        const count = async (content: Uint8Array) => (await PDFDocument.load(content)).context.enumerateIndirectObjects().length
        document.getPage(0).node.set(PDFName.of('Contents'), document.context.register(document.context.stream('(secret) Tj')))
        const { content, pages } = await openEditablePdf(await document.save())
        const written = await writePdfPages(content, removePage(pages, pages[0]!.id), drawOverlay)
        expect(await count(written)).toBeLessThan((await count(content)) - 1)
        const streams = (await PDFDocument.load(written)).context.enumerateIndirectObjects().map(([, object]) => String(object))
        expect(streams.some((text) => text.includes('secret'))).toBe(false)
    })

    test('묶음이 쪽에 물려준 크기는 쪽을 옮겨도 남는다', async () => {
        const document = await PDFDocument.load(await createPdf())
        const page = document.getPage(0)
        document.catalog.Pages().set(PDFName.of('MediaBox'), document.context.obj([0, 0, 150, 250]))
        page.node.delete(PDFName.of('MediaBox'))
        const { content, pages } = await openEditablePdf(await document.save())
        const written = await writePdfPages(content, pages.toReversed(), drawOverlay)
        expect((await read(written)).at(-1)).toEqual([150, 0])
    })

    test('그린 것은 다시 열 때 떼어 내고, 지우면 남지 않는다', async () => {
        const opened = await openEditablePdf(await createPdf())
        const marks = { drawing: DRAWING, turn: 90 }
        const drawn = await writePdfPages(opened.content, markPage(opened.pages, opened.pages[1]!.id, marks), drawOverlay)
        const countNotes = async (content: Uint8Array) => (await PDFDocument.load(content)).getPages().map((page) => page.node.Annots()?.size() ?? 0)
        expect(await countNotes(drawn)).toEqual([0, 1, 0])

        const again = await openEditablePdf(drawn)
        expect(again.pages.map((page) => page.marks)).toEqual([null, marks, null])
        expect(await countNotes(again.content)).toEqual([0, 0, 0])
        const cleaned = await writePdfPages(again.content, markPage(again.pages, again.pages[1]!.id, null), drawOverlay)
        expect((await openEditablePdf(cleaned)).pages.map((page) => page.marks)).toEqual([null, null, null])
    })
})
