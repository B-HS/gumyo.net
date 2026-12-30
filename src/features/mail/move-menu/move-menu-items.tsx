'use client'

import { Folder } from 'lucide-react'
import type { FC, PropsWithChildren } from 'react'
import { DropdownMenuItem } from '@sharpening/core/components/dropdown-menu'
import type { MailboxFolder } from '@entities/mailbox/mailbox.schema'

export type MoveMenuItemsProps = {
    targets: MailboxFolder[]
    onMove: (folder: MailboxFolder) => void
    /** Item of the menu around it. Give `ContextMenuItem` inside a context menu. */
    Item?: FC<PropsWithChildren<{ onSelect: () => void }>>
}

/** One menu item for each folder a message can move to. */
export const MoveMenuItems: FC<MoveMenuItemsProps> = ({ targets, onMove, Item = DropdownMenuItem }) =>
    targets.map((folder) => (
        <Item key={folder.id} onSelect={() => onMove(folder)}>
            <Folder aria-hidden='true' />
            <span className='min-w-0 truncate leading-normal'>{folder.name}</span>
        </Item>
    ))
