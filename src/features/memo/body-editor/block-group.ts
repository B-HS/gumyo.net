import type { Node } from '@tiptap/pm/model'
import type { EditorState, Transaction } from '@tiptap/pm/state'
import {
    type DropSide,
    duplicateUnit,
    findNeighbor,
    findSelectedUnit,
    isBlockHolder,
    moveUnit,
    removeUnit,
} from '@features/memo/body-editor/block-units'
import { createBlockSelection, isBlockSelection, listChosen } from '@features/memo/body-editor/block-selection'

/** Blocks that stand below each other in the same place, by their positions. */
export type BlockGroup = readonly number[]

const listChildren = (parent: Node, start: number, from: number, to: number) => {
    const positions: number[] = []
    parent.forEach((child, offset) => {
        const pos = start + offset
        if (pos + child.nodeSize - 1 > from && pos + 1 < to) positions.push(pos)
    })
    return positions
}

/** The blocks that are chosen as a whole, or those that the chosen letters reach over. Otherwise the block of the cursor. */
export const findSelectedGroup = (state: EditorState): BlockGroup => {
    const { selection } = state
    const { $from, from, to } = selection
    if (isBlockSelection(selection)) return listChosen(selection)
    const depth = $from.sharedDepth(to)
    const parent = $from.node(depth)
    if (!selection.empty && isBlockHolder(parent)) return listChildren(parent, $from.start(depth), from, to)
    const unit = findSelectedUnit(state)
    return unit === null ? [] : [unit.pos]
}

/** What a change at a block is about: every chosen block when it is one of them. */
export const findGroupAt = (state: EditorState, pos: number): BlockGroup => {
    const group = findSelectedGroup(state)
    return group.length > 1 && group.includes(pos) ? group : [pos]
}

const getEnd = (doc: Node, pos: number) => pos + (doc.nodeAt(pos)?.nodeSize ?? 0)

/** Moves blocks beside another and keeps them chosen. Returns whether anything moved. */
export const moveGroup = (tr: Transaction, group: BlockGroup, target: number, side: DropSide) => {
    const [first] = group
    if (first === undefined || group.some((pos) => target >= pos && target < getEnd(tr.doc, pos))) return false

    const start = tr.steps.length
    const moved = { first, last: first, firstStep: start }
    group.forEach((pos, index) => {
        const now = tr.mapping.slice(start).map(pos)
        const movedTo = index === 0 ? moveUnit(tr, now, target, side) : moveUnit(tr, now, moved.last, 'after')
        moved.first = index === 0 ? (movedTo ?? now) : tr.mapping.slice(moved.firstStep).map(moved.first)
        moved.last = movedTo ?? now
        moved.firstStep = tr.steps.length
    })
    if (tr.steps.length === start) return false
    if (group.length > 1 || isBlockSelection(tr.selection)) tr.setSelection(createBlockSelection(tr.doc, moved.first, moved.last))
    return true
}

/** The block that a group changes places with when it goes one step up or down. */
export const findGroupNeighbor = (doc: Node, group: BlockGroup, step: -1 | 1) => {
    const edge = step === -1 ? group[0] : group.at(-1)
    return edge === undefined ? null : findNeighbor(doc, edge, step)
}

export const stepGroup = (tr: Transaction, group: BlockGroup, step: -1 | 1) => {
    const neighbor = findGroupNeighbor(tr.doc, group, step)
    return neighbor !== null && moveGroup(tr, group, neighbor.pos, step === -1 ? 'before' : 'after')
}

/** Puts copies below the last block, in the same order. */
export const duplicateGroup = (tr: Transaction, group: BlockGroup) => {
    const [first] = group
    const last = group.at(-1)
    if (first === undefined || last === undefined) return
    if (group.length === 1) {
        duplicateUnit(tr, first)
        return
    }
    const start = getEnd(tr.doc, last)
    group.toReversed().forEach((pos) => duplicateUnit(tr, pos, start))
    tr.setSelection(createBlockSelection(tr.doc, start, start + (last - first)))
}

export const removeGroup = (tr: Transaction, group: BlockGroup) => {
    const start = tr.steps.length
    group.toReversed().forEach((pos) => removeUnit(tr, tr.mapping.slice(start).map(pos)))
}
