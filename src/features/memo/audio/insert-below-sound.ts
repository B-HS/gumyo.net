import type { Editor, JSONContent } from '@tiptap/core'

const AUDIO = 'audio'

/** Puts blocks right below a sound of a text. */
export const insertBelowSound = (editor: Editor, fileId: string, blocks: readonly JSONContent[]) => {
    if (editor.isDestroyed || !editor.isEditable || blocks.length === 0) return
    const { state, view } = editor
    const found: { end: number | null } = { end: null }
    state.doc.descendants((node, position) => {
        if (node.type.name === AUDIO && node.attrs.fileId === fileId) found.end = position + node.nodeSize
        return found.end === null
    })
    const nodes = blocks.map((block) => state.schema.nodeFromJSON(block))
    view.dispatch(state.tr.insert(found.end ?? state.doc.content.size, nodes).scrollIntoView())
}
