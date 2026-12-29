import type { Editor, JSONContent } from '@tiptap/core'
import { Selection } from '@tiptap/pm/state'
import { insertPoint } from '@tiptap/pm/transform'
import type { MemoFileInfo } from '@entities/memo/file/file.schema'

const PARAGRAPH = 'paragraph'

/** The block for a file. A picture that this browser cannot open is shown as a file. */
export const createFileBlock = (fileId: string, { kind, name, width }: MemoFileInfo): JSONContent => {
    if (kind === 'image' && width !== null) return { type: 'image', attrs: { fileId } }
    if (kind === 'video') return { type: 'video', attrs: { fileId } }
    return kind === 'audio' ? { type: 'audio', attrs: { fileId } } : { type: 'file', attrs: { fileId, name } }
}

/** Where a block goes: to the drop, in place of the empty line of the cursor, or below its line. */
const findPlace = ({ state: { doc, selection, schema } }: Editor, type: string, droppedAt: number | null) => {
    const nodeType = schema.nodes[type]
    if (nodeType === undefined) return null
    const { $from } = selection
    const isEmptyLine = $from.parent.type.name === PARAGRAPH && $from.parent.content.size === 0
    if (droppedAt === null && isEmptyLine && $from.node(-1).canReplaceWith($from.index(-1), $from.indexAfter(-1), nodeType))
        return { from: $from.before(), to: $from.after() }
    const wanted = droppedAt ?? ($from.depth === 0 ? selection.to : $from.after())
    const at = insertPoint(doc, wanted, nodeType) ?? doc.content.size
    return { from: at, to: at }
}

/** Puts blocks into the text and the cursor below them. The text always ends with a line to write in. */
export const insertBlocks = (editor: Editor, blocks: readonly JSONContent[], droppedAt: number | null = null) => {
    const [first] = blocks
    if (first?.type === undefined || editor.isDestroyed || !editor.isEditable) return false
    const place = findPlace(editor, first.type, droppedAt)
    if (place === null) return false

    const { state, view } = editor
    const nodes = blocks.map((block) => state.schema.nodeFromJSON(block))
    const { tr } = state
    tr.replaceWith(place.from, place.to, nodes)
    const end = place.from + nodes.reduce((size, { nodeSize }) => size + nodeSize, 0)
    if (tr.doc.resolve(end).nodeAfter === null) tr.insert(end, state.schema.nodes[PARAGRAPH]!.create())
    tr.setSelection(Selection.near(tr.doc.resolve(end), 1))
    view.dispatch(tr.scrollIntoView())
    view.focus()
    return true
}
