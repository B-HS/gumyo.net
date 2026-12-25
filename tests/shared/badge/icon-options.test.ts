import { describe, expect, test } from 'bun:test'
import { readdir } from 'node:fs/promises'
import sharp from 'sharp'
import { ICON_OPTIONS } from '@shared/badge/constants/icon-options'

const ICON_DIRECTORY = 'public/sites/badge/static/icon'
const UNLISTED_FILES = ['bicon.png']
const LOW_CONTRAST_REASONS: Record<string, string> = {
    ts: '파란 상자 안에 흰 글자가 있다',
    js: '노란 상자 안에 검은 글자가 있다',
    react: '밝기가 아니라 색조로 구분된다',
}
const MIN_CONTRAST = 2
const OPAQUE_ALPHA = 200

const getLuminance = (channels: readonly number[]) => {
    const [red = 0, green = 0, blue = 0] = channels.map((channel) => {
        const value = channel / 255
        return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

const getVisibleShare = async (icon: string, backgroundColor: string) => {
    const pixels = await sharp(`${ICON_DIRECTORY}/${icon}.svg`, { density: 300 })
        .resize(100, 100, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .ensureAlpha()
        .raw()
        .toBuffer()
    const background = getLuminance([1, 3, 5].map((start) => Number.parseInt(backgroundColor.slice(start, start + 2), 16)))
    const contrasts = Array.from({ length: pixels.length / 4 }, (_, index) => pixels.subarray(index * 4, index * 4 + 4))
        .filter((pixel) => (pixel[3] ?? 0) >= OPAQUE_ALPHA)
        .map((pixel) => getLuminance([...pixel.subarray(0, 3)]))
        .map((luminance) => (Math.max(luminance, background) + 0.05) / (Math.min(luminance, background) + 0.05))

    return contrasts.filter((contrast) => contrast >= MIN_CONTRAST).length / contrasts.length
}

describe('ICON_OPTIONS', () => {
    test('목록과 폴더의 파일이 서로 빠짐없이 맞는다', async () => {
        const files = await readdir(ICON_DIRECTORY)

        expect(files.toSorted()).toEqual([...ICON_OPTIONS.map(({ value }) => `${value}.svg`), ...UNLISTED_FILES].toSorted())
        expect(ICON_OPTIONS).toHaveLength(18)
    })

    test.each(ICON_OPTIONS.map(({ value }) => value))('%s 는 크기를 바꿔도 잘리지 않게 viewBox 가 있다', async (icon) => {
        expect(await Bun.file(`${ICON_DIRECTORY}/${icon}.svg`).text()).toMatch(/<svg[^>]*\sviewBox=/)
    })

    test.each(ICON_OPTIONS.filter(({ value }) => !(value in LOW_CONTRAST_REASONS)).map(({ value, backgroundColor }) => [value, backgroundColor]))(
        '%s 아이콘은 미리 정한 배경 %s 에서 절반 넘게 보인다',
        async (icon, backgroundColor) => {
            expect(await getVisibleShare(icon, backgroundColor)).toBeGreaterThan(0.5)
        },
    )
})
