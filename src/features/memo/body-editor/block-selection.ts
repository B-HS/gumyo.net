import { type Editor, Extension } from '@tiptap/core'
import type { Node } from '@tiptap/pm/model'
import { type EditorState, Plugin, PluginKey, Selection, TextSelection } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { BlockRange } from '@features/memo/body-editor/block-range'
import { findSelectedUnit } from '@features/memo/body-editor/block-units'

/** Above the shortcuts of the lists and tables. */
const PRIORITY = 400
const CHOSEN_CLASS = 'is-chosen'
const CHOOSING_CLASS = 'is-choosing'

export const isBlockSelection = (selection: Selection): selection is BlockRange => selection instanceof BlockRange

/** Where the chosen blocks stand. */
export const listChosen = ({ $from, $to }: BlockRange) =>
    Array.from({ length: $to.index() - $from.index() }, (_, offset) => $from.posAtIndex($from.index() + offset))

/** Chooses the blocks from one to another, which stand in the same place. */
export const createBlockSelection = (doc: Node, anchor: number, head: number) => {
    const findEnd = (pos: number) => doc.resolve(pos + (doc.nodeAt(pos)?.nodeSize ?? 0))
    return head >= anchor ? new BlockRange(doc.resolve(anchor), findEnd(head)) : new BlockRange(findEnd(anchor), doc.resolve(head))
}

/** The first chosen block and the one that moves when the choice grows. */
const readEnds = (selection: BlockRange) => {
    const positions = listChosen(selection)
    const [first = 0, last = first] = [positions[0], positions.at(-1)]
    return selection.head >= selection.anchor ? { anchor: first, head: last } : { anchor: last, head: first }
}

const findBeside = (doc: Node, pos: number, step: -1 | 1) => {
    const $pos = doc.resolve(pos)
    const index = $pos.index() + step
    return index < 0 || index >= $pos.parent.childCount ? null : $pos.posAtIndex(index)
}

const choose = ({ view, state }: Editor, selection: Selection) => {
    view.dispatch(state.tr.setSelection(selection).scrollIntoView())
    return true
}

/** Chooses the block at a position, or with `isExtended` everything from the chosen one to it. */
export const chooseBlock = (editor: Editor, pos: number, isExtended = false) => {
    const { doc, selection } = editor.state
    const chosen = isBlockSelection(selection) ? readEnds(selection).anchor : findSelectedUnit(editor.state)?.pos
    const anchor = isExtended ? chosen : undefined
    if (anchor === undefined || doc.resolve(anchor).start() !== doc.resolve(pos).start()) return choose(editor, createBlockSelection(doc, pos, pos))
    return choose(editor, createBlockSelection(doc, anchor, pos))
}

const chooseCurrent = (editor: Editor) => {
    const { state } = editor
    if (isBlockSelection(state.selection)) return choose(editor, Selection.near(state.doc.resolve(state.selection.to - 1), -1))
    const unit = findSelectedUnit(state)
    return unit !== null && choose(editor, createBlockSelection(state.doc, unit.pos, unit.pos))
}

const moveChoice = (editor: Editor, step: -1 | 1, isExtended: boolean) => {
    const { doc, selection } = editor.state
    if (!isBlockSelection(selection)) return false
    const { anchor, head } = readEnds(selection)
    const next = findBeside(doc, head, step) ?? head
    return choose(editor, createBlockSelection(doc, isExtended ? anchor : next, next))
}

/** Goes on writing at the end of the last chosen block. */
const writeInChosen = (editor: Editor) => {
    const { doc, selection } = editor.state
    if (!isBlockSelection(selection)) return false
    const near = Selection.near(doc.resolve(selection.to - 1), -1)
    return choose(editor, near instanceof TextSelection ? near : Selection.near(doc.resolve(selection.to), 1))
}

const createDecorations = ({ doc, selection }: EditorState) =>
    isBlockSelection(selection)
        ? DecorationSet.create(
              doc,
              listChosen(selection).map((pos) => Decoration.node(pos, pos + (doc.nodeAt(pos)?.nodeSize ?? 0), { class: CHOSEN_CLASS })),
          )
        : null

/** Chooses whole blocks: Escape for the one of the cursor, the arrows for another, and with Shift for more. */
export const BlockSelection = Extension.create({
    name: 'blockSelection',
    priority: PRIORITY,
    addKeyboardShortcuts: () => ({
        'Escape': ({ editor }) => chooseCurrent(editor),
        'Enter': ({ editor }) => writeInChosen(editor),
        'ArrowUp': ({ editor }) => moveChoice(editor, -1, false),
        'ArrowDown': ({ editor }) => moveChoice(editor, 1, false),
        'Shift-ArrowUp': ({ editor }) => moveChoice(editor, -1, true),
        'Shift-ArrowDown': ({ editor }) => moveChoice(editor, 1, true),
    }),
    addProseMirrorPlugins: () => [
        new Plugin({
            key: new PluginKey('blockSelection'),
            props: {
                attributes: ({ selection }): Record<string, string> => (isBlockSelection(selection) ? { class: CHOOSING_CLASS } : {}),
                decorations: createDecorations,
            },
        }),
    ],
})
