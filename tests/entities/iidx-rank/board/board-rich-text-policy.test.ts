import { describe, expect, test } from 'bun:test'
import { BOARD_RICH_TEXT_POLICY } from '@entities/iidx-rank/board/board-rich-text-policy'
import { parseRichTextDocument } from '@shared/lib/rich-text/parse-rich-text-document'
import { getRichTextHeadingTag } from '@shared/lib/rich-text/rich-text-policy'

const FILE_ID = '3f2b8c1e-5a47-4d9e-9b3a-1c2d3e4f5a6b'
const BOARD_IMAGE_SOURCE = `/api/files/board/${FILE_ID}.png`
const MAX_IMAGES = 20
const MAX_BYTES = 204_800

const parse = (...content: unknown[]) => parseRichTextDocument({ type: 'doc', content }, BOARD_RICH_TEXT_POLICY)
const image = (src: string) => ({ type: 'image', attrs: { src } })
const paragraph = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] })
const heading = (level: number) => ({ type: 'heading', attrs: { level }, content: [{ type: 'text', text: '제목' }] })
const getEmptyTextBytes = () => new TextEncoder().encode(JSON.stringify({ type: 'doc', content: [paragraph('')] })).byteLength

describe('게시판 본문 규칙', () => {
    test.each(['jpg', 'png', 'webp', 'gif'])('게시판에 올린 %s 그림을 받는다', (extension) => {
        expect(parse(image(`/api/files/board/${FILE_ID}.${extension}`)).ok).toBe(true)
    })

    test.each([
        'https://example.com/image.png',
        `https://example.com${BOARD_IMAGE_SOURCE}`,
        'data:image/png;base64,AAAA',
        `/api/files/avatar/${FILE_ID}.png`,
        `/api/files/board/../avatar/${FILE_ID}.png`,
        `/api/files/board/${FILE_ID}.svg`,
        `/api/files/board/${FILE_ID}.avif`,
        `${BOARD_IMAGE_SOURCE}?size=1`,
        `${BOARD_IMAGE_SOURCE}/../x.png`,
    ])('게시판에 올린 파일이 아닌 %s 를 거절한다', (src) => {
        expect(parse(image(src))).toEqual({ ok: false, reason: 'INVALID_ATTRIBUTE' })
    })

    test('그림은 20장까지 받는다', () => {
        const images = Array.from({ length: MAX_IMAGES }, () => image(BOARD_IMAGE_SOURCE))

        expect(parse(...images).ok).toBe(true)
        expect(parse(...images, image(BOARD_IMAGE_SOURCE))).toEqual({ ok: false, reason: 'TOO_MANY_IMAGES' })
    })

    test('본문은 200KB 까지 받는다', () => {
        const longestText = 'a'.repeat(MAX_BYTES - getEmptyTextBytes())

        expect(parse(paragraph(longestText)).ok).toBe(true)
        expect(parse(paragraph(`${longestText}a`))).toEqual({ ok: false, reason: 'TOO_LARGE' })
    })

    test('제목은 2단계와 3단계만 받고 글 제목 h1 아래의 h2 와 h3 로 그린다', () => {
        expect([1, 2, 3, 4].map((level) => parse(heading(level)).ok)).toEqual([false, true, true, false])
        expect([2, 3].map((level) => getRichTextHeadingTag(BOARD_RICH_TEXT_POLICY.headingTags, level))).toEqual(['h2', 'h3'])
    })
})
