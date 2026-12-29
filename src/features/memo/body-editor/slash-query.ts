import type { EditorState } from '@tiptap/pm/state'

export type SlashQuery = { text: string; from: number; to: number }

const SLASH_PATTERN = /(?:^|\s)\/([^\s/]{0,20})$/

/** What the user has typed after a slash, at the beginning of a line or after a space. */
export const readSlashQuery = ({ selection }: EditorState): SlashQuery | null => {
    const { $from, empty, from } = selection
    if (!empty || $from.parent.type.name !== 'paragraph') return null
    const text = SLASH_PATTERN.exec($from.parent.textBetween(0, $from.parentOffset, undefined, '\uFFFC'))?.[1]
    return text === undefined ? null : { text, from: from - text.length - 1, to: from }
}
