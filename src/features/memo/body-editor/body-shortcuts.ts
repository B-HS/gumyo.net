import { type Editor, Extension } from '@tiptap/core'
import { Selection } from '@tiptap/pm/state'
import { BLOCK_COMMANDS, type BlockCommandId } from '@features/memo/body-editor/block-commands.constant'
import { pressCheckbox } from '@features/memo/body-editor/checklist-order'
import { copyStyle, pasteStyle } from '@features/memo/body-style/text-style'
import type { ShortcutSet } from '@entities/memo/settings/settings.schema'
import { readWritingChoices } from '@features/memo/body-editor/writing-choices'
import { duplicateGroup, findSelectedGroup, stepGroup } from '@features/memo/body-editor/block-group'
import { isBlockSelection } from '@features/memo/body-editor/block-selection'
import { findNeighbor, findSelectedUnit, moveUnit } from '@features/memo/body-editor/block-units'

/** Above the shortcuts that Tiptap brings. */
const PRIORITY = 200

/** Turns the line of the cursor into another block, or puts one there. */
export const runBlockCommand = (editor: Editor, commandId: BlockCommandId) =>
    BLOCK_COMMANDS.find(({ id }) => id === commandId)
        ?.apply(editor.chain().focus())
        .run() ?? false

/** Moves the block of the cursor one step, and the cursor with it. Several chosen blocks go together. */
export const moveSelectedUnit = ({ state, view }: Editor, step: -1 | 1) => {
    const { tr, selection } = state
    const group = findSelectedGroup(state)
    if (group.length > 1 || isBlockSelection(selection)) {
        if (!stepGroup(tr, group, step)) return false
        view.dispatch(tr.scrollIntoView())
        return true
    }
    const unit = findSelectedUnit(state)
    const neighbor = unit === null ? null : findNeighbor(state.doc, unit.pos, step)
    if (unit === null || neighbor === null) return false

    const movedTo = moveUnit(tr, unit.pos, neighbor.pos, step === -1 ? 'before' : 'after')
    if (movedTo === null) return false
    tr.setSelection(Selection.near(tr.doc.resolve(movedTo + selection.from - unit.pos)))
    view.dispatch(tr.scrollIntoView())
    return true
}

export const duplicateSelectedUnit = ({ state, view }: Editor) => {
    const group = findSelectedGroup(state)
    if (group.length === 0) return false
    const { tr } = state
    duplicateGroup(tr, group)
    if (tr.docChanged) view.dispatch(tr)
    return true
}

const toggleCheck = (editor: Editor) => {
    const { $from } = editor.state.selection
    const depth = Array.from({ length: $from.depth }, (_, index) => $from.depth - index).find((level) => $from.node(level).type.name === 'taskItem')
    if (depth === undefined) return false
    pressCheckbox(editor, $from.before(depth))
    return true
}

type Shortcut = (editor: Editor) => boolean

/** The shortcuts of the Notes app of macOS. Those that Tiptap has, such as for bold text, stay. */
const NOTES_SHORTCUTS: Readonly<Record<string, Shortcut>> = {
    'Mod-Shift-h': (editor) => editor.commands.toggleHeading({ level: 1 }),
    'Mod-Shift-j': (editor) => editor.commands.toggleHeading({ level: 2 }),
    'Mod-Shift-b': (editor) => editor.commands.setParagraph(),
    'Mod-Shift-l': (editor) => editor.commands.toggleTaskList(),
    'Mod-Shift-u': toggleCheck,
    'Mod-Alt-t': (editor) => runBlockCommand(editor, 'table'),
}

/** The shortcuts of Notion that differ. */
const NOTION_SHORTCUTS: Readonly<Record<string, Shortcut>> = {
    'Mod-Shift-h': (editor) => editor.commands.toggleHighlight(),
    'Mod-Alt-0': (editor) => runBlockCommand(editor, 'paragraph'),
    'Mod-Alt-1': (editor) => runBlockCommand(editor, 'heading1'),
    'Mod-Alt-2': (editor) => runBlockCommand(editor, 'heading2'),
    'Mod-Alt-3': (editor) => runBlockCommand(editor, 'heading3'),
    'Mod-Alt-4': (editor) => runBlockCommand(editor, 'taskList'),
    'Mod-Alt-5': (editor) => runBlockCommand(editor, 'bulletList'),
    'Mod-Alt-6': (editor) => runBlockCommand(editor, 'orderedList'),
    'Mod-Alt-7': (editor) => runBlockCommand(editor, 'details'),
    'Mod-Alt-8': (editor) => runBlockCommand(editor, 'codeBlock'),
    'Mod-Shift-ArrowUp': (editor) => moveSelectedUnit(editor, -1),
    'Mod-Shift-ArrowDown': (editor) => moveSelectedUnit(editor, 1),
}

const SHORTCUTS: Record<ShortcutSet, typeof NOTES_SHORTCUTS> = { notes: NOTES_SHORTCUTS, notion: NOTION_SHORTCUTS }

const SHARED_SHORTCUTS: Readonly<Record<string, Shortcut>> = {
    'Mod-Enter': toggleCheck,
    'Mod-Alt-c': copyStyle,
    'Mod-Alt-v': pasteStyle,
    'Mod-d': duplicateSelectedUnit,
    'Alt-ArrowUp': (editor) => moveSelectedUnit(editor, -1),
    'Alt-ArrowDown': (editor) => moveSelectedUnit(editor, 1),
    'Ctrl-Meta-ArrowUp': (editor) => moveSelectedUnit(editor, -1),
    'Ctrl-Meta-ArrowDown': (editor) => moveSelectedUnit(editor, 1),
}

const KEYS = new Set([SHARED_SHORTCUTS, ...Object.values(SHORTCUTS)].flatMap((shortcuts) => Object.keys(shortcuts)))

/** The keys for blocks, in the set that the user has chosen. */
export const BodyShortcuts = Extension.create({
    name: 'bodyShortcuts',
    priority: PRIORITY,
    addKeyboardShortcuts: () =>
        Object.fromEntries(
            [...KEYS].map((key) => [
                key,
                ({ editor }: { editor: Editor }) => {
                    const shortcut = SHARED_SHORTCUTS[key] ?? SHORTCUTS[readWritingChoices(editor).shortcuts][key]
                    return shortcut?.(editor) ?? false
                },
            ]),
        ),
})
