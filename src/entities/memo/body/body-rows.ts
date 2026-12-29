import type { MemoBlock } from '@entities/memo/body/body.schema'

/** `order` is the number of an item in a numbered list. */
export type MemoBlockRow = { block: MemoBlock; depth: number; order: number | null }

const ORDERED_ITEM_TYPE = 'orderedListItem'

/** Turns the blocks into lines, with how far each is moved in by the blocks around it. */
export const createBlockRows = (blocks: readonly MemoBlock[]): readonly MemoBlockRow[] => {
    const depths = new Map<string, number>()
    const lastByParent = new Map<string | null, MemoBlockRow>()

    return blocks.map((block) => {
        const depth = block.parentId === null ? 0 : (depths.get(block.parentId) ?? -1) + 1
        const previousOrder = lastByParent.get(block.parentId)?.order ?? 0
        const row = { block, depth, order: block.type === ORDERED_ITEM_TYPE ? previousOrder + 1 : null }
        depths.set(block.id, depth)
        lastByParent.set(block.parentId, row)
        return row
    })
}
