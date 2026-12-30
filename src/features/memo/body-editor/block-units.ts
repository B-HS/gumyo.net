import { Fragment, type Node, type NodeType, type ResolvedPos, Slice } from '@tiptap/pm/model'
import type { EditorState, Transaction } from '@tiptap/pm/state'
import { canJoin } from '@tiptap/pm/transform'
import { SYNCED_BLOCK } from '@entities/memo/body/synced-block'

/** A block that is moved as a whole: a paragraph, a table, or an item with everything below it. */
export type BlockUnit = { pos: number; node: Node }

export type DropSide = 'before' | 'after'

const ITEM_TYPES: readonly string[] = ['listItem', 'taskItem']
const LIST_TYPES: readonly string[] = ['bulletList', 'orderedList', 'taskList']
const CONTAINER_TYPES: readonly string[] = ['doc', 'blockquote', 'callout', 'column', 'tab', 'detailsContent', 'syncedBlock', ...ITEM_TYPES]
const FRAME_TYPES: readonly string[] = ['columnList', 'tabList', ...LIST_TYPES]

const isItem = (node: Node) => ITEM_TYPES.includes(node.type.name)
const isList = (node: Node) => LIST_TYPES.includes(node.type.name)

/** Whether blocks stand below each other in there, as they do not in a table. */
export const isBlockHolder = (node: Node) => CONTAINER_TYPES.includes(node.type.name) || isList(node)

/** The first paragraph of an item is its text, and moves with the item. */
const isUnit = (node: Node, parent: Node, index: number) => {
    if (isItem(node)) return isList(parent)
    return CONTAINER_TYPES.includes(parent.type.name) && !FRAME_TYPES.includes(node.type.name) && !(isItem(parent) && index === 0)
}

/** The innermost unit that a position is in. */
export const findUnitAt = ($pos: ResolvedPos): BlockUnit | null => {
    const depths = Array.from({ length: $pos.depth }, (_, index) => $pos.depth - index)
    const depth = depths.find((level) => isUnit($pos.node(level), $pos.node(level - 1), $pos.index(level - 1)))
    return depth === undefined ? null : { pos: $pos.before(depth), node: $pos.node(depth) }
}

/** The unit of the cursor, or the block that is selected as a whole. */
export const findSelectedUnit = ({ doc, selection: { $from } }: EditorState): BlockUnit | null => {
    const next = $from.nodeAfter
    if (next !== null && next.isBlock && isUnit(next, $from.parent, $from.index())) return { pos: $from.pos, node: next }
    return findUnitAt(doc.resolve($from.pos))
}

const getUnit = (doc: Node, pos: number): BlockUnit | null => {
    const node = doc.nodeAt(pos)
    return node === null ? null : { pos, node }
}

const joinListsAt = (tr: Transaction, pos: number) => {
    const { nodeBefore, nodeAfter } = tr.doc.resolve(pos)
    if (nodeBefore === null || nodeAfter === null || !isList(nodeBefore) || nodeBefore.type !== nodeAfter.type) return
    if (canJoin(tr.doc, pos)) tr.join(pos)
}

const deleteUnit = (tr: Transaction, { pos, node }: BlockUnit) => {
    const $pos = tr.doc.resolve(pos)
    const isOnly = $pos.parent.childCount === 1
    if (isOnly && isList($pos.parent) && $pos.node(-1).childCount > 1) {
        const start = $pos.before()
        tr.delete(start, $pos.after())
        joinListsAt(tr, start)
        return
    }
    if (isOnly && isList($pos.parent)) {
        tr.replaceWith($pos.before(), $pos.after(), tr.doc.type.schema.nodes.paragraph!.create())
        return
    }
    if (isOnly) {
        tr.replaceWith(pos, pos + node.nodeSize, tr.doc.type.schema.nodes.paragraph!.create())
        return
    }
    tr.delete(pos, pos + node.nodeSize)
    joinListsAt(tr, pos)
}

const toItemOf = (list: Node, item: Node) => {
    const itemType: NodeType = list.type.contentMatch.defaultType ?? item.type
    if (itemType === item.type) return item
    const { id, color, background } = item.attrs
    return itemType.create({ id, color, background }, item.content)
}

/** Returns where the unit is then. */
const insertUnit = (tr: Transaction, { type, node, listAttributes }: { type: NodeType | null; node: Node; listAttributes: object }, pos: number) => {
    const { parent } = tr.doc.resolve(pos)
    if (isList(parent)) {
        if (isItem(node)) {
            tr.insert(pos, toItemOf(parent, node))
            return pos
        }
        const $pos = tr.doc.resolve(pos)
        if ($pos.nodeBefore !== null && $pos.nodeAfter !== null) {
            const [before, after] = [parent.type.create(parent.attrs), parent.type.create(parent.attrs)]
            tr.replace(pos, pos, new Slice(Fragment.from([before, node, after]), 1, 1))
            return pos + 1
        }
        const outside = $pos.nodeBefore === null ? $pos.before() : $pos.after()
        tr.insert(outside, node)
        return outside
    }
    tr.insert(pos, type === null ? node : type.create(listAttributes, node))
    return type === null ? pos : pos + 1
}

/**
 * Moves a unit beside another. An item takes its list along where there is none, and splits no list that takes it.
 * Another block divides a list that it lands in. Returns where the unit is then, or `null` when nothing moves.
 */
export const moveUnit = (tr: Transaction, from: number, target: number, side: DropSide) => {
    const unit = getUnit(tr.doc, from)
    const targetUnit = getUnit(tr.doc, target)
    if (unit === null || targetUnit === null) return null

    const end = from + unit.node.nodeSize
    const pos = side === 'before' ? target : target + targetUnit.node.nodeSize
    if (pos >= from && pos <= end) return null

    const { parent } = tr.doc.resolve(from)
    const list = isItem(unit.node) ? parent : null
    const firstStep = tr.steps.length
    const insertedAt = insertUnit(tr, { type: list?.type ?? null, node: unit.node, listAttributes: list?.attrs ?? {} }, pos)
    const left = getUnit(tr.doc, tr.mapping.slice(firstStep).map(from))
    const stepBeforeDelete = tr.steps.length
    if (left !== null) deleteUnit(tr, left)
    return tr.mapping.slice(stepBeforeDelete).map(insertedAt)
}

const getLast = (doc: Node, { pos, node }: BlockUnit): BlockUnit | null =>
    isList(node) && node.lastChild !== null ? getUnit(doc, pos + node.nodeSize - 1 - node.lastChild.nodeSize) : { pos, node }

const getFirst = (doc: Node, { pos, node }: BlockUnit): BlockUnit | null => (isList(node) ? getUnit(doc, pos + 1) : { pos, node })

/** The unit that a unit changes places with when it goes one step up or down. */
export const findNeighbor = (doc: Node, from: number, step: -1 | 1): BlockUnit | null => {
    const $from = doc.resolve(from)
    const index = $from.index()
    const siblingIndex = index + step
    if (siblingIndex >= 0 && siblingIndex < $from.parent.childCount) {
        const sibling = getUnit(doc, $from.posAtIndex(siblingIndex))
        if (sibling === null || (isItem($from.parent) && siblingIndex === 0)) return null
        return step === -1 ? getLast(doc, sibling) : getFirst(doc, sibling)
    }
    if (!isList($from.parent) || isItem($from.node(-1))) return null
    const outer = step === -1 ? doc.resolve($from.before()).nodeBefore : doc.resolve($from.after()).nodeAfter
    if (outer === null) return null
    const outerPos = step === -1 ? $from.before() - outer.nodeSize : $from.after()
    return step === -1 ? getLast(doc, { pos: outerPos, node: outer }) : getFirst(doc, { pos: outerPos, node: outer })
}

/** The same block with new ids. */
export const copyNode = (node: Node): Node => {
    if (node.isText) return node
    const children: Node[] = []
    node.forEach((child) => children.push(copyNode(child)))
    return node.type.create({ ...node.attrs, ...('id' in node.attrs ? { id: crypto.randomUUID() } : {}) }, children, node.marks)
}

/** The copy goes below the block unless it has a place. */
export const duplicateUnit = (tr: Transaction, from: number, place?: number) => {
    const unit = getUnit(tr.doc, from)
    if (unit === null) return false
    tr.insert(place ?? from + unit.node.nodeSize, copyNode(unit.node))
    return true
}

const isSynced = ({ type }: Node) => type.name === SYNCED_BLOCK

const hasSynced = (node: Node) => {
    const found = { isThere: isSynced(node) }
    node.descendants((child) => {
        found.isThere ||= isSynced(child)
        return !found.isThere
    })
    return found.isThere
}

/** Whether a position is in the content of a synced block. */
export const isInSynced = ($pos: ResolvedPos) => Array.from({ length: $pos.depth + 1 }, (_, depth) => $pos.node(depth)).some(isSynced)

/** The block that a synced block would take in, which is the whole list for an item. One in another would only be a link in the copies, so there is none for it. */
const findSyncable = (doc: Node, from: number): BlockUnit | null => {
    const $from = doc.resolve(from)
    const depths = Array.from({ length: $from.depth }, (_, index) => index + 1)
    const listDepth = depths.find((depth) => isList($from.node(depth)))
    const unit = listDepth === undefined ? getUnit(doc, from) : { pos: $from.before(listDepth), node: $from.node(listDepth) }
    return unit === null || isInSynced($from) || hasSynced(unit.node) ? null : unit
}

export const canSyncUnit = (doc: Node, from: number) => findSyncable(doc, from) !== null

/** Puts a unit into a synced block, so that copies of it can show it elsewhere. */
export const syncUnit = (tr: Transaction, from: number) => {
    const unit = findSyncable(tr.doc, from)
    if (unit === null) return false
    const { pos, node } = unit
    tr.replaceWith(pos, pos + node.nodeSize, node.type.schema.nodes[SYNCED_BLOCK]!.create({ id: crypto.randomUUID() }, node))
    return true
}

const HEADING = 'heading'

/** The table or the item of a list that a database can be made of, with the heading right above it as a name. */
export const findConvertible = (doc: Node, from: number): { blockId: string; title: string } | null => {
    const unit = getUnit(doc, from)
    if (unit === null || !(unit.node.type.name === 'table' || isItem(unit.node)) || isInSynced(doc.resolve(unit.pos))) return null
    const { id }: Record<string, unknown> = unit.node.attrs
    if (typeof id !== 'string') return null
    const block = doc.resolve(unit.pos)
    const index = block.index(0)
    const above = index === 0 ? null : doc.child(index - 1)
    return { blockId: id, title: above?.type.name === HEADING ? above.textContent : '' }
}

export const removeUnit = (tr: Transaction, from: number) => {
    const unit = getUnit(tr.doc, from)
    if (unit === null) return false
    deleteUnit(tr, unit)
    return true
}

/** The units in the order of the text, for the drop line. */
export const listUnits = (doc: Node) => {
    const units: BlockUnit[] = []
    doc.descendants((node, pos, parent, index) => {
        if (parent !== null && isUnit(node, parent, index)) units.push({ pos, node })
        return !node.isTextblock && node.type.name !== 'table'
    })
    return units
}
