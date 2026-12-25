import { describe, expect, test } from 'bun:test'
import { isValidYoutubeUrl } from '@tiptap/extension-youtube'
import { parseRichTextDocument } from '@shared/lib/rich-text/parse-rich-text-document'
import {
    EMPTY_RICH_TEXT_DOCUMENT,
    getRichTextImageSources,
    getRichTextPlainText,
    isRichTextEmpty,
    type RichTextDocument,
    toPlainDocument,
} from '@shared/lib/rich-text/rich-text-document'
import { RICH_TEXT_YOUTUBE_URL_PATTERN } from '@shared/lib/rich-text/rich-text.constant'
import { WEB_POLICY } from '@tests/support/rich-text-test-policy'

const text = (value: string): RichTextDocument => ({ type: 'text', text: value })
const paragraph = (value: string): RichTextDocument => ({ type: 'paragraph', content: [text(value)] })
const heading = (value: string): RichTextDocument => ({ type: 'heading', attrs: { level: 2 }, content: [text(value)] })
const image = (src: unknown): RichTextDocument => ({ type: 'image', attrs: { src, alt: null } })
const youtube = (src: string): RichTextDocument => ({ type: 'youtube', attrs: { src } })
const documentOf = (...content: RichTextDocument[]): RichTextDocument => ({ type: 'doc', content })

describe('getRichTextPlainText', () => {
    test('블록은 줄바꿈으로 나누고 인라인 글자는 이어 붙인다', () => {
        const document = documentOf(
            heading('제목'),
            { type: 'paragraph', content: [text('첫 '), { ...text('문장'), marks: [{ type: 'bold' }] }, { type: 'hardBreak' }, text('둘째 줄')] },
            image('/a.png'),
            { type: 'bulletList', content: [{ type: 'listItem', content: [paragraph('항목')] }] },
        )

        expect(getRichTextPlainText(document)).toBe('제목\n첫 문장\n둘째 줄\n항목')
    })

    test('글자가 없는 문서는 빈 문자열이다', () => {
        expect(getRichTextPlainText(EMPTY_RICH_TEXT_DOCUMENT)).toBe('')
        expect(getRichTextPlainText(documentOf(image('/a.png')))).toBe('')
    })
})

describe('isRichTextEmpty', () => {
    test('글자도 이미지도 없으면 비어 있다', () => {
        expect(isRichTextEmpty(EMPTY_RICH_TEXT_DOCUMENT)).toBe(true)
        expect(isRichTextEmpty(documentOf())).toBe(true)
        expect(isRichTextEmpty(documentOf({ type: 'paragraph' }))).toBe(true)
        expect(isRichTextEmpty(documentOf(paragraph('   '), paragraph('\n\t')))).toBe(true)
        expect(isRichTextEmpty(documentOf({ type: 'paragraph', content: [{ type: 'hardBreak' }] }, { type: 'horizontalRule' }))).toBe(true)
    })

    test('글자가 있으면 비어 있지 않다', () => {
        expect(isRichTextEmpty(documentOf(paragraph('본문')))).toBe(false)
        expect(isRichTextEmpty(documentOf(heading('제목')))).toBe(false)
        expect(isRichTextEmpty(documentOf({ type: 'bulletList', content: [{ type: 'listItem', content: [paragraph(' a ')] }] }))).toBe(false)
    })

    test('이미지나 유튜브만 있어도 비어 있지 않다', () => {
        expect(isRichTextEmpty(documentOf(image('/api/files/board/a.png')))).toBe(false)
        expect(isRichTextEmpty(documentOf(youtube('https://youtu.be/dQw4w9WgXcQ')))).toBe(false)
    })

    test('객체가 아닌 값은 비어 있다', () => {
        for (const value of [null, undefined, '본문', 1, []]) expect(isRichTextEmpty(value)).toBe(true)
    })
})

describe('getRichTextImageSources', () => {
    test('중첩된 이미지까지 문서 순서대로 모으고 유튜브는 세지 않는다', () => {
        const document = documentOf(image('/api/files/board/a.png'), paragraph('글'), youtube('https://youtu.be/dQw4w9WgXcQ'), {
            type: 'blockquote',
            content: [image('https://example.com/b.png')],
        })

        expect(getRichTextImageSources(document)).toEqual(['/api/files/board/a.png', 'https://example.com/b.png'])
    })

    test('주소가 문자열이 아닌 이미지는 빈 문자열로 센다', () => {
        expect(getRichTextImageSources(documentOf(image(null), { type: 'image' }, { type: 'image', attrs: {} }))).toEqual(['', '', ''])
    })

    test('이미지가 없으면 빈 목록이다', () => {
        expect(getRichTextImageSources(documentOf(paragraph('글')))).toEqual([])
    })
})

test('ProseMirror 가 만든 프로토타입 없는 속성을 순수 객체로 바꾼다', () => {
    const editorDocument = WEB_POLICY.schema.nodeFromJSON(documentOf(heading('제목'))).toJSON()
    const plain = toPlainDocument(editorDocument)

    expect(Object.getPrototypeOf(editorDocument.content[0].attrs)).toBeNull()
    expect(Object.getPrototypeOf(plain.content?.[0]?.attrs)).toBe(Object.prototype)
    expect(plain).toEqual(documentOf(heading('제목')))
    expect(parseRichTextDocument(plain, WEB_POLICY).ok).toBe(true)
})

test.each([
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=30s',
    'https://m.youtube.com/shorts/dQw4w9WgXcQ',
    'https://youtu.be/dQw4w9WgXcQ?si=abc',
    'youtube.com/watch?v=dQw4w9WgXcQ',
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
    'https://www.youtube.com/playlist?list=PL1',
    'https://www.youtube.com/',
    'https://www.youtube.com.example.com/embed/a',
    'https://example.com/youtube.com/watch',
    'HTTPS://WWW.YOUTUBE.COM/embed/a',
    'https://youtu.be/a b',
    '',
])('편집기가 받는 영상 주소와 저장할 때 받는 주소가 같다: %s', (url) => {
    expect(RICH_TEXT_YOUTUBE_URL_PATTERN.test(url)).toBe(Boolean(isValidYoutubeUrl(url)))
})
