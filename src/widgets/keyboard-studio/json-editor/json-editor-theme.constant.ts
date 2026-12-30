import { EditorView } from '@uiw/react-codemirror'

const EDITOR_THEME_STYLE = {
    '&': {
        backgroundColor: 'transparent',
        color: 'var(--sp-foreground)',
        fontSize: 'var(--sp-text-xs)',
        height: '100%',
    },
    '.cm-scroller': {
        fontFamily: 'var(--sp-font-mono)',
        lineHeight: '1.7',
        scrollbarWidth: 'none',
    },
    '.cm-scroller::-webkit-scrollbar': {
        display: 'none',
    },
    '.cm-content': {
        caretColor: 'var(--sp-foreground)',
        padding: '8px 0',
    },
    '.cm-cursor, .cm-dropCursor': {
        borderLeftColor: 'var(--sp-foreground)',
    },
    '&.cm-focused': {
        outline: 'none',
    },
    '.cm-gutters': {
        backgroundColor: 'transparent',
        color: 'color-mix(in oklab, var(--sp-muted-foreground) 65%, transparent)',
        border: 'none',
    },
    '.cm-lineNumbers .cm-gutterElement': {
        padding: '0 12px 0 8px',
    },
    '.cm-activeLine': {
        backgroundColor: 'color-mix(in oklab, var(--sp-muted) 45%, transparent)',
    },
    '.cm-activeLineGutter': {
        backgroundColor: 'color-mix(in oklab, var(--sp-muted) 45%, transparent)',
        color: 'var(--sp-foreground)',
    },
    '.cm-selectionBackground': {
        backgroundColor: 'color-mix(in oklab, var(--sp-muted-foreground) 26%, transparent)',
    },
    '&.cm-focused .cm-selectionBackground': {
        backgroundColor: 'color-mix(in oklab, var(--sp-muted-foreground) 34%, transparent)',
    },
    '.cm-matchingBracket, &.cm-focused .cm-matchingBracket': {
        backgroundColor: 'color-mix(in oklab, var(--sp-muted-foreground) 24%, transparent)',
        color: 'inherit',
        outline: 'none',
    },
}

const TOKEN_STYLE = {
    '.cm-json-property': { color: 'var(--sp-info)' },
    '.cm-json-string': { color: 'var(--sp-success)' },
    '.cm-json-number': { color: 'var(--sp-warning)' },
    '.cm-json-atom': { color: 'var(--sp-signal)' },
    '.cm-json-punctuation': { color: 'var(--sp-muted-foreground)' },
}

export const LIGHT_EDITOR_THEME = EditorView.theme({ ...EDITOR_THEME_STYLE, ...TOKEN_STYLE }, { dark: false })
export const DARK_EDITOR_THEME = EditorView.theme({ ...EDITOR_THEME_STYLE, ...TOKEN_STYLE }, { dark: true })
