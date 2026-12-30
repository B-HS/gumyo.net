import type { Editor } from '@tiptap/core'
import type { Attrs, Mark, Node } from '@tiptap/pm/model'
import type { EditorState, Transaction } from '@tiptap/pm/state'
import {
    type BodyAlign,
    type BodyColor,
    type BodyDirection,
    type BodyFont,
    type BodyFontSize,
    type ListStyle,
    readBodyAlign,
    readBodyColor,
    readBodyDirection,
    readBodyFont,
    readBodyFontSize,
    readListStyle,
} from '@entities/memo/body/body-style'
import { findUnitAt } from '@features/memo/body-editor/block-units'

export type TextStyle = {
    ink: BodyColor | null
    marker: BodyColor | null
    font: BodyFont | null
    size: BodyFontSize | null
    align: BodyAlign | null
    /** Missing where the letters themselves tell it. */
    direction: BodyDirection | null
    /** The color behind the block, or behind the cell of a table. */
    paint: BodyColor | null
    /** Missing outside a list. */
    list: { type: 'bulletList' | 'orderedList'; style: ListStyle | null } | null
}

type LetterChange = Partial<{ color: BodyColor | null; fontFamily: BodyFont | null; fontSize: BodyFontSize | null }>

const TEXT_STYLE = 'textStyle'
const HIGHLIGHT = 'highlight'
/** A link and what the text says stay when its looks go or come. */
const LOOK_MARKS: readonly string[] = ['bold', 'italic', 'underline', 'strike', 'code', HIGHLIGHT, TEXT_STYLE]
const ALIGNED_BLOCKS: readonly string[] = ['paragraph', 'heading']
const CELLS: readonly string[] = ['tableCell', 'tableHeader']
const LISTS = ['bulletList', 'orderedList'] as const

const isEmpty = (attributes: Attrs) => Object.values(attributes).every((value) => value === null)

/** The blocks with letters that the selection touches. */
const listTextBlocks = ({ doc, selection }: Pick<EditorState, 'doc' | 'selection'>) => {
    const blocks = new Map<number, Node>()
    selection.ranges.forEach(({ $from, $to }) =>
        doc.nodesBetween($from.pos, $to.pos, (node, pos) => {
            if (node.isTextblock) blocks.set(pos, node)
            return !node.isTextblock
        }),
    )
    return [...blocks].map(([pos, node]) => ({ pos, node }))
}

/** What takes the color for a line: its cell, or the block that is moved as a whole. */
const findPainted = (doc: Node, textPos: number) => {
    const $pos = doc.resolve(textPos + 1)
    const depths = Array.from({ length: $pos.depth }, (_, index) => $pos.depth - index)
    const cellDepth = depths.find((depth) => CELLS.includes($pos.node(depth).type.name))
    const block = cellDepth === undefined ? findUnitAt($pos) : { pos: $pos.before(cellDepth), node: $pos.node(cellDepth) }
    return block !== null && 'background' in block.node.attrs ? block : null
}

const listPainted = (state: Pick<EditorState, 'doc' | 'selection'>) => [
    ...new Map(
        listTextBlocks(state).flatMap(({ pos }) => {
            const block = findPainted(state.doc, pos)
            return block === null ? [] : [[block.pos, block] as const]
        }),
    ).values(),
]

const findList = ({ selection: { $from } }: Pick<EditorState, 'selection'>) => {
    const depths = Array.from({ length: $from.depth }, (_, index) => $from.depth - index)
    const depth = depths.find((level) => LISTS.some((type) => type === $from.node(level).type.name))
    const type = depth === undefined ? undefined : LISTS.find((name) => name === $from.node(depth).type.name)
    return depth === undefined || type === undefined ? null : { type, pos: $from.before(depth), node: $from.node(depth) }
}

export const readTextStyle = (editor: Editor): TextStyle => {
    const { state } = editor
    const letters = editor.getAttributes(TEXT_STYLE)
    const list = findList(state)
    return {
        ink: readBodyColor(letters.color),
        marker: editor.isActive(HIGHLIGHT) ? readBodyColor(editor.getAttributes(HIGHLIGHT).color) : null,
        font: readBodyFont(letters.fontFamily),
        size: readBodyFontSize(letters.fontSize),
        align: readBodyAlign(listTextBlocks(state)[0]?.node.attrs.textAlign),
        direction: readBodyDirection(listTextBlocks(state)[0]?.node.attrs.dir),
        paint: readBodyColor(listPainted(state)[0]?.node.attrs.background),
        list: list === null ? null : { type: list.type, style: readListStyle(list.node.attrs.style) },
    }
}

const changeRanges = (tr: Transaction, change: (marks: readonly Mark[], from: number, to: number) => void) =>
    tr.selection.ranges.forEach(({ $from, $to }) =>
        tr.doc.nodesBetween($from.pos, $to.pos, (node, pos) => {
            if (node.isText) change(node.marks, Math.max(pos, $from.pos), Math.min(pos + node.nodeSize, $to.pos))
        }),
    )

/** Changes the chosen letters, or those that are typed next. */
export const setLetterStyle = ({ state, view }: Editor, change: LetterChange) => {
    const { tr, schema, selection } = state
    const type = schema.marks[TEXT_STYLE]!
    const merge = (marks: readonly Mark[]) => ({ color: null, fontFamily: null, fontSize: null, ...type.isInSet(marks)?.attrs, ...change })

    if (selection.empty) {
        const attributes = merge(state.storedMarks ?? selection.$from.marks())
        view.dispatch(isEmpty(attributes) ? tr.removeStoredMark(type) : tr.addStoredMark(type.create(attributes)))
        return
    }
    changeRanges(tr, (marks, from, to) => {
        const attributes = merge(marks)
        if (isEmpty(attributes)) tr.removeMark(from, to, type)
        else tr.addMark(from, to, type.create(attributes))
    })
    view.dispatch(tr)
}

export const setMarker = (editor: Editor, color: BodyColor | null) =>
    color === null ? editor.commands.unsetHighlight() : editor.commands.setHighlight({ color })

const setLineAttribute = ({ state, view }: Editor, name: 'textAlign' | 'dir', value: string | null) => {
    const { tr } = state
    listTextBlocks(state)
        .filter(({ node }) => ALIGNED_BLOCKS.includes(node.type.name))
        .forEach(({ pos }) => tr.setNodeAttribute(pos, name, value))
    view.dispatch(tr)
}

export const setAlign = (editor: Editor, align: BodyAlign | null) => setLineAttribute(editor, 'textAlign', align)

export const setDirection = (editor: Editor, direction: BodyDirection | null) => setLineAttribute(editor, 'dir', direction)

export const setPaint = ({ state, view }: Editor, color: BodyColor | null) => {
    const { tr } = state
    listPainted(state).forEach(({ pos }) => tr.setNodeAttribute(pos, 'background', color))
    view.dispatch(tr)
}

export const setListStyle = ({ state, view }: Editor, style: ListStyle | null) => {
    const list = findList(state)
    if (list !== null) view.dispatch(state.tr.setNodeAttribute(list.pos, 'style', style))
}

const removeLooks = (tr: Transaction, from: number, to: number) =>
    LOOK_MARKS.forEach((name) => tr.removeMark(from, to, tr.doc.type.schema.marks[name]!))

/** Leaves the words and their links, and takes away how they look. Without a selection the whole line changes. */
export const clearStyle = ({ state, view }: Editor) => {
    const { tr, selection } = state
    const lines = listTextBlocks(state)
    if (selection.empty) lines.forEach(({ pos, node }) => removeLooks(tr, pos + 1, pos + 1 + node.content.size))
    else selection.ranges.forEach(({ $from, $to }) => removeLooks(tr, $from.pos, $to.pos))
    lines
        .filter(({ node }) => ALIGNED_BLOCKS.includes(node.type.name))
        .forEach(({ pos }) => tr.setNodeAttribute(pos, 'textAlign', null).setNodeAttribute(pos, 'dir', null))
    listPainted(state).forEach(({ pos }) => tr.setNodeAttribute(pos, 'background', null))
    tr.setStoredMarks([])
    view.dispatch(tr)
}

type CopiedStyle = {
    marks: readonly { type: string; attrs: Attrs }[]
    block: { type: string; attrs: Attrs } | null
    paint: BodyColor | null
}

const clipboard: { style: CopiedStyle | null } = { style: null }

export const hasCopiedStyle = () => clipboard.style !== null

/** Keeps how the first chosen letter and its line look, for other places of this and other memos. */
export const copyStyle = ({ state }: Editor) => {
    const { doc, selection } = state
    const line = listTextBlocks(state)[0]
    const first = selection.empty ? null : doc.resolve(selection.from).nodeAfter
    const marks = first?.isText === true ? first.marks : (state.storedMarks ?? selection.$from.marks())
    clipboard.style = {
        marks: marks.filter(({ type }) => LOOK_MARKS.includes(type.name)).map(({ type, attrs }) => ({ type: type.name, attrs })),
        block:
            line !== undefined && ALIGNED_BLOCKS.includes(line.node.type.name)
                ? {
                      type: line.node.type.name,
                      attrs: { textAlign: line.node.attrs.textAlign, dir: line.node.attrs.dir, level: line.node.attrs.level },
                  }
                : null,
        paint: readBodyColor(listPainted(state)[0]?.node.attrs.background),
    }
    return true
}

/** Gives the copied look to the chosen letters, or to the whole line without a selection. */
export const pasteStyle = ({ state, view }: Editor) => {
    const { style } = clipboard
    if (style === null) return false
    const { tr, schema, selection } = state
    const lines = listTextBlocks(state)
    const marks = style.marks.map(({ type, attrs }) => schema.marks[type]!.create(attrs))
    const ranges = selection.empty
        ? lines.map(({ pos, node }) => ({ from: pos + 1, to: pos + 1 + node.content.size }))
        : selection.ranges.map(({ $from, $to }) => ({ from: $from.pos, to: $to.pos }))
    ranges.forEach(({ from, to }) => {
        removeLooks(tr, from, to)
        marks.forEach((mark) => tr.addMark(from, to, mark))
    })
    listPainted(state).forEach(({ pos }) => tr.setNodeAttribute(pos, 'background', style.paint))
    lines.forEach(({ pos, node }) => {
        const { block } = style
        if (block === null || !ALIGNED_BLOCKS.includes(node.type.name)) return
        const { textAlign, dir, level } = block.attrs
        const attributes = { ...tr.doc.nodeAt(pos)?.attrs, textAlign, dir, ...(level === undefined ? {} : { level }) }
        const type = schema.nodes[block.type]!
        const { parent } = tr.doc.resolve(pos)
        const canChange = parent.canReplaceWith(tr.doc.resolve(pos).index(), tr.doc.resolve(pos).index() + 1, type)
        if (canChange) tr.setNodeMarkup(pos, type, attributes)
    })
    view.dispatch(tr.scrollIntoView())
    return true
}
