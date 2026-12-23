'use client'

import type { FC } from 'react'
import { DownloadSimpleIcon, PencilSimpleIcon, TrashIcon, XIcon } from '@phosphor-icons/react'
import { toast } from 'sonner'
import type { DriveItem } from '@entities/drive/type'
import { getItemId } from '@entities/drive/util'
import { downloadAsset } from '@entities/drive/download'
import { useT } from '@shared/provider/i18n-provider'
import { useStorageStore } from '@shared/store/storage-store'
import { BarIconButton } from '@shared/ui/bar-icon-button'

type ActionBarProps = {
    items: DriveItem[]
}

const ActionBar: FC<ActionBarProps> = ({ items }) => {
    const { selectedIds, clearSelection, setDeleteTarget, setRenameTarget } = useStorageStore()
    const { t } = useT()

    if (selectedIds.size === 0) return null

    const selectedItems = items.filter((item) => selectedIds.has(getItemId(item)))
    const isSingle = selectedIds.size === 1

    const handleDownload = () => {
        selectedItems.forEach((item) => {
            if (item.kind === 'asset') {
                downloadAsset(item.data.id).catch(() => toast.error(t.errorNetwork))
            }
        })
    }

    return (
        <div className='flex shrink-0 items-stretch'>
            <span className='flex items-center border-s border-border px-3 text-2xs font-medium tabular-nums'>
                {t.selectedCount(selectedIds.size)}
            </span>
            <BarIconButton label={t.deselect} icon={<XIcon aria-hidden='true' />} onClick={clearSelection} />
            <BarIconButton label={t.download} icon={<DownloadSimpleIcon aria-hidden='true' />} onClick={handleDownload} />
            {isSingle && (
                <BarIconButton label={t.rename} icon={<PencilSimpleIcon aria-hidden='true' />} onClick={() => setRenameTarget(selectedItems[0])} />
            )}
            <BarIconButton
                label={t.delete}
                icon={<TrashIcon aria-hidden='true' />}
                onClick={() => setDeleteTarget(selectedItems)}
                className='text-destructive'
            />
        </div>
    )
}

export { ActionBar }
