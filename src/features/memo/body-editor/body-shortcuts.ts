import { type Editor, Extension } from '@tiptap/core'
import { Selection } from '@tiptap/pm/state'
import { BLOCK_COMMANDS, type BlockCommandId } from '@features/memo/body-editor/block-commands.constant'
import { pressCheckbox } from '@features/memo/body-editor/checklist-order'
import { copyStyle, pasteStyle } from '@features/memo/body-style/text-style'
import { duplicateUnit, findNeighbor, findSelectedUnit, moveUnit } from '@features/memo/body-editor/block-units'

/** Above the shortcuts that Tiptap brings. */
const PRIORITY = 200

/** Turns the line of the cursor into another block, or puts one there. */
export const runBlockCommand = (editor: Editor, commandId: BlockCommandId) =>
    BLOCK_COMMANDS.find(({ id }) => id === commandId)
        ?.apply(editor.chain().focus())
        .run() ?? false

/** Moves the block of the cursor one step, and the cursor with it. */
export const moveSelectedUnit = ({ state, view }: Editor, step: -1 | 1) => {
    const unit = findSelectedUnit(state)
    const neighbor = unit === null ? null : findNeighbor(state.doc, unit.pos, step)
    if (unit === null || neighbor === null) return false

    const { tr, selection } = state
    const movedTo = moveUnit(tr, unit.pos, neighbor.pos, step === -1 ? 'before' : 'after')
    if (movedTo === null) return false
    tr.setSelection(Selection.near(tr.doc.resolve(movedTo + selection.from - unit.pos)))
    view.dispatch(tr.scrollIntoView())
    return true
}

export const duplicateSelectedUnit = ({ state, view }: Editor) => {
    const unit = findSelectedUnit(state)
    if (unit === null) return false
    const { tr } = state
    if (duplicateUnit(tr, unit.pos)) view.dispatch(tr)
    return true
}

const toggleCheck = (editor: Editor) => {
    const { $from } = editor.state.selection
    const depth = Array.from({ length: $from.depth }, (_, index) => $from.depth - index).find((level) => $from.node(level).type.name === 'taskItem')
    if (depth === undefined) return false
    pressCheckbox(editor, $from.before(depth))
    return true
}

/** The shortcuts of the Notes app of macOS. Those that Tiptap has, such as for bold text, stay. */
export const BodyShortcuts = Extension.create({
    name: 'bodyShortcuts',
    priority: PRIORITY,
    addKeyboardShortcuts: () => ({
        'Mod-Shift-h': ({ editor }) => editor.commands.toggleHeading({ level: 1 }),
        'Mod-Shift-j': ({ editor }) => editor.commands.toggleHeading({ level: 2 }),
        'Mod-Shift-b': ({ editor }) => editor.commands.setParagraph(),
        'Mod-Shift-l': ({ editor }) => editor.commands.toggleTaskList(),
        'Mod-Shift-u': ({ editor }) => toggleCheck(editor),
        'Mod-Enter': ({ editor }) => toggleCheck(editor),
        'Mod-Alt-c': ({ editor }) => copyStyle(editor),
        'Mod-Alt-v': ({ editor }) => pasteStyle(editor),
        'Mod-Alt-t': ({ editor }) => runBlockCommand(editor, 'table'),
        'Mod-d': ({ editor }) => duplicateSelectedUnit(editor),
        'Alt-ArrowUp': ({ editor }) => moveSelectedUnit(editor, -1),
        'Alt-ArrowDown': ({ editor }) => moveSelectedUnit(editor, 1),
        'Ctrl-Meta-ArrowUp': ({ editor }) => moveSelectedUnit(editor, -1),
        'Ctrl-Meta-ArrowDown': ({ editor }) => moveSelectedUnit(editor, 1),
    }),
})
