import { DRIVE_ROOT_FOLDER_ID } from '@entities/drive/drive.constant'
import type { DrivePlace } from '@features/storage/store/storage-store'

/**
 * Moves the focus to a file or a folder. The same item can be in the tree and in the content at once, so `place` tells which one.
 * @returns `false` when the item is not on the screen
 */
export const focusDriveItem = (itemId: string, place: DrivePlace = 'content') =>
    [...document.querySelectorAll<HTMLElement>(`[data-drive-place="${place}"][data-drive-item-id="${CSS.escape(itemId)}"]`)].some((element) => {
        element.focus()
        return document.activeElement === element
    })

/** Finds the root element of the content, which takes the focus when nothing nearer is left. */
export const findDriveRoot = () => document.querySelector<HTMLElement>(`[data-drive-place="content"][data-drive-item-id="${DRIVE_ROOT_FOLDER_ID}"]`)
