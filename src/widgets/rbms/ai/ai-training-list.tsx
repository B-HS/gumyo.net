'use client'

import { Copy, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import type { AiTrainingChart } from '@entities/rbms/ai-training/ai-training.schema'
import { formatAiRatio } from '@features/rbms/ai/format-ai-value'
import { RowLink } from '@features/rbms/row-link/row-link'
import { copyText } from '@shared/lib/copy-text'
import { useAiTrainingFocusLabel } from '@shared/rbms/hooks/use-ai-weakness-label'
import { getAiTrainingPath } from '@shared/rbms/lib/ai-path'
import { formatEpochDateTime } from '@shared/rbms/lib/format'
import { EmptyState } from '@shared/ui/empty-state'
import { formatCount } from '@shared/ui/format-count'
import { AiTrainingRemovalDialog } from '@widgets/rbms/ai/ai-training-removal-dialog'

type AiTrainingListProps = { charts: readonly AiTrainingChart[] }

const MS_PER_SECOND = 1000

/** The own training charts, the newest first. Deleting one moves the focus to the list, because its button is gone. */
export const AiTrainingList: FC<AiTrainingListProps> = ({ charts }) => {
    const listRef = useRef<HTMLDivElement>(null)
    const [removalTarget, setRemovalTarget] = useState<AiTrainingChart | null>(null)
    const [isRemovalOpen, setIsRemovalOpen] = useState(false)

    const t = useTranslations('pages.ai.training.list')
    const tCopy = useTranslations('pages.copyButton')
    const getFocusLabel = useAiTrainingFocusLabel()

    const handleRemovalClose = (event: Event) => {
        if (charts.some(({ id }) => id === removalTarget?.id)) return
        event.preventDefault()
        listRef.current?.focus()
    }

    const renderChart = (chart: AiTrainingChart) => {
        const { id, title, focus_keys, created_at, bpm, length_ms, note_count, plays, best_ex_ratio, download_url } = chart
        const seconds = Math.round(length_ms / MS_PER_SECOND)

        return (
            <li key={id} className='flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-2xs leading-4 tabular-nums'>
                <div className='flex min-w-48 flex-1 flex-col items-start gap-0.5'>
                    <RowLink href={getAiTrainingPath(id)} className='text-xs leading-5 font-medium wrap-anywhere'>
                        {title}
                    </RowLink>
                    <span className='break-keep text-muted-foreground'>
                        {focus_keys.length === 0 ? t('noFocus') : focus_keys.map(getFocusLabel).join(', ')}
                    </span>
                    <span className='text-muted-foreground'>
                        {t('made', { date: formatEpochDateTime(created_at) })} · {t('spec', { bpm, seconds, notes: formatCount(note_count) })}
                    </span>
                </div>
                <span className='flex flex-col'>
                    <span>{t('plays', { count: plays })}</span>
                    <span className='text-muted-foreground'>
                        {best_ex_ratio === null ? t('noBest') : t('best', { ratio: formatAiRatio(best_ex_ratio) })}
                    </span>
                </span>
                <span className='ms-auto flex items-center gap-1 pointer-coarse:gap-5'>
                    <Button
                        type='button'
                        variant='ghost'
                        size='icon-xs'
                        aria-label={t('copyUrl', { title })}
                        onClick={() => copyText(download_url, { success: t('copied'), error: tCopy('failed') })}>
                        <Copy aria-hidden='true' />
                    </Button>
                    <Button
                        type='button'
                        variant='ghost'
                        size='icon-xs'
                        aria-label={t('remove', { title })}
                        onClick={() => {
                            setRemovalTarget(chart)
                            setIsRemovalOpen(true)
                        }}>
                        <Trash2 aria-hidden='true' />
                    </Button>
                </span>
            </li>
        )
    }

    return (
        <div ref={listRef} tabIndex={-1} className='min-w-0 border border-border'>
            {charts.length === 0 ? (
                <EmptyState size='section' title={t('emptyTitle')} description={t('emptyDescription')} />
            ) : (
                <ul aria-label={t('label')} className='flex flex-col divide-y divide-border'>
                    {charts.map(renderChart)}
                </ul>
            )}
            {removalTarget === null ? null : (
                <AiTrainingRemovalDialog
                    chart={removalTarget}
                    isOpen={isRemovalOpen}
                    onOpenChange={setIsRemovalOpen}
                    onCloseAutoFocus={handleRemovalClose}
                />
            )}
        </div>
    )
}
