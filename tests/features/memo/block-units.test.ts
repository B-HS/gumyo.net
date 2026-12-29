import { describe, expect, test } from 'bun:test'
import { getSchema } from '@tiptap/core'
import { Node } from '@tiptap/pm/model'
import { EditorState } from '@tiptap/pm/state'
import {
    canSyncUnit,
    duplicateUnit,
    findConvertible,
    findNeighbor,
    findUnitAt,
    listUnits,
    moveUnit,
    removeUnit,
    syncUnit,
} from '@features/memo/body-editor/block-units'
import { BODY_SCHEMA_EXTENSIONS } from '@features/memo/body-schema/body-schema-extensions'

const schema = getSchema([...BODY_SCHEMA_EXTENSIONS])

const p = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] })
const item = (text: string, ...content: object[]) => ({ type: 'listItem', content: [p(text), ...content] })
const task = (text: string) => ({ type: 'taskItem', attrs: { checked: true }, content: [p(text)] })
const bullets = (...content: object[]) => ({ type: 'bulletList', content })
const tasks = (...content: object[]) => ({ type: 'taskList', content })

const createState = (...content: object[]) => EditorState.create({ doc: Node.fromJSON(schema, { type: 'doc', content }) })

const SHORT_NAME: Record<string, string> = { bulletList: 'ul', taskList: 'tl', listItem: 'li', taskItem: 'ti', paragraph: 'p', details: 'de' }

const describeNode = (node: Node): string => {
    if (node.isTextblock) return node.textContent
    const children = node.children.map(describeNode).join(' ')
    return node.type.name === 'doc' ? children : `${SHORT_NAME[node.type.name] ?? node.type.name}(${children})`
}

const findText = (doc: Node, text: string) => {
    const unit = listUnits(doc).find(({ node }) => (node.isTextblock ? node : node.firstChild)?.textContent === text)
    if (unit === undefined) throw new Error(`no unit ${text}`)
    return unit.pos
}

const move = (state: EditorState, text: string, target: string, side: 'before' | 'after') => {
    const { tr } = state
    const movedTo = moveUnit(tr, findText(tr.doc, text), findText(tr.doc, target), side)
    if (movedTo === null) return null
    tr.doc.check()
    expect(movedTo).toBe(findText(tr.doc, text))
    return describeNode(tr.doc)
}

const step = (state: EditorState, text: string, direction: -1 | 1) => {
    const neighbor = findNeighbor(state.doc, findText(state.doc, text), direction)
    if (neighbor === null) return null
    const { tr } = state
    moveUnit(tr, findText(state.doc, text), neighbor.pos, direction === -1 ? 'before' : 'after')
    tr.doc.check()
    return describeNode(tr.doc)
}

const NOTE = createState(p('a'), bullets(item('b', bullets(item('c'))), item('d')), p('e'), tasks(task('f')))

test('units are blocks and items, but not lists or the text of an item', () => {
    expect(listUnits(NOTE.doc).map(({ node }) => node.type.name)).toEqual(['paragraph', 'listItem', 'listItem', 'listItem', 'paragraph', 'taskItem'])
    const inNested = findText(NOTE.doc, 'c') + 2
    expect(findUnitAt(NOTE.doc.resolve(inNested))?.node.textContent).toBe('c')
})

describe('moving', () => {
    test('puts a block beside another', () => {
        expect(move(NOTE, 'e', 'a', 'before')).toBe('e a ul(li(b ul(li(c))) li(d)) tl(ti(f))')
        expect(move(NOTE, 'a', 'e', 'after')).toBe('ul(li(b ul(li(c))) li(d)) e a tl(ti(f))')
    })

    test('divides a list for a block that lands between its items, and joins it again', () => {
        const state = createState(p('a'), bullets(item('b'), item('d')))
        expect(move(state, 'a', 'b', 'after')).toBe('ul(li(b)) a ul(li(d))')

        const divided = createState(bullets(item('b')), p('a'), bullets(item('d')), p('z'))
        expect(move(divided, 'a', 'z', 'after')).toBe('ul(li(b) li(d)) z a')
    })

    test('puts a block before the first item and after the last one outside of the list', () => {
        const state = createState(p('a'), bullets(item('b'), item('d')))
        expect(move(state, 'a', 'd', 'after')).toBe('ul(li(b) li(d)) a')
        expect(move(createState(bullets(item('b')), p('a')), 'a', 'b', 'before')).toBe('a ul(li(b))')
    })

    test('takes the list along with an item, and leaves no empty list behind', () => {
        expect(move(NOTE, 'd', 'e', 'after')).toBe('a ul(li(b ul(li(c)))) e ul(li(d)) tl(ti(f))')
        expect(move(NOTE, 'c', 'd', 'after')).toBe('a ul(li(b) li(d) li(c)) e tl(ti(f))')
        expect(move(NOTE, 'f', 'a', 'before')).toBe('tl(ti(f)) a ul(li(b ul(li(c))) li(d)) e')
    })

    test('makes an item one of the kind of its new list', () => {
        expect(move(NOTE, 'f', 'd', 'after')).toBe('a ul(li(b ul(li(c))) li(d) li(f)) e')
    })

    test('does nothing into itself or to where it is', () => {
        expect(move(NOTE, 'b', 'c', 'after')).toBeNull()
        expect(move(NOTE, 'a', 'a', 'after')).toBeNull()
    })
})

test('a step goes over the next item or block, and out of a list', () => {
    expect(step(NOTE, 'e', -1)).toBe('a ul(li(b ul(li(c)))) e ul(li(d)) tl(ti(f))')
    expect(step(NOTE, 'b', -1)).toBe('ul(li(b ul(li(c)))) a ul(li(d)) e tl(ti(f))')
    expect(step(NOTE, 'd', -1)).toBe('a ul(li(d) li(b ul(li(c)))) e tl(ti(f))')
    expect(step(NOTE, 'c', 1)).toBeNull()
    expect(step(NOTE, 'a', -1)).toBeNull()
    expect(step(NOTE, 'f', 1)).toBeNull()
})

test('a copy has new ids, and the last block that is removed leaves an empty line', () => {
    const state = createState({ ...p('a'), attrs: { id: 'one' } })
    const copied = state.tr
    duplicateUnit(copied, 0)
    expect(copied.doc.children.map(({ textContent }) => textContent)).toEqual(['a', 'a'])
    expect(copied.doc.lastChild?.attrs.id).not.toBe('one')

    const removed = state.tr
    removeUnit(removed, 0)
    expect(removed.doc.childCount).toBe(1)
    expect(removed.doc.textContent).toBe('')
})

describe('making a synced block', () => {
    const sync = (state: EditorState, text: string) => {
        const { tr } = state
        if (!syncUnit(tr, findText(tr.doc, text))) return null
        tr.doc.check()
        return describeNode(tr.doc)
    }

    test('takes in a block, and the whole list of an item', () => {
        expect(sync(NOTE, 'a')).toBe('syncedBlock(a) ul(li(b ul(li(c))) li(d)) e tl(ti(f))')
        expect(sync(NOTE, 'c')).toBe('a syncedBlock(ul(li(b ul(li(c))) li(d))) e tl(ti(f))')
    })

    test('does not put one into another', () => {
        const state = createState({ type: 'syncedBlock', attrs: { id: 's' }, content: [p('a')] }, { type: 'blockquote', content: [p('b')] })
        expect(canSyncUnit(state.doc, 0)).toBe(false)
        expect(canSyncUnit(state.doc, findText(state.doc, 'a'))).toBe(false)
        expect(canSyncUnit(state.doc, findText(state.doc, 'b'))).toBe(true)
    })
})

describe('what a database can be made of', () => {
    const withId = (type: string, id: string, ...content: object[]) => ({ type, attrs: { id }, content })
    const NAME = { type: 'heading', attrs: { id: 'h', level: 2 }, content: [{ type: 'text', text: 'a' }] }
    const list = withId('bulletList', 'l', withId('listItem', 'i', p('b')))

    test('is the item of a list, named by the heading above', () => {
        const { doc } = createState(NAME, list)
        expect(findConvertible(doc, findText(doc, 'b'))).toEqual({ blockId: 'i', title: 'a' })
    })

    test('is no paragraph and no part of a synced block', () => {
        const { doc } = createState(withId('paragraph', 'p', { type: 'text', text: 'a' }), withId('syncedBlock', 's', list))
        expect(findConvertible(doc, findText(doc, 'a'))).toBeNull()
        expect(findConvertible(doc, findText(doc, 'b'))).toBeNull()
    })

    test('has no name without a heading right above', () => {
        const { doc } = createState(NAME, p('c'), list)
        expect(findConvertible(doc, findText(doc, 'b'))).toEqual({ blockId: 'i', title: '' })
    })
})
