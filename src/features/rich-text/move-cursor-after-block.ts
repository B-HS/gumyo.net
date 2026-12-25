import type { CommandProps } from '@tiptap/core'
import { NodeSelection } from '@tiptap/pm/state'
import { RICH_TEXT_NODE_TYPE } from '@shared/lib/rich-text/rich-text.constant'

/**
 * Tiptap command that moves the cursor from a selected block, such as an image or a video, into the paragraph after it, and adds that paragraph when it is missing.
 * What is typed or inserted next then follows the block instead of replacing it. A text cursor stays where it is.
 */
export const moveCursorAfterBlock = ({ tr, commands }: CommandProps) => {
    const { selection } = tr

    if (!(selection instanceof NodeSelection)) return true

    const { pos, nodeAfter } = selection.$to

    return nodeAfter?.type.name === RICH_TEXT_NODE_TYPE.PARAGRAPH
        ? commands.setTextSelection(pos + 1)
        : commands.insertContentAt(pos, { type: RICH_TEXT_NODE_TYPE.PARAGRAPH })
}
