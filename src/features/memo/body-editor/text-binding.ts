import type { EditorState } from '@tiptap/pm/state'
import { absolutePositionToRelativePosition, relativePositionToAbsolutePosition, ySyncPluginKey } from '@tiptap/y-tiptap'
import * as Y from 'yjs'
import { fromBase64, toBase64 } from '@shared/memo/lib/base64'

/** What ties the text on the screen to the shared one. */
export type TextBinding = { doc: Y.Doc; type: Y.XmlFragment; mapping: Parameters<typeof absolutePositionToRelativePosition>[2] }

export const readBinding = (state: EditorState): TextBinding | null => ySyncPluginKey.getState(state)?.binding ?? null

/** Writes a position as a place of the shared text, which stays right while others write before it. */
export const writePlace = ({ type, mapping }: TextBinding, pos: number) =>
    toBase64(Y.encodeRelativePosition(absolutePositionToRelativePosition(pos, type, mapping)))

/** Finds such a place again. `null` where it cannot be read, or its text is not here. */
export const resolvePlace = ({ doc, type, mapping }: TextBinding, place: string) => {
    try {
        return relativePositionToAbsolutePosition(doc, type, Y.decodeRelativePosition(fromBase64(place)), mapping)
    } catch {
        return null
    }
}
