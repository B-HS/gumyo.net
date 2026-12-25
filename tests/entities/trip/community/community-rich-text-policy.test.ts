import { describe, expect, test } from 'bun:test'
import { COMMUNITY_RICH_TEXT_POLICY } from '@entities/trip/community/community-rich-text-policy'
import { parseRichTextDocument } from '@shared/lib/rich-text/parse-rich-text-document'
import type { RichTextDocument } from '@shared/lib/rich-text/rich-text-document'

const OLD_MAX_JSON_LENGTH = 200_000

const documentOf = (...content: RichTextDocument[]): RichTextDocument => ({ type: 'doc', content })
const paragraph = (text: string, marks?: RichTextDocument['marks']): RichTextDocument => ({
    type: 'paragraph',
    content: [{ type: 'text', text, ...(marks && { marks }) }],
})
const parse = (document: unknown) => parseRichTextDocument(document, COMMUNITY_RICH_TEXT_POLICY)

const STORED_LINK_ATTRIBUTES = { href: 'https://example.com', target: '_blank', rel: 'noopener noreferrer', class: null, title: null }
const STORED_IMAGE = { type: 'image', attrs: { src: 'https://cdn.example.com/a.png', alt: '사진', title: null, width: null, height: null } }
const STORED_YOUTUBE = { type: 'youtube', attrs: { src: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', start: 0, width: 640, height: 360 } }

describe('저장된 본문', () => {
    test('옛 편집기가 만든 블록과 글자 모양이 모두 남는다', () => {
        const content: RichTextDocument[] = [
            { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: '큰 제목' }] },
            { type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text: '작은 제목' }] },
            paragraph('굵게', [{ type: 'bold' }]),
            paragraph('기울임', [{ type: 'italic' }]),
            paragraph('취소선', [{ type: 'strike' }]),
            { type: 'bulletList', content: [{ type: 'listItem', content: [paragraph('항목')] }] },
            { type: 'orderedList', attrs: { start: 3, type: null }, content: [{ type: 'listItem', content: [paragraph('항목')] }] },
            { type: 'blockquote', content: [paragraph('인용')] },
            { type: 'codeBlock', attrs: { language: null }, content: [{ type: 'text', text: 'const a = 1' }] },
            STORED_IMAGE,
            STORED_YOUTUBE,
        ]
        expect(parse(documentOf(...content))).toEqual({ ok: true, document: documentOf(...content) })
    })

    test('링크는 주소를 유지하고 rel 만 새 값으로 바뀐다', () => {
        const result = parse(documentOf(paragraph('링크', [{ type: 'link', attrs: STORED_LINK_ATTRIBUTES }])))
        expect(result).toEqual({
            ok: true,
            document: documentOf(paragraph('링크', [{ type: 'link', attrs: { ...STORED_LINK_ATTRIBUTES, rel: 'noopener noreferrer nofollow' } }])),
        })
    })

    test('그림이나 유튜브만 있는 본문도 통과한다', () => {
        expect(parse(documentOf(STORED_IMAGE)).ok).toBe(true)
        expect(parse(documentOf(STORED_YOUTUBE)).ok).toBe(true)
    })

    test('옛 글자 수 상한에 찬 한글 본문도 통과한다', () => {
        const emptyLength = JSON.stringify(documentOf(paragraph(''))).length
        const document = documentOf(paragraph('가'.repeat(OLD_MAX_JSON_LENGTH - emptyLength)))
        expect(JSON.stringify(document)).toHaveLength(OLD_MAX_JSON_LENGTH)
        expect(parse(document).ok).toBe(true)
    })
})

describe('받지 않는 본문', () => {
    test.each(['javascript:alert(1)', 'data:image/png;base64,AAAA', '/uploads/a.png'])('그림 주소 %s 를 거절한다', (src) => {
        expect(parse(documentOf({ type: 'image', attrs: { src } }))).toEqual({ ok: false, reason: 'INVALID_ATTRIBUTE' })
    })

    test('편집기에서 끈 가로줄, 밑줄, 인라인 코드를 거절한다', () => {
        const disallowed = [{ type: 'horizontalRule' }, paragraph('밑줄', [{ type: 'underline' }]), paragraph('코드', [{ type: 'code' }])]
        expect(disallowed.map((node) => parse(documentOf(node)))).toEqual(disallowed.map(() => ({ ok: false, reason: 'INVALID_STRUCTURE' })))
    })
})
