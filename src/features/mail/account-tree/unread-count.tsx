'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'

type UnreadCountProps = {
    count: number
    className?: string
}

export const UnreadCount: FC<UnreadCountProps> = ({ count, className }) => {
    const t = useTranslations('mail')

    if (count <= 0) return null

    return (
        <>
            <span aria-hidden='true' className={cn('shrink-0 font-mono text-2xs leading-none tabular-nums text-muted-foreground', className)}>
                {count}
            </span>
            <span className='sr-only'> {t('unreadCountShort', { count })}</span>
        </>
    )
}
