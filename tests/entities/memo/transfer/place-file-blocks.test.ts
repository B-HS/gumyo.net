import { getSchema, type JSONContent } from '@tiptap/core'
import { prosemirrorJSONToYDoc, yXmlFragmentToProseMirrorRootNode } from '@tiptap/y-tiptap'
import { describe, expect, test } from 'bun:test'
import { BODY_FIELD } from '@entities/memo/body/body-document'
import type { MemoFileInfo } from '@entities/memo/file/file.schema'
import { placeFileBlocks } from '@entities/memo/transfer/place-file-blocks'
import { BODY_SCHEMA_EXTENSIONS } from '@features/memo/body-schema/body-schema-extensions'

const schema = getSchema([...BODY_SCHEMA_EXTENSIONS])
const INFO: MemoFileInfo = { kind: 'file', name: 'a.pdf', mimeType: null, sizeBytes: 1, width: null, height: null, durationMs: null }
const INFOS = new Map<string, MemoFileInfo>([
    ['pdf', INFO],
    ['film', { ...INFO, kind: 'video' }],
])

const link = (id: string) => ({ type: 'text', text: id, marks: [{ type: 'link', attrs: { href: `/app/f/${id}` } }] })
const text = (value: string) => ({ type: 'text', text: value })
const paragraph = (...content: JSONContent[]) => ({ type: 'paragraph', content })

const outline = ({ type = '', text: letters, content, marks }: JSONContent): string => {
    if (letters !== undefined) return marks?.length ? `[${letters}]` : letters
    return content === undefined ? type : `${type}(${content.map(outline).join(' ')})`
}

const place = (...content: JSONContent[]) => {
    const document = prosemirrorJSONToYDoc(schema, { type: 'doc', content }, BODY_FIELD)
    placeFileBlocks(document, INFOS)
    const root = yXmlFragmentToProseMirrorRootNode(document.getXmlFragment(BODY_FIELD), schema)
    root.check()
    return outline(root.toJSON())
}

describe('파일의 링크를 블록으로', () => {
    test('링크만 있는 문단은 블록이 되고, 글 사이의 것은 그 아래로 간다', () => {
        expect(place(paragraph(link('film')), paragraph(text('앞 '), link('pdf'), text(' 뒤')), paragraph(link('gone')))).toBe(
            'doc(video paragraph(앞 pdf 뒤) file paragraph([gone]))',
        )
    })

    test('목록의 항목에서는 글 아래에, 표에서는 표 아래에 둔다', () => {
        const item = { type: 'bulletList', content: [{ type: 'listItem', content: [paragraph(link('pdf'))] }] }
        const table = { type: 'table', content: [{ type: 'tableRow', content: [{ type: 'tableCell', content: [paragraph(link('film'))] }] }] }
        expect(place(item, table)).toBe('doc(bulletList(listItem(paragraph(pdf) file)) table(tableRow(tableCell(paragraph(film)))) video)')
    })
})
