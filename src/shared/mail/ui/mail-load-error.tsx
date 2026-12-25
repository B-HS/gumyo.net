'use client'

import { CircleAlert, RotateCw } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Alert, AlertDescription, AlertTitle } from '@sharpening/core/components/alert'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import { BusyButton } from '@shared/ui/busy-button'

type MailLoadErrorProps = {
    title?: string
    description?: string
    onRetry: () => void
    isRetrying?: boolean
    onCancel?: () => void
    className?: string
}

/** Failed request in a pane, with the buttons below the text. The default text is about the message list. */
export const MailLoadError: FC<MailLoadErrorProps> = ({ title, description, onRetry, isRetrying = false, onCancel, className }) => {
    const t = useTranslations()

    return (
        <div data-slot='mail-load-error' className={cn('p-3', className)}>
            <Alert variant='destructive'>
                <AlertTitle>
                    <CircleAlert aria-hidden='true' className='text-destructive' />
                    {title ?? t('mail.loadError')}
                </AlertTitle>
                <AlertDescription>{description ?? t('mail.loadErrorDesc')}</AlertDescription>
                <div className='mt-1.5 flex items-center gap-2'>
                    <BusyButton
                        type='button'
                        variant='outline'
                        isBusy={isRetrying}
                        busyLabel={t('common.loading')}
                        icon={<RotateCw aria-hidden='true' />}
                        onClick={onRetry}>
                        {t('mail.retry')}
                    </BusyButton>
                    {onCancel ? (
                        <Button type='button' variant='ghost' size='sm' onClick={onCancel}>
                            {t('common.cancel')}
                        </Button>
                    ) : null}
                </div>
            </Alert>
        </div>
    )
}
