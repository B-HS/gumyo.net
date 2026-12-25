export type TextSelection = { start: number; end: number }

export type TextEdit = { text: string; selection: TextSelection }

export type MarkdownStyles = {
    isBold: boolean
    isItalic: boolean
    isStrikethrough: boolean
    isCode: boolean
    isLink: boolean
}

export type BodyEditorHandle = { insertBlock: (markdown: string) => void; focus: () => void }
