import { expect, test } from 'bun:test'
import sharp from 'sharp'
import { readPhotoFile } from '@shared/rirekisyo/lib/photo/read-photo-file'

const CAMERA_NAME = 'Fictional Camera'
const LATITUDE = '35/1 40/1 0/1'
const SIZE = { width: 24, height: 16 }
const FORMATS = ['jpeg', 'png', 'webp', 'avif'] as const

const createPhoto = async (format: (typeof FORMATS)[number], orientation: number) => {
    const pixels = Buffer.from(Array.from({ length: SIZE.width * SIZE.height * 3 }, (_, index) => (index * 7) % 256))
    const image = sharp(pixels, { raw: { ...SIZE, channels: 3 } }).toFormat(format)
    return image
        .withExif({ IFD0: { Make: CAMERA_NAME }, IFD3: { GPSLatitude: LATITUDE } })
        .withMetadata({ orientation })
        .toBuffer()
}

const toFile = (bytes: Uint8Array, type: string) => new File([Uint8Array.from(bytes)], 'photo', { type })
const toBytes = (dataUrl: string | null) => Buffer.from(dataUrl?.split(',')[1] ?? '', 'base64')
const readPixels = (bytes: Buffer) => sharp(bytes).raw().toBuffer()

test.each(FORMATS)('%s 의 촬영 정보만 지우고 픽셀은 그대로 둔다', async (format) => {
    const original = await createPhoto(format, 1)
    const dataUrl = await readPhotoFile(toFile(original, `image/${format}`))
    const saved = toBytes(dataUrl)

    expect(original.includes(CAMERA_NAME)).toBe(true)
    expect(saved.includes(CAMERA_NAME)).toBe(false)
    expect(dataUrl?.startsWith(`data:image/${format};base64,`)).toBe(true)
    expect((await readPixels(saved)).equals(await readPixels(original))).toBe(true)
})

test.each(['jpeg', 'png', 'webp'] as const)('%s 를 돌려 보이는 값은 남긴다', async (format) => {
    const original = await createPhoto(format, 6)
    const saved = toBytes(await readPhotoFile(toFile(original, `image/${format}`)))

    expect(await Promise.all([original, saved].map(async (bytes) => (await sharp(bytes).metadata()).orientation))).toEqual([6, 6])
    expect(original.includes(CAMERA_NAME)).toBe(true)
    expect(saved.includes(CAMERA_NAME)).toBe(false)
})

test('JPEG 의 끝 뒤에 붙은 자료를 지운다', async () => {
    const photo = await createPhoto('jpeg', 1)
    const saved = toBytes(await readPhotoFile(toFile(Buffer.concat([photo, Buffer.from(CAMERA_NAME)]), 'image/jpeg')))

    expect(saved.includes(CAMERA_NAME)).toBe(false)
    expect((await readPixels(saved)).equals(await readPixels(photo))).toBe(true)
})

test('AVIF 의 그림이 아닌 상자는 크기를 두고 내용만 지운다', async () => {
    const photo = await createPhoto('avif', 1)
    const video = Buffer.from(`0000mpvd${CAMERA_NAME}`)
    video.writeUInt32BE(video.length)
    const original = Buffer.concat([photo, video])
    const saved = toBytes(await readPhotoFile(toFile(original, 'image/avif')))

    expect(saved.length).toBe(original.length)
    expect(saved.includes(CAMERA_NAME)).toBe(false)
    expect((await readPixels(saved)).equals(await readPixels(photo))).toBe(true)
})

test('GIF 의 주석과 XMP 를 지우고 프레임과 반복은 둔다', async () => {
    const frames = await Promise.all(
        ['#ff0000', '#0000ff'].map((background) =>
            sharp({ create: { ...SIZE, channels: 3, background } })
                .png()
                .toBuffer(),
        ),
    )
    const photo = await sharp(frames, { join: { animated: true } })
        .gif({ loop: 3 })
        .toBuffer()
    const note = Buffer.concat([Buffer.from([CAMERA_NAME.length]), Buffer.from(CAMERA_NAME), Buffer.from([0])])
    const comment = Buffer.concat([Buffer.from([0x21, 0xfe]), note])
    const xmp = Buffer.concat([Buffer.from([0x21, 0xff, 11]), Buffer.from('XMP DataXMP'), note])
    const saved = toBytes(await readPhotoFile(toFile(Buffer.concat([photo.subarray(0, -1), comment, xmp, photo.subarray(-1)]), 'image/gif')))

    expect(saved.equals(photo)).toBe(true)
    expect((await sharp(saved, { animated: true }).metadata()).pages).toBe(2)
})

test('SVG 의 metadata 를 지우고 그림은 둔다', async () => {
    const [head, picture] = ['<?xml version="1.0"?>\n<!-- 見本 -->\n<svg xmlns="http://www.w3.org/2000/svg">', '<path d="M0 0h1"/></svg>']
    const original = Buffer.from(`${head}<metadata id="a"><b/>${CAMERA_NAME}</metadata><metadata/>${picture}`)

    expect(toBytes(await readPhotoFile(toFile(original, 'image/svg+xml'))).toString()).toBe(head + picture)
})

test('지울 것이 없는 파일은 그대로 읽고, 확인할 수 없는 파일은 알린 형식과 관계없이 받지 않는다', async () => {
    const drawing = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')

    expect(toBytes(await readPhotoFile(toFile(drawing, 'image/svg+xml'))).equals(drawing)).toBe(true)
    expect(await readPhotoFile(toFile(Buffer.from('II*\0unknown'), 'image/tiff'))).toBeNull()
    expect(await readPhotoFile(toFile(Buffer.from('II*\0unknown'), 'image/svg+xml'))).toBeNull()
    expect(await readPhotoFile(toFile(Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0xff, 0xff, 0]), 'image/jpeg'))).toBeNull()
})
