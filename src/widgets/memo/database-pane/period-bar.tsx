'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { ActionMenu } from '@shared/ui/action-menu'
import { BarButton } from '@shared/ui/bar-button'
import { BarIconButton } from '@shared/ui/bar-icon-button'

type PeriodBarProps = {
    title: string
    /** Rows that have no day to stand on. */
    undated: readonly MemoPage[]
    getRowHref: (rowId: string) => string
    onMove: (step: 1 | -1) => void
    onToday: () => void
}

const UNDATED_LIMIT = 30

/** Which time a calendar or a timeline shows, with the way to others. */
export const PeriodBar: FC<PeriodBarProps> = ({ title, undated, getRowHref, onMove, onToday }) => {
    const t = useTranslations('memo')
    const getName = usePageName()

    return (
        <div data-slot='period-bar' className='sticky start-0 flex h-9 w-full shrink-0 items-stretch border-b border-border bg-card'>
            <BarIconButton line='end' label={t('database.periodBack')} onClick={() => onMove(-1)}>
                <ChevronLeft aria-hidden='true' />
            </BarIconButton>
            <BarIconButton line='end' label={t('database.periodOn')} onClick={() => onMove(1)}>
                <ChevronRight aria-hidden='true' />
            </BarIconButton>
            <BarButton line='end' label={t('database.today')} onClick={onToday} />
            <p aria-live='polite' className='flex min-w-0 flex-1 items-center px-3.5'>
                <span className='truncate text-xs leading-normal font-semibold tabular-nums'>{title}</span>
            </p>
            {undated.length === 0 ? null : (
                <ActionMenu
                    trigger={<BarButton label={t('database.undated', { count: undated.length })} />}
                    linkComponent={MemoLink}
                    items={undated.slice(0, UNDATED_LIMIT).map((page) => ({ key: page.id, label: getName(page), href: getRowHref(page.id) }))}
                />
            )}
        </div>
    )
}
