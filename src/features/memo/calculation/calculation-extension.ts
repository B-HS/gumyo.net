import { type Editor, Extension } from '@tiptap/core'
import { type EditorState, Plugin, PluginKey, TextSelection, type Transaction } from '@tiptap/pm/state'
import { Decoration, DecorationSet, type EditorView } from '@tiptap/pm/view'
import { ySyncPluginKey } from '@tiptap/y-tiptap'
import type { MathResults } from '@entities/memo/settings/settings.schema'
import { listAnsweredLines, readLine, readVariables } from '@features/memo/calculation/answers'
import { compute, needsRates } from '@features/memo/calculation/compute'
import { findNumber, type FoundNumber, moveNumber, type NumberStep, readStep } from '@features/memo/calculation/move-number'
import { loadRates, readRates } from '@features/memo/calculation/rates'

/** The answers that follow their sums, by where their lines begin. */
type KnownAnswers = ReadonlyMap<number, string>

type CalculationState = {
    choice: MathResults
    result: string | null
    /** The number at the cursor, in a line that is worked out. */
    number: FoundNumber | null
    isWaiting: boolean
    known: KnownAnswers
    decorations: DecorationSet
}

type Labels = { moveNumber: string }

const calculationKey = new PluginKey<CalculationState>('calculation')

/** Above the lists and tables, which use Tab as well. */
const PRIORITY = 300
const SUM_PATTERN = /^(.*[^\s=<>!:])\s*=\s*$/u
const EQUALS = '='
const KEY_LABEL = 'Tab'
const STEP_PX = 6
const LARGE_STEP = 10
const KEY_STEPS: Readonly<Record<string, number>> = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }

/** The sum of the line of the cursor when the line ends with `=`. */
const readSum = ({ selection: { $from, empty } }: EditorState) => {
    const { parent } = $from
    if (!empty || !parent.isTextblock || parent.type.spec.code === true || $from.parentOffset < parent.content.size) return null
    if ($from.marks().some(({ type }) => type.name === 'code')) return null
    return SUM_PATTERN.exec(readLine(parent))?.[1] ?? null
}

/** What the line of the cursor comes to when it ends with `=`. */
export const findResult = (state: EditorState) => {
    const sum = readSum(state)
    return sum === null ? null : compute(sum, readVariables(state.doc, state.selection.$from.before()), readRates())
}

const insertResult = (tr: Transaction, result: string) => {
    const space = tr.selection.$from.nodeBefore?.text?.endsWith(' ') === true ? '' : ' '
    return tr.insertText(`${space}${result}`)
}

/** Writes the answer into the text. */
const acceptResult = ({ state, dispatch }: Pick<EditorView, 'state' | 'dispatch'>) => {
    const result = calculationKey.getState(state)?.result ?? null
    if (result === null) return false
    dispatch(insertResult(state.tr, result).scrollIntoView())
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

/** Writes another number in the place of the one at the cursor. */
const changeNumber = (view: EditorView, steps: number, step: NumberStep) => {
    const number = calculationKey.getState(view.state)?.number ?? null
    if (number === null) return
    const text = moveNumber(number.text, steps, step)
    const tr = view.state.tr.insertText(text, number.from, number.to)
    view.dispatch(tr.setSelection(TextSelection.create(tr.doc, number.from + text.length)))
}

const readNumberText = (view: EditorView) => calculationKey.getState(view.state)?.number?.text ?? '0'

/** A handle behind a number. Dragging it to the sides makes the number smaller or larger. */
const createHandle = (label: string) => (view: EditorView) => {
    const handle = document.createElement('span')
    const drag = { left: 0, isOn: false, step: readStep(readNumberText(view)) }
    handle.className = 'memo-number-handle'
    handle.contentEditable = 'false'
    handle.tabIndex = 0
    handle.setAttribute('role', 'slider')
    handle.setAttribute('aria-label', label)
    const change = (steps: number) => {
        changeNumber(view, steps, drag.step)
        handle.setAttribute('aria-valuenow', readNumberText(view).replaceAll(',', ''))
    }
    const readFirstStep = () => {
        drag.step = readStep(readNumberText(view))
    }
    handle.setAttribute('aria-valuenow', readNumberText(view).replaceAll(',', ''))
    handle.addEventListener('focus', readFirstStep)
    handle.addEventListener('pointerdown', (event) => {
        event.preventDefault()
        handle.setPointerCapture?.(event.pointerId)
        drag.left = event.clientX
        drag.isOn = true
        readFirstStep()
    })
    handle.addEventListener('pointermove', (event) => {
        if (!drag.isOn) return
        const steps = Math.trunc((event.clientX - drag.left) / STEP_PX)
        if (steps === 0) return
        drag.left += steps * STEP_PX
        change(event.shiftKey ? steps * LARGE_STEP : steps)
    })
    const stop = () => {
        drag.isOn = false
    }
    handle.addEventListener('pointerup', stop)
    handle.addEventListener('pointercancel', stop)
    handle.addEventListener('keydown', (event) => {
        const { [event.key]: step } = KEY_STEPS
        if (step === undefined) return
        event.preventDefault()
        event.stopPropagation()
        change(event.shiftKey ? step * LARGE_STEP : step)
    })
    return handle
}

/** The answers that their sums still come to are followed from now on, and so are those that were followed until somebody has written over them. */
const followAnswers = (state: EditorState, former: KnownAnswers): KnownAnswers =>
    new Map(
        listAnsweredLines(state.doc, readRates())
            .filter(({ pos, answer, result }) => result === answer || former.get(pos) === answer)
            .map(({ pos, answer }) => [pos, answer]),
    )

const createState = (state: EditorState, choice: MathResults, known: KnownAnswers, labels: Labels): CalculationState => {
    const isOff = choice === 'off'
    const sum = isOff ? null : readSum(state)
    const result = sum === null ? null : findResult(state)
    const number = isOff ? null : findNumber(state)
    const hints = [
        ...(result === null ? [] : [Decoration.widget(state.selection.from, createHint(result), { side: 1, key: result, ignoreSelection: true })]),
        ...(number === null
            ? []
            : [
                  Decoration.widget(number.to, createHandle(labels.moveNumber), {
                      side: 1,
                      key: `number-${number.lineStart}-${number.index}`,
                      ignoreSelection: true,
                      stopEvent: () => true,
                  }),
              ]),
    ]
    return {
        choice,
        result,
        number,
        isWaiting: result === null && sum !== null && needsRates(sum),
        known,
        decorations: hints.length === 0 ? DecorationSet.empty : DecorationSet.create(state.doc, hints),
    }
}

/** Shows the answers behind the sums, writes them down at once, or neither. */
export const chooseResults = ({ state, view }: Editor, choice: MathResults) => {
    if (calculationKey.getState(state)?.choice !== choice) view.dispatch(state.tr.setMeta(calculationKey, { choice }))
}

type Change = { choice?: MathResults; hasRates?: boolean }

const readChange = (transaction: Transaction): Change | undefined => transaction.getMeta(calculationKey)

const isOwnChange = (transaction: Transaction) => {
    const sync: { isChangeOrigin?: boolean } | undefined = transaction.getMeta(ySyncPluginKey)
    return transaction.docChanged && sync?.isChangeOrigin !== true
}

/** Whether the user has just typed the `=`. After an answer was taken away the line ends with one as well. */
const hasTypedEquals = (before: EditorState, state: EditorState) =>
    state.selection.empty &&
    state.selection.$from.nodeBefore?.text?.endsWith(EQUALS) === true &&
    state.doc.content.size === before.doc.content.size + EQUALS.length

/**
 * Shows the answer behind a sum that ends with `=`. Tab writes it down, and so does Enter, which then goes to the next line.
 * An answer that is written down follows when its sum or a value above it changes.
 */
export const createCalculationExtension = (labels: Labels) =>
    Extension.create({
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
                        init: (_config, state) => createState(state, 'suggest', followAnswers(state, new Map()), labels),
                        apply: (transaction, value, _before, state) => {
                            const change = readChange(transaction)
                            const choice = change?.choice ?? value.choice
                            if (change === undefined && !transaction.docChanged && !transaction.selectionSet) return value
                            const moved = new Map(Array.from(value.known, ([pos, answer]) => [transaction.mapping.map(pos, -1), answer]))
                            const known = transaction.docChanged ? followAnswers(state, moved) : value.known
                            return createState(state, choice, known, labels)
                        },
                    },
                    appendTransaction: (transactions, before, state) => {
                        const value = calculationKey.getState(state)
                        if (value === undefined || value.choice === 'off' || !editor.isEditable || !transactions.some(isOwnChange)) return null
                        const { tr } = state
                        listAnsweredLines(state.doc, readRates())
                            .filter(({ pos, answer, result }) => result !== null && result !== answer && value.known.get(pos) === answer)
                            .toReversed()
                            .forEach(({ from, to, result }) => tr.insertText(result ?? '', from, to))
                        if (value.choice === 'insert' && value.result !== null && hasTypedEquals(before, state)) insertResult(tr, value.result)
                        return tr.docChanged ? tr : null
                    },
                    props: { decorations: (state) => (editor.isEditable ? calculationKey.getState(state)?.decorations : null) },
                    view: (view) => ({
                        update: () => {
                            if (calculationKey.getState(view.state)?.isWaiting !== true) return
                            void loadRates().then((rates) => {
                                if (rates !== null && !view.isDestroyed && calculationKey.getState(view.state)?.isWaiting === true)
                                    view.dispatch(view.state.tr.setMeta(calculationKey, { hasRates: true }))
                            })
                        },
                    }),
                }),
            ]
        },
    })
