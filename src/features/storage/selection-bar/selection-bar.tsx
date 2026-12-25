'use client'

import { Download, FolderInput, Pencil, Trash2, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { BarIconButton } from '@shared/ui/bar-icon-button'

type SelectionBarProps = {
    count: number
    onClear: () => void
    onDownload?: () => void
    onRename?: () => void
    onMove: () => void
    onDelete: () => void
}

/** Cells that act on the selected files and folders. An action without its function is left out. */
export const SelectionBar: FC<SelectionBarProps> = ({ count, onClear, onDownload, onRename, onMove, onDelete }) => {
    const t = useTranslations()

    return (
        <div className='flex shrink-0 items-stretch'>
            <span className='flex items-center border-s border-border px-3 text-2xs font-medium whitespace-nowrap tabular-nums'>
                {t('selectedCount', { count })}
            </span>
            <BarIconButton label={t('deselect')} onClick={onClear}>
                <X aria-hidden='true' />
            </BarIconButton>
            {onDownload ? (
                <BarIconButton label={t('download')} onClick={onDownload}>
                    <Download aria-hidden='true' />
                </BarIconButton>
            ) : null}
            {onRename ? (
                <BarIconButton label={t('rename')} onClick={onRename}>
                    <Pencil aria-hidden='true' />
                </BarIconButton>
            ) : null}
            <BarIconButton label={t('move')} onClick={onMove}>
                <FolderInput aria-hidden='true' />
            </BarIconButton>
            <BarIconButton label={t('delete')} onClick={onDelete} className='hover:text-destructive'>
                <Trash2 aria-hidden='true' />
            </BarIconButton>
        </div>
    )
}
