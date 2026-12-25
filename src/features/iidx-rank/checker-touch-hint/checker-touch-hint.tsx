'use client'

import type { FC } from 'react'
import { X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Alert, AlertDescription } from '@sharpening/core/components/alert'
import { Button } from '@sharpening/core/components/button'

type CheckerTouchHintProps = { onDismiss: () => void }

export const CheckerTouchHint: FC<CheckerTouchHintProps> = ({ onDismiss }) => {
    const t = useTranslations('checker')

    return (
        <Alert
            role='note'
            variant='info'
            className='min-h-11 min-w-0 flex-row items-center justify-between gap-2 rounded-none border-0 border-b bg-card py-0'>
            <AlertDescription className='min-w-0 py-1 text-xs'>{t('touchHint')}</AlertDescription>
            <Button variant='ghost' size='icon-sm' aria-label={t('touchHintDismiss')} className='shrink-0' onClick={onDismiss}>
                <X aria-hidden='true' />
            </Button>
        </Alert>
    )
}
