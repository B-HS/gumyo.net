'use client'

import { CircleCheck, CircleX } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Spinner } from '@sharpening/core/components/spinner'
import { findDriveRoot } from '@features/storage/item-press/focus-item'
import type { UploadItem } from '@features/storage/store/storage-store'
import { CloseBarButton } from '@shared/ui/close-bar-button'
import { LabeledProgress } from '@shared/ui/labeled-progress'
import { useFocusHandoff } from '@shared/ui/use-focus-handoff'

export type UploadRowProps = { upload: UploadItem; onRemove: (id: string) => void }

const STATUS_ICON = {
    pending: <span aria-hidden='true' className='size-3.5 shrink-0' />,
    uploading: <Spinner aria-hidden='true' className='size-3.5 shrink-0' />,
    done: <CircleCheck aria-hidden='true' className='size-3.5 shrink-0 text-success' />,
    error: <CircleX aria-hidden='true' className='size-3.5 shrink-0 text-destructive' />,
} as const satisfies Record<UploadItem['status'], unknown>

export const UploadRow: FC<UploadRowProps> = ({ upload: { id, fileName, progress, status }, onRemove }) => {
    const t = useTranslations()
    const handoffRef = useFocusHandoff((leaving) => {
        const neighbor = leaving.nextElementSibling ?? leaving.previousElementSibling
        return () => neighbor?.querySelector('button') ?? findDriveRoot()
    })
    const isFinished = status === 'done' || status === 'error'

    return (
        <li ref={handoffRef} className='flex h-9 items-stretch border-t border-border first:border-t-0'>
            <div className='flex min-w-0 flex-1 items-center gap-2.5 px-3.5'>
                {STATUS_ICON[status]}
                <span title={fileName} className='min-w-0 flex-1 truncate text-xs leading-normal'>
                    {fileName}
                </span>
                {status === 'uploading' && <LabeledProgress layout='inline' label={fileName} value={progress} />}
                {status === 'pending' && <span className='shrink-0 text-2xs leading-4 text-muted-foreground'>{t('uploadPending')}</span>}
                {status === 'error' && <span className='shrink-0 text-2xs leading-4 text-destructive'>{t('uploadFailedStatus')}</span>}
            </div>
            {isFinished && <CloseBarButton label={t('removeUploadItem', { name: fileName })} onClick={() => onRemove(id)} />}
        </li>
    )
}
