'use client'

import { type FC, useId } from 'react'
import Image from 'next/image'
import { FolderIcon } from '@phosphor-icons/react'
import { Label } from '@sharpening/core/components/label'
import { Switch } from '@sharpening/core/components/switch'
import type { DriveItem } from '@entities/drive/type'
import { getItemName } from '@entities/drive/util'
import { LOCALE_HTML_LANG } from '@shared/constant/locale'
import { useT } from '@shared/provider/i18n-provider'
import { getFileIcon } from '@shared/util/file-icon-map'
import { formatFileSize } from '@shared/util/format-file-size'
import { cn } from '@shared/util/utils'
import { DetailRow } from '@/features/storage/detail-row'

const DATE_OPTIONS = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
} as const satisfies Intl.DateTimeFormatOptions

type FileDetailBodyProps = {
    detailItem: DriveItem
    fullImageUrl: string | null
    onTogglePublic: () => void
}

const FileDetailBody: FC<FileDetailBodyProps> = ({ detailItem, fullImageUrl, onTogglePublic }) => {
    const publicSwitchId = useId()
    const { t, locale } = useT()

    const isFolder = detailItem.kind === 'folder'
    const name = getItemName(detailItem)
    const { icon: FileTypeIcon } = getFileIcon(name)
    const ext = name.split('.').pop()?.toUpperCase() ?? ''
    const asset = detailItem.kind === 'asset' ? detailItem.data : null
    const previewSrc = fullImageUrl ?? asset?.thumbnail ?? null

    const fileTypeLabel = ext ? t.detailFileType(ext) : t.detailType
    const typeLabel = isFolder ? t.detailFolder : fileTypeLabel
    const dateLocale = LOCALE_HTML_LANG[locale]
    const createdDate = new Date(detailItem.data.createdAt).toLocaleDateString(dateLocale, DATE_OPTIONS)
    const updatedDate = new Date(detailItem.data.updatedAt).toLocaleDateString(dateLocale, DATE_OPTIONS)

    const LargeIcon = isFolder ? FolderIcon : FileTypeIcon

    return (
        <div className='flex flex-col'>
            <div className='border-b border-border'>
                {previewSrc ? (
                    <div className='relative aspect-video w-full bg-muted'>
                        <Image src={previewSrc} alt={name} fill sizes='320px' unoptimized={Boolean(fullImageUrl)} className='object-contain' />
                    </div>
                ) : (
                    <div className='flex h-32 items-center justify-center bg-muted/40'>
                        <LargeIcon aria-hidden='true' className='size-16 text-muted-foreground' weight='duotone' />
                    </div>
                )}
                <p className='px-3 py-2.5 text-center text-xs font-medium wrap-anywhere'>{name}</p>
            </div>
            <dl className='flex flex-col'>
                <DetailRow label={t.detailType} value={typeLabel} />
                {asset && (
                    <DetailRow
                        label={t.detailSize}
                        value={formatFileSize(asset.sizeBytes)}
                        valueClassName={cn('font-mono tabular-nums', asset.sizeBytes === 0 && 'text-muted-foreground')}
                    />
                )}
                {asset?.mimeType && <DetailRow label='MIME' value={asset.mimeType} />}
                {asset && (
                    <div className='grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-3 border-b border-border px-3 py-1.5'>
                        <dt>
                            <Label htmlFor={publicSwitchId} className='text-2xs text-muted-foreground'>
                                {t.togglePublic}
                            </Label>
                        </dt>
                        <dd className='flex items-center gap-2'>
                            <span className='text-2xs text-muted-foreground'>{asset.isPublic ? t.publicFile : t.privateFile}</span>
                            <Switch id={publicSwitchId} checked={asset.isPublic} onCheckedChange={onTogglePublic} />
                        </dd>
                    </div>
                )}
                <DetailRow label={t.detailCreated} value={createdDate} valueClassName='tabular-nums' />
                <DetailRow label={t.detailModified} value={updatedDate} valueClassName='tabular-nums' />
                <DetailRow label='ID' value={String(detailItem.data.id)} valueClassName='font-mono' />
            </dl>
        </div>
    )
}

export { FileDetailBody }
