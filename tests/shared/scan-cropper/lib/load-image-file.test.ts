import { gzipSync } from 'node:zlib'
import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import UTIF from 'utif'
import { MAX_IMAGE_EDGE, MAX_UPLOAD_BYTES } from '@shared/scan-cropper/constants/scanner'
import { loadImageFile } from '@shared/scan-cropper/lib/load-image-file'
import { bytesOf } from '@tests/support/scan-cropper/bytes-of'

const convertHeic = mock(async (): Promise<Blob | Blob[]> => new Blob(['jpeg'], { type: 'image/jpeg' }))
mock.module('heic2any', () => ({ default: convertHeic }))

const PIXEL = [10, 20, 30, 255]
const context = {
    drawImage: mock(),
    getImageData: mock(),
    putImageData: mock((image: ImageData) => image),
}
const decode = mock(async () => {})
const size = { width: 0, height: 0 }

const createFile = (name: string, content: string | Uint8Array<ArrayBuffer> = '', type = '') => new File([content], name, { type })
const failDecoding = async () => {
    throw new Error('decode')
}

const naturalSizeDescriptors = {
    naturalWidth: Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'naturalWidth') ?? {},
    naturalHeight: Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'naturalHeight') ?? {},
}

beforeEach(() => {
    size.width = 6000
    size.height = 3000
    decode.mockReset()
    context.drawImage.mockReset()
    context.getImageData.mockReset()
    context.putImageData.mockClear()
    convertHeic.mockClear()
    spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => Object.assign(Object.create(null), context))
    spyOn(HTMLImageElement.prototype, 'decode').mockImplementation(decode)
    Object.defineProperty(HTMLImageElement.prototype, 'naturalWidth', { configurable: true, get: () => size.width })
    Object.defineProperty(HTMLImageElement.prototype, 'naturalHeight', { configurable: true, get: () => size.height })
})

afterEach(() => {
    mock.restore()
    Object.defineProperties(HTMLImageElement.prototype, naturalSizeDescriptors)
})

describe('loadImageFile', () => {
    test('브라우저가 읽으면 그대로 쓰고 긴 변을 줄인다', async () => {
        const image = await loadImageFile(createFile('photo.heic'))

        expect([image.width, image.height, image.fileName]).toEqual([MAX_IMAGE_EDGE, MAX_IMAGE_EDGE / 2, 'photo.heic'])
        expect(convertHeic).not.toHaveBeenCalled()
    })

    test('HEIC 는 브라우저가 못 읽을 때만 JPEG 로 바꿔 다시 읽는다', async () => {
        decode.mockImplementationOnce(failDecoding)
        await loadImageFile(createFile('photo.heic'))

        expect(convertHeic).toHaveBeenCalledTimes(1)
        expect(decode).toHaveBeenCalledTimes(2)
    })

    test('HEIC 변환이 실패하면 heic 오류로 처리한다', async () => {
        decode.mockImplementation(failDecoding)
        convertHeic.mockImplementationOnce(failDecoding)

        await expect(loadImageFile(createFile('photo.heic'))).rejects.toMatchObject({ code: 'heic-failed' })
    })

    test('TIFF 는 브라우저가 못 읽을 때 직접 푼다', async () => {
        decode.mockImplementation(failDecoding)
        await loadImageFile(createFile('scan.tif', new Uint8Array(UTIF.encodeImage(Uint8Array.from(PIXEL), 1, 1))))

        expect([...context.putImageData.mock.calls[0][0].data]).toEqual(PIXEL)
    })

    test.each([
        ['a.tga', bytesOf([0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 24, 0, 30, 20, 10])],
        ['a.ppm', bytesOf('P6\n1 1\n255\n', [10, 20, 30])],
        ['a.qoi', bytesOf('qoif', [0, 0, 0, 1, 0, 0, 0, 1, 3, 0, 0xfe, 10, 20, 30, 0, 0, 0, 0, 0, 0, 0, 1])],
    ])('%s 는 브라우저에 맡기지 않고 직접 푼다', async (name, content) => {
        const image = await loadImageFile(createFile(name, content))

        expect([image.width, image.height]).toEqual([1, 1])
        expect([...context.putImageData.mock.calls[0][0].data]).toEqual(PIXEL)
        expect(decode).not.toHaveBeenCalled()
    })

    test('HDR 도 직접 푼다', async () => {
        await loadImageFile(createFile('a.hdr', bytesOf('#?RADIANCE\n\n-Y 1 +X 1\n', [128, 128, 128, 129])))

        expect(context.putImageData).toHaveBeenCalledTimes(1)
        expect(decode).not.toHaveBeenCalled()
    })

    test('SVGZ 는 압축을 풀어 브라우저로 읽는다', async () => {
        await loadImageFile(createFile('a.svgz', Uint8Array.from(gzipSync('<svg/>'))))

        expect(decode).toHaveBeenCalledTimes(1)
        expect(context.drawImage).toHaveBeenCalledTimes(1)
    })

    test.each([
        ['a.svg', createFile('a.svg')],
        ['a.svgz', createFile('a.svgz', Uint8Array.from(gzipSync('<svg/>')))],
    ])('그린 뒤 픽셀을 읽을 수 없는 %s 는 불러올 때 svg 오류로 처리한다', async (_name, file) => {
        context.getImageData.mockImplementation(() => {
            throw new DOMException('tainted', 'SecurityError')
        })

        await expect(loadImageFile(file)).rejects.toMatchObject({ code: 'svg-failed' })
    })

    test.each([
        ['a.svg', 'svg-failed'],
        ['a.jxl', 'jxl-failed'],
        ['a.jp2', 'jp2-failed'],
        ['a.png', 'unreadable'],
        ['a.txt', 'unsupported-format'],
    ])('읽지 못한 %s 는 %s 오류다', async (name, code) => {
        decode.mockImplementation(failDecoding)

        await expect(loadImageFile(createFile(name))).rejects.toMatchObject({ code })
    })

    test('40MB 를 넘으면 읽지 않고, 크기가 없는 그림은 빈 그림으로 본다', async () => {
        const large = createFile('a.png')
        Object.defineProperty(large, 'size', { value: MAX_UPLOAD_BYTES + 1 })
        await expect(loadImageFile(large)).rejects.toMatchObject({ code: 'too-large' })
        expect(decode).not.toHaveBeenCalled()

        size.width = 0
        await expect(loadImageFile(createFile('a.png'))).rejects.toMatchObject({ code: 'empty-image' })
    })
})
