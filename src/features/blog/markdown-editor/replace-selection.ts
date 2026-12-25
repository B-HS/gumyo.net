import type { TextEdit, TextSelection } from '@features/blog/markdown-editor/markdown-editor.type'

export const replaceSelection = (text: string, { start, end }: TextSelection, insertion: string): TextEdit => {
    const cursor = start + insertion.length

    return { text: `${text.slice(0, start)}${insertion}${text.slice(end)}`, selection: { start: cursor, end: cursor } }
}
