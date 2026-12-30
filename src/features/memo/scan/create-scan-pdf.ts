import { PDFDocument } from 'pdf-lib'

export type ScanPicture = { picture: Uint8Array; width: number; height: number }

/** The longer side of A4 in points. */
const PAGE_LENGTH = 842

/** Makes a PDF with one picture on each page. */
export const createScanPdf = async (pictures: readonly ScanPicture[]) => {
    const document = await PDFDocument.create()
    for (const { picture, width, height } of pictures) {
        const scale = PAGE_LENGTH / Math.max(width, height)
        const page = document.addPage([width * scale, height * scale])
        page.drawImage(await document.embedJpg(picture), { x: 0, y: 0, width: page.getWidth(), height: page.getHeight() })
    }
    return document.save()
}
