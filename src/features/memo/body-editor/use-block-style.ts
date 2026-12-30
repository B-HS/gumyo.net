'use client'

import type { Editor } from '@tiptap/core'
import { useEditorState } from '@tiptap/react'
import { useTranslations } from 'next-intl'

const BLOCK_STYLES = ['paragraph', 'heading1', 'heading2', 'heading3', 'heading4', 'codeBlock'] as const

export type BlockStyle = (typeof BLOCK_STYLES)[number]

const readStyle = (editor: Editor): BlockStyle => {
    if (editor.isActive('codeBlock')) return 'codeBlock'
    if (editor.isActive('heading', { level: 1 })) return 'heading1'
    if (editor.isActive('heading', { level: 2 })) return 'heading2'
    if (editor.isActive('heading', { level: 4 })) return 'heading4'
    return editor.isActive('heading') ? 'heading3' : 'paragraph'
}

/** What the line of the cursor is, and what it can become. */
export const useBlockStyle = (editor: Editor) => {
    const t = useTranslations('memo')
    const style = useEditorState({ editor, selector: ({ editor: current }) => readStyle(current) })

    return { style, options: BLOCK_STYLES.map((value) => ({ value, label: t(`blockName.${value}`) })) }
}
