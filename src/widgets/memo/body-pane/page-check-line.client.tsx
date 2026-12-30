'use client'

import { BadgeAlert, BadgeCheck, UserRound } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { isCheckOver } from '@entities/memo/page/page-check'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useOwnerName } from '@features/memo/people/use-owner-name'
import { fromDateOnly } from '@shared/lib/date-only'

type PageCheckLineProps = { page: MemoPage; today: string; onOpen?: () => void }

/** Who takes care of a memo, and whether somebody has checked it. */
export const PageCheckLine: FC<PageCheckLineProps> = ({ page, today, onOpen }) => {
    const locale = useLocale()
    const t = useTranslations('memo')
    const getOwnerName = useOwnerName(page)

    const { ownerId, verification } = page
    if (ownerId === null && verification === null) return null

    const isOver = isCheckOver(page, today)
    const until = verification?.until == null ? undefined : fromDateOnly(verification.until.slice(0, 10))
    const day = until === undefined ? null : new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(until)
    const checkerName = verification?.by == null ? null : getOwnerName(verification.by)
    const ownerName = ownerId === null ? null : getOwnerName(ownerId)
    const CheckIcon = isOver ? BadgeAlert : BadgeCheck

    const describeCheck = () => {
        if (isOver && day !== null) return t('check.isOver', { day })
        const checked = checkerName === null ? t('check.isChecked') : t('check.isCheckedBy', { name: checkerName })
        return day === null ? checked : `${checked} · ${t('check.isCheckedUntil', { day })}`
    }

    const content = (
        <>
            {verification === null ? null : (
                <span className={cn('flex items-center gap-1.5', isOver && 'text-destructive')}>
                    <CheckIcon aria-hidden='true' className='size-3.5 shrink-0' />
                    {describeCheck()}
                </span>
            )}
            {ownerName === null ? null : (
                <span className='flex items-center gap-1.5'>
                    <UserRound aria-hidden='true' className='size-3.5 shrink-0' />
                    {t('check.isOwner', { name: ownerName })}
                </span>
            )}
        </>
    )
    const className = 'flex flex-wrap items-center gap-x-3 gap-y-1 self-start text-start text-2xs leading-normal text-muted-foreground'

    if (onOpen === undefined) return <p className={className}>{content}</p>
    return (
        <button
            type='button'
            onClick={onOpen}
            className={cn(className, 'outline-none hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring')}>
            {content}
        </button>
    )
}
