import { expect, test } from 'bun:test'
import { PDFDocument } from 'pdf-lib'
import sharp from 'sharp'
import { createScanPdf } from '@features/memo/scan/create-scan-pdf'
import { whiten } from '@features/memo/scan/scan-page'

test('누렇게 찍힌 종이는 하얗게, 글씨는 짙게 남긴다', () => {
    const paper = [200, 190, 160, 255]
    const ink = [40, 38, 32, 255]
    const { data } = whiten({ width: 4, height: 1, data: new Uint8ClampedArray([...paper, ...paper, ...ink, ...paper]) })
    expect([...data.slice(0, 4)]).toEqual([255, 255, 255, 255])
    expect([...data.slice(8, 12)]).toEqual([51, 51, 51, 255])
})

test('사진마다 한 쪽인 PDF 를 만들고 긴 쪽을 A4 에 맞춘다', async () => {
    const createPicture = async (width: number, height: number) => ({
        picture: new Uint8Array(
            await sharp({ create: { width, height, channels: 3, background: 'white' } })
                .jpeg()
                .toBuffer(),
        ),
        width,
        height,
    })
    const document = await PDFDocument.load(await createScanPdf([await createPicture(300, 400), await createPicture(400, 200)]))
    expect(document.getPages().map((page) => [Math.round(page.getWidth()), Math.round(page.getHeight())])).toEqual([
        [632, 842],
        [842, 421],
    ])
})
