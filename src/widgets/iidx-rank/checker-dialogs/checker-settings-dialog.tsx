'use client'

import { type ComponentProps, type FC, useRef } from 'react'
import { useTranslations } from 'next-intl'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import { VirtualScroll } from '@sharpening/core/components/virtual-scroll'
import { DisplaySettings } from '@features/iidx-rank/display-settings/display-settings'
import { LoadError } from '@shared/ui/load-error'

export type CheckerSettingsDialogProps = ComponentProps<typeof DisplaySettings> & {
    isOpen: boolean
    isLoadFailed: boolean
    onOpenChange: (isOpen: boolean) => void
    onRetry: () => void | Promise<unknown>
}

/** Display settings of the table. Set `isLoadFailed` only when there are no stored settings to show. */
export const CheckerSettingsDialog: FC<CheckerSettingsDialogProps> = ({ isOpen, isLoadFailed, onOpenChange, onRetry, ...settingsProps }) => {
    const settingsRef = useRef<HTMLDivElement>(null)
    const t = useTranslations()

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent data-slot='checker-settings-dialog'>
                <DialogHeader>
                    <DialogTitle>{t('display.title')}</DialogTitle>
                    <DialogDescription>{t('display.description')}</DialogDescription>
                </DialogHeader>
                <VirtualScroll className='flex min-h-0 flex-col' viewportClassName='relative min-h-0'>
                    <div ref={settingsRef} tabIndex={-1} className='outline-none'>
                        {isLoadFailed ? (
                            <LoadError
                                title={t('display.loadError')}
                                description={t('common.retryLater')}
                                retryLabel={t('common.retry')}
                                busyLabel={t('ui.loading')}
                                nextFocusRef={settingsRef}
                                onRetry={onRetry}
                            />
                        ) : (
                            <div className='p-4'>
                                <DisplaySettings {...settingsProps} />
                            </div>
                        )}
                    </div>
                </VirtualScroll>
            </DialogContent>
        </Dialog>
    )
}
