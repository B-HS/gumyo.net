import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { DisplayedDan } from '@entities/rbms/dan/dan.schema'
import { DanBadge } from '@features/rbms/dan/dan-badge'

export type DanBadgeListProps = { dans: readonly DisplayedDan[] }

/** The dans that a player shows. Nothing is drawn for a player without one. */
export const DanBadgeList: FC<DanBadgeListProps> = ({ dans }) => {
    const t = useTranslations('pages.dan')

    if (dans.length === 0) return null

    return (
        <ul data-slot='dan-badge-list' aria-label={t('displayed')} className='flex max-w-full flex-wrap items-center gap-1'>
            {dans.map((dan) => (
                <li key={`${dan.system}:${dan.assisted}`} className='flex max-w-full'>
                    <DanBadge dan={dan} />
                </li>
            ))}
        </ul>
    )
}
