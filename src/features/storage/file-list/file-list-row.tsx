'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Checkbox } from '@sharpening/core/components/checkbox'
import { cn } from '@sharpening/core/lib/cn'
import { getItemName } from '@entities/drive/drive.util'
import { getFileStatus } from '@features/storage/file-status/get-file-status'
import { ItemIcon } from '@features/storage/file-thumbnail/item-icon'
import type { ItemViewItemProps } from '@features/storage/item-view/item-view.type'
import { useItemView } from '@features/storage/item-view/use-item-view'
import { formatLocalDate, formatLocalDateTime } from '@shared/lib/date'

const FOLDER_SIZE_TEXT = '-'

export type FileListRowProps = ItemViewItemProps

export const FileListRow: FC<FileListRowProps> = ({ renderMenu, ...itemProps }) => {
    const { item, onSelect, onCloseDetail } = itemProps
    const { updatedAt } = item.data
    const t = useTranslations()
    const { isSelected, isDragging, isDropTarget, setDragRef, setDropRef, buttonProps } = useItemView({ ...itemProps, pressMode: 'toggle' })
    const name = getItemName(item)
    const status = getFileStatus(item, t)

    const handleCheckedChange = () => {
        onSelect(item, 'toggle')
        if (isSelected) onCloseDetail(item)
    }

    return renderMenu(
        item,
        <li
            ref={setDropRef}
            className={cn(
                'flex h-9 items-stretch border-b border-border transition-colors',
                isSelected ? 'bg-muted' : 'hover:bg-muted/40 data-[state=open]:bg-muted',
                isDragging && '*:opacity-50',
                isDropTarget && 'ring-1 ring-signal ring-inset',
            )}>
            <label className='flex w-10 shrink-0 items-center justify-center'>
                <Checkbox checked={isSelected} onCheckedChange={handleCheckedChange} aria-label={t('selectItem', { name })} />
            </label>
            <button
                {...buttonProps}
                ref={setDragRef}
                type='button'
                className='flex min-w-0 flex-1 items-center gap-3 pe-3 text-start text-xs focus-visible:-outline-offset-1'>
                <ItemIcon item={item} className='size-4 shrink-0 text-muted-foreground' />
                <span className={cn('min-w-0 flex-1 truncate leading-normal', status?.isUploading && 'text-muted-foreground')}>{name}</span>
                <span className={cn('w-20 shrink-0 truncate text-end text-2xs leading-normal text-muted-foreground', status?.className)}>
                    {status?.text ?? FOLDER_SIZE_TEXT}
                </span>
                <time
                    dateTime={updatedAt}
                    title={formatLocalDateTime(updatedAt)}
                    className='hidden w-28 shrink-0 text-end font-mono text-2xs text-muted-foreground tabular-nums sm:block'>
                    {formatLocalDate(updatedAt)}
                </time>
            </button>
        </li>,
    )
}
