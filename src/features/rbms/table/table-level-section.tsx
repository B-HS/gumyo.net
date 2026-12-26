'use client'

import { ChevronDown } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type PropsWithChildren, useId } from 'react'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@sharpening/core/components/collapsible'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { type LampCount, LampStackBar } from '@features/rbms/lamp/lamp-stack-bar'
import { formatCount } from '@shared/ui/format-count'

export type TableLevelSectionProps = PropsWithChildren<{
    anchorId: string
    label: string
    total: number
    shown: number
    /** `null` without the records of a player. */
    progress: { lamps: readonly LampCount[]; played: number } | null
    isRecordPending: boolean
    isOpen: boolean
    onOpenChange: (isOpen: boolean) => void
}>

/** One level of a difficulty table. Its bar stays at the top while its cards scroll, and pressing it folds them. */
export const TableLevelSection: FC<TableLevelSectionProps> = ({
    anchorId,
    label,
    total,
    shown,
    progress,
    isRecordPending,
    isOpen,
    onOpenChange,
    children,
}) => {
    const t = useTranslations('pages.table.levelSection')
    const headingId = useId()

    const isNarrowed = shown !== total
    const countText = isNarrowed ? t('countShown', { shown, total }) : t('count', { total })
    const progressText = progress ? `${formatCount(progress.played)} / ${formatCount(total)}` : countText
    const progressName = progress ? t('playedOfTotal', { played: progress.played, total }) : countText

    return (
        <Collapsible open={isOpen} onOpenChange={onOpenChange} asChild>
            <section id={anchorId} tabIndex={-1} aria-labelledby={headingId} className='min-w-0 -scroll-mt-(--rbms-level-header-height) outline-none'>
                <h2 id={headingId} className='rbms-level-header h-(--rbms-level-header-height) border-b border-border bg-muted'>
                    <CollapsibleTrigger
                        aria-label={[label, progressName, isNarrowed && t('matching', { shown })].filter(Boolean).join(' · ')}
                        className='group flex size-full min-w-0 items-center gap-3 px-3.5 text-start outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
                        <span aria-hidden='true' className='shrink-0 transition-transform group-data-[state=closed]:-rotate-90'>
                            <ChevronDown className='size-3.5' />
                        </span>
                        <span className='max-w-40 min-w-12 shrink-0 truncate text-xs leading-normal font-semibold tabular-nums'>{label}</span>
                        <span className='flex min-w-0 flex-1 items-center'>
                            {progress ? <LampStackBar lamps={progress.lamps} className='w-full max-w-64' /> : null}
                            {!progress && isRecordPending ? <Skeleton className='h-3 w-full max-w-64' /> : null}
                        </span>
                        <span className='shrink-0 text-2xs text-muted-foreground tabular-nums'>
                            {progressText}
                            {progress && isNarrowed ? <span className='ms-2 text-foreground'>{t('condition', { shown })}</span> : null}
                        </span>
                    </CollapsibleTrigger>
                </h2>
                <CollapsibleContent className='border-b border-border'>{children}</CollapsibleContent>
            </section>
        </Collapsible>
    )
}
