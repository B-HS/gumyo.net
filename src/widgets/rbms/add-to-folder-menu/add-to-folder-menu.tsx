'use client'

import type { FC } from 'react'

export type AddToFolderMenuProps = {
    md5: string
    sha256?: string
    title?: string
    artist?: string
    /** Level with the symbol of its table, such as `sl3`. It is only shown in the menu. */
    level?: string
    /** `bar` fills the `end` of `PageFrame`, `button` stands in the text of a dialog. */
    placement?: 'bar' | 'button'
}

/**
 * Menu that puts a chart into folders of the signed-in player. Nothing is drawn for an `md5` that is no hash.
 * It draws nothing at all yet. The line that moves the folder pages writes it and keeps these props.
 */
export const AddToFolderMenu: FC<AddToFolderMenuProps> = () => null
