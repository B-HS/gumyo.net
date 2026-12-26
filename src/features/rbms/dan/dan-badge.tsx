import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { cn } from '@sharpening/core/lib/cn'
import type { DisplayedDan } from '@entities/rbms/dan/dan.schema'

export type DanBadgeProps = { dan: DisplayedDan }

const WRAP_CLASS = 'h-auto min-h-5 max-w-full py-0.5 wrap-anywhere whitespace-normal'
const ASSISTED_CLASS = 'border-dashed border-muted-foreground'

/** Name of a dan. It takes a second line where the space is too narrow, so that the dan is never cut off. */
export const DanBadge: FC<DanBadgeProps> = ({ dan }) => {
    const t = useTranslations('pages.dan')

    return (
        <Badge
            variant={dan.assisted ? 'outline' : 'secondary'}
            title={dan.assisted ? t('assisted') : undefined}
            className={cn(WRAP_CLASS, dan.assisted && ASSISTED_CLASS)}>
            {dan.name} {dan.label}
        </Badge>
    )
}
