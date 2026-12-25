import { describe, expect, test } from 'bun:test'
import { type RichTextDocument, toPlainDocument } from '@shared/lib/rich-text/rich-text-document'
import { omitDisallowedRichText, parseRichTextDocument } from '@shared/lib/rich-text/parse-rich-text-document'
import { RICH_TEXT_LINK_HTML_ATTRIBUTES } from '@shared/lib/rich-text/rich-text.constant'
import { FILE_POLICY, FILE_POLICY_MAX_IMAGES, WEB_POLICY } from '@tests/support/rich-text-test-policy'

const BOARD_IMAGE_SOURCE = '/api/files/board/3f2b8c1e-5a47-4d9e-9b3a-1c2d3e4f5a6b.png'
const AVATAR_IMAGE_SOURCE = '/api/files/avatar/3f2b8c1e-5a47-4d9e-9b3a-1c2d3e4f5a6b.png'
const NESTING_BEYOND_LIMIT = 5000
const WEB_IMAGE_SOURCE = 'https://cdn.example.com/a.png'
const YOUTUBE_SOURCE = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'

const text = (value: string, marks?: RichTextDocument['marks']): RichTextDocument => ({ type: 'text', text: value, ...(marks && { marks }) })
const paragraph = (...content: RichTextDocument[]): RichTextDocument => ({ type: 'paragraph', content })
const documentOf = (...content: RichTextDocument[]): RichTextDocument => ({ type: 'doc', content })
const doc = (...content: unknown[]) => ({ type: 'doc', content })
const image = (src: unknown, attrs: RichTextDocument['attrs'] = {}): RichTextDocument => ({ type: 'image', attrs: { src, ...attrs } })
const link = (attrs: RichTextDocument['attrs']) => ({ type: 'link', attrs })
const nest = (depth: number, wrap: (inner: unknown) => unknown, innermost: unknown): unknown =>
    Array.from({ length: depth }).reduce((inner) => wrap(inner), innermost)

const youtube = (attrs: RichTextDocument['attrs']): RichTextDocument => ({ type: 'youtube', attrs })
const parseFile = (input: unknown) => parseRichTextDocument(input, FILE_POLICY)
const parseWeb = (input: unknown) => parseRichTextDocument(input, WEB_POLICY)

describe('리치 텍스트 검증', () => {
    test('허용된 노드와 마크로 구성된 문서를 통과시킵니다', () => {
        const result = parseFile(
            doc(
                { type: 'heading', attrs: { level: 2 }, content: [text('제목')] },
                paragraph(text('굵게', [{ type: 'bold' }, { type: 'underline' }]), { type: 'hardBreak' }, text('기울임', [{ type: 'italic' }])),
                paragraph(text('링크', [link({ href: 'https://example.com/path?query=1' })])),
                { type: 'bulletList', content: [{ type: 'listItem', content: [paragraph(text('항목'))] }] },
                { type: 'orderedList', attrs: { start: 3, type: 'a' }, content: [{ type: 'listItem', content: [paragraph(text('순서'))] }] },
                { type: 'blockquote', content: [paragraph(text('인용', [{ type: 'strike' }]))] },
                { type: 'codeBlock', attrs: { language: 'ts' }, content: [text('const a = 1')] },
                { type: 'horizontalRule' },
                image(BOARD_IMAGE_SOURCE, { alt: '설명', width: 320, height: 240 }),
            ),
        )

        expect(result.ok).toBe(true)
    })

    test('스키마에 없는 속성과 필드를 제거하고 기본값을 채웁니다', () => {
        const result = parseFile(
            doc(
                {
                    ...paragraph(text('본문', [link({ href: 'http://example.com', onclick: 'alert(1)' })])),
                    attrs: { style: 'color:red' },
                    extra: true,
                },
                image(BOARD_IMAGE_SOURCE, { onerror: 'alert(1)' }),
            ),
        )

        expect(result).toEqual({
            ok: true,
            document: {
                type: 'doc',
                content: [
                    {
                        type: 'paragraph',
                        content: [
                            {
                                type: 'text',
                                text: '본문',
                                marks: [{ type: 'link', attrs: { href: 'http://example.com', title: null, ...RICH_TEXT_LINK_HTML_ATTRIBUTES } }],
                            },
                        ],
                    },
                    { type: 'image', attrs: { src: BOARD_IMAGE_SOURCE, alt: null, title: null, width: null, height: null } },
                ],
            },
        })
    })

    test('표시용 속성은 안전한 값으로 정규화합니다', () => {
        const result = parseFile(
            doc(
                paragraph(text('링크', [link({ href: 'https://example.com', target: '_self', rel: 'opener', class: 'fixed inset-0', title: 7 })])),
                { type: 'codeBlock', attrs: { language: 'ts fixed inset-0' }, content: [text('code')] },
                { type: 'orderedList', attrs: { start: 'x', type: {} }, content: [{ type: 'listItem', content: [paragraph(text('순서'))] }] },
                image(BOARD_IMAGE_SOURCE, { alt: {}, title: 1, width: '100%', height: -1 }),
            ),
        )

        expect(result.ok && result.document.content).toEqual([
            {
                type: 'paragraph',
                content: [
                    {
                        type: 'text',
                        text: '링크',
                        marks: [
                            {
                                type: 'link',
                                attrs: {
                                    href: 'https://example.com',
                                    title: null,
                                    target: '_blank',
                                    rel: 'noopener noreferrer nofollow',
                                    class: null,
                                },
                            },
                        ],
                    },
                ],
            },
            { type: 'codeBlock', attrs: { language: null }, content: [{ type: 'text', text: 'code' }] },
            {
                type: 'orderedList',
                attrs: { start: 1, type: null },
                content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: '순서' }] }] }],
            },
            { type: 'image', attrs: { src: BOARD_IMAGE_SOURCE, alt: null, title: null, width: null, height: null } },
        ])
    })

    test('루트가 doc이 아니거나 객체가 아닌 입력을 거부합니다', () => {
        for (const input of [paragraph(text('본문')), text('본문'), null, undefined, 'doc', 1, [], {}])
            expect(parseFile(input)).toEqual({ ok: false, reason: 'INVALID_STRUCTURE' })
    })

    test('허용되지 않은 노드·마크와 잘못된 구조를 거부합니다', () => {
        for (const input of [
            doc({ type: 'iframe', attrs: { src: 'https://example.com' } }),
            doc(paragraph({ type: 'script', content: [text('alert(1)')] })),
            doc(paragraph(text('본문', [{ type: 'textStyle', attrs: { color: 'red' } }]))),
            doc(paragraph(paragraph(text('본문')))),
            doc(paragraph(text(''))),
            doc(text('본문')),
            doc({ type: 'bulletList', content: [paragraph(text('항목'))] }),
        ])
            expect(parseFile(input)).toEqual({ ok: false, reason: 'INVALID_STRUCTURE' })
    })

    test('http·https가 아닌 링크를 거부합니다', () => {
        for (const href of [
            'javascript:alert(1)',
            ' javascript:alert(1)',
            'JAVASCRIPT:alert(1)',
            'data:text/html,x',
            'mailto:a@example.com',
            '//example.com',
            '/board',
            '',
            null,
            { href: 'https://example.com' },
        ])
            expect(parseFile(doc(paragraph(text('링크', [link({ href })]))))).toEqual({ ok: false, reason: 'INVALID_ATTRIBUTE' })
    })

    test('게시판 파일 주소가 아닌 이미지 src를 거부합니다', () => {
        for (const src of [
            'https://example.com/image.png',
            `https://example.com${BOARD_IMAGE_SOURCE}`,
            'data:image/png;base64,AAAA',
            'javascript:alert(1)',
            AVATAR_IMAGE_SOURCE,
            `${BOARD_IMAGE_SOURCE}?size=1`,
            `${BOARD_IMAGE_SOURCE}/../x.png`,
            '/api/files/board/../avatar/3f2b8c1e-5a47-4d9e-9b3a-1c2d3e4f5a6b.png',
            '/api/files/board/3f2b8c1e-5a47-4d9e-9b3a-1c2d3e4f5a6b.svg',
            { toString: BOARD_IMAGE_SOURCE },
            [BOARD_IMAGE_SOURCE],
            null,
        ])
            expect(parseFile(doc(image(src)))).toEqual({ ok: false, reason: 'INVALID_ATTRIBUTE' })
    })

    test('허용 범위 밖의 제목 단계를 거부합니다', () => {
        for (const level of [1, 4, 9, '2', null])
            expect(parseFile(doc({ type: 'heading', attrs: { level }, content: [text('제목')] }))).toEqual({
                ok: false,
                reason: 'INVALID_ATTRIBUTE',
            })

        for (const level of [2, 3]) expect(parseFile(doc({ type: 'heading', attrs: { level }, content: [text('제목')] })).ok).toBe(true)
    })

    test('이미지는 상한 개수까지만 허용합니다', () => {
        const images = (count: number) => Array.from({ length: count }, () => image(BOARD_IMAGE_SOURCE))

        expect(parseFile(doc(...images(FILE_POLICY_MAX_IMAGES))).ok).toBe(true)
        expect(parseFile(doc(...images(FILE_POLICY_MAX_IMAGES + 1)))).toEqual({ ok: false, reason: 'TOO_MANY_IMAGES' })
    })

    test('글자도 이미지도 없는 문서를 거부합니다', () => {
        for (const input of [
            doc({ type: 'paragraph' }),
            doc(paragraph(text('   '))),
            doc(paragraph({ type: 'hardBreak' })),
            doc({ type: 'horizontalRule' }),
        ])
            expect(parseFile(input)).toEqual({ ok: false, reason: 'EMPTY' })

        expect(parseFile(doc(image(BOARD_IMAGE_SOURCE))).ok).toBe(true)
    })

    test('직렬화 크기가 상한을 넘으면 거부합니다', () => {
        expect(parseFile(doc(paragraph(text('가'.repeat(FILE_POLICY.maxBytes)))))).toEqual({ ok: false, reason: 'TOO_LARGE' })
        expect(parseFile(doc(paragraph(text('a'.repeat(FILE_POLICY.maxBytes)))))).toEqual({ ok: false, reason: 'TOO_LARGE' })
    })

    test('정리하면서 링크 속성이 붙어 상한을 넘은 문서를 거부합니다', () => {
        const input = doc(...Array.from({ length: 20 }, () => paragraph(text('링크', [link({ href: 'https://example.com' })]))))
        const inputBytes = new TextEncoder().encode(JSON.stringify(input)).byteLength
        const result = parseFile(input)
        const savedBytes = new TextEncoder().encode(JSON.stringify(result.ok && result.document)).byteLength

        expect(parseRichTextDocument(input, { ...FILE_POLICY, maxBytes: inputBytes })).toEqual({ ok: false, reason: 'TOO_LARGE' })
        expect(parseRichTextDocument(input, { ...FILE_POLICY, maxBytes: savedBytes })).toEqual(result)
    })

    test('지나치게 깊게 중첩된 입력을 스택 오버플로 없이 거부합니다', () => {
        const deepContent = doc(nest(NESTING_BEYOND_LIMIT, (inner) => ({ type: 'blockquote', content: [inner] }), paragraph(text('본문'))))
        const deepAttributes = doc({ type: 'paragraph', attrs: nest(NESTING_BEYOND_LIMIT, (inner) => ({ a: inner }), 1), content: [text('본문')] })
        const deepArrays = doc(
            paragraph(text('본문')),
            nest(NESTING_BEYOND_LIMIT, (inner) => [inner], 1),
        )

        for (const input of [deepContent, deepAttributes, deepArrays]) expect(parseFile(input)).toEqual({ ok: false, reason: 'TOO_DEEP' })
    })

    test('여러 단계로 중첩된 목록은 허용합니다', () => {
        const nestedList = nest(
            10,
            (inner) => ({ type: 'bulletList', content: [{ type: 'listItem', content: [paragraph(text('항목')), inner] }] }),
            paragraph(text('끝')),
        )

        expect(parseFile(doc(nestedList)).ok).toBe(true)
    })
})

describe('사이트마다 다른 규칙', () => {
    test('유튜브만 든 글과 이미지만 든 글을 통과시키고 기본값을 채운다', () => {
        expect(parseWeb(doc(youtube({ src: YOUTUBE_SOURCE })))).toEqual({
            ok: true,
            document: { type: 'doc', content: [{ type: 'youtube', attrs: { src: YOUTUBE_SOURCE, start: 0, width: 640, height: 360 } }] },
        })
        expect(parseWeb(doc(image(WEB_IMAGE_SOURCE))).ok).toBe(true)
    })

    test('유튜브의 시작 시각과 크기를 정규화하고 다른 속성은 지운다', () => {
        const attrs = { src: 'https://youtu.be/dQw4w9WgXcQ', start: 30, width: '100%', height: -1, onload: 'alert(1)' }
        const result = parseWeb(doc(youtube(attrs)))

        expect(result.ok && result.document.content).toEqual([
            { type: 'youtube', attrs: { src: 'https://youtu.be/dQw4w9WgXcQ', start: 30, width: 640, height: 360 } },
        ])
    })

    test('유튜브가 아닌 영상 주소를 거부한다', () => {
        for (const src of ['https://example.com/embed/a', 'https://www.youtube.com.example.com/embed/a', 'javascript:alert(1)', '', null])
            expect(parseWeb(doc(youtube({ src })))).toEqual({ ok: false, reason: 'INVALID_ATTRIBUTE' })
    })

    test('이미지 주소는 정책이 정하고 정책이 돌려준 주소를 저장한다', () => {
        const policy = { ...WEB_POLICY, resolveImageSource: (src: string) => (src.startsWith('https://') ? new URL(src).pathname : null) }
        const result = parseRichTextDocument(doc(image(WEB_IMAGE_SOURCE)), policy)

        expect(parseWeb(doc(image('HTTPS://cdn.example.com/a.png'))).ok).toBe(true)
        expect(parseWeb(doc(image('data:image/png;base64,AAAA')))).toEqual({ ok: false, reason: 'INVALID_ATTRIBUTE' })
        expect(parseFile(doc(image(WEB_IMAGE_SOURCE)))).toEqual({ ok: false, reason: 'INVALID_ATTRIBUTE' })
        expect(result.ok && result.document.content?.[0]?.attrs?.src).toBe('/a.png')
    })

    test('끈 노드와 마크를 거부한다', () => {
        for (const input of [
            doc(paragraph(text('본문')), { type: 'horizontalRule' }),
            doc(paragraph(text('밑줄', [{ type: 'underline' }]))),
            doc(paragraph(text('코드', [{ type: 'code' }]))),
        ]) {
            expect(parseWeb(input)).toEqual({ ok: false, reason: 'INVALID_STRUCTURE' })
            expect(parseFile(input).ok).toBe(true)
        }
        expect(parseFile(doc(youtube({ src: YOUTUBE_SOURCE })))).toEqual({ ok: false, reason: 'INVALID_STRUCTURE' })
    })

    test('이미지 수를 정하지 않은 정책은 개수를 제한하지 않는다', () => {
        expect(parseWeb(doc(...Array.from({ length: FILE_POLICY_MAX_IMAGES + 1 }, () => image(WEB_IMAGE_SOURCE)))).ok).toBe(true)
    })

    test('크기 상한은 바이트로 세고 정책마다 다르다', () => {
        const koreanBody = doc(paragraph(text('가'.repeat(190_000))))

        expect(parseWeb(koreanBody).ok).toBe(true)
        expect(parseFile(koreanBody)).toEqual({ ok: false, reason: 'TOO_LARGE' })
        expect(parseWeb(doc(paragraph(text('가'.repeat(200_000)))))).toEqual({ ok: false, reason: 'TOO_LARGE' })
    })
})

describe('저장 뒤에 남는 값', () => {
    test('코드 언어, 번호 목록의 시작 번호, 이미지 크기와 설명을 유지한다', () => {
        const content = [
            { type: 'codeBlock', attrs: { language: 'c++' }, content: [text('int a;')] },
            { type: 'orderedList', attrs: { start: 3, type: 'a' }, content: [{ type: 'listItem', content: [paragraph(text('순서'))] }] },
            image(BOARD_IMAGE_SOURCE, { alt: '설명', title: null, width: 320, height: 240 }),
        ]

        expect(parseFile(doc(...content))).toEqual({ ok: true, document: { type: 'doc', content } })
    })

    test('검증한 문서를 다시 검증해도 같다', () => {
        const first = parseWeb(doc(paragraph(text('링크', [link({ href: 'HTTPS://example.com' })])), youtube({ src: YOUTUBE_SOURCE })))

        expect(first.ok).toBe(true)
        expect(first.ok && parseWeb(toPlainDocument(first.document))).toEqual(first)
    })
})

describe('허용하지 않는 부분 빼기', () => {
    const allowed = [
        { type: 'heading', attrs: { level: 3 }, content: [text('작은 제목')] },
        paragraph(text('본문', [{ type: 'bold' }])),
        image(WEB_IMAGE_SOURCE),
        youtube({ src: YOUTUBE_SOURCE }),
    ]
    const omit = (...content: RichTextDocument[]) => omitDisallowedRichText(documentOf(...content), WEB_POLICY).content

    test('허용하는 문서는 그대로 둔다', () => {
        expect(omitDisallowedRichText(documentOf(...allowed), WEB_POLICY)).toEqual(documentOf(...allowed))
    })

    test('허용하지 않는 이미지와 영상을 빼고 링크는 글자만 남긴다', () => {
        const linked = text('메일', [{ type: 'bold' }, link({ href: 'mailto:a@example.com' })])

        expect(omit(image('data:image/png;base64,AAAA'), youtube({ src: 'https://example.com/a' }), paragraph(linked))).toEqual([
            paragraph(text('메일', [{ type: 'bold' }])),
        ])
    })

    test('모두 빠진 블록에는 빈 문단을 넣어 편집기가 열 수 있게 한다', () => {
        const kept = omit({ type: 'blockquote', content: [image('/a.png')] }, { type: 'paragraph' })

        expect(kept).toEqual([{ type: 'blockquote', content: [{ type: 'paragraph' }] }, { type: 'paragraph' }])
        expect(omit(image('/a.png'))).toEqual([{ type: 'paragraph' }])
        expect(() => WEB_POLICY.schema.nodeFromJSON({ type: 'doc', content: kept }).check()).not.toThrow()
    })

    test('모르는 제목 단계는 첫 단계로 바꾸고 결과가 검증을 통과한다', () => {
        const kept = omit({ type: 'heading', attrs: { level: 1 }, content: [text('제목')] }, image('/a.png'))

        expect(kept).toEqual([{ type: 'heading', attrs: { level: 2 }, content: [text('제목')] }])
        expect(parseWeb({ type: 'doc', content: kept }).ok).toBe(true)
    })
})
