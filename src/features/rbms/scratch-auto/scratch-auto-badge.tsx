import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { cn } from '@sharpening/core/lib/cn'
import { SCRATCH_AUTO_BADGE_LABEL } from '@shared/rbms/constants/scratch-auto'

export type ScratchAutoBadgeProps = { className?: string }

export const ScratchAutoBadge: FC<ScratchAutoBadgeProps> = ({ className }) => {
    const t = useTranslations('pages.scratchAuto')
    const title = t('badgeTitle')

    return (
        <Badge variant='outline' title={title} className={cn('h-4 shrink-0 px-1 text-muted-foreground', className)}>
            {SCRATCH_AUTO_BADGE_LABEL}
            <span className='sr-only'> ({title})</span>
        </Badge>
    )
}
