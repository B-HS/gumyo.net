import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import type { DisplayedDan } from '@entities/rbms/dan/dan.schema'

export type DanBadgeProps = { dan: DisplayedDan }

const ASSISTED_CLASS = 'border-dashed border-muted-foreground'

export const DanBadge: FC<DanBadgeProps> = ({ dan }) => {
    const t = useTranslations('pages.dan')

    return (
        <Badge
            variant={dan.assisted ? 'outline' : 'secondary'}
            title={dan.assisted ? t('assisted') : undefined}
            className={dan.assisted ? ASSISTED_CLASS : undefined}>
            {dan.name} {dan.label}
        </Badge>
    )
}
