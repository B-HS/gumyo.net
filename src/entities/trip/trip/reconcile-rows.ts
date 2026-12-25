type SavedRowsPlan<Item> = {
    existing: ReadonlyArray<{ id: string }>
    items: readonly Item[]
    remove: (ids: string[]) => Promise<unknown>
    update: (id: string, item: Item, sortOrder: number) => Promise<unknown>
    insert: (id: string, item: Item, sortOrder: number) => Promise<unknown>
}

/**
 * Makes the stored rows match the submitted list: rows that are missing from it go, known ones change and the rest are added under a new id.
 * Returns the id of every submitted row in its order, so that the next save finds the rows of this one.
 */
export const reconcileRows = async <Item extends { id?: string }>({ existing, items, remove, update, insert }: SavedRowsPlan<Item>) => {
    const existingIds = new Set(existing.map((row) => row.id))
    const submittedIds = new Set(items.map((item) => item.id))
    const removedIds = [...existingIds].filter((id) => !submittedIds.has(id))
    if (removedIds.length > 0) await remove(removedIds)

    const savedIds: string[] = []
    for (const [index, item] of items.entries()) {
        const isKnown = item.id !== undefined && existingIds.has(item.id)
        const id = item.id !== undefined && isKnown ? item.id : crypto.randomUUID()
        await (isKnown ? update(id, item, index) : insert(id, item, index))
        savedIds.push(id)
    }
    return savedIds
}
