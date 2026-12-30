import type { Editor } from '@tiptap/core'

const RESIZED: readonly string[] = ['image', 'video']

export const countPictures = ({ state: { doc } }: Editor) => {
    const found = { count: 0 }
    doc.descendants(({ type }) => {
        if (RESIZED.includes(type.name)) found.count += 1
    })
    return found.count
}

/** Gives every picture and film in a text the same width, in one step that can be undone. */
export const resizePictures = ({ state, view }: Editor, width: number) => {
    const { tr } = state
    state.doc.descendants((node, position) => {
        if (RESIZED.includes(node.type.name) && node.attrs.width !== width) tr.setNodeAttribute(position, 'width', width)
    })
    if (tr.docChanged) view.dispatch(tr)
}
