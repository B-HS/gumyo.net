import type { ChainedCommands, Editor } from '@tiptap/core'
import type { Attrs } from '@tiptap/pm/model'
import { Selection } from '@tiptap/pm/state'

const PARAGRAPH = 'paragraph'
/** An inserted block ends right before the cursor, or lies under it. */
const REACH = 3

/** The kind of what was just put into a text and still lacks its content. */
const unfinished = new WeakMap<Editor, string>()

/** Whether this is what was just put in, so that it opens its form by itself. Only the first one to ask gets a yes. */
export const takeUnfinished = (editor: Editor, type: string) => {
    if (unfinished.get(editor) !== type) return false
    unfinished.delete(editor)
    return true
}

/** Puts in something that asks for its content by itself. The text goes on behind it. */
export const insertUnfinished = (chain: ChainedCommands, type: string, attrs: Attrs) =>
    chain.insertContent({ type, attrs }).command(({ tr, editor, state: { schema } }) => {
        unfinished.set(editor, type)
        const place = { end: -1, isBlock: false }
        const { from } = tr.selection
        tr.doc.nodesBetween(Math.max(0, from - REACH), Math.min(tr.doc.content.size, from + 1), (node, pos) => {
            if (node.type.name !== type || Object.entries(attrs).some(([name, value]) => node.attrs[name] !== value)) return
            place.end = pos + node.nodeSize
            place.isBlock = node.isBlock
        })
        if (place.end === -1) return true
        if (place.isBlock && tr.doc.resolve(place.end).nodeAfter === null) tr.insert(place.end, schema.nodes[PARAGRAPH]!.create())
        tr.setSelection(Selection.near(tr.doc.resolve(place.end), 1))
        return true
    })

/** Puts the cursor behind a block or a sign without text, so that the writing goes on there. */
export const leaveBlock = (editor: Editor, getPos: () => number | undefined) => {
    const pos = getPos()
    const node = pos === undefined ? null : editor.state.doc.nodeAt(pos)
    if (pos === undefined || node === null) {
        editor.commands.focus()
        return
    }
    editor
        .chain()
        .command(({ tr }) => {
            tr.setSelection(Selection.near(tr.doc.resolve(pos + node.nodeSize), 1))
            return true
        })
        .focus()
        .run()
}
