import type { Editor } from '@tiptap/core'
import type { FirstLine } from '@entities/memo/settings/settings.schema'

const HEADING_LEVELS = { title: null, heading: 1, subheading: 2, body: null } as const satisfies Record<FirstLine, 1 | 2 | null>

/** Goes on from the title to the text. The first line of an empty one gets the look that the user has chosen. */
export const startText = (editor: Editor, firstLine: FirstLine) => {
    const level = HEADING_LEVELS[firstLine]
    const chain = editor.chain().focus('start')
    if (level === null || !editor.isEmpty) chain.run()
    else chain.setHeading({ level }).run()
}
