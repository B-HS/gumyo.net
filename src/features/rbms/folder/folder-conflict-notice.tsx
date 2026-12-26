'use client'

import { TriangleAlert } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useEffect, useId, useRef } from 'react'
import { Button } from '@sharpening/core/components/button'
import { formatFolderTime } from '@features/rbms/folder/format-folder-time'
import { ActionAlert } from '@shared/ui/action-alert'

export type FolderConflictSummary = {
    serverName: string
    serverItemCount: number
    serverUpdatedAt: number
    onlyMine: number
    onlyServer: number
    isOrderDifferent: boolean
    isNameDifferent: boolean
    isDescriptionDifferent: boolean
}

export type FolderConflictNoticeProps = {
    summary: FolderConflictSummary
    isSaving: boolean
    onUseServer: () => void
    onOverwrite: () => void
}

/**
 * Shown when the folder was changed elsewhere after it had been read. Nothing is lost until one of the buttons is pressed.
 * It takes the focus when it appears, because on mobile it stands at the top of a list that may be scrolled far down.
 */
export const FolderConflictNotice: FC<FolderConflictNoticeProps> = ({ summary, isSaving, onUseServer, onOverwrite }) => {
    const noticeRef = useRef<HTMLDivElement>(null)

    const titleId = useId()
    const t = useTranslations('pages.folder.conflict')

    const differences = [
        summary.onlyServer > 0 && t('onlyServer', { count: summary.onlyServer }),
        summary.onlyMine > 0 && t('onlyMine', { count: summary.onlyMine }),
        summary.isOrderDifferent && t('order'),
        summary.isNameDifferent && t('name', { name: summary.serverName }),
        summary.isDescriptionDifferent && t('description'),
    ].filter((value) => typeof value === 'string')
    const summaryText = t('summary', { updatedAt: formatFolderTime(summary.serverUpdatedAt), count: summary.serverItemCount })
    const differenceText = differences.length > 0 ? t('differences', { list: differences.join(', ') }) : t('same')

    useEffect(() => noticeRef.current?.focus(), [])

    return (
        <div ref={noticeRef} role='group' aria-labelledby={titleId} tabIndex={-1} className='outline-none'>
            <ActionAlert
                variant='destructive'
                icon={<TriangleAlert />}
                title={t('title')}
                titleId={titleId}
                headingTag='h2'
                description={`${summaryText} ${differenceText}`}
                actions={
                    <>
                        <Button type='button' variant='outline' size='sm' disabled={isSaving} onClick={onUseServer}>
                            {t('useServer')}
                        </Button>
                        <Button type='button' variant='destructive' size='sm' disabled={isSaving} onClick={onOverwrite}>
                            {t('overwrite')}
                        </Button>
                    </>
                }
                className='@sm:flex-col @sm:items-stretch @sm:justify-start'
            />
        </div>
    )
}
