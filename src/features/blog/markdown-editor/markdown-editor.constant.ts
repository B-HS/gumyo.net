import type { MarkdownStyles } from '@features/blog/markdown-editor/markdown-editor.type'

export const HISTORY_LIMIT = 500
export const HISTORY_DEBOUNCE_MS = 100

export const ZERO_WIDTH_SPACE = '\u{200B}'
export const TAB_INDENT = '  '
export const LINK_TEXT_PLACEHOLDER = 'link text'
export const LINK_URL_PLACEHOLDER = 'url'

export const EMPTY_MARKDOWN_STYLES = {
    isBold: false,
    isItalic: false,
    isStrikethrough: false,
    isCode: false,
    isLink: false,
} as const satisfies MarkdownStyles

export const EDITOR_SCROLL_CLASS = {
    ROOT: 'flex min-h-0 flex-col',
    VIEWPORT: 'flex min-h-0 flex-1 flex-col',
} as const
