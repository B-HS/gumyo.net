import { describe, expect, test } from 'bun:test'
import { hasPastedContent, keepAllowedImages } from '@features/rich-text/pasted-html'
import { FILE_POLICY, WEB_POLICY } from '@tests/support/rich-text-test-policy'

const FILE_PATH = '/api/files/board/0123abcd-0123-0123-0123-0123456789ab.png'
const FILE_URL = `${window.location.origin}${FILE_PATH}`
const WEB_URL = 'https://cdn.example.com/a.png'

const createImage = (src: string) => `<img src="${src}">`

describe('keepAllowedImages', () => {
    test('같은 사이트의 전체 주소를 경로로 바꾸고 다른 곳의 그림은 지운다', () => {
        const html = `<p>글</p>${createImage(FILE_URL)}${createImage(FILE_PATH)}${createImage(WEB_URL)}`

        expect(keepAllowedImages(html, FILE_POLICY.resolveImageSource)).toBe(`<p>글</p>${createImage(FILE_PATH)}${createImage(FILE_PATH)}`)
    })

    test('바깥 주소를 받는 정책은 http 주소를 그대로 두고 나머지를 지운다', () => {
        const html = `${createImage(WEB_URL)}${createImage(FILE_URL)}${createImage('/relative.png')}${createImage('data:image/png;base64,AAAA')}<img>`

        expect(keepAllowedImages(html, WEB_POLICY.resolveImageSource)).toBe(`${createImage(WEB_URL)}${createImage(FILE_URL)}`)
    })

    test('그림이 없는 HTML 은 손대지 않는다', () => {
        const html = '<b>굵게<b>'

        expect(keepAllowedImages(html, WEB_POLICY.resolveImageSource)).toBe(html)
    })
})

test('글자나 남는 그림이 있으면 붙여넣은 내용이 있다고 본다', () => {
    const hasContent = (html: string) => hasPastedContent(html, FILE_POLICY.resolveImageSource)

    expect([`<p>글</p>${createImage(WEB_URL)}`, createImage(FILE_URL)].map(hasContent)).toEqual([true, true])
    expect([createImage(WEB_URL), '<p> </p>'].map(hasContent)).toEqual([false, false])
})
