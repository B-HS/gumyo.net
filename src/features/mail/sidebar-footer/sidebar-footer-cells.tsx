'use client'

import { Check, GripVertical, Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Kbd } from '@sharpening/core/components/kbd'
import { Toggle } from '@sharpening/core/components/toggle'
import { Tooltip, TooltipContent, TooltipTrigger } from '@sharpening/core/components/tooltip'
import { cn } from '@sharpening/core/lib/cn'
import { Link } from '@shared/mail/i18n/navigation'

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
                    <Button variant='ghost' size='bar-icon' asChild className='border-s border-sidebar-border'>
                        <Link href='/mail/settings' aria-label={t('addAccount')}>
                            <Plus aria-hidden='true' />
                        </Link>
                    </Button>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Toggle
                                variant='default'
                                size='bar'
                                pressed={isReordering}
                                onPressedChange={onReorderingChange}
                                disabled={!canReorder}
                                aria-label={t('reorder.toggle')}
                                className={cn(
                                    'w-10 border-s border-sidebar-border px-0',
                                    isReordering && 'bg-foreground text-background hover:bg-foreground/90 hover:text-background',
                                )}>
                                <ReorderIcon aria-hidden='true' />
                            </Toggle>
                        </TooltipTrigger>
                        <TooltipContent>{isReordering ? t('reorder.done') : t('reorder.toggle')}</TooltipContent>
                    </Tooltip>
                </>
            )}
        </div>
    )
}
