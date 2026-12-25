'use client'

import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import { Label } from '@sharpening/core/components/label'
import { Spinner } from '@sharpening/core/components/spinner'
import { Switch } from '@sharpening/core/components/switch'
import { Typography } from '@sharpening/core/components/typography'
import type { DriveItem } from '@entities/drive/drive.type'
import { getItemId, getItemName } from '@entities/drive/drive.util'
import { FilePreviewFrame } from '@features/storage/file-detail-panel/file-preview-frame'
import { formatLocalDateTime } from '@shared/lib/date'
import { formatFileSize } from '@shared/lib/format-file-size'
import { getFileExtension } from '@shared/storage/lib/file-icon'
import { CopyButton } from '@shared/ui/copy-button'
import { FactList, type FactListItem } from '@shared/ui/fact-list'

export type FileDetailBodyProps = {
    item: DriveItem
    originalUrl: string | null
    hasOriginalFailed: boolean
    isVisibilityPending: boolean
    onToggleVisibility: () => void
}

export const FileDetailBody: FC<FileDetailBodyProps> = ({ item, originalUrl, hasOriginalFailed, isVisibilityPending, onToggleVisibility }) => {
    const switchId = useId()
    const t = useTranslations()

    const id = getItemId(item)
    const name = getItemName(item)
    const extension = getFileExtension(name)?.toUpperCase()
    const fileType = extension ? t('detailFileType', { ext: extension }) : t('detailNoExtension')

    const createAssetFacts = (): FactListItem[] => {
        if (item.kind === 'folder') return []

        const { sizeBytes, mimeType, isPublic, publicUrl } = item.data
        const linkFact: FactListItem = {
            id: 'public-link',
            label: t('publicLink'),
            value: (
                <span className='flex flex-col items-end gap-1'>
                    <CopyButton text={publicUrl ?? ''} label={t('copyLink')} messages={{ success: t('linkCopied'), error: t('linkCopyFailed') }} />
                    <span className='text-2xs text-muted-foreground'>{t('publicLinkHint')}</span>
                </span>
            ),
            isControl: true,
            className: 'py-1.5',
        }

        return [
            { id: 'size', label: t('detailSize'), value: formatFileSize(sizeBytes) },
            ...(mimeType ? [{ id: 'mime', label: 'MIME', value: mimeType, isCode: true }] : []),
            {
                id: 'visibility',
                label: (
                    <Label htmlFor={switchId} className='leading-4 font-normal text-muted-foreground'>
                        {t('togglePublic')}
                    </Label>
                ),
                value: (
                    <span className='flex items-center justify-end gap-2'>
                        {isVisibilityPending ? <Spinner label={t('ui.loading')} className='size-3.5' /> : null}
                        <span>{t(isPublic ? 'publicFile' : 'privateFile')}</span>
                        <Switch id={switchId} checked={isPublic} disabled={isVisibilityPending} onCheckedChange={onToggleVisibility} />
                    </span>
                ),
                isControl: true,
            },
            ...(isPublic && publicUrl ? [linkFact] : []),
        ]
    }

    const createDateFact = (factId: string, label: string, value: string): FactListItem => ({
        id: factId,
        label,
        value: <time dateTime={value}>{formatLocalDateTime(value)}</time>,
        isMono: true,
    })

    return (
        <div className='flex flex-col'>
            <FilePreviewFrame
                key={id}
                item={item}
                originalUrl={originalUrl}
                hasOriginalFailed={hasOriginalFailed}
                failureMessage={t('imageLoadFailed')}
            />
            <Typography className='border-y border-border px-3.5 py-2.5 text-center leading-4 font-medium wrap-anywhere'>{name}</Typography>
            <FactList
                variant='rail'
                items={[
                    { id: 'type', label: t('detailType'), value: item.kind === 'folder' ? t('detailFolder') : fileType },
                    ...createAssetFacts(),
                    createDateFact('created', t('detailCreated'), item.data.createdAt),
                    createDateFact('updated', t('detailModified'), item.data.updatedAt),
                    { id: 'id', label: 'ID', value: id, isMono: true, isCode: true },
                ]}
            />
        </div>
    )
}
