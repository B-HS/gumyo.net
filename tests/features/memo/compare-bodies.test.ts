import { describe, expect, test } from 'bun:test'
import { getSchema, type JSONContent } from '@tiptap/core'
import { Node as BodyNode } from '@tiptap/pm/model'
import { prosemirrorJSONToYDoc } from '@tiptap/y-tiptap'
import * as Y from 'yjs'
import { BODY_FIELD } from '@entities/memo/body/body-document'
import { compareBodies } from '@features/memo/body-compare/compare-bodies'
import { BODY_SCHEMA_EXTENSIONS } from '@features/memo/body-schema/body-schema-extensions'

const schema = getSchema([...BODY_SCHEMA_EXTENSIONS])

const paragraph = (text: string, id?: string): JSONContent => ({ type: 'paragraph', attrs: { id }, content: [{ type: 'text', text }] })
const task = (text: string, checked = false, ...below: JSONContent[]): JSONContent => ({
    type: 'taskItem',
    attrs: { checked },
    content: [paragraph(text), ...below],
})
const tasks = (...content: JSONContent[]): JSONContent => ({ type: 'taskList', content })
const row = (...cells: string[]): JSONContent => ({
    type: 'tableRow',
    content: cells.map((text) => ({ type: 'tableCell', content: [paragraph(text)] })),
})

const encode = (content: JSONContent[]) => Y.encodeStateAsUpdate(prosemirrorJSONToYDoc(schema, { type: 'doc', content }, BODY_FIELD))

const compare = (earlier: JSONContent[], later: JSONContent[]) => {
    const { content, ranges, ...counts } = compareBodies(encode(earlier), encode(later))
    const document = BodyNode.fromJSON(schema, content)
    const read = (change: string) => ranges.filter((range) => range.change === change).map(({ from }) => document.nodeAt(from)?.textContent)
    return {
        ...counts,
        added: read('added'),
        removed: read('removed'),
        same: read('same'),
        text: document.textBetween(0, document.content.size, '/'),
    }
}

describe('compareBodies', () => {
    test('marks what was added and what was removed, item by item', () => {
        const compared = compare(
            [paragraph('할 일'), tasks(task('API 확인', true), task('단추 정하기')), paragraph('끝')],
            [paragraph('할 일'), tasks(task('API 확인', true), task('문구 정하기'), task('자리 정하기')), paragraph('끝')],
        )

        expect(compared).toMatchObject({ addedLines: 2, removedLines: 1, added: ['문구 정하기', '자리 정하기'], removed: ['단추 정하기'] })
        expect(compared.same).toEqual(['할 일', 'API 확인', '끝'])
        expect(compared.text).toBe('할 일/API 확인/단추 정하기/문구 정하기/자리 정하기/끝')
    })

    test('does not take a new id for a change', () => {
        expect(compare([paragraph('같은 줄', 'a')], [paragraph('같은 줄', 'b')])).toMatchObject({ addedLines: 0, removedLines: 0, same: ['같은 줄'] })
    })

    test('finds a change below an item that has stayed, without marking the item', () => {
        const compared = compare([tasks(task('여행', false, tasks(task('여권'))))], [tasks(task('여행', false, tasks(task('여권'), task('환전'))))])

        expect(compared).toMatchObject({ added: ['환전'], removed: [], same: ['여권'], addedLines: 1 })
    })

    test('a checked box and a changed row of a table are changes', () => {
        expect(compare([tasks(task('보내기'))], [tasks(task('보내기', true))])).toMatchObject({ added: ['보내기'], removed: ['보내기'] })
        expect(
            compare([{ type: 'table', content: [row('앱', '1'), row('DB', '2')] }], [{ type: 'table', content: [row('앱', '1'), row('DB', '3')] }]),
        ).toMatchObject({
            added: ['DB3'],
            removed: ['DB2'],
            same: ['앱1'],
            addedLines: 1,
            removedLines: 1,
        })
    })

    test('an empty memo has only what was added, and a first version has nothing to compare', () => {
        expect(compare([], [paragraph('첫 줄')])).toMatchObject({ added: ['첫 줄'], removed: [] })
        expect(compareBodies(null, encode([paragraph('첫 줄')]))).toMatchObject({ ranges: [], addedLines: 0, removedLines: 0 })
    })
})
