'use client'

import type { ComponentProps, FC } from 'react'
import { useTranslations } from 'next-intl'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import { VirtualScroll } from '@sharpening/core/components/virtual-scroll'
import { CheckerFilters } from '@features/iidx-rank/checker-filters/checker-filters'

export type CheckerFilterDialogProps = ComponentProps<typeof CheckerFilters> & { isOpen: boolean; onOpenChange: (isOpen: boolean) => void }

export const CheckerFilterDialog: FC<CheckerFilterDialogProps> = ({ isOpen, onOpenChange, ...filterProps }) => {
    const t = useTranslations('checker')

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent data-slot='checker-filter-dialog'>
                <DialogHeader>
                    <DialogTitle>{t('filtersTitle')}</DialogTitle>
                    <DialogDescription>{t('filtersDescription')}</DialogDescription>
                </DialogHeader>
                <VirtualScroll className='flex min-h-0 flex-col' viewportClassName='relative min-h-0'>
                    <div className='p-4'>
                        <CheckerFilters {...filterProps} />
                    </div>
                </VirtualScroll>
            </DialogContent>
        </Dialog>
    )
}
