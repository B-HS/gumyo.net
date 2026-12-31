'use client'

import type { Editor } from '@tiptap/core'
import type { EditorState } from '@tiptap/pm/state'
import { useEditorState } from '@tiptap/react'
import type { ComponentProps, FC } from 'react'
import { TypingMenu, type TypingQuery } from '@shared/ui/typing-menu'

/** What the user has typed after the sign that opens a menu. `from` is before the sign. */
export type CursorQuery = { text: string; from: number; to: number }

type CursorMenuProps = Omit<ComponentProps<typeof TypingMenu<CursorQuery & TypingQuery>>, 'query'> & {
    editor: Editor
    readQuery: (state: EditorState) => CursorQuery | null
}

/** Choices at the cursor of the editor. */
export const CursorMenu: FC<CursorMenuProps> = ({ editor, readQuery, ...props }) => {
    const query = useEditorState({
        editor,
        selector: ({ editor: { state, isEditable, isFocused, view } }) => {
            const found = isEditable && isFocused ? readQuery(state) : null
            if (found === null) return null
            const { left, bottom } = view.coordsAtPos(found.from)
            const frame = view.dom.getBoundingClientRect()
            return { ...found, left: left - frame.left, top: bottom - frame.top }
        },
    })

    return <TypingMenu query={query} {...props} />
}
