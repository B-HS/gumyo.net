import type { ChainedCommands } from '@tiptap/core'
import { Bold, Heading2, Heading3, Italic, List, ListOrdered, SquareCode, Strikethrough, TextQuote, Underline, type LucideIcon } from 'lucide-react'
import type { RichTextAction } from '@features/rich-text/rich-text-editor.type'
import { RICH_TEXT_HEADING_LEVELS, RICH_TEXT_NODE_TYPE, type RichTextHeadingLevel } from '@shared/lib/rich-text/rich-text.constant'
import type { ShortcutKbdProps } from '@shared/ui/shortcut-kbd'

type RichTextToggleAction = {
    id: RichTextAction
    Icon: LucideIcon
    type: string
    attributes?: { level: RichTextHeadingLevel }
    shortcut?: ShortcutKbdProps
    toggle: (chain: ChainedCommands) => ChainedCommands
}

const [LARGE_HEADING_LEVEL, SMALL_HEADING_LEVEL] = RICH_TEXT_HEADING_LEVELS

export const RICH_TEXT_TOGGLE_ACTIONS: readonly RichTextToggleAction[] = [
    { id: 'bold', Icon: Bold, type: 'bold', shortcut: { shortcutKey: 'B' }, toggle: (chain) => chain.toggleBold() },
    { id: 'italic', Icon: Italic, type: 'italic', shortcut: { shortcutKey: 'I' }, toggle: (chain) => chain.toggleItalic() },
    { id: 'underline', Icon: Underline, type: 'underline', shortcut: { shortcutKey: 'U' }, toggle: (chain) => chain.toggleUnderline() },
    {
        id: 'strike',
        Icon: Strikethrough,
        type: 'strike',
        shortcut: { shortcutKey: 'S', hasShiftModifier: true },
        toggle: (chain) => chain.toggleStrike(),
    },
    {
        id: 'headingLarge',
        Icon: Heading2,
        type: RICH_TEXT_NODE_TYPE.HEADING,
        attributes: { level: LARGE_HEADING_LEVEL },
        toggle: (chain) => chain.toggleHeading({ level: LARGE_HEADING_LEVEL }),
    },
    {
        id: 'headingSmall',
        Icon: Heading3,
        type: RICH_TEXT_NODE_TYPE.HEADING,
        attributes: { level: SMALL_HEADING_LEVEL },
        toggle: (chain) => chain.toggleHeading({ level: SMALL_HEADING_LEVEL }),
    },
    {
        id: 'bulletList',
        Icon: List,
        type: 'bulletList',
        shortcut: { shortcutKey: '8', hasShiftModifier: true },
        toggle: (chain) => chain.toggleBulletList(),
    },
    {
        id: 'orderedList',
        Icon: ListOrdered,
        type: 'orderedList',
        shortcut: { shortcutKey: '7', hasShiftModifier: true },
        toggle: (chain) => chain.toggleOrderedList(),
    },
    {
        id: 'blockquote',
        Icon: TextQuote,
        type: 'blockquote',
        shortcut: { shortcutKey: 'B', hasShiftModifier: true },
        toggle: (chain) => chain.toggleBlockquote(),
    },
    { id: 'codeBlock', Icon: SquareCode, type: 'codeBlock', toggle: (chain) => chain.toggleCodeBlock() },
]
