import { jsonLanguage } from '@codemirror/lang-json'
import { Decoration, type EditorView, RangeSetBuilder, ViewPlugin, type ViewUpdate } from '@uiw/react-codemirror'

const PROPERTY_MARK = Decoration.mark({ class: 'cm-json-property' })
const STRING_MARK = Decoration.mark({ class: 'cm-json-string' })
const NUMBER_MARK = Decoration.mark({ class: 'cm-json-number' })
const ATOM_MARK = Decoration.mark({ class: 'cm-json-atom' })
const PUNCTUATION_MARK = Decoration.mark({ class: 'cm-json-punctuation' })

const TOKEN_MARKS: ReadonlyMap<string, Decoration> = new Map([
    ['PropertyName', PROPERTY_MARK],
    ['String', STRING_MARK],
    ['Number', NUMBER_MARK],
    ['True', ATOM_MARK],
    ['False', ATOM_MARK],
    ['Null', ATOM_MARK],
    ['{', PUNCTUATION_MARK],
    ['}', PUNCTUATION_MARK],
    ['[', PUNCTUATION_MARK],
    [']', PUNCTUATION_MARK],
    [',', PUNCTUATION_MARK],
    [':', PUNCTUATION_MARK],
])

const buildJsonDecorations = (view: EditorView) => {
    const builder = new RangeSetBuilder<Decoration>()
    jsonLanguage.parser.parse(view.state.doc.toString()).iterate({
        enter: ({ name, from, to }) => {
            const mark = TOKEN_MARKS.get(name)
            if (mark) builder.add(from, to, mark)
        },
    })
    return builder.finish()
}

export const jsonHighlight = ViewPlugin.define(
    (view) => {
        const plugin = {
            decorations: buildJsonDecorations(view),
            update: (viewUpdate: ViewUpdate) => {
                if (viewUpdate.docChanged) plugin.decorations = buildJsonDecorations(viewUpdate.view)
            },
        }
        return plugin
    },
    { decorations: ({ decorations }) => decorations },
)
