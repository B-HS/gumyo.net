import type { Node, ResolvedPos } from '@tiptap/pm/model'
import { type EditorState, Selection, type Transaction } from '@tiptap/pm/state'

export const CHECKLIST_ACTIONS = ['checkAll', 'uncheckAll', 'moveChecked', 'removeChecked'] as const
export type ChecklistAction = (typeof CHECKLIST_ACTIONS)[number]

const TASK_LIST = 'taskList'
const isChecked = ({ attrs }: Node) => attrs.checked === true

const listChildren = (node: Node) => Array.from({ length: node.childCount }, (_, index) => node.child(index))

/** Checked items go below the others, each group in the order it had. */
const sortItems = (items: readonly Node[]) => [...items.filter((item) => !isChecked(item)), ...items.filter(isChecked)]

const CHANGES: Record<ChecklistAction, (items: readonly Node[]) => readonly Node[]> = {
    checkAll: (items) => items.map((item) => (isChecked(item) ? item : item.type.create({ ...item.attrs, checked: true }, item.content))),
    uncheckAll: (items) => items.map((item) => (isChecked(item) ? item.type.create({ ...item.attrs, checked: false }, item.content) : item)),
    moveChecked: sortItems,
    removeChecked: (items) => items.filter((item) => !isChecked(item)),
}

/** Changes a list and the lists in its items. `null` stands for a list without items left. */
const changeList = (list: Node, change: (items: readonly Node[]) => readonly Node[]): Node | null => {
    const items = change(listChildren(list)).map((item) => {
        const children = listChildren(item)
        const nextChildren = children.flatMap((child) => (child.type.name === TASK_LIST ? (changeList(child, change) ?? []) : child))
        return nextChildren.every((child, index) => child === children[index]) && nextChildren.length === children.length
            ? item
            : item.type.create(item.attrs, nextChildren)
    })
    if (items.length === 0) return null
    return items.length === list.childCount && items.every((item, index) => item === list.child(index)) ? list : list.type.create(list.attrs, items)
}

const findOuterChecklist = ($pos: ResolvedPos) => {
    const depth = Array.from({ length: $pos.depth }, (_, index) => index + 1).find((level) => $pos.node(level).type.name === TASK_LIST)
    return depth === undefined ? null : { pos: $pos.before(depth), node: $pos.node(depth) }
}

const listChecklists = (doc: Node) => {
    const lists: { pos: number; node: Node }[] = []
    doc.descendants((node, pos) => {
        if (node.type.name === TASK_LIST) lists.push({ pos, node })
        return node.type.name !== TASK_LIST && !node.isTextblock
    })
    return lists
}

export const hasChecklist = (doc: Node) => listChecklists(doc).length > 0

/** Changes the checklist of the cursor, or every one of the memo when the cursor is in none. */
export const changeChecklists = ({ tr, doc, selection }: EditorState, action: ChecklistAction) => {
    const own = findOuterChecklist(selection.$from)
    const lists = own === null ? listChecklists(doc) : [own]
    lists.toReversed().forEach(({ pos, node }) => {
        const nextList = changeList(node, CHANGES[action])
        if (nextList === node) return
        tr.replaceWith(pos, pos + node.nodeSize, nextList ?? doc.type.schema.nodes.paragraph!.create())
        if (own !== null) tr.setSelection(Selection.near(tr.doc.resolve(pos + (nextList?.nodeSize ?? 2) - 1), -1))
    })
    return tr
}

/** Puts an item that was just checked below those that are not, and one that was unchecked above those that are. The cursor stays in its letters. */
const placeItem = (tr: Transaction, pos: number) => {
    const $pos = tr.doc.resolve(pos)
    const item = $pos.nodeAfter
    if (item === null || $pos.parent.type.name !== TASK_LIST) return
    const items = listChildren($pos.parent)
    const index = $pos.index()
    const nextIndex = sortItems(items).indexOf(item)
    if (nextIndex === index) return
    const cursor = tr.selection.from - pos
    const hasCursor = cursor > 0 && cursor < item.nodeSize
    tr.delete(pos, pos + item.nodeSize)
    const nextPos = tr.doc.resolve($pos.start()).posAtIndex(nextIndex)
    tr.insert(nextPos, item)
    if (hasCursor) tr.setSelection(Selection.near(tr.doc.resolve(nextPos + cursor)))
}

/** Checks an item or takes the check away. */
export const toggleItem = ({ tr, doc }: EditorState, pos: number, isSorted: boolean) => {
    const item = doc.nodeAt(pos)
    if (item === null) return tr
    tr.setNodeAttribute(pos, 'checked', !isChecked(item))
    if (isSorted) placeItem(tr, pos)
    return tr
}
