import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { Link } from '@shared/i18n/navigation'
import { DEFAULT_BOARDS } from '@shared/trip/constants/community'
import { BOARDS_PATH } from '@shared/trip/constants/route'
import { BarLink } from '@shared/ui/bar-link'
import { BarStrip } from '@shared/ui/bar-strip'

export type BoardLinksProps = { className?: string }

export const BoardLinks: FC<BoardLinksProps> = ({ className }) => {
    const t = useTranslations('community')

    return (
        <nav
            aria-label={t('boardCells.aria')}
            className={cn('flex h-9 min-w-0 shrink-0 items-stretch border-b border-border bg-muted/35', className)}>
            <BarStrip className='flex-1'>
                {DEFAULT_BOARDS.map(({ key }) => (
                    <BarLink key={key} isActive={false} variant='tab' className='border-e border-border'>
                        <Link href={`${BOARDS_PATH}/${key}`}>{t(`boards.${key}.name`)}</Link>
                    </BarLink>
                ))}
            </BarStrip>
        </nav>
    )
}
