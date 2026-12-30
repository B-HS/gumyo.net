'use client'

import { BadgeAlert, BadgeCheck, UserRound } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { isCheckOver } from '@entities/memo/page/page-check'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useMe } from '@features/memo/database/use-me'
import { useOwnerName } from '@features/memo/people/use-owner-name'
import { fromDateOnly } from '@shared/lib/date-only'

type PageCheckLineProps = { page: MemoPage; today: string; onOpen?: () => void }

/** Who takes care of a memo, and whether somebody has checked it. */
export const PageCheckLine: FC<PageCheckLineProps> = ({ page, today, onOpen }) => {
    const locale = useLocale()
    const t = useTranslations('memo')
    const me = useMe()
    const getOwnerName = useOwnerName(page)

    const { ownerId, verification } = page
    if (ownerId === null && verification === null) return null

    const isOver = isCheckOver(page, today)
    const until = verification?.until == null ? undefined : fromDateOnly(verification.until.slice(0, 10))
    const day = until === undefined ? null : new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(until)
    const checkerId = verification?.by ?? null
    const CheckIcon = isOver ? BadgeAlert : BadgeCheck

    const nameCheck = () => {
        if (checkerId === null) return t('check.isChecked')
        return checkerId === me ? t('check.isCheckedByMe') : t('check.isCheckedBy', { name: getOwnerName(checkerId) })
    }

    const describeCheck = () => {
        if (isOver && day !== null) return t('check.isOver', { day })
        const checked = nameCheck()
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
            {ownerId === null ? null : (
                <span className='flex items-center gap-1.5'>
                    <UserRound aria-hidden='true' className='size-3.5 shrink-0' />
                    {ownerId === me ? t('check.isMine') : t('check.isOwner', { name: getOwnerName(ownerId) })}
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
