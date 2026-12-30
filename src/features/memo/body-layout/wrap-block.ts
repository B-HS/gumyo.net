import type { Node, ResolvedPos } from '@tiptap/pm/model'
import { type EditorState, Selection, type Transaction } from '@tiptap/pm/state'

export const COLUMN_COUNTS = [2, 3, 4, 5] as const
export type ColumnCount = (typeof COLUMN_COUNTS)[number]

const COLUMN_LIST = 'columnList'
/** What takes blocks of any kind. A list and its items do not, so a list goes along as a whole. */
const HOLDERS: readonly string[] = ['doc', 'blockquote', 'callout', 'column', 'tab', 'detailsContent', 'syncedBlock', 'tableCell', 'tableHeader']

const findBlock = ($pos: ResolvedPos) => {
    const depth = Array.from({ length: $pos.depth }, (_, index) => $pos.depth - 1 - index).find((level) =>
        HOLDERS.includes($pos.node(level).type.name),
    )
    return depth === undefined ? null : { pos: $pos.before(depth + 1), node: $pos.node(depth + 1) }
}

const findAround = ($pos: ResolvedPos, typeName: string) => {
    const depth = Array.from({ length: $pos.depth }, (_, index) => $pos.depth - index).find((level) => $pos.node(level).type.name === typeName)
    return depth === undefined ? null : { pos: $pos.before(depth), node: $pos.node(depth), index: $pos.index(depth) }
}

const listChildren = (node: Node) => Array.from({ length: node.childCount }, (_, index) => node.child(index))

const wrap = ({ tr, selection: { $from } }: EditorState, build: (block: Node) => Node) => {
    const block = findBlock($from)
    if (block === null) return tr
    tr.replaceWith(block.pos, block.pos + block.node.nodeSize, build(block.node))
    return tr.setSelection(Selection.near(tr.doc.resolve(block.pos + 1)))
}

/** Puts the block of the cursor into the first of some columns beside each other. */
export const wrapInColumns = (state: EditorState, count: ColumnCount) => {
    const { column, columnList, paragraph } = state.schema.nodes
    return wrap(state, (block) =>
        columnList!.create(
            null,
            Array.from({ length: count }, (_, index) => column!.create(null, index === 0 ? block : paragraph!.create())),
        ),
    )
}

/** Makes the block of the cursor the first of two tabs. */
export const wrapInTabs = (state: EditorState) => {
    const { tab, tabList, paragraph } = state.schema.nodes
    return wrap(state, (block) =>
        tabList!.create({ id: crypto.randomUUID() }, [
            tab!.create({ id: crypto.randomUUID() }, block),
            tab!.create({ id: crypto.randomUUID() }, paragraph!.create()),
        ]),
    )
}

export const wrapInCallout = (state: EditorState) => wrap(state, (block) => state.schema.nodes.callout!.create({ id: crypto.randomUUID() }, block))

/** Takes the frame away and leaves everything that was in it, in its order. What stands at `leftOut` goes with the frame. */
export const unwrapAt = (tr: Transaction, pos: number, leftOut: number | null = null) => {
    const frame = tr.doc.nodeAt(pos)
    if (frame === null) return tr
    const children = listChildren(frame).filter((_child, index) => index !== leftOut)
    const blocks = children.flatMap((child) => (child.type.name === 'column' || child.type.name === 'tab' ? listChildren(child) : [child]))
    tr.replaceWith(pos, pos + frame.nodeSize, blocks)
    return tr.setSelection(Selection.near(tr.doc.resolve(pos)))
}

export const COLUMN_ACTIONS = ['columnAdd', 'columnRemove', 'columnUnwrap'] as const
export type ColumnAction = (typeof COLUMN_ACTIONS)[number]

/** How many columns stand beside the cursor. Zero outside of them. */
export const countColumns = ({ selection: { $from } }: EditorState) => findAround($from, COLUMN_LIST)?.node.childCount ?? 0

export const changeColumns = ({ tr, selection: { $from }, schema }: EditorState, action: ColumnAction) => {
    const list = findAround($from, COLUMN_LIST)
    if (list === null) return tr
    const { column, paragraph } = schema.nodes
    const start =
        list.pos +
        1 +
        listChildren(list.node)
            .slice(0, list.index)
            .reduce((sum, { nodeSize }) => sum + nodeSize, 0)
    const end = start + list.node.child(list.index).nodeSize
    if (action === 'columnAdd') {
        tr.insert(end, column!.create(null, paragraph!.create()))
        return tr.setSelection(Selection.near(tr.doc.resolve(end + 1)))
    }
    if (action === 'columnRemove' && list.node.childCount > COLUMN_COUNTS[0]) {
        tr.delete(start, end)
        return tr.setSelection(Selection.near(tr.doc.resolve(Math.min(start, tr.doc.content.size))))
    }
    return unwrapAt(tr, list.pos, action === 'columnRemove' ? list.index : null)
}
