import { describe, expect, test } from 'bun:test'
import { getBadgeImageUrl } from '@entities/badge/badge-image/badge-image-path'
import { createBadgeWithId } from '@entities/badge/badge-set/badge-set'
import { buildBadgeOutput, OUTPUT_FORMATS } from '@entities/badge/badge-set/build-badge-output'

const BADGE = createBadgeWithId('one', 'docker', 250)
const SPECIAL_BADGE = { ...BADGE, text: 'a](b) & "c"' }

const readImage = (html: string) => new DOMParser().parseFromString(html, 'text/html').querySelector('img')

describe('buildBadgeOutput', () => {
    test('배지마다 한 줄이고 크기는 HTML 에만 절반으로 적는다', () => {
        const url = getBadgeImageUrl(BADGE, 'png-2')
        const outputs = OUTPUT_FORMATS.map((outputFormat) => buildBadgeOutput([BADGE, BADGE], { outputFormat, imageFormat: 'png-2' }).split('\n'))

        expect(outputs.map((lines) => lines.length)).toEqual([2, 2, 2])
        expect(outputs.map(([line]) => line)).toEqual([
            `![Docker](${url})`,
            `<img src="${url.replaceAll('&', '&amp;')}" width="125" height="25" alt="Docker">`,
            url,
        ])
    })

    test('글자의 특수 문자가 결과를 깨지 않는다', () => {
        const url = getBadgeImageUrl(SPECIAL_BADGE, 'svg')
        const image = readImage(buildBadgeOutput([SPECIAL_BADGE], { outputFormat: 'html', imageFormat: 'svg' }))

        expect(buildBadgeOutput([SPECIAL_BADGE], { outputFormat: 'markdown', imageFormat: 'svg' })).toBe(`![a\\](b) & "c"](${url})`)
        expect(image?.getAttribute('src')).toBe(url)
        expect(image?.getAttribute('alt')).toBe(SPECIAL_BADGE.text)
    })

    test.each([
        ['a\\[b', 'a\\\\\\[b'],
        ['a\n\nb', 'a b'],
        ['`<b>', '\\`\\<b>'],
        ['&copy; R&D', '\\&copy; R&D'],
        ['', 'Docker'],
    ])('Markdown 의 대체 글자 %p', (text, alt) => {
        const output = buildBadgeOutput([{ ...BADGE, text }], { outputFormat: 'markdown', imageFormat: 'svg' })

        expect(output.startsWith(`![${alt}](https://`)).toBe(true)
    })

    test('빈 묶음은 빈 글자다', () => {
        expect(buildBadgeOutput([], { outputFormat: 'html', imageFormat: 'svg' })).toBe('')
    })
})
