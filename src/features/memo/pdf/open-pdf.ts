import type { PDFDocumentProxy, PDFPageProxy, PDFWorker } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { PDF_ASSETS_PATH } from '@shared/memo/constants/offline'

export type OpenedPdf = { document: PDFDocumentProxy; pageCount: number; close: () => void }

const FULL_TURN = 360

const shared: { worker: PDFWorker | null } = { worker: null }

/** Older browsers lack what the newest build relies on, so this is the one with everything in it. */
const loadLibrary = () => import('pdfjs-dist/legacy/build/pdf.mjs')

const getWorker = (library: Awaited<ReturnType<typeof loadLibrary>>) => {
    shared.worker ??= library.PDFWorker.create({ port: new Worker(new URL('./pdf.worker.ts', import.meta.url), { type: 'module' }) })
    return shared.worker
}

/** Opens a PDF in a worker of its own. */
export const openPdf = async (content: Uint8Array): Promise<OpenedPdf> => {
    const library = await loadLibrary()
    const task = library.getDocument({
        /** The worker takes the bytes away, so it gets its own. */
        data: content.slice(),
        worker: getWorker(library),
        cMapUrl: `${PDF_ASSETS_PATH}/cmaps/`,
        cMapPacked: true,
        standardFontDataUrl: `${PDF_ASSETS_PATH}/standard_fonts/`,
        /** The policy of the site does not let WebAssembly run. */
        useWasm: false,
    })
    const document = await task.promise
    return { document, pageCount: document.numPages, close: () => void task.destroy() }
}

/** The size of a page the way it stands, in points. `turn` is added to the turn that the page has itself. */
export const getPageSize = (page: PDFPageProxy, turn = 0) => {
    const { width, height } = page.getViewport({ scale: 1, rotation: (page.rotate + turn) % FULL_TURN })
    return { width, height }
}

/** Draws a page onto a canvas that is `width` wide. Returns what stops it. */
export const drawPage = (page: PDFPageProxy, canvas: HTMLCanvasElement, width: number, turn = 0) => {
    const rotation = (page.rotate + turn) % FULL_TURN
    const viewport = page.getViewport({ scale: width / page.getViewport({ scale: 1, rotation }).width, rotation })
    canvas.width = Math.round(viewport.width)
    canvas.height = Math.round(viewport.height)
    return page.render({ canvas, viewport })
}
