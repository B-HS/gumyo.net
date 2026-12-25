import { DRIVE_ROOT_FOLDER_ID } from '@entities/drive/drive.constant'
import { focusDriveItem } from '@features/storage/item-press/focus-item'
import type { DrivePlace } from '@features/storage/store/storage-store'

type ReturnFocusOptions = { itemId?: string; place?: DrivePlace; isItemGone?: boolean }

/**
 * Puts the focus back when a dialog closes: on the item that opened it, or on the root element of the same place when the item is gone.
 * Without `place` a button or a key opened the dialog, so the dialog returns the focus itself and this steps in only when that fails.
 */
export const returnFocus = (event: Event, { itemId, place, isItemGone = false }: ReturnFocusOptions) => {
    const focusPlace = () => (itemId !== undefined && !isItemGone && focusDriveItem(itemId, place)) || focusDriveItem(DRIVE_ROOT_FOLDER_ID, place)

    if (place === undefined && !isItemGone) {
        queueMicrotask(() => {
            if (document.activeElement === document.body) focusPlace()
        })
        return
    }

    if (focusPlace()) event.preventDefault()
}
