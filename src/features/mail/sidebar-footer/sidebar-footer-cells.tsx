'use client'

import { Check, GripVertical, Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Kbd } from '@sharpening/core/components/kbd'
import { cn } from '@sharpening/core/lib/cn'
import { Link } from '@shared/mail/i18n/navigation'
import { BarIconButton } from '@shared/ui/bar-icon-button'

const SIDEBAR_SHORTCUT_LABEL = '⌘B'

type SidebarFooterCellsProps = {
    isCollapsed: boolean
    isReordering: boolean
    onReorderingChange: (isReordering: boolean) => void
    canReorder: boolean
}

export const SidebarFooterCells: FC<SidebarFooterCellsProps> = ({ isCollapsed, isReordering, onReorderingChange, canReorder }) => {
    const t = useTranslations('mail')
    const ReorderIcon = isReordering ? Check : GripVertical

    return (
        <div className='flex h-full w-full items-stretch'>
            <span className={cn('flex min-w-0 flex-1 items-center', isCollapsed ? 'justify-center' : 'ps-3')}>
                <Kbd title={t('toggleSidebar')} className='max-lg:hidden pointer-coarse:hidden'>
                    {SIDEBAR_SHORTCUT_LABEL}
                </Kbd>
            </span>
            {!isCollapsed && (
                <>
                    <BarIconButton
                        label={t('addAccount')}
                        href='/mail/settings'
                        linkComponent={Link}
                        tooltipSide='top'
                        className='border-sidebar-border'>
                        <Plus aria-hidden='true' />
                    </BarIconButton>
                    <BarIconButton
                        label={t('reorder.toggle')}
                        isActive={isReordering}
                        disabled={!canReorder}
                        tooltipSide='top'
                        onClick={() => onReorderingChange(!isReordering)}
                        className='border-sidebar-border'>
                        <ReorderIcon aria-hidden='true' />
                    </BarIconButton>
                </>
            )}
        </div>
    )
}
