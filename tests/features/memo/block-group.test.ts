import { describe, expect, test } from 'bun:test'
import { getSchema } from '@tiptap/core'
import { Node } from '@tiptap/pm/model'
import { EditorState, TextSelection } from '@tiptap/pm/state'
import { duplicateGroup, findGroupAt, findSelectedGroup, moveGroup, removeGroup, stepGroup } from '@features/memo/body-editor/block-group'
import { createBlockSelection, isBlockSelection } from '@features/memo/body-editor/block-selection'
import { listUnits } from '@features/memo/body-editor/block-units'
import { BODY_SCHEMA_EXTENSIONS } from '@features/memo/body-schema/body-schema-extensions'

const schema = getSchema([...BODY_SCHEMA_EXTENSIONS])
const p = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] })
const item = (text: string, ...content: object[]) => ({ type: 'listItem', content: [p(text), ...content] })
const bullets = (...content: object[]) => ({ type: 'bulletList', content })

const doc = Node.fromJSON(schema, { type: 'doc', content: [p('a'), p('b'), p('c'), bullets(item('d'), item('e'), item('f')), p('g')] })

const describeNode = (node: Node): string => {
    if (node.isTextblock) return node.textContent
    const children = node.children.map(describeNode).join(' ')
    return node.type.name === 'bulletList' ? `(${children})` : children
}
const find = (root: Node, text: string) => {
    const unit = listUnits(root).find(({ node }) => (node.isTextblock ? node : node.firstChild)?.textContent === text)
    if (unit === undefined) throw new Error(`no unit ${text}`)
    return unit.pos
}
const choose = (from: string, to: string) => {
    const state = EditorState.create({ doc })
    return state.apply(state.tr.setSelection(createBlockSelection(doc, find(doc, from), find(doc, to))))
}
const listTexts = (state: EditorState, group: readonly number[]) => group.map((pos) => state.doc.nodeAt(pos)?.textContent)

describe('고른 블록들', () => {
    test('고른 블록이나 글이 걸친 블록을 찾는다', () => {
        const chosen = choose('c', 'a')
        expect(listTexts(chosen, findSelectedGroup(chosen))).toEqual(['a', 'b', 'c'])
        expect(findGroupAt(chosen, find(doc, 'b'))).toHaveLength(3)
        expect(findGroupAt(chosen, find(doc, 'g'))).toEqual([find(doc, 'g')])

        const items = choose('d', 'e')
        expect(listTexts(items, findSelectedGroup(items))).toEqual(['d', 'e'])

        const state = EditorState.create({ doc, selection: TextSelection.create(doc, find(doc, 'a') + 1, find(doc, 'b') + 2) })
        expect(listTexts(state, findSelectedGroup(state))).toEqual(['a', 'b'])
    })

    test('순서를 지켜 함께 옮기고 고른 채로 둔다', () => {
        const chosen = choose('a', 'b')
        const { tr } = chosen
        expect(moveGroup(tr, findSelectedGroup(chosen), find(doc, 'g'), 'after')).toBe(true)
        expect(describeNode(tr.doc)).toBe('c (d e f) g a b')
        tr.doc.check()
        expect(isBlockSelection(tr.selection)).toBe(true)
        expect(tr.doc.textBetween(tr.selection.from, tr.selection.to, ' ')).toBe('a b')
        expect(moveGroup(chosen.tr, findSelectedGroup(chosen), find(doc, 'b'), 'after')).toBe(false)
    })

    test('목록의 항목들을 한 칸씩 옮긴다', () => {
        const chosen = choose('e', 'f')
        const up = chosen.tr
        expect(stepGroup(up, findSelectedGroup(chosen), -1)).toBe(true)
        expect(describeNode(up.doc)).toBe('a b c (e f d) g')
        const next = chosen.apply(up)
        const down = next.tr
        expect(stepGroup(down, findSelectedGroup(next), 1)).toBe(true)
        expect(describeNode(down.doc)).toBe('a b c (d e f) g')
    })

    test('함께 복제하고 지운다', () => {
        const chosen = choose('b', 'c')
        const copied = chosen.tr
        duplicateGroup(copied, findSelectedGroup(chosen))
        expect(describeNode(copied.doc)).toBe('a b c b c (d e f) g')
        const removed = chosen.tr
        removeGroup(removed, findSelectedGroup(chosen))
        expect(describeNode(removed.doc)).toBe('a (d e f) g')
        expect(isBlockSelection(removed.selection)).toBe(false)
        const all = choose('d', 'f')
        const emptied = all.tr
        removeGroup(emptied, findSelectedGroup(all))
        expect(describeNode(emptied.doc)).toBe('a b c g')
    })

    test('다른 사람이 고른 블록을 지우면 가까운 글로 간다', () => {
        const chosen = choose('b', 'c')
        const { tr } = EditorState.create({ doc })
        tr.delete(find(doc, 'b'), find(doc, 'c') + 3)
        const selection = chosen.selection.map(tr.doc, tr.mapping)
        expect(isBlockSelection(selection)).toBe(false)
        expect(selection.getBookmark().resolve(tr.doc).empty).toBe(true)
        const kept = chosen.selection.getBookmark().resolve(doc)
        expect(kept.eq(chosen.selection)).toBe(true)
    })
})
