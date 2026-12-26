'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useRemoveAiTrainingChart } from '@entities/rbms/ai-training/ai-training.query'
import { aiTrainingRemovalQueryOptions } from '@entities/rbms/ai-training/ai-training.query-options'
import type { AiTrainingChart, AiTrainingRemoval } from '@entities/rbms/ai-training/ai-training.schema'
import { ConfirmDialog, type ConfirmDialogProps } from '@shared/ui/confirm-dialog'

export type AiTrainingRemovalDialogProps = Pick<ConfirmDialogProps, 'onCloseAutoFocus'> & {
    chart: Pick<AiTrainingChart, 'id' | 'title'>
    isOpen: boolean
    onOpenChange: (isOpen: boolean) => void
    onRemoved?: () => void
}

/** Counts what deleting a training chart takes away and what it leaves, anew each time it opens. The chart can be deleted only once the new counts are there. */
export const AiTrainingRemovalDialog: FC<AiTrainingRemovalDialogProps> = ({
    chart: { id, title },
    isOpen,
    onOpenChange,
    onRemoved,
    onCloseAutoFocus,
}) => {
    const t = useTranslations('pages.ai.training.removal')
    const tShared = useTranslations('pages.shared')
    const removal = useQuery({ ...aiTrainingRemovalQueryOptions(id), enabled: isOpen })
    const isCounting = removal.fetchStatus !== 'idle' || removal.isPending
    const counts = isCounting || removal.isError ? undefined : removal.data
    const { mutateAsync: remove } = useRemoveAiTrainingChart()

    const renderCounts = ({ removes, keeps }: AiTrainingRemoval) => (
        <>
            <span className='block'>{t('removes', { charts: removes.training_chart, folderItems: removes.folder_items })}</span>
            <span className='block'>
                {t('keeps', { scores: keeps.scores, traces: keeps.traces, replays: keeps.replays, patterns: keeps.chart_pattern })}
            </span>
            <span className='block'>{t('keepsFiles')}</span>
        </>
    )

    const renderMissingCounts = () =>
        isCounting ? <span className='block'>{t('loading')}</span> : <span className='block text-destructive'>{t('loadError')}</span>

    const handleConfirm = async () => {
        await remove(id)
        onRemoved?.()
    }

    return (
        <ConfirmDialog
            open={isOpen}
            onOpenChange={onOpenChange}
            title={t('title', { title })}
            description={counts === undefined ? renderMissingCounts() : renderCounts(counts)}
            cancelLabel={tShared('cancel')}
            confirmLabel={t('confirm')}
            isConfirmDisabled={counts === undefined}
            onConfirm={handleConfirm}
            onCloseAutoFocus={onCloseAutoFocus}
        />
    )
}
