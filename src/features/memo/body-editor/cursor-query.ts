import type { EditorState } from '@tiptap/pm/state'
import type { CursorQuery } from '@features/memo/body-editor/cursor-menu'

const SLASH_PATTERN = /(?:^|\s)\/([^\s/]{0,20})$/
const TAG_PATTERN = /(?:^|\s)#([\p{L}\p{N}_/-]{0,100})$/u
const OBJECT_CHARACTER = '\uFFFC'

const readQuery = ({ selection }: EditorState, pattern: RegExp): CursorQuery | null => {
    const { $from, empty, from } = selection
    if (!empty) return null
    const text = pattern.exec($from.parent.textBetween(0, $from.parentOffset, undefined, OBJECT_CHARACTER))?.[1]
    return text === undefined ? null : { text, from: from - text.length - 1, to: from }
}

/** What the user has typed after a slash, at the beginning of a line or after a space. */
export const readSlashQuery = (state: EditorState) =>
    state.selection.$from.parent.type.name === 'paragraph' ? readQuery(state, SLASH_PATTERN) : null

/** What the user has typed after a `#`. In code it stays a `#`. */
export const readTagQuery = (state: EditorState) => {
    const { parent } = state.selection.$from
    const isCode = parent.type.spec.code === true || state.selection.$from.marks().some(({ type }) => type.name === 'code')
    return parent.isTextblock && !isCode ? readQuery(state, TAG_PATTERN) : null
}
