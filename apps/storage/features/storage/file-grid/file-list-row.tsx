'use client'

import { type FC, useRef } from 'react'
import { FolderIcon } from '@phosphor-icons/react'
import { Checkbox } from '@sharpening/core/components/checkbox'
import type { DriveItem } from '@entities/drive/type'
import { getItemId, getItemName, isImageAsset } from '@entities/drive/util'
import { LOCALE_HTML_LANG } from '@shared/constant/locale'
import { useDoubleClick } from '@shared/hook/use-double-click'
import { useIsMobile } from '@shared/hook/use-media-query'
import { useT } from '@shared/provider/i18n-provider'
import { useStorageStore } from '@shared/store/storage-store'
import { getFileIcon } from '@shared/util/file-icon-map'
import { formatFileSize } from '@shared/util/format-file-size'
import { cn } from '@shared/util/utils'
import { FileContextMenu } from '@/features/storage/file-context-menu'
import { canOpenDeferredDetail } from '@/features/storage/file-grid/can-open-deferred-detail'

const DATE_OPTIONS = { year: 'numeric', month: '2-digit', day: '2-digit' } as const satisfies Intl.DateTimeFormatOptions

type FileListRowProps = {
    item: DriveItem
    onNavigateFolder: (folderId: string) => void
}

const FileListRow: FC<FileListRowProps> = ({ item, onNavigateFolder }) => {
    const selectionAtClickRef = useRef<Set<string> | null>(null)
    const isMobile = useIsMobile()
    const { t, locale } = useT()
    const { toggleSelect, setDetailItem, setPreview } = useStorageStore()
    const id = getItemId(item)
    const isItemSelected = useStorageStore((state) => state.selectedIds.has(id))
    const name = getItemName(item)
    const isFolder = item.kind === 'folder'
    const isImage = isImageAsset(item)
    const isPreparing = item.kind === 'asset' && (item.data.uploadStatus === 'preparing' || item.data.uploadStatus === 'uploading')
    const ItemIcon = isFolder ? FolderIcon : getFileIcon(name).icon
    const formattedDate = new Date(item.data.updatedAt).toLocaleDateString(LOCALE_HTML_LANG[locale], DATE_OPTIONS)

    const getSizeCell = () => {
        if (item.kind === 'folder') return { text: '-', className: undefined }
        if (isPreparing) return { text: t.uploadingStatus, className: undefined }
        if (item.data.uploadStatus === 'failed') return { text: t.uploadFailedStatus, className: 'text-destructive' }
        return { text: formatFileSize(item.data.sizeBytes), className: 'font-mono tabular-nums' }
    }

    const sizeCell = getSizeCell()

    const { onClick } = useDoubleClick({
        onSingleClick: () => {
            if (isMobile && isFolder) {
                onNavigateFolder(item.data.id)
                return
            }
            toggleSelect(id)
            selectionAtClickRef.current = useStorageStore.getState().selectedIds
            if (isMobile) setDetailItem(item)
        },
        onDeferredSingleClick: () => {
            if (isMobile || !canOpenDeferredDetail(selectionAtClickRef.current)) return
            setDetailItem(item)
        },
        onDoubleClick: () => {
            if (isMobile) return
            if (isFolder) {
                onNavigateFolder(item.data.id)
                return
            }
            if (isImage && item.kind === 'asset') setPreview(item.data, item.data.thumbnail)
        },
    })

    return (
        <FileContextMenu item={item}>
            <li
                data-selected={isItemSelected}
                className={cn(
                    'flex h-9 items-stretch border-b border-border transition-colors last:border-b-0',
                    isItemSelected ? 'bg-muted' : 'hover:bg-muted/40 data-[state=open]:bg-muted',
                )}>
                <label className='flex w-10 shrink-0 items-center justify-center'>
                    <Checkbox checked={isItemSelected} onCheckedChange={() => toggleSelect(id)} aria-label={t.selectItem(name)} />
                </label>
                <button
                    type='button'
                    onClick={onClick}
                    className='flex min-w-0 flex-1 items-center gap-3 pe-3 text-start text-xs focus-visible:-outline-offset-1'>
                    <ItemIcon aria-hidden='true' weight={isFolder ? 'duotone' : 'regular'} className='size-4 shrink-0 text-muted-foreground' />
                    <span className={cn('min-w-0 flex-1 truncate leading-normal', isPreparing && 'text-muted-foreground')}>{name}</span>
                    <span className={cn('w-20 shrink-0 truncate text-end text-2xs leading-normal text-muted-foreground', sizeCell.className)}>
                        {sizeCell.text}
                    </span>
                    <time
                        dateTime={item.data.updatedAt}
                        className='hidden w-28 shrink-0 text-end font-mono text-2xs text-muted-foreground tabular-nums sm:block'>
                        {formattedDate}
                    </time>
                </button>
            </li>
        </FileContextMenu>
    )
}

export { FileListRow }
