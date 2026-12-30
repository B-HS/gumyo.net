'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { LoadError, type LoadErrorProps } from '@shared/ui/load-error'

type MailLoadErrorProps = Pick<LoadErrorProps, 'onRetry' | 'isRetrying' | 'nextFocusRef' | 'className'> &
    Partial<Pick<LoadErrorProps, 'title' | 'description'>> & {
        onCancel?: () => void
    }

/** `LoadError` with the words of the mail site. The default text is about the message list. */
export const MailLoadError: FC<MailLoadErrorProps> = ({ title, description, onCancel, ...loadErrorProps }) => {
    const t = useTranslations()

    return (
        <LoadError
            {...loadErrorProps}
            title={title ?? t('mail.loadError')}
            description={description ?? t('mail.loadErrorDesc')}
            retryLabel={t('mail.retry')}
            secondaryAction={
                onCancel ? (
                    <Button type='button' variant='ghost' size='sm' onClick={onCancel}>
                        {t('ui.cancel')}
                    </Button>
                ) : null
            }
        />
    )
}
