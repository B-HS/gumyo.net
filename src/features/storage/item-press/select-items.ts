import type { DriveItem } from '@entities/drive/drive.type'
import { getItemId } from '@entities/drive/drive.util'
import type { SelectMode } from '@features/storage/store/storage-store'

type SelectItemsOptions = { items: readonly DriveItem[]; selectedItems: readonly DriveItem[]; item: DriveItem; mode: SelectMode }

/**
 * Returns the selection after one item is pressed. A range starts at the last item of `selectedItems`,
 * and that item stays last, so the next range starts at the same place.
 * @param items - every item on the screen in the order that the visitor sees
 */
export const selectItems = ({ items, selectedItems, item, mode }: SelectItemsOptions): readonly DriveItem[] => {
    const isSame = (left: DriveItem) => (right: DriveItem) => left.kind === right.kind && getItemId(left) === getItemId(right)

    if (mode === 'single') return [item]
    if (mode === 'toggle')
        return selectedItems.some(isSame(item)) ? selectedItems.filter((selected) => !isSame(item)(selected)) : [...selectedItems, item]

    const anchor = selectedItems.at(-1)
    const anchorIndex = anchor === undefined ? -1 : items.findIndex(isSame(anchor))
    const itemIndex = items.findIndex(isSame(item))
    if (anchor === undefined || anchorIndex === -1 || itemIndex === -1) return [item]

    const range = items.slice(Math.min(anchorIndex, itemIndex), Math.max(anchorIndex, itemIndex) + 1)
    return [...range.filter((selected) => !isSame(anchor)(selected)), anchor]
}
