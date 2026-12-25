'use client'

import { ChevronLeft } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC, PropsWithChildren, ReactNode } from 'react'
import { Button } from '@sharpening/core/components/button'

export type DetailBarProps = PropsWithChildren<{
    isSinglePane?: boolean
    onBack?: () => void
    actions?: ReactNode
}>

/** Bar above a message. The back button shows only where the message covers the list. */
export const DetailBar: FC<DetailBarProps> = ({ isSinglePane = false, onBack, actions, children }) => {
    const t = useTranslations('mail')

    return (
        <div className='@container flex h-sub-bar shrink-0 items-stretch border-b border-border bg-background'>
            {isSinglePane && onBack && (
                <Button variant='ghost' size='bar-icon' aria-label={t('back')} className='border-e border-border' onClick={onBack}>
                    <ChevronLeft aria-hidden='true' />
                </Button>
            )}
            <div className='flex min-w-0 flex-1 items-center gap-2 ps-3'>{children}</div>
            {actions && <div className='flex shrink-0 items-stretch'>{actions}</div>}
        </div>
    )
}
