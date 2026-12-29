import { type Editor, Extension } from '@tiptap/core'
import type { Node } from '@tiptap/pm/model'
import { type EditorState, Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet, type EditorView } from '@tiptap/pm/view'
import { evaluate, evaluateEnd, formatResult } from '@features/memo/calculation/evaluate'

type CalculationState = { isOff: boolean; result: string | null; decorations: DecorationSet }

const calculationKey = new PluginKey<CalculationState>('calculation')

/** Above the lists and tables, which use Tab as well. */
const PRIORITY = 300
const OBJECT_CHARACTER = '\uFFFC'
const SUM_PATTERN = /^(.*[^\s=<>!:])\s*=\s*$/u
const VARIABLE_PATTERN = /^\s*(\p{L}[\p{L}\p{N}_]*)\s*=\s*(.+?)\s*$/u
const KEY_LABEL = 'Tab'

const readLine = (node: Node) => node.textBetween(0, node.content.size, undefined, OBJECT_CHARACTER)

/** The names that got a number in the lines above. A later line wins. */
const readVariables = (doc: Node, end: number) => {
    const variables = new Map<string, number>()
    doc.nodesBetween(0, end, (node, pos) => {
        if (!node.isTextblock || pos + node.nodeSize > end || node.type.spec.code === true) return
        const [, name, text] = VARIABLE_PATTERN.exec(readLine(node)) ?? []
        const value = name === undefined || text === undefined ? null : evaluate(text, variables)
        if (name !== undefined && value !== null) variables.set(name, value)
    })
    return variables
}

/** What the line of the cursor comes to when it ends with `=`. */
export const findResult = ({ doc, selection: { $from, empty } }: EditorState) => {
    const { parent } = $from
    if (!empty || !parent.isTextblock || parent.type.spec.code === true || $from.parentOffset < parent.content.size) return null
    const sum = SUM_PATTERN.exec(readLine(parent))?.[1]
    if (sum === undefined || $from.marks().some(({ type }) => type.name === 'code')) return null
    const calculation = evaluateEnd(sum, readVariables(doc, $from.before()))
    return calculation === null ? null : formatResult(calculation)
}

/** Writes the answer into the text. */
const acceptResult = ({ state, dispatch }: Pick<EditorView, 'state' | 'dispatch'>) => {
    const result = calculationKey.getState(state)?.result ?? null
    if (result === null) return false
    const space = state.selection.$from.nodeBefore?.text?.endsWith(' ') === true ? '' : ' '
    dispatch(state.tr.insertText(`${space}${result}`).scrollIntoView())
    return true
}

const createHint = (result: string) => (view: EditorView) => {
    const hint = document.createElement('span')
    hint.className = 'memo-result'
    hint.contentEditable = 'false'
    hint.append(result)
    const key = document.createElement('kbd')
    key.textContent = KEY_LABEL
    hint.append(key)
    hint.addEventListener('pointerdown', (event) => {
        event.preventDefault()
        acceptResult(view)
    })
    return hint
}

const createState = (state: EditorState, isOff: boolean): CalculationState => {
    const result = isOff ? null : findResult(state)
    if (result === null) return { isOff, result, decorations: DecorationSet.empty }
    const hint = Decoration.widget(state.selection.from, createHint(result), { side: 1, key: result, ignoreSelection: true })
    return { isOff, result, decorations: DecorationSet.create(state.doc, [hint]) }
}

/** Turns the answers on or off. */
export const switchCalculation = ({ state, view }: Editor, isOn: boolean) => {
    if (calculationKey.getState(state)?.isOff === isOn) view.dispatch(state.tr.setMeta(calculationKey, !isOn))
}

/** Shows the answer behind a sum that ends with `=`. Tab writes it down, and so does Enter, which then goes to the next line. */
export const CalculationExtension = Extension.create({
    name: 'calculation',
    priority: PRIORITY,
    addKeyboardShortcuts: () => ({
        Tab: ({ editor }) => acceptResult(editor.view),
        Enter: ({ editor }) => acceptResult(editor.view) && editor.commands.keyboardShortcut('Enter'),
    }),
    addProseMirrorPlugins() {
        const { editor } = this
        return [
            new Plugin<CalculationState>({
                key: calculationKey,
                state: {
                    init: (_config, state) => createState(state, false),
                    apply: (transaction, value, _before, state) => {
                        const change: unknown = transaction.getMeta(calculationKey)
                        const isOff = typeof change === 'boolean' ? change : value.isOff
                        if (isOff === value.isOff && !transaction.docChanged && !transaction.selectionSet) return value
                        return createState(state, isOff)
                    },
                },
                props: { decorations: (state) => (editor.isEditable ? calculationKey.getState(state)?.decorations : null) },
            }),
        ]
    },
})
