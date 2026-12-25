import { Folder, type LucideProps } from 'lucide-react'
import { createElement, type FC } from 'react'
import type { DriveItem } from '@entities/drive/drive.type'
import { getFileIcon } from '@shared/storage/lib/file-icon'

export type ItemIconProps = Omit<LucideProps, 'ref'> & { item: DriveItem }

/** The icon of a folder, or the one that fits the name and the kind of a file. */
export const ItemIcon: FC<ItemIconProps> = ({ item, ...props }) =>
    createElement(item.kind === 'folder' ? Folder : getFileIcon(item.data.originalName, item.data.kind), { 'aria-hidden': true, ...props })
